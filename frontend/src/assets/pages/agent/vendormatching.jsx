import { useEffect, useMemo, useState } from 'react'
import AgentSidebar from './sidebar.jsx'
import { getAgentRequests } from './requests.jsx'
import {
  getSubmittedServiceProviderProducts,
  getSubmittedServiceProviderVendors,
  vendorCategories,
  vendorDirectory,
} from './vendormanagement.jsx'
import { memoryStore } from '../../../services/dataStore.js'
import {
  agentApi,
  notificationMessageApi,
  vendorServiceApi,
} from '../../../services/api.js'
import {
  AUTH_CHANGE_EVENT,
  getCurrentUser,
  initAuthSession,
} from '../../../services/authSession.js'

const statusStyles = {
  New: 'border-blue-100 bg-blue-50 text-blue-700',
  Contacted: 'border-amber-100 bg-amber-50 text-amber-700',
  'Vendor Search': 'border-violet-100 bg-violet-50 text-violet-700',
  'Quotation Received': 'border-purple-100 bg-purple-50 text-purple-700',
}

const requirementPatterns = {
  Machine: /\bmachines?\b|\bmachinery\b/i,
  Seeds: /\bseeds?\b/i,
  Pesticides: /\bpesticides?\b/i,
  Fertilizers: /\bfertili[sz]ers?\b/i,
  'Farm Labour': /manpower|farm\s*labou?r/i,
  Fencing: /\bfenc(?:e|ing)\b/i,
  Irrigation: /\birrigation\b|\bwater treatment\b/i,
  'Finance & Insurance': /\bfund(?:ing)?\b|\bfinance\b|\binsurance\b/i,
  'Farming Training': /\btraining\b|\bfeeding\b|\bproduction\b|\bmarketing\b|\bexporting\b|\bother farming support\b/i,
  Storage: /\bstorage\b/i,
}

const matchingCategories = [...new Set([
  ...vendorCategories,
  'Farm Labour',
  'Irrigation',
  'Finance & Insurance',
  'Farming Training',
])]

function getRequestedCategories(request) {
  return matchingCategories.filter((categoryName) =>
    (request.requirements || []).some((requirement) =>
      requirementPatterns[categoryName]?.test(requirement),
    ),
  )
}

function getRequirementCategory(requirement) {
  return matchingCategories.find((categoryName) =>
    requirementPatterns[categoryName]?.test(requirement),
  ) || ''
}

function formatRequestDate(value, includeTime = false) {
  if (!value) return 'Not provided'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString(undefined, includeTime
    ? { dateStyle: 'medium', timeStyle: 'short' }
    : { dateStyle: 'medium' })
}

function hasEnteredValue(value) {
  if (value === null || value === undefined) return false
  const text = String(value).trim()
  return Boolean(text) &&
    !/^(?:pending|not provided|not specified|crop need|none|n\/?a)$/i.test(text)
}

const nonProductDetailWords = new Set([
  'and',
  'brand',
  'brands',
  'details',
  'fence',
  'farm',
  'farms',
  'fertilizer',
  'fertiliser',
  'machine',
  'pesticide',
  'seed',
  'manpower',
  'labour',
  'labor',
  'irrigation',
  'machines',
  'machinery',
  'preferred',
  'quantity',
  'storage',
  'type',
])

function getRequirementDetailsForCategory(request, category) {
  const categoryPattern = requirementPatterns[category]

  const savedDetails = Object.entries(request.requirementDetails ?? {})
    .filter(
      ([requirement, details]) =>
        categoryPattern?.test(requirement) &&
        typeof details === 'string' &&
        details.trim(),
    )
    .map(([, details]) => details.trim())

  const savedItems = category === 'Machine'
    ? (Array.isArray(request.machineItems) ? request.machineItems : [])
    : Object.entries(request.supplyItems ?? {})
      .filter(([requirement]) => categoryPattern?.test(requirement))
      .flatMap(([, items]) => Array.isArray(items) ? items : [])
  const itemDetails = savedItems.flatMap((item) => {
    const name = item?.name || item?.productName
    if (typeof name !== 'string' || !name.trim()) return []
    const cost = item?.cost === undefined || item.cost === null || item.cost === ''
      ? ''
      : ` (₹${item.cost})`
    return [`${name.trim()}${cost}`]
  })

  return [...new Set([
    ...(category === 'Machine' && typeof request.machine === 'string'
      ? [request.machine]
      : []),
    ...itemDetails,
    ...savedDetails,
  ].filter((detail) => typeof detail === 'string' && detail.trim())
    .map((detail) => detail.trim()))]
}

function getEnteredRequirementDetails(request, requirement) {
  const category = getRequirementCategory(requirement)
  const details = category
    ? getRequirementDetailsForCategory(request, category)
    : []
  const directDetail = request.requirementDetails?.[requirement]
  if (typeof directDetail === 'string' && directDetail.trim()) {
    details.push(directDetail.trim())
  }

  return [...new Set(details)].filter((detail) =>
    detail && !/^(?:other|none|pending|n\/?a|not entered yet|details not entered yet)$/i.test(detail.trim()),
  )
}

const hiddenListingFields = new Set([
  'id',
  'serviceid',
  'vendorid',
  'userid',
  'vendorprofileid',
  'extradatajson',
  'productname',
  'servicetype',
  'createdat',
  'updatedat',
  'submittedat',
  'status',
  'submissionstatus',
  'published',
  'image',
  'imageurl',
  'photo',
  'vendorphone',
  'contactnumber',
  'phone',
  'company',
  'vendorname',
  'location',
  'price',
  'rate',
  'priceunit',
  'unit',
])

function getPostedListingDetails(listing) {
  return Object.entries(listing ?? {}).flatMap(([key, rawValue]) => {
    if (hiddenListingFields.has(key.toLowerCase())) return []
    if (rawValue === null || rawValue === undefined || rawValue === '') return []
    if (typeof rawValue === 'object' && !Array.isArray(rawValue)) return []

    const value = Array.isArray(rawValue)
      ? rawValue.filter((item) => ['string', 'number', 'boolean'].includes(typeof item)).join(', ')
      : String(rawValue)
    if (!value.trim()) return []

    const label = key
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/^./, (first) => first.toUpperCase())
    return [{ label, value }]
  })
}

