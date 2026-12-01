import { useEffect, useState } from 'react'
import { memoryStore } from '../../services/dataStore.js'
import {
  FINANCE_SERVICES_STORAGE_KEY,
  FINANCE_SERVICES_UPDATED_EVENT,
  getFinanceServices,
} from '../../services/financeServices.js'

const TRAINING_SERVICES_PREFIX = 'raithanna_training_services_'
const TRAINING_CATEGORY = 'Training & Consultation'
const TRAINING_COURSE_IMAGE_URL = 'https://images.openai.com/static-rsc-4/LS55ii2J-BCS69lXVUR7rnZWqEN2sdA1JabLyJZ2k8zDznvYtNyieP70fyumAfYQlBpTK23azuGwW1duxV3ZdNU41WfmrhQOtUueXh1NfX1mprkL0QTffs82yVNF50C4gmZlmWQMYUZqPRa3XnhZ8tQ4-7SgXFbzSTxsPnt2CQRAWmbA4WX63G_nV9a67oH5?purpose=fullsize'
const TRAINING_COURSE_FALLBACK_IMAGE_URL = 'https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=900&q=80'

function readTrainingCourses() {
  try {
    const trainingKeys = memoryStore.keys().filter((key) =>
      key.startsWith(TRAINING_SERVICES_PREFIX)
    )

    return trainingKeys.flatMap((key) => {
      const savedServices = memoryStore.getItem(key)
      if (!savedServices) return []

      try {
        const services = JSON.parse(savedServices)
        if (!Array.isArray(services)) {
          throw new Error('Saved training courses are not in a valid format.')
        }
        return services
          .filter((service) => service?.serviceCategory === 'TRAINING' && service.serviceName)
          .map((service) => ({ ...service, storageKey: key }))
      } catch (error) {
        console.error(`Unable to load training courses from ${key}.`, error)
        return []
      }
    })
  } catch (error) {
    console.error('Unable to read published training courses.', error)
    return []
  }
}

