import { useState, useEffect } from 'react';
import { notificationMessageApi, vendorServiceApi, userApi } from '../../../services/api.js';
import { memoryStore } from '../../../services/dataStore.js';
import { getCurrentUser, setCurrentUser, initAuthSession, AUTH_CHANGE_EVENT } from '../../../services/authSession.js';
import { getNotificationUserKeys, isNotificationForUser } from '../../../services/notificationRecipients.js';
import {
  Warehouse, Plus, Edit, Trash2, CheckCircle2, Clock, ShoppingCart, Scale, FileText,
  MapPin, ShieldCheck, Zap, Award, Calendar, Eye, Sprout, Maximize2, Check, X, Upload
} from 'lucide-react';
const STORAGE_HERO_IMAGE = 'https://images.pexels.com/photos/39432831/pexels-photo-39432831/free-photo-of-industrial-warehouse-storage-racks-in-burlington.jpeg?auto=compress&cs=tinysrgb&w=1200';
const MARKET_IMAGE = 'https://images.pexels.com/photos/32027591/pexels-photo-32027591/free-photo-of-fresh-green-garlic-at-a-local-market-stand.jpeg?auto=compress&cs=tinysrgb&w=900';
const STORAGE_SERVICES_KEY = 'raithanna-storage-market-services';
const STORAGE_SERVICES_UPDATED_EVENT = 'raithanna-storage-market-services-updated';
const USER_STORAGE_KEY = 'raithannaUser';
const STORAGE_WEIGHT_UNITS = ['Per Kg', 'Per Bag', 'Per Quintal', 'Per Metric Ton'];
const STORAGE_RENTAL_DURATIONS = ['Per Day', 'Per Week', 'Per Month', 'Per Season', 'Per Year'];

const STORAGE_TYPES = ['Cold Storage (0-4°C)', 'Dry Godown / Warehouse', 'Grain Silo', 'Vegetable Pre-Cooling Chamber'];

function getApiItems(response) {
  if (Array.isArray(response?.data)) return response.data;
  return Array.isArray(response) ? response : [];
}

function getStorageOrderRequests(notifications) {
  const latestStatusByRequest = new Map();

  notifications
    .filter((notification) => notification.type === 'storage-order-status')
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
        console.warn('Could not read a storage order status notification.', error);
      }
    });

  return notifications
    .filter((notification) => notification.type === 'storage-order-request')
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
        console.warn('Could not read a storage order request notification.', error);
        return null;
      }
    })
    .filter(Boolean);
}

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

function readStorageServices() {
  const savedServices = memoryStore.getItem(STORAGE_SERVICES_KEY);
  if (!savedServices) return [];

  try {
    const services = JSON.parse(savedServices);
    if (!Array.isArray(services)) {
      return [];
    }
    return services;
  } catch (e) {
    return [];
  }
}

function saveStorageServices(services) {
  memoryStore.setItem(STORAGE_SERVICES_KEY, JSON.stringify(services));
  vendorServiceApi.bulkSaveServices('STORAGE', services).catch(e => console.warn('Storage sync:', e));
  window.dispatchEvent(new Event(STORAGE_SERVICES_UPDATED_EVENT));
}