function getListingSearchText(listing) {
  return getPostedListingDetails(listing)
    .map(({ value }) => value)
    .join(' ')
    .toLowerCase()
}

function getProductName(product) {
  return product.name || product.productName || product.title || 'Product'
}

function getProductCategory(product) {
  const productCategory = String(
    product.type || product.productCategory || product.mainCategory || product.category || '',
  )
  if (/fertil/i.test(productCategory)) return 'Fertilizers'
  if (/pesticid|insecticid|fungicid|herbicid/i.test(productCategory)) return 'Pesticides'
  if (/seed/i.test(productCategory)) return 'Seeds'
  return productCategory
}

function getServiceDetails(service) {
  if (!service.extraDataJson) return {}

  try {
    const details = JSON.parse(service.extraDataJson)
    return details && typeof details === 'object' && !Array.isArray(details)
      ? details
      : {}
  } catch (error) {
    console.error(`Could not read details for vendor service ${service.id}.`, error)
    return {}
  }
}

function getLocallySubmittedVendorProducts() {
  try {
    const savedProducts = memoryStore.getItem('vendor_submitted_products')
    const products = savedProducts ? JSON.parse(savedProducts) : []
    if (!Array.isArray(products)) {
      throw new Error('Submitted vendor products are not in the expected format.')
    }
    return products
  } catch (error) {
    console.error('Could not load locally submitted vendor products.', error)
    return []
  }
}

function getServiceCategory(service, details) {
  const serviceType = String(service.serviceType || '').toUpperCase()
  const serviceDescription = [
    service.serviceName,
    service.title,
    service.category,
    service.mainCategory,
    details.serviceName,
    details.title,
    details.category,
    details.mainCategory,
    details.description,
  ].filter(Boolean).join(' ')
  if (/\b(?:soil|water)\s*test(?:ing)?\b/i.test(serviceDescription)) return ''
  if (serviceType === 'MACHINERY') return 'Machine'
  if (serviceType === 'LABOUR') return 'Farm Labour'
  if (serviceType === 'FENCING') return 'Fencing'
  if (serviceType === 'IRRIGATION') return 'Irrigation'
  if (serviceType === 'STORAGE') return 'Storage'
  if (serviceType === 'FINANCE') return 'Finance & Insurance'
  if (serviceType === 'TRAINING') return 'Farming Training'
  if (serviceType !== 'SEEDS') return ''

  const productCategory = String(
    service.mainCategory ||
      service.category ||
      details.productCategory ||
      details.mainCategory ||
      details.type ||
      '',
  ).toLowerCase()

  if (productCategory.includes('fertil')) return 'Fertilizers'
  if (/pesticid|insecticid|fungicid|herbicid/.test(productCategory)) {
    return 'Pesticides'
  }
  return 'Seeds'
}

function getSubmittedVendorListings(services) {
  return services.flatMap((service) => {
    const details = getServiceDetails(service)
    const category = getServiceCategory(service, details)
    const isSubmitted = [
      service.status,
      service.submissionStatus,
      details.status,
      details.submissionStatus,
    ].some((status) => String(status || '').toLowerCase() === 'submitted')
    if (!category || !isSubmitted) return []

    const machineName =
      service.machineName ||
      details.machineName ||
      service.serviceName ||
      service.title ||
      'Machinery'
    const productName =
      service.productName ||
      service.serviceName ||
      service.title ||
      details.productName ||
      details.name ||
      service.category ||
      category
    const offering = category === 'Machine'
      ? [machineName, service.category || details.category, service.brand || details.brand]
          .filter(Boolean)
          .join(' · ')
      : [productName, service.description || details.description]
          .filter(Boolean)
          .join(' · ')
    const priceValue = service.price ?? service.rate ?? details.price
    const priceUnit = service.priceUnit || service.unit || details.priceUnit || details.unit

    return [{
      id: service.id || `${service.vendorId}-${productName}`,
      vendorId: service.vendorId || service.userId || service.vendorProfileId ||
        details.vendorId || details.userId || details.vendorProfileId || '',
      name:
        service.company ||
        details.company ||
        service.vendorName ||
        details.vendorName ||
        'Vendor',
      phone: service.vendorPhone || service.contactNumber || details.phone || '',
      location:
        service.location ||
        service.serviceArea ||
        details.location ||
        details.serviceArea ||
        '',
      categories: [category],
      machines: category === 'Machine' ? [offering] : [],
      offerings: [offering],
      serviceDescription: service.description || details.description || '',
      postedDetails: getPostedListingDetails({ ...details, ...service }),
      price: priceValue === undefined || priceValue === null || priceValue === ''
        ? 'Quote on request'
        : `₹${priceValue}${priceUnit ? `/${priceUnit}` : ''}`,
      availability: 'Available',
    }]
  })
}

function getDetailKeywords(details) {
  return details
    .toLowerCase()
    .match(/[a-z]+/g)
    ?.map((word) => word.replace(/s$/, ''))
    .filter(
      (word) =>
        word.length > 1 &&
        !nonProductDetailWords.has(word) &&
        !/^(kg|gm|gram|litre|liter|ton|acre)$/.test(word),
    ) ?? []
}

function getRelevanceScore(requirementDetails, searchableText) {
  if (!requirementDetails.length) return 0

  return Math.max(
    0,
    ...requirementDetails.map((details) => {
      const keywords = [...new Set(getDetailKeywords(details))]
      if (!keywords.length) return 0
      const matches = keywords.filter((keyword) =>
        searchableText.toLowerCase().includes(keyword),
      ).length
      return matches / keywords.length
    }),
  )
}

function getPriceAmount(price) {
  const value = typeof price === 'number'
    ? price
    : Number(String(price ?? '').replace(/,/g, '').match(/\d+(?:\.\d+)?/)?.[0])
  return Number.isFinite(value) ? value : null
}

function getRequestedPriceDetails(request, category) {
  const details = getRequirementDetailsForCategory(request, category)
  return details.flatMap((detail) =>
    (detail.match(/(?:₹|Rs\.?)\s*[\d,]+(?:\.\d+)?/gi) || [])
      .map((price) => ({ amount: getPriceAmount(price), detail }))
      .filter(({ amount }) => amount !== null),
  )
}

function isWithinPriceRange(price, minimumAmount, maximumAmount) {
  if (!minimumAmount && !maximumAmount) return true

  const amount = getPriceAmount(price)
  if (amount === null) return false

  return (!minimumAmount || amount >= Number(minimumAmount)) &&
    (!maximumAmount || amount <= Number(maximumAmount))
}

