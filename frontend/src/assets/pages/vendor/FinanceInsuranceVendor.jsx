import { useState, useEffect } from 'react';
import { userApi, vendorServiceApi } from '../../../services/api.js';
import { getCurrentUser, setCurrentUser, initAuthSession, AUTH_CHANGE_EVENT } from '../../../services/authSession.js';
import {
  Landmark, Plus, Edit, Trash2, CheckCircle2, Clock, FileText,
  CheckSquare, ShieldCheck, MapPin, Zap, Award
} from 'lucide-react';
import financeImage from '../../images/Insurance.png';
import {
  getFinanceServices,
  saveFinanceServices,
  syncFinanceServices,
  deleteFinanceService,
} from '../../../services/financeServices.js';

const USER_STORAGE_KEY = 'raithannaUser';

const FINANCE_CATEGORIES = [
  'All Schemes',
  'Income Support',
  'Crop Insurance',
  'Machinery Subsidy',
  'Irrigation & Water',
  'Soil Health & Lab',
  'Credit & Loans',
];

function StatCard({ title, value, subtitle, icon: Icon, color }) {
  const iconColor = {
    amber: 'text-amber-600',
    blue: 'text-blue-600',
    purple: 'text-purple-600',
    emerald: 'text-emerald-600',
    green: 'text-green-600',
  }[color] || 'text-emerald-600';

  return (
    <article className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-gray-500">{title}</p>
          <p className="mt-1 text-xl font-bold text-gray-900">{value}</p>
        </div>
        <Icon className={`h-5 w-5 ${iconColor}`} />
      </div>
      <p className="mt-2 text-xs text-gray-500">{subtitle}</p>
    </article>
  );
}

