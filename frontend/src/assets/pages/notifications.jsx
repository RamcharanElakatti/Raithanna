import { useEffect, useState } from 'react'
import {
  CalendarDays,
  CheckCircle2,
  CloudRain,
  CloudSun,
  Droplets,
  Sprout,
  Thermometer,
  TrendingDown,
  TrendingUp,
  Wind,
} from 'lucide-react'
import { AUTH_CHANGE_EVENT, fetchCurrentUser, getCurrentUser } from '../../services/authSession.js'
import { dailyUpdateApi, notificationMessageApi } from '../../services/api.js'
import { memoryStore } from '../../services/dataStore.js'
import {
  DAILY_UPDATES_KEY,
  getDailyUpdateItems,
  mergeDailyUpdates,
  normalizeDailyUpdates,
  sortDailyUpdates,
} from '../../services/dailyUpdates.js'
import {
  getNotificationUserKeys,
  isNotificationForUser,
  isUserFacingNotification,
} from '../../services/notificationRecipients.js'

function readDailyUpdates() {
  const savedUpdates = memoryStore.getItem(DAILY_UPDATES_KEY)
  if (!savedUpdates) return []

  const updates = JSON.parse(savedUpdates)
  if (!Array.isArray(updates)) {
    throw new Error('Saved daily updates have an invalid format.')
  }
  return normalizeDailyUpdates(updates)
}

function formatPrice(price) {
  const value = Number(price)
  return Number.isFinite(value) ? `₹${value.toLocaleString('en-IN')}` : price
}

function getApiItems(response) {
  if (Array.isArray(response?.data)) return response.data
  if (Array.isArray(response?.data?.notifications)) return response.data.notifications
  if (Array.isArray(response?.notifications)) return response.notifications
  return Array.isArray(response) ? response : []
}

function getNotificationMessage(notification) {
  if (
    notification.type === 'machinery-order-request' ||
    notification.type === 'machinery-order-request-status' ||
    notification.type === 'agro-input-order-request' ||
    notification.type === 'agro-input-order-status' ||
    notification.type === 'irrigation-order-request' ||
    notification.type === 'irrigation-order-status' ||
    notification.type === 'storage-order-request' ||
    notification.type === 'storage-order-status' ||
    notification.type === 'fencing-order-request' ||
    notification.type === 'fencing-order-status' ||
    notification.type === 'farm-labour-order-request' ||
    notification.type === 'farm-labour-order-status'
  ) {
    try {
      const details = JSON.parse(notification.message || '{}')
      if (
        notification.type === 'machinery-order-request' ||
        notification.type === 'agro-input-order-request' ||
        notification.type === 'irrigation-order-request' ||
        notification.type === 'storage-order-request' ||
        notification.type === 'fencing-order-request' ||
        notification.type === 'farm-labour-order-request'
      ) {
        const productType = notification.type === 'agro-input-order-request'
          ? 'agro-input product'
          : notification.type === 'irrigation-order-request'
            ? 'irrigation service'
            : notification.type === 'storage-order-request'
              ? 'storage service'
              : notification.type === 'fencing-order-request'
                ? 'fencing service'
            : notification.type === 'farm-labour-order-request'
              ? 'farm labour team'
              : 'machinery'
        return `${details.farmerName || 'A farmer'} requested ${details.quantity || 1} ${details.unit || 'unit'} of ${details.productName || productType}.`
      }

      const action = String(details.status || 'updated').toLowerCase() === 'rejected'
        ? 'declined'
        : String(details.status || 'updated').toLowerCase()
      const productType = notification.type === 'agro-input-order-status'
        ? 'agro-input product'
        : notification.type === 'irrigation-order-status'
          ? 'irrigation service'
          : notification.type === 'fencing-order-status'
            ? 'fencing service'
          : notification.type === 'farm-labour-order-status'
            ? 'farm labour team'
            : 'machinery'
      return `You ${action} the request for ${details.productName || productType}.`
    } catch (error) {
      console.warn('Could not read the order activity notification.', error)
    }
  }

  return notification.message || 'There is a new update on your account.'
}

function formatNotificationDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString()
}

