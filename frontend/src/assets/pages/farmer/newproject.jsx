/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState } from 'react'
import { plantCropSubcategories } from './farmingTypes.js'
import { businessListingApi } from '../../../services/api.js'
import { AUTH_CHANGE_EVENT, getCurrentUser, initAuthSession } from '../../../services/authSession.js'

export const cropProjectOptions = [
  ...new Set(plantCropSubcategories.flatMap((category) => category.crops)),
]

export function formatFarmNeedAsRequest(need) {
  const request = need
    .replace(/^Do you need\s+/i, '')
    .replace(/\?$/, '')
  return `${request.charAt(0).toUpperCase()}${request.slice(1)} requested`
}

export const farmProjectTypes = [
  {
    id: 'crop',
    name: 'Crop Farming',
    projectTitle: 'Create Crop Project',
    projectType: 'Crop Project',
    icon: '🌱',
    fields: [
      { id: 'cropName', label: 'Crop name', options: cropProjectOptions },
      {
        id: 'landSize',
        label: 'Land size',
        options: [
          'Below 1 acre', '1 acre', '2 acres', '3 acres', '4 acres', '5 acres',
          '3–5 acres', '5–10 acres', 'Above 10 acres', 'Not sure',
        ],
      },
      {
        id: 'soil',
        label: 'Soil type',
        options: [
          'Alluvial soil', 'Black soil', 'Clay soil', 'Desert soil', 'Laterite soil',
          'Loamy soil', 'Mountain / forest soil', 'Peaty / marshy soil', 'Red soil',
          'Saline / alkaline soil', 'Sandy soil', 'Silty soil', 'Mixed soil', 'Not sure',
        ],
      },
    ],
    stages: [
      {
        name: 'Starting stage',
        needs: [
          'Do you need a soil test?',
          'Do you need water testing?',
          'Do you need funding?',
          'Do you need fencing?',
          'Do you need farm machines?',
          'Do you need seeds?',
        ],
      },
      {
        name: 'Middle stage',
        needs: [
          'Do you need farming training?',
          'Do you need manpower?',
          'Do you need pesticides?',
          'Do you need feeding / fertilizer support?',
          'Do you need insurance?',
        ],
      },
      {
        name: 'Ending stage',
        needs: [
          'Do you need harvesting / production support?',
          'Do you need marketing support?',
          'Do you need exporting support?',
          'Do you need storage?',
        ],
      },
    ],
  },
  {
    id: 'dairy',
    name: 'Dairy Farming',
    projectTitle: 'Create Dairy Project',
    projectType: 'Dairy Project',
    icon: '🐄',
    fields: [
      { id: 'animalType', label: 'Animal type', options: ['Cow', 'Buffalo', 'Goat', 'Donkey'] },
      { id: 'herdSize', label: 'Herd size', placeholder: 'Enter herd size' },
      { id: 'fodderType', label: 'Fodder type', options: ['Green Fodder', 'Dry Fodder', 'Silage', 'Concentrates'] },
    ],
    stages: [
      {
        name: 'Calf / Setup stage',
        needs: [
          'Do you need breed stock / milch animals?',
          'Do you need funding?',
          'Do you need shed setup / pasture fencing?',
          'Do you need water testing?',
          'Do you need milking machines?',
          'Do you need initial fodder supply?',
        ],
      },
      {
        name: 'Milking stage',
        needs: [
          'Do you need regular fodder & mineral supply?',
          'Do you need veterinary consultation?',
          'Do you need dairy management training?',
          'Do you need manpower?',
          'Do you need livestock insurance?',
        ],
      },
      {
        name: 'Dry / Collection stage',
        needs: [
          'Do you need bulk milk chilling / production support?',
          'Do you need marketing / buyer tie-up?',
          'Do you need cold storage?',
          'Do you need exporting / processing support?',
        ],
      },
    ],
  },
  {
    id: 'livestock',
    name: 'Livestock Farming',
    projectTitle: 'Create Livestock Project',
    projectType: 'Livestock Project',
    icon: '🐐',
    fields: [
      { id: 'animalType', label: 'Animal type', options: ['Sheep', 'Goat (Meat)', 'Pig', 'Rabbit'] },
      { id: 'herdSize', label: 'Flock / Herd size', placeholder: 'Enter flock or herd size' },
      { id: 'rearingSystem', label: 'Rearing system', options: ['Stall-fed', 'Semi-intensive', 'Free-range'] },
    ],
    stages: [
      {
        name: 'Starting stage',
        needs: [
          'Do you need quality breeder / young stock?',
          'Do you need funding?',
          'Do you need shed construction / fencing?',
          'Do you need water testing?',
          'Do you need farm & feeding equipment?',
        ],
      },
      {
        name: 'Grower stage',
        needs: [
          'Do you need balanced feed supply?',
          'Do you need veterinary & vaccination support?',
          'Do you need livestock rearing training?',
          'Do you need manpower?',
          'Do you need livestock insurance?',
        ],
      },
      {
        name: 'Finishing stage',
        needs: [
          'Do you need hygienic processing support?',
          'Do you need marketing / buy-back support?',
          'Do you need cold storage?',
          'Do you need exporting support?',
        ],
      },
    ],
  },
  {
    id: 'poultry',
    name: 'Poultry Farming',
    projectTitle: 'Create Poultry Project',
    projectType: 'Poultry Project',
    icon: '🐓',
    fields: [
      { id: 'flockType', label: 'Flock type', options: ['Broiler', 'Layer', 'Country Chicken (Natu Kodi)', 'Duck'] },
      { id: 'shedCapacity', label: 'Shed capacity', placeholder: 'Enter shed capacity' },
      { id: 'feedType', label: 'Feed type', options: ['Starter', 'Grower', 'Finisher', 'Layer Mash'] },
    ],
    stages: [
      {
        name: 'Brooding stage',
        needs: [
          'Do you need day-old chicks?',
          'Do you need funding?',
          'Do you need shed fencing & biosecurity setup?',
          'Do you need feeders, drinkers & climate machines?',
          'Do you need water testing?',
        ],
      },
      {
        name: 'Grower stage',
        needs: [
          'Do you need feed supply?',
          'Do you need veterinary & vaccination support?',
          'Do you need poultry management training?',
          'Do you need manpower?',
          'Do you need flock insurance?',
        ],
      },
      {
        name: 'Layer / Harvest stage',
        needs: [
          'Do you need egg / bird collection support?',
          'Do you need marketing / buy-back support?',
          'Do you need cold storage?',
          'Do you need exporting support?',
        ],
      },
    ],
  },
  {
    id: 'aquaculture',
    name: 'Aquaculture',
    projectTitle: 'Create Aqua Project',
    projectType: 'Aqua Project',
    icon: '🐟',
    fields: [
      { id: 'speciesType', label: 'Species type', options: ['Prawn (Vannamei)', 'Fish (Rohu/Catla)', 'Murrel', 'Crab'] },
      { id: 'pondSize', label: 'Pond size', placeholder: 'Enter pond size' },
      { id: 'waterType', label: 'Water type', options: ['Freshwater', 'Brackish / Saltwater', 'Biofloc Tank'] },
    ],
    stages: [
      {
        name: 'Hatchery / Stocking stage',
        needs: [
          'Do you need soil & water testing?',
          'Do you need seed (fry / PL) supply?',
          'Do you need funding?',
          'Do you need pond fencing & bunding?',
          'Do you need aeration & pump equipment?',
        ],
      },
      {
        name: 'Grow-out stage',
        needs: [
          'Do you need feed supply?',
          'Do you need water treatment & probiotics?',
          'Do you need disease testing & lab support?',
          'Do you need aquaculture training?',
          'Do you need manpower?',
          'Do you need stock insurance?',
        ],
      },
      {
        name: 'Harvest stage',
        needs: [
          'Do you need harvesting equipment & labour?',
          'Do you need ice / cold storage?',
          'Do you need marketing / buyer support?',
          'Do you need exporting support?',
        ],
      },
    ],
  },
  {
    id: 'apiculture',
    name: 'Apiculture (Beekeeping)',
    projectTitle: 'Create Apiculture Project',
    projectType: 'Apiculture Project',
    icon: '🐝',
    fields: [
      { id: 'beeSpecies', label: 'Bee species', options: ['Apis mellifera (Italian)', 'Apis cerana indica (Indian)', 'Stingless Bee'] },
      { id: 'beeBoxes', label: 'Number of bee boxes', placeholder: 'Enter number of bee boxes' },
      { id: 'forageType', label: 'Forage / Crop type', options: ['Multiflora / Forest', 'Sunflower / Mustard', 'Eucalyptus', 'Orchard Pollination'] },
    ],
    stages: [
      {
        name: 'Colony Setup stage',
        needs: [
          'Do you need bee boxes & live colonies?',
          'Do you need funding?',
          'Do you need site fencing / stand setup?',
          'Do you need protective gear & smoker tools?',
          'Do you need beekeeping training?',
        ],
      },
      {
        name: 'Honey Flow stage',
        needs: [
          'Do you need sugar syrup / pollen supplement feed?',
          'Do you need pest & mite control support?',
          'Do you need colony migration / transport support?',
          'Do you need manpower?',
          'Do you need apiary insurance?',
        ],
      },
      {
        name: 'Extraction & Sale stage',
        needs: [
          'Do you need honey extractor & filtration machines?',
          'Do you need lab purity testing & bottling?',
          'Do you need marketing / buy-back support?',
          'Do you need storage & exporting support?',
        ],
      },
    ],
  },
  {
    id: 'algae',
    name: 'Algae / Spirulina',
    projectTitle: 'Create Algae / Spirulina Project',
    projectType: 'Algae / Spirulina Project',
    icon: '🧫',
    fields: [
      { id: 'strainType', label: 'Algae / Strain type', options: ['Spirulina', 'Azolla', 'Chlorella', 'Seaweed'] },
      { id: 'pondArea', label: 'Pond / Raceway area', placeholder: 'Enter pond or raceway area' },
      { id: 'waterSource', label: 'Water source', options: ['Borewell / Freshwater', 'RO / Treated Water', 'Coastal / Marine'] },
    ],
    stages: [
      {
        name: 'Inoculation / Setup stage',
        needs: [
          'Do you need water quality & mineral testing?',
          'Do you need pure mother culture / seed?',
          'Do you need funding?',
          'Do you need raceway tank & shade-net setup?',
          'Do you need paddle-wheel agitators & pumps?',
        ],
      },
      {
        name: 'Culture / Growth stage',
        needs: [
          'Do you need nutrient media & bicarbonate supply?',
          'Do you need pH & contamination lab testing?',
          'Do you need Spirulina cultivation training?',
          'Do you need manpower?',
          'Do you need facility insurance?',
        ],
      },
      {
        name: 'Harvest & Drying stage',
        needs: [
          'Do you need harvesting filters & solar dryers?',
          'Do you need powdering, capsule & packaging support?',
          'Do you need marketing / nutraceutical buyer tie-up?',
          'Do you need dry storage & exporting support?',
        ],
      },
    ],
  },
]

