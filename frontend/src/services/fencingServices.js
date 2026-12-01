import { vendorServiceApi } from './api.js';
import { memoryStore } from './dataStore.js';
import { getCurrentUser } from './authSession.js';

export const FENCING_SERVICES_STORAGE_KEY = 'raithanna-fencing-services';
export const FENCING_SERVICES_UPDATED_EVENT = 'raithanna-fencing-services-updated';

export function getFencingServices() {
  const savedServices = memoryStore.getItem(FENCING_SERVICES_STORAGE_KEY);
  if (!savedServices) return [];

  try {
    const services = JSON.parse(savedServices);
    return Array.isArray(services) ? services : [];
  } catch (e) {
    return [];
  }
}

export async function syncFencingServices(vendorId = '', phone = '') {
  try {
    const user = getCurrentUser();
    const vid = vendorId || (user?.id ? String(user.id) : '');
    const vphone = phone || user?.mobile || '';
    const res = await vendorServiceApi.getMyServices(vid, vphone, 'FENCING');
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
          serviceName: s.serviceName || s.title || extra.serviceName || 'Fencing Service',
          fencingType: s.category || extra.fencingType || 'Barbed Wire Fencing',
          price: s.price ?? s.rate ?? extra.price ?? 48,
          priceUnit: s.priceUnit || extra.priceUnit || 'Running Ft',
          description: s.description || extra.description || '',
          imageUrl: s.imageUrl || extra.imageUrl || '',
          vendorProfileId: s.vendorId || vendorId,
        };
      });
      memoryStore.setItem(FENCING_SERVICES_STORAGE_KEY, JSON.stringify(mapped));
      window.dispatchEvent(new Event(FENCING_SERVICES_UPDATED_EVENT));
      return mapped;
    }
  } catch (err) {
    console.warn('[FencingServices] Sync notice:', err.message);
  }
  return getFencingServices();
}

export async function deleteFencingService(id) {
  try {
    await vendorServiceApi.deleteService(id);
  } catch (err) {
    console.warn('[FencingServices] Delete notice:', err.message);
  }
  const services = getFencingServices();
  const nextServices = services.filter((s) => s.id !== id);
  memoryStore.setItem(FENCING_SERVICES_STORAGE_KEY, JSON.stringify(nextServices));
  window.dispatchEvent(new Event(FENCING_SERVICES_UPDATED_EVENT));
  return nextServices;
}

export async function saveFencingServices(services, vendorId = '', phone = '') {
  if (!Array.isArray(services)) {
    throw new Error('Fencing services must be saved as a list.');
  }
  memoryStore.setItem(FENCING_SERVICES_STORAGE_KEY, JSON.stringify(services));
  window.dispatchEvent(new Event(FENCING_SERVICES_UPDATED_EVENT));

  try {
    const user = getCurrentUser();
    const vid = vendorId || (user?.id ? String(user.id) : '');
    const vphone = phone || user?.mobile || '';
    const payloadList = services.map((s) => ({
      ...s,
      serviceType: 'FENCING',
      title: s.serviceName,
      serviceName: s.serviceName,
      category: s.fencingType || s.category,
      price: Number(s.price || s.rate || 0),
      rate: Number(s.price || s.rate || 0),
      priceUnit: s.priceUnit,
      unit: s.priceUnit,
      imageUrl: s.imageUrl,
      description: s.description,
      vendorId: vid,
      vendorPhone: vphone,
      contactNumber: vphone,
      vendorName: user?.fullName || s.businessName || 'Fencing Vendor',
      extraDataJson: JSON.stringify(s),
    }));

    const res = await vendorServiceApi.bulkSaveServices('FENCING', payloadList, vid, vphone);
    if (res?.data && Array.isArray(res.data)) {
      memoryStore.setItem(FENCING_SERVICES_STORAGE_KEY, JSON.stringify(res.data));
      window.dispatchEvent(new Event(FENCING_SERVICES_UPDATED_EVENT));
      return res.data;
    }
  } catch (err) {
    console.warn('[Axios API] Fencing services save notice:', err.message);
  }
  return services;
}
