import { dailyUpdateApi } from '../../../services/api.js';
import { memoryStore } from '../../../services/dataStore.js';
import { getCurrentUser } from '../../../services/authSession.js'
import {
  DAILY_UPDATES_KEY,
  createDailyUpdatePayload,
  normalizeDailyUpdate,
  normalizeDailyUpdates,
} from '../../../services/dailyUpdates.js'
import { useState } from 'react'
import {
  CloudRain,
  CloudSun,
  Droplets,
  Megaphone,
  Plus,
  Send,
  Sprout,
  Thermometer,
  Trash2,
  Wind,
} from 'lucide-react'

const inputClass =
  'mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100'

const initialMarketPrices = []

function readDailyUpdates() {
  const savedUpdates = memoryStore.getItem(DAILY_UPDATES_KEY)
  if (!savedUpdates) return []

  try {
    const updates = JSON.parse(savedUpdates)
    if (!Array.isArray(updates)) {
      return []
    }
    return normalizeDailyUpdates(updates)
  } catch (e) {
    return []
  }
}

function FormCard({ children, className = '' }) {
  return (
    <section className={`rounded-2xl border p-3 sm:p-4 ${className}`}>
      {children}
    </section>
  )
}

function SubmitButton({ label, className = '' }) {
  return (
    <button
      className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-green-800 px-4 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800 ${className}`}
      type="submit"
    >
      <Send aria-hidden="true" className="h-4 w-4" />
      {label}
    </button>
  )
}

export default function DailyReports() {
  const [updateTypes, setUpdateTypes] = useState({
    weather: true,
    market: true,
    suggestion: true,
  })
  const [weather, setWeather] = useState({
    temperature: '28',
    humidity: '65',
    rainChance: '30',
    windSpeed: '12',
  })
  const [marketPrices, setMarketPrices] = useState(initialMarketPrices)
  const [season, setSeason] = useState('Rabi')
  const [district, setDistrict] = useState('Nalgonda')
  const [suggestedCrops, setSuggestedCrops] = useState([
    'Wheat',
    'Chickpea',
    'Mustard',
  ])
  const [newSuggestedCrop, setNewSuggestedCrop] = useState('')
  const [suggestionDetails, setSuggestionDetails] = useState(
    'Based on the current weather and soil conditions, Wheat, Chickpea and Mustard are suitable for this season.',
  )
  const [additionalMessage, setAdditionalMessage] = useState(
    "Today's weather is partly cloudy with a 30% chance of rain. Market prices are updated and crop suggestions are provided.",
  )
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')

  function updateWeather(field, value) {
    setWeather((current) => ({ ...current, [field]: value }))
  }

  function toggleUpdateType(type) {
    setUpdateTypes((current) => ({ ...current, [type]: !current[type] }))
  }

  function updateMarketPrice(id, field, value) {
    setMarketPrices((current) =>
      current.map((item) => item.id === id ? { ...item, [field]: value } : item),
    )
  }

  function addMarketCrop() {
    setMarketPrices((current) => [
      ...current,
      { id: Date.now(), crop: '', price: '', change: '0.0%' },
    ])
  }

  function removeMarketCrop(id) {
    setMarketPrices((current) => current.filter((item) => item.id !== id))
  }

  function addSuggestedCrop() {
    const crop = newSuggestedCrop.trim()
    if (
      !crop ||
      suggestedCrops.some(
        (existingCrop) => existingCrop.toLowerCase() === crop.toLowerCase(),
      )
    ) {
      return
    }

    setSuggestedCrops((current) => [...current, crop])
    setNewSuggestedCrop('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setFeedback('')

    if (
      !Object.values(updateTypes).some(Boolean)
      && !additionalMessage.trim()
    ) {
      setError('Select an update type or add a message.')
      return
    }

    const update = {
      id: `daily-update-${Date.now()}`,
      updateTypes,
      weather: updateTypes.weather ? weather : null,
      marketPrices: updateTypes.market ? marketPrices : [],
      season: updateTypes.suggestion ? season : null,
      district: updateTypes.suggestion ? district : null,
      suggestedCrops: updateTypes.suggestion ? suggestedCrops : [],
      suggestionDetails: updateTypes.suggestion ? suggestionDetails : '',
      additionalMessage: additionalMessage.trim(),
      createdAt: new Date().toISOString(),
    }

    try {
      memoryStore.setItem(
        DAILY_UPDATES_KEY,
        JSON.stringify([...readDailyUpdates(), update]),
      )
      window.dispatchEvent(new Event('raithanna-agri-daily-update'))
    } catch (saveError) {
      console.error('Unable to save the daily update.', saveError)
      setError('Could not save this update. Please try again.')
      return
    }

    try {
      const currentUser = getCurrentUser()
      const response = await dailyUpdateApi.createUpdate(
        createDailyUpdatePayload(
          update,
          currentUser?.fullName || currentUser?.name,
        ),
      )
      if (response?.success === false || !response?.data?.id) {
        throw new Error(response?.message || 'The server did not confirm the saved update.')
      }

      const savedUpdate = normalizeDailyUpdate(response.data)
      const savedUpdates = readDailyUpdates().map((item) =>
        item.id === update.id ? savedUpdate : item,
      )
      memoryStore.setItem(DAILY_UPDATES_KEY, JSON.stringify(savedUpdates))
      window.dispatchEvent(new Event('raithanna-agri-daily-update'))
      setFeedback('Daily update saved successfully.')
    } catch (saveError) {
      console.error('Unable to save the daily update to the server.', saveError)
      setError('The update is visible for this session, but could not be saved to the server.')
    }
  }

  const updateTypeOptions = [
    { key: 'weather', label: 'Weather Update' },
    { key: 'market', label: 'Market Price Update' },
    { key: 'suggestion', label: 'Crop Suggestion' },
  ]

  const weatherFields = [
    { key: 'temperature', label: 'Temperature', unit: '°C', Icon: Thermometer },
    { key: 'humidity', label: 'Humidity', unit: '%', Icon: Droplets },
    { key: 'rainChance', label: 'Rain Chance', unit: '%', Icon: CloudRain },
    { key: 'windSpeed', label: 'Wind Speed', unit: 'km/h', Icon: Wind },
  ]

  return (
    <div className="mx-auto w-full max-w-6xl">
      <header className="mb-4 flex items-center gap-2">
        <Megaphone aria-hidden="true" className="h-5 w-5 text-emerald-700" />
        <h1 className="text-xl font-extrabold tracking-tight text-gray-900">
          Post Daily Update
        </h1>
      </header>

      <form
        className="rounded-2xl border border-gray-200 bg-white p-3 shadow-sm sm:rounded-3xl sm:p-5"
        onSubmit={handleSubmit}
      >
        <div className="grid gap-3 lg:grid-cols-2">
            <FormCard className="border-gray-200 bg-white lg:col-span-2">
              <p className="mb-2 text-xs font-extrabold text-gray-800">Update Type (Select)</p>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {updateTypeOptions.map(({ key, label }) => (
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-gray-700" key={key}>
                    <input
                      checked={updateTypes[key]}
                      className="h-4 w-4 accent-emerald-700"
                      onChange={() => toggleUpdateType(key)}
                      type="checkbox"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </FormCard>

            {updateTypes.weather && (
              <FormCard className="border-sky-100 bg-gradient-to-br from-sky-50 to-blue-100/70">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-extrabold text-gray-900">
                    <CloudSun aria-hidden="true" className="h-5 w-5 text-amber-500" />
                    Weather Information
                  </h2>
                  <CloudSun aria-hidden="true" className="h-8 w-8 text-sky-500" />
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-3">
                  {weatherFields.map(({ key, label, unit, Icon }) => (
                    <label className="min-w-0 text-[11px] font-semibold text-gray-700" key={key}>
                      <span className="flex items-center gap-1">
                        <Icon aria-hidden="true" className="h-3.5 w-3.5 text-sky-700" />
                        {label} <span className="text-red-600">*</span>
                      </span>
                      <span className="mt-1 flex items-center gap-1.5">
                        <input
                          className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-900 outline-none focus:border-sky-600"
                          min="0"
                          onChange={(event) => updateWeather(key, event.target.value)}
                          required
                          type="number"
                          value={weather[key]}
                        />
                        <span className="whitespace-nowrap text-xs text-gray-600">{unit}</span>
                      </span>
                    </label>
                  ))}
                </div>
                <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-sky-900">
                  <CloudSun aria-hidden="true" className="h-4 w-4" />
                  Partly Cloudy
                </p>
              </FormCard>
            )}

            {updateTypes.market && (
              <FormCard className="border-green-100 bg-gradient-to-br from-green-50 to-emerald-100/70">
                <h2 className="mb-2 flex items-center gap-2 text-sm font-extrabold text-gray-900">
                  <Sprout aria-hidden="true" className="h-5 w-5 text-green-700" />
                  Market Price (Top Crops)
                </h2>
                <div className="grid grid-cols-[minmax(0,1fr)_86px_64px_24px] gap-x-2 gap-y-1.5 text-[10px] sm:grid-cols-[minmax(0,1fr)_100px_74px_26px]">
                  <span className="font-bold text-gray-600">Crop</span>
                  <span className="font-bold text-gray-600">Price (/Quintal)</span>
                  <span className="font-bold text-gray-600">Change</span>
                  <span aria-hidden="true" />
                  {marketPrices.map((item) => (
                    <div className="contents" key={item.id}>
                      <input
                        aria-label="Crop name"
                        className="min-w-0 rounded-md border border-gray-300 bg-white px-2 py-1 text-xs font-semibold text-gray-800"
                        onChange={(event) => updateMarketPrice(item.id, 'crop', event.target.value)}
                        value={item.crop}
                      />
                      <input
                        aria-label={`Price per quintal for ${item.crop || 'crop'}`}
                        className="min-w-0 rounded-md border border-gray-300 bg-white px-2 py-1 text-xs text-gray-800"
                        min="0"
                        onChange={(event) => updateMarketPrice(item.id, 'price', event.target.value)}
                        type="number"
                        value={item.price}
                      />
                      <span className={`whitespace-nowrap self-center text-[10px] font-bold ${item.change.startsWith('-') ? 'text-red-700' : 'text-green-700'}`}>
                        {item.change}
                      </span>
                      <button
                        aria-label={`Remove ${item.crop || 'crop'}`}
                        className="flex items-center justify-center text-red-600 hover:text-red-800"
                        onClick={() => removeMarketCrop(item.id)}
                        type="button"
                      >
                        <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  className="mx-auto mt-2 flex items-center gap-1 rounded-lg border border-green-600 bg-white px-3 py-1 text-xs font-bold text-green-800 hover:bg-green-50"
                  onClick={addMarketCrop}
                  type="button"
                >
                  <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                  Add Crop
                </button>
              </FormCard>
            )}

            {updateTypes.suggestion && (
              <FormCard className="border-amber-100 bg-gradient-to-br from-amber-50 to-orange-100/60">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-gray-900">
                  <Sprout aria-hidden="true" className="h-5 w-5 text-amber-700" />
                  Crop Suggestion
                </h2>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-[11px] font-semibold text-gray-700">
                    Select Season <span className="text-red-600">*</span>
                    <select className={inputClass} onChange={(event) => setSeason(event.target.value)} value={season}>
                      <option>Rabi</option>
                      <option>Kharif</option>
                      <option>Zaid</option>
                    </select>
                  </label>
                  <label className="text-[11px] font-semibold text-gray-700">
                    Region/District <span className="text-red-600">*</span>
                    <input
                      className={inputClass}
                      onChange={(event) => setDistrict(event.target.value)}
                      required
                      value={district}
                    />
                  </label>
                </div>
                <div className="mt-3">
                  <p className="text-[11px] font-semibold text-gray-700">
                    Suggested Crops <span className="text-red-600">*</span>
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {suggestedCrops.map((crop) => (
                      <button
                        aria-label={`Remove ${crop} suggestion`}
                        className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-[11px] font-semibold text-green-900 hover:bg-green-200"
                        key={crop}
                        onClick={() => setSuggestedCrops((current) => current.filter((item) => item !== crop))}
                        type="button"
                      >
                        {crop} <span aria-hidden="true">×</span>
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 flex gap-2">
                    <input
                      aria-label="Type a crop to add"
                      className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                      onChange={(event) => setNewSuggestedCrop(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault()
                          addSuggestedCrop()
                        }
                      }}
                      placeholder="Type a crop name"
                      value={newSuggestedCrop}
                    />
                    <button
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-green-700 bg-white px-3 py-2 text-xs font-bold text-green-800 hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={
                        !newSuggestedCrop.trim() ||
                        suggestedCrops.some(
                          (crop) =>
                            crop.toLowerCase() ===
                            newSuggestedCrop.trim().toLowerCase(),
                        )
                      }
                      onClick={addSuggestedCrop}
                      type="button"
                    >
                      <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>
                </div>
                <label className="mt-3 block text-[11px] font-semibold text-gray-700">
                  Suggestion Details
                  <textarea
                    className={`${inputClass} resize-y`}
                    maxLength={300}
                    onChange={(event) => setSuggestionDetails(event.target.value)}
                    rows={2}
                    value={suggestionDetails}
                  />
                </label>
                <p className="text-right text-[10px] text-gray-500">
                  {suggestionDetails.length} / 300
                </p>
              </FormCard>
            )}

            <div className="flex h-full flex-col gap-3 lg:col-start-2">
              <div className="grid grid-cols-1 gap-3">
                <label className="block text-xs font-bold text-gray-800">
                  Additional Message <span className="font-normal text-gray-500">(Optional)</span>
                  <textarea
                    className={`${inputClass} min-h-[132px] resize-y font-normal`}
                    maxLength={300}
                    onChange={(event) => setAdditionalMessage(event.target.value)}
                    placeholder="Add a short message..."
                    value={additionalMessage}
                    rows={5}
                  />
                  <span className="block text-right text-[10px] font-normal text-gray-500">
                    {additionalMessage.length} / 300
                  </span>
                </label>
              </div>
              <SubmitButton
                className="mt-auto sm:w-auto sm:min-w-[180px] sm:self-end"
                label="Post Update"
              />
            </div>
        </div>
      </form>

      {error && (
        <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}
      {feedback && (
        <p className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800" role="status">
          {feedback}
        </p>
      )}
    </div>
  )

}