export function DailyUpdateCard({ update }) {
  const updateLabels = [
    update.updateTypes?.weather && 'Weather',
    update.updateTypes?.market && 'Market Prices',
    update.updateTypes?.suggestion && 'Crop Suggestion',
  ].filter(Boolean)
  const timestamp = new Date(update.createdAt)

  return (
    <article className="overflow-hidden rounded-xl border border-[#dfe8df] bg-white shadow-sm">
      <header className="flex flex-col gap-2 border-b border-[#edf1ed] p-3 sm:flex-row sm:items-start sm:justify-between sm:p-4">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
            <CloudSun aria-hidden="true" className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-bold text-[#183b27]">
                Daily Update{updateLabels.length ? ` - ${updateLabels.join(', ')}` : ''}
              </h2>
              <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-bold text-green-800">
                New
              </span>
            </div>
            <p className="mt-0.5 text-xs text-gray-500">
              Posted by: {update.expertName || 'Agri Officer'}
            </p>
          </div>
        </div>
        <time className="flex items-center gap-1.5 text-xs text-gray-500 sm:shrink-0">
          <CalendarDays aria-hidden="true" className="h-3.5 w-3.5" />
          {Number.isNaN(timestamp.getTime())
            ? 'Date unavailable'
            : timestamp.toLocaleString()}
        </time>
      </header>

      <div className="grid gap-2 p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-3">
        {update.weather && (
          <section className="rounded-xl border border-sky-100 bg-sky-50 p-3">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-gray-900">
              <CloudSun aria-hidden="true" className="h-4 w-4 text-sky-700" />
              Weather Update
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <p className="flex items-center gap-1.5 font-semibold text-gray-800">
                <Thermometer aria-hidden="true" className="h-3.5 w-3.5 text-sky-700" />
                {update.weather.temperature}°C
              </p>
              <p className="flex items-center gap-1.5 text-gray-700">
                <Droplets aria-hidden="true" className="h-3.5 w-3.5 text-blue-600" />
                Humidity: {update.weather.humidity}%
              </p>
              <p className="flex items-center gap-1.5 text-gray-700">
                <CloudRain aria-hidden="true" className="h-3.5 w-3.5 text-sky-600" />
                Rain: {update.weather.rainChance}%
              </p>
              <p className="flex items-center gap-1.5 text-gray-700">
                <Wind aria-hidden="true" className="h-3.5 w-3.5 text-sky-700" />
                Wind: {update.weather.windSpeed} km/h
              </p>
            </div>
            <p className="mt-2 text-xs font-medium text-gray-600">Partly Cloudy</p>
          </section>
        )}

        {update.marketPrices?.length > 0 && (
          <section className="rounded-xl border border-green-100 bg-green-50 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900">
                <Sprout aria-hidden="true" className="h-4 w-4 text-green-700" />
                Market Prices (₹/Quintal)
              </h3>
              <time
                className="shrink-0 text-[10px] font-medium text-gray-500"
                dateTime={Number.isNaN(timestamp.getTime()) ? undefined : timestamp.toISOString()}
              >
                {Number.isNaN(timestamp.getTime())
                  ? 'Date unavailable'
                  : timestamp.toLocaleDateString()}
              </time>
            </div>
            <div className="space-y-1.5">
              {update.marketPrices.map((item) => {
                const isDown = String(item.change).startsWith('-')
                const TrendIcon = isDown ? TrendingDown : TrendingUp
                return (
                  <div
                    className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 text-xs"
                    key={item.id}
                  >
                    <span className="truncate font-medium text-gray-800">{item.crop}</span>
                    <span className="font-semibold text-gray-800">{formatPrice(item.price)}</span>
                    <span className={`flex items-center gap-0.5 font-bold ${isDown ? 'text-red-700' : 'text-green-700'}`}>
                      <TrendIcon aria-hidden="true" className="h-3.5 w-3.5" />
                      {item.change}
                    </span>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {update.suggestedCrops?.length > 0 && (
          <section className="rounded-xl border border-amber-100 bg-amber-50 p-3">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-gray-900">
              <Sprout aria-hidden="true" className="h-4 w-4 text-amber-700" />
              Crop Suggestion
            </h3>
            <div className="space-y-1.5 text-xs text-gray-700">
              <p><strong>Season:</strong> {update.season || 'Not specified'}</p>
              <p><strong>Region:</strong> {update.district || 'Not specified'}</p>
              <div className="flex flex-wrap gap-1">
                <strong className="mr-1">Suggested Crops:</strong>
                {update.suggestedCrops.map((crop) => (
                  <span className="rounded-full bg-green-100 px-2 py-0.5 font-semibold text-green-900" key={crop}>
                    {crop}
                  </span>
                ))}
              </div>
              {update.suggestionDetails && (
                <p className="border-t border-amber-200 pt-1.5">{update.suggestionDetails}</p>
              )}
            </div>
          </section>
        )}
      </div>

      {update.additionalMessage && (
        <div className="mx-3 mb-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-700 sm:mx-4 sm:mb-4">
          {update.additionalMessage}
        </div>
      )}

    </article>
  )
}

export default function Notifications({ user: authenticatedUser }) {
  const [activeTab, setActiveTab] = useState('activity')
  const [sessionUser, setSessionUser] = useState(() => getCurrentUser())
  const currentUser = authenticatedUser || sessionUser
  const notificationUserKey = JSON.stringify([
    getNotificationUserKeys(currentUser),
    currentUser?.role || '',
  ])
  const [notifications, setNotifications] = useState([])
  const [notificationsUserKey, setNotificationsUserKey] = useState('')
  const [notificationsLoading, setNotificationsLoading] = useState(false)
  const [notificationsError, setNotificationsError] = useState('')
  const [dailyUpdates, setDailyUpdates] = useState([])
  const [dailyUpdatesError, setDailyUpdatesError] = useState('')
  const notificationsBelongToCurrentUser = notificationsUserKey === notificationUserKey
  const visibleNotifications = notificationsBelongToCurrentUser ? notifications : []
  const visibleNotificationsError = notificationsBelongToCurrentUser ? notificationsError : ''

  useEffect(() => {
    let active = true
    function handleAuthChange(event) {
      const eventUser = event.detail?.user ?? event.detail
      setSessionUser(eventUser ?? getCurrentUser())
    }

    window.addEventListener(AUTH_CHANGE_EVENT, handleAuthChange)
    if (!authenticatedUser && !getCurrentUser()) {
      fetchCurrentUser().then((user) => {
        if (active && user) setSessionUser(user)
      })
    }

    return () => {
      active = false
      window.removeEventListener(AUTH_CHANGE_EVENT, handleAuthChange)
    }
  }, [authenticatedUser])

  useEffect(() => {
    let active = true
    const refreshNotifications = async () => {
      const userKeys = getNotificationUserKeys(currentUser)
      const requestUserKey = JSON.stringify([userKeys, currentUser?.role || ''])

      if (userKeys.length === 0) {
        setNotifications([])
        setNotificationsUserKey(requestUserKey)
        setNotificationsError(
          currentUser
            ? 'Your account ID or phone number is unavailable, so notifications cannot be matched to your account.'
            : '',
        )
        setNotificationsLoading(false)
        return
      }

      setNotificationsLoading(true)
      try {
        const responses = await Promise.all(
          userKeys.map((key) => notificationMessageApi.getNotifications(key, currentUser?.role)),
        )
        const notificationsById = new Map()
        responses.flatMap(getApiItems).forEach((notification) => {
          if (
            notification?.id &&
            isNotificationForUser(notification, currentUser) &&
            isUserFacingNotification(notification)
          ) {
            notificationsById.set(String(notification.id), notification)
          }
        })

        const sortedNotifications = [...notificationsById.values()].sort(
          (first, second) => new Date(second.createdAt) - new Date(first.createdAt),
        )
        if (active) {
          setNotifications(sortedNotifications)
          setNotificationsUserKey(requestUserKey)
          setNotificationsError('')
        }

        const unreadNotifications = sortedNotifications.filter((notification) => !notification.isRead)
        if (unreadNotifications.length > 0) {
          try {
            await Promise.all(
              unreadNotifications.map((notification) => notificationMessageApi.markRead(notification.id)),
            )
            if (active) {
              const readIds = new Set(unreadNotifications.map((notification) => String(notification.id)))
              setNotifications((current) => current.map((notification) => (
                readIds.has(String(notification.id)) ? { ...notification, isRead: true } : notification
              )))
              window.dispatchEvent(new Event('raithanna-notifications-updated'))
            }
          } catch (error) {
            console.error('Recent activity loaded, but read status could not be updated.', error)
            if (active) {
              setNotificationsError('Recent activity loaded, but some notifications could not be marked as read.')
            }
          }
        }
      } catch (error) {
        console.error('Unable to load account notifications.', error)
        if (active) {
          setNotifications([])
          setNotificationsUserKey(requestUserKey)
          setNotificationsError('Could not load recent activity. Please refresh and try again.')
        }
      } finally {
        if (active) setNotificationsLoading(false)
      }
    }

    refreshNotifications()
    const refreshInterval = window.setInterval(refreshNotifications, 5000)
    window.addEventListener('focus', refreshNotifications)
    window.addEventListener('raithanna-notifications-updated', refreshNotifications)
    return () => {
      active = false
      window.clearInterval(refreshInterval)
      window.removeEventListener('focus', refreshNotifications)
      window.removeEventListener('raithanna-notifications-updated', refreshNotifications)
    }
  }, [currentUser])

  useEffect(() => {
    let active = true

    async function refreshDailyUpdates() {
      let localUpdates = []
      try {
        localUpdates = readDailyUpdates()
        if (active) {
          setDailyUpdates(sortDailyUpdates(localUpdates))
          setDailyUpdatesError('')
        }
      } catch (error) {
        console.error('Unable to load saved daily updates.', error)
      }

      try {
        const response = await dailyUpdateApi.getAllUpdates()
        const remoteUpdates = getDailyUpdateItems(response)
        if (active) {
          setDailyUpdates(mergeDailyUpdates(localUpdates, remoteUpdates))
          setDailyUpdatesError('')
        }
      } catch (error) {
        console.error('Unable to refresh daily updates from the server.', error)
        if (active) {
          setDailyUpdates(sortDailyUpdates(localUpdates))
          setDailyUpdatesError('Could not refresh daily updates from the server. Showing saved updates.')
        }
      }
    }

    function handleStorageChange(event) {
      if (event.key === DAILY_UPDATES_KEY || event.key === null) {
        refreshDailyUpdates()
      }
    }

    refreshDailyUpdates()
    const refreshInterval = window.setInterval(refreshDailyUpdates, 30000)
    window.addEventListener('storage', handleStorageChange)
    window.addEventListener('raithanna-agri-daily-update', refreshDailyUpdates)
    window.addEventListener('focus', refreshDailyUpdates)
    return () => {
      active = false
      window.clearInterval(refreshInterval)
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener('raithanna-agri-daily-update', refreshDailyUpdates)
      window.removeEventListener('focus', refreshDailyUpdates)
    }
  }, [])

  return (
    <main className="min-h-[calc(100vh-76px)] bg-[#f5f8f5] px-5 py-10 max-[760px]:min-h-[calc(100vh-110px)] max-[760px]:px-4 max-[760px]:py-7">
      <div className="mx-auto max-w-[1000px]">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#39895b]">
          Raithanna Portal
        </p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-[#183b27]">
              Notifications
            </h1>
            <p className="mt-2 text-sm text-[#64748b]">
              Stay updated on activity related to your farming account.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#e8f7e9] px-3 py-1.5 text-xs font-semibold text-[#267444]">
            <span className="h-2 w-2 rounded-full bg-[#39895b]" />
            {activeTab === 'daily'
              ? dailyUpdates.length
                ? `${dailyUpdates.length} daily update${dailyUpdates.length === 1 ? '' : 's'}`
                : 'No new updates'
              : visibleNotifications.length
                ? `${visibleNotifications.length} recent update${visibleNotifications.length === 1 ? '' : 's'}`
                : 'All caught up'}
          </span>
        </div>

        <section className="mt-6 overflow-hidden rounded-2xl border border-[#e5ece6] bg-white shadow-[0_8px_28px_rgba(27,45,65,0.06)]">
          <div className="flex justify-end border-b border-[#edf1ed] px-4 py-3 sm:px-6">
            <div
              aria-label="Notification sections"
              className="flex w-full gap-2 sm:w-auto"
            >
              {[
                { id: 'activity', label: 'Recent Activity' },
                { id: 'daily', label: 'Daily Updates' },
              ].map(({ id, label }) => (
                <button
                  aria-pressed={activeTab === id}
                  className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39895b] sm:flex-none sm:text-sm ${activeTab === id
                    ? 'bg-[#e8f7e9] text-[#267444]'
                    : 'text-[#64748b] hover:bg-[#f5f8f5] hover:text-[#267444]'
                    }`}
                  key={id}
                  onClick={() => setActiveTab(id)}
                  type="button"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {activeTab === 'activity' ? (
            <div className="space-y-3 p-3 sm:p-5">
              {visibleNotificationsError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
                  {visibleNotificationsError}
                </p>
              )}
              {currentUser &&
                (!notificationsBelongToCurrentUser || notificationsLoading) &&
                !visibleNotificationsError && (
                <p className="py-8 text-center text-sm text-[#64748b]" role="status">
                  Loading recent activity…
                </p>
              )}
              {!currentUser && !notificationsLoading && (
                <div className="flex min-h-[260px] flex-col items-center justify-center px-6 py-12 text-center">
                  <h2 className="text-lg font-semibold text-[#183b27]">Sign in to view your activity</h2>
                  <p className="mt-2 max-w-md text-sm leading-6 text-[#64748b]">
                    Order request updates will appear here for your account.
                  </p>
                </div>
              )}
              {currentUser &&
                notificationsBelongToCurrentUser &&
                !notificationsLoading &&
                !visibleNotificationsError &&
                visibleNotifications.length === 0 && (
                <div className="flex min-h-[260px] flex-col items-center justify-center px-6 py-12 text-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#eff8ef] text-[#39895b]">
                    <svg aria-hidden="true" className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Zm-8 12h4" />
                    </svg>
                  </span>
                  <h2 className="mt-5 text-lg font-semibold text-[#183b27]">
                    You&apos;re all caught up
                  </h2>
                  <p className="mt-2 max-w-md text-sm leading-6 text-[#64748b]">
                    New updates about your account and farming activities will appear here.
                  </p>
                </div>
              )}
              {visibleNotifications.map((notification) => (
                <article
                  className="rounded-xl border border-[#dfe8df] bg-white p-4 shadow-sm"
                  key={notification.id}
                >
                  <header className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-bold text-[#183b27]">
                        {notification.title || 'Account activity'}
                      </h2>
                      {!notification.isRead && (
                        <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-bold text-green-800">
                          New
                        </span>
                      )}
                    </div>
                    <time className="text-xs text-gray-500">
                      {formatNotificationDate(notification.createdAt)}
                    </time>
                  </header>
                  <p className="mt-2 text-sm leading-6 text-[#475569]">
                    {getNotificationMessage(notification)}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <div className="space-y-3 p-3 sm:p-5">
              {dailyUpdatesError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
                  {dailyUpdatesError}
                </p>
              )}
              {!dailyUpdatesError && dailyUpdates.length === 0 && (
                <div className="flex min-h-[260px] flex-col items-center justify-center px-6 py-12 text-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#eff8ef] text-[#39895b]">
                    <CheckCircle2 aria-hidden="true" className="h-8 w-8" />
                  </span>
                  <h2 className="mt-5 text-lg font-semibold text-[#183b27]">No daily updates yet</h2>
                  <p className="mt-2 max-w-md text-sm leading-6 text-[#64748b]">
                    Posted daily updates will appear here.
                  </p>
                </div>
              )}
              {dailyUpdates.map((update) => (
                <DailyUpdateCard
                  key={update.id}
                  update={update}
                />
              ))}
            </div>
          )}
        </section>
      </div>

    </main>
  )
}
