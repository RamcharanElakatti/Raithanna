import { vendorServiceApi } from './api.js';
import { memoryStore } from './dataStore.js';
import { getCurrentUser } from './authSession.js';

export const LABOUR_SERVICES_STORAGE_PREFIX = 'raithanna_labour_services_';
export const LABOUR_SERVICES_UPDATED_EVENT = 'raithanna-labour-services-updated';

export function getLabourServices() {
  return memoryStore.keys()
    .filter((key) => key.startsWith(LABOUR_SERVICES_STORAGE_PREFIX))
    .flatMap((key) => {
      const savedServices = memoryStore.getItem(key);
      if (!savedServices) return [];

      try {
        const services = JSON.parse(savedServices);
        if (!Array.isArray(services)) return [];
        return services.map((service) => ({ ...service, listingType: 'labour' }));
      } catch (e) {
        return [];
      }
    });
}

export async function syncLabourServices(vendorId = '', phone = '') {
  try {
    const user = getCurrentUser();
    const vid = vendorId || (user?.id ? String(user.id) : '');
    const vphone = phone || user?.mobile || '';
    const res = await vendorServiceApi.getMyServices(vid, vphone, 'LABOUR');
    const items = res?.data || (Array.isArray(res) ? res : []);
    if (Array.isArray(items)) {
      const storageKey = `${LABOUR_SERVICES_STORAGE_PREFIX}${vid || vphone || 'default'}`;
      memoryStore.setItem(storageKey, JSON.stringify(items));
      window.dispatchEvent(new Event(LABOUR_SERVICES_UPDATED_EVENT));
      return items;
    }
  } catch (err) {
    console.warn('[LabourServices] Sync notice:', err.message);
  }
  return getLabourServices();
}

export async function saveLabourServices(services, vendorId = '', phone = '') {
  if (!Array.isArray(services)) {
    throw new Error('Labour services must be saved as a list.');
  }

  const user = getCurrentUser();
  const vid = vendorId || (user?.id ? String(user.id) : '');
  const vphone = phone || user?.mobile || '';
  const storageKey = `${LABOUR_SERVICES_STORAGE_PREFIX}${vid || vphone || 'default'}`;

  memoryStore.setItem(storageKey, JSON.stringify(services));
  window.dispatchEvent(new Event(LABOUR_SERVICES_UPDATED_EVENT));

  try {
    const res = await vendorServiceApi.bulkSaveServices('LABOUR', services, vid, vphone);
    if (res?.data && Array.isArray(res.data)) {
      memoryStore.setItem(storageKey, JSON.stringify(res.data));
      window.dispatchEvent(new Event(LABOUR_SERVICES_UPDATED_EVENT));
      return res.data;
    }
  } catch (err) {
    console.warn('[Axios API] Labour services save notice:', err.message);
  }
  return services;
}