function getVendorStartingPrice(vendor) {
  const prices = vendor.products?.length
    ? vendor.products.map((product) => getPriceAmount(product.price))
    : [getPriceAmount(vendor.price)]
  const availablePrices = prices.filter((price) => price !== null)
  return availablePrices.length ? Math.min(...availablePrices) : Number.POSITIVE_INFINITY
}

export default function VendorMatching() {
  const [requests, setRequests] = useState(() => getAgentRequests(getCurrentUser()?.id))
  const [selectedRequestId, setSelectedRequestId] = useState('')
  const [hasSearched, setHasSearched] = useState(false)
  const [query, setQuery] = useState('')
  const [minimumAmount, setMinimumAmount] = useState('')
  const [maximumAmount, setMaximumAmount] = useState('')
  const [priceRangeSubmitted, setPriceRangeSubmitted] = useState(false)
  const [isPriceFilterEditing, setIsPriceFilterEditing] = useState(false)
  const [category, setCategory] = useState('All categories')
  const [vendorServices, setVendorServices] = useState([])
  const [vendorServicesLoading, setVendorServicesLoading] = useState(true)
  const [vendorServicesError, setVendorServicesError] = useState('')
  const [notifyingVendorId, setNotifyingVendorId] = useState('')
  const [notifyNotice, setNotifyNotice] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [localVendorProducts, setLocalVendorProducts] = useState(
    getLocallySubmittedVendorProducts,
  )
  const [submittedProducts] = useState(getSubmittedServiceProviderProducts)
  const serviceProviderVendors = useMemo(
    () => getSubmittedServiceProviderVendors(submittedProducts),
    [submittedProducts],
  )
  const vendors = useMemo(
    () => {
      const serviceListings = getSubmittedVendorListings([
        ...vendorServices,
        ...localVendorProducts,
      ])
      const uniqueServiceListings = Array.from(
        new Map(
          serviceListings.map((listing, index) => [
            String(listing.id || `${listing.name}-${index}`),
            listing,
          ]),
        ).values(),
      )
      return [
        ...vendorDirectory,
        ...uniqueServiceListings,
        ...serviceProviderVendors,
      ]
    },
    [localVendorProducts, serviceProviderVendors, vendorServices],
  )

  useEffect(() => {
    let active = true

    function loadRequests(user) {
      const currentUser = user || getCurrentUser()
      const agentId = currentUser?.id ? String(currentUser.id) : ''
      const mobile = currentUser?.mobile || ''
      const name = currentUser?.fullName || currentUser?.name || ''

      agentApi.getRequests(agentId, mobile, name)
        .then((response) => {
          const data = Array.isArray(response?.data)
            ? response.data
            : Array.isArray(response)
              ? response
              : []
          if (!active) return
          setRequests(data)
        })
        .catch((error) => {
          console.warn('Unable to refresh farmer requests for vendor matching.', error)
          if (active) setRequests(getAgentRequests(agentId))
        })
    }

    function syncRequests() {
      const currentUser = getCurrentUser()
      setRequests(getAgentRequests(currentUser?.id))
    }

    loadRequests()
    initAuthSession().then((user) => {
      if (user && active) loadRequests(user)
    })
    const interval = window.setInterval(() => loadRequests(), 4000)
    const handleAuthChange = (event) => loadRequests(event.detail)
    const handleFocus = () => loadRequests()
    window.addEventListener(AUTH_CHANGE_EVENT, handleAuthChange)
    window.addEventListener('raithanna-agent-requests-updated', syncRequests)
    window.addEventListener('storage', syncRequests)
    window.addEventListener('focus', handleFocus)
    return () => {
      active = false
      window.clearInterval(interval)
      window.removeEventListener(AUTH_CHANGE_EVENT, handleAuthChange)
      window.removeEventListener('raithanna-agent-requests-updated', syncRequests)
      window.removeEventListener('storage', syncRequests)
      window.removeEventListener('focus', handleFocus)
    }
  }, [])

  useEffect(() => {
    function syncSubmittedProducts() {
      setLocalVendorProducts(getLocallySubmittedVendorProducts())
    }

    window.addEventListener('vendor-submitted-products-updated', syncSubmittedProducts)
    return () => {
      window.removeEventListener('vendor-submitted-products-updated', syncSubmittedProducts)
    }
  }, [])

  useEffect(() => {
    let active = true

    vendorServiceApi.getServices()
      .then((response) => {
        const services = Array.isArray(response?.data)
          ? response.data
          : Array.isArray(response)
            ? response
            : []
        if (active) {
          setVendorServices(services)
          setVendorServicesError('')
        }
      })
      .catch((error) => {
        console.error('Could not load posted vendor services for matching.', error)
        if (active) {
          setVendorServicesError('Could not load posted vendor listings. Please try again later.')
        }
      })
      .finally(() => {
        if (active) setVendorServicesLoading(false)
      })

    return () => {
      active = false
    }
  }, [refreshKey])

  useEffect(() => {
    const refresh = () => setRefreshKey((current) => current + 1)
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [])

  const selectedRequest = requests.find(
    (request) => request.id === selectedRequestId,
  )

  async function notifyVendor(vendor) {
    const requestedCategory = vendor.matchCategory || category
    const needDetails = selectedRequest
      ? getEnteredRequirementDetails(selectedRequest, requestedCategory)
      : []
    const now = new Date().toISOString()
    const requestId = `agent-matching-${selectedRequest?.id || 'request'}-${now.replace(/\D/g, '')}`

    if (!selectedRequest?.farmerId) {
      setNotifyNotice({
        type: 'error',
        message: 'Cannot notify this vendor because the farmer account ID is missing.',
      })
      return
    }

    const vendorId = String(
      vendor.vendorId ||
      vendor.products?.find((product) => product.vendorId)?.vendorId ||
      vendor.phone ||
      '',
    ).trim()
    if (!vendorId) {
      setNotifyNotice({
        type: 'error',
        message: `${vendor.name} does not have a vendor ID or phone number for notifications.`,
      })
      return
    }

    const product = vendor.products?.find((item) => item.relevance > 0) || vendor.products?.[0]
    const requestedName = needDetails[0]?.replace(/\s+\(₹.*\)$/, '') ||
      selectedRequest.machine ||
      requestedCategory
    const request = {
      requestId,
      sourceRequestId: selectedRequest.id,
      productId: String(selectedRequest.farmerCropNeedId || selectedRequest.id),
      matchedVendorListingId: String(product?.id || vendor.id || ''),
      matchedProductName: product ? getProductName(product) : '',
      productName: requestedName,
      serviceName: requestedName,
      productCategory: requestedCategory,
      machineName: requestedCategory === 'Machine' ? requestedName : undefined,
      machineryType: requestedCategory === 'Machine' ? requestedName : undefined,
      machineItems: requestedCategory === 'Machine' ? selectedRequest.machineItems || [] : undefined,
      supplyItems: requestedCategory !== 'Machine'
        ? Object.fromEntries(
          Object.entries(selectedRequest.supplyItems || {})
            .filter(([requirement]) => requirementPatterns[requestedCategory]?.test(requirement)),
        )
        : undefined,
      description: needDetails.join('\n') ||
        `${requestedCategory} requested for ${selectedRequest.crop || 'the farmer crop need'}.`,
      quantity: 'As requested',
      unit: requestedCategory === 'Machine'
        ? 'unit'
        : requestedCategory === 'Farm Labour'
          ? 'team'
          : requestedCategory === 'Seeds' || requestedCategory === 'Fertilizers'
          ? 'bag'
          : requestedCategory === 'Pesticides'
            ? 'bottle'
            : 'service',
      serviceType: requestedCategory === 'Farm Labour' ? 'Manpower' : requestedCategory,
      date: selectedRequest.requestedDate || '',
      location: selectedRequest.location || '',
      cropName: selectedRequest.crop || '',
      farmerName: selectedRequest.farmer || selectedRequest.farmerName || 'Farmer',
      farmerId: String(selectedRequest.farmerId),
      buyerId: String(selectedRequest.farmerId),
      buyerNotificationId: String(selectedRequest.farmerId),
      buyerRole: 'Farmer',
      vendorId,
      vendorPhone: vendor.phone || '',
      vendorRecipientId: vendorId,
      vendorName: vendor.name,
      status: 'Pending',
      createdAt: now,
    }
    const notificationTypeByCategory = {
      Machine: 'machinery-order-request',
      Seeds: 'agro-input-order-request',
      Fertilizers: 'agro-input-order-request',
      Pesticides: 'agro-input-order-request',
      'Farm Labour': 'farm-labour-order-request',
      Fencing: 'fencing-order-request',
      Irrigation: 'irrigation-order-request',
      Storage: 'storage-order-request',
    }
    const notificationType = notificationTypeByCategory[requestedCategory] ||
      'vendor-booking-request'

    setNotifyingVendorId(vendorId)
    setNotifyNotice(null)
    try {
      await notificationMessageApi.createNotification({
        userId: vendorId,
        userRole: 'Vendor',
        title: `Booking request: ${requestedCategory} for ${request.farmerName}`,
        message: JSON.stringify(request),
        type: notificationType,
        isRead: false,
      })
      window.dispatchEvent(new Event('raithanna-notifications-updated'))
      setNotifyNotice({
        type: 'success',
        message: `Request sent to ${vendor.name}.`,
      })
    } catch (error) {
      console.error(`Could not notify ${vendor.name}.`, error)
      setNotifyNotice({
        type: 'error',
        message: `Could not notify ${vendor.name}. Please try again.`,
      })
    } finally {
      setNotifyingVendorId('')
    }
  }

  const requestedMatchCategories = !selectedRequest
    ? []
    : category === 'All categories'
      ? getRequestedCategories(selectedRequest)
      : [category]
  const vendorMatchCandidates = (() => {
    if (!selectedRequest || !hasSearched) return []

    return vendors.flatMap((vendor) => {
      return requestedMatchCategories.flatMap((matchCategory) => {
        if (!vendor.categories.includes(matchCategory)) return []

        const requirementDetails = getRequirementDetailsForCategory(
          selectedRequest,
          matchCategory,
        )

        if (vendor.products?.length) {
          const matchingProducts = vendor.products
            .filter((product) => getProductCategory(product) === matchCategory)
            .map((product) => ({
              ...product,
              relevance: getRelevanceScore(
                requirementDetails,
                `${getListingSearchText(product)} ${getProductName(product)} ${product.description || ''}`,
              ),
            }))

          if (!matchingProducts.length) return []

          const matchingOfferings = matchingProducts.map(getProductName)
          const searchMatches =
            `${vendor.name} ${vendor.location ?? ''} ${matchingProducts
              .map((product) => `${getProductName(product)} ${getListingSearchText(product)}`)
              .join(' ')}`
              .toLowerCase()
              .includes(query.trim().toLowerCase())

          return searchMatches
            ? [{
              ...vendor,
              products: matchingProducts,
              offerings: matchingOfferings,
              matchCategory,
              price: 'Product listings',
              relevance: Math.max(...matchingProducts.map((product) => product.relevance)),
            }]
            : []
        }

        const offerings = vendor.offeringsByCategory?.[matchCategory] ??
          vendor.machines ??
          vendor.offerings ??
          []
        const relevance = getRelevanceScore(
          requirementDetails,
          `${offerings.join(' ')} ${(vendor.postedDetails ?? [])
            .map(({ value }) => value)
            .join(' ')}`,
        )

        const searchMatches =
          `${vendor.name} ${vendor.location ?? ''} ${offerings.join(' ')} ${
            (vendor.postedDetails ?? []).map(({ value }) => value).join(' ')
          }`
            .toLowerCase()
            .includes(query.trim().toLowerCase())

        return offerings.length && searchMatches
          ? [{
            ...vendor,
            machines: offerings,
            matchCategory,
            price: vendor.priceByCategory?.[matchCategory] || vendor.price,
            serviceDescription: vendor.serviceDescriptionByCategory?.[matchCategory] ||
              vendor.serviceDescription ||
              '',
            relevance,
          }]
          : []
      })
    })
      .sort((left, right) => right.relevance - left.relevance)
  })()
  const requestedPriceDetails = selectedRequest && category !== 'All categories'
    ? getRequestedPriceDetails(selectedRequest, category)
    : []
  const requestedPriceAmounts = [...new Set(
    requestedPriceDetails.map(({ amount }) => amount),
  )]
  const requestedMaximumAmount = requestedPriceAmounts.length
    ? Math.max(...requestedPriceAmounts)
    : null
  const postedPriceAmounts = Array.from(new Set(
    vendors.flatMap((vendor) => {
      const categories = requestedMatchCategories.filter((matchCategory) =>
        vendor.categories.includes(matchCategory),
      )
      if (vendor.products?.length) {
        return vendor.products
          .filter((product) => categories.includes(getProductCategory(product)))
          .map((product) => getPriceAmount(product.price))
      }

      return categories.map((matchCategory) =>
        getPriceAmount(vendor.priceByCategory?.[matchCategory] || vendor.price),
      )
    }),
  ))
    .filter((amount) => amount !== null)
    .sort((left, right) => left - right)
  const priceFilterOptions = Array.from(new Set([
    ...postedPriceAmounts,
    ...requestedPriceAmounts,
  ]))
    .sort((left, right) => left - right)
    .map((amount) => ({
      value: String(amount),
      label: `₹${amount.toLocaleString('en-IN')}`,
    }))

  const exactRequestMatches = vendorMatchCandidates.flatMap((vendor) => {
    if (vendor.products?.length) {
      const products = vendor.products.flatMap((product) => {
        const searchableText = `${getListingSearchText(product)} ${getProductName(product)} ${product.description || ''}`
        const exactRelevance = requestedPriceDetails.length
          ? Math.max(0, ...requestedPriceDetails
            .filter(({ amount }) => amount === getPriceAmount(product.price))
            .map(({ detail }) => getRelevanceScore([detail], searchableText)))
          : product.relevance
        return exactRelevance > 0
          ? [{ ...product, relevance: exactRelevance }]
          : []
      })
      if (!products.length) return []

      return [{
        ...vendor,
        products,
        offerings: products.map(getProductName),
        relevance: Math.max(...products.map((product) => product.relevance)),
      }]
    }

    const searchableText = `${vendor.offerings.join(' ')} ${(vendor.postedDetails ?? [])
      .map(({ value }) => value)
      .join(' ')}`
    const exactRelevance = requestedPriceDetails.length
      ? Math.max(0, ...requestedPriceDetails
        .filter(({ amount }) => amount === getPriceAmount(vendor.price))
        .map(({ detail }) => getRelevanceScore([detail], searchableText)))
      : vendor.relevance
    return exactRelevance > 0 ? [{ ...vendor, relevance: exactRelevance }] : []
  })
    .sort((left, right) => right.relevance - left.relevance)

  const exactMatchPrices = exactRequestMatches.flatMap((vendor) =>
    vendor.products?.length
      ? vendor.products.map((product) => getPriceAmount(product.price))
      : [getPriceAmount(vendor.price)],
  ).filter((amount) => amount !== null)
  const automaticMinimumAmount = exactMatchPrices.length
    ? String(Math.min(...exactMatchPrices))
    : requestedMaximumAmount !== null
      ? postedPriceAmounts.some((amount) => amount < requestedMaximumAmount)
        ? String(Math.min(...postedPriceAmounts.filter((amount) => amount < requestedMaximumAmount)))
        : ''
      : ''
  const automaticMaximumAmount = exactMatchPrices.length
    ? String(Math.max(...exactMatchPrices))
    : requestedMaximumAmount === null
      ? ''
      : String(requestedMaximumAmount)
  const activeMinimumAmount = priceRangeSubmitted
    ? minimumAmount
    : automaticMinimumAmount
  const activeMaximumAmount = priceRangeSubmitted
    ? maximumAmount
    : automaticMaximumAmount
  const draftMinimumAmount = isPriceFilterEditing
    ? minimumAmount
    : activeMinimumAmount
  const draftMaximumAmount = isPriceFilterEditing
    ? maximumAmount
    : activeMaximumAmount
  const exactVendorMatches = exactRequestMatches.flatMap((vendor) => {
    if (vendor.products?.length) {
      const products = vendor.products.filter((product) =>
        isWithinPriceRange(
          product.price,
          activeMinimumAmount,
          activeMaximumAmount,
        ),
      )
      return products.length
        ? [{
          ...vendor,
          products,
          offerings: products.map(getProductName),
          relevance: Math.max(...products.map((product) => product.relevance)),
        }]
        : []
    }

    return isWithinPriceRange(
      vendor.price,
      activeMinimumAmount,
      activeMaximumAmount,
    )
      ? [vendor]
      : []
  })

  const hasExactMatch = exactVendorMatches.length > 0
  const matchingVendors = (hasExactMatch && !priceRangeSubmitted
    ? exactVendorMatches
    : vendorMatchCandidates.flatMap((vendor) => {
      if (vendor.products?.length) {
        const products = vendor.products.filter((product) =>
          isWithinPriceRange(
            product.price,
            activeMinimumAmount,
            activeMaximumAmount,
          ),
        )
        return products.length
          ? [{
            ...vendor,
            products,
            offerings: products.map(getProductName),
            relevance: Math.max(...products.map((product) => product.relevance)),
          }]
          : []
      }

      return isWithinPriceRange(
        vendor.price,
        activeMinimumAmount,
        activeMaximumAmount,
      )
        ? [vendor]
        : []
    }))
    .sort((left, right) =>
      right.relevance - left.relevance ||
      getVendorStartingPrice(left) - getVendorStartingPrice(right),
    )
  const displayedRequirementCategories = selectedRequest
    ? category === 'All categories'
      ? getRequestedCategories(selectedRequest)
      : [category]
    : []

  return (
    <>
      <AgentSidebar />
      <main className="ml-[288px] min-h-[calc(100vh-76px)] bg-[#f6f8f6] px-4 py-8 text-[#183b27] sm:px-6 lg:px-8 max-[760px]:ml-[288px] max-[760px]:min-h-[calc(100vh-110px)] max-[520px]:ml-[184px]">
        <div className="mx-auto max-w-[1200px]">
          <header className="mb-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#39895b]">
              Agent workspace
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">
              Vendor matching
            </h1>
            <p className="mt-1 text-sm text-[#718074]">
              Find suitable vendors based on machine type, farmer location and
              availability.
            </p>
          </header>

          <div className="grid items-stretch gap-4 xl:grid-cols-[0.8fr_1.4fr]">
            <section className="rounded-xl border border-[#edf0ed] bg-white p-4 shadow-[0_3px_12px_rgba(27,72,43,0.05)]">
              <h2 className="text-sm font-bold">Select farmer request</h2>
              <p className="mt-1 text-xs text-[#718074]">
                Open a farmer profile to review the request and its details.
              </p>

              <div className="mt-4 space-y-2">
                {requests.map((request) => {
                  const isSelected = request.id === selectedRequest?.id
                  const farmerName = request.farmer || request.farmerName || 'Farmer'
                  const requirements = Array.isArray(request.requirements)
                    ? request.requirements
                    : []
                  const enteredRequirements = requirements
                    .map((requirement) => ({
                      requirement,
                      requirementCategory: getRequirementCategory(requirement),
                      details: getEnteredRequirementDetails(request, requirement),
                    }))
                    .filter(({ requirementCategory, details }) =>
                      requirementCategory && details.length > 0,
                    )
                  const profileDetails = [
                    ['Mobile', request.phone || request.farmerPhone],
                    ['Crop', request.crop],
                    ['Farm size', request.farmSize || request.landArea],
                    ['Required date', request.requestedDate
                      ? formatRequestDate(request.requestedDate)
                      : ''],
                    ['Request created', request.createdAt
                      ? formatRequestDate(request.createdAt, true)
                      : ''],
                  ].filter(([, value]) => hasEnteredValue(value))

                  return (
                    <article className="overflow-hidden rounded-lg border border-[#edf0ed] bg-white" key={request.id}>
                      <button
                        aria-expanded={isSelected}
                        className={`w-full p-3 text-left transition ${isSelected ? 'bg-[#eff8f0]' : 'hover:bg-[#f8faf8]'}`}
                        onClick={() => {
                          setSelectedRequestId(isSelected ? '' : request.id)
                          setCategory('All categories')
                          setMinimumAmount('')
                          setMaximumAmount('')
                          setPriceRangeSubmitted(false)
                          setIsPriceFilterEditing(false)
                          setHasSearched(false)
                          setNotifyNotice(null)
                        }}
                        type="button"
                      >
                        <span className="flex items-start gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#def5e4] text-sm font-bold text-[#167a39]">
                            {farmerName.charAt(0).toUpperCase()}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="truncate text-xs font-bold text-[#27382d]">{farmerName}</span>
                              <span className={`shrink-0 rounded-full border px-2 py-1 text-[9px] font-semibold ${statusStyles[request.status] || 'border-slate-100 bg-slate-50 text-slate-600'}`}>
                                {request.status || 'New'}
                              </span>
                            </span>
                            <span className="mt-1 block truncate text-[10px] text-[#526057]">
                              {[request.phone || request.farmerPhone, request.crop]
                                .filter(hasEnteredValue)
                                .join(' · ')}
                            </span>
                              {hasEnteredValue(request.location) && (
                              <span className="mt-1 block truncate text-[10px] text-[#718074]">
                                {request.location}
                              </span>
                            )}
                            <span className="mt-2 block text-[9px] font-semibold uppercase tracking-wide text-[#267444]">
                              {isSelected ? 'Hide profile' : 'View profile'}
                            </span>
                          </span>
                        </span>
                      </button>
                      {isSelected && (
                        <div className="space-y-4 border-t border-[#edf0ed] p-3">
                          <section>
                            <h3 className="text-[10px] font-bold uppercase tracking-wide text-[#267444]">
                              Farmer profile
                            </h3>
                            {profileDetails.length > 0 ? (
                              <dl className="mt-2 grid grid-cols-2 gap-2 text-[10px]">
                                {profileDetails.map(([label, value]) => (
                                  <div key={label}>
                                    <dt className="text-[#718074]">{label}</dt>
                                    <dd className="font-semibold text-[#27382d]">{value}</dd>
                                  </div>
                                ))}
                              </dl>
                            ) : (
                              <p className="mt-2 text-[10px] text-[#718074]">No additional profile details entered.</p>
                            )}
                          </section>

                          <section>
                            <h3 className="text-[10px] font-bold uppercase tracking-wide text-[#267444]">
                              Entered request details
                            </h3>
                            <div className="mt-2 space-y-2">
                              {enteredRequirements.map(({ requirement, requirementCategory, details }) => (
                                  <article className="rounded-md border border-[#edf0ed] p-2" key={`${request.id}-${requirement}`}>
                                    <h4 className="text-[10px] font-bold text-[#27382d]">
                                      {requirement}
                                    </h4>
                                    <p className="mt-1 whitespace-pre-line text-[10px] leading-4 text-[#526057]">
                                      {details.join(' · ')}
                                    </p>
                                    <button
                                      className="mt-2 rounded-md bg-[#167a39] px-2.5 py-1.5 text-[9px] font-bold text-white transition hover:bg-[#11682f] disabled:cursor-not-allowed disabled:opacity-50"
                                      disabled={!requirementCategory}
                                      onClick={() => {
                                        setCategory(requirementCategory)
                                        setQuery('')
                                        setMinimumAmount('')
                                        setMaximumAmount('')
                                        setPriceRangeSubmitted(false)
                                        setIsPriceFilterEditing(false)
                                        setHasSearched(true)
                                        setNotifyNotice(null)
                                      }}
                                      type="button"
                                    >
                                      Find a match
                                    </button>
                                  </article>
                              ))}
                              {enteredRequirements.length === 0 && (
                                <p className="text-[10px] text-[#718074]">
                                  No requirement details have been entered for this request yet.
                                </p>
                              )}
                            </div>
                          </section>
                        </div>
                      )}
                    </article>
                  )
                })}
                {requests.length === 0 && (
                  <p className="rounded-lg border border-dashed border-[#dfe5e1] p-5 text-center text-xs text-[#718074]">
                    No farmer requests are currently assigned to this agent.
                  </p>
                )}
              </div>
            </section>

            <section className="min-h-[360px] rounded-xl border border-[#edf0ed] bg-white p-4 shadow-[0_3px_12px_rgba(27,72,43,0.05)]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold">Matching vendors</h2>
                  <p className="mt-1 text-xs text-[#718074]">
                    {!selectedRequest
                      ? 'Select a farmer profile to begin.'
                      : category === 'All categories'
                        ? 'Related vendor listings for the selected farmer request'
                        : `${category} vendors for the selected farmer request`}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <label className="relative block">
                    <span className="sr-only">Search vendors</span>
                    <svg
                      aria-hidden="true"
                      className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#98a39a]"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="1.7"
                    >
                      <circle cx="10.8" cy="10.8" r="6.8" />
                      <path d="m16 16 4.5 4.5" />
                    </svg>
                    <input
                      className="min-h-9 w-full rounded-lg border border-[#dfe5e1] py-2 pl-8 pr-3 text-[10px] outline-none focus:border-[#39895b] sm:w-44"
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Search vendors..."
                      type="search"
                      value={query}
                      disabled={!hasSearched}
                    />
                  </label>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] font-semibold uppercase tracking-wide text-[#526057]">
                      Price
                    </span>
                    <label>
                      <span className="sr-only">Minimum price in rupees</span>
                      <select
                        className="min-h-9 w-[4.5rem] rounded-lg border border-[#dfe5e1] bg-white px-2 text-[10px] text-[#526057] outline-none focus:border-[#39895b] sm:w-24"
                        onChange={(event) => {
                          if (!isPriceFilterEditing) {
                            setMaximumAmount(activeMaximumAmount)
                          }
                          setMinimumAmount(event.target.value)
                          setIsPriceFilterEditing(true)
                        }}
                        value={draftMinimumAmount}
                        disabled={!hasSearched}
                      >
                        <option value="">Min</option>
                        {priceFilterOptions.map(({ value, label }) => (
                          <option key={value} value={value}>{label}</option>
                        ))}
                      </select>
                    </label>
                    <span className="text-[10px] text-[#718074]">to</span>
                    <label>
                      <span className="sr-only">Maximum price in rupees</span>
                      <select
                        className="min-h-9 w-[4.5rem] rounded-lg border border-[#dfe5e1] bg-white px-2 text-[10px] text-[#526057] outline-none focus:border-[#39895b] sm:w-24"
                        onChange={(event) => {
                          if (!isPriceFilterEditing) {
                            setMinimumAmount(activeMinimumAmount)
                          }
                          setMaximumAmount(event.target.value)
                          setIsPriceFilterEditing(true)
                        }}
                        value={draftMaximumAmount}
                        disabled={!hasSearched}
                      >
                        <option value="">Max</option>
                        {priceFilterOptions.map(({ value, label }) => (
                          <option key={value} value={value}>{label}</option>
                        ))}
                      </select>
                    </label>
                    <button
                      className="text-[9px] font-semibold uppercase text-[#267444] disabled:opacity-40"
                      disabled={!draftMinimumAmount && !draftMaximumAmount}
                      onClick={() => {
                        setMinimumAmount('')
                        setMaximumAmount('')
                        setPriceRangeSubmitted(true)
                        setIsPriceFilterEditing(false)
                      }}
                      type="button"
                    >
                      Clear
                    </button>
                    <button
                      className="rounded-lg bg-[#167a39] px-2.5 py-2 text-[9px] font-semibold uppercase text-white hover:bg-[#11682f] disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={!hasSearched}
                      onClick={() => {
                        if (!isPriceFilterEditing) {
                          setMinimumAmount(activeMinimumAmount)
                          setMaximumAmount(activeMaximumAmount)
                        }
                        setPriceRangeSubmitted(true)
                        setIsPriceFilterEditing(false)
                      }}
                      type="button"
                    >
                      Submit
                    </button>
                  </div>
                </div>
              </div>

              {!selectedRequest && (
                <div className="mt-6 rounded-lg border border-dashed border-[#dfe5e1] p-8 text-center text-xs text-[#718074]">
                  Choose a farmer profile on the left to review their request.
                </div>
              )}
              {selectedRequest && !hasSearched && (
                <div className="mt-6 rounded-lg border border-dashed border-[#dfe5e1] p-8 text-center text-xs text-[#718074]">
                  Review the farmer and requirement details on the left, then click <strong>Find vendors</strong>.
                </div>
              )}
              {selectedRequest && hasSearched && (
                <section className="mt-4 rounded-lg bg-[#eff8f0] p-3">
                  <p className="text-[9px] font-bold uppercase tracking-wide text-[#267444]">
                    Matching for {selectedRequest.farmer || selectedRequest.farmerName || 'Farmer'}
                  </p>
                  <p className="mt-1 text-xs font-bold text-[#183b27]">
                    {category === 'All categories' ? 'All requested needs' : category}
                  </p>
                  <p className="mt-1 text-[10px] text-[#526057]">
                    {category === 'All categories'
                      ? getRequestedCategories(selectedRequest)
                        .flatMap((requirementCategory) =>
                          getRequirementDetailsForCategory(selectedRequest, requirementCategory),
                        )
                        .join(' · ') || 'No extra requirement details entered.'
                      : getRequirementDetailsForCategory(selectedRequest, category).join(' · ') ||
                        'No extra requirement details entered.'}
                  </p>
                  {(hasEnteredValue(selectedRequest.location) ||
                    hasEnteredValue(selectedRequest.requestedDate)) && (
                    <p className="mt-1 text-[10px] text-[#526057]">
                      {[
                        selectedRequest.location,
                        hasEnteredValue(selectedRequest.requestedDate)
                          ? `Required ${formatRequestDate(selectedRequest.requestedDate)}`
                          : '',
                      ].filter(hasEnteredValue).join(' · ')}
                    </p>
                  )}
                </section>
              )}

              {priceRangeSubmitted &&
                !isPriceFilterEditing &&
                hasSearched &&
                hasExactMatch &&
                (activeMinimumAmount || activeMaximumAmount) && (
                  <p className="mt-3 rounded-lg border border-green-200 bg-green-50 p-3 text-[10px] text-green-800" role="status">
                    Price filter applied. Showing {matchingVendors.length} vendor{matchingVendors.length === 1 ? '' : 's'} within the selected range, including the exact match.
                  </p>
                )}

              {selectedRequest && hasSearched &&
                category === 'Machine' &&
                !getRequirementDetailsForCategory(
                  selectedRequest,
                  category,
                ).length && (
                  <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[10px] leading-5 text-amber-800">
                    No specific machine is saved for this request yet. Showing
                    all posted machine listings; add machine details to narrow
                    the results.
                  </p>
                )}

              {vendorServicesError && (
                <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[10px] text-amber-800" role="status">
                  {vendorServicesError}
                </p>
              )}

              {!vendorServicesLoading &&
                !vendorServicesError &&
                selectedRequest &&
                hasSearched &&
                !hasExactMatch &&
                matchingVendors.length > 0 && (
                  <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[10px] leading-5 text-amber-800" role="status">
                    Exact match not found. {activeMaximumAmount
                      ? `Showing same-category alternatives priced at or below ₹${Number(activeMaximumAmount).toLocaleString('en-IN')}.`
                      : 'Showing same-category alternatives. Select a maximum price to narrow them.'}
                  </p>
                )}

              {notifyNotice && (
                <p
                  className={`mt-3 rounded-lg border p-3 text-[10px] ${
                    notifyNotice.type === 'error'
                      ? 'border-red-200 bg-red-50 text-red-800'
                      : 'border-green-200 bg-green-50 text-green-800'
                  }`}
                  role={notifyNotice.type === 'error' ? 'alert' : 'status'}
                >
                  {notifyNotice.message}
                </p>
              )}

              <div className="mt-4 space-y-3">
                {matchingVendors.map((vendor, vendorIndex) => (
                  <article
                    className="rounded-lg border border-[#edf0ed] p-3"
                    key={`${vendor.id || vendor.name}-${vendorIndex}`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-xs font-bold text-[#27382d]">
                            {vendor.name}
                          </h3>
                          {vendor.relevance > 0 && (
                            <span className="rounded-full bg-green-50 px-2 py-1 text-[9px] font-semibold text-green-700">
                              Matches saved need
                            </span>
                          )}
                        </div>
                        {vendor.location && (
                          <p className="mt-1 text-[10px] text-[#718074]">
                            ⌖ {vendor.location}
                          </p>
                        )}
                        <p className="mt-1 text-[10px] font-semibold text-[#526057]">
                          {vendor.matchCategory || category}
                        </p>
                        {!vendor.products && (
                          <>
                            <p className="mt-2 text-[9px] font-semibold uppercase tracking-wide text-[#718074]">
                              Service / items
                            </p>
                            <p className="mt-1 text-[10px] text-[#526057]">
                              {(vendor.machines ?? vendor.offerings ?? []).join(' · ')}
                            </p>
                          </>
                        )}
                        {vendor.serviceDescription && (
                          <p className="mt-2 text-[10px] leading-4 text-[#526057]">
                            <span className="font-semibold">Service details: </span>
                            {vendor.serviceDescription}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-[9px] font-semibold uppercase tracking-wide text-[#718074]">
                          Cost / price
                        </p>
                        <p className="mt-1 text-xs font-bold text-[#27382d]">
                          {vendor.products?.length
                            ? 'See item prices below'
                            : vendor.price || 'Quote on request'}
                        </p>
                        <span
                          className={`mt-1 inline-flex rounded-full px-2 py-1 text-[10px] font-semibold ${vendor.availability === 'Available'
                            ? 'bg-green-50 text-green-700'
                            : 'bg-amber-50 text-amber-700'
                            }`}
                        >
                          {vendor.availability}
                        </span>
                      </div>
                    </div>
                    {vendor.products?.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {vendor.products.map((product, productIndex) => (
                          <div
                            className="rounded-md bg-[#f7f9f8] p-2.5"
                            key={product.id || `${getProductName(product)}-${productIndex}`}
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-[11px] font-semibold text-[#27382d]">
                                  {getProductName(product)}
                                </p>
                                {product.relevance > 0 && (
                                  <span className="rounded-full bg-green-50 px-2 py-1 text-[9px] font-semibold text-green-700">
                                    Matches saved need
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] font-semibold text-[#27382d]">
                                {product.price !== undefined && product.price !== ''
                                  ? `₹${product.price}${product.unit ? `/${product.unit}` : ''}`
                                  : 'Quote on request'}
                              </p>
                            </div>
                            {getPostedListingDetails(product).length > 0 && (
                              <dl className="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-2">
                                {getPostedListingDetails(product).map(({ label, value }) => (
                                  <div className="text-[10px]" key={`${label}-${value}`}>
                                    <dt className="inline font-semibold text-[#526057]">{label}: </dt>
                                    <dd className="inline text-[#718074]">{value}</dd>
                                  </div>
                                ))}
                              </dl>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    {vendor.postedDetails?.length > 0 && (
                      <dl className="mt-3 grid gap-x-4 gap-y-1 border-t border-[#edf0ed] pt-2 sm:grid-cols-2">
                        {vendor.postedDetails.map(({ label, value }) => (
                          <div className="text-[10px]" key={`${label}-${value}`}>
                            <dt className="inline font-semibold text-[#526057]">{label}: </dt>
                            <dd className="inline text-[#718074]">{value}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        className="inline-flex rounded-lg bg-[#167a39] px-3 py-2 text-[10px] font-semibold text-white hover:bg-[#11682f] disabled:cursor-not-allowed disabled:opacity-50"
                        disabled={Boolean(notifyingVendorId)}
                        onClick={() => notifyVendor(vendor)}
                        type="button"
                      >
                        {notifyingVendorId ? 'Sending…' : 'Send booking notification'}
                      </button>
                      {vendor.phone && (
                        <a
                          className="inline-flex rounded-lg border border-[#dfe5e1] px-3 py-2 text-[10px] font-semibold text-[#405247] hover:bg-[#f5f8f5]"
                          href={`tel:${vendor.phone.replaceAll(' ', '')}`}
                        >
                          Contact vendor
                        </a>
                      )}
                    </div>
                  </article>
                ))}

                {vendorServicesLoading && selectedRequest && hasSearched && !matchingVendors.length && (
                  <p className="py-8 text-center text-xs text-[#718074]">
                    Loading posted vendor listings...
                  </p>
                )}

                {!vendorServicesLoading && selectedRequest && hasSearched && !matchingVendors.length && (
                  <p className="py-8 text-center text-xs text-[#718074]">
                    {!hasExactMatch
                      ? activeMaximumAmount
                        ? `Exact match not found. No same-category alternatives are priced at or below ₹${Number(activeMaximumAmount).toLocaleString('en-IN')}.`
                        : displayedRequirementCategories.length === 0
                          ? 'No supported vendor categories are mapped to this farmer request yet.'
                          : 'Exact match not found. No same-category vendor alternatives are available.'
                      : `No exact matches found within the selected price range.`}
                  </p>
                )}
              </div>
            </section>
          </div>

        </div>
      </main>
    </>
  )
}