const SCHEMES_DATA = [
  {
    id: 'pm-kisan',
    title: 'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)',
    shortName: 'PM-KISAN',
    category: 'Income Support',
    authority: 'Ministry of Agriculture & Farmers Welfare, Govt of India',
    amount: '₹6,000 / year',
    highlight: 'Direct Bank Transfer in 3 equal installments of ₹2,000 every 4 months.',
    image: 'https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&w=800&q=80',
    description: 'A 100% centrally funded scheme that supplements the financial needs of landholding farmers in procuring inputs appropriate to crop health and appropriate yields.',
    eligibility: [
      'Small and marginal farmer families with cultivable landholding in revenue records.',
      'Family comprises husband, wife, and minor children owning cultivable land.',
      'Institutional landholders and institutional tax-paying professionals are excluded.',
    ],
    documents: [
      'Aadhaar Card linked with active mobile number',
      'Pattadar Passbook / Land Ownership Records (1-B / ROR)',
      'Bank Account passbook copy with IFSC code',
      'Citizenship and Address proof',
    ],
    officialLink: 'https://pmkisan.gov.in',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  {
    id: 'rythu-bharosa',
    title: 'Rythu Bharosa / Rythu Bandhu Assistance',
    shortName: 'Rythu Bharosa',
    category: 'Income Support',
    authority: 'Department of Agriculture, Government of Telangana',
    amount: '₹10,000 – ₹15,000 / acre / year',
    highlight: 'Financial assistance directly deposited before Kharif (Vanakkalam) and Rabi (Yasangi) seasons.',
    image: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80',
    description: 'Telangana flagship agricultural investment support scheme designed to take farmers out of informal debt traps and provide upfront capital for seeds, fertilizers, and field tilling.',
    eligibility: [
      'All resident farmers owning agricultural patta land in Telangana state.',
      'Registered tenant farmers and small cultivators recognized under state revenue records.',
      'Active bank account seeded with Aadhaar in an approved commercial/grameena bank.',
    ],
    documents: [
      'Telangana Pattadar Dharani Passbook',
      'Aadhaar Card',
      'Aadhaar-seeded Bank Account Passbook',
      'Survey Number verification document',
    ],
    officialLink: 'https://rythubandhu.telangana.gov.in',
    badgeColor: 'bg-green-100 text-green-800 border-green-300',
  },
  {
    id: 'pmfby',
    title: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
    shortName: 'PMFBY Crop Insurance',
    category: 'Crop Insurance',
    authority: 'Ministry of Agriculture & Farmers Welfare, Govt of India',
    amount: 'Comprehensive Crop Risk Cover',
    highlight: 'Lowest premium: Only 2% for Kharif crops, 1.5% for Rabi, and 5% for commercial crops.',
    image: 'https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=800&q=80',
    description: 'Complete risk coverage for food crops, oilseeds, and horticultural crops against non-preventable natural perils including drought, floods, pest attack, unseasonal rain, and post-harvest cyclone loss.',
    eligibility: [
      'All farmers cultivating notified crops in notified areas.',
      'Both loanee farmers (holding KCC loans) and non-loanee farmers are eligible.',
      'Crop loss must be reported within 72 hours via the Crop Insurance app or local agent.',
    ],
    documents: [
      'Crop Sowing Certificate issued by Village Revenue Officer / Agriculture Officer',
      'Land Possession Document / Pattadar Passbook',
      'Aadhaar Card',
      'Bank Account Details',
    ],
    officialLink: 'https://pmfby.gov.in',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
  },
  {
    id: 'smam-machinery',
    title: 'Sub-Mission on Agricultural Mechanization (SMAM)',
    shortName: 'SMAM Machinery Subsidy',
    category: 'Machinery Subsidy',
    authority: 'Department of Agriculture & Farmers Welfare, Govt of India',
    amount: '40% – 50% Subsidy (Up to 80% for CHCs)',
    highlight: 'Direct subsidy for purchasing Tractors, Power Tillers, Rotavators, and Harvesters.',
    image: 'https://images.unsplash.com/photo-1530267981375-f0de937f5f13?auto=format&fit=crop&w=800&q=80',
    description: 'Promotes modern farm mechanization to tackle agricultural labor shortages, improve field productivity, and establish village-level Custom Hiring Centers (CHCs) for smallholders.',
    eligibility: [
      'Individual small, marginal, SC/ST, and women farmers get priority 50% subsidy.',
      'Farmer Producer Organizations (FPOs) and village youth cooperatives for Custom Hiring Centers (up to 80% project subsidy).',
      'Farmer must not have availed machinery subsidy for the same category in the past 5 years.',
    ],
    documents: [
      'Aadhaar Card',
      'Land Ownership Passbook / Record of Rights',
      'Authorized Machinery Dealer Quotation',
      'Bank Account Passbook and Caste Certificate (if applicable)',
    ],
    officialLink: 'https://agrimachinery.nic.in',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-300',
  },
  {
    id: 'pmksy-irrigation',
    title: 'Pradhan Mantri Krishi Sinchayee Yojana (PMKSY)',
    shortName: 'PMKSY Micro Irrigation',
    category: 'Irrigation & Water',
    authority: 'Ministry of Jal Shakti & Agriculture',
    amount: '70% – 90% Subsidy on Drip & Sprinkler',
    highlight: '"Per Drop More Crop" saves up to 50% water while increasing farm crop yields by 25%.',
    image: 'https://images.unsplash.com/photo-1563514227147-6d2ff665a6a0?auto=format&fit=crop&w=800&q=80',
    description: 'High-subsidy assistance for installing precision micro-irrigation systems, drip lines, filters, and overhead sprinklers to ensure maximum water efficiency and direct nutrient delivery.',
    eligibility: [
      'Farmers having cultivable land with an active borewell, open well, or canal water source.',
      'Farmers cultivating commercial crops, vegetables, fruits, cotton, sugarcane, and chillies.',
      'Electricity connection or solar pump set available for water lifting.',
    ],
    documents: [
      'Water Source Certificate / Agricultural Electricity Connection Bill',
      'Land Passbook / 1-B Record',
      'Aadhaar Card',
      'Soil & Water Testing Analysis Report (obtainable via Raithanna)',
    ],
    officialLink: 'https://pmksy.gov.in',
    badgeColor: 'bg-cyan-100 text-cyan-800 border-cyan-300',
  },
  {
    id: 'shc-soil',
    title: 'National Soil Health Card Scheme (SHC)',
    shortName: 'Soil Health Card',
    category: 'Soil Health & Lab',
    authority: 'Ministry of Agriculture & Farmers Welfare',
    amount: '100% Free Soil Testing & Advisory',
    highlight: 'Comprehensive 12-parameter lab analysis with crop-wise nutrient & fertilizer dosage advice.',
    image: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80',
    description: 'Government scheme providing every farmer a personalized Soil Health Card every 2 years. Tests macro nutrients (N, P, K), secondary nutrients (S), micro nutrients (Zn, Fe, Cu, Mn, Bo), and pH/EC/Organic Carbon.',
    eligibility: [
      'All farmers cultivating any crop across all states and union territories.',
      'Soil samples collected from GPS-marked points across farm plots.',
    ],
    documents: [
      'Farmer Name and Contact Number',
      'Survey Number & Village Location of farm plot',
      'Previous crop history and proposed next crop details',
    ],
    officialLink: 'https://soilhealth.dac.gov.in',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  {
    id: 'kcc-loan',
    title: 'Kisan Credit Card (KCC) & Interest Subvention',
    shortName: 'KCC Low-Interest Loan',
    category: 'Credit & Loans',
    authority: 'Reserve Bank of India & NABARD',
    amount: 'Crop Loans up to ₹3,00,000 at 4%',
    highlight: 'Effective 4% interest rate with 3% prompt repayment incentive. No collateral up to ₹1.6 Lakh.',
    image: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80',
    description: 'Provides timely, flexible institutional credit to farmers for meeting crop cultivation expenses, post-harvest expenditures, farm maintenance, and allied activities like dairy or poultry.',
    eligibility: [
      'Individual farmers, joint cultivators, tenant farmers, oral lessees, and sharecroppers.',
      'Self Help Groups (SHGs) and Joint Liability Groups (JLGs) of farmers.',
    ],
    documents: [
      'Land Records (Pattadar Passbook / ROR / Lease Agreement)',
      'Identity Proof (Aadhaar Card, Voter ID)',
      'Address Proof and 2 Passport Size Photographs',
      'No Dues Certificate from adjacent branch banks',
    ],
    officialLink: 'https://www.myscheme.gov.in',
    badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-300',
  },
  {
    id: 'pkvy-organic',
    title: 'Paramparagat Krishi Vikas Yojana (PKVY)',
    shortName: 'PKVY Organic Cultivation',
    category: 'Income Support',
    authority: 'Ministry of Agriculture & Farmers Welfare',
    amount: '₹50,000 / hectare over 3 years',
    highlight: 'Direct financial assistance for organic inputs, vermicompost, PGS certification, and marketing.',
    image: 'https://images.unsplash.com/photo-1628352081506-83c43123ed6d?auto=format&fit=crop&w=800&q=80',
    description: 'Promotes chemical-free, regenerative agriculture through cluster-based organic farming. Connects farmers with premium organic retail buyers and provides certified branding.',
    eligibility: [
      'Farmers willing to adopt organic farming methods without synthetic chemicals or chemical pesticides.',
      'Clusters of 20 or more farmers having contiguous agricultural land of at least 20 hectares.',
    ],
    documents: [
      'Cluster Membership Form',
      'Land Passbook / Revenue Survey proof',
      'Aadhaar Card and Bank Account copy',
    ],
    officialLink: 'https://pgsindia-ncof.gov.in',
    badgeColor: 'bg-teal-100 text-teal-800 border-teal-300',
  },
]

const SCHEME_CATEGORIES = [
  'All Schemes',
  'Income Support',
  'Crop Insurance',
  'Machinery Subsidy',
  'Irrigation & Water',
  'Soil Health & Lab',
  'Credit & Loans',
  TRAINING_CATEGORY,
]

function getFinanceSchemeCategory(serviceType) {
  if (SCHEME_CATEGORIES.includes(serviceType) && serviceType !== TRAINING_CATEGORY) {
    return serviceType
  }

  const normalizedType = String(serviceType || '').toLowerCase()
  if (
    normalizedType.includes('insurance') ||
    normalizedType.includes('pmfby') ||
    normalizedType.includes('weather')
  ) {
    return 'Crop Insurance'
  }
  if (normalizedType.includes('machinery') || normalizedType.includes('tractor')) {
    return 'Machinery Subsidy'
  }
  return 'Credit & Loans'
}

function splitSchemeDetails(value) {
  return String(value || '')
    .split(/[,;\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function mapFinanceServiceToScheme(service) {
  const category = getFinanceSchemeCategory(service.serviceType)
  const categoryScheme = SCHEMES_DATA.find((scheme) => scheme.category === category)
  const authority =
    service.organisationName ||
    service.businessName ||
    'Agricultural Finance & Insurance Provider'

  return {
    id: service.id,
    title: service.serviceName,
    category,
    authority,
    amount: service.interestOrPremium || service.coverageDetails || 'Contact provider for details',
    highlight:
      service.coverageDetails ||
      service.description ||
      service.interestOrPremium ||
      'Contact the provider for scheme details.',
    image: categoryScheme?.image || SCHEMES_DATA[0].image,
    description:
      service.description ||
      service.coverageDetails ||
      `Published by ${authority}. Contact the provider for application assistance.`,
    eligibility: splitSchemeDetails(service.eligibilityInfo),
    documents: splitSchemeDetails(service.requiredDocuments),
    officialLink: service.officialLink || '',
    badgeColor:
      categoryScheme?.badgeColor || 'bg-emerald-100 text-emerald-800 border-emerald-300',
  }
}

function readPublishedFinanceSchemes() {
  try {
    const schemes = getFinanceServices()
      .filter((service) => service.serviceCategory === 'FINANCE_INSURANCE' && service.serviceName)
      .slice()
      .reverse()
      .map(mapFinanceServiceToScheme)
    return { schemes, error: '' }
  } catch (error) {
    console.error('Unable to load published finance schemes.', error)
    return {
      schemes: [],
      error: 'Published finance schemes could not be loaded. Check browser storage and refresh.',
    }
  }
}

export function SchemesPage() {
  const [selectedCategory, setSelectedCategory] = useState('All Schemes')
  const [searchQuery, setSearchQuery] = useState('')
  const [activeModalScheme, setActiveModalScheme] = useState(null)
  const [trainingCourses] = useState(readTrainingCourses)
  const [publishedFinanceState, setPublishedFinanceState] = useState(readPublishedFinanceSchemes)

  useEffect(() => {
    const refreshPublishedSchemes = (event) => {
      if (
        event.type === 'storage' &&
        event.key !== FINANCE_SERVICES_STORAGE_KEY &&
        event.key !== null
      ) {
        return
      }
      setPublishedFinanceState(readPublishedFinanceSchemes())
    }

    window.addEventListener(FINANCE_SERVICES_UPDATED_EVENT, refreshPublishedSchemes)
    window.addEventListener('storage', refreshPublishedSchemes)
    return () => {
      window.removeEventListener(FINANCE_SERVICES_UPDATED_EVENT, refreshPublishedSchemes)
      window.removeEventListener('storage', refreshPublishedSchemes)
    }
  }, [])

  const allSchemes = [...publishedFinanceState.schemes, ...SCHEMES_DATA]
  const filteredSchemes = allSchemes.filter((scheme) => {
    const matchesCategory =
      selectedCategory === 'All Schemes' ||
      (selectedCategory !== TRAINING_CATEGORY && scheme.category === selectedCategory)
    const query = searchQuery.trim().toLowerCase()
    const matchesQuery =
      !query ||
      scheme.title.toLowerCase().includes(query) ||
      scheme.description.toLowerCase().includes(query) ||
      scheme.highlight.toLowerCase().includes(query) ||
      scheme.authority.toLowerCase().includes(query)

    return matchesCategory && matchesQuery
  })
  const trainingQuery = searchQuery.trim().toLowerCase()
  const filteredTrainingCourses = trainingCourses.filter((course) => {
    if (selectedCategory !== 'All Schemes' && selectedCategory !== TRAINING_CATEGORY) return false
    if (!trainingQuery) return true

    return [
      course.serviceName,
      course.serviceType,
      course.trainerName,
      course.trainingMode,
      course.description,
    ].some((value) => String(value || '').toLowerCase().includes(trainingQuery))
  })

  return (
    <main className="min-h-screen bg-[#f7faf8] pb-20 pt-6">
      {/* Hero Header */}
      <section className="border-b border-[#e1e9e2] bg-gradient-to-b from-[#eaf4ec] to-[#f7faf8] px-6 py-14">
        <div className="mx-auto max-w-[1200px]">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#b9d9c1] bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#1e6a39]">
            <span className="h-2 w-2 rounded-full bg-[#278648]" />
            Government Welfare & Financial Subsidies
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#14341f] sm:text-4xl lg:text-5xl">
            Agricultural Schemes & Subsidies
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#516455] sm:text-lg">
            Empowering Indian and Telangana farmers with direct financial assistance, subsidized machinery rentals, crop loss insurance, free soil testing, and low-interest Kisan Credit loans.
          </p>

          {/* Search & Category Filter Controls */}
          <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full max-w-md">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.35-4.35" />
                </svg>
              </span>
              <input
                className="w-full rounded-xl border border-[#d2ded5] bg-white py-2.5 pl-10 pr-4 text-sm text-[#183b27] outline-none transition focus:border-[#267444] focus:ring-2 focus:ring-[#267444]/20"
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search scheme name, benefit, or keyword..."
                type="search"
                value={searchQuery}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {SCHEME_CATEGORIES.map((category) => (
                <button
                  className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
                    selectedCategory === category
                      ? 'border-[#267444] bg-[#267444] text-white shadow-sm'
                      : 'border-[#d2ded5] bg-white text-[#455849] hover:border-[#96bda2] hover:bg-[#edf5ef]'
                  }`}
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  type="button"
                >
                  {category}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Schemes Grid */}
      <section className="mx-auto max-w-[1200px] px-6 pt-10">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-[#516455]">
            {selectedCategory === TRAINING_CATEGORY ? (
              <>Showing <span className="font-bold text-[#14341f]">{filteredTrainingCourses.length}</span> workshops</>
            ) : (
              <>Showing <span className="font-bold text-[#14341f]">{filteredSchemes.length}</span> schemes</>
            )}
          </p>
          <a
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#267444] hover:underline"
            href="/about"
          >
            Need help applying? Contact your Local Agent →
          </a>
        </div>

        {publishedFinanceState.error && (
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" role="alert">
            {publishedFinanceState.error}
          </p>
        )}

        {selectedCategory !== TRAINING_CATEGORY &&
        filteredSchemes.length === 0 &&
        filteredTrainingCourses.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-[#d2ded5] bg-white p-12 text-center">
            <p className="text-base font-semibold text-[#183b27]">No agricultural schemes match your search.</p>
            <p className="mt-1 text-sm text-[#677a6b]">Try another keyword or select &quot;All Schemes&quot;.</p>
            <button
              className="mt-4 rounded-xl bg-[#267444] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#1e5d36]"
              onClick={() => {
                setSearchQuery('')
                setSelectedCategory('All Schemes')
              }}
              type="button"
            >
              Reset Filters
            </button>
          </div>
        ) : filteredSchemes.length > 0 ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredSchemes.map((scheme) => (
              <article
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#dfe8e1] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                key={scheme.id}
              >
                {/* Scheme Image from Internet */}
                <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                  <img
                    alt={scheme.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src =
                        'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80'
                    }}
                    src={scheme.image}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  <span
                    className={`absolute bottom-3 left-3 rounded-lg border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider backdrop-blur-xs ${scheme.badgeColor}`}
                  >
                    {scheme.category}
                  </span>
                </div>

                {/* Content */}
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-[11px] font-semibold text-[#6e8272]">{scheme.authority}</p>
                  <h2 className="mt-1 text-lg font-bold text-[#14341f] line-clamp-1">{scheme.title}</h2>

                  {/* Financial Benefit Highlight Pill */}
                  <div className="mt-3 rounded-xl border border-[#d6ebd9] bg-[#f0f9f2] p-2.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#267444]">Benefit / Support</p>
                    <p className="mt-0.5 text-base font-extrabold text-[#11572c]">{scheme.amount}</p>
                    <p className="mt-0.5 text-xs text-[#44664c] line-clamp-2">{scheme.highlight}</p>
                  </div>

                  <p className="mt-3 flex-1 text-xs leading-relaxed text-[#516455] line-clamp-3">
                    {scheme.description}
                  </p>

                  <div className="mt-4 border-t border-[#edf2ee] pt-3">
                    <button
                      className="w-full rounded-xl bg-[#267444] py-2.5 text-center text-xs font-bold text-white transition hover:bg-[#1d5c35] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#267444]"
                      onClick={() => setActiveModalScheme(scheme)}
                      type="button"
                    >
                      View Eligibility & Apply
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : null}
      </section>

      {(selectedCategory === 'All Schemes' || selectedCategory === TRAINING_CATEGORY) &&
        (filteredTrainingCourses.length > 0 || selectedCategory === TRAINING_CATEGORY) && (
          <section className="mx-auto max-w-[1200px] px-6 pt-10">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#267444]">Vendor Workshops</p>
                <h2 className="mt-1 text-2xl font-extrabold text-[#14341f]">Training Courses & Workshops</h2>
                <p className="mt-1 text-sm text-[#516455]">
                  Practical sessions published by agricultural training providers.
                </p>
              </div>
              <p className="text-sm font-semibold text-[#516455]">
                {filteredTrainingCourses.length} published {filteredTrainingCourses.length === 1 ? 'workshop' : 'workshops'}
              </p>
            </div>

            {filteredTrainingCourses.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-[#d2ded5] bg-white p-10 text-center">
                <p className="text-base font-semibold text-[#183b27]">No training workshops match your search.</p>
                <p className="mt-1 text-sm text-[#677a6b]">Try another keyword or select &quot;All Schemes&quot;.</p>
              </div>
            ) : (
              <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredTrainingCourses.map((course) => (
                  <article
                    className="group flex flex-col overflow-hidden rounded-2xl border border-[#dfe8e1] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                    key={`${course.storageKey}-${course.id}`}
                  >
                    <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                      <img
                        alt={course.serviceName}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.onerror = null
                          event.currentTarget.src = TRAINING_COURSE_FALLBACK_IMAGE_URL
                        }}
                        src={course.imageUrl || TRAINING_COURSE_IMAGE_URL}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                      <span className="absolute bottom-3 left-3 rounded-lg border border-purple-200 bg-purple-100/95 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-purple-900">
                        {course.trainingMode || 'Training Workshop'}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-[11px] font-semibold text-[#6e8272]">
                        {course.trainerName || 'Agricultural Training Provider'}
                      </p>
                      <h3 className="mt-1 text-lg font-bold text-[#14341f]">{course.serviceName}</h3>

                      <div className="mt-3 rounded-xl border border-[#e7d8f6] bg-[#faf5ff] p-3">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-purple-700">Registration Fee</p>
                        <p className="mt-0.5 text-base font-extrabold text-purple-900">
                          {Number(course.basePrice) > 0
                            ? `₹${Number(course.basePrice).toLocaleString('en-IN')}`
                            : 'Free Program'}
                        </p>
                        <p className="mt-0.5 text-xs text-purple-800">
                          {course.duration || 'Duration not specified'}
                          {course.languagesSupported ? ` · ${course.languagesSupported}` : ''}
                        </p>
                      </div>

                      {course.serviceType && (
                        <p className="mt-3 text-xs text-[#516455]">
                          <span className="font-bold">Subject:</span> {course.serviceType}
                        </p>
                      )}
                      {course.description && (
                        <p className="mt-3 flex-1 text-xs leading-relaxed text-[#516455] line-clamp-3">
                          {course.description}
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

      {/* Scheme Detail Modal */}
      {activeModalScheme && (
        <div
          aria-labelledby="scheme-modal-title"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          role="dialog"
        >
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#dfe8e1] bg-white p-6 shadow-2xl sm:p-8">
            <button
              aria-label="Close details"
              className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-600 transition hover:bg-gray-200"
              onClick={() => setActiveModalScheme(null)}
              type="button"
            >
              ✕
            </button>

            <span className={`inline-block rounded-lg border px-3 py-1 text-xs font-bold uppercase ${activeModalScheme.badgeColor}`}>
              {activeModalScheme.category}
            </span>

            <h2 className="mt-2 text-2xl font-extrabold text-[#14341f]" id="scheme-modal-title">
              {activeModalScheme.title}
            </h2>
            <p className="mt-1 text-xs text-[#6e8272]">{activeModalScheme.authority}</p>

            {/* Benefit Box */}
            <div className="mt-4 rounded-2xl border border-green-200 bg-green-50/80 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-green-800">Financial Support</p>
              <p className="mt-1 text-xl font-extrabold text-green-950">{activeModalScheme.amount}</p>
              <p className="mt-1 text-xs text-green-800">{activeModalScheme.highlight}</p>
            </div>

            {/* Overview */}
            <div className="mt-5">
              <h3 className="text-sm font-bold text-[#14341f]">Scheme Overview</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#516455]">{activeModalScheme.description}</p>
            </div>

            {/* Eligibility */}
            <div className="mt-5">
              <h3 className="text-sm font-bold text-[#14341f]">Eligibility Criteria</h3>
              <ul className="mt-2 space-y-1.5">
                {activeModalScheme.eligibility.map((item, idx) => (
                  <li className="flex items-start gap-2 text-xs text-[#455849]" key={idx}>
                    <span className="font-bold text-[#267444]">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Required Documents */}
            <div className="mt-5">
              <h3 className="text-sm font-bold text-[#14341f]">Required Documents</h3>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {activeModalScheme.documents.map((doc, idx) => (
                  <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50/80 p-2.5 text-xs font-medium text-gray-700" key={idx}>
                    <span className="text-[#267444]">📄</span>
                    <span className="truncate">{doc}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Application Assistance Callout */}
            <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-[#eef8f1] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold text-[#11572c]">Need Help With Your Application?</p>
                <p className="text-[11px] text-[#3e684a]">Your local Raithanna agent assists with document preparation and submission.</p>
              </div>
              <a
                className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#267444] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#1a5730]"
                href="tel:+919876543210"
              >
                📞 Call Field Agent
              </a>
            </div>

            {/* Actions */}
            <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-gray-100 pt-4">
              <button
                className="rounded-xl border border-gray-300 px-4 py-2 text-xs font-bold text-gray-700 transition hover:bg-gray-50"
                onClick={() => setActiveModalScheme(null)}
                type="button"
              >
                Close
              </button>
              {activeModalScheme.officialLink && (
                <a
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#14341f] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#1d4d2e]"
                  href={activeModalScheme.officialLink}
                  rel="noreferrer"
                  target="_blank"
                >
                  <span>Visit Official Portal</span>
                  <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

export default SchemesPage
