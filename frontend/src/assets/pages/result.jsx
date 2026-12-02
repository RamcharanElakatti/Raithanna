import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  BadgeCheck,
  CalendarCheck,
  CalendarDays,
  Clock3,
  IndianRupee,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Ruler,
  Search,
  SlidersHorizontal,
  Sprout,
  UserRound,
  X,
} from 'lucide-react'
import FarmingSearchBox from './common/FarmingSearchBox.jsx'
import {
  createFarmVisitRequest,
  cancelFarmVisitRequestInStorage,
  fetchFarmVisitRequests,
  getFarmVisitRequestsFromStorage,
  FARM_VISIT_REQUESTS_UPDATED_EVENT,
  updateFarmVisitRequestStatusInStorage,
} from './applicationStore.js'
import {
  BUSINESS_LISTING_UPDATED_EVENT,
  getBusinessListings,
  syncBusinessListingsFromBackend,
} from '../../services/businessListings.js'
import { businessListingApi } from '../../services/api.js'
import { farmingTypeHierarchy } from './farmer/farmingTypes.js'
import { AUTH_CHANGE_EVENT, getCurrentUser } from '../../services/authSession.js'

function getSavedUser() {
  try {
    const user = getCurrentUser()
    return user &&
      typeof user === 'object' &&
      !Array.isArray(user) &&
      typeof user.role === 'string'
      ? user
      : null
  } catch (error) {
    console.error('Could not read the saved login session.', error)
    return null
  }
}

function getFarmActionLoginPath(listingId, action) {
  const destination = new URL(`/farm/${encodeURIComponent(listingId)}`, window.location.origin)
  if (action === 'contact') {
    destination.searchParams.set('contact', '1')
  } else {
    destination.hash = 'schedule-visit'
  }

  const returnTo = `${destination.pathname}${destination.search}${destination.hash}`
  const loginUrl = new URL('/login', window.location.origin)
  loginUrl.searchParams.set('role', 'Farmer')
  loginUrl.searchParams.set('returnTo', returnTo)
  return `${loginUrl.pathname}${loginUrl.search}`
}

function navigateWithinApp(event, path) {
  event.preventDefault()
  window.history.pushState({}, '', path)
  window.dispatchEvent(new PopStateEvent('popstate'))
}

const harvestPosts = []

const formatRupees = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)

function formatVisitTime(value) {
  const formatTime = (time) =>
    new Date(`1970-01-01T${time}`).toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    })
  return value.includes('-')
    ? value.split('-').map(formatTime).join(' - ')
    : formatTime(value)
}

function normalizePhone(phone) {
  return String(phone || '').replace(/\D/g, '').slice(-10)
}

function getListingFarmerId(listing) {
  const farmerId = listing?.farmerId || listing?.ownerId || listing?.userId
  return farmerId ? String(farmerId) : ''
}

function getListingFarmerPhone(listing) {
  return String(listing?.farmerPhone || listing?.ownerPhone || listing?.contact || '')
}

const getQuantity = (post) => post.quantity ?? post.quantityKg
const getQuantityUnit = (post) => post.quantityUnit ?? 'kg'
const getPrice = (post) => post.price ?? post.pricePerQuintal
const getPriceUnit = (post) => post.priceUnit ?? '/ q'
const getSaleValue = (post) =>
  post.saleValue ?? Math.round((post.quantityKg / 100) * post.pricePerQuintal)

function getOrganicStatus(listing) {
  if (listing.organicStatus) return listing.organicStatus
  if (!listing.additionalDetailsJson) return ''

  try {
    const details = typeof listing.additionalDetailsJson === 'string'
      ? JSON.parse(listing.additionalDetailsJson)
      : listing.additionalDetailsJson
    return typeof details?.organicStatus === 'string' ? details.organicStatus : ''
  } catch (error) {
    console.warn('Could not read the crop organic status.', error)
    return ''
  }
}

function getListingTitle(post) {
  const title =
    post.title ?? `${post.crop}${post.listingType === 'market' ? ' for sale' : ' harvest'}${post.variety ? ` · ${post.variety}` : ''}`
  const organicStatus =
    post.farmingType === 'Crop Farming' ? post.organicStatus : ''
  const statusLabel = organicStatus ? ` (${organicStatus.toLowerCase()})` : ''

  return statusLabel && !title.toLowerCase().endsWith(statusLabel)
    ? `${title}${statusLabel}`
    : title
}

function toMarketPost(listing) {
  const quantity = Number(listing.quantity)
  const price = Number(listing.price)
  const rawCrop = String(listing.crop || listing.title || '')
  const cropName = rawCrop ? rawCrop.charAt(0).toUpperCase() + rawCrop.slice(1) : 'Produce'
  const quantityUnit = listing.quantityUnit || listing.unit || 'kg'
  const priceUnit = listing.priceUnit || 'per quintal'
  const quantityInKg = quantityUnit === 'quintals' ? quantity * 100 : quantity
  const saleValue = Math.round(
    priceUnit === 'per kg' ? quantityInKg * price : (quantityInKg / 100) * price,
  )
  const location = String(listing.location || '').trim()
  const date = String(listing.harvestDate || listing.createdAt || new Date().toISOString()).slice(0, 10)
  const farmingType = farmingTypeHierarchy.find(({ name }) => name === listing.farmingType)
  const cropGroup = farmingType?.subTypes.find(({ specificTypes }) =>
    specificTypes.some((crop) => crop.toLowerCase() === cropName.toLowerCase()),
  )

  const varietyOrQuality = listing.quality || listing.variety || ''
  const organicStatus = listing.farmingType === 'Crop Farming'
    ? getOrganicStatus(listing)
    : ''

  return {
    id: listing.id,
    listingType: 'market',
    isSample: false,
    farmer: listing.farmerName || 'Local Farmer',
    farmerId: getListingFarmerId(listing),
    farmerPhone: getListingFarmerPhone(listing),
    verified: false,
    crop: cropName,
    variety: varietyOrQuality,
    title: `${cropName} for sale${varietyOrQuality ? ` · ${varietyOrQuality}` : ''}`,
    farmingType: listing.farmingType || 'Crop Farming',
    organicStatus,
    subType: cropGroup?.name || '',
    specificType: cropName,
    mandal: location.split(',')[0].trim(),
    location,
    landAcres: Number(listing.landAcres) || 0,
    quantity,
    quantityUnit,
    quantityLabel: 'Available to sell',
    price,
    priceUnit,
    listingTypeLabel: listing.listingType || 'Direct farmer sale',
    cultivationCost: 0,
    costLabel: 'Availability',
    saleValue,
    harvestDate: date,
    dateLabel: listing.harvestDate ? 'Available from' : 'Listed',
    image: listing.image || listing.imageUrl || 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80&fm=jpg',
    note: listing.description || `${cropName} is available for direct sale from the farmer.`,
  }
}

