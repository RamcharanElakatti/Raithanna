import { useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Sprout,
} from 'lucide-react'
import {
  agentApi,
  downloadUploadedFile,
  getSoilReportDocument,
  resolveUploadedFileUrl,
  soilTestingApi,
} from '../../../services/api.js'
import { getAgentRequestsFromStorage } from '../applicationStore.js'
import { fetchCurrentUser } from '../../../services/authSession.js'

const SUPPORT_NEEDS = [
  { key: 'soilTest', label: 'Soil test' },
  { key: 'waterTesting', label: 'Water treatment' },
  { key: 'funding', label: 'Funding' },
  { key: 'fencing', label: 'Fencing' },
  { key: 'machines', label: 'Farm machines' },
  { key: 'training', label: 'Farming training' },
  { key: 'manpower', label: 'Manpower' },
  { key: 'seeds', label: 'Seeds' },
  { key: 'fertilizers', label: 'Fertilizers' },
  { key: 'pesticides', label: 'Pesticides' },
  { key: 'feeding', label: 'Feeding support' },
  { key: 'support', label: 'Other farming support' },
  { key: 'insurance', label: 'Insurance' },
  { key: 'production', label: 'Production support' },
  { key: 'marketing', label: 'Marketing support' },
  { key: 'exporting', label: 'Exporting support' },
  { key: 'storage', label: 'Storage' },
]

const SUPPORT_REQUIREMENT_LABELS = {
  soilTest: 'Soil Testing',
  waterTesting: 'Water Treatment',
  funding: 'Funding',
  fencing: 'Fencing',
  machines: 'Farm Machines',
  training: 'Farming Training',
  manpower: 'Manpower',
  seeds: 'Seeds',
  fertilizers: 'Fertilizers',
  pesticides: 'Pesticides',
  feeding: 'Feeding Support',
  support: 'Other Farming Support',
  insurance: 'Insurance',
  production: 'Production Support',
  marketing: 'Marketing Support',
  exporting: 'Exporting Support',
  storage: 'Storage',
}

function getApiItems(response, label = 'crop-help') {
  const items = response?.data?.cropNeeds ||
    response?.data ||
    response?.cropNeeds ||
    response
  if (!Array.isArray(items)) {
    throw new Error(`The ${label} response was not a list.`)
  }
  return items
}

function getAgentRequest(response) {
  const request = response?.data?.request ||
    response?.data ||
    response?.request ||
    response
  if (!request || typeof request !== 'object' || Array.isArray(request)) {
    throw new Error('The agent request response was invalid.')
  }
  return request
}

function getProgressSteps(cropNeed) {
  const progress = cropNeed.progress || {}
  const needStatuses = progress.needStatuses || {}
  const selectedNeeds = SUPPORT_NEEDS.filter(
    ({ key }) => cropNeed.needs?.[key] === 'Yes',
  )

  return [
    {
      id: 'submitted',
      label: 'Request submitted',
      done: Boolean(progress.submitted || cropNeed.agentRequestId),
    },
    {
      id: 'agent-notified',
      label: 'Agent notified',
      done: Boolean(progress.agentNotified),
    },
    ...selectedNeeds.map(({ key, label }) => ({
      id: key,
      key,
      label,
      done: Boolean(needStatuses[key]),
    })),
    {
      id: 'completed',
      label: 'Support completed',
      done:
        Boolean(progress.completed) ||
        String(cropNeed.agentRequest?.status || '').toLowerCase() === 'completed',
    },
  ]
}

function getRequestStatus(cropNeed) {
  const agentStatus = cropNeed.agentRequest?.status
  if (agentStatus) return agentStatus
  if (cropNeed.progress?.completed) return 'Completed'
  if (cropNeed.progress?.agentNotified) return 'In Progress'
  if (cropNeed.progress?.submitted || cropNeed.agentRequestId) return 'Submitted'
  return cropNeed.status || 'Draft'
}

