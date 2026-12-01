import { useEffect, useState } from 'react'
import { Sprout, TrendingDown, TrendingUp } from 'lucide-react'
import { memoryStore } from '../../../services/dataStore.js'
import {
  DAILY_UPDATES_KEY,
  normalizeDailyUpdates,
} from '../../../services/dailyUpdates.js'

const farmerLinks = [
  { label: 'Crop Help', path: '/farmerproject', icon: '🌱' },
  { label: 'Crop Diseases', path: '/cropdisease', icon: '🩺' },
]

function readLatestMarketUpdate() {
  const savedUpdates = memoryStore.getItem(DAILY_UPDATES_KEY)
  if (!savedUpdates) return null

  const parsedUpdates = JSON.parse(savedUpdates)
  if (!Array.isArray(parsedUpdates)) {
    throw new Error('Saved daily updates have an invalid format.')
  }

  return normalizeDailyUpdates(parsedUpdates)
    .filter((update) => Array.isArray(update?.marketPrices) && update.marketPrices.length > 0)
    .sort((first, second) => (
      new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime()
    ))[0] || null
}

function formatPrice(price) {
  const value = Number(price)
  return Number.isFinite(value) ? `₹${value.toLocaleString('en-IN')}` : price
}

export default function FarmerSidebar({ activePage }) {
  const [marketUpdate, setMarketUpdate] = useState(null)
  const [marketPricesError, setMarketPricesError] = useState('')

  useEffect(() => {
    function refreshMarketPrices() {
      try {
        setMarketUpdate(readLatestMarketUpdate())
        setMarketPricesError('')
      } catch (error) {
        console.error('Unable to load market prices in the farmer sidebar.', error)
        setMarketUpdate(null)
        setMarketPricesError('Market prices could not be loaded.')
      }
    }

    function handleStorageChange(event) {
      if (event.key === DAILY_UPDATES_KEY || event.key === null) {
        refreshMarketPrices()
      }
    }

    refreshMarketPrices()
    window.addEventListener('storage', handleStorageChange)
    window.addEventListener('raithanna-agri-daily-update', refreshMarketPrices)
    return () => {
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener('raithanna-agri-daily-update', refreshMarketPrices)
    }
  }, [])

  return (
    <aside className="w-full shrink-0 border-b border-[#dce7de] bg-[#f7faf8] px-4 py-3 md:sticky md:top-[76px] md:flex md:h-[calc(100vh-76px)] md:min-h-0 md:w-64 md:flex-col md:self-start md:overflow-y-auto md:border-b-0 md:border-r md:px-6 md:py-8">
      <a
        className="mb-3 block text-lg font-extrabold text-[#183b27] no-underline md:mb-8 md:text-xl"
        href="/farmer"
      >
        Farmer Services
      </a>
      <nav aria-label="Farmer navigation" className="flex gap-2 overflow-x-auto md:flex-col md:gap-3">
        {farmerLinks.map(({ label, path, icon }) => {
          const isActive =
            activePage === path ||
            (path === '/farmerproject' && activePage === '/farmer')
          return (
            <a
              aria-current={isActive ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold no-underline transition md:px-4 md:py-3.5 md:text-base ${
                isActive
                  ? 'bg-[#e6f4e9] text-[#216b3d]'
                  : 'text-[#526457] hover:bg-[#edf5ef] hover:text-[#216b3d]'
              }`}
              href={path}
              key={path}
            >
              <span aria-hidden="true" className="text-xl">{icon}</span>
              {label}
            </a>
          )
        })}
      </nav>
      <section
        aria-label="Market prices"
        className="mt-4 rounded-xl border border-green-100 bg-green-50 p-3 md:mt-auto"
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-gray-900">
            <Sprout aria-hidden="true" className="h-4 w-4 shrink-0 text-green-700" />
            Market Prices (₹/Quintal)
          </h2>
          {marketUpdate && (
            <time className="shrink-0 text-[10px] font-medium text-gray-500">
              {Number.isNaN(new Date(marketUpdate.createdAt).getTime())
                ? 'Date unavailable'
                : new Date(marketUpdate.createdAt).toLocaleDateString()}
            </time>
          )}
        </div>
        {marketPricesError ? (
          <p className="text-xs text-red-700" role="alert">{marketPricesError}</p>
        ) : marketUpdate ? (
          <div className="space-y-1.5">
            {marketUpdate.marketPrices.map((item, index) => {
              const isDown = String(item.change).startsWith('-')
              const TrendIcon = isDown ? TrendingDown : TrendingUp
              return (
                <div
                  className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-1 text-[10px]"
                  key={item.id ?? `${item.crop}-${index}`}
                >
                  <span className="truncate font-medium text-gray-800">{item.crop}</span>
                  <span className="font-semibold text-gray-800">{formatPrice(item.price)}</span>
                  <span className={`flex items-center gap-0.5 font-bold ${isDown ? 'text-red-700' : 'text-green-700'}`}>
                    <TrendIcon aria-hidden="true" className="h-3 w-3" />
                    {item.change}
                  </span>
                </div>
              )
            })}
          </div>
        ) : (
          <p className="text-xs text-gray-600">No market prices posted yet.</p>
        )}
      </section>
    </aside>
  )
}