function createEmptyNeeds(projectType) {
  return Object.fromEntries(
    projectType.stages.flatMap(({ needs }) => needs.map((need) => [need, false])),
  )
}

function ProjectFieldSuggestions({ field, value, onChange }) {
  const [isOpen, setIsOpen] = useState(false)
  const matchingOptions = field.options.filter((option) =>
    option.toLowerCase().includes(value.trim().toLowerCase()),
  )

  return (
    <div className="relative mt-1.5">
      <input
        aria-autocomplete="list"
        aria-controls={`project-options-${field.id}`}
        aria-expanded={isOpen}
        autoComplete="off"
        className="min-h-11 w-full rounded-lg border border-[#d5dfd7] px-3 pr-10 font-normal outline-none focus:border-[#258047] focus:ring-2 focus:ring-[#258047]/20"
        name={field.id}
        placeholder={`Choose or enter ${field.label.toLowerCase()}`}
        required
        role="combobox"
        value={value}
        onChange={(event) => {
          onChange(event.target.value)
          setIsOpen(true)
        }}
        onClick={() => setIsOpen(true)}
        onFocus={() => setIsOpen(true)}
        onBlur={() => setIsOpen(false)}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#526057]"
      >
        ▾
      </span>
      {isOpen && (
        <div
          className="absolute left-0 right-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-lg border border-[#cbd8ce] bg-white p-1.5 shadow-xl"
          id={`project-options-${field.id}`}
          role="listbox"
        >
          {matchingOptions.length > 0 ? (
            matchingOptions.map((option) => (
              <button
                aria-selected={value === option}
                className="block min-h-11 w-full rounded-md px-4 py-2.5 text-left text-base font-medium text-[#29382e] hover:bg-[#eff8ef] focus-visible:bg-[#eff8ef] focus-visible:outline-none"
                key={option}
                role="option"
                type="button"
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange(option)
                  setIsOpen(false)
                }}
              >
                {option}
              </button>
            ))
          ) : (
            <p className="px-4 py-3 text-sm text-[#68766c]">
              No matching suggestions. Your typed value will be used.
            </p>
          )}
        </div>
      )}
    </div>
  )
}

