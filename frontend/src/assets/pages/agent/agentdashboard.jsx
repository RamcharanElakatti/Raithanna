import { useEffect, useState } from 'react'
import AgentSidebar from './sidebar.jsx'
import { getAgentRequests } from './requests.jsx'
import { getCurrentUser, AUTH_CHANGE_EVENT, initAuthSession } from '../../../services/authSession.js'
import { agentApi } from '../../../services/api.js'
import { saveAgentRequestsToStorage } from '../applicationStore.js'

function StatIcon({ type, className }) {
  const commonProps = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.8',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className,
    'aria-hidden': 'true',
  }

  if (type === 'requests') {
    return (
      <svg {...commonProps}>
        <path d="M7 4.75h7l4 4v10.5A2.25 2.25 0 0 1 15.75 21.5h-8.5A2.25 2.25 0 0 1 5 19.25V7A2.25 2.25 0 0 1 7.25 4.75Z" />
        <path d="M14 4.75V9h4" />
        <path d="M8.5 12.5h7" />
        <path d="M8.5 15.75h7" />
      </svg>
    )
  }

  if (type === 'farmers') {
    return (
      <svg {...commonProps}>
        <path d="M8 18.5v-1.25A3.25 3.25 0 0 1 11.25 14h1.5A3.25 3.25 0 0 1 16 17.25v1.25" />
        <path d="M12 11.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
        <path d="M5.5 8.5A2.5 2.5 0 0 1 8 6h.25" />
        <path d="M18.5 8.5A2.5 2.5 0 0 0 16 6h-.25" />
      </svg>
    )
  }

  if (type === 'vendors') {
    return (
      <svg {...commonProps}>
        <path d="M6.5 9.5h11l-1.2 8.25A2.3 2.3 0 0 1 14 20H10a2.3 2.3 0 0 1-2.3-2.25L6.5 9.5Z" />
        <path d="M9 9.5V7.75A3 3 0 0 1 12 5a3 3 0 0 1 3 2.75V9.5" />
        <path d="M9.75 13.25h4.5" />
      </svg>
    )
  }

  return (
    <svg {...commonProps}>
      <path d="M7.75 12.5 10.5 15.25 16.25 9.5" />
      <rect x="4.5" y="4.5" width="15" height="15" rx="3" />
    </svg>
  )
}

const inProgressStatuses = [
  'Contacted',
  'Requirement Confirmed',
  'Vendor Contacted',
  'Waiting for Response',
]
const awaitingVendorStatuses = ['Vendor Search', 'Quotation Received']

const statusStyles = {
  New: 'bg-blue-50 text-blue-700',
  Contacted: 'bg-orange-50 text-orange-700',
  'Vendor Search': 'bg-violet-50 text-violet-700',
  'Quotation Received': 'bg-purple-50 text-purple-700',
  Confirmed: 'bg-green-50 text-green-700',
}

