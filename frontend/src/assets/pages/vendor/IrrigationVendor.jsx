import { useState, useEffect } from 'react';
import { notificationMessageApi, userApi, vendorServiceApi } from '../../../services/api.js';
import { getCurrentUser, setCurrentUser, initAuthSession, AUTH_CHANGE_EVENT } from '../../../services/authSession.js';
import { getNotificationUserKeys, isNotificationForUser } from '../../../services/notificationRecipients.js';
import {
  Droplets, Plus, Edit, Edit3, Trash2, CheckCircle2, Clock, Wrench, ShieldCheck, MapPin, FileText, Zap, Award
} from 'lucide-react';
import {
  getIrrigationServices,
  IRRIGATION_SERVICE_IMAGE_URL,
  saveIrrigationServices,
  syncIrrigationServices,
  deleteIrrigationService,
} from '../../../services/irrigationServices.js';
import { IrrigationServiceListingCard } from './IrrigationServiceListingCard.jsx';
const irrigationHeroImage = 'https://images.pexels.com/photos/11678428/pexels-photo-11678428.jpeg?auto=compress&cs=tinysrgb&w=1200';
const irrigationServiceImage = IRRIGATION_SERVICE_IMAGE_URL;

const IRRIGATION_SERVICES = [
  'Drip irrigation layout & lateral installation',
  'Sprinkler irrigation system setup',
  'Borewell water salinity & mineral testing',
  'Solar & submersible pump installation',
  'PVC & HDPE pipeline laying',
  'Irrigation maintenance, acid treatment & de-clogging'
];

function readIrrigationServices() {
  return getIrrigationServices();
}

