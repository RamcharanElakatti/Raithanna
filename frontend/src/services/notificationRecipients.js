export const MACHINERY_VENDOR_REQUESTS_USER_ID = 'raithanna-machinery-vendor-requests'
export const MANPOWER_VENDOR_REQUESTS_USER_ID = 'raithanna-manpower-vendor-requests'
export const FENCING_VENDOR_REQUESTS_USER_ID = 'raithanna-fencing-vendor-requests'
export const FERTILIZER_VENDOR_REQUESTS_USER_ID = 'raithanna-fertilizer-vendor-requests'
export const AGRO_INPUT_VENDOR_REQUESTS_USER_ID = 'raithanna-agro-input-vendor-requests'

export function getNotificationUserKeys(user) {
  return [...new Set([user?.id, user?.mobile, user?.phone]
    .filter((value) => value != null && String(value).trim() !== '')
    .map(String))]
}

export function isNotificationForUser(notification, user) {
  const userKeys = getNotificationUserKeys(user)
  if (
    notification?.userId == null ||
    !userKeys.includes(String(notification.userId))
  ) {
    return false
  }

  const notificationRole = notification.userRole || notification.role
  return !notificationRole ||
    !user?.role ||
    String(notificationRole).trim().toLowerCase() === String(user.role).trim().toLowerCase()
}

export function isUserFacingNotification(notification) {
  return ![
    'machinery-order-request-status',
    'agro-input-order-status',
    'irrigation-order-status',
    'storage-order-status',
    'fencing-order-status',
    'farm-labour-order-status',
  ].includes(notification?.type)
}