function isCompletedCropNeed(cropNeed) {
  return Boolean(cropNeed.progress?.completed) ||
    String(cropNeed.agentRequest?.status || '').trim().toLowerCase() === 'completed'
}

function formatDate(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleDateString()
}

function formatStatus(value) {
  return String(value)
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function findCachedAgentRequest(cropNeed, requests, user) {
  const cropNeedId = String(cropNeed.id || '')
  const agentRequestId = String(cropNeed.agentRequestId || '')
  const farmerId = String(user?.id || '')
  const farmerPhone = String(user?.mobile || user?.phone || '').replace(/\D/g, '')

  return requests.find((request) => {
    const requestNeedId = String(request.farmerCropNeedId || '')
    const requestId = String(request.id || '')
    const linkedToNeed = Boolean(cropNeedId && requestNeedId === cropNeedId)
    const linkedByRequestId = Boolean(agentRequestId && requestId === agentRequestId)
    if (!linkedToNeed && !linkedByRequestId) return false
    if (requestNeedId && cropNeedId && requestNeedId !== cropNeedId) return false
    if (request.farmerId && farmerId && String(request.farmerId) !== farmerId) return false

    const requestPhone = String(request.farmerPhone || request.phone || '').replace(/\D/g, '')
    return !requestPhone || !farmerPhone || requestPhone === farmerPhone
  })
}

function statusStyle(status) {
  const normalized = String(status).toLowerCase()
  if (normalized === 'completed') return 'bg-green-100 text-green-800'
  if (normalized === 'rejected') return 'bg-red-100 text-red-800'
  if (normalized === 'cancelled') return 'bg-gray-100 text-gray-700'
  if (normalized === 'new' || normalized === 'submitted' || normalized === 'pending') {
    return 'bg-amber-100 text-amber-800'
  }
  return 'bg-blue-100 text-blue-800'
}

function formatDetailLabel(value) {
  return String(value)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]/g, ' ')
    .replace(/^./, (letter) => letter.toUpperCase())
}

function hasValue(value) {
  if (value === undefined || value === null) return false
  if (typeof value === 'string') return value.trim() !== ''
  if (Array.isArray(value)) return value.length > 0
  if (typeof value === 'object') return Object.keys(value).length > 0
  return true
}

function SoilReportDocumentLinks({ documentUrl, documentName }) {
  const [downloadError, setDownloadError] = useState('')
  const resolvedUrl = resolveUploadedFileUrl(documentUrl)
  const fileName = documentName || 'Soil test report document'

  async function handleDownload() {
    setDownloadError('')
    try {
      await downloadUploadedFile(resolvedUrl, fileName)
    } catch (error) {
      console.error('Unable to download the soil test report document.', error)
      setDownloadError('The document could not be downloaded. Please try again.')
    }
  }

  return (
    <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-3 gap-y-1">
      <a className="min-w-0 max-w-full break-all font-semibold text-[#267444] underline hover:text-[#0b5b2b]" href={resolvedUrl} rel="noreferrer" target="_blank">
        View {fileName}
      </a>
      <button className="shrink-0 font-semibold text-[#267444] underline hover:text-[#0b5b2b]" onClick={handleDownload} type="button">
        Download
      </button>
      {downloadError && <span className="basis-full text-xs text-red-700" role="alert">{downloadError}</span>}
    </div>
  )
}

