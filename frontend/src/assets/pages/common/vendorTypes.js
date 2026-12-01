export const VENDOR_TYPES = [
  'Agricultural Machinery',
  'Seeds , Pesticides',
  'Testing',
  'Irrigation and Water Treatment',
  'Farm Labour and Manpower Providers',
  'Fencing Service Providers',
  'Agricultural Training and Consultation Providers',
  'Agricultural Finance and Insurance Providers',
  'Storage Providers',
  'Produce Buyer',
  'Agriculture Expert',
]

export function getVendorDestination(vendorType) {
  switch (vendorType) {
    case 'Agricultural Machinery':
      return '/machinery'
    case 'Seeds , Pesticides':
      return '/service-provider'
    case 'Testing':
    case 'Testing Vendors':
      return '/soil-tester'
    case 'Irrigation and Water Treatment':
      return '/irrigation-provider'
    case 'Farm Labour and Manpower Providers':
      return '/farm-labour-provider'
    case 'Fencing Service Providers':
      return '/fencing-provider'
    case 'Agricultural Training and Consultation Providers':
      return '/training-provider'
    case 'Agricultural Finance and Insurance Providers':
      return '/finance-insurance-provider'
    case 'Storage Providers':
      return '/storage-provider'
    case 'Produce Buyer':
      return '/buyer'
    case 'Agriculture Expert':
      return '/agricultural-expert'
    default:
      return '/service-provider'
  }
}

export function getUserVendorTypes(user) {
  if (!user || user.role !== 'Vendor') return []

  const savedTypes = Array.isArray(user.vendorTypes) ? user.vendorTypes : []
  const selectedTypes = new Set([...savedTypes, user.vendorType])

  if (selectedTypes.has('Testing Vendors')) selectedTypes.add('Testing')

  return VENDOR_TYPES.filter((vendorType) => selectedTypes.has(vendorType))
}