const storageServiceStore = {
  async getServices(vendorProfileId, phone = '') {
    try {
      const user = getCurrentUser();
      const vid = user?.id ? String(user.id) : (vendorProfileId || '');
      const vphone = phone || user?.mobile || '';
      const res = await vendorServiceApi.getMyServices(vid, vphone, 'STORAGE');
      const items = res?.data || (Array.isArray(res) ? res : []);
      if (Array.isArray(items)) {
        const mapped = items.map((s) => {
          let extra = {};
          try {
            if (s.extraDataJson) extra = JSON.parse(s.extraDataJson);
          } catch (e) {}
          return {
            ...extra,
            ...s,
            id: s.id,
            serviceName: s.serviceName || s.title || extra.serviceName || 'Cold Storage Facility',
            serviceType: s.category || extra.serviceType || 'Cold Storage',
            storageCapacity: s.capacity || extra.storageCapacity || '5000 MT',
            availableCapacity: extra.availableCapacity || 'Available',
            storageType: s.subCategory || extra.storageType || 'Cold Storage (0-4°C)',
            rentalPrice: s.price ?? s.rate ?? extra.rentalPrice ?? 42,
            basePrice: s.price ?? s.rate ?? extra.basePrice ?? 42,
            weightUnit: s.unit || extra.weightUnit || 'Per Bag',
            rentalDuration: s.priceUnit || extra.rentalDuration || 'Per Month',
            priceOrQuotation: extra.priceOrQuotation || (s.price ? `₹${s.price} / ${s.unit || 'Per Bag'} / ${s.priceUnit || 'Per Month'}` : 'Contact for pricing'),
            buyerTargetCrops: extra.buyerTargetCrops || '',
            buyerTargetQuantity: extra.buyerTargetQuantity || '',
            buyerPriceOffered: extra.buyerPriceOffered || '',
            buyerQualityRequirements: extra.buyerQualityRequirements || '',
            description: s.description || extra.description || '',
            imageUrl: s.imageUrl || extra.imageUrl || '',
            vendorProfileId: s.vendorId || vendorProfileId,
            submissionStatus: s.status || 'Active',
          };
        });
        memoryStore.setItem(STORAGE_SERVICES_KEY, JSON.stringify(mapped));
        window.dispatchEvent(new Event(STORAGE_SERVICES_UPDATED_EVENT));
        return mapped;
      }
    } catch (e) {
      console.warn('Backend storage services fetch notice:', e.message);
    }
    return readStorageServices().filter((service) => !vendorProfileId || service.vendorProfileId === vendorProfileId || String(service.vendorId) === String(vendorProfileId));
  },
  async addService(service) {
    const user = getCurrentUser();
    const vid = user?.id ? String(user.id) : (service.vendorProfileId || '');
    const vphone = user?.mobile || service.phone || '';
    const newService = {
      ...service,
      id: service.id || `storage-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      serviceType: 'STORAGE',
      title: service.serviceName,
      serviceName: service.serviceName,
      category: service.serviceType || 'Cold Storage',
      subCategory: service.storageType || '',
      capacity: service.storageCapacity || '',
      price: Number(service.rentalPrice || service.basePrice || 0),
      rate: Number(service.rentalPrice || service.basePrice || 0),
      unit: service.weightUnit || 'Per Bag',
      priceUnit: service.rentalDuration || 'Per Month',
      description: service.description || '',
      imageUrl: service.imageUrl || '',
      vendorId: vid,
      vendorPhone: vphone,
      contactNumber: vphone,
      vendorName: user?.fullName || service.businessName || 'Storage Vendor',
      location: service.location || '',
      extraDataJson: JSON.stringify(service),
    };
    try {
      const res = await vendorServiceApi.createService(newService);
      if (res?.data) {
        saveStorageServices([...readStorageServices(), res.data]);
        return res.data;
      }
    } catch (e) {
      console.warn('Backend add storage service notice:', e.message);
    }
    saveStorageServices([...readStorageServices(), newService]);
    return newService;
  },
  async updateService(id, updates) {
    const user = getCurrentUser();
    const vid = user?.id ? String(user.id) : (updates.vendorProfileId || '');
    const vphone = user?.mobile || updates.phone || '';
    const payload = {
      ...updates,
      id,
      serviceType: 'STORAGE',
      title: updates.serviceName || updates.title,
      serviceName: updates.serviceName,
      category: updates.serviceType,
      subCategory: updates.storageType,
      capacity: updates.storageCapacity,
      price: updates.rentalPrice || updates.basePrice ? Number(updates.rentalPrice || updates.basePrice) : undefined,
      rate: updates.rentalPrice || updates.basePrice ? Number(updates.rentalPrice || updates.basePrice) : undefined,
      unit: updates.weightUnit,
      priceUnit: updates.rentalDuration,
      description: updates.description,
      imageUrl: updates.imageUrl,
      vendorId: vid,
      vendorPhone: vphone,
      contactNumber: vphone,
      status: updates.submissionStatus || updates.status || 'Active',
      extraDataJson: JSON.stringify(updates),
    };
    try {
      const res = await vendorServiceApi.updateService(id, payload);
      if (res?.data) {
        const services = readStorageServices();
        const index = services.findIndex((s) => s.id === id);
        if (index !== -1) {
          services[index] = { ...services[index], ...res.data };
          saveStorageServices(services);
        }
        return res.data;
      }
    } catch (e) {
      console.warn('Backend update storage service notice:', e.message);
    }
    const services = readStorageServices();
    const index = services.findIndex((service) => service.id === id);
    if (index === -1) throw new Error('Storage listing was not found.');
    services[index] = { ...services[index], ...updates };
    saveStorageServices(services);
    return services[index];
  },
  async deleteService(id) {
    try {
      await vendorServiceApi.deleteService(id);
    } catch (e) {
      console.warn('Backend delete storage service notice:', e.message);
    }
    const services = readStorageServices();
    const nextServices = services.filter((service) => service.id !== id);
    saveStorageServices(nextServices);
  },
};

export function StorageMarketVendor({ user, vendorProfile, requests = [], onUpdateRequestStatus }) {
  const [activeTab, setActiveTab] = useState('storage');
  const [services, setServices] = useState([]);
  const [selectedServiceIds, setSelectedServiceIds] = useState([]);
  const [loading, setLoading] = useState(Boolean(vendorProfile?.id));
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [modalMode, setModalMode] = useState('storage'); // 'storage' or 'buyer'
  const [requestFilter, setRequestFilter] = useState('ALL');
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [notesRequest, setNotesRequest] = useState(null);
  const [vendorNote, setVendorNote] = useState('');
  const [quotationAmount, setQuotationAmount] = useState('');
  const [storageOrderRequests, setStorageOrderRequests] = useState([]);
  const [storageOrderError, setStorageOrderError] = useState('');
  const [updatingStorageRequestId, setUpdatingStorageRequestId] = useState(null);
  const [submitToast, setSubmitToast] = useState(null);

  const [formData, setFormData] = useState({
    serviceName: '',
    serviceType: 'Cold Storage',
    storageCapacity: '5000 Metric Tons',
    availableCapacity: '1800 MT Available',
    storageType: 'Cold Storage (0-4°C)',
    buyerTargetCrops: 'Chilli, Potato, Pulses',
    priceOrQuotation: '₹42 / Per Bag / Per Month',
    rentalPrice: 42,
    weightUnit: 'Per Bag',
    rentalDuration: 'Per Month',
    basePrice: 42,
    buyerTargetQuantity: '100 MT',
    buyerPriceOffered: '₹2,320 per quintal (MSP Grade A)',
    buyerQualityRequirements: 'Moisture < 14%, foreign matter < 2%',
    description: '',
  });

  const refreshServices = () => {
    storageServiceStore.getServices(vendorProfile?.id, vendorProfile?.phone)
      .then((data) => setServices(data))
      .catch((err) => console.error('Error loading storage & marketing services:', err));
  };

  useEffect(() => {
    if (!submitToast) return undefined;
    const timeout = window.setTimeout(() => setSubmitToast(null), 4500);
    return () => window.clearTimeout(timeout);
  }, [submitToast]);

  useEffect(() => {
    let active = true;
    storageServiceStore.getServices(vendorProfile?.id, vendorProfile?.phone)
      .then((data) => {
        if (active) {
          setServices(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error('Error loading storage & marketing services:', err);
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [vendorProfile?.id, vendorProfile?.phone]);

  useEffect(() => {
    let active = true;

    const refreshStorageOrderRequests = async () => {
      const notificationKeys = getNotificationUserKeys(user);
      if (notificationKeys.length === 0) {
        if (active) setStorageOrderRequests([]);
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
          setStorageOrderRequests(getStorageOrderRequests([...notificationsById.values()]));
          setStorageOrderError('');
        }
      } catch (error) {
        console.error('Could not load storage order requests.', error);
        if (active) setStorageOrderError('Storage booking requests could not be loaded. Please try again.');
      }
    };

    refreshStorageOrderRequests();
    window.addEventListener('raithanna-notifications-updated', refreshStorageOrderRequests);
    const refreshInterval = window.setInterval(refreshStorageOrderRequests, 5000);
    return () => {
      active = false;
      window.clearInterval(refreshInterval);
      window.removeEventListener('raithanna-notifications-updated', refreshStorageOrderRequests);
    };
  }, [user]);

  const openAddModal = (mode = 'storage') => {
    setModalMode(mode);
    setEditingItem(null);
    setFormData({
      serviceName: mode === 'storage' ? 'Scientific Temperature Controlled Cold Storage' : 'Direct Paddy & Grain Procurement',
      serviceType: mode === 'storage' ? 'Cold Storage' : 'Direct Crop Buyer',
      storageCapacity: '5000 Metric Tons',
      availableCapacity: '1800 MT Available',
      storageType: 'Cold Storage (0-4°C)',
      buyerTargetCrops: mode === 'storage' ? 'Chilli, Turmeric, Pulses' : 'Paddy, Maize, Cotton',
      priceOrQuotation: mode === 'storage' ? '₹42 / Per Bag / Per Month' : 'MSP Grade A (₹2,320/Q)',
      rentalPrice: mode === 'storage' ? 42 : '',
      weightUnit: 'Per Bag',
      rentalDuration: 'Per Month',
      basePrice: mode === 'storage' ? 42 : 2320,
      buyerTargetQuantity: '500 Metric Tons',
      buyerPriceOffered: 'MSP ₹2,320 per quintal',
      buyerQualityRequirements: 'Moisture < 14%, no black grains',
      description: '',
    });
    setShowModal(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    const isBuy = item.serviceType?.toLowerCase().includes('buyer') || item.buyerPriceOffered;
    setModalMode(isBuy ? 'buyer' : 'storage');
    setFormData({
      serviceName: item.serviceName || '',
      serviceType: item.serviceType || 'Cold Storage',
      storageCapacity: item.storageCapacity || '',
      availableCapacity: item.availableCapacity || '',
      storageType: item.storageType || 'Dry Godown',
      buyerTargetCrops: item.buyerTargetCrops || '',
      priceOrQuotation: item.priceOrQuotation || '',
      rentalPrice: item.rentalPrice || item.basePrice || '',
      weightUnit: item.weightUnit || 'Per Bag',
      rentalDuration: item.rentalDuration || 'Per Month',
      basePrice: item.basePrice || '',
      buyerTargetQuantity: item.buyerTargetQuantity || '',
      buyerPriceOffered: item.buyerPriceOffered || '',
      buyerQualityRequirements: item.buyerQualityRequirements || '',
      description: item.description || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const computedPrice = modalMode === 'storage' && formData.rentalPrice
        ? `₹${formData.rentalPrice} / ${formData.weightUnit} / ${formData.rentalDuration}`
        : formData.priceOrQuotation;

      const payload = {
        ...formData,
        priceOrQuotation: computedPrice,
        vendorProfileId: vendorProfile?.id,
        businessName: vendorProfile?.businessName || '',
        location:
          [vendorProfile?.village, vendorProfile?.mandal, vendorProfile?.address]
            .filter(Boolean)
            .join(', ') || 'Location not provided',
        phone: vendorProfile?.phone || '',
        serviceCategory: 'STORAGE_MARKETING',
        basePrice: formData.rentalPrice ? Number(formData.rentalPrice) : (formData.basePrice ? Number(formData.basePrice) : null),
        rentalPrice: formData.rentalPrice ? Number(formData.rentalPrice) : null,
      };

      if (editingItem) {
        await storageServiceStore.updateService(editingItem.id, payload);
      } else {
        await storageServiceStore.addService(payload);
      }
      setShowModal(false);
      refreshServices();
    } catch (err) {
      alert('Error saving storage/market service: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this listing?')) {
      try {
        await storageServiceStore.deleteService(id);
        refreshServices();
      } catch (err) {
        alert('Delete failed: ' + err.message);
      }
    }
  };

  const selectedServices = services.filter((service) => selectedServiceIds.includes(service.id));

  const handleSubmitSelected = async () => {
    if (!selectedServices.length) return;

    try {
      const submittedServices = await Promise.all(
        selectedServices.map((service) =>
          storageServiceStore.updateService(service.id, { ...service, submissionStatus: 'Submitted' })
        )
      );
      const submittedById = new Map(
        selectedServices.map((service, index) => [String(service.id), submittedServices[index]]),
      );
      setServices((current) => current.map((service) => {
        const submitted = submittedById.get(String(service.id));
        return submitted
          ? { ...service, ...submitted, submissionStatus: 'Submitted' }
          : service;
      }));
      setSelectedServiceIds([]);
      setSubmitToast({
        message: `${submittedServices.length} listing(s) submitted successfully.`,
        type: 'success',
      });
    } catch (error) {
      console.error('Error submitting storage listings:', error);
      setSubmitToast({
        message: `Could not submit the selected listings: ${error.message}`,
        type: 'error',
      });
    }
  };

  const filteredRequests = requests.filter(
    (request) => requestFilter === 'ALL' || request.status?.toUpperCase() === requestFilter
  );
  const filteredStorageOrderRequests = storageOrderRequests.filter((request) => {
    if (requestFilter === 'ALL') return true;
    const status = String(request.status || 'Pending').toUpperCase();
    return requestFilter === 'DECLINED' ? status === 'REJECTED' : status === requestFilter;
  });

  const updateStorageOrderStatus = async (requestId, status) => {
    const request = storageOrderRequests.find((item) => String(item.id) === String(requestId));
    if (!request || !['Accepted', 'Rejected'].includes(status)) return;
    if (String(request.status || 'Pending').toLowerCase() !== 'pending') return;

    const farmerRecipientId = String(
      request.buyerNotificationId || request.farmerPhone || request.buyerId || '',
    ).trim();
    const vendorRecipientId = String(
      request.vendorRecipientId || vendorProfile?.id || user?.id || user?.mobile || '',
    ).trim();
    if (!farmerRecipientId || !vendorRecipientId) {
      setStorageOrderError('Could not identify the farmer or storage provider account for this request.');
      return;
    }

    const updatedAt = new Date().toISOString();
    const productName = request.productName || request.serviceName || 'storage service';
    const vendorName = vendorProfile?.businessName || user?.businessName || user?.fullName || 'The storage provider';

    setUpdatingStorageRequestId(requestId);
    setStorageOrderError('');
    try {
      await notificationMessageApi.createNotification({
        userId: vendorRecipientId,
        userRole: 'Vendor',
        title: `Storage order request ${status.toLowerCase()}`,
        message: JSON.stringify({
          requestId: request.requestId || request.id,
          productName,
          status,
          updatedAt,
        }),
        type: 'storage-order-status',
        isRead: false,
      });

      setStorageOrderRequests((current) => current.map((item) => (
        String(item.id) === String(requestId) ? { ...item, status } : item
      )));
      window.dispatchEvent(new Event('raithanna-notifications-updated'));
    } catch (error) {
      console.error('Could not save the storage order request status.', error);
      setStorageOrderError('The request status could not be saved. Please try again.');
      setUpdatingStorageRequestId(null);
      return;
    }

    try {
      const responseVerb = status.toLowerCase() === 'rejected' ? 'rejected' : 'accepted';
      await notificationMessageApi.createNotification({
        userId: farmerRecipientId,
        userRole: request.buyerRole || 'Farmer',
        title: `Your storage order was ${responseVerb}`,
        message: `${vendorName} ${responseVerb} your request for ${productName}.`,
        type: 'storage-order-response',
        isRead: false,
      });
      window.dispatchEvent(new Event('raithanna-notifications-updated'));
    } catch (error) {
      console.error('The storage request was updated, but the farmer could not be notified.', error);
      setStorageOrderError('The request was updated, but the farmer notification could not be sent.');
    } finally {
      setUpdatingStorageRequestId(null);
    }
  };

  const openRequestNotes = (request, targetStatus = null) => {
    setNotesRequest({ request, targetStatus });
    setVendorNote(request.vendorNotes || '');
    setQuotationAmount(request.quotationAmount || '');
  };

  const saveRequestNotes = () => {
    if (!notesRequest) return;
    onUpdateRequestStatus?.(notesRequest.request.id, {
      status: notesRequest.targetStatus || notesRequest.request.status,
      vendorNotes: vendorNote,
      quotationAmount: quotationAmount ? Number(quotationAmount) : null,
    });
    setNotesRequest(null);
  };

  const acceptRequest = (request) => {
    onUpdateRequestStatus?.(request.id, {
      status: 'Accepted',
      vendorNotes: 'Accepted by vendor. Will coordinate with farmer.',
    });
  };

  const declineRequest = (request) => {
    if (!window.confirm('Are you sure you want to decline this farmer request?')) return;
    onUpdateRequestStatus?.(request.id, {
      status: 'Declined',
      vendorNotes: 'Declined due to scheduling or capacity limitations.',
    });
  };

  // Stats
  const storageItems = services.filter((s) => !s.buyerPriceOffered && !s.serviceType?.toLowerCase().includes('buyer'));
  const buyerItems = services.filter((s) => s.buyerPriceOffered || s.serviceType?.toLowerCase().includes('buyer'));
  const farmerEnquiries = requests.filter((r) => r.status === 'Pending').length +
    storageOrderRequests.filter((request) => String(request.status || 'Pending').toLowerCase() === 'pending').length;
  const procurementRequests = requests.filter((r) => r.status === 'Accepted').length;
  const completedTransactions = requests.filter((r) => r.status === 'Completed').length;

  return (
    <div className="flex min-h-screen flex-col justify-between bg-slate-50 font-sans text-gray-800">
      <main className="mx-auto w-full max-w-7xl grow space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <section className="rounded-3xl border border-gray-200/80 bg-white p-6 shadow-sm sm:p-10">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-4">
          <div className="space-y-5 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="block min-w-0 max-w-full break-words text-sm font-bold tracking-wide text-emerald-700 sm:text-base">
                {vendorProfile?.businessName || 'Company name not set'}
              </span>
              <span className="text-xs text-gray-400">• Verified Partner</span>
            </div>

            <div className="flex flex-wrap items-start gap-3">
              <h1 className="min-w-0 flex-1 text-3xl font-extrabold leading-tight tracking-tight text-gray-900 sm:text-4xl lg:text-5xl">
                {vendorProfile?.ownerName || vendorProfile?.businessName || 'Add your company name'}
              </h1>
            </div>

            <p className="max-w-xl text-sm leading-relaxed text-gray-600 sm:text-base">
              Organization: <span className="font-semibold text-gray-900">{vendorProfile?.businessName || 'Not set yet'}</span>
              {' • '}Operating in <span className="font-semibold text-gray-900">{vendorProfile?.mandal || 'your area'}</span>
              {' '}and serving local farmers.
            </p>

            <div className="grid grid-cols-2 gap-2 pt-2 sm:grid-cols-4">
              <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2 text-xs font-semibold text-emerald-900">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                <span className="truncate">Verified Partner</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2 text-xs font-semibold text-emerald-900">
                <MapPin className="h-4 w-4 shrink-0 text-emerald-600" />
                <span className="truncate">{vendorProfile?.mandal || 'Mandal'}</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2 text-xs font-semibold text-emerald-900">
                <Zap className="h-4 w-4 shrink-0 text-emerald-600" />
                <span className="truncate">Active Services</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2 text-xs font-semibold text-emerald-900">
                <Award className="h-4 w-4 shrink-0 text-emerald-600" />
                <span className="truncate">Direct Requests</span>
              </div>
            </div>
          </div>

          <div className="hidden lg:col-span-1 lg:block" aria-hidden="true" />
          <div className="group relative h-64 overflow-hidden rounded-2xl border border-gray-100 shadow-lg sm:h-72 sm:rounded-3xl lg:col-span-5">
            <img
              src={STORAGE_HERO_IMAGE}
              alt="Warehouse storage facility"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              onError={(event) => {
                event.currentTarget.onerror = null;
                event.currentTarget.src = MARKET_IMAGE;
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/70 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 text-white">
              <span className="rounded-md border border-white/30 bg-white/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-xs">
                Storage Providers
              </span>
              <p className="mt-1 text-xs font-semibold text-emerald-100">
                Direct Farmer Services in {vendorProfile?.mandal || 'Telangana'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Stats for Storage & Market Vendors */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard title="Total Uploads" value={storageItems.length + buyerItems.length} subtitle="Storage and buyer uploads" icon={Warehouse} color="emerald" />
        <StatCard title="Requests" value={requests.length} subtitle="All farmer requests" icon={Clock} color="amber" />
        <StatCard title="Accepted" value={procurementRequests} subtitle="Accepted purchase orders" icon={Scale} color="blue" />
        <StatCard title="Completed" value={completedTransactions} subtitle="Fulfilled transactions" icon={CheckCircle2} color="green" />
      </div>

      {/* Tabs */}
      <div className="flex items-center justify-between border-b border-gray-200 pb-3">
        <div className="flex space-x-2">
          <button
            onClick={() => setActiveTab('storage')}
            className={`flex items-center px-4 py-2 text-sm font-bold rounded-lg transition-all ${
              activeTab === 'storage'
                ? 'bg-emerald-800 text-white shadow-xs'
                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            <Warehouse className="w-4 h-4 mr-2 text-emerald-400" />
            Warehouses & Buyers ({services.length})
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
            Storage & Sale Requests ({requests.length + storageOrderRequests.length})
            {farmerEnquiries > 0 && (
              <span className="ml-2 px-2 py-0.5 text-xs bg-amber-400 text-amber-950 font-bold rounded-full">
                {farmerEnquiries} new
              </span>
            )}
          </button>
        </div>

        {activeTab === 'storage' && (
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={handleSubmitSelected}
              disabled={selectedServiceIds.length === 0}
              className="flex items-center rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300"
            >
              Submit Selected
            </button>
            <button
              type="button"
              onClick={() => openAddModal('storage')}
              className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center shadow-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add Warehouse
            </button>
          </div>
        )}
      </div>

      {/* Services Grid */}
      {activeTab === 'storage' && (
        <div>
          {loading ? (
            <div className="p-12 text-center text-gray-400">Loading listings...</div>
          ) : services.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 shadow-xs">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-3">
                <Warehouse className="w-8 h-8 text-emerald-600" />
              </div>
              <h4 className="text-base font-bold text-gray-800">No Storage or Buyer Offers Listed</h4>
              <p className="text-sm text-gray-500 max-w-md mx-auto mt-1">
                List warehouse storage space or specify crops you are procuring directly from farmers at mandi/MSP rates.
              </p>
              <div className="mt-4 flex justify-center">
                <button
                  type="button"
                  onClick={() => openAddModal('storage')}
                  className="px-4 py-2 bg-emerald-700 text-white rounded-lg text-sm font-semibold inline-flex items-center"
                >
                  <Plus className="w-4 h-4 mr-1" /> Add Warehouse
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {services.map((item) => {
                const isBuyer = item.serviceType?.toLowerCase().includes('buyer') || item.buyerPriceOffered;
                const isSubmitted = String(item.submissionStatus || '').toLowerCase() === 'submitted';
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      {/* Visual Image Banner */}
                      <div className="h-36 w-full bg-slate-100 relative overflow-hidden">
                        <img
                          src={item.imageUrl || (isBuyer ? MARKET_IMAGE : STORAGE_HERO_IMAGE)}
                          alt={item.serviceName}
                          className="w-full h-full object-cover"
                          onError={(event) => {
                            event.currentTarget.onerror = null;
                            event.currentTarget.src = isBuyer ? STORAGE_HERO_IMAGE : MARKET_IMAGE;
                          }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
                        <div className="absolute top-2.5 left-2.5">
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold flex items-center shadow-xs ${
                            isBuyer
                              ? 'bg-purple-100 text-purple-900 border border-purple-200'
                              : 'bg-white/95 text-emerald-900'
                          }`}>
                            {isBuyer ? (
                              <><ShoppingCart className="w-3 h-3 mr-1 text-purple-700" /> Direct Crop Buyer</>
                            ) : (
                              <><Warehouse className="w-3 h-3 mr-1 text-emerald-700" /> Warehouse Storage</>
                            )}
                          </span>
                        </div>
                        <div className="absolute top-2.5 right-2.5">
                          <span className="flex items-center text-xs font-semibold text-white bg-black/60 backdrop-blur-xs px-2.5 py-0.5 rounded-full">
                            <Scale className="w-3.5 h-3.5 mr-1 text-emerald-400" />
                            {isBuyer ? item.buyerTargetQuantity || 'Bulk Buying' : item.availableCapacity || 'Available'}
                          </span>
                        </div>
                        <div className="absolute bottom-2 left-3 text-white">
                          <p className="text-xs font-medium text-emerald-200">{isBuyer ? 'Guaranteed Mandi & MSP Procurement' : 'Preservation & Cold Chain Facility'}</p>
                        </div>
                      </div>

                      <div className="p-4 space-y-3">
                        <h4 className="text-base font-bold text-gray-900 leading-snug">
                          {item.serviceName}
                        </h4>

                        {/* Price Card */}
                        <div className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                          isBuyer ? 'bg-purple-50/70 border-purple-100' : 'bg-emerald-50/70 border-emerald-100'
                        }`}>
                          <div>
                            <span className="text-gray-500 block">{isBuyer ? 'Procurement Price' : 'Storage Rent'}</span>
                            <span className={`text-base font-extrabold ${isBuyer ? 'text-purple-900' : 'text-emerald-800'}`}>
                              {isBuyer ? item.buyerPriceOffered || 'MSP Based' : (item.basePrice ? `₹${item.basePrice} / bag / mo` : item.priceOrQuotation)}
                            </span>
                          </div>
                          <span className={`font-semibold px-2 py-1 rounded-md border ${
                            isBuyer ? 'bg-white text-purple-800 border-purple-200' : 'bg-white text-emerald-800 border-emerald-200'
                          }`}>
                            {isBuyer ? 'Direct Mandi Payment' : 'Scientific Godown'}
                          </span>
                        </div>

                        {/* Specs */}
                        <div className="space-y-1 text-xs text-gray-600">
                          {isBuyer ? (
                            <>
                              {item.buyerTargetCrops && (
                                <div>
                                  <strong>Crops Purchased:</strong> {item.buyerTargetCrops}
                                </div>
                              )}
                              {item.buyerQualityRequirements && (
                                <div className="text-gray-500">
                                  <strong>Quality Criteria:</strong> {item.buyerQualityRequirements}
                                </div>
                              )}
                            </>
                          ) : (
                            <>
                              {item.storageType && (
                                <div>
                                  <strong>Storage Facility:</strong> {item.storageType}
                                </div>
                              )}
                              {item.buyerTargetCrops && (
                                <div>
                                  <strong>Suitable Crops:</strong> {item.buyerTargetCrops}
                                </div>
                              )}
                              {item.storageCapacity && (
                                <div className="text-gray-500">
                                  <strong>Total Capacity:</strong> {item.storageCapacity}
                                </div>
                              )}
                            </>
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
                      <span className="text-xs font-semibold text-emerald-700">
                        {item.submissionStatus || (isBuyer ? 'Accepting Farmer Harvests' : 'Open for Deposit')}
                      </span>
                      <div className="flex items-center space-x-1">
                        {!isSubmitted && (
                          <>
                            <label className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-1 text-xs text-gray-600 hover:bg-white">
                              <input
                                type="checkbox"
                                checked={selectedServiceIds.includes(item.id)}
                                onChange={(event) =>
                                  setSelectedServiceIds((current) =>
                                    event.target.checked
                                      ? [...current, item.id]
                                      : current.filter((id) => id !== item.id)
                                  )
                                }
                                aria-label={`Select ${item.serviceName} for submission`}
                                className="h-4 w-4 accent-emerald-700"
                              />
                              Select
                            </label>
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="p-1.5 text-gray-600 hover:text-emerald-700 hover:bg-white rounded transition-colors"
                              title="Edit Listing"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-white rounded transition-colors"
                          title="Delete Listing"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Requests */}
      {activeTab === 'requests' && (
        <div className="space-y-4">
          {storageOrderError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {storageOrderError}
            </p>
          )}
          {filteredStorageOrderRequests.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-sm font-bold text-gray-800">Storage Booking Orders</h3>
              {filteredStorageOrderRequests.map((request) => {
                const status = request.status || 'Pending';
                const isPending = status.toLowerCase() === 'pending';
                return (
                  <article key={request.id} className="rounded-xl border border-emerald-100 bg-white p-5 shadow-xs">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-gray-900">{request.farmerName || 'Farmer request'}</span>
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            isPending
                              ? 'bg-amber-100 text-amber-800'
                              : status === 'Accepted'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                          }`}>
                            {status}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-gray-700">{request.productName || request.serviceName}</p>
                        <p className="text-xs text-gray-600">
                          {request.quantity} {request.unit || 'unit'} · {request.location || 'Location not provided'}
                          {request.date ? ` · Needed by ${request.date}` : ''}
                        </p>
                        {request.description && <p className="text-xs text-gray-600">{request.description}</p>}
                      </div>
                      {isPending && (
                        <div className="flex shrink-0 gap-2">
                          <button
                            type="button"
                            onClick={() => updateStorageOrderStatus(request.id, 'Accepted')}
                            disabled={String(updatingStorageRequestId) === String(request.id)}
                            className="rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => updateStorageOrderStatus(request.id, 'Rejected')}
                            disabled={String(updatingStorageRequestId) === String(request.id)}
                            className="rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </section>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
            <div className="flex flex-wrap gap-2">
              {['ALL', 'PENDING', 'ACCEPTED', 'COMPLETED', 'DECLINED'].map((status) => {
                const count = status === 'ALL'
                  ? requests.length + storageOrderRequests.length
                  : requests.filter((request) => request.status?.toUpperCase() === status).length +
                    storageOrderRequests.filter((request) => {
                      const requestStatus = String(request.status || 'Pending').toUpperCase();
                      return status === 'DECLINED'
                        ? requestStatus === 'REJECTED'
                        : requestStatus === status;
                    }).length;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setRequestFilter(status)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                      requestFilter === status
                        ? 'bg-emerald-800 text-white shadow-xs'
                        : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {status} ({count})
                  </button>
                );
              })}
            </div>
            <span className="text-xs font-medium text-gray-500">
              Showing {filteredRequests.length} requests
            </span>
          </div>

          {filteredRequests.length === 0 && filteredStorageOrderRequests.length === 0 ? (
            <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center shadow-xs">
              <Clock className="mx-auto mb-3 h-12 w-12 text-gray-300" />
              <h4 className="text-base font-bold text-gray-700">No Requests Found</h4>
              <p className="mx-auto mt-1 max-w-md text-sm text-gray-400">
                No storage bookings or crop sale inquiries right now.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredRequests.map((request) => {
                const status = request.status || 'Pending';
                const isPending = status === 'Pending';
                const isAccepted = status === 'Accepted';
                return (
                  <article
                    key={request.id}
                    className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs transition-all hover:border-emerald-300 hover:shadow-md"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-gray-100 px-2.5 py-0.5 font-mono text-xs font-bold text-gray-700">
                            REQ-{String(request.id).padStart(6, '0')}
                          </span>
                          <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                            isPending
                              ? 'border-amber-200 bg-amber-100 text-amber-800'
                              : isAccepted
                              ? 'border-blue-200 bg-blue-100 text-blue-800'
                              : status === 'Completed'
                              ? 'border-emerald-200 bg-emerald-100 text-emerald-800'
                              : 'border-red-200 bg-red-100 text-red-800'
                          }`}>
                            {status}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-lg font-bold text-gray-900">
                            {request.farmerName || 'Farmer'}
                          </h3>
                          <p className="mt-0.5 text-xs font-semibold text-emerald-800">
                            Required Service: <span className="underline decoration-emerald-400">{request.requiredService || 'Storage / crop procurement'}</span>
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-gray-600 sm:grid-cols-4">
                          <div className="flex items-center">
                            <Sprout className="mr-1.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span><strong>Crop:</strong> {request.cropName || '—'}</span>
                          </div>
                          <div className="flex items-center">
                            <Maximize2 className="mr-1.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span><strong>Land:</strong> {request.landSize || '—'} Acres</span>
                          </div>
                          <div className="flex items-center">
                            <MapPin className="mr-1.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span><strong>Location:</strong> {request.farmerLocation || request.mandal || '—'}</span>
                          </div>
                          <div className="flex items-center">
                            <Calendar className="mr-1.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span><strong>Needed By:</strong> {request.requiredDate || 'Next 7 Days'}</span>
                          </div>
                        </div>

                        {(request.vendorNotes || request.quotationAmount) && (
                          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs">
                            {request.vendorNotes && <span className="mr-2 text-gray-700">{request.vendorNotes}</span>}
                            {request.quotationAmount && (
                              <span className="font-bold text-emerald-800">
                                Quotation: ₹{Number(request.quotationAmount).toLocaleString('en-IN')}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-col items-stretch gap-2 border-t border-gray-100 pt-3 lg:items-end lg:border-0 lg:pt-0">
                        {isPending && (
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => acceptRequest(request)}
                              className="inline-flex items-center rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-800"
                            >
                              <Check className="mr-1 h-3.5 w-3.5" />
                              Accept Request
                            </button>
                            <button
                              type="button"
                              onClick={() => declineRequest(request)}
                              className="inline-flex items-center rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
                            >
                              <X className="mr-1 h-3.5 w-3.5" />
                              Decline
                            </button>
                          </div>
                        )}
                        {isAccepted && (
                          <button
                            type="button"
                            onClick={() => openRequestNotes(request, 'Completed')}
                            className="inline-flex items-center justify-center rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-800"
                          >
                            <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                            Mark Completed
                          </button>
                        )}
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => openRequestNotes(request)}
                            className="rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs text-gray-700 transition-colors hover:bg-gray-50"
                          >
                            Add Note / Quote
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedRequest(request)}
                            className="inline-flex items-center rounded-lg border border-emerald-200 px-2.5 py-1 text-xs text-emerald-800 transition-colors hover:bg-emerald-50"
                          >
                            <Eye className="mr-1 h-3 w-3" />
                            Details
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-base font-bold text-gray-900">
                Farmer Request REQ-{String(selectedRequest.id).padStart(6, '0')}
              </h3>
              <button type="button" onClick={() => setSelectedRequest(null)} aria-label="Close request details" className="p-1 text-gray-400 hover:text-gray-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs text-gray-700">
              <p><span className="font-medium text-gray-500">Farmer Name:</span> <strong>{selectedRequest.farmerName || 'Farmer'}</strong></p>
              <p><span className="font-medium text-gray-500">Crop &amp; Land Size:</span> {selectedRequest.cropName || '—'} ({selectedRequest.landSize || '—'} Acres)</p>
              <p><span className="font-medium text-gray-500">Required Service:</span> {selectedRequest.requiredService || 'Storage / crop procurement'}</p>
              <p><span className="font-medium text-gray-500">Location:</span> {selectedRequest.farmerLocation || selectedRequest.mandal || '—'}</p>
              <p><span className="font-medium text-gray-500">Request Date:</span> {selectedRequest.requestDate || 'Today'}</p>
              <p><span className="font-medium text-gray-500">Needed By:</span> {selectedRequest.requiredDate || 'Next 7 Days'}</p>
              <p><span className="font-medium text-gray-500">Status:</span> {selectedRequest.status || 'Pending'}</p>
              {selectedRequest.quotationAmount && (
                <p><span className="font-medium text-gray-500">Quoted Price:</span> ₹{Number(selectedRequest.quotationAmount).toLocaleString('en-IN')}</p>
              )}
              {selectedRequest.vendorNotes && (
                <div>
                  <span className="mb-1 block font-medium text-gray-500">Notes / Instructions:</span>
                  <p className="rounded-lg border border-gray-200 bg-gray-50 p-2.5 leading-relaxed text-gray-800">{selectedRequest.vendorNotes}</p>
                </div>
              )}
            </div>
            <div className="mt-5 flex justify-end">
              <button type="button" onClick={() => setSelectedRequest(null)} className="rounded-lg bg-gray-100 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-200">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {notesRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-base font-bold text-gray-900">
                {notesRequest.targetStatus === 'Completed' ? 'Mark Request as Completed' : 'Add Vendor Note & Quotation'}
              </h3>
              <button type="button" onClick={() => setNotesRequest(null)} aria-label="Close request note form" className="p-1 text-gray-400 hover:text-gray-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <label className="block text-xs font-semibold uppercase text-gray-700">
                Quotation Amount (₹)
                <input
                  type="number"
                  min="0"
                  value={quotationAmount}
                  onChange={(event) => setQuotationAmount(event.target.value)}
                  placeholder="e.g. 1500"
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </label>
              <label className="block text-xs font-semibold uppercase text-gray-700">
                Vendor Notes / Update
                <textarea
                  rows="3"
                  value={vendorNote}
                  onChange={(event) => setVendorNote(event.target.value)}
                  placeholder="Add a note or update for this request"
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setNotesRequest(null)} className="rounded-lg border border-gray-300 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                Cancel
              </button>
              <button type="button" onClick={saveRequestNotes} className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-800">
                Save &amp; Update
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900">
                {editingItem ? 'Edit Listing' : modalMode === 'storage' ? 'Add Warehouse / Cold Storage' : 'Add Direct Crop Buyer Offer'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 text-xl font-bold">×</button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 uppercase mb-1">
                  {modalMode === 'storage' ? 'Warehouse / Facility Name *' : 'Buyer Listing Name *'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={modalMode === 'storage' ? 'e.g. Sri Balaji Modern Cold Storage & Dry Godown' : 'e.g. Direct Paddy & Grain Procurement'}
                  value={formData.serviceName}
                  onChange={(e) => setFormData({ ...formData, serviceName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              {modalMode === 'storage' ? (
                <>
                  <div>
                    <label className="block font-semibold text-gray-700 uppercase mb-1">Storage Type</label>
                    <select
                      value={formData.storageType}
                      onChange={(e) => setFormData({ ...formData, storageType: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    >
                      {STORAGE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>

                  {/* Flexible Rental Pricing Section */}
                  <div className="bg-emerald-50/60 p-3.5 rounded-xl border border-emerald-200">
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-xs font-bold text-emerald-900 uppercase tracking-wider">
                        Flexible Rental Pricing Structure
                      </label>
                      <span className="text-[11px] text-emerald-700 font-medium">Customizable rates</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Price (₹) *</label>
                        <input
                          type="number"
                          required
                          min="0"
                          step="0.01"
                          placeholder="e.g. 42"
                          value={formData.rentalPrice}
                          onChange={(e) => setFormData({ ...formData, rentalPrice: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Weight Unit *</label>
                        <select
                          value={formData.weightUnit}
                          onChange={(e) => setFormData({ ...formData, weightUnit: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                        >
                          {STORAGE_WEIGHT_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Rental Duration *</label>
                        <select
                          value={formData.rentalDuration}
                          onChange={(e) => setFormData({ ...formData, rentalDuration: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                        >
                          {STORAGE_RENTAL_DURATIONS.map((d) => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </div>
                    </div>
                    {formData.rentalPrice && (
                      <div className="mt-2 text-xs font-semibold text-emerald-800 bg-white/80 px-2.5 py-1.5 rounded-md border border-emerald-200 inline-block">
                        Effective Pricing: ₹{formData.rentalPrice} / {formData.weightUnit} / {formData.rentalDuration}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-gray-700 uppercase mb-1">Total Capacity</label>
                      <input
                        type="text"
                        placeholder="e.g. 5,000 Metric Tons"
                        value={formData.storageCapacity}
                        onChange={(e) => setFormData({ ...formData, storageCapacity: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 uppercase mb-1">Available Capacity Now</label>
                      <input
                        type="text"
                        placeholder="e.g. 1,800 MT Available"
                        value={formData.availableCapacity}
                        onChange={(e) => setFormData({ ...formData, availableCapacity: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 uppercase mb-1">Crops Suitable for Storage</label>
                    <input
                      type="text"
                      placeholder="e.g. Chilli, Turmeric, Pulses, Grains, Potatoes"
                      value={formData.buyerTargetCrops}
                      onChange={(e) => setFormData({ ...formData, buyerTargetCrops: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-gray-700 uppercase mb-1">Target Crop Purchased *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Paddy (Rice) / Cotton"
                        value={formData.buyerTargetCrops}
                        onChange={(e) => setFormData({ ...formData, buyerTargetCrops: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 uppercase mb-1">Target Quantity</label>
                      <input
                        type="text"
                        placeholder="e.g. 500 Metric Tons"
                        value={formData.buyerTargetQuantity}
                        onChange={(e) => setFormData({ ...formData, buyerTargetQuantity: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 uppercase mb-1">Expected Price / Quotation Basis</label>
                    <input
                      type="text"
                      placeholder="e.g. MSP Grade A ₹2,320 per quintal + spot payment"
                      value={formData.buyerPriceOffered}
                      onChange={(e) => setFormData({ ...formData, buyerPriceOffered: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 uppercase mb-1">Quality Requirements</label>
                    <input
                      type="text"
                      placeholder="e.g. Moisture below 14%, foreign matter max 2%, sound grains"
                      value={formData.buyerQualityRequirements}
                      onChange={(e) => setFormData({ ...formData, buyerQualityRequirements: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block font-semibold text-gray-700 uppercase mb-1">Facility Description & Terms</label>
                <textarea
                  rows="2"
                  placeholder="e.g. 24x7 security, fire insurance, electronic weighbridge and prompt electronic payment within 24 hours."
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
                  {editingItem ? 'Save Changes' : 'Publish Listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {submitToast && (
        <div
          role={submitToast.type === 'error' ? 'alert' : 'status'}
          aria-live={submitToast.type === 'error' ? 'assertive' : 'polite'}
          className={`fixed bottom-5 right-5 z-[120] max-w-sm rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-xl ${
            submitToast.type === 'error' ? 'bg-rose-700' : 'bg-emerald-700'
          }`}
        >
          {submitToast.message}
        </div>
      )}
      </main>
    </div>
  );
}

export default function StorageProviderPage() {
  const [user, setUser] = useState(() => {
    try {
      return getCurrentUser();
    } catch (error) {
      console.error('Unable to load the storage vendor profile.', error);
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
    id: user?.id ? String(user.id) : (user?.mobile ? `local-${user.mobile}` : 'local-storage-vendor'),
    businessName: user?.businessName || '',
    ownerName: user?.ownerName || user?.fullName || user?.name || '',
    phone: user?.mobile || user?.phone || '',
    mandal: user?.mandal || '',
    village: user?.village || '',
    address: user?.address || '',
  };

  const updateProfile = async (profile) => {
    const updatedUser = { ...(user || {}), ...profile };
    setCurrentUser(updatedUser);
    if (user?.mobile) {
      userApi.updateProfile(user.mobile, profile).catch((e) => console.warn('Profile sync:', e));
    }
    setUser(updatedUser);
  };

  return <StorageMarketVendor user={user} vendorProfile={vendorProfile} onUpdateProfile={updateProfile} />;
}
