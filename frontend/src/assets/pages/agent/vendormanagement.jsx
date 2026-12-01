import { useMemo, useState, createElement as h } from 'react'
import AgentSidebar from './sidebar.jsx'
import { memoryStore } from '../../../services/dataStore.js'

const SERVICE_PRODUCTS_KEY = 'raithuanna_service_products'

export function getSubmittedServiceProviderProducts() {
  try {
    const savedProducts = memoryStore.getItem(SERVICE_PRODUCTS_KEY)
    const parsedProducts = savedProducts ? JSON.parse(savedProducts) : []
    return Array.isArray(parsedProducts) ? parsedProducts : []
  } catch (error) {
    console.error('Could not load submitted service-provider products.', error)
    return []
  }
}

export function getSubmittedServiceProviderVendors(products) {
  const groupedVendors = new Map()

  products
    .filter((product) => product.published && product.companyName?.trim())
    .forEach((product) => {
      const companyName = product.companyName.trim()
      const companyKey = companyName.toLocaleLowerCase()
      const vendor = groupedVendors.get(companyKey) ?? {
        name: companyName,
        phone: product.companyPhone || '',
        location: product.location || '',
        categories: [],
        offerings: [],
        products: [],
        availability: 'Verification pending',
        verified: false,
        rating: 'New',
        price: 'Product listings',
      }

      if (product.companyPhone) {
        vendor.phone = product.companyPhone
      }
      if (product.location) {
        vendor.location = product.location
      }

      if (!vendor.categories.includes(product.type)) {
        vendor.categories.push(product.type)
      }
      vendor.offerings.push(product.name)
      vendor.products.push(product)
      groupedVendors.set(companyKey, vendor)
    })

  return Array.from(groupedVendors.values()).map((vendor) => ({
    ...vendor,
    price: `${vendor.products.length} product${vendor.products.length === 1 ? '' : 's'} listed`,
  }))
}

export const vendorCategories = [
  'Machine',
  'Seeds',
  'Pesticides',
  'Fertilizers',
  'Fencing',
  'Storage',
]

export const vendorDirectory = []

function VendorCard({ vendor }) {
  return h(
    'article',
    {
      className:
        'rounded-xl border border-[#edf0ed] bg-white p-4 shadow-[0_3px_12px_rgba(27,72,43,0.05)]',
    },
    h(
      'div',
      { className: 'flex items-start justify-between gap-3' },
      h(
        'span',
        {
          'aria-hidden': 'true',
          className:
            'flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-700',
        },
        h(
          'svg',
          {
            className: 'h-5 w-5',
            viewBox: '0 0 24 24',
            fill: 'none',
            stroke: 'currentColor',
            strokeWidth: '1.7',
            strokeLinecap: 'round',
            strokeLinejoin: 'round',
          },
          h('path', { d: 'M3 16h13l2-6h3l-1 6h1v3h-2a2 2 0 0 1-4 0H9a2 2 0 0 1-4 0H3v-3Z' }),
          h('path', { d: 'M5 16V9h8l3 7M8 9V6h4v3M5 19a2 2 0 1 0 4 0m6 0a2 2 0 1 0 4 0' }),
        ),
      ),
      h(
        'span',
        {
          className: `rounded-full px-2 py-1 text-[10px] font-semibold ${vendor.availability === 'Available'
            ? 'bg-green-50 text-green-700'
            : 'bg-amber-50 text-amber-700'
            }`,
        },
        vendor.availability,
      ),
    ),
    h('h2', { className: 'mt-3 text-sm font-bold text-[#27382d]' }, vendor.name),
    vendor.location &&
    h(
      'p',
      { className: 'mt-1 flex items-center gap-1 text-[11px] text-[#718074]' },
      h('span', { 'aria-hidden': 'true' }, '⌖'),
      vendor.location,
    ),
    vendor.phone &&
    h(
      'a',
      {
        className:
          'mt-2 inline-block text-[11px] text-[#526057] hover:text-[#167a39]',
        href: `tel:${vendor.phone.replaceAll(' ', '')}`,
      },
      vendor.phone,
    ),
    vendor.products
      ? h(
        'div',
        { className: 'mt-3 space-y-1.5' },
        vendor.products.map((product) =>
          h(
            'div',
            {
              className:
                'flex items-center justify-between gap-3 rounded-md bg-[#f7f9f8] px-2.5 py-2 text-[11px]',
              key: product.id,
            },
            h('span', { className: 'text-[#526057]' }, product.name),
            h(
              'span',
              { className: 'shrink-0 font-semibold text-[#27382d]' },
              `₹${product.price}/${product.unit}`,
            ),
          ),
        ),
      )
      : h(
        'div',
        { className: 'mt-3 flex flex-wrap gap-1.5' },
        (vendor.offerings ?? vendor.machines).map((offering) =>
          h(
            'span',
            {
              className:
                'rounded-md bg-[#f1f5f7] px-2 py-1 text-[10px] text-[#526057]',
              key: offering,
            },
            offering,
          ),
        ),
      ),
    h(
      'div',
      {
        className:
          'mt-3 flex items-center justify-between gap-2 border-t border-[#edf0ed] pt-3',
      },
      h(
        'span',
        { className: 'flex items-center gap-1 text-[11px] text-[#526057]' },
        h('span', { 'aria-hidden': 'true', className: 'text-amber-400' }, '★'),
        vendor.rating,
      ),
      h('span', { className: 'text-xs font-bold text-[#27382d]' }, vendor.price),
    ),
    h(
      'p',
      {
        className: `mt-2 flex items-center gap-1 text-[10px] font-medium ${vendor.verified ? 'text-green-700' : 'text-amber-700'
          }`,
      },
      vendor.verified ? '✓ Verified vendor' : 'Verification pending',
    ),
  )
}

