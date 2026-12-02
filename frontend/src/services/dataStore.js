/**
 * Raithanna In-Memory Data Cache
 * Shared application data is fetched from backend APIs backed by MySQL.
 */

import { bridgeApi } from './api';

const inMemoryStore = new Map();

export const memoryStore = {
  getItem(key) {
    return inMemoryStore.get(key) ?? null;
  },
  setItem(key, value) {
    inMemoryStore.set(key, String(value));
  },
  removeItem(key) {
    inMemoryStore.delete(key);
  },
  clear() {
    inMemoryStore.clear();
  },
  has(key) {
    return inMemoryStore.has(key);
  },
  keys() {
    return Array.from(inMemoryStore.keys());
  }
};

/**
 * Sync platform snapshot from MySQL database into in-memory cache
 */
export async function syncPlatformDataFromBackend() {
  try {
    const res = await bridgeApi.getSnapshot();
    if (!res || !res.success || !res.data) return;

    const data = res.data;

    // Populate in-memory map
    memoryStore.setItem('raithanna-business-crop-listings', JSON.stringify(data.crops || []));
    memoryStore.setItem('raithanna-business-inventory-listings', JSON.stringify(data.inventory || []));
    memoryStore.setItem('raithanna-business-value-addition-listings', JSON.stringify(data.valueAddition || []));
    memoryStore.setItem('raithanna-business-storage-facilities', JSON.stringify(data.storageFacilities || []));
    memoryStore.setItem('raithanna-business-project-listings', JSON.stringify(data.projects || []));

    memoryStore.setItem('raithanna-land-listings', JSON.stringify(data.lands || []));

    memoryStore.setItem('raithanna-soil-requests', JSON.stringify(data.soilRequests || []));
    memoryStore.setItem('raithanna-soil-reports', JSON.stringify(data.soilReports || []));

    memoryStore.setItem('raithanna-crop-disease-requests', JSON.stringify(data.cropDiseaseRequests || []));
    memoryStore.setItem('raithanna-crop-disease-reports', JSON.stringify(data.cropDiseaseReports || []));

    memoryStore.setItem('raithanna-agri-expert-daily-updates', JSON.stringify(data.dailyUpdates || []));

    const services = Array.isArray(data.vendorServices) ? data.vendorServices : [];
    memoryStore.setItem('raithanna-fencing-services', JSON.stringify(services.filter(s => s.serviceType === 'FENCING')));
    memoryStore.setItem('raithanna-irrigation-services', JSON.stringify(services.filter(s => s.serviceType === 'IRRIGATION')));
    memoryStore.setItem('raithanna-seed-vendor-products', JSON.stringify(services.filter(s => s.serviceType === 'SEEDS')));
    memoryStore.setItem('raithanna-finance-insurance-services', JSON.stringify(services.filter(s => s.serviceType === 'FINANCE')));

    memoryStore.setItem('raithanna-agent-requests', JSON.stringify(data.agentRequests || []));
    memoryStore.setItem('raithanna_buyer_orders', JSON.stringify(data.buyerOrders || []));

    // Dispatch update events to all listening React components
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('raithanna-business-listing-updated'));
      window.dispatchEvent(new Event('raithanna-store-updated'));
      window.dispatchEvent(new Event('raithanna-soil-requests-updated'));
      window.dispatchEvent(new Event('raithanna-crop-disease-updated'));
      window.dispatchEvent(new Event('raithanna-fencing-services-updated'));
      window.dispatchEvent(new Event('raithanna-irrigation-services-updated'));
      window.dispatchEvent(new Event('raithanna-seed-vendor-products-updated'));
      window.dispatchEvent(new Event('raithanna-finance-insurance-services-updated'));
      window.dispatchEvent(new Event('raithanna-agri-daily-update'));
      window.dispatchEvent(new Event('raithanna-agent-requests-updated'));
      window.dispatchEvent(new Event('raithanna-farmer-crop-needs-updated'));
    }
  } catch (err) {
    console.warn('[DataStore] Backend sync notice:', err.message);
  }
}

if (typeof window !== 'undefined') {
  syncPlatformDataFromBackend();
}