const irrigationServices = {
  async getServices(vendorProfileId, phone = '') {
    return await syncIrrigationServices(vendorProfileId, phone);
  },
  async addService(service, vendorProfileId, phone = '') {
    const user = getCurrentUser();
    const vid = vendorProfileId || (user?.id ? String(user.id) : '');
    const vphone = phone || user?.mobile || '';
    const payload = {
      ...service,
      serviceType: 'IRRIGATION',
      title: service.serviceName,
      serviceName: service.serviceName,
      category: service.serviceType || service.category,
      price: Number(service.basePrice || service.price || service.rate || 0),
      rate: Number(service.basePrice || service.price || service.rate || 0),
      priceUnit: service.priceUnit || 'Project',
      unit: service.priceUnit || 'Project',
      imageUrl: service.imageUrl || IRRIGATION_SERVICE_IMAGE_URL,
      description: service.description,
      vendorId: vid,
      vendorPhone: vphone,
      contactNumber: vphone,
      vendorName: user?.fullName || service.businessName || 'Irrigation Vendor',
      status: service.status || 'Draft',
      extraDataJson: JSON.stringify(service),
    };
    try {
      const res = await vendorServiceApi.createService(payload);
      if (res?.data) {
        await syncIrrigationServices(vid, vphone);
        return res.data;
      }
    } catch (err) {
      console.warn('[IrrigationVendor] createService notice:', err.message);
    }
    const newService = {
      ...service,
      id: `irrigation-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    };
    await saveIrrigationServices([...readIrrigationServices(), newService], vid, vphone);
    return newService;
  },
  async updateService(id, updates, vendorProfileId, phone = '') {
    const user = getCurrentUser();
    const vid = vendorProfileId || (user?.id ? String(user.id) : '');
    const vphone = phone || user?.mobile || '';
    const payload = {
      ...updates,
      id,
      serviceType: 'IRRIGATION',
      title: updates.serviceName || updates.title,
      serviceName: updates.serviceName,
      category: updates.serviceType || updates.category,
      price: Number(updates.basePrice || updates.price || updates.rate || 0),
      rate: Number(updates.basePrice || updates.price || updates.rate || 0),
      priceUnit: updates.priceUnit || 'Project',
      unit: updates.priceUnit || 'Project',
      imageUrl: updates.imageUrl || IRRIGATION_SERVICE_IMAGE_URL,
      description: updates.description,
      vendorId: vid,
      vendorPhone: vphone,
      contactNumber: vphone,
      vendorName: user?.fullName || updates.businessName || 'Irrigation Vendor',
      status: updates.status || 'Draft',
      extraDataJson: JSON.stringify(updates),
    };
    try {
      const res = await vendorServiceApi.updateService(id, payload);
      if (res?.data) {
        await syncIrrigationServices(vid, vphone);
        return res.data;
      }
    } catch (err) {
      console.warn('[IrrigationVendor] updateService notice:', err.message);
    }
    const services = readIrrigationServices();
    const index = services.findIndex((service) => service.id === id);
    if (index !== -1) {
      services[index] = { ...services[index], ...updates };
      await saveIrrigationServices(services, vid, vphone);
      return services[index];
    }
    return updates;
  },
  async deleteService(id) {
    return await deleteIrrigationService(id);
  },
};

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

function getApiItems(response) {
  if (Array.isArray(response?.data)) return response.data;
  return Array.isArray(response) ? response : [];
}

function getIrrigationOrderRequests(notifications) {
  const latestStatusByRequest = new Map();

  notifications
    .filter((notification) => notification.type === 'irrigation-order-status')
    .forEach((notification) => {
      try {
        const statusUpdate = JSON.parse(notification.message || '{}');
        if (!statusUpdate.requestId || !statusUpdate.status) return;

        const previous = latestStatusByRequest.get(statusUpdate.requestId);
        const currentTime = Date.parse(notification.createdAt || statusUpdate.updatedAt || '') || 0;
        const previousTime = previous
          ? Date.parse(previous.createdAt || previous.updatedAt || '') || 0
          : -1;

        if (!previous || currentTime >= previousTime) {
          latestStatusByRequest.set(statusUpdate.requestId, {
            ...statusUpdate,
            createdAt: notification.createdAt || statusUpdate.updatedAt,
          });
        }
      } catch (error) {
        console.warn('Could not read an irrigation order status notification.', error);
      }
    });

  return notifications
    .filter((notification) => notification.type === 'irrigation-order-request')
    .map((notification) => {
      try {
        const request = JSON.parse(notification.message || '{}');
        if (!request.requestId) return null;

        return {
          ...request,
          id: request.requestId,
          requestedAt: request.createdAt || notification.createdAt,
          status: latestStatusByRequest.get(request.requestId)?.status || request.status || 'Pending',
        };
      } catch (error) {
        console.warn('Could not read an irrigation order request notification.', error);
        return null;
      }
    })
    .filter(Boolean);
}

function VendorRequestList({ requests, onStatusUpdate, updatingRequestId, emptyMessage }) {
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
              <p className="mt-1 text-sm font-medium text-gray-700">{request.productName || request.serviceName}</p>
              <p className="mt-1 text-sm text-gray-600">
                {request.quantity} {request.unit || 'service'} · {request.location || 'Location not provided'}
              </p>
              {request.description && <p className="mt-1 text-sm text-gray-600">{request.description}</p>}
              {request.date && <p className="mt-1 text-xs text-gray-500">Requested date: {request.date}</p>}
              <p className="mt-1 text-xs text-gray-500">Status: {request.status || 'Pending'}</p>
            </div>
            {onStatusUpdate && String(request.status || 'Pending').toLowerCase() === 'pending' && (
              <div className="flex items-center gap-2">
                <button
                  className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  disabled={String(updatingRequestId) === String(request.id)}
                  onClick={() => onStatusUpdate(request.id, 'Accepted')}
                  type="button"
                >
                  Accept
                </button>
                <button
                  className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                  disabled={String(updatingRequestId) === String(request.id)}
                  onClick={() => onStatusUpdate(request.id, 'Rejected')}
                  type="button"
                >
                  Reject
                </button>
              </div>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}

export function IrrigationVendor({
  user,
  vendorProfile,
  requests = [],
  onUpdateProfile,
  toastMessage,
  requestError,
}) {
  const [activeTab, setActiveTab] = useState('services');
  const [services, setServices] = useState([]);
  const [selectedServiceIds, setSelectedServiceIds] = useState([]);
  const [loading, setLoading] = useState(Boolean(vendorProfile?.id));
  const [submittingServices, setSubmittingServices] = useState(false);
  const [serviceError, setServiceError] = useState('');
  const [irrigationRequests, setIrrigationRequests] = useState([]);
  const [irrigationRequestError, setIrrigationRequestError] = useState('');
  const [updatingRequestId, setUpdatingRequestId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [showProfileEdit, setShowProfileEdit] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({});
  const categoryName = 'Irrigation and Water Treatment';
  const displayedRequests = [...requests, ...irrigationRequests];
  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    try {
      await onUpdateProfile(profileForm);
      setShowProfileEdit(false);
    } catch (error) {
      alert(`Error updating profile: ${error.message}`);
    } finally {
      setSavingProfile(false);
    }
  };

  const [formData, setFormData] = useState({
    serviceName: '',
    serviceType: 'Drip irrigation layout & lateral installation',
    equipmentOffered: 'Drip laterals 16mm, drippers, screen filter',
    priceOrQuotation: 'Quotation Basis',
    basePrice: '',
    installationCharges: 1000,
    serviceCoverage: vendorProfile?.mandal || 'Moinabad',
    warrantyPeriod: '2 Years Warranty',
    description: '',
  });

  const refreshServices = async () => {
    if (!vendorProfile?.id) return;
    try {
      const data = await irrigationServices.getServices(vendorProfile.id, user?.mobile);
      const nextServices = Array.isArray(data) ? data : [];
      setServices(nextServices);
      setSelectedServiceIds((current) => current.filter(
        (id) => nextServices.some((service) => service.id === id && service.status !== 'Submitted')
      ));
      setServiceError('');
    } catch (err) {
      console.error('Error loading irrigation services:', err);
      setServiceError('Irrigation services could not be loaded. Please try again.');
    }
  };

  useEffect(() => {
    let active = true;
    if (vendorProfile?.id) {
      irrigationServices.getServices(vendorProfile.id, user?.mobile)
        .then((data) => {
          if (active) {
            setServices(Array.isArray(data) ? data : []);
            setServiceError('');
            setLoading(false);
          }
        })
        .catch((err) => {
          console.error('Error loading irrigation services:', err);
          if (active) {
            setServiceError('Irrigation services could not be loaded. Please try again.');
            setLoading(false);
          }
        });
    }
    return () => {
      active = false;
    };
  }, [vendorProfile, user]);

  useEffect(() => {
    let active = true;

    const refreshRequests = async () => {
      const notificationKeys = getNotificationUserKeys(user);
      if (notificationKeys.length === 0) {
        if (active) setIrrigationRequests([]);
        return;
      }

      try {
        const responses = await Promise.all(
          notificationKeys.map((key) => notificationMessageApi.getNotifications(key, user?.role || 'Vendor')),
        );
        const notificationsById = new Map();
        responses.flatMap(getApiItems).forEach((notification) => {
          if (notification && isNotificationForUser(notification, user)) {
            const key = notification.id == null
              ? `${notification.type}:${notification.createdAt}:${notification.message}`
              : String(notification.id);
            notificationsById.set(key, notification);
          }
        });

        if (active) {
          setIrrigationRequests(getIrrigationOrderRequests([...notificationsById.values()]));
          setIrrigationRequestError('');
        }
      } catch (error) {
        console.error('Could not load irrigation order requests.', error);
        if (active) setIrrigationRequestError('Farmer irrigation requests could not be loaded. Please try again.');
      }
    };

    refreshRequests();
    window.addEventListener('raithanna-notifications-updated', refreshRequests);
    const refreshInterval = window.setInterval(refreshRequests, 5000);
    return () => {
      active = false;
      window.clearInterval(refreshInterval);
      window.removeEventListener('raithanna-notifications-updated', refreshRequests);
    };
  }, [user]);

  const openAddModal = () => {
    setEditingItem(null);
    setFormData({
      serviceName: '',
      serviceType: 'Drip irrigation layout & lateral installation',
      equipmentOffered: 'Drip laterals 16mm, drippers, screen filter',
      priceOrQuotation: 'Quotation Basis',
      basePrice: '',
      installationCharges: 1000,
      serviceCoverage: vendorProfile?.mandal || 'Moinabad',
      warrantyPeriod: '2 Years Warranty',
      description: '',
    });
    setShowModal(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setFormData({
      serviceName: item.serviceName || '',
      serviceType: item.serviceType || 'Drip irrigation',
      equipmentOffered: item.equipmentOffered || '',
      priceOrQuotation: item.priceOrQuotation || 'Quotation Basis',
      basePrice: item.basePrice || '',
      installationCharges: item.installationCharges ?? 1000,
      serviceCoverage: item.serviceCoverage || vendorProfile?.mandal,
      warrantyPeriod: item.warrantyPeriod || '2 Years Warranty',
      description: item.description || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        businessName: vendorProfile?.businessName || user?.businessName || user?.companyName || '',
        vendorProfileId: vendorProfile.id,
        serviceCategory: 'IRRIGATION',
        basePrice: formData.basePrice ? Number(formData.basePrice) : null,
        installationCharges: Number(formData.installationCharges || 0),
      };

      if (editingItem) {
        await irrigationServices.updateService(editingItem.id, payload, vendorProfile.id, user?.mobile);
      } else {
        await irrigationServices.addService({ ...payload, status: 'Draft' }, vendorProfile.id, user?.mobile);
      }
      setShowModal(false);
      refreshServices();
    } catch (err) {
      alert('Error saving irrigation service: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this irrigation service?')) {
      try {
        await irrigationServices.deleteService(id);
        setSelectedServiceIds((current) => current.filter((serviceId) => serviceId !== id));
        refreshServices();
      } catch (err) {
        alert('Delete failed: ' + err.message);
      }
    }
  };

  const draftServices = services.filter((service) => service.status !== 'Submitted');

  const toggleServiceSelection = (serviceId, isSelected) => {
    setSelectedServiceIds((current) => (
      isSelected
        ? [...new Set([...current, serviceId])]
        : current.filter((id) => id !== serviceId)
    ));
  };

  const toggleSelectAllServices = () => {
    setSelectedServiceIds((current) => (
      current.length === draftServices.length
        ? []
        : draftServices.map((service) => service.id)
    ));
  };

  const submitSelectedServices = async () => {
    const selectedServices = services.filter(
      (service) => selectedServiceIds.includes(service.id) && service.status !== 'Submitted'
    );
    if (selectedServices.length === 0) return;

    setSubmittingServices(true);
    setServiceError('');
    try {
      for (const service of selectedServices) {
        await irrigationServices.updateService(service.id, { ...service, status: 'Submitted' }, vendorProfile.id, user?.mobile);
      }
      setSelectedServiceIds([]);
      await refreshServices();
    } catch (err) {
      console.error('Error submitting irrigation services:', err);
      setServiceError('Selected irrigation services could not be submitted. Please try again.');
    } finally {
      setSubmittingServices(false);
    }
  };

  const handleIrrigationRequestStatus = async (requestId, status) => {
    const request = irrigationRequests.find((item) => String(item.id) === String(requestId));
    if (!request || !['Accepted', 'Rejected'].includes(status)) return;
    if (String(request.status || 'Pending').toLowerCase() !== 'pending') return;

    const farmerRecipientId = String(
      request.buyerNotificationId || request.farmerPhone || request.buyerId || '',
    ).trim();
    const vendorRecipientId = String(
      request.vendorRecipientId || vendorProfile?.id || user?.id || user?.mobile || '',
    ).trim();
    if (!farmerRecipientId || !vendorRecipientId) {
      setIrrigationRequestError('Could not identify the farmer or vendor account for this request.');
      return;
    }

    const updatedAt = new Date().toISOString();
    const productName = request.productName || request.serviceName || 'irrigation service';
    const vendorName = vendorProfile?.businessName || user?.businessName || user?.fullName || 'The irrigation vendor';
    setUpdatingRequestId(requestId);
    setIrrigationRequestError('');

    try {
      await notificationMessageApi.createNotification({
        userId: vendorRecipientId,
        userRole: 'Vendor',
        title: `Irrigation request ${status.toLowerCase()}`,
        message: JSON.stringify({
          requestId: request.requestId || request.id,
          productName,
          status,
          updatedAt,
        }),
        type: 'irrigation-order-status',
        isRead: false,
      });

      setIrrigationRequests((current) => current.map((item) => (
        String(item.id) === String(requestId) ? { ...item, status } : item
      )));
      window.dispatchEvent(new Event('raithanna-notifications-updated'));
    } catch (error) {
      console.error('Could not save the irrigation request status.', error);
      setIrrigationRequestError('The request status could not be saved. Please try again.');
      setUpdatingRequestId(null);
      return;
    }

    try {
      const responseVerb = status.toLowerCase() === 'rejected' ? 'rejected' : 'accepted';
      await notificationMessageApi.createNotification({
        userId: farmerRecipientId,
        userRole: request.buyerRole || 'Farmer',
        title: `Your irrigation order was ${responseVerb}`,
        message: `${vendorName} ${responseVerb} your request for ${productName}.`,
        type: 'irrigation-order-response',
        isRead: false,
      });
      window.dispatchEvent(new Event('raithanna-notifications-updated'));
    } catch (error) {
      console.error('The irrigation request was updated, but the farmer could not be notified.', error);
      setIrrigationRequestError('The request was updated, but the farmer notification could not be sent.');
    } finally {
      setUpdatingRequestId(null);
    }
  };

  // Stats
  const isPending = (request) => ['PENDING', 'NEW'].includes(String(request.status || '').toUpperCase());
  const isWaterRequest = (request) => String(request.requiredService || '').toLowerCase().includes('water');
  const newInstalls = displayedRequests.filter((request) => isPending(request) && !isWaterRequest(request)).length;
  const waterTests = requests.filter(isWaterRequest).length;
  const pendingQuotes = displayedRequests.filter(isPending).length;
  const acceptedJobs = displayedRequests.filter((request) => request.status === 'Accepted').length;
  const completedServices = requests.filter((request) => request.status === 'Completed').length;

  return (
    <div className="min-h-screen flex flex-col justify-between bg-slate-50 font-sans text-gray-800">
      <main className="grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-8">
        <section className="bg-white rounded-3xl border border-gray-200/80 shadow-sm p-6 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-4 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="block min-w-0 max-w-full break-words text-sm font-bold tracking-wide text-emerald-700 sm:text-base">
                  {vendorProfile?.businessName || user?.businessName || user?.companyName || 'Company name not set'}
                </span>
                {vendorProfile?.verified && (
                  <span className="text-xs text-gray-400">• Verified Partner</span>
                )}
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 tracking-tight leading-tight">
                {categoryName}
              </h1>
              <p className="text-sm sm:text-base text-gray-600 max-w-xl leading-relaxed">
                Owner: <span className="font-semibold text-gray-900">{vendorProfile?.ownerName || user?.name || 'Name not provided'}</span>
                {' • Operating in '}
                <span className="font-semibold text-gray-900">{vendorProfile?.mandal || user?.mandal || 'Location not provided'}</span>
                {' and serving local farmers.'}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                <div className="flex items-center space-x-2 px-3 py-2 bg-emerald-50/70 border border-emerald-100 rounded-xl text-xs font-semibold text-emerald-900">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="truncate">{vendorProfile?.verified ? 'Verified Partner' : 'Verification pending'}</span>
                </div>
                <div className="flex items-center space-x-2 px-3 py-2 bg-emerald-50/70 border border-emerald-100 rounded-xl text-xs font-semibold text-emerald-900">
                  <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="truncate">{vendorProfile?.mandal || user?.mandal || 'Location not provided'}</span>
                </div>
                <div className="flex items-center space-x-2 px-3 py-2 bg-emerald-50/70 border border-emerald-100 rounded-xl text-xs font-semibold text-emerald-900">
                  <Zap className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="truncate">Active Services</span>
                </div>
                <div className="flex items-center space-x-2 px-3 py-2 bg-emerald-50/70 border border-emerald-100 rounded-xl text-xs font-semibold text-emerald-900">
                  <Award className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="truncate">Direct Requests</span>
                </div>
              </div>
            </div>

            <div className="hidden lg:col-span-1 lg:block" aria-hidden="true" />

            <div className="lg:col-span-5">
              <div className="h-64 sm:h-72 w-full rounded-2xl sm:rounded-3xl overflow-hidden shadow-lg border border-gray-100 relative group">
                <img
                  src={irrigationHeroImage}
                  alt="Agricultural irrigation sprinklers watering a green field"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = irrigationServiceImage;
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/70 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-white/20 backdrop-blur-xs text-white border border-white/30 uppercase tracking-wider">
                    {categoryName}
                  </span>
                  <p className="text-xs font-semibold text-emerald-100 mt-1">
                    Direct Farmer Services in {vendorProfile?.mandal || user?.mandal || 'your service area'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 bg-emerald-900 text-white px-5 py-3 rounded-xl shadow-xl border border-emerald-600 flex items-center space-x-2 animate-in fade-in slide-in-from-bottom-2 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}
        {requestError && (
          <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {requestError}
          </p>
        )}

        <div className="space-y-6">
      {/* 4 Stats for Irrigation Vendors */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard title="New Installations" value={newInstalls} subtitle="Pending drip / pumps" icon={Droplets} color="blue" />
        <StatCard title="Water Testing" value={waterTests} subtitle="Water quality checks" icon={Clock} color="emerald" />
        <StatCard title="Accepted" value={acceptedJobs} subtitle="Ready for installation" icon={Wrench} color="purple" />
        <StatCard title="Completed Services" value={completedServices} subtitle="Installed & verified" icon={ShieldCheck} color="green" />
      </div>

      {/* Tabs */}
      <div className="flex items-center justify-between border-b border-gray-200 pb-3">
        <div className="flex space-x-2">
          <button
            onClick={() => setActiveTab('services')}
            className={`flex items-center px-4 py-2 text-sm font-bold rounded-lg transition-all ${
              activeTab === 'services'
                ? 'bg-emerald-800 text-white shadow-xs'
                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            <Droplets className="w-4 h-4 mr-2 text-emerald-400" />
            Irrigation and Water Treatment ({services.length})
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
            Farmer Requests ({displayedRequests.length})
            {pendingQuotes > 0 && (
              <span className="ml-2 px-2 py-0.5 text-xs bg-amber-400 text-amber-950 font-bold rounded-full">
                {pendingQuotes} new
              </span>
            )}
          </button>
        </div>

        {activeTab === 'services' && (
          <div className="flex flex-wrap items-center gap-2">
            {draftServices.length > 0 && (
              <button
                type="button"
                onClick={submitSelectedServices}
                disabled={selectedServiceIds.length === 0 || submittingServices}
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 text-white rounded-lg text-sm font-semibold shadow-xs transition-colors"
              >
                {submittingServices ? 'Submitting...' : `Submit Selected${selectedServiceIds.length ? ` (${selectedServiceIds.length})` : ''}`}
              </button>
            )}
            <button
              onClick={openAddModal}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-sm font-semibold flex items-center shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Add Irrigation Service
            </button>
          </div>
        )}
      </div>

      {/* Services List */}
      {activeTab === 'services' && (
        <div>
          {serviceError && (
            <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <span>{serviceError}</span>
              <button
                type="button"
                onClick={refreshServices}
                className="shrink-0 rounded-md border border-red-300 bg-white px-3 py-1.5 font-semibold hover:bg-red-100"
              >
                Retry
              </button>
            </div>
          )}
          {loading ? (
            <div className="p-12 text-center text-gray-400">Loading irrigation services...</div>
          ) : services.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 shadow-xs">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center mx-auto mb-3">
                <Droplets className="w-8 h-8 text-blue-600" />
              </div>
              <h4 className="text-base font-bold text-gray-800">No Irrigation Services Listed</h4>
              <p className="text-sm text-gray-500 max-w-md mx-auto mt-1">
                Add drip irrigation installation, solar pump setups, pipelines and water testing options.
              </p>
              <button
                onClick={openAddModal}
                className="mt-4 px-4 py-2 bg-emerald-700 text-white rounded-lg text-sm font-semibold inline-flex items-center"
              >
                <Plus className="w-4 h-4 mr-1" /> Add First Service
              </button>
            </div>
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-gray-800">My Irrigation Services ({services.length})</h3>
                {draftServices.length > 0 && (
                  <button
                    type="button"
                    onClick={toggleSelectAllServices}
                    className="text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    {selectedServiceIds.length === draftServices.length ? 'Clear selection' : 'Select all drafts'}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {services.map((item) => {
                  const isSubmitted = item.status === 'Submitted';
                  return (
                <IrrigationServiceListingCard
                  key={item.id}
                  item={item}
                  footer={(
                    <div className="p-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
                      <span className={`text-xs font-semibold ${isSubmitted ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {isSubmitted ? 'Submitted' : 'Draft'}
                      </span>
                      <div className="flex items-center space-x-1">
                        {!isSubmitted && (
                          <label className="flex cursor-pointer items-center justify-center rounded p-1.5 hover:bg-white">
                            <input
                              type="checkbox"
                              aria-label={`Select ${item.serviceName}`}
                              checked={selectedServiceIds.includes(item.id)}
                              onChange={(event) => toggleServiceSelection(item.id, event.target.checked)}
                              className="h-4 w-4 accent-emerald-700"
                            />
                          </label>
                        )}
                        {!isSubmitted && (
                          <button
                            onClick={() => openEditModal(item)}
                            className="p-1.5 text-gray-600 hover:text-blue-700 hover:bg-white rounded transition-colors"
                            title="Edit Service"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-white rounded transition-colors"
                          title="Delete Service"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                />
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* Requests */}
      {activeTab === 'requests' && (
        <>
          {(requestError || irrigationRequestError) && (
            <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {requestError || irrigationRequestError}
            </p>
          )}
          <VendorRequestList
            requests={displayedRequests}
            onStatusUpdate={handleIrrigationRequestStatus}
            updatingRequestId={updatingRequestId}
            emptyMessage="No irrigation or water testing requests from farmers right now."
          />
        </>
      )}

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900">
                {editingItem ? 'Edit Irrigation Service' : 'Add Irrigation Service'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 text-xl font-bold">×</button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 uppercase mb-1">Service Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 1 Acre Drip Irrigation Complete Package"
                  value={formData.serviceName}
                  onChange={(e) => setFormData({ ...formData, serviceName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 uppercase mb-1">Service Type *</label>
                <select
                  value={formData.serviceType}
                  onChange={(e) => setFormData({ ...formData, serviceType: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                >
                  {IRRIGATION_SERVICES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 uppercase mb-1">Equipment / Materials Offered</label>
                <input
                  type="text"
                  placeholder="e.g. 16mm inline lateral pipe, 4LPH drippers, screen filter, venturi"
                  value={formData.equipmentOffered}
                  onChange={(e) => setFormData({ ...formData, equipmentOffered: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 uppercase mb-1">Base Price / Quotation Basis</label>
                  <input
                    type="number"
                    placeholder="e.g. 32000 (or leave 0 for custom quote)"
                    value={formData.basePrice}
                    onChange={(e) => setFormData({ ...formData, basePrice: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 uppercase mb-1">Installation Charges (₹)</label>
                  <input
                    type="number"
                    placeholder="e.g. 2500"
                    value={formData.installationCharges}
                    onChange={(e) => setFormData({ ...formData, installationCharges: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 uppercase mb-1">Service Coverage Area</label>
                  <input
                    type="text"
                    placeholder="e.g. Moinabad Mandal & nearby areas"
                    value={formData.serviceCoverage}
                    onChange={(e) => setFormData({ ...formData, serviceCoverage: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 uppercase mb-1">Warranty Period</label>
                  <input
                    type="text"
                    placeholder="e.g. 2 Years Manufacturer Warranty"
                    value={formData.warrantyPeriod}
                    onChange={(e) => setFormData({ ...formData, warrantyPeriod: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 uppercase mb-1">Technical Description</label>
                <textarea
                  rows="2"
                  placeholder="e.g. Includes header unit, sub-main pipeline, pressure gauge and flushing valves."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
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
                  {editingItem ? 'Save Changes' : 'Add Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

        {showProfileEdit && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-100">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <div className="flex items-center space-x-2">
                  <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200">
                    <Edit3 className="w-4 h-4 text-emerald-700" />
                  </div>
                  <h3 className="text-base font-bold text-gray-900">Update Business Profile</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowProfileEdit(false)}
                  aria-label="Close profile editor"
                  className="text-gray-400 hover:text-gray-600 text-xl font-bold"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleProfileSubmit} className="mt-4 space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-gray-700 uppercase mb-1">Company / Business Name</label>
                  <input
                    type="text"
                    required
                    value={profileForm.businessName || ''}
                    onChange={(event) => setProfileForm({ ...profileForm, businessName: event.target.value })}
                    placeholder="Enter your company or business name"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-700 uppercase mb-1">Owner Name</label>
                    <input
                      type="text"
                      required
                      value={profileForm.ownerName || ''}
                      onChange={(event) => setProfileForm({ ...profileForm, ownerName: event.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 uppercase mb-1">Mandal</label>
                    <input
                      type="text"
                      required
                      value={profileForm.mandal || ''}
                      onChange={(event) => setProfileForm({ ...profileForm, mandal: event.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 uppercase mb-1">Village / Town</label>
                  <input
                    type="text"
                    value={profileForm.village || ''}
                    onChange={(event) => setProfileForm({ ...profileForm, village: event.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 uppercase mb-1">Detailed Address</label>
                  <input
                    type="text"
                    value={profileForm.address || ''}
                    onChange={(event) => setProfileForm({ ...profileForm, address: event.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
                <div className="flex justify-end space-x-2 pt-3 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setShowProfileEdit(false)}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-semibold hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-semibold shadow-xs disabled:opacity-50"
                  >
                    {savingProfile ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        </div>
      </main>
    </div>
  );
}

export default function IrrigationVendorPage() {
  const [user, setUser] = useState(() => {
    try {
      return getCurrentUser();
    } catch (error) {
      console.error('Unable to load the irrigation vendor profile.', error);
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
    id: user?.id ? String(user.id) : (user?.mobile ? `local-${user.mobile}` : 'local-irrigation-vendor'),
    businessName: user?.businessName || '',
    ownerName: user?.fullName || user?.name || '',
    phone: user?.mobile || user?.phone || '',
    contactNumber: user?.mobile || user?.phone || '',
    mandal: user?.mandal || '',
    village: user?.village || '',
    address: user?.address || '',
  };

  const updateProfile = async (profile) => {
    if (!user?.mobile) {
      throw new Error('Mobile number is required to save profile changes.');
    }
    const res = await userApi.updateProfile(user.mobile, profile);
    const updatedUser = res?.data || { ...user, ...profile };
    setCurrentUser(updatedUser);
    setUser(updatedUser);
  };

  return (
    <IrrigationVendor
      user={user}
      vendorProfile={vendorProfile}
      onUpdateProfile={updateProfile}
    />
  );
}
