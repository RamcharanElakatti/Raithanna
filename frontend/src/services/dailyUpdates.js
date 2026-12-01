export const DAILY_UPDATES_KEY = 'raithanna-agri-expert-daily-updates'

function parseJsonField(value, fallback) {
  if (typeof value !== 'string') return value ?? fallback

  try {
    return JSON.parse(value)
  } catch {
    return fallback
  }
}

export function normalizeDailyUpdate(update) {
  if (!update || typeof update !== 'object') return null
  if (update.updateTypes) return update

  const weather = parseJsonField(update.weatherAlert, null)
  const marketPrices = parseJsonField(update.marketPricesJson, [])
  const suggestion = parseJsonField(update.cropAdvisory, null)
  const suggestionData = suggestion && typeof suggestion === 'object'
    ? suggestion
    : {}

  return {
    ...update,
    updateTypes: {
      weather: Boolean(weather),
      market: Array.isArray(marketPrices) && marketPrices.length > 0,
      suggestion: Boolean(update.cropAdvisory),
    },
    weather: weather && typeof weather === 'object' ? weather : null,
    marketPrices: Array.isArray(marketPrices) ? marketPrices : [],
    season: suggestionData.season || null,
    district: suggestionData.district || null,
    suggestedCrops: Array.isArray(suggestionData.suggestedCrops)
      ? suggestionData.suggestedCrops
      : [],
    suggestionDetails: suggestionData.suggestionDetails || '',
    additionalMessage: update.generalAdvisory || '',
    createdAt: update.createdAt || update.date,
  }
}

export function normalizeDailyUpdates(updates) {
  return Array.isArray(updates)
    ? updates.map(normalizeDailyUpdate).filter(Boolean)
    : []
}

export function getDailyUpdateItems(response) {
  if (Array.isArray(response?.data)) return normalizeDailyUpdates(response.data)
  if (Array.isArray(response?.data?.updates)) {
    return normalizeDailyUpdates(response.data.updates)
  }
  if (Array.isArray(response?.updates)) {
    return normalizeDailyUpdates(response.updates)
  }
  return normalizeDailyUpdates(response)
}

export function sortDailyUpdates(updates) {
  return normalizeDailyUpdates(updates).sort(
    (first, second) =>
      (Date.parse(second.createdAt || '') || 0) -
      (Date.parse(first.createdAt || '') || 0),
  )
}

export function mergeDailyUpdates(localUpdates, remoteUpdates) {
  const updatesById = new Map()
  const allUpdates = [
    ...normalizeDailyUpdates(localUpdates),
    ...normalizeDailyUpdates(remoteUpdates),
  ]

  allUpdates.forEach((update, index) => {
    const key = update.id == null
      ? `${update.createdAt || ''}:${update.additionalMessage || index}`
      : String(update.id)
    updatesById.set(key, update)
  })

  return sortDailyUpdates([...updatesById.values()])
}

export function createDailyUpdatePayload(update, expertName) {
  return {
    expertName: expertName || 'Agri Officer',
    date: update.createdAt.slice(0, 10),
    weatherAlert: update.weather ? JSON.stringify(update.weather) : null,
    cropAdvisory: update.updateTypes.suggestion
      ? JSON.stringify({
          season: update.season,
          district: update.district,
          suggestedCrops: update.suggestedCrops,
          suggestionDetails: update.suggestionDetails,
        })
      : null,
    generalAdvisory: update.additionalMessage || null,
    marketPricesJson: JSON.stringify(update.marketPrices),
  }
}