function VendorRequestList({ requests, onStatusUpdate, emptyMessage }) {
  if (requests.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
        <p className="text-sm text-gray-600">{emptyMessage || 'No requests yet.'}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {requests.map((request) => (
        <article className="rounded-xl border border-gray-200 bg-white p-4" key={request.id}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-gray-900">{request.farmerName || 'Farmer request'}</h3>
              <p className="mt-1 text-sm text-gray-600">{request.description || request.serviceName}</p>
              <p className="mt-1 text-xs text-gray-500">Status: {request.status || 'Pending'}</p>
            </div>
            {onStatusUpdate && request.status !== 'Completed' && (
              <button
                className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                onClick={() => onStatusUpdate(request.id, 'Completed')}
                type="button"
              >
                Mark completed
              </button>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}

const financeServices = {
  async getServices(vendorProfileId, phone = '') {
    return await syncFinanceServices(vendorProfileId, phone);
  },
  async addService(service, vendorProfileId, phone = '') {
    const user = getCurrentUser();
    const vid = vendorProfileId || (user?.id ? String(user.id) : '');
    const vphone = phone || user?.mobile || '';
    const payload = {
      ...service,
      serviceType: 'FINANCE',
      title: service.serviceName,
      serviceName: service.serviceName,
      category: service.serviceType || service.category,
      price: Number(service.price || service.rate || 0),
      rate: Number(service.price || service.rate || 0),
      description: service.description,
      vendorId: vid,
      vendorPhone: vphone,
      contactNumber: vphone,
      vendorName: user?.fullName || service.businessName || 'Finance Vendor',
      extraDataJson: JSON.stringify(service),
    };
    try {
      const res = await vendorServiceApi.createService(payload);
      if (res?.data) {
        await syncFinanceServices(vid, vphone);
        return res.data;
      }
    } catch (err) {
      console.warn('[FinanceVendor] createService notice:', err.message);
    }
    const newService = {
      ...service,
      id: `finance-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    };
    await saveFinanceServices([...getFinanceServices(), newService], vid, vphone);
    return newService;
  },
  async updateService(id, updates, vendorProfileId, phone = '') {
    const user = getCurrentUser();
    const vid = vendorProfileId || (user?.id ? String(user.id) : '');
    const vphone = phone || user?.mobile || '';
    const payload = {
      ...updates,
      id,
      serviceType: 'FINANCE',
      title: updates.serviceName || updates.title,
      serviceName: updates.serviceName,
      category: updates.serviceType || updates.category,
      price: Number(updates.price || updates.rate || 0),
      rate: Number(updates.price || updates.rate || 0),
      description: updates.description,
      vendorId: vid,
      vendorPhone: vphone,
      contactNumber: vphone,
      vendorName: user?.fullName || updates.businessName || 'Finance Vendor',
      extraDataJson: JSON.stringify(updates),
    };
    try {
      const res = await vendorServiceApi.updateService(id, payload);
      if (res?.data) {
        await syncFinanceServices(vid, vphone);
        return res.data;
      }
    } catch (err) {
      console.warn('[FinanceVendor] updateService notice:', err.message);
    }
    const services = getFinanceServices();
    const index = services.findIndex((service) => service.id === id);
    if (index !== -1) {
      services[index] = { ...services[index], ...updates };
      await saveFinanceServices(services, vid, vphone);
      return services[index];
    }
    return updates;
  },
  async deleteService(id) {
    return await deleteFinanceService(id);
  },
};

export function FinanceInsuranceVendor({
  user,
  vendorProfile,
  requests = [],
  onUpdateRequestStatus,
  onUpdateProfile,
}) {
  const [activeTab, setActiveTab] = useState('schemes');
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(Boolean(vendorProfile?.id));
  const [showModal, setShowModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [profileForm, setProfileForm] = useState({});

  const [formData, setFormData] = useState({
    serviceName: '',
    serviceType: 'Crop Insurance',
    organisationName: 'National Insurance / PMFBY Partner',
    eligibilityInfo: 'Farmers owning agricultural land or valid tenant lease in mandal',
    requiredDocuments: 'Pattadar Passbook, Aadhaar Card, Bank Passbook, Sowing Certificate',
    interestOrPremium: '1.5% for Rabi, 2% for Kharif crops (Govt subsidized)',
    coverageDetails: 'Covers crop failure from drought, flood, pests, unseasonal cyclone',
    description: '',
  });

  const refreshServices = () => {
    if (vendorProfile?.id) {
      financeServices.getServices(vendorProfile.id, user?.mobile)
        .then((data) => setServices(data || []))
        .catch((err) => console.error('Error loading finance services:', err));
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    try {
      await onUpdateProfile(profileForm);
      setShowProfileModal(false);
    } catch (err) {
      alert('Error updating business profile: ' + err.message);
    }
  };

  useEffect(() => {
    let active = true;
    if (vendorProfile?.id) {
      financeServices.getServices(vendorProfile.id, user?.mobile)
        .then((data) => {
          if (active) {
            setServices(data || []);
            setLoading(false);
          }
        })
        .catch((err) => {
          console.error('Error loading finance services:', err);
          if (active) setLoading(false);
        });
    }
    return () => {
      active = false;
    };
  }, [vendorProfile, user]);

  const openAddModal = () => {
    setEditingItem(null);
    setFormData({
      serviceName: '',
      serviceType: 'Crop Insurance',
      organisationName: 'National Insurance / PMFBY Partner',
      eligibilityInfo: 'Farmers owning agricultural land or valid tenant lease in mandal',
      requiredDocuments: 'Pattadar Passbook, Aadhaar Card, Bank Passbook, Sowing Certificate',
      interestOrPremium: '1.5% for Rabi, 2% for Kharif crops (Govt subsidized)',
      coverageDetails: 'Covers crop failure from drought, flood, pests, unseasonal cyclone',
      description: '',
    });
    setShowModal(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setFormData({
      serviceName: item.serviceName || '',
      serviceType: item.serviceType || '',
      organisationName: item.organisationName || '',
      eligibilityInfo: item.eligibilityInfo || '',
      requiredDocuments: item.requiredDocuments || '',
      interestOrPremium: item.interestOrPremium || '',
      coverageDetails: item.coverageDetails || '',
      description: item.description || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        vendorProfileId: vendorProfile?.id,
        serviceCategory: 'FINANCE_INSURANCE',
        basePrice: 0.0,
        priceOrQuotation: 'Facilitation Service',
      };

      if (editingItem) {
        await financeServices.updateService(editingItem.id, payload, vendorProfile?.id, user?.mobile);
      } else {
        await financeServices.addService(payload, vendorProfile?.id, user?.mobile);
      }
      setShowModal(false);
      refreshServices();
    } catch (err) {
      alert('Error saving finance service: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this scheme or loan service?')) {
      try {
        await financeServices.deleteService(id);
        refreshServices();
      } catch (err) {
        alert('Delete failed: ' + err.message);
      }
    }
  };

  // Stats
  const newEnquiries = requests.filter((r) => r.status === 'Pending').length;
  const applicationsReceived = requests.length;
  const pendingVerification = requests.filter((r) => r.status === 'Pending' || r.status === 'Accepted').length;
  const completedApplications = requests.filter((r) => r.status === 'Completed').length;
  const ownerName = vendorProfile?.ownerName || user?.ownerName || user?.fullName || user?.name;
  const mandal = vendorProfile?.mandal || user?.mandal;

  return (
    <div className="min-h-screen flex flex-col justify-between bg-slate-50 font-sans text-gray-800">
      <main className="grow mx-auto w-full max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <section className="rounded-3xl border border-gray-200/80 bg-white p-6 shadow-sm sm:p-10">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-4">
          <div className="space-y-5 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="block min-w-0 max-w-full break-words text-sm font-bold tracking-wide text-emerald-700 sm:text-base">
                {vendorProfile?.businessName || user?.businessName || user?.companyName || 'Company name not set'}
              </span>
              {vendorProfile?.verified && <span className="text-xs text-gray-500">• Verified Partner</span>}
            </div>

            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-gray-900 sm:text-4xl lg:text-5xl">
              Agricultural Finance and Insurance Providers
            </h1>

            {(ownerName || mandal) && (
              <p className="text-sm leading-relaxed text-gray-600 sm:text-base">
                {ownerName && <>Owner: <span className="font-semibold text-gray-900">{ownerName}</span></>}
                {ownerName && mandal && ' · '}
                {mandal && <>Operating in <span className="font-semibold text-gray-900">{mandal}</span> and serving local farmers.</>}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
              {vendorProfile?.verified && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2 text-xs font-semibold text-emerald-900">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span className="truncate">Verified Partner</span>
                </div>
              )}
              {mandal && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2 text-xs font-semibold text-emerald-900">
                  <MapPin className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span className="truncate">{mandal}</span>
                </div>
              )}
              <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2 text-xs font-semibold text-emerald-900">
                <Zap className="h-4 w-4 shrink-0 text-emerald-600" />
                <span className="truncate">{services.length} Active Services</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2 text-xs font-semibold text-emerald-900">
                <Award className="h-4 w-4 shrink-0 text-emerald-600" />
                <span className="truncate">{requests.length} Direct Requests</span>
              </div>
            </div>
          </div>

          <div className="relative h-64 overflow-hidden rounded-2xl border border-gray-100 shadow-lg sm:h-72 sm:rounded-3xl lg:col-span-6">
            <img
              src={financeImage}
              alt="Agricultural finance and insurance services"
              className="h-full w-full object-cover"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/75 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 text-white">
              <span className="rounded-md border border-white/30 bg-white/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm">
                Agricultural Finance and Insurance Providers
              </span>
              {mandal && (
                <p className="mt-2 text-xs font-semibold text-emerald-100">
                  Finance and insurance services in {mandal}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="space-y-6">
      {/* Stats for Finance & Insurance */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard title="Applications" value={applicationsReceived} subtitle="Total assistance requests" icon={FileText} color="blue" />
        <StatCard title="Pending Review" value={pendingVerification} subtitle="Documents verification" icon={CheckSquare} color="purple" />
        <StatCard title="Active Schemes" value={services.length} subtitle="Listed loan & insurance" icon={Landmark} color="emerald" />
        <StatCard title="Completed" value={completedApplications} subtitle="Processed & linked" icon={CheckCircle2} color="green" />
      </div>

      {/* Tabs */}
      <div className="flex flex-col items-start justify-between gap-3 border-b border-gray-200 pb-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveTab('schemes')}
            className={`flex items-center px-4 py-2 text-sm font-bold rounded-lg transition-all ${
              activeTab === 'schemes'
                ? 'bg-emerald-800 text-white shadow-xs'
                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            <Landmark className="w-4 h-4 mr-2 text-emerald-400" />
            Loan & Insurance Schemes ({services.length})
          </button>
          <button
            onClick={() => setActiveTab('requests')}
            className={`flex items-center px-4 py-2 text-sm font-bold rounded-lg transition-all ${
              activeTab === 'requests'
                ? 'bg-emerald-800 text-white shadow-xs'
                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            <FileText className="w-4 h-4 mr-2 text-emerald-400" />
            Farmer Applications & Queries ({requests.length})
            {newEnquiries > 0 && (
              <span className="ml-2 px-2 py-0.5 text-xs bg-amber-400 text-amber-950 font-bold rounded-full">
                {newEnquiries} new
              </span>
            )}
          </button>
        </div>

        {activeTab === 'schemes' && (
          <button
            onClick={openAddModal}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-sm font-semibold flex items-center shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Add Scheme / Loan Product
          </button>
        )}
      </div>

      {/* Schemes Grid */}
      {activeTab === 'schemes' && (
        <div>
          {loading ? (
            <div className="p-12 text-center text-gray-400">Loading finance schemes...</div>
          ) : services.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 shadow-xs">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-3">
                <Landmark className="w-8 h-8 text-emerald-600" />
              </div>
              <h4 className="text-base font-bold text-gray-800">No Schemes Listed</h4>
              <p className="text-sm text-gray-500 max-w-md mx-auto mt-1">
                List PMFBY crop insurance support, KCC bank loan linkages and equipment finance guidance.
              </p>
              <button
                onClick={openAddModal}
                className="mt-4 px-4 py-2 bg-emerald-700 text-white rounded-lg text-sm font-semibold inline-flex items-center"
              >
                <Plus className="w-4 h-4 mr-1" /> Add Product
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {services.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    {/* Visual Image Banner */}
                    <div className="h-36 w-full bg-gradient-to-br from-emerald-700 via-emerald-600 to-lime-500 relative overflow-hidden">
                      <img src={item.imageUrl || financeImage} alt={item.serviceName} className="h-full w-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
                      <div className="absolute top-2.5 left-2.5">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-white/95 text-emerald-900 shadow-xs">
                          {item.serviceType || 'Finance & Insurance'}
                        </span>
                      </div>
                      <div className="absolute top-2.5 right-2.5">
                        <span className="flex items-center text-xs font-semibold text-emerald-900 bg-emerald-100/95 px-2.5 py-0.5 rounded-full shadow-xs">
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-700" />
                          Verified Facilitator
                        </span>
                      </div>
                      <div className="absolute bottom-2 left-3 text-white">
                        <p className="text-xs font-medium text-emerald-200">Institutional Credit & Crop Protection</p>
                      </div>
                    </div>

                    <div className="p-4 space-y-3">
                      <h4 className="text-base font-bold text-gray-900 leading-snug">
                        {item.serviceName}
                      </h4>

                      {/* Rates / Premium */}
                      {item.interestOrPremium && (
                        <div className="p-2.5 bg-emerald-50/70 rounded-xl border border-emerald-100 text-xs text-emerald-950 font-semibold">
                          <strong>Rates / Premium:</strong> {item.interestOrPremium}
                        </div>
                      )}

                      {/* Details */}
                      <div className="space-y-1.5 text-xs text-gray-600">
                        {item.organisationName && (
                          <div>
                            <strong>Organisation:</strong> {item.organisationName}
                          </div>
                        )}
                        {item.eligibilityInfo && (
                          <div>
                            <strong>Eligibility:</strong> {item.eligibilityInfo}
                          </div>
                        )}
                        {item.coverageDetails && (
                          <div>
                            <strong>Coverage:</strong> {item.coverageDetails}
                          </div>
                        )}
                        {item.requiredDocuments && (
                          <div className="text-gray-500">
                            <strong>Documents Required:</strong> {item.requiredDocuments}
                          </div>
                        )}
                      </div>

                      {item.description && (
                        <p className="text-xs text-gray-600 bg-gray-50 p-2.5 rounded-lg border border-gray-100 line-clamp-3">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="p-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
                    <span className="text-xs font-semibold text-emerald-700">Advisory & Linkage</span>
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => openEditModal(item)}
                        className="p-1.5 text-gray-600 hover:text-emerald-700 hover:bg-white rounded transition-colors"
                        title="Edit Scheme"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-white rounded transition-colors"
                        title="Delete Scheme"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Requests */}
      {activeTab === 'requests' && (
        <VendorRequestList
          requests={requests}
          onStatusUpdate={onUpdateRequestStatus}
          categoryCode="FINANCE_INSURANCE"
          emptyMessage="No farmer loan or insurance inquiries right now."
        />
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900">
                {editingItem ? 'Edit Scheme / Product' : 'Add Financial Scheme / Product'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 text-xl font-bold">×</button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 uppercase mb-1">Scheme / Loan Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kisan Credit Card (KCC) Crop Loan Assistance"
                  value={formData.serviceName}
                  onChange={(e) => setFormData({ ...formData, serviceName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 uppercase mb-1">Scheme Category *</label>
                <select
                  value={formData.serviceType}
                  onChange={(e) => setFormData({ ...formData, serviceType: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                >
                  {FINANCE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 uppercase mb-1">Partner Bank / Organisation</label>
                <input
                  type="text"
                  placeholder="e.g. State Bank of India / NABARD / Agricultural Insurance Co."
                  value={formData.organisationName}
                  onChange={(e) => setFormData({ ...formData, organisationName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 uppercase mb-1">Interest / Premium Info</label>
                  <input
                    type="text"
                    placeholder="e.g. 7% p.a. (4% with prompt repayment subvention)"
                    value={formData.interestOrPremium}
                    onChange={(e) => setFormData({ ...formData, interestOrPremium: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 uppercase mb-1">Coverage / Loan Limit</label>
                  <input
                    type="text"
                    placeholder="e.g. Up to ₹3,00,000 collateral-free"
                    value={formData.coverageDetails}
                    onChange={(e) => setFormData({ ...formData, coverageDetails: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 uppercase mb-1">Eligibility Criteria</label>
                <input
                  type="text"
                  placeholder="e.g. Cultivating farmers, tenant farmers with oral lease or agreement"
                  value={formData.eligibilityInfo}
                  onChange={(e) => setFormData({ ...formData, eligibilityInfo: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 uppercase mb-1">Required Documents</label>
                <input
                  type="text"
                  placeholder="e.g. Passbook copy, Aadhaar card, Sowing Certificate from VRO"
                  value={formData.requiredDocuments}
                  onChange={(e) => setFormData({ ...formData, requiredDocuments: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 uppercase mb-1">Description / Application Process</label>
                <textarea
                  rows="2"
                  placeholder="e.g. Full assistance with documentation, form filling, and bank liaison."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-semibold shadow-xs"
                >
                  {editingItem ? 'Save Changes' : 'Publish Scheme'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-xs">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-finance-profile-title"
            className="w-full max-w-lg rounded-2xl border border-gray-100 bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2">
                  <Edit className="h-4 w-4 text-emerald-700" />
                </div>
                <h2 id="edit-finance-profile-title" className="text-base font-bold text-gray-900">
                  Edit Business Profile
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="rounded p-1 text-xl font-bold text-gray-400 hover:text-gray-700"
                aria-label="Close profile editor"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleProfileSubmit} className="space-y-4 text-sm">
              {[
                ['businessName', 'Business name'],
                ['ownerName', 'Owner name'],
                ['mandal', 'Mandal'],
                ['village', 'Village / town'],
                ['address', 'Address'],
              ].map(([field, label]) => (
                <label key={field} className="block">
                  <span className="mb-1 block text-xs font-semibold uppercase text-gray-700">{label}</span>
                  <input
                    type="text"
                    value={profileForm[field] || ''}
                    onChange={(e) => setProfileForm({ ...profileForm, [field]: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                </label>
              ))}

              <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  className="rounded-lg border border-gray-300 px-4 py-2 font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-700 px-5 py-2 font-semibold text-white hover:bg-emerald-800"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
      </div>
      </main>
    </div>
  );
}

export default function FinanceInsuranceVendorPage() {
  const [user, setUser] = useState(() => {
    try {
      return getCurrentUser();
    } catch (error) {
      console.error('Unable to load the finance vendor profile.', error);
      return null;
    }
  });

  useEffect(() => {
    let active = true;
    initAuthSession().then((u) => {
      if (active && u) setUser(u);
    });
    const handleAuthChange = (e) => {
      if (active) setUser(e.detail?.user || getCurrentUser());
    };
    window.addEventListener(AUTH_CHANGE_EVENT, handleAuthChange);
    return () => {
      active = false;
      window.removeEventListener(AUTH_CHANGE_EVENT, handleAuthChange);
    };
  }, []);

  const vendorProfile = {
    id: user?.id ? String(user.id) : (user?.mobile ? `local-${user.mobile}` : 'local-finance-insurance-vendor'),
    businessName: user?.businessName || '',
    ownerName: user?.ownerName || user?.fullName || user?.name || '',
    phone: user?.mobile || user?.phone || '',
    contactNumber: user?.mobile || user?.phone || '',
    mandal: user?.mandal || '',
    village: user?.village || '',
    address: user?.address || '',
    verified: user?.verified || false,
  };

  const updateProfile = async (profile) => {
    if (!user?.mobile) {
      throw new Error('Mobile number is required to save profile changes.');
    }
    const res = await userApi.updateProfile(user.mobile, profile);
    const updatedUser = res?.data || { ...(user || {}), ...profile };
    setCurrentUser(updatedUser);
    setUser(updatedUser);
  };

  return (
    <FinanceInsuranceVendor
      user={user}
      vendorProfile={vendorProfile}
      onUpdateProfile={updateProfile}
    />
  );
}
