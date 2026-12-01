import { useState } from 'react'
import { ChevronDown, Search } from 'lucide-react'
import { farmingTypeHierarchy, telanganaMandals } from '../farmer/farmingTypes.js'

function FarmingSearchBox({ initialValues = {}, className = '', showMarketingOption = true }) {
  const [searchMode, setSearchMode] = useState(
    initialValues.mode === 'marketing' && showMarketingOption ? 'marketing' : 'farming',
  )
  const [selectedFarmingType, setSelectedFarmingType] = useState(() =>
    initialValues.farmingType || '',
  )
  const selectedCategory = farmingTypeHierarchy.find(
    ({ name }) => name === selectedFarmingType,
  )
  const [selectedSubType, setSelectedSubType] = useState(() =>
    selectedCategory?.subTypes.some(({ name }) => name === initialValues.subType)
      ? initialValues.subType
      : '',
  )
  const selectedSubTypeGroup = selectedCategory?.subTypes.find(
    ({ name }) => name === selectedSubType,
  )
  const [selectedSpecificType, setSelectedSpecificType] = useState(() =>
    selectedSubTypeGroup?.specificTypes.includes(initialValues.specificType)
      ? initialValues.specificType
      : '',
  )
  const [selectedMandal, setSelectedMandal] = useState(() =>
    telanganaMandals.includes(initialValues.mandal) ? initialValues.mandal : '',
  )
  const searchFields = [
    {
      label: 'Type of Farming',
      name: 'farmingType',
      value: selectedFarmingType,
      placeholder: 'All Farming Types',
      options: farmingTypeHierarchy
        .filter(({ name }) => name !== 'Natural & Organic Farming')
        .map(({ name }) => name),
      onChange: (value) => {
        setSelectedFarmingType(value)
        setSelectedSubType('')
        setSelectedSpecificType('')
      },
    },
    {
      label: 'Sub Type (Level 2)',
      name: 'subType',
      value: selectedSubType,
      placeholder: 'Select Sub Type',
      options: selectedCategory?.subTypes.map(({ name }) => name) ?? [],
      disabled: !selectedFarmingType,
      onChange: (value) => {
        setSelectedSubType(value)
        setSelectedSpecificType('')
      },
    },
    {
      label: 'Specific Types (Level 3)',
      name: 'specificType',
      value: selectedSpecificType,
      placeholder: 'Select Specific Type',
      options: selectedSubTypeGroup?.specificTypes ?? [],
      disabled: !selectedSubType,
      onChange: setSelectedSpecificType,
    },
    {
      label: 'Mandal Name',
      name: 'mandal',
      value: selectedMandal,
      placeholder: 'Select Mandal',
      options: telanganaMandals,
      onChange: setSelectedMandal,
    },
  ]

  return (
    <div className={`rounded-2xl bg-white/95 p-4 shadow-[0_12px_28px_rgba(27,52,35,0.2)] backdrop-blur-sm sm:p-5 ${className}`}>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-[#e7ece9] pb-3">
        <span className="text-sm font-bold text-[#16894f]">Search by:</span>
        {[
          { value: 'farming', label: 'Farming Information' },
          ...(showMarketingOption ? [{ value: 'marketing', label: 'Marketing' }] : []),
        ].map(({ value, label }) => (
          <button
            aria-pressed={searchMode === value}
            className={`rounded-full px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16894f] ${
              searchMode === value
                ? 'bg-[#eaf5ec] text-[#16894f]'
                : 'border border-[#16894f] text-[#16894f] hover:bg-[#16894f] hover:text-white'
            }`}
            key={value}
            onClick={() => setSearchMode(value)}
            type="button"
          >
            {label}
          </button>
        ))}
      </div>
      <form
        action="/results"
        method="get"
        className="grid gap-3 pt-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_160px] lg:items-end"
      >
        {searchMode === 'marketing' && <input type="hidden" name="mode" value="marketing" />}
        {initialValues.source && <input type="hidden" name="source" value={initialValues.source} />}
        {searchFields.map(({ label, name, value, placeholder, options, disabled, onChange }) => (
          <label className="block min-w-0" key={name}>
            <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.08em] text-[#687b91]">
              {label}
            </span>
            <span className="relative flex h-10 items-center rounded-xl border border-[#ccd7e2] bg-white">
              <select
                aria-label={label}
                name={name}
                value={value}
                disabled={disabled}
                onChange={(event) => onChange(event.target.value)}
                className="h-full w-full appearance-none rounded-xl bg-transparent px-3 pr-9 text-sm font-medium text-[#142b42] outline-none focus:ring-2 focus:ring-[#16894f]/30 disabled:cursor-not-allowed disabled:bg-[#f5f7f6] disabled:text-[#94a3b8]"
              >
                {placeholder && <option value="">{placeholder}</option>}
                {options.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-[#71839a]" />
            </span>
          </label>
        ))}
        <button
          type="submit"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#16894f] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#117541] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16894f]"
        >
          <Search className="h-4 w-4" />
          Search
        </button>
      </form>
    </div>
  )
}

export default FarmingSearchBox