function getProjectListingDetails(listing) {
  if (!listing.additionalDetailsJson) return listing

  try {
    const details = typeof listing.additionalDetailsJson === 'string'
      ? JSON.parse(listing.additionalDetailsJson)
      : listing.additionalDetailsJson
    return details && typeof details === 'object' && !Array.isArray(details)
      ? { ...details, ...listing }
      : listing
  } catch (error) {
    console.warn('Could not read saved project details.', error)
    return listing
  }
}

function toProjectPost(sourceListing) {
  const listing = getProjectListingDetails(sourceListing)
  const variety = String(listing.variety || '').trim()
  const specificType = variety.split(/\s*[-–—]\s*/, 1)[0].trim()
  const crop = specificType || String(listing.crop || listing.cropCategory || listing.title || 'Farm project').trim()
  const title = crop
  const quantity = Number(listing.quantity) || 0
  const quantityUnit = listing.quantityUnit || 'count'
  const price = Number(listing.reportedPrice ?? listing.price) || 0
  const priceUnit = listing.priceUnit || 'per unit'
  const normalizedPriceUnit = priceUnit.toLowerCase()
  const quantityInKg = quantity * (quantityUnit.toLowerCase().includes('quintal') ? 100 : 1)
  const saleValue = Math.round(
    normalizedPriceUnit.includes('per kg')
      ? quantityInKg * price
      : normalizedPriceUnit.includes('per quintal')
        ? (quantityInKg / 100) * price
        : quantity * price,
  )
  const location = String(
    listing.location ||
      [listing.village, listing.mandal, listing.district].filter(Boolean).join(', '),
  ).trim()
  const date = String(
    listing.createdAt || listing.completionDate || listing.startDate || new Date().toISOString(),
  ).slice(0, 10)
  const farmingType = listing.farmingType || 'Crop Farming'
  const isDairyCattleProject =
    farmingType === 'Dairy & Poultry Farming' && listing.cropCategory === 'Dairy Cattle'
  const quantityLabel = farmingType === 'Crop Farming'
    ? 'Harvest quantity'
    : farmingType === 'Animal Husbandry' || isDairyCattleProject
      ? 'Animals available'
      : 'Birds available'

  return {
    id: listing.id,
    listingType: 'project',
    isSample: false,
    farmer: listing.farmerName || 'Local Farmer',
    farmerId: getListingFarmerId(listing),
    farmerPhone: getListingFarmerPhone(listing),
    verified: false,
    crop,
    variety: variety && variety !== crop ? variety.slice(crop.length).replace(/^[\s\-–—]+/, '') : '',
    title,
    farmingType,
    subType: listing.cropCategory || '',
    specificType: crop,
    mandal: listing.mandal || location.split(',')[0].trim(),
    location,
    landAcres: Number(listing.cultivatedLand ?? listing.landAcres) || 0,
    quantity,
    quantityUnit,
    quantityLabel,
    price,
    priceUnit,
    cultivationCost: Number(listing.productionCost ?? listing.cultivationCost) || 0,
    costLabel: 'Production cost',
    saleValue,
    harvestDate: date,
    dateLabel: 'Project created',
    image: listing.image || listing.imageUrl || 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80&fm=jpg',
    note: listing.description || `${title} is a farmer-created project.`,
  }
}

const priceRanges = [
  { value: 'under-2000', label: 'Below ₹2,000' },
  { value: '2000-5000', label: '₹2,000–₹5,000' },
  { value: 'above-5000', label: 'Above ₹5,000' },
]
function getSearchValues() {
  const params = new URLSearchParams(window.location.search)
  return {
    mode: params.get('mode') === 'marketing' ? 'marketing' : 'farming',
    source: params.get('source') ?? '',
    farmingType: params.get('farmingType') ?? '',
    subType: params.get('subType') ?? '',
    specificType: params.get('specificType') ?? '',
    mandal: params.get('mandal') ?? '',
  }
}

function matchesPriceRange(price, range) {
  if (range === 'under-2000') return price < 2000
  if (range === '2000-5000') return price >= 2000 && price <= 5000
  return price > 5000
}