export default function AgentDashboard() {
  const [currentUser, setCurrentUser] = useState(() => getCurrentUser())
  const [requests, setRequests] = useState(() => getAgentRequests(currentUser?.id))
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let active = true
    function loadAgentData(user) {
      const activeUser = user || getCurrentUser()
      if (activeUser && active) {
        setCurrentUser(activeUser)
      }
      const agentId = activeUser?.id ? String(activeUser.id) : ''
      const mobile = activeUser?.mobile || ''
      const name = activeUser?.fullName || activeUser?.name || ''

      agentApi
        .getRequests(agentId, mobile, name)
        .then((res) => {
          let data = []
          if (res && res.success && Array.isArray(res.data)) {
            data = res.data
          } else if (Array.isArray(res)) {
            data = res
          } else if (res && Array.isArray(res.data)) {
            data = res.data
          }
          if (active) {
            setRequests(data)
            setLoadError('')
            setLoading(false)
          }
          saveAgentRequestsToStorage(data)
        })
        .catch((err) => {
          console.error('Unable to load agent requests from backend', err)
          if (active) {
            setLoadError(err?.response?.data?.message || err?.message || 'Unable to load farmer requests from the database.')
            setLoading(false)
          }
        })
    }

    loadAgentData()
    initAuthSession().then((user) => {
      if (user && active) loadAgentData(user)
    })

    function handleAuthChange(event) {
      loadAgentData(event.detail)
    }

    function syncRequests() {
      const activeUser = getCurrentUser()
      const cached = getAgentRequests(activeUser?.id)
      if (cached && cached.length > 0 && active) {
        setRequests(cached)
      }
      loadAgentData()
    }

    window.addEventListener(AUTH_CHANGE_EVENT, handleAuthChange)
    window.addEventListener('raithanna-agent-requests-updated', syncRequests)
    const interval = setInterval(() => loadAgentData(), 4000)
    const handleFocus = () => loadAgentData()
    window.addEventListener('focus', handleFocus)
    return () => {
      active = false
      clearInterval(interval)
      window.removeEventListener(AUTH_CHANGE_EVENT, handleAuthChange)
      window.removeEventListener('raithanna-agent-requests-updated', syncRequests)
      window.removeEventListener('focus', handleFocus)
    }
  }, [])

  const completedCount = requests.filter(
    (request) => request.status === 'Completed',
  ).length
  const activeCount = requests.filter(
    (request) => request.status !== 'Completed' && request.status !== 'Cancelled',
  ).length
  const dashboardStats = [
    {
      type: 'requests',
      iconClass: 'bg-blue-50 text-blue-600',
      value: requests.length,
      label: 'Total requests',
    },
    {
      type: 'farmers',
      iconClass: 'bg-violet-50 text-violet-600',
      value: requests.filter((request) => request.status !== 'New').length,
      label: 'Farmers contacted',
    },
    {
      type: 'vendors',
      iconClass: 'bg-orange-50 text-orange-600',
      value: requests.filter((request) =>
        [...inProgressStatuses, ...awaitingVendorStatuses, 'Confirmed', 'Completed'].includes(
          request.status,
        ),
      ).length,
      label: 'Vendor connections',
    },
    {
      type: 'completed',
      iconClass: 'bg-green-50 text-green-600',
      value: completedCount,
      label: 'Completed services',
    },
  ]
  const requestStatuses = [
    {
      name: 'New requests',
      count: requests.filter((request) => request.status === 'New').length,
      color: 'bg-blue-500',
    },
    {
      name: 'In progress',
      count: requests.filter((request) =>
        inProgressStatuses.includes(request.status),
      ).length,
      color: 'bg-orange-500',
    },
    {
      name: 'Awaiting vendor',
      count: requests.filter((request) =>
        awaitingVendorStatuses.includes(request.status),
      ).length,
      color: 'bg-violet-500',
    },
    {
      name: 'Completed',
      count: completedCount,
      color: 'bg-green-600',
    },
  ].map((status) => ({
    ...status,
    width: `${requests.length ? (status.count / requests.length) * 100 : 0}%`,
  }))

  return (
    <>
      <AgentSidebar />
      <main className="ml-[288px] min-h-[calc(100vh-76px)] bg-[#f6f8f6] px-4 py-8 text-[#183b27] sm:px-6 lg:px-8 max-[760px]:ml-[288px] max-[760px]:min-h-[calc(100vh-110px)] max-[520px]:ml-[184px]">
        <div className="mx-auto max-w-[1200px]">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#39895b]">
              Agent workspace
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">
              Good morning, {currentUser?.fullName || currentUser?.name || 'Agent'} 👋
            </h1>
            <p className="mt-1 text-sm text-[#718074]">
              Here&apos;s what&apos;s happening with your farmer requests today.
            </p>
          </div>
          <a
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#167a39] px-4 text-sm font-bold text-white transition hover:bg-[#11682f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#167a39]"
            href="/agent/requests"
          >
            <span aria-hidden="true">＋</span>
            View requests
          </a>
        </header>

        {loadError && (
          <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700" role="alert">
            {loadError}
          </p>
        )}

        <section
          aria-label="Request summary"
          className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {dashboardStats.map((stat) => (
            <article
              className="rounded-xl border border-[#edf0ed] bg-white p-4 shadow-[0_3px_12px_rgba(27,72,43,0.05)]"
              key={stat.label}
            >
              <div className="flex items-center justify-start">
                <span
                  aria-hidden="true"
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.iconClass}`}
                >
                  <StatIcon type={stat.type} className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold text-[#193b27]">
                {stat.value}
              </p>
              <p className="mt-1 text-xs font-medium text-[#526057]">
                {stat.label}
              </p>
            </article>
          ))}
        </section>

        <section className="mt-5 rounded-xl border border-[#edf0ed] bg-white p-5 shadow-[0_3px_12px_rgba(27,72,43,0.05)]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold">Request status</h2>
              <p className="mt-1 text-xs text-[#718074]">Your current workload</p>
            </div>
            <span aria-hidden="true" className="text-sm text-[#16813b]">
              ⌁
            </span>
          </div>

          <div className="mt-4 rounded-lg bg-[#eff8f0] px-4 py-3">
            <p className="text-xs font-medium text-[#526057]">Active requests</p>
            <p className="mt-1 text-xl font-bold leading-none">{activeCount}</p>
            <p className="mt-1 text-[10px] text-[#718074]">Need your attention</p>
          </div>

          <div className="mt-4 space-y-3">
            {requestStatuses.map((status) => (
              <div key={status.name}>
                <div className="mb-1 flex justify-between text-[10px]">
                  <span className="text-[#526057]">{status.name}</span>
                  <span className="font-semibold text-[#344139]">
                    {status.count}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[#eef1ef]">
                  <div
                    className={`h-full rounded-full ${status.color}`}
                    style={{ width: status.width }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section
          className="mt-5 overflow-hidden rounded-xl border border-[#edf0ed] bg-white shadow-[0_3px_12px_rgba(27,72,43,0.05)]"
          id="recent-requests"
        >
          <div className="flex items-center justify-between gap-3 px-5 py-4">
            <div>
              <h2 className="text-base font-bold">Recent farmer applications</h2>
              <p className="mt-1 text-xs text-[#718074]">
                Latest requests from farmers
              </p>
            </div>
            <a
              className="shrink-0 text-xs font-bold text-[#267444] hover:underline"
              href="/agent/requests"
            >
              View all <span aria-hidden="true">→</span>
            </a>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead className="bg-[#f8faf8] text-[10px] font-semibold uppercase tracking-wide text-[#849087]">
                <tr>
                  <th className="px-5 py-3">Farmer</th>
                  <th className="px-5 py-3">Crop</th>
                  <th className="px-5 py-3">Requirements</th>
                  <th className="px-5 py-3">Location</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right"> </th>
                </tr>
              </thead>
              <tbody>
                {requests.slice(0, 5).map((request) => (
                  <tr
                    className="border-t border-[#f0f2f0] text-xs"
                    key={request.id}
                  >
                    <td className="px-5 py-3">
                      <p className="font-semibold text-[#27382d]">
                        {request.farmer || request.farmerName || 'Farmer'}
                      </p>
                      <p className="mt-1 text-[10px] text-[#9aa59c]">
                        {request.id}
                      </p>
                    </td>
                    <td className="px-5 py-3 text-[#526057]">
                      {request.crop}
                    </td>
                    <td className="px-5 py-3 text-[#526057]">
                      {(request.requirements || []).join(', ') || '—'}
                    </td>
                    <td className="px-5 py-3 text-[#526057]">
                      <span aria-hidden="true">⌖ </span>
                      {request.location}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-1 text-[10px] font-bold ${statusStyles[request.status] || 'bg-slate-50 text-slate-700'}`}
                      >
                        {request.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <a
                        className="font-semibold text-[#267444] hover:underline"
                        href={`/agent/requests?requestId=${encodeURIComponent(request.id)}`}
                        aria-label={`View request ${request.id}`}
                      >
                        View
                      </a>
                    </td>
                  </tr>
                ))}
                {requests.length === 0 && (
                  <tr>
                    <td className="px-5 py-8 text-center text-xs text-[#718074]" colSpan={6}>
                      {loading ? 'Loading farmer requests from database...' : 'No farmer requests submitted yet.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        </div>
      </main>
    </>
  )
}