export default function VendorManagement() {
  const [query, setQuery] = useState('')
  const [submittedProducts] = useState(getSubmittedServiceProviderProducts)
  const [category, setCategory] = useState(() => {
    const latestSubmittedProduct = submittedProducts.find(
      (product) =>
        product.published &&
        product.companyName?.trim() &&
        vendorCategories.includes(product.type),
    )
    return latestSubmittedProduct?.type ?? 'Machine'
  })

  const serviceProviderVendors = useMemo(
    () => getSubmittedServiceProviderVendors(submittedProducts),
    [submittedProducts],
  )

  const vendors = useMemo(
    () => [...vendorDirectory, ...serviceProviderVendors],
    [serviceProviderVendors],
  )

  const filteredVendors = useMemo(() => {
    const searchTerm = query.trim().toLowerCase()
    return vendors.filter(
      (vendor) =>
        vendor.categories.includes(category) &&
        `${vendor.name} ${vendor.location ?? ''} ${(vendor.offerings ?? vendor.machines).join(' ')}`
          .toLowerCase()
          .includes(searchTerm),
    )
  }, [category, query, vendors])

  return h(
    'div',
    null,
    h(AgentSidebar),
    h(
      'main',
      {
        className:
          'ml-[288px] min-h-[calc(100vh-76px)] bg-[#f6f8f6] px-4 py-8 text-[#183b27] sm:px-6 lg:px-8 max-[760px]:ml-[288px] max-[760px]:min-h-[calc(100vh-110px)] max-[520px]:ml-[184px]',
      },
      h(
        'div',
        { className: 'mx-auto max-w-[1200px]' },
        h(
          'header',
          { className: 'mb-6' },
          h(
            'p',
            {
              className:
                'text-[10px] font-bold uppercase tracking-[0.16em] text-[#39895b]',
            },
            'Agent workspace',
          ),
          h(
            'h1',
            { className: 'mt-1 text-2xl font-bold tracking-tight' },
            'Vendor management',
          ),
          h(
            'p',
            { className: 'mt-1 text-sm text-[#718074]' },
            'Maintain local agricultural vendors, products and their availability.',
          ),
        ),
        h(
          'div',
          {
            className:
              'mb-4 flex flex-wrap items-center justify-between gap-3',
          },
          h(
            'label',
            { className: 'block w-full max-w-sm' },
            h('span', { className: 'sr-only' }, 'Search vendors or locations'),
            h('input', {
              className:
                'min-h-10 w-full rounded-lg border border-[#dfe5e1] bg-white px-3 text-xs outline-none placeholder:text-[#98a39a] focus:border-[#39895b]',
              onChange: (event) => setQuery(event.target.value),
              placeholder: 'Search vendor or location...',
              type: 'search',
              value: query,
            }),
          ),
          h(
            'label',
            { className: 'block w-full max-w-[220px]' },
            h('span', { className: 'sr-only' }, 'Filter vendors by category'),
            h(
              'select',
              {
                className:
                  'min-h-10 w-full rounded-lg border border-[#dfe5e1] bg-white px-3 text-xs text-[#526057] outline-none focus:border-[#39895b]',
                onChange: (event) => setCategory(event.target.value),
                value: category,
              },
              vendorCategories.map((vendorCategory) =>
                h(
                  'option',
                  { key: vendorCategory, value: vendorCategory },
                  vendorCategory,
                ),
              ),
            ),
          ),
        ),
        filteredVendors.length > 0
          ? h(
            'section',
            {
              'aria-label': 'Vendors',
              className: 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3',
            },
            filteredVendors.map((vendor) =>
              h(VendorCard, { key: vendor.name, vendor }),
            ),
          )
          : h(
            'p',
            {
              className:
                'rounded-xl border border-dashed border-[#dfe5e1] bg-white p-8 text-center text-sm text-[#718074]',
            },
            `No ${category.toLowerCase()} vendors match your search.`,
          ),
      ),
    ),
  )
}
