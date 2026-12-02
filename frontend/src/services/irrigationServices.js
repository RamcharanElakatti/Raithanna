import { vendorServiceApi } from './api.js';
import { memoryStore } from './dataStore.js';
import { getCurrentUser } from './authSession.js';

export const IRRIGATION_SERVICES_STORAGE_KEY = 'raithanna-irrigation-services';
export const IRRIGATION_SERVICES_UPDATED_EVENT = 'raithanna-irrigation-services-updated';
export const IRRIGATION_SERVICE_IMAGE_URL = '';

export function getIrrigationServices() {
  const savedServices = memoryStore.getItem(IRRIGATION_SERVICES_STORAGE_KEY);
  if (!savedServices) return [];

  try {
    const services = JSON.parse(savedServices);
    return Array.isArray(services) ? services : [];
  } catch (e) {
    return [];
  }
}

export async function syncIrrigationServices(vendorId = '', phone = '') {
  try {
    const user = getCurrentUser();
    const vid = vendorId || (user?.id ? String(user.id) : '');
    const vphone = phone || user?.mobile || '';
    const res = await vendorServiceApi.getMyServices(vid, vphone, 'IRRIGATION');
    const items = res?.data || (Array.isArray(res) ? res : []);
    if (Array.isArray(items)) {
      const mapped = items.map((s) => {
        let extra = {};
        try {
          if (s.extraDataJson) extra = JSON.parse(s.extraDataJson);
        } catch {
          extra = {};
        }
        return {
          ...extra,
          ...s,
          id: s.id,
          serviceName: s.serviceName || s.title || extra.serviceName || '',
          serviceType: s.category || extra.serviceType || '',
          equipmentOffered: extra.equipmentOffered || s.description || '',
          priceOrQuotation: extra.priceOrQuotation || '',
          basePrice: s.price ?? s.rate ?? extra.basePrice ?? null,
          installationCharges: extra.installationCharges ?? null,
          serviceCoverage: extra.serviceCoverage || s.location || '',
          warrantyPeriod: extra.warrantyPeriod || '',
          description: s.description || extra.description || '',
          imageUrl: s.imageUrl || extra.imageUrl || '',
          vendorProfileId: s.vendorId || vendorId,
          status: s.status || extra.status || 'Draft',
        };
      });
      memoryStore.setItem(IRRIGATION_SERVICES_STORAGE_KEY, JSON.stringify(mapped));
      window.dispatchEvent(new Event(IRRIGATION_SERVICES_UPDATED_EVENT));
      return mapped;
    }
  } catch (err) {
    console.warn('[IrrigationServices] Sync notice:', err.message);
    throw err;
  }
  return getIrrigationServices();
}

export async function deleteIrrigationService(id) {
  await vendorServiceApi.deleteService(id);
  const services = getIrrigationServices();
  const nextServices = services.filter((s) => s.id !== id);
  memoryStore.setItem(IRRIGATION_SERVICES_STORAGE_KEY, JSON.stringify(nextServices));
  window.dispatchEvent(new Event(IRRIGATION_SERVICES_UPDATED_EVENT));
  return nextServices;
}

export async function saveIrrigationServices(services, vendorId = '', phone = '') {
  if (!Array.isArray(services)) {
    throw new Error('Irrigation services must be saved as a list.');
  }

  const user = getCurrentUser();
  const vid = vendorId || (user?.id ? String(user.id) : '');
  const vphone = phone || user?.mobile || '';
  const payloadList = services.map((s) => ({
    ...s,
    serviceType: 'IRRIGATION',
    title: s.serviceName,
    serviceName: s.serviceName,
    category: s.serviceType || s.category,
    price: Number(s.basePrice || s.price || s.rate || 0),
    rate: Number(s.basePrice || s.price || s.rate || 0),
    priceUnit: s.priceUnit || 'Project',
    unit: s.priceUnit || 'Project',
    imageUrl: s.imageUrl || '',
    description: s.description,
    vendorId: vid,
    vendorPhone: vphone,
    contactNumber: vphone,
    vendorName: user?.fullName || s.businessName || '',
    extraDataJson: JSON.stringify(s),
  }));
  const res = await vendorServiceApi.bulkSaveServices('IRRIGATION', payloadList, vid, vphone);
  const saved = res?.data && Array.isArray(res.data) ? res.data : services;
  memoryStore.setItem(IRRIGATION_SERVICES_STORAGE_KEY, JSON.stringify(saved));
  window.dispatchEvent(new Event(IRRIGATION_SERVICES_UPDATED_EVENT));
  return saved;
}
