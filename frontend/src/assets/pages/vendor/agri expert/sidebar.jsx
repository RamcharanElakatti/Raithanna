import { Activity, FileText, House, Stethoscope } from 'lucide-react'

const navigationItems = [
  { id: 'overview', label: 'Home', icon: House },
  { id: 'requests', label: 'Disease Cases', icon: Stethoscope, countKey: 'cases' },
  { id: 'reports', label: 'Sent Reports', icon: FileText, countKey: 'reports' },
]

export default function AgriculturalExpertSidebar({
  activeTab,
  onSelect,
  counts,
}) {
  return (
    <aside className="px-4 py-3 sm:px-7 lg:sticky lg:top-[76px] lg:z-40 lg:h-[calc(100vh-76px)] lg:w-[224px] lg:shrink-0 lg:self-start lg:overflow-y-auto lg:border-r lg:border-gray-200 lg:bg-white lg:px-4 lg:py-6">
      <div className="mb-6 hidden border-b border-gray-100 pb-5 lg:block">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
            <Activity aria-hidden="true" className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">
              Workspace
            </p>
            <h2 className="mt-0.5 text-sm font-bold text-gray-900">Agri Expert</h2>
          </div>
        </div>
        <p className="mt-3 text-xs leading-5 text-gray-500">
          Review crop cases and share expert guidance.
        </p>
      </div>
      <nav
        aria-label="Agricultural expert workspace"
        className="flex gap-2 overflow-x-auto rounded-2xl border border-gray-200 bg-white p-2 shadow-sm lg:flex-col lg:space-y-1 lg:overflow-visible lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none"
      >
        {navigationItems.map(({ id, label, icon: Icon, countKey }) => {
          const isActive = activeTab === id
          return (
            <button
              aria-pressed={isActive}
              className={`flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 lg:w-full ${
                isActive
                  ? 'bg-emerald-800 text-white shadow-sm'
                  : 'text-gray-700 hover:bg-emerald-50 hover:text-emerald-900'
              }`}
              key={id}
              onClick={() => onSelect(id)}
              type="button"
            >
              <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span className="flex-1 whitespace-nowrap">{label}</span>
              {countKey && (
                <span
                  className={`min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs ${
                    isActive ? 'bg-white/15 text-white' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {counts[countKey]}
                </span>
              )}
            </button>
          )
        })}
      </nav>
    </aside>
  )
}