function StructuredValue({ value }) {
  if (Array.isArray(value)) {
    return (
      <ul className="w-full min-w-0 space-y-1">
        {value.map((item, index) => (
          <li className="w-full min-w-0 rounded-lg bg-white p-2" key={item?.id ?? `${index}`}>
            <StructuredValue value={item} />
          </li>
        ))}
      </ul>
    )
  }
  if (value && typeof value === 'object' && typeof value.documentUrl === 'string') {
    return (
      <SoilReportDocumentLinks
        documentName={value.documentName}
        documentUrl={value.documentUrl}
      />
    )
  }
  if (value && typeof value === 'object') {
    return (
      <dl className="grid min-w-0 grid-cols-1 gap-x-4 gap-y-2 md:grid-cols-2 lg:grid-cols-3">
        {Object.entries(value).filter(([, entry]) => hasValue(entry)).map(([key, entry]) => (
          <div
            className={`min-w-0 ${Array.isArray(entry) ? 'md:col-span-2' : ''}`}
            key={key}
          >
            <dt className="break-words text-xs font-semibold text-gray-500">{formatDetailLabel(key)}</dt>
            <dd className="mt-0.5 min-w-0 break-words text-sm text-gray-800">
              <StructuredValue value={entry} />
            </dd>
          </div>
        ))}
      </dl>
    )
  }
  if (typeof value === 'boolean') return <span>{value ? 'Yes' : 'No'}</span>
  return <span className="whitespace-pre-wrap break-words">{String(value)}</span>
}

function getRequirementValue(values, requirementName, step, request) {
  if (!values || typeof values !== 'object' || Array.isArray(values)) return undefined

  const mappedNames = Object.entries(request.needKeysByRequirement || {})
    .filter(([, key]) => String(key).toLowerCase() === String(step.key).toLowerCase())
    .map(([name]) => name)
  const wantedNames = [
    requirementName,
    ...mappedNames,
    SUPPORT_REQUIREMENT_LABELS[step.key],
    step.label,
    step.key,
  ]
    .filter(Boolean)
    .map((name) => String(name).toLowerCase().replace(/[^a-z0-9]/g, ''))
  const entry = Object.entries(values).find(([name]) => (
    wantedNames.includes(String(name).toLowerCase().replace(/[^a-z0-9]/g, ''))
  ))
  return entry?.[1]
}

function getSoilTestingStepData(cropNeed, soilTestingData) {
  const {
    requests = [],
    reports = [],
    loading = false,
    requestError = '',
    reportError = '',
  } = soilTestingData || {}

  if (loading) return 'Loading your soil testing requests and reports...'
  if (requestError) return requestError
  if (requests.length === 0) return 'No soil testing requests were found for your account.'

  const cropLabel = String(cropNeed.crop || cropNeed.cropName || '').trim()
  const cropName = cropLabel.toLowerCase()
  if (!cropName) return 'Crop name is unavailable, so soil testing data cannot be matched.'

  const cropRequests = requests.filter((request) => (
    String(request.crop || request.cropName || '').trim().toLowerCase() === cropName
  ))
  if (cropRequests.length === 0) {
    return `No soil testing requests were found for ${cropLabel}.`
  }

  const requestDetails = cropRequests.map((request) => {
    const requestId = String(request.id || '').trim()
    const requestReports = requestId
      ? reports.filter((report) => (
          String(report.requestId || '').trim() === requestId &&
          (!String(report.crop || '').trim() ||
            String(report.crop).trim().toLowerCase() === cropName)
        ))
      : []
    const latestReport = requestReports
      .slice()
      .sort((first, second) => (
        new Date(second.createdAt || second.testDate || 0).getTime() -
        new Date(first.createdAt || first.testDate || 0).getTime()
      ))[0]
    const reportDetails = latestReport ? [latestReport].map((report) => {
      const testDate = report.testDate || report.createdAt
      return Object.fromEntries(
        [
          ['Status', formatStatus(report.status || 'Completed')],
          ['Test date', testDate ? formatDate(testDate) : undefined],
          ['pH', report.soilPh],
          ['Nitrogen (N)', report.nitrogen],
          ['Phosphorus (P)', report.phosphorus],
          ['Potassium (K)', report.potassium],
          ['Organic carbon', report.organicCarbon],
          ['Micronutrients', report.micronutrients],
          ['Recommendations', report.recommendation || report.recommendations],
          [
            'Report document',
            report.documentUrl
              ? {
                  documentUrl: report.documentUrl,
                  documentName: report.documentName,
                }
              : report.documentError ||
                'No document is linked to this report. Ask the tester to attach it from the completed report.',
          ],
        ].filter(([, value]) => hasValue(value)),
      )
    }) : []
    const requestedDate = request.requestedOn || request.createdAt

    return Object.fromEntries(
      [
        ['Requested', requestedDate ? formatDate(requestedDate) : undefined],
        [
          'Reports',
          reportError
            ? `Report data could not be loaded: ${reportError}`
            : reportDetails.length > 0
              ? reportDetails
              : 'No report has been submitted for this request yet.',
        ],
      ].filter(([, value]) => hasValue(value)),
    )
  })

  return {
    Requests: requestDetails,
  }
}