function FarmVisitRequestsPage() {
  const [user, setUser] = useState(getCurrentUser)
  const [visitState, setVisitState] = useState({ requests: [], loading: true, error: '' })

  useEffect(() => {
    let active = true

    async function syncRequests() {
      try {
        const requests = await fetchFarmVisitRequests()
        if (active) {
          setVisitState({ requests, loading: false, error: '' })
        }
      } catch (error) {
        console.error('Unable to refresh farm visit requests.', error)
        if (active) {
          setVisitState((current) => ({
            ...current,
            requests: getFarmVisitRequestsFromStorage(),
            loading: false,
            error: error?.message || 'Farm visit requests could not be loaded from the database.',
          }))
        }
      }
    }

    function handleEventSync() {
      setVisitState((current) => ({
        ...current,
        requests: getFarmVisitRequestsFromStorage(),
      }))
    }

    function syncUser() {
      setUser(getCurrentUser())
      syncRequests()
    }

    window.addEventListener(FARM_VISIT_REQUESTS_UPDATED_EVENT, handleEventSync)
    window.addEventListener(AUTH_CHANGE_EVENT, syncUser)
    syncUser()
    return () => {
      active = false
      window.removeEventListener(FARM_VISIT_REQUESTS_UPDATED_EVENT, handleEventSync)
      window.removeEventListener(AUTH_CHANGE_EVENT, syncUser)
    }
  }, [])

  const userId = user?.id || user?.userId ? String(user.id || user.userId) : ''
  const userPhone = normalizePhone(user?.mobile || user?.phone)
  const ownedRequests = visitState.requests.filter((request) =>
    (userId && request.farmerId && String(request.farmerId) === userId) ||
    (userPhone && normalizePhone(request.farmerPhone) === userPhone),
  )
  const ownRequests = visitState.requests.filter((request) =>
    (userId && request.visitorId && String(request.visitorId) === userId) ||
    (userPhone && normalizePhone(request.phone) === userPhone),
  )

  async function cancelRequest(requestId) {
    try {
      await cancelFarmVisitRequestInStorage(requestId)
      setVisitState((current) => ({
        ...current,
        requests: current.requests.map((request) =>
          request.id === requestId ? { ...request, status: 'cancelled' } : request,
        ),
        error: '',
      }))
    } catch (error) {
      console.error('Unable to cancel the farm visit request.', error)
      setVisitState((current) => ({
        ...current,
        error: 'This visit request could not be cancelled. Please try again.',
      }))
    }
  }

  async function respondToRequest(requestId, status) {
    try {
      await updateFarmVisitRequestStatusInStorage(requestId, status)
      setVisitState((current) => ({
        ...current,
        requests: current.requests.map((request) =>
          request.id === requestId
            ? { ...request, status, updatedAt: new Date().toISOString() }
            : request,
        ),
        error: '',
      }))
    } catch (error) {
      console.error('Unable to update the farm visit request.', error)
      setVisitState((current) => ({
        ...current,
        error: 'This visit request could not be updated. Please try again.',
      }))
    }
  }

  function renderRequest(request, isIncoming) {
    const statusLabel = {
      pending: 'Pending confirmation',
      accepted: 'Accepted',
      rejected: 'Rejected',
      cancelled: 'Cancelled',
    }[request.status] || 'Pending confirmation'

    return (
      <article className="flex flex-col gap-4 rounded-2xl border border-[#e0e7e9] bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between" key={request.id}>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-bold text-[#183b27]">{request.crop} farm visit</h3>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
              request.status === 'accepted'
                ? 'bg-[#eaf5ec] text-[#16894f]'
                : request.status === 'rejected' || request.status === 'cancelled'
                  ? 'bg-[#f1f3f2] text-[#657368]'
                  : 'bg-amber-50 text-amber-800'
            }`}>
              {statusLabel}
            </span>
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-[#657368]">
            <MapPin className="h-4 w-4 text-[#16894f]" />
            {request.mandal}, Telangana · {isIncoming
              ? `Requested by: ${request.visitorName || 'Visitor'}`
              : `Farmer: ${request.farmer}`}
          </p>
          {isIncoming && request.phone && (
            <p className="mt-1 text-sm text-[#657368]">Phone: {request.phone}</p>
          )}
          <p className="mt-2 text-sm text-[#526258]">
            Requested for {new Date(`${request.visitDate}T00:00:00`).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
            {request.visitTime && ` at ${formatVisitTime(request.visitTime)}`}
          </p>
          {request.message && <p className="mt-1 text-sm text-[#657368]">{request.message}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#16894f] px-4 text-sm font-semibold text-[#16894f] no-underline hover:bg-[#f4f8f5]"
            href={`/farm/${request.listingId}`}
          >
            View farm
          </a>
          {isIncoming && request.status === 'pending' ? (
            <>
              <button
                type="button"
                onClick={() => respondToRequest(request.id, 'accepted')}
                className="inline-flex min-h-10 items-center justify-center rounded-lg bg-[#16894f] px-4 text-sm font-semibold text-white hover:bg-[#117541]"
              >
                Accept
              </button>
              <button
                type="button"
                onClick={() => respondToRequest(request.id, 'rejected')}
                className="inline-flex min-h-10 items-center justify-center rounded-lg border border-red-200 px-4 text-sm font-semibold text-red-700 hover:bg-red-50"
              >
                Reject
              </button>
            </>
          ) : !isIncoming && request.status === 'pending' ? (
            <button
              type="button"
              onClick={() => cancelRequest(request.id)}
              className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#d6dfe5] px-4 text-sm font-semibold text-[#657368] hover:bg-[#f5f8fa]"
            >
              Cancel request
            </button>
          ) : null}
        </div>
      </article>
    )
  }

  return (
    <main className="min-h-screen bg-[#f5f8fa] pb-16">
      <div className="mx-auto max-w-[1100px] px-4 py-6 sm:px-6 lg:px-8">
        <a
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#16894f] hover:underline"
          href="/results"
          onClick={(event) => navigateWithinApp(event, '/results')}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to farm search
        </a>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#16894f]">Your farm visits</p>
            <h1 className="mt-1 text-2xl font-bold text-[#183b27] sm:text-3xl">My Scheduled Visits</h1>
            <p className="mt-1 text-sm text-[#657368]">Review requests you sent and visits requested for your listings.</p>
          </div>
          <a
            href="/results"
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[#16894f] px-4 text-sm font-semibold text-white no-underline hover:bg-[#117541]"
          >
            Find farms
          </a>
        </div>

        {visitState.error && (
          <p className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700" role="alert">{visitState.error}</p>
        )}

        {ownedRequests.length > 0 && (
          <section className="mt-6 space-y-4">
            <h2 className="text-lg font-bold text-[#183b27]">Requests for your farm listings</h2>
            {ownedRequests.map((request) => renderRequest(request, true))}
          </section>
        )}

        {ownRequests.length > 0 && (
          <section className="mt-6 space-y-4">
            <h2 className="text-lg font-bold text-[#183b27]">Visits you requested</h2>
            {ownRequests.map((request) => renderRequest(request, false))}
          </section>
        )}

        {ownedRequests.length === 0 && ownRequests.length === 0 && !visitState.error ? (
          <div className="mt-6 rounded-2xl border border-dashed border-[#cbd7d1] bg-white px-6 py-12 text-center">
            <CalendarDays className="mx-auto h-8 w-8 text-[#8ba397]" />
            <h2 className="mt-3 text-lg font-bold text-[#183b27]">No farm visits yet</h2>
            <p className="mt-1 text-sm text-[#657368]">Open a farm listing to request a visit.</p>
            <a className="mt-5 inline-flex min-h-10 items-center justify-center rounded-lg bg-[#16894f] px-4 text-sm font-semibold text-white no-underline hover:bg-[#117541]" href="/results">
              Browse farm listings
            </a>
          </div>
        ) : null}
      </div>
    </main>
  )
}

function FarmListingDetail({ post: initialPost, listings = harvestPosts, detailId, loading = false }) {
  const [fetchedListing, setFetchedListing] = useState(() => ({
    detailId,
    post: null,
    loading: Boolean(detailId && !initialPost),
  }))
  const post = initialPost || (
    fetchedListing.detailId === detailId ? fetchedListing.post : null
  )
  const fetching = Boolean(
    detailId &&
    !initialPost &&
    (fetchedListing.detailId !== detailId || fetchedListing.loading),
  )
  const [user, setUser] = useState(getSavedUser)
  const isFarmerUser = user?.role?.trim().toLowerCase() === 'farmer'
  const isOwnListing = (listing) => {
    if (!listing || !user) return false

    const userId = String(user.id || user.userId || '')
    const userPhone = normalizePhone(user.mobile || user.phone)
    const listingFarmerId = getListingFarmerId(listing)
    const listingFarmerPhone = normalizePhone(getListingFarmerPhone(listing))
    const userName = String(user.fullName || user.name || '').trim().toLowerCase()
    const listingName = String(listing.farmer || '').trim().toLowerCase()

    return Boolean(
      (userId && listingFarmerId && userId === listingFarmerId) ||
      (userPhone && listingFarmerPhone && userPhone === listingFarmerPhone) ||
      (listingFarmerId === '' && listingFarmerPhone === '' && userName && listingName === userName),
    )
  }
  const postIsOwnedByCurrentUser = isOwnListing(post)
  const [isContactModalOpen, setIsContactModalOpen] = useState(() =>
    Boolean(getSavedUser() && new URLSearchParams(window.location.search).get('contact') === '1'),
  )
  const [isSubmittingVisit, setIsSubmittingVisit] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (initialPost || !detailId) return undefined

    let cancelled = false
    let fetchedPost = null
    businessListingApi
      .getListingById(detailId)
      .then((res) => {
        const item = res?.data || res
        if (item && (item.crop || item.title || item.id)) {
          fetchedPost = toMarketPost(item)
        }
      })
      .catch((err) => {
        console.warn('Unable to load listing details from backend:', err)
      })
      .finally(() => {
        if (!cancelled) {
          setFetchedListing({ detailId, post: fetchedPost, loading: false })
        }
      })

    return () => {
      cancelled = true
    }
  }, [initialPost, detailId])

  useEffect(() => {
    function syncUser() {
      const savedUser = getSavedUser()
      setUser(savedUser)
      if (savedUser && new URLSearchParams(window.location.search).get('contact') === '1') {
        setIsContactModalOpen(true)
      }
    }

    window.addEventListener('raithanna-auth-change', syncUser)
    syncUser()

    return () => {
      window.removeEventListener('raithanna-auth-change', syncUser)
    }
  }, [])

  useEffect(() => {
    if (!user) return

    const currentUrl = new URL(window.location.href)
    if (currentUrl.searchParams.get('contact') !== '1') return

    currentUrl.searchParams.delete('contact')
    window.history.replaceState(
      window.history.state,
      '',
      `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`,
    )
  }, [user])

  useEffect(() => {
    if (isFarmerUser && window.location.hash === '#schedule-visit') {
      document.getElementById('schedule-visit')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [isFarmerUser, post?.id])

  async function scheduleVisit(event) {
    event.preventDefault()
    setConfirmation('')
    setErrorMessage('')
    setIsSubmittingVisit(true)

    const form = event.currentTarget
    const formData = new FormData(form)

    try {
      await createFarmVisitRequest({
        listingId: post.id,
        crop: post.crop,
        farmer: post.farmer,
        farmerId: getListingFarmerId(post),
        farmerPhone: getListingFarmerPhone(post),
        mandal: post.mandal,
        visitorName: formData.get('visitorName'),
        phone: formData.get('phone'),
        visitorId: user?.id ? String(user.id) : '',
        visitDate: formData.get('visitDate'),
        visitTime: formData.get('visitTime'),
        message: formData.get('message'),
      })
      setConfirmation(`Farm visit request sent to ${post.farmer} for scheduling.`)
      form.reset()
    } catch (error) {
      console.error('Unable to save the farm visit request.', error)
      setErrorMessage(error?.message || 'We could not save this request in the current session. Please try again.')
    } finally {
      setIsSubmittingVisit(false)
    }
  }


  if (fetching || (loading && !post)) {
    return (
      <main className="min-h-screen bg-[#f5f8fa] px-4 py-16">
        <div className="mx-auto max-w-2xl rounded-2xl bg-white p-12 text-center shadow-sm">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[#16894f] border-t-transparent" />
          <p className="mt-3 text-sm font-medium text-[#657368]">Loading crop listing details from database...</p>
        </div>
      </main>
    )
  }

  if (!post) {
    return (
      <main className="min-h-screen bg-[#f5f8fa] px-4 py-16">
        <div className="mx-auto max-w-2xl rounded-2xl bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-[#183b27]">Farm listing not found</h1>
          <p className="mt-2 text-sm text-[#657368]">This listing may have been removed or the link may be incorrect.</p>
          <a className="mt-5 inline-flex items-center gap-2 font-semibold text-[#16894f] hover:underline" href="/results?mode=marketing">
            <ArrowLeft className="h-4 w-4" />
            Back to search results
          </a>
        </div>
      </main>
    )
  }

  const saleValue = getSaleValue(post)
  const netReturn = saleValue - post.cultivationCost
  const isMarketListing = post.listingType === 'market'
  const isProjectListing = post.listingType === 'project'
  const listingModeQuery = isMarketListing ? '?mode=marketing' : ''
  const relatedListings = listings
    .filter((listing) =>
      listing.id !== post.id &&
      listing.listingType === post.listingType &&
      (listing.farmingType === post.farmingType || listing.subType === post.subType),
    )
    .slice(0, 3)
  const localDate = new Date()
  localDate.setMinutes(localDate.getMinutes() - localDate.getTimezoneOffset())
  const today = localDate.toISOString().slice(0, 10)

  return (
    <main className="min-h-screen bg-[#f5f8fa] pb-16">
      <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <a
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#16894f] hover:underline"
            href={`/results${listingModeQuery}`}
            onClick={(event) => navigateWithinApp(event, `/results${listingModeQuery}`)}
          >
            <ArrowLeft className="h-4 w-4" />
            Back to search results
          </a>
        </div>

        <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.9fr)]">
          <section className="overflow-hidden rounded-2xl border border-[#e0e7e9] bg-white shadow-sm">
            <img
              src={post.image}
              alt={`${post.crop} field in ${post.mandal}`}
              className="h-[280px] w-full object-cover sm:h-[420px]"
            />
            <div className="p-5 sm:p-7">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#16894f]">{isMarketListing ? 'Crop for sale' : 'Farm listing details'}</p>
              <h2 className="mt-2 text-2xl font-bold text-[#183b27]">{isMarketListing ? 'Crop and sale details' : 'Farm and production overview'}</h2>
              <p className="mt-2 text-sm leading-6 text-[#526258]">{post.note}</p>

              <dl className="mt-6 grid gap-3 sm:grid-cols-2">
                {[
                  ['Farming type', post.farmingType],
                  ['Crop category', post.subType],
                  ['Crop / variety', `${post.crop}${post.variety ? ` · ${post.variety}` : ''}`],
                  ...(isMarketListing && post.organicStatus
                    ? [['Organic status', post.organicStatus]]
                    : []),
                  ['Location', post.location || `${post.mandal}, Telangana`],
                  ['Cultivated land', `${post.landAcres} acres`],
                  [post.quantityLabel ?? 'Harvest quantity', `${getQuantity(post).toLocaleString('en-IN')} ${getQuantityUnit(post)}`],
                  [post.dateLabel ?? 'Harvest date', new Date(`${post.harvestDate}T00:00:00`).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })],
                  [isMarketListing ? 'Listing type' : post.costLabel ?? 'Cultivation cost', isMarketListing ? 'Direct farmer sale' : formatRupees(post.cultivationCost)],
                ].map(([label, value]) => (
                  <div className="rounded-xl bg-[#f4f8f5] p-4" key={label}>
                    <dt className="text-xs font-medium text-[#748276]">{label}</dt>
                    <dd className="mt-1 text-sm font-bold text-[#26352a]">{value}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-4 rounded-xl border border-[#dcecdf] bg-[#f7fbf7] p-4">
                <p className="text-sm text-[#526258]">
                  {isMarketListing ? 'Asking price' : isProjectListing ? 'Reported price' : 'Reported price per quintal'}
                </p>
                <p className="mt-1 text-xl font-bold text-[#16894f]">{formatRupees(getPrice(post))} {getPriceUnit(post)}</p>
                <p className="mt-2 text-sm text-[#526258]">
                  {isMarketListing
                    ? `Estimated value of available crop ${formatRupees(saleValue)}`
                    : `Estimated ${isProjectListing ? 'project' : 'sale'} value ${formatRupees(saleValue)} · Return after costs ${formatRupees(netReturn)}`}
                </p>
              </div>
            </div>
          </section>

          <aside className="space-y-5">
            <section className="rounded-2xl border border-[#e0e7e9] bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <span className="rounded-full bg-[#eaf5ec] px-3 py-1.5 text-xs font-bold uppercase text-[#16894f]">
                  {isMarketListing ? 'For sale' : post.farmingType}
                </span>
                {post.isSample ? (
                  <span className="rounded-full bg-[#fff7e6] px-3 py-1.5 text-xs font-semibold text-[#8a5a00]">Sample listing</span>
                ) : post.verified === false ? (
                  <span className="rounded-full bg-[#eaf5ec] px-3 py-1.5 text-xs font-semibold text-[#16894f]">Farmer listing</span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#16894f]">
                    <BadgeCheck className="h-4 w-4" />
                    Verified farmer
                  </span>
                )}
              </div>
              <h1 className="mt-4 text-2xl font-bold text-[#183b27]">
                {getListingTitle(post)}
              </h1>
              <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-[#526258]">
                <Sprout className="h-4 w-4 text-[#16894f]" />
                {post.farmer}
              </p>
              <p className="mt-2 flex items-center gap-2 text-sm text-[#657368]">
                <MapPin className="h-4 w-4 text-[#16894f]" />
                {post.location || `${post.mandal}, Telangana`}
              </p>
              <div className="mt-4 flex items-center justify-between rounded-xl bg-[#f4f8f5] px-4 py-3">
                <span className="text-sm text-[#657368]">{isMarketListing ? 'Asking price' : 'Price received'}</span>
                <strong className="text-lg text-[#16894f]">{formatRupees(getPrice(post))} {getPriceUnit(post)}</strong>
              </div>
              {!postIsOwnedByCurrentUser && (
                <>
                  <a
                    href={isMarketListing ? (user ? '/buyer' : '/login?role=Buyer&returnTo=%2Fbuyer') : isFarmerUser ? '#schedule-visit' : getFarmActionLoginPath(post.id, 'schedule')}
                    className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#16894f] px-4 text-sm font-bold text-white no-underline transition-colors hover:bg-[#117541]"
                  >
                    <CalendarCheck className="h-4 w-4" />
                    {isMarketListing ? 'Order Request' : 'Schedule Farm Visit'}
                  </a>
                  {!isMarketListing && (user ? (
                    <button
                      type="button"
                      onClick={() => {
                        setIsContactModalOpen(true)
                      }}
                      className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#16894f] px-4 text-sm font-semibold text-[#16894f] hover:bg-[#f4f8f5]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Contact Farmer
                    </button>
                  ) : (
                    <a
                      href={getFarmActionLoginPath(post.id, 'contact')}
                      className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-[#16894f] px-4 text-sm font-semibold text-[#16894f] no-underline hover:bg-[#f4f8f5]"
                    >
                      Contact Farmer
                    </a>
                  ))}
                </>
              )}
            </section>

            {isFarmerUser && !isMarketListing && !postIsOwnedByCurrentUser ? <section id="schedule-visit" className="scroll-mt-24 rounded-2xl border border-[#e0e7e9] bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-[#16894f]" />
                <h2 className="text-lg font-bold text-[#183b27]">Schedule a farm visit</h2>
              </div>
              <p className="mt-1 text-sm text-[#657368]">
                Choose a preferred date and time to request a visit with {post.farmer}.
              </p>

              <form className="mt-5 space-y-4" onSubmit={scheduleVisit}>
                <label className="block text-sm font-bold text-[#26352a]">
                  Your name
                  <input
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#ccd7e2] px-3 text-base font-semibold text-[#183b27] caret-[#16894f] placeholder:text-[#7b8780] outline-none focus:border-[#16894f] focus:ring-2 focus:ring-[#16894f]/20"
                    defaultValue={user?.fullName || user?.name || ''}
                    name="visitorName"
                    autoComplete="name"
                    required
                  />
                </label>
                <label className="block text-sm font-bold text-[#26352a]">
                  Phone number
                  <input
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#ccd7e2] px-3 text-base font-semibold text-[#183b27] caret-[#16894f] placeholder:text-[#7b8780] outline-none focus:border-[#16894f] focus:ring-2 focus:ring-[#16894f]/20"
                    defaultValue={user?.mobile || user?.phone || ''}
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    required
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm font-bold text-[#26352a]">
                    Preferred date
                    <input
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#ccd7e2] px-3 text-sm font-semibold text-[#183b27] outline-none focus:border-[#16894f] focus:ring-2 focus:ring-[#16894f]/20"
                      name="visitDate"
                      type="date"
                      min={today}
                      required
                    />
                  </label>
                  <label className="block text-sm font-bold text-[#26352a]">
                    Preferred time
                    <span className="relative mt-1.5 flex h-11 items-center rounded-xl border border-[#ccd7e2]">
                      <Clock3 className="pointer-events-none absolute left-3 h-4 w-4 text-[#71839a]" />
                      <select
                        className="h-full w-full rounded-xl bg-transparent pl-9 pr-3 text-sm font-semibold text-[#183b27] outline-none focus:ring-2 focus:ring-[#16894f]/20"
                        name="visitTime"
                        defaultValue=""
                        required
                      >
                        <option value="" disabled>Select a time</option>
                        <option value="08:00-10:00">8:00 AM - 10:00 AM</option>
                        <option value="10:00-12:00">10:00 AM - 12:00 PM</option>
                        <option value="12:00-14:00">12:00 PM - 2:00 PM</option>
                        <option value="14:00-16:00">2:00 PM - 4:00 PM</option>
                        <option value="16:00-18:00">4:00 PM - 6:00 PM</option>
                      </select>
                    </span>
                  </label>
                </div>
                <label className="block text-sm font-bold text-[#26352a]">
                  Message (optional)
                  <textarea
                    className="mt-1.5 min-h-20 w-full rounded-xl border border-[#ccd7e2] px-3 py-2 text-sm font-medium text-[#183b27] placeholder:text-[#7b8780] outline-none focus:border-[#16894f] focus:ring-2 focus:ring-[#16894f]/20"
                    name="message"
                    rows="3"
                    placeholder="Tell the farmer what you would like to discuss."
                  />
                </label>

                {errorMessage && (
                  <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">{errorMessage}</p>
                )}
                {confirmation && (
                  <p className="rounded-xl bg-[#eaf5ec] p-3 text-sm font-semibold text-[#17643d]" role="status">
                    {confirmation}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={isSubmittingVisit}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#16894f] px-4 text-sm font-bold text-white transition-colors hover:bg-[#117541] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <CalendarCheck className="h-4 w-4" />
                  {isSubmittingVisit ? 'Sending request...' : 'Request Visit'}
                </button>
                <p className="text-xs leading-5 text-[#718078]">
                  Saved in this browser profile. The farmer can review it under My Scheduled Visits from this same profile.
                </p>
              </form>
            </section> : null}
          </aside>
        </div>

        <section className="mt-9">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#16894f]">More options</p>
              <h2 className="mt-1 text-2xl font-bold text-[#183b27]">Similar farm listings</h2>
            </div>
            <a className="text-sm font-semibold text-[#16894f] hover:underline" href="/results">View all listings →</a>
          </div>
          {relatedListings.length > 0 ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {relatedListings.map((listing) => (
                <article className="overflow-hidden rounded-2xl border border-[#e0e7e9] bg-white shadow-sm" key={listing.id}>
                  <img className="h-44 w-full object-cover" src={listing.image} alt={`${listing.crop} crop`} />
                  <div className="p-4">
                    <p className="text-xs font-semibold text-[#16894f]">{listing.farmingType}</p>
                    <h3 className="mt-1 text-lg font-bold text-[#183b27]">{getListingTitle(listing)}</h3>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-[#657368]">
                      <MapPin className="h-4 w-4 text-[#16894f]" />
                      {listing.mandal}, Telangana
                    </p>
                    <p className="mt-2 text-sm text-[#526258]">
                      {listing.landAcres} acres · {getQuantity(listing).toLocaleString('en-IN')} {getQuantityUnit(listing)} · {formatRupees(getPrice(listing))} {getPriceUnit(listing)}
                    </p>
                    <div className={`mt-4 grid gap-2 ${isOwnListing(listing) ? 'grid-cols-1' : 'grid-cols-2'}`}>
                      <a
                        className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#d6dfe5] px-3 text-sm font-semibold text-[#526258] no-underline hover:bg-[#f4f8f5]"
                        href={`/farm/${listing.id}${listing.listingType === 'market' ? '?mode=marketing' : ''}`}
                      >
                        View details
                      </a>
                      {!isOwnListing(listing) && (
                        <a
                          className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg bg-[#16894f] px-3 text-sm font-semibold text-white no-underline hover:bg-[#117541]"
                          href={listing.listingType === 'market'
                            ? (user ? '/buyer' : '/login?role=Buyer&returnTo=%2Fbuyer')
                            : isFarmerUser ? `/farm/${listing.id}#schedule-visit` : getFarmActionLoginPath(listing.id, 'schedule')}
                        >
                          <CalendarCheck className="h-4 w-4" />
                          {listing.listingType === 'market' ? 'Schedule purchase' : 'Schedule visit'}
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-4 rounded-xl bg-white p-5 text-sm text-[#657368]">
              No similar listings are available right now.
            </p>
          )}
        </section>
      </div>
      {isContactModalOpen && user && !postIsOwnedByCurrentUser ? (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#10251a]/55 px-4 py-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsContactModalOpen(false)
          }}
        >
          <section
            aria-labelledby="contact-farmer-title"
            aria-modal="true"
            className="max-h-full w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
            role="dialog"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#16894f]">Farm listing enquiry</p>
                <h2 className="mt-1 text-xl font-bold text-[#183b27]" id="contact-farmer-title">Contact {post.farmer}</h2>
                <p className="mt-1 text-sm text-[#657368]">{post.crop} · {post.location || `${post.mandal}, Telangana`}</p>
              </div>
              <button
                aria-label="Close contact form"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#526258] hover:bg-[#f4f8f5]"
                onClick={() => setIsContactModalOpen(false)}
                type="button"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-5 overflow-hidden rounded-2xl border border-[#dfe8e2] bg-white shadow-[0_8px_24px_rgba(31,74,49,0.08)]">
              <div className="flex items-center gap-3 bg-[#f1f8f3] px-4 py-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#16894f] text-white">
                  <UserRound className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#687b91]">Listing posted by</p>
                  <p className="mt-0.5 truncate text-base font-bold text-[#183b27]">{post.farmer || 'Local Farmer'}</p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#edf6ef] text-[#16894f]">
                    <Phone className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#7a877f]">Mobile number</p>
                    <p className="mt-0.5 text-sm font-bold text-[#183b27]">
                      {post.farmerPhone
                        ? `+91 ${String(post.farmerPhone).replace(/\D/g, '').slice(-10)}`
                        : 'Phone number not provided'}
                    </p>
                  </div>
                </div>
                {post.farmerPhone && (
                  <a
                    className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#16894f] px-4 text-sm font-bold text-white no-underline hover:bg-[#117541]"
                    href={`tel:+91${String(post.farmerPhone).replace(/\D/g, '').slice(-10)}`}
                  >
                    <Phone className="h-4 w-4" />
                    Call
                  </a>
                )}
              </div>
            </div>
          </section>
        </div>
      ) : null}
    </main>
  )
}