export default function CreateFarmProjectModal({
  onClose,
  onSave,
  initialProject = null,
}) {
  const [step, setStep] = useState(initialProject ? 2 : 1)
  const [selectedTypeId, setSelectedTypeId] = useState(initialProject?.typeId ?? '')
  const [details, setDetails] = useState(initialProject?.details ?? {})
  const [needs, setNeeds] = useState(() => {
    const projectType = farmProjectTypes.find(({ id }) => id === initialProject?.typeId)
    return projectType
      ? { ...createEmptyNeeds(projectType), ...initialProject?.needs }
      : {}
  })
  const [error, setError] = useState('')
  const selectedType = farmProjectTypes.find(({ id }) => id === selectedTypeId)

  function chooseType(typeId) {
    const projectType = farmProjectTypes.find(({ id }) => id === typeId)
    setSelectedTypeId(typeId)
    setDetails({})
    setNeeds(createEmptyNeeds(projectType))
    setError('')
    setStep(2)
  }

  function continueToReview(event) {
    event.preventDefault()
    if (!selectedType) return

    const missingField = selectedType.fields.find(
      ({ label }) => !details[label]?.trim(),
    )
    if (missingField) {
      setError(`Please enter ${missingField.label.toLowerCase()}.`)
      return
    }

    setError('')
    setStep(3)
  }

  function submitProject() {
    if (!selectedType) return

    const saved = onSave({
      id: initialProject?.id,
      typeId: selectedType.id,
      type: selectedType.projectType,
      name: selectedType.projectTitle.replace(/^Create /, ''),
      details,
      needs,
      createdAt: initialProject?.createdAt ?? new Date().toISOString(),
      submitted: true,
      submittedAt: new Date().toISOString(),
    })
    if (saved === false) {
      setError('Unable to submit your project. Please try again.')
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#102016]/60 p-3 sm:p-6">
      {step === 1 ? (
        <section
          aria-labelledby="create-farm-project-title"
          aria-modal="true"
          className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
          role="dialog"
        >
          <div className="flex items-start justify-between gap-4 border-b border-[#e5ece6] px-5 py-4 sm:px-7">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#167333]">
                Raithanna Life Cycle Management
              </p>
              <h2 className="mt-1 text-xl font-extrabold text-[#18271e] sm:text-2xl" id="create-farm-project-title">
                Choose Farming Type
              </h2>
              <p className="mt-1 text-sm text-[#58665c]">Choose a project to open its lifecycle and support options.</p>
            </div>
            <button
              aria-label="Close project creation"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-2xl text-[#647268] hover:bg-[#f1f5f1]"
              type="button"
              onClick={onClose}
            >
              ×
            </button>
          </div>
          <div className="grid gap-3 p-5 sm:grid-cols-2 sm:p-7">
            {farmProjectTypes.map((projectType) => (
              <button
                aria-pressed={selectedTypeId === projectType.id}
                className={`flex min-h-20 items-center gap-4 rounded-xl border p-4 text-left transition ${
                  selectedTypeId === projectType.id
                    ? 'border-[#258047] bg-[#eff8ef] ring-2 ring-[#258047]/20'
                    : 'border-[#dfe8e0] hover:border-[#8db99a] hover:bg-[#fbfdfb]'
                }`}
                key={projectType.id}
                type="button"
                onClick={() => chooseType(projectType.id)}
              >
                <span aria-hidden="true" className="text-3xl">{projectType.icon}</span>
                <span className="font-bold text-[#29382e]">{projectType.name}</span>
              </button>
            ))}
          </div>
        </section>
      ) : step === 2 && selectedType ? (
        <form
          aria-labelledby="create-farm-project-title"
          aria-modal="true"
          className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
          onSubmit={continueToReview}
          role="dialog"
        >
          <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#e5ece6] bg-white px-5 py-4 sm:px-7">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#167333]">
                Step 2 · Life Cycle Management
              </p>
              <h2 className="mt-1 text-xl font-extrabold text-[#18271e] sm:text-2xl" id="create-farm-project-title">
                {selectedType.projectTitle}
              </h2>
              <p className="mt-1 text-sm text-[#58665c]">
                Add the project details and choose any support you need at each stage.
              </p>
            </div>
            <button
              aria-label="Close project creation"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-2xl text-[#647268] hover:bg-[#f1f5f1]"
              type="button"
              onClick={onClose}
            >
              ×
            </button>
          </div>

          <div className="space-y-6 px-5 py-5 sm:px-7">
            {error && <p className="rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
            <div className="grid gap-4 sm:grid-cols-2">
              {selectedType.fields.map((field) => (
                <label className="block text-sm font-bold text-[#29382e]" key={field.id}>
                  {field.label}
                  {field.options ? (
                    <ProjectFieldSuggestions
                      field={field}
                      value={details[field.label] ?? ''}
                      onChange={(value) => {
                        setDetails((current) => ({ ...current, [field.label]: value }))
                        setError('')
                      }}
                    />
                  ) : (
                    <input
                      className="mt-1.5 min-h-11 w-full rounded-lg border border-[#d5dfd7] px-3 font-normal outline-none focus:border-[#258047] focus:ring-2 focus:ring-[#258047]/20"
                      name={field.id}
                      placeholder={field.placeholder}
                      required
                      value={details[field.label] ?? ''}
                      onChange={(event) => {
                        setDetails((current) => ({ ...current, [field.label]: event.target.value }))
                        setError('')
                      }}
                    />
                  )}
                </label>
              ))}
            </div>

            <p className="text-xs text-[#68766c]">
              Select the support you need. Leave options unchecked if you do not need them.
            </p>
            {selectedType.stages.map((stage) => (
              <fieldset className="rounded-xl border border-[#e1e9e2] p-4 sm:p-5" key={stage.name}>
                <legend className="px-1 text-base font-extrabold text-[#1d3024]">{stage.name}</legend>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {stage.needs.map((need) => (
                    <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg bg-[#fbfdfb] p-3 text-sm font-medium text-[#29382e] hover:bg-[#eff8ef]" key={need}>
                      <input
                        checked={Boolean(needs[need])}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#087a31]"
                        type="checkbox"
                        onChange={(event) => setNeeds((current) => ({ ...current, [need]: event.target.checked }))}
                      />
                      {need}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>

          <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-[#e5ece6] bg-white px-5 py-4 sm:px-7">
            <button
              className="min-h-10 rounded-lg border border-[#d5dfd7] px-4 text-sm font-semibold text-[#415047] hover:bg-[#f5f8f5]"
              type="button"
              onClick={() => {
                setError('')
                setStep(1)
              }}
            >
              Back / Change Type
            </button>
            <button className="min-h-10 rounded-lg bg-[#087a31] px-5 text-sm font-bold text-white transition hover:bg-[#066326]" type="submit">
              Continue
            </button>
          </div>
        </form>
      ) : step === 3 && selectedType ? (
        <section
          aria-labelledby="review-farm-project-title"
          aria-modal="true"
          className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
          role="dialog"
        >
          <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#e5ece6] bg-white px-5 py-4 sm:px-7">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#167333]">
                Step 3 · Review &amp; Submit
              </p>
              <h2
                className="mt-1 text-xl font-extrabold text-[#18271e] sm:text-2xl"
                id="review-farm-project-title"
              >
                Review {selectedType.projectTitle.replace(/^Create /, '')}
              </h2>
              <p className="mt-1 text-sm text-[#58665c]">
                Check your project details and support requirements before submitting.
              </p>
            </div>
            <button
              aria-label="Close project review"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-2xl text-[#647268] hover:bg-[#f1f5f1]"
              type="button"
              onClick={onClose}
            >
              ×
            </button>
          </div>

          <div className="space-y-6 px-5 py-5 sm:px-7">
            {error && (
              <p className="rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-800" role="alert">
                {error}
              </p>
            )}
            <section aria-labelledby="review-project-details" className="rounded-xl border border-[#e1e9e2] p-4 sm:p-5">
              <h3 className="text-sm font-bold uppercase tracking-wide text-[#526057]" id="review-project-details">
                Project details
              </h3>
              <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                {selectedType.fields.map((field) => (
                  <div className="rounded-lg bg-[#f7faf7] px-3 py-2.5" key={field.id}>
                    <dt className="text-xs font-medium text-[#68766c]">{field.label}</dt>
                    <dd className="mt-1 text-sm font-semibold text-[#26352a]">{details[field.label]}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section aria-labelledby="review-project-needs">
              <h3 className="text-sm font-bold uppercase tracking-wide text-[#526057]" id="review-project-needs">
                Farmer requests
              </h3>
              <div className="mt-3 space-y-4">
                {selectedType.stages.map((stage) => {
                  const selectedNeeds = stage.needs.filter((need) => needs[need])
                  return selectedNeeds.length > 0 ? (
                    <div className="rounded-xl border border-[#e1e9e2] p-4" key={stage.name}>
                      <h4 className="text-sm font-bold text-[#29382e]">{stage.name}</h4>
                      <ul className="mt-2 space-y-2">
                        {selectedNeeds.map((need) => (
                          <li className="flex items-start gap-2 text-sm text-[#526057]" key={need}>
                            <span aria-hidden="true" className="mt-0.5 font-bold text-[#16813b]">✓</span>
                            <span>{formatFarmNeedAsRequest(need)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null
                })}
                {!Object.values(needs).some(Boolean) && (
                  <p className="rounded-xl border border-dashed border-[#d5dfd7] p-4 text-sm text-[#68766c]">
                    No support requirements selected.
                  </p>
                )}
              </div>
            </section>
          </div>

          <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-[#e5ece6] bg-white px-5 py-4 sm:px-7">
            <button
              className="min-h-10 rounded-lg border border-[#d5dfd7] px-4 text-sm font-semibold text-[#415047] hover:bg-[#f5f8f5]"
              type="button"
              onClick={() => setStep(2)}
            >
              Edit
            </button>
            <button
              className="min-h-10 rounded-lg bg-[#087a31] px-5 text-sm font-bold text-white transition hover:bg-[#066326]"
              type="button"
              onClick={submitProject}
            >
              Submit Project
            </button>
          </div>
        </section>
      ) : null}
    </div>
  )
}

export function FarmProjectManager({ onOpenProgress, onProjectsChange }) {
  const [farmProjects, setFarmProjects] = useState([])
  const [loadingProjects, setLoadingProjects] = useState(true)
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false)
  const [editingFarmProject, setEditingFarmProject] = useState(null)
  const [projectError, setProjectError] = useState('')

  useEffect(() => {
    let active = true
    async function loadProjects(userOverride = undefined) {
      const user = userOverride !== undefined ? userOverride : getCurrentUser()
      const farmerId = user?.id ? String(user.id) : ''
      const phone = user?.mobile || user?.phone || ''
      if (!farmerId && !phone) {
        if (active) {
          setFarmProjects([])
          setLoadingProjects(false)
        }
        return
      }
      try {
        setLoadingProjects(true)
        const res = await businessListingApi.getMyListings('projects', farmerId, phone)
        const items = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : [])
        const mapped = items.map((item) => {
          let extra = {}
          try {
            const rawExtra = item.extraDataJson || item.additionalDetailsJson
            if (rawExtra) extra = JSON.parse(rawExtra)
          } catch {
            extra = {}
          }
          return { ...extra, ...item }
        })
        if (active) {
          setFarmProjects(mapped)
          setProjectError('')
        }
      } catch (error) {
        console.error('Unable to load farm projects.', error)
        if (active) {
          setProjectError(error?.message || 'Unable to load your farm projects.')
        }
      } finally {
        if (active) setLoadingProjects(false)
      }
    }

    loadProjects(getCurrentUser())
    initAuthSession().then((hydratedUser) => {
      if (active) loadProjects(hydratedUser || getCurrentUser())
    })
    const handleAuthChange = (event) => {
      if (active) loadProjects(event?.detail ?? getCurrentUser())
    }
    window.addEventListener(AUTH_CHANGE_EVENT, handleAuthChange)
    return () => {
      active = false
      window.removeEventListener(AUTH_CHANGE_EVENT, handleAuthChange)
    }
  }, [])

  useEffect(() => {
    onProjectsChange(farmProjects)
  }, [farmProjects, onProjectsChange])

  async function saveFarmProject(project) {
    const user = getCurrentUser()
    const farmerId = user?.id ? String(user.id) : ''
    const farmerPhone = user?.mobile || user?.phone || ''
    const farmerName = user?.fullName || user?.name || ''
    const savedProject = {
      ...project,
      id: project.id ?? `project-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: project.type || 'projects',
      title: project.title || project.name || project.crop || 'Farm Project',
      farmerId,
      farmerPhone,
      farmerName,
    }
    const payload = {
      ...savedProject,
      extraDataJson: JSON.stringify(savedProject),
    }

    try {
      const res = project.id
        ? await businessListingApi.updateListing('projects', project.id, payload)
        : await businessListingApi.createListing('projects', payload)
      const created = res?.data || savedProject
      let extra = {}
      try {
        if (created.extraDataJson) extra = JSON.parse(created.extraDataJson)
      } catch {
        extra = {}
      }
      const normalized = { ...extra, ...created }

      const updatedProjects = project.id
        ? farmProjects.map((existingProject) =>
            existingProject.id === project.id ? normalized : existingProject,
          )
        : [normalized, ...farmProjects]
      setFarmProjects(updatedProjects)
      setIsProjectModalOpen(false)
      setEditingFarmProject(null)
      setProjectError('')
      return true
    } catch (error) {
      console.error('Unable to save farm projects.', error)
      setProjectError(error?.message || 'Unable to save your project. Please try again.')
      return false
    }
  }

  function openFarmProjectForm(project = null) {
    setEditingFarmProject(project)
    setProjectError('')
    setIsProjectModalOpen(true)
  }

  function closeFarmProjectForm() {
    setIsProjectModalOpen(false)
    setEditingFarmProject(null)
  }

  async function submitFarmProject(projectId) {
    const targetProject = farmProjects.find((p) => p.id === projectId)
    if (!targetProject) return

    const updatedTarget = {
      ...targetProject,
      submitted: true,
      submittedAt: new Date().toISOString(),
      progress: {
        ...targetProject.progress,
        submitted: true,
        agentNotified: targetProject.progress?.agentNotified ?? false,
        needStatuses: targetProject.progress?.needStatuses ?? {},
        completed: targetProject.progress?.completed ?? false,
      },
    }

    try {
      await businessListingApi.updateListing('projects', projectId, {
        ...updatedTarget,
        extraDataJson: JSON.stringify(updatedTarget),
      })
      const updatedProjects = farmProjects.map((project) =>
        project.id === projectId ? updatedTarget : project,
      )
      setFarmProjects(updatedProjects)
      setProjectError('')
    } catch (error) {
      console.error('Unable to submit farm project.', error)
      setProjectError(error?.message || 'Unable to submit your project. Please try again.')
    }
  }

  return (
    <>
      {loadingProjects && (
        <p className="mb-3 text-sm text-[#526057]">Loading projects...</p>
      )}
      {projectError && (
        <p className="mb-4 w-full rounded-lg border border-red-100 bg-red-50 p-3 text-left text-sm text-red-800" role="alert">
          {projectError}
        </p>
      )}
      {farmProjects.length > 0 && (
        <div className="mt-4 grid w-full gap-3 text-left">
          {farmProjects.map((project) => {
            const projectType = project.typeId
              ? farmProjectTypes.find(({ id }) => id === project.typeId)
              : null
            return (
              <article
                className="rounded-xl border border-[#dfe5e1] bg-white p-5 text-left sm:p-6"
                key={project.id}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span aria-hidden="true" className="text-2xl">{projectType?.icon ?? '🌱'}</span>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#167333]">
                        {project.type ?? project.name}
                      </p>
                      <h3 className="mt-1 text-lg font-bold text-[#1d3024]">
                        {projectType?.name ?? project.crop ?? project.name}
                      </h3>
                    </div>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${project.submitted ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>
                    {project.submitted ? 'Submitted' : 'Draft'}
                  </span>
                </div>
                {project.details && (
                  <section aria-label="Project details" className="mt-5">
                    <h4 className="text-sm font-bold uppercase tracking-wide text-[#526057]">
                      Project details
                    </h4>
                    <dl className="mt-2 grid gap-3 sm:grid-cols-2">
                      {Object.entries(project.details).map(([label, value]) => (
                        <div className="rounded-lg bg-[#f7faf7] px-3 py-2.5" key={label}>
                          <dt className="text-xs font-medium text-[#68766c]">{label}</dt>
                          <dd className="mt-1 text-sm font-semibold text-[#26352a]">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                )}
                {projectType && (
                  <section aria-label="Farmer requests" className="mt-5 border-t border-[#edf1ed] pt-4">
                    <h4 className="text-sm font-bold uppercase tracking-wide text-[#526057]">
                      Farmer requests
                    </h4>
                    <div className="mt-3 space-y-3">
                      {projectType.stages.map((stage) => {
                        const selectedNeeds = stage.needs.filter((need) => project.needs?.[need])
                        return selectedNeeds.length > 0 ? (
                          <div key={stage.name}>
                            <h5 className="text-sm font-semibold text-[#29382e]">{stage.name}</h5>
                            <ul className="mt-1 space-y-1">
                              {selectedNeeds.map((need) => (
                                <li className="flex items-start gap-2 text-sm text-[#526057]" key={need}>
                                  <span aria-hidden="true" className="mt-1 text-[#16813b]">✓</span>
                                  <span>{formatFarmNeedAsRequest(need)}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ) : null
                      })}
                      {!Object.values(project.needs ?? {}).some(Boolean) && (
                        <p className="text-sm text-[#68766c]">No support requirements selected.</p>
                      )}
                    </div>
                  </section>
                )}
                <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-[#edf1ed] pt-4">
                  {project.submitted ? (
                    <button
                      className="min-h-10 rounded-lg bg-[#087a31] px-4 text-sm font-semibold text-white transition hover:bg-[#066326] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087a31]"
                      type="button"
                      onClick={() => onOpenProgress(project.id)}
                    >
                      View Progress
                    </button>
                  ) : (
                    <>
                      <button
                        className="min-h-10 rounded-lg border border-[#16813b] px-4 text-sm font-semibold text-[#116b31] transition hover:bg-[#eff8ef] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087a31]"
                        type="button"
                        onClick={() => openFarmProjectForm(project)}
                      >
                        Edit
                      </button>
                      <button
                        className="min-h-10 rounded-lg bg-[#087a31] px-4 text-sm font-semibold text-white transition hover:bg-[#066326] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087a31]"
                        type="button"
                        onClick={() => submitFarmProject(project.id)}
                      >
                        Submit
                      </button>
                    </>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
      <button
        className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#168b43] px-5 text-sm font-bold text-white shadow-[0_4px_12px_rgba(22,115,51,0.2)] transition hover:bg-[#087a31] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087a31]"
        type="button"
        onClick={() => openFarmProjectForm()}
      >
        <span aria-hidden="true">＋</span>
        Create a Project
      </button>
      {isProjectModalOpen && (
        <CreateFarmProjectModal
          initialProject={editingFarmProject}
          onClose={closeFarmProjectForm}
          onSave={saveFarmProject}
        />
      )}
    </>
  )
}