function getProgressStepDetails(cropNeed, step, soilTestingData) {
  const request = cropNeed.agentRequest || {}

  if (step.id === 'submitted') {
    return [
      ['Crop', cropNeed.crop || cropNeed.cropName],
      ['Land size', cropNeed.landSize],
      ['Soil type', cropNeed.soil],
      ['Submitted', formatDate(cropNeed.createdAt)],
      ['Submission status', step.done ? 'Submitted' : cropNeed.status],
    ].filter(([, value]) => hasValue(value))
  }

  if (step.id === 'agent-notified') {
    return [
      ['Notification status', cropNeed.progress?.agentNotified ? 'Agent notified' : 'Awaiting agent notification'],
      ['Assigned vendor', request.assignedVendor],
      ['Requested date', request.requestedDate],
      ['Agent notes', request.notes],
    ].filter(([, value]) => hasValue(value))
  }

  if (step.id === 'completed') {
    return [
      ['Completion status', step.done ? 'Support completed' : 'In progress'],
      ['Agent notes', request.notes],
      ['Budget', request.budget],
      ['Duration', request.duration],
    ].filter(([, value]) => hasValue(value))
  }

  const requirementName = Object.entries(request.needKeysByRequirement || {})
    .find(([, key]) => key === step.key)?.[0] ||
    SUPPORT_REQUIREMENT_LABELS[step.key]
  const requirementDetails = getRequirementValue(
    request.requirementDetails,
    requirementName,
    step,
    request,
  )
  const supplyItems = getRequirementValue(request.supplyItems, requirementName, step, request)

  const details = [
    ['Support type', step.label],
    ['Progress', step.done ? 'Completed' : 'In progress'],
    ['Requirement details', requirementDetails],
    ['Service category', request.category],
    ['Service needed', request.serviceNeeded],
    ...(step.key === 'machines'
      ? [
          ['Machine / equipment', request.machine],
          ['Machine selections and costs', request.machineItems],
        ]
      : []),
    ['Items and costs', supplyItems],
    ['Assigned vendor', request.assignedVendor],
    ['Requested date', request.requestedDate],
    ['Budget', request.budget],
    ['Duration', request.duration],
    ['Agent notes', request.notes],
  ]

  if (step.key === 'soilTest') {
    details.push(['Soil testing requests and reports', getSoilTestingStepData(cropNeed, soilTestingData)])
  }

  return details.filter(([, value]) => hasValue(value))
}

