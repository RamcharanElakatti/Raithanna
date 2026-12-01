import { useState, useEffect } from 'react';
import { vendorServiceApi, userApi } from '../../../services/api.js';
import { memoryStore } from '../../../services/dataStore.js';
import { getCurrentUser, setCurrentUser, initAuthSession, AUTH_CHANGE_EVENT } from '../../../services/authSession.js';
import {
  GraduationCap, Plus, Edit, Trash2, Clock, Calendar, UserCheck, ShieldCheck, FileText, MapPin, Zap, Award
} from 'lucide-react';
import trainingImage from '../../images/groupmeeting.png';

const TRAINING_TYPES = ['Field Visit', 'Offline Workshop', 'Online Video Consultation', 'Seasonal Farmer Field School'];
const TRAINING_HERO_IMAGE = 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1200&q=85';
const TRAINING_COURSE_IMAGE = 'https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=900&q=80';

function StatCard({ title, value, subtitle, icon: Icon, color }) {
  const iconColor = {
    amber: 'text-amber-600',
    blue: 'text-blue-600',
    emerald: 'text-emerald-600',
    green: 'text-green-600',
    purple: 'text-purple-600',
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

function readSavedTrainingServices(storageKey) {
  const storedServices = memoryStore.getItem(storageKey);
  if (!storedServices) return [];
  try {
    const parsedServices = JSON.parse(storedServices);
    if (!Array.isArray(parsedServices)) {
      return [];
    }
    return parsedServices;
  } catch (e) {
    return [];
  }
}

export function TrainingVendor({ user, vendorProfile, requests = [], onUpdateRequestStatus, onUpdateProfile }) {
  const localServicesKey = `raithanna_training_services_${vendorProfile?.contactNumber || user?.mobile || 'guest'}`;
  const [activeTab, setActiveTab] = useState('courses');
  const [services, setServices] = useState(() => {
    try {
      return readSavedTrainingServices(localServicesKey);
    } catch (err) {
      console.error('Error loading saved training courses:', err);
      return [];
    }
  });
  const [showModal, setShowModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [profileForm, setProfileForm] = useState({});
  const [formData, setFormData] = useState({
    serviceName: '',
    serviceType: 'Organic Farming & Crop Nutrition Workshop',
    trainerName: vendorProfile?.ownerName || '',
    trainingMode: 'Field Visit',
    basePrice: 0,
    duration: '1 Day (6 hours)',
    languagesSupported: 'Telugu, Hindi, English',
    description: '',
  });

  const fetchBackendTrainingServices = async () => {
    try {
      const vid = user?.id ? String(user.id) : (vendorProfile?.contactNumber || '');
      const vphone = user?.mobile || vendorProfile?.contactNumber || '';
      const res = await vendorServiceApi.getMyServices(vid, vphone, 'TRAINING');
      const items = res?.data || (Array.isArray(res) ? res : []);
      if (Array.isArray(items) && items.length > 0) {
        const mapped = items.map((s) => {
          let extra = {};
          try {
            if (s.extraDataJson) extra = JSON.parse(s.extraDataJson);
          } catch (e) {}
          return {
            ...extra,
            ...s,
            id: s.id,
            serviceName: s.serviceName || s.title || extra.serviceName || 'Training Session',
            serviceType: s.category || extra.serviceType || 'Field Visit',
            trainerName: extra.trainerName || s.vendorName || '',
            trainingMode: s.subCategory || extra.trainingMode || 'Field Visit',
            basePrice: s.price ?? s.rate ?? extra.basePrice ?? 0,
            duration: extra.duration || '1 Day',
            languagesSupported: extra.languagesSupported || 'Telugu, English',
            description: s.description || extra.description || '',
          };
        });
        memoryStore.setItem(localServicesKey, JSON.stringify(mapped));
        setServices(mapped);
        return mapped;
      }
    } catch (e) {
      console.warn('Backend fetch training notice:', e.message);
    }
  };

  useEffect(() => {
    fetchBackendTrainingServices();
  }, [user?.id, user?.mobile, vendorProfile?.contactNumber]);

  const refreshServices = () => {
    fetchBackendTrainingServices().then(() => {
      setServices(readSavedTrainingServices(localServicesKey));
    });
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

  const openAddModal = () => {
    setEditingItem(null);
    setFormData({
      serviceName: '',
      serviceType: 'Organic Farming & Crop Nutrition Workshop',
      trainerName: vendorProfile?.ownerName || '',
      trainingMode: 'Field Visit',
      basePrice: 0,
      duration: '1 Day (6 hours)',
      languagesSupported: 'Telugu, Hindi, English',
      description: '',
    });
    setShowModal(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setFormData({
      serviceName: item.serviceName || '',
      serviceType: item.serviceType || 'Field Visit',
      trainerName: item.trainerName || '',
      trainingMode: item.trainingMode || 'Field Visit',
      basePrice: item.basePrice || 0,
      duration: item.duration || '1 Day',
      languagesSupported: item.languagesSupported || 'Telugu, English',
      description: item.description || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        vendorProfileId: vendorProfile?.id || null,
        serviceCategory: 'TRAINING',
        basePrice: Number(formData.basePrice),
        priceOrQuotation: Number(formData.basePrice) === 0 ? 'Free Community Program' : 'Per Farmer',
      };

      const vid = user?.id ? String(user.id) : (vendorProfile?.contactNumber || user?.mobile || '');
      const vphone = user?.mobile || vendorProfile?.contactNumber || '';
      const backendPayload = {
        id: editingItem?.id ? String(editingItem.id) : `training-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        serviceType: 'TRAINING',
        title: formData.serviceName,
        serviceName: formData.serviceName,
        category: formData.serviceType,
        subCategory: formData.trainingMode,
        price: Number(formData.basePrice || 0),
        rate: Number(formData.basePrice || 0),
        vendorId: vid,
        vendorPhone: vphone,
        contactNumber: vphone,
        vendorName: user?.fullName || vendorProfile?.businessName || 'Training Provider',
        location: [vendorProfile?.village, vendorProfile?.mandal, vendorProfile?.address].filter(Boolean).join(', ') || '',
        description: formData.description || '',
        status: editingItem?.status || 'Active',
        extraDataJson: JSON.stringify(payload),
      };

      if (editingItem?.id) {
        await vendorServiceApi.updateService(editingItem.id, backendPayload).catch((e) => console.warn('Training update notice:', e));
      } else {
        await vendorServiceApi.createService(backendPayload).catch((e) => console.warn('Training create notice:', e));
      }

      const savedServices = readSavedTrainingServices(localServicesKey);
      const updatedItem = {
        ...payload,
        ...backendPayload,
      };
      const updatedServices = editingItem
        ? savedServices.map((service) => service.id === editingItem.id ? updatedItem : service)
        : [updatedItem, ...savedServices.filter(s => s.id !== updatedItem.id)];
      memoryStore.setItem(localServicesKey, JSON.stringify(updatedServices));
      setServices(updatedServices);
      setShowModal(false);
      refreshServices();
    } catch (err) {
      alert('Error saving training session: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this training course?')) {
      try {
        const updatedServices = readSavedTrainingServices(localServicesKey).filter((service) => service.id !== id);
        memoryStore.setItem(localServicesKey, JSON.stringify(updatedServices));
        vendorServiceApi.deleteService(id).catch(e => console.warn('Training delete sync:', e));
        setServices(updatedServices);
      } catch (err) {
        alert('Delete failed: ' + err.message);
      }
    }
  };

  // Stats
  const upcomingSessions = services.length;
  const farmerRegistrations = requests.filter((r) => r.status === 'Accepted').length;
  const pendingEnquiries = requests.filter((r) => r.status === 'Pending').length;
  const completedSessions = requests.filter((r) => r.status === 'Completed').length;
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
              Agricultural Training and Consultation Providers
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

          <div className="relative h-64 overflow-hidden rounded-2xl border border-gray-100 shadow-lg sm:h-72 sm:rounded-3xl lg:col-span-5">
            <img
              src={TRAINING_HERO_IMAGE}
              alt="Agricultural training session for farmers"
              className="h-full w-full object-cover"
              loading="lazy"
              onError={(event) => {
                event.currentTarget.onerror = null;
                event.currentTarget.src = trainingImage;
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/75 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 text-white">
              <span className="rounded-md border border-white/30 bg-white/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm">
                Agricultural Training and Consultation Providers
              </span>
              {mandal && (
                <p className="mt-2 text-xs font-semibold text-emerald-100">
                  Farmer training services in {mandal}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="space-y-6">
      {/* Stats for Training Providers */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard title="Upcoming Sessions" value={upcomingSessions} subtitle="Active workshops" icon={GraduationCap} color="emerald" />
        <StatCard title="Farmer Enrolments" value={farmerRegistrations} subtitle="Registered farmers" icon={UserCheck} color="blue" />
        <StatCard title="Pending Enquiries" value={pendingEnquiries} subtitle="Interested farmers" icon={Clock} color="amber" />
        <StatCard title="Completed Sessions" value={completedSessions} subtitle="Workshops concluded" icon={ShieldCheck} color="green" />
      </div>

      {/* Tabs */}
      <div className="flex flex-col items-start justify-between gap-3 border-b border-gray-200 pb-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveTab('courses')}
            className={`flex items-center px-4 py-2 text-sm font-bold rounded-lg transition-all ${
              activeTab === 'courses'
                ? 'bg-emerald-800 text-white shadow-xs'
                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            <GraduationCap className="w-4 h-4 mr-2 text-emerald-400" />
            Training Courses & Workshops ({services.length})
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
            Farmer Enquiries & Bookings ({requests.length})
            {pendingEnquiries > 0 && (
              <span className="ml-2 px-2 py-0.5 text-xs bg-amber-400 text-amber-950 font-bold rounded-full">
                {pendingEnquiries} new
              </span>
            )}
          </button>
        </div>

        {activeTab === 'courses' && (
          <button
            onClick={openAddModal}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-sm font-semibold flex items-center shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Add Training Course
          </button>
        )}
      </div>

      {/* Courses List */}
      {activeTab === 'courses' && (
        <div>
          {services.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 shadow-xs">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-3">
                <GraduationCap className="w-8 h-8 text-emerald-600" />
              </div>
              <h4 className="text-base font-bold text-gray-800">No Training Sessions Listed</h4>
              <p className="text-sm text-gray-500 max-w-md mx-auto mt-1">
                Add practical organic farming workshops, drone operation courses, or on-farm advisory sessions.
              </p>
              <button
                onClick={openAddModal}
                className="mt-4 px-4 py-2 bg-emerald-700 text-white rounded-lg text-sm font-semibold inline-flex items-center"
              >
                <Plus className="w-4 h-4 mr-1" /> Add Course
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
                    <div className="h-36 w-full bg-slate-100 relative overflow-hidden">
                      <img
                        src={item.imageUrl || TRAINING_COURSE_IMAGE}
                        alt={item.serviceName}
                        className="w-full h-full object-cover"
                        onError={(event) => {
                          event.currentTarget.onerror = null;
                          event.currentTarget.src = trainingImage;
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
                      <div className="absolute top-2.5 left-2.5">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-white/95 text-purple-900 shadow-xs">
                          {item.trainingMode || 'Field Visit'}
                        </span>
                      </div>
                      <div className="absolute top-2.5 right-2.5">
                        <span className="flex items-center text-xs font-semibold text-white bg-black/60 backdrop-blur-xs px-2.5 py-0.5 rounded-full">
                          <Clock className="w-3.5 h-3.5 mr-1 text-emerald-400" />
                          {item.duration || '1 Day'}
                        </span>
                      </div>
                      <div className="absolute bottom-2 left-3 text-white">
                        <p className="text-xs font-medium text-emerald-200">Agricultural Capacity Building</p>
                      </div>
                    </div>

                    <div className="p-4 space-y-3">
                      <h4 className="text-base font-bold text-gray-900 leading-snug">
                        {item.serviceName}
                      </h4>

                      {/* Price Card */}
                      <div className="p-3 bg-purple-50/70 rounded-xl border border-purple-100 flex items-center justify-between">
                        <div>
                          <span className="text-xs text-gray-500 block">Registration Fee</span>
                          <span className="text-base font-extrabold text-purple-900">
                            {item.basePrice > 0 ? `₹${Number(item.basePrice).toLocaleString('en-IN')}` : 'Free Program'}
                          </span>
                        </div>
                        <span className="text-xs font-semibold text-purple-700 bg-white px-2 py-1 rounded-md border border-purple-200">
                          {item.languagesSupported || 'Telugu, English'}
                        </span>
                      </div>

                      {/* Details */}
                      <div className="space-y-1.5 text-xs text-gray-600">
                        {item.trainerName && (
                          <div>
                            <strong>Trainer / Expert:</strong> {item.trainerName}
                          </div>
                        )}
                        {item.serviceType && (
                          <div>
                            <strong>Subject:</strong> {item.serviceType}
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
                    <span className="text-xs font-semibold text-purple-700">Open for Enrolment</span>
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => openEditModal(item)}
                        className="p-1.5 text-gray-600 hover:text-purple-700 hover:bg-white rounded transition-colors"
                        title="Edit Course"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-white rounded transition-colors"
                        title="Delete Course"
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
          categoryCode="TRAINING"
          emptyMessage="No farmer training inquiries right now."
        />
      )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900">
                {editingItem ? 'Edit Training Session' : 'Add Training Workshop'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 text-xl font-bold">×</button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 uppercase mb-1">Session / Workshop Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Modern Drip Irrigation & Fertigation Mastery Workshop"
                  value={formData.serviceName}
                  onChange={(e) => setFormData({ ...formData, serviceName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 uppercase mb-1">Training Mode *</label>
                  <select
                    value={formData.trainingMode}
                    onChange={(e) => setFormData({ ...formData, trainingMode: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                  >
                    {TRAINING_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 uppercase mb-1">Trainer / Agronomist Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Dr. K. Venkatesh Rao (Retd. Agronomist)"
                    value={formData.trainerName}
                    onChange={(e) => setFormData({ ...formData, trainerName: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 uppercase mb-1">Fee per Farmer (₹, 0 for free)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={formData.basePrice}
                    onChange={(e) => setFormData({ ...formData, basePrice: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 uppercase mb-1">Duration</label>
                  <input
                    type="text"
                    placeholder="e.g. 1 Day (10 AM - 4 PM)"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 uppercase mb-1">Languages Supported</label>
                <input
                  type="text"
                  placeholder="e.g. Telugu, Hindi, English"
                  value={formData.languagesSupported}
                  onChange={(e) => setFormData({ ...formData, languagesSupported: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 uppercase mb-1">Syllabus / Workshop Description</label>
                <textarea
                  rows="2"
                  placeholder="e.g. Hands-on demonstration of organic bio-formulations, compost making and soil biology enrichment."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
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
                  {editingItem ? 'Save Changes' : 'Publish Workshop'}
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
            aria-labelledby="edit-training-profile-title"
            className="w-full max-w-lg rounded-2xl border border-gray-100 bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2">
                  <Edit className="h-4 w-4 text-emerald-700" />
                </div>
                <h2 id="edit-training-profile-title" className="text-base font-bold text-gray-900">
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
      </main>
    </div>
  );
}

const USER_STORAGE_KEY = 'raithannaUser';

export default function TrainingVendorPage() {
  const [user, setUser] = useState(() => {
    try {
      return getCurrentUser();
    } catch (error) {
      console.error('Unable to load the training vendor profile.', error);
      return null;
    }
  });

  useEffect(() => {
    initAuthSession().then((u) => {
      if (u) setUser(u);
    });

    const handleAuth = (e) => {
      if (e?.detail) setUser(e.detail);
    };

    window.addEventListener(AUTH_CHANGE_EVENT, handleAuth);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, handleAuth);
    };
  }, []);

  const vendorProfile = {
    businessName: user?.businessName || '',
    ownerName: user?.fullName || user?.name || '',
    mandal: user?.mandal || '',
    village: user?.village || '',
    address: user?.address || '',
    contactNumber: user?.mobile || '',
    phone: user?.mobile || '',
  };

  const updateProfile = async (profile) => {
    const updatedUser = { ...user, ...profile };
    setCurrentUser(updatedUser);
    if (user?.mobile) {
      userApi.updateProfile(user.mobile, profile).catch(e => console.warn('Profile sync:', e));
    }
    setUser(updatedUser);
  };

  return (
    <TrainingVendor
      user={user}
      vendorProfile={vendorProfile}
      onUpdateProfile={updateProfile}
    />
  );
}