function ResultPage({ detailId, showFarmVisits = false }) {
  const searchValues = getSearchValues()
  const isAgricultureHelpPage = searchValues.source === 'agriculture-help'
  const isMarketingMode = searchValues.mode === 'marketing' && !isAgricultureHelpPage
  const [user, setUser] = useState(getCurrentUser)
  const [loading, setLoading] = useState(true)
  const [savedCropListings, setSavedCropListings] = useState(() => {
    try {
      return getBusinessListings('crops')
        .filter((listing) => listing?.id && listing.crop && Number(listing.quantity) > 0)
        .map(toMarketPost)
    } catch (error) {
      console.error('Unable to load farmer crop listings in search results.', error)
      return []
    }
  })
  const [savedProjectListings, setSavedProjectListings] = useState(() => {
    try {
      return getBusinessListings('projects')
        .filter((listing) => listing?.id)
        .map(toProjectPost)
    } catch (error) {
      console.error('Unable to load farmer project listings in search results.', error)
      return []
    }
  })
  const [savedListingsError, setSavedListingsError] = useState('')

  useEffect(() => {
    function syncUser() {
      setUser(getCurrentUser())
    }

    window.addEventListener('raithanna-auth-change', syncUser)
    syncUser()
    return () => {
      window.removeEventListener('raithanna-auth-change', syncUser)
    }
  }, [])

  useEffect(() => {
    function refreshListings() {
      try {
        const cropListings = getBusinessListings('crops')
          .filter((listing) => listing?.id && listing.crop && Number(listing.quantity) > 0)
          .map(toMarketPost)
        const projectListings = getBusinessListings('projects')
          .filter((listing) => listing?.id)
          .map(toProjectPost)
        setSavedCropListings(cropListings)
        setSavedProjectListings(projectListings)
        setSavedListingsError('')
      } catch (error) {
        console.error('Unable to load farmer listings in search results.', error)
        setSavedListingsError('Your submitted farming listings could not be loaded.')
      } finally {
        setLoading(false)
      }
    }

    refreshListings()
    Promise.all([
      syncBusinessListingsFromBackend('crops'),
      syncBusinessListingsFromBackend('projects'),
    ])
      .then(() => refreshListings())
      .catch((err) => {
        console.warn('Backend sync error:', err)
        setLoading(false)
      })

    const interval = setInterval(() => {
      Promise.all([
        syncBusinessListingsFromBackend('crops'),
        syncBusinessListingsFromBackend('projects'),
      ]).then(refreshListings).catch(() => {})
    }, 4000)

    window.addEventListener(BUSINESS_LISTING_UPDATED_EVENT, refreshListings)
    window.addEventListener('focus', refreshListings)
    return () => {
      clearInterval(interval)
      window.removeEventListener(BUSINESS_LISTING_UPDATED_EVENT, refreshListings)
      window.removeEventListener('focus', refreshListings)
    }
  }, [])

  const allListings = [...harvestPosts, ...savedCropListings, ...savedProjectListings]
  const modeListings = allListings.filter((post) => {
    if (isMarketingMode) {
      return post.listingType !== 'project' && (post.listingType === 'market' || post.price !== undefined)
    }
    return post.listingType !== 'market'
  })
  const farmingTypes = [...new Set(modeListings.map(({ farmingType }) => farmingType))]
  const crops = [...new Set(modeListings.map(({ crop }) => crop))]
  const mandals = [...new Set(modeListings.map(({ mandal }) => mandal))]
  const [selectedFarmingTypes, setSelectedFarmingTypes] = useState([])
  const [selectedCrops, setSelectedCrops] = useState([])
  const [selectedMandals, setSelectedMandals] = useState([])
  const [selectedPriceRanges, setSelectedPriceRanges] = useState([])
  const [sortBy, setSortBy] = useState('latest')

  const results = modeListings
    .filter((post) => {
      if (searchValues.farmingType && searchValues.farmingType !== 'All Farming Types' && post.farmingType?.toLowerCase() !== searchValues.farmingType.toLowerCase()) return false
      if (searchValues.subType && post.subType && post.subType.toLowerCase() !== searchValues.subType.toLowerCase()) return false
      if (searchValues.specificType && post.specificType?.toLowerCase() !== searchValues.specificType.toLowerCase()) return false
      if (searchValues.mandal && post.mandal && !post.location?.toLowerCase().includes(searchValues.mandal.toLowerCase())) return false
      if (selectedFarmingTypes.length && !selectedFarmingTypes.includes(post.farmingType)) return false
      if (selectedCrops.length && !selectedCrops.some((c) => c.toLowerCase() === post.crop?.toLowerCase())) return false
      if (selectedMandals.length && !selectedMandals.includes(post.mandal)) return false
      if (
        selectedPriceRanges.length &&
        !selectedPriceRanges.some((range) => matchesPriceRange(getPrice(post), range))
      ) return false
      return true
    })
    .sort((first, second) => {
      if (sortBy === 'price') return getPrice(second) - getPrice(first)
      if (sortBy === 'quantity') return getQuantity(second) - getQuantity(first)
      return second.harvestDate.localeCompare(first.harvestDate)
    })
  const totalQuantityKg = results.reduce((total, post) => {
    const quantity = Number(getQuantity(post))
    if (!Number.isFinite(quantity)) return total
    return total + quantity * (getQuantityUnit(post) === 'quintals' ? 100 : 1)
  }, 0)
  const formattedTotalQuantity = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(totalQuantityKg)

  function toggleSelection(setSelection, value, checked) {
    setSelection((current) =>
      checked
        ? [...current, value]
        : current.filter((item) => item !== value),
    )
  }

  function clearFilters() {
    setSelectedFarmingTypes([])
    setSelectedCrops([])
    setSelectedMandals([])
    setSelectedPriceRanges([])
  }

  const activeSearchTerms = [
    searchValues.farmingType && searchValues.farmingType !== 'All Farming Types' ? searchValues.farmingType : '',
    searchValues.subType,
    searchValues.specificType,
    searchValues.mandal,
  ].filter(Boolean)

  if (showFarmVisits) {
    return <FarmVisitRequestsPage />
  }

  if (detailId) {
    const foundPost = allListings.find(({ id }) => String(id) === String(detailId))
    return <FarmListingDetail
      post={foundPost}
      detailId={detailId}
      listings={allListings}
      loading={loading}
    />
  }

  return (
    <main className="min-h-screen bg-[#f5f8fa] pb-16">
      <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8">
        <FarmingSearchBox
          initialValues={searchValues}
          showMarketingOption={!isAgricultureHelpPage}
        />
        {savedListingsError && (
          <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">
            {savedListingsError}
          </p>
        )}

        <div className="mt-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-[#66758a]">
              <a className="text-[#16894f] hover:underline" href="/">Home</a>
              <span className="px-2">›</span>
              {isMarketingMode ? 'Crop Marketing' : 'Farming Listings'}
            </p>
            <h1 className="mt-2 text-2xl font-bold text-[#183b27] sm:text-3xl">
              {results.length} {isMarketingMode ? 'crops for sale' : 'farming listings found'}
            </h1>
            {activeSearchTerms.length > 0 && (
              <p className="mt-1 text-sm text-[#657368]">
                Matching {activeSearchTerms.join(' · ')}
              </p>
            )}
          </div>
          <div className="flex flex-col items-end gap-2">
            {!isMarketingMode && user && (
              <a
                className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#16894f] bg-white px-3 text-sm font-semibold text-[#16894f] no-underline hover:bg-[#f4f8f5]"
                href="/farm-visits"
                onClick={(event) => navigateWithinApp(event, '/farm-visits')}
              >
                My Scheduled Visits
              </a>
            )}
            <div className="flex flex-wrap items-center justify-end gap-3">
              {isMarketingMode && (
                <div
                  aria-live="polite"
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#dcecdf] bg-white px-3 py-2 text-sm"
                  role="status"
                >
                  <Package className="h-4 w-4 text-[#16894f]" />
                  <span className="text-[#657368]">Total quantity</span>
                  <strong className="text-[#16894f]">{formattedTotalQuantity} kg</strong>
                </div>
              )}
              <label className="flex items-center gap-2 rounded-xl border border-[#d6dfe5] bg-white px-3 py-2 text-sm text-[#657368]">
                Sort by
                <select
                  aria-label="Sort farming listings"
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                  className="bg-transparent font-semibold text-[#183b27] outline-none"
                >
                  <option value="latest">{isMarketingMode ? 'Latest listing' : 'Latest harvest'}</option>
                  <option value="price">Highest price</option>
                  <option value="quantity">Largest quantity</option>
                </select>
              </label>
            </div>
          </div>
        </div>

        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section aria-label={isMarketingMode ? 'Crops for sale' : 'Farming listings'} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {results.map((post) => {
                const saleValue = getSaleValue(post)
                const netReturn = saleValue - post.cultivationCost

                return (
                  <article
                    className="flex flex-col overflow-hidden rounded-2xl border border-[#e0e7e9] bg-white shadow-sm"
                    key={post.id}
                  >
                    <img
                      src={post.image}
                      alt={isMarketingMode ? `${post.crop} for sale` : `${post.crop} farming activity`}
                      className="h-48 w-full object-cover"
                    />
                    <div className="flex min-w-0 flex-1 flex-col p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#26352a]">
                          <Sprout className="h-4 w-4 text-[#16894f]" />
                          {post.farmer}
                          {post.verified !== false && (
                            <BadgeCheck className="h-4 w-4 text-[#16894f]" aria-label="Verified farmer" />
                          )}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs text-[#748276]">
                          <CalendarDays className="h-3.5 w-3.5" />
                          {post.dateLabel ?? 'Harvested'} {new Date(`${post.harvestDate}T00:00:00`).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>

                      <h2 className="mt-3 text-xl font-bold text-[#183b27]">
                        {getListingTitle(post)}
                      </h2>
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-[#657368]">
                        <MapPin className="h-4 w-4 shrink-0 text-[#16894f]" />
                        {post.location || `${post.mandal}, Telangana`}
                        <span className="mx-1 text-[#c2ccc6]">|</span>
                        {post.farmingType}
                      </p>

                      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <div className="rounded-xl bg-[#f4f8f5] p-3">
                          <p className="text-[11px] font-medium text-[#748276]">Land cultivated</p>
                          <p className="mt-1 flex items-center gap-1 text-sm font-bold text-[#26352a]">
                            <Ruler className="h-3.5 w-3.5 text-[#16894f]" />
                            {post.landAcres} acres
                          </p>
                        </div>
                        <div className="rounded-xl bg-[#f4f8f5] p-3">
                          <p className="text-[11px] font-medium text-[#748276]">{post.quantityLabel ?? (isMarketingMode ? 'Available to sell' : 'Quantity harvested')}</p>
                          <p className="mt-1 text-sm font-bold text-[#26352a]">
                            {getQuantity(post).toLocaleString('en-IN')} {getQuantityUnit(post)}
                          </p>
                        </div>
                        <div className="rounded-xl bg-[#f4f8f5] p-3">
                          <p className="text-[11px] font-medium text-[#748276]">
                            {isMarketingMode ? 'Asking price' : post.listingType === 'project' ? 'Reported price' : 'Price received'}
                          </p>
                          <p className="mt-1 text-sm font-bold text-[#16894f]">
                            {formatRupees(getPrice(post))} {getPriceUnit(post)}
                          </p>
                        </div>
                        <div className="rounded-xl bg-[#f4f8f5] p-3">
                          <p className="text-[11px] font-medium text-[#748276]">{isMarketingMode ? 'Listing type' : post.costLabel ?? 'Cultivation cost'}</p>
                          <p className="mt-1 text-sm font-bold text-[#26352a]">
                            {isMarketingMode ? post.listingTypeLabel || 'Direct farmer sale' : formatRupees(post.cultivationCost)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 rounded-xl border border-[#dcecdf] bg-[#f7fbf7] px-3 py-2.5 text-sm">
                        <span className="inline-flex items-center gap-1.5 text-[#526258]">
                          <IndianRupee className="h-4 w-4 text-[#16894f]" />
                          {isMarketingMode ? 'Estimated crop value:' : post.listingType === 'project' ? 'Estimated project value:' : 'Estimated value:'}
                          <strong className="text-[#183b27]">{formatRupees(saleValue)}</strong>
                        </span>
                        <span className="font-semibold text-[#16894f]">
                          {isMarketingMode ? `Farmer: ${post.farmer}` : `Est. return after costs: ${formatRupees(netReturn)}`}
                        </span>
                      </div>

                      <p className="mt-3 text-sm leading-6 text-[#526258]">
                        “{post.note}”
                      </p>
                      <div className="mt-auto flex justify-end border-t border-[#edf0ef] pt-4">
                        <a
                          className="inline-flex items-center justify-center rounded-lg bg-[#16894f] px-4 py-2 text-sm font-semibold text-white no-underline transition-colors hover:bg-[#117541]"
                          href={`/farm/${post.id}${isMarketingMode ? '?mode=marketing' : ''}`}
                        >
                          View details
                        </a>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>

            {loading && results.length === 0 ? (
              <div className="rounded-2xl border border-[#e0e7e9] bg-white px-6 py-16 text-center">
                <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-[#16894f] border-t-transparent" />
                <p className="mt-3 text-sm text-[#657368]">Loading latest farmer listings from database...</p>
              </div>
            ) : results.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#cbd7d1] bg-white px-6 py-12 text-center">
                <Search className="mx-auto h-8 w-8 text-[#8ba397]" />
                <h2 className="mt-3 text-lg font-bold text-[#183b27]">{isMarketingMode ? 'No matching crops for sale found' : 'No matching farming listings found'}</h2>
                <p className="mt-1 text-sm text-[#657368]">
                  {isMarketingMode ? 'Try different crop or location selections.' : 'Try different farming selections or clear the filters.'}
                </p>
              </div>
            ) : null}
          </section>

          <aside className="rounded-2xl border border-[#e0e7e9] bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between border-b border-[#edf0ef] pb-4">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold text-[#183b27]">
                  <SlidersHorizontal className="h-4 w-4 text-[#16894f]" />
                  Filters
                </h2>
                <p className="mt-1 text-xs text-[#718078]">{results.length} {isMarketingMode ? 'crops for sale' : 'farming listings'}</p>
              </div>
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-[#16894f] hover:underline"
              >
                Clear all
              </button>
            </div>

            <fieldset className="border-b border-[#edf0ef] py-4">
              <legend className="mb-3 text-xs font-bold uppercase tracking-wide text-[#526258]">
                Farming type
              </legend>
              <div className="space-y-2.5">
                {farmingTypes.map((type) => (
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#526258]" key={type}>
                    <input
                      type="checkbox"
                      checked={selectedFarmingTypes.includes(type)}
                      onChange={(event) => toggleSelection(setSelectedFarmingTypes, type, event.target.checked)}
                      className="h-4 w-4 accent-[#16894f]"
                    />
                    {type}
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="border-b border-[#edf0ef] py-4">
              <legend className="mb-3 text-xs font-bold uppercase tracking-wide text-[#526258]">
                Crop / product
              </legend>
              <div className="max-h-48 space-y-2.5 overflow-y-auto">
                {crops.map((crop) => (
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#526258]" key={crop}>
                    <input
                      type="checkbox"
                      checked={selectedCrops.includes(crop)}
                      onChange={(event) => toggleSelection(setSelectedCrops, crop, event.target.checked)}
                      className="h-4 w-4 accent-[#16894f]"
                    />
                    {crop}
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="border-b border-[#edf0ef] py-4">
              <legend className="mb-3 text-xs font-bold uppercase tracking-wide text-[#526258]">
                Mandal
              </legend>
              <div className="max-h-40 space-y-2.5 overflow-y-auto">
                {mandals.map((mandal) => (
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#526258]" key={mandal}>
                    <input
                      type="checkbox"
                      checked={selectedMandals.includes(mandal)}
                      onChange={(event) => toggleSelection(setSelectedMandals, mandal, event.target.checked)}
                      className="h-4 w-4 accent-[#16894f]"
                    />
                    {mandal}
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="pt-4">
              <legend className="mb-3 text-xs font-bold uppercase tracking-wide text-[#526258]">
                Price per unit
              </legend>
              <div className="space-y-2.5">
                {priceRanges.map(({ value, label }) => (
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#526258]" key={value}>
                    <input
                      type="checkbox"
                      checked={selectedPriceRanges.includes(value)}
                      onChange={(event) => toggleSelection(setSelectedPriceRanges, value, event.target.checked)}
                      className="h-4 w-4 accent-[#16894f]"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          </aside>
        </div>
      </div>
    </main>
  )
}

export default ResultPage
