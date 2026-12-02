import { vendorServiceApi } from './api.js';
import { memoryStore } from './dataStore.js';
import { getCurrentUser } from './authSession.js';

export const FINANCE_SERVICES_STORAGE_KEY = 'raithanna-finance-insurance-services';
export const FINANCE_SERVICES_UPDATED_EVENT = 'raithanna-finance-insurance-services-updated';

export function getFinanceServices() {
  const savedServices = memoryStore.getItem(FINANCE_SERVICES_STORAGE_KEY);
  if (!savedServices) return [];

  try {
    const services = JSON.parse(savedServices);
    return Array.isArray(services) ? services : [];
  } catch (e) {
    return [];
  }
}

export async function syncFinanceServices(vendorId = '', phone = '') {
  try {
    const user = getCurrentUser();
    const vid = vendorId || (user?.id ? String(user.id) : '');
    const vphone = phone || user?.mobile || '';
    const res = await vendorServiceApi.getMyServices(vid, vphone, 'FINANCE');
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
          organisationName: extra.organisationName || s.businessName || '',
          eligibilityInfo: extra.eligibilityInfo || '',
          requiredDocuments: extra.requiredDocuments || '',
          interestOrPremium: extra.interestOrPremium || '',
          coverageDetails: extra.coverageDetails || '',
          description: s.description || extra.description || '',
          vendorProfileId: s.vendorId || vendorId,
        };
      });
      memoryStore.setItem(FINANCE_SERVICES_STORAGE_KEY, JSON.stringify(mapped));
      window.dispatchEvent(new Event(FINANCE_SERVICES_UPDATED_EVENT));
      return mapped;
    }
  } catch (err) {
    console.warn('[FinanceServices] Sync notice:', err.message);
    throw err;
  }
  return getFinanceServices();
}

export async function deleteFinanceService(id) {
  await vendorServiceApi.deleteService(id);
  const services = getFinanceServices();
  const nextServices = services.filter((s) => s.id !== id);
  memoryStore.setItem(FINANCE_SERVICES_STORAGE_KEY, JSON.stringify(nextServices));
  window.dispatchEvent(new Event(FINANCE_SERVICES_UPDATED_EVENT));
  return nextServices;
}

export async function saveFinanceServices(services, vendorId = '', phone = '') {
  if (!Array.isArray(services)) {
    throw new Error('Finance services must be saved as a list.');
  }

  const user = getCurrentUser();
  const vid = vendorId || (user?.id ? String(user.id) : '');
  const vphone = phone || user?.mobile || '';
  const payloadList = services.map((s) => ({
    ...s,
    serviceType: 'FINANCE',
    title: s.serviceName,
    serviceName: s.serviceName,
    category: s.serviceType || s.category,
    price: Number(s.price || s.rate || 0),
    rate: Number(s.price || s.rate || 0),
    description: s.description,
    vendorId: vid,
    vendorPhone: vphone,
    contactNumber: vphone,
    vendorName: user?.fullName || s.businessName || '',
    extraDataJson: JSON.stringify(s),
  }));
  const res = await vendorServiceApi.bulkSaveServices('FINANCE', payloadList, vid, vphone);
  const saved = res?.data && Array.isArray(res.data) ? res.data : services;
  memoryStore.setItem(FINANCE_SERVICES_STORAGE_KEY, JSON.stringify(saved));
  window.dispatchEvent(new Event(FINANCE_SERVICES_UPDATED_EVENT));
  return saved;
}