function ProgressStepRow({ cropNeed, step, index, soilTestingData, onOpenProgressStep }) {
  const [isOpen, setIsOpen] = useState(false)
  const details = getProgressStepDetails(cropNeed, step, soilTestingData)
  const detailsId = `progress-${cropNeed.id}-${step.id}-details`

  return (
    <li className="rounded-lg border border-[#e7eee8] bg-[#fbfdfb] px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-3">
        <span
          aria-hidden="true"
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
            step.done
              ? 'bg-green-100 text-green-800'
              : 'bg-gray-100 text-gray-500'
          }`}
        >
          {step.done ? <CheckCircle2 className="h-4 w-4" /> : index + 1}
        </span>
        <span className="min-w-0 flex-1 text-sm font-medium text-[#29382e]">{step.label}</span>
        <span className={`text-xs font-semibold ${step.done ? 'text-green-700' : 'text-gray-500'}`}>
          {step.done ? 'Done' : 'In progress'}
        </span>
        <button
          aria-controls={detailsId}
          aria-expanded={isOpen}
          className="rounded-md px-2 py-1 text-xs font-bold text-green-800 hover:bg-green-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-green-700"
          onClick={() => {
            const shouldOpen = !isOpen
            setIsOpen(shouldOpen)
            if (shouldOpen) onOpenProgressStep()
          }}
          type="button"
        >
          {isOpen ? 'Hide' : 'View'}
        </button>
      </div>
      {isOpen && (
        <div className="mt-3 border-t border-[#e7eee8] pt-3" id={detailsId}>
          {details.length === 0 ? (
            <p className="text-sm text-gray-600">No additional details have been added for this step yet.</p>
          ) : (
            <dl className="grid min-w-0 gap-x-5 gap-y-3 sm:grid-cols-2">
              {details.map(([label, value]) => (
                <div
                  className={`min-w-0 ${label === 'Soil testing requests and reports' ? 'sm:col-span-2' : ''}`}
                  key={label}
                >
                  <dt className="text-xs font-semibold text-gray-500">{label}</dt>
                  <dd className="mt-1 break-words text-sm text-gray-800">
                    <StructuredValue value={value} />
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}
    </li>
  )
}

function CropNeedProgressCard({ cropNeed, isFocused, soilTestingData, onOpenProgressStep }) {
  const steps = getProgressSteps(cropNeed)
  const completedSteps = steps.filter((step) => step.done).length
  const progressPercent = Math.round((completedSteps / steps.length) * 100)
  const status = getRequestStatus(cropNeed)

  return (
    <article
      className={`rounded-xl border bg-white p-5 shadow-sm sm:p-6 ${
        isFocused ? 'border-green-500 ring-2 ring-green-100' : 'border-[#e0e9e2]'
      }`}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            Crop help request {cropNeed.agentRequestId ? `· ${cropNeed.agentRequestId}` : ''}
          </p>
          <h2 className="mt-1 text-xl font-bold text-[#183b27]">
            {cropNeed.crop || cropNeed.cropName || 'Crop support'}
          </h2>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusStyle(status)}`}>
          {status}
        </span>
      </header>

      <div className="mt-4 grid gap-3 text-sm text-gray-600 sm:grid-cols-2 lg:grid-cols-3">
        <p className="flex items-center gap-2">
          <CalendarDays aria-hidden="true" className="h-4 w-4 shrink-0 text-green-700" />
          <span><span className="font-semibold text-gray-800">Submitted:</span> {formatDate(cropNeed.createdAt)}</span>
        </p>
        {cropNeed.landSize && (
          <p><span className="font-semibold text-gray-800">Land size:</span> {cropNeed.landSize}</p>
        )}
        {cropNeed.soil && (
          <p><span className="font-semibold text-gray-800">Soil type:</span> {cropNeed.soil}</p>
        )}
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between gap-3 text-xs">
          <span className="font-semibold text-[#294a34]">Request progress</span>
          <span className="font-bold text-green-800">{progressPercent}%</span>
        </div>
        <div
          aria-label={`Request progress ${progressPercent}%`}
          aria-valuemax="100"
          aria-valuemin="0"
          aria-valuenow={progressPercent}
          className="h-2 overflow-hidden rounded-full bg-gray-100"
          role="progressbar"
        >
          <div
            className="h-full rounded-full bg-[#16813b] transition-all"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <ol aria-label="Crop support steps" className="mt-5 space-y-2">
        {steps.map((step, index) => (
          <ProgressStepRow
            cropNeed={cropNeed}
            index={index}
            key={step.id}
            onOpenProgressStep={onOpenProgressStep}
            soilTestingData={soilTestingData}
            step={step}
          />
        ))}
      </ol>

    </article>
  )
}

