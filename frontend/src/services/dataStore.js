/**
 * Raithanna Production In-Memory Data Store
 * Shared application data is stored in memory and synced with the backend.
 * Farmer crop needs also use a separate user-scoped browser cache for reload recovery.
 */

import { bridgeApi } from './api';

const inMemoryStore = new Map();
export const FARMER_CROP_NEEDS_CACHE_PREFIX = 'raithanna-farmer-crop-needs-cache-v1';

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
 * Wipe any legacy application data from browser storage so MySQL is the only truth
 */
export function purgeBrowserStorage() {
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove = [
      'raithannaUser',
      'raithannaAdmin',
      'raithanna-business-crop-listings',
      'raithanna-business-inventory-listings',
      'raithanna-business-value-addition-listings',
      'raithanna-business-storage-facilities',
      'raithanna-business-project-listings',
      'raithanna-land-listings',
      'raithanna-soil-requests',
      'raithanna-soil-reports',
      'raithanna-crop-disease-requests',
      'raithanna-crop-disease-reports',
      'raithanna-agri-expert-daily-updates',
      'raithanna-fencing-services',
      'raithanna-irrigation-services',
      'raithanna-seed-vendor-products',
      'raithanna-finance-insurance-services',
      'raithanna-agent-requests',
      'raithanna-agent-applications',
      'raithanna-farmer-crop-needs',
      'raithanna-farm-visit-requests',
      'raithanna-farmer-contact-requests',
      'raithanna-agent-vendor-profiles',
      'raithanna-agent-vendor-statuses',
      'raithanna_buyer_demo_orders',
      'raithanna_buyer_orders',
      'raithanna-machinery-requests',
      'raithanna-storage-market-services',
      'vendor_submitted_products',
      'raithanna_user_statuses',
      'raithanna_provider_statuses',
      'raithanna_admin_settings'
    ];

    keysToRemove.forEach((k) => {
      try { window.localStorage.removeItem(k); } catch (e) { }
      try { window.sessionStorage.removeItem(k); } catch (e) { }
    });

    // Also remove any labour vendor keys
    for (let i = window.localStorage.length - 1; i >= 0; i--) {
      const key = window.localStorage.key(i);
      const isCropNeedsCache = key?.startsWith(`${FARMER_CROP_NEEDS_CACHE_PREFIX}-`);
      if (key && !isCropNeedsCache && (key.startsWith('raithanna') || key.startsWith('vendor'))) {
        window.localStorage.removeItem(key);
      }
    }
  } catch (err) {
    console.warn('Storage purge notice:', err);
  }
}

/**
 * Sync all platform data directly from MySQL database into in-memory store
 */
export async function syncPlatformDataFromBackend() {
  purgeBrowserStorage();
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

// Auto purge browser storage on load and sync with MySQL
if (typeof window !== 'undefined') {
  purgeBrowserStorage();
  syncPlatformDataFromBackend();
}
