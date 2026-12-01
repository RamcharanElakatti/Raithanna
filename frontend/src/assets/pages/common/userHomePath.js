import { getVendorDestination } from './vendorTypes.js'

export function getUserHomePath(user) {
  const role = String(user?.role || '').trim().toLowerCase()

  switch (role) {
    case 'farmer':
      return '/farmer'
    case 'tenant farmer':
      return '/tenant-farmer'
    case 'landowner':
      return '/landlord'
    case 'buyer':
      return '/buyer'
    case 'agent':
      return '/agent'
    case 'vendor':
      return getVendorDestination(user.vendorType)
    case 'agricultural expert':
    case 'agriculture expert':
      return '/agricultural-expert'
    case 'soil tester':
    case 'testing':
      return '/soil-tester'
    case 'admin':
      return '/admin/dashboard'
    default:
      return '/'
  }
}