function CropHelpProgress({ user, authReady = true }) {
  const [cropNeeds, setCropNeeds] = useState([])
  const [soilRequests, setSoilRequests] = useState([])
  const [soilReports, setSoilReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [soilLoading, setSoilLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [agentStatusWarning, setAgentStatusWarning] = useState('')
  const [soilRequestError, setSoilRequestError] = useState('')
  const [soilReportError, setSoilReportError] = useState('')
  const [refreshCount, setRefreshCount] = useState(0)
  const [activeGroup, setActiveGroup] = useState('in-progress')

  useEffect(() => {
    let active = true

    if (!authReady) {
      setLoading(true)
      setRefreshing(false)
      return () => {
        active = false
      }
    }

    async function loadSoilTestingHistory() {
      const farmerPhone = user?.mobile || user?.phone
      if (!farmerPhone) {
        setSoilRequests([])
        setSoilReports([])
        setSoilRequestError('A phone number is required to find your soil testing requests.')
        setSoilLoading(false)
        return
      }

      setSoilLoading(true)
      setSoilRequestError('')
      setSoilReportError('')
      try {
        const requestResponse = await soilTestingApi.getFarmerRequests(farmerPhone)
        const requests = getApiItems(requestResponse, 'soil testing requests')
        if (!active) return
        setSoilRequests(requests)

        if (requests.length === 0) {
          setSoilReports([])
          return
        }

        try {
          const reportResponse = await soilTestingApi.getReports()
          const allReports = getApiItems(reportResponse, 'soil testing reports')
          const requestIds = new Set(requests.map((request) => String(request.id)))
          if (active) {
            setSoilReports(
              allReports
                .filter((report) => report.requestId && requestIds.has(String(report.requestId)))
                .map((report) => {
                  let document
                  if (report.documentUrl) {
                    document = {
                      documentUrl: resolveUploadedFileUrl(report.documentUrl),
                      documentName: report.documentName,
                    }
                  } else {
                    try {
                      document = getSoilReportDocument(report.requestId)
                    } catch (error) {
                      console.error('Unable to read the soil report document link.', error)
                      document = { documentError: 'The attached document link could not be loaded.' }
                    }
                  }
                  return document ? { ...report, ...document } : report
                }),
            )
          }
        } catch (error) {
          console.error('Unable to load soil testing reports.', error)
          if (active) {
            setSoilReportError(error?.message || 'Soil test reports could not be loaded. Please refresh to try again.')
          }
        }
      } catch (error) {
        console.error('Unable to load the farmer soil testing requests.', error)
        if (active) {
          setSoilRequests([])
          setSoilReports([])
          setSoilRequestError('Soil testing requests could not be loaded. Please refresh to try again.')
        }
      } finally {
        if (active) setSoilLoading(false)
      }
    }

    async function loadCropNeeds() {
      if (!user?.id && !user?.mobile && !user?.phone) {
        setCropNeeds([])
        setLoadError('Sign in to view your crop-help request progress.')
        setLoading(false)
        setRefreshing(false)
        return
      }

      setRefreshing(true)
      setLoadError('')
      setAgentStatusWarning('')
      try {
        const response = await agentApi.getFarmerCropNeeds(
          user?.id ? String(user.id) : '',
          user?.mobile || user?.phone || '',
        )
        const needs = getApiItems(response)
        const cachedAgentRequests = getAgentRequestsFromStorage()
        const userRole = String(user?.role || user?.userRole || '')
          .replace(/^ROLE_/i, '')
          .toUpperCase()
        const canFetchAgentRequests = userRole === 'AGENT' || userRole === 'ADMIN'
        const requestsToLoad = []
        const requestByNeedIndex = new Map()
        let unavailableRequestCount = 0

        needs.forEach((need, index) => {
          const cachedRequest = findCachedAgentRequest(need, cachedAgentRequests, user)
          if (cachedRequest) {
            requestByNeedIndex.set(index, cachedRequest)
          } else if (need.agentRequestId && canFetchAgentRequests) {
            requestsToLoad.push({ need, index })
          } else if (need.agentRequestId) {
            unavailableRequestCount += 1
          }
        })

        const requestResults = await Promise.allSettled(
          requestsToLoad.map(({ need }) => agentApi.getRequestById(need.agentRequestId)),
        )
        let failedRequestCount = 0

        requestResults.forEach((result, index) => {
          const needIndex = requestsToLoad[index].index
          if (result.status === 'fulfilled') {
            try {
              requestByNeedIndex.set(needIndex, getAgentRequest(result.value))
            } catch (error) {
              console.error('Unable to read an agent request status.', error)
              failedRequestCount += 1
            }
          } else {
            console.error('Unable to load an agent request status.', result.reason)
            failedRequestCount += 1
          }
        })

        if (active) {
          setCropNeeds(needs.map((need, index) => ({
            ...need,
            agentRequest: requestByNeedIndex.get(index) || null,
          })))
          setAgentStatusWarning(
            failedRequestCount > 0
              ? 'Some agent status details could not be refreshed. The saved progress is still shown.'
              : unavailableRequestCount > 0
                ? 'Agent details are not available in this browser session yet. Open the request from the agent account here, then refresh.'
              : '',
          )
        }
      } catch (error) {
        console.error('Unable to load crop-help progress.', error)
        if (active) setLoadError('Crop-help requests could not be loaded. Please try again.')
      } finally {
        if (active) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    }

    loadCropNeeds()
    loadSoilTestingHistory()
    const refresh = () => setRefreshCount((count) => count + 1)
    const refreshOnStorage = (event) => {
      if (event.key === 'raithanna-soil-report-documents') refresh()
    }
    const intervalId = window.setInterval(refresh, 30000)
    window.addEventListener('raithanna-agent-requests-updated', refresh)
    window.addEventListener('raithanna-farmer-crop-needs-updated', refresh)
    window.addEventListener('raithanna-soil-requests-updated', refresh)
    window.addEventListener('storage', refreshOnStorage)

    return () => {
      active = false
      window.clearInterval(intervalId)
      window.removeEventListener('raithanna-agent-requests-updated', refresh)
      window.removeEventListener('raithanna-farmer-crop-needs-updated', refresh)
      window.removeEventListener('raithanna-soil-requests-updated', refresh)
      window.removeEventListener('storage', refreshOnStorage)
    }
  }, [authReady, user, refreshCount])

  async function retryLoading() {
    setRefreshing(true)
    if (!user?.id && !user?.mobile && !user?.phone) {
      await fetchCurrentUser()
    }
    setRefreshCount((count) => count + 1)
  }

  const cropNeedId = useMemo(
    () => new URLSearchParams(window.location.search).get('cropNeedId'),
    [],
  )
  const sortedCropNeeds = useMemo(() => (
    [...cropNeeds].sort((first, second) => (
      new Date(second.createdAt || 0).getTime() - new Date(first.createdAt || 0).getTime()
    ))
  ), [cropNeeds])
  const inProgressCropNeeds = useMemo(
    () => sortedCropNeeds.filter((cropNeed) => !isCompletedCropNeed(cropNeed)),
    [sortedCropNeeds],
  )
  const completedCropNeeds = useMemo(
    () => sortedCropNeeds.filter(isCompletedCropNeed),
    [sortedCropNeeds],
  )
  const activeCropNeeds = activeGroup === 'completed'
    ? completedCropNeeds
    : inProgressCropNeeds
  const activeGroupLabel = activeGroup === 'completed' ? 'Completed' : 'In Progress'

  return (
    <section className="min-h-[calc(100vh-76px)] bg-[#f7faf8] px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
      <div className="mx-auto max-w-5xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-green-700">Farmer services</p>
            <h1 className="mt-1 text-2xl font-extrabold text-[#183b27] sm:text-3xl">Crop Help Progress</h1>
            <p className="mt-2 text-sm text-gray-600">
              Track agent updates and support progress for each crop-help request.
            </p>
          </div>
          <button
            className="inline-flex items-center gap-2 rounded-lg border border-[#cbd9ce] bg-white px-4 py-2 text-sm font-semibold text-[#294a34] hover:bg-green-50 disabled:opacity-60"
            disabled={refreshing}
            onClick={() => setRefreshCount((count) => count + 1)}
            type="button"
          >
            <RefreshCw aria-hidden="true" className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </header>

        {agentStatusWarning && (
          <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
            {agentStatusWarning}
          </p>
        )}
        {loadError && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800" role="alert">
            <p>{loadError}</p>
            {!user?.id && !user?.mobile && !user?.phone && (
              <a
                className="mt-3 inline-block font-semibold underline"
                href="/login?role=Farmer&returnTo=%2Fcrop-help-progress"
              >
                Sign in as a farmer
              </a>
            )}
            <button
              className="mt-3 font-semibold underline"
              onClick={retryLoading}
              type="button"
            >
              Try again
            </button>
          </div>
        )}
        {loading && !loadError && (
          <div className="rounded-xl border border-[#e0e9e2] bg-white p-8 text-center text-sm text-gray-600">
            Loading crop-help requests...
          </div>
        )}
        {!loading && !loadError && sortedCropNeeds.length === 0 && (
          <div className="rounded-xl border border-dashed border-[#cbd9ce] bg-white px-6 py-12 text-center">
            <Sprout aria-hidden="true" className="mx-auto h-10 w-10 text-green-700" />
            <h2 className="mt-4 text-lg font-bold text-[#183b27]">No crop-help requests yet</h2>
            <p className="mt-2 text-sm text-gray-600">Add a crop need to start tracking its progress.</p>
            <a
              className="mt-5 inline-flex rounded-lg bg-[#087a31] px-4 py-2.5 text-sm font-semibold text-white no-underline hover:bg-[#066326]"
              href="/farmerproject"
            >
              Add Crop Need
            </a>
          </div>
        )}
        {!loading && !loadError && sortedCropNeeds.length > 0 && (
          <>
            <div
              aria-label="Filter crop-help requests"
              className="mb-5 grid grid-cols-2 gap-2 rounded-xl border border-[#dce7de] bg-white p-2"
              role="group"
            >
              {[
                { id: 'in-progress', label: 'In Progress', count: inProgressCropNeeds.length },
                { id: 'completed', label: 'Completed', count: completedCropNeeds.length },
              ].map(({ id, label, count }) => (
                <button
                  aria-pressed={activeGroup === id}
                  aria-controls="crop-help-request-panel"
                  className={`rounded-lg px-4 py-2.5 text-sm font-bold transition-colors ${
                    activeGroup === id
                      ? 'bg-[#087a31] text-white'
                      : 'text-[#294a34] hover:bg-green-50'
                  }`}
                  id={`crop-help-tab-${id}`}
                  key={id}
                  onClick={() => setActiveGroup(id)}
                  type="button"
                >
                  {label} <span className={activeGroup === id ? 'text-green-100' : 'text-gray-500'}>({count})</span>
                </button>
              ))}
            </div>
            <section
              aria-label={`${activeGroupLabel} crop-help requests`}
              className="space-y-4"
              id="crop-help-request-panel"
            >
              <h2 className="sr-only">{activeGroupLabel} crop-help requests</h2>
              {activeCropNeeds.length > 0 ? (
                activeCropNeeds.map((cropNeed) => (
                  <CropNeedProgressCard
                    cropNeed={cropNeed}
                    isFocused={String(cropNeed.id) === cropNeedId}
                    key={cropNeed.id}
                    onOpenProgressStep={() => setRefreshCount((count) => count + 1)}
                    soilTestingData={{
                      loading: soilLoading,
                      reportError: soilReportError,
                      reports: soilReports,
                      requestError: soilRequestError,
                      requests: soilRequests,
                    }}
                  />
                ))
              ) : (
                <p className="rounded-lg border border-dashed border-[#cbd9ce] bg-white px-4 py-5 text-sm text-gray-600">
                  {activeGroup === 'completed'
                    ? 'No crop-help requests have been completed yet.'
                    : 'No crop-help requests are currently in progress.'}
                </p>
              )}
            </section>
          </>
        )}
      </div>
    </section>
  )
}

export default CropHelpProgress
