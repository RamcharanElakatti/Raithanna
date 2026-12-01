import { vendorServiceApi } from './api.js';
import { memoryStore } from './dataStore.js';
import { getCurrentUser } from './authSession.js';

export const SEED_VENDOR_PRODUCTS_STORAGE_KEY = 'raithanna-seed-vendor-products';
export const SEED_VENDOR_PRODUCTS_UPDATED_EVENT = 'raithanna-seed-vendor-products-updated';

export function getSeedVendorProducts() {
  const savedProducts = memoryStore.getItem(SEED_VENDOR_PRODUCTS_STORAGE_KEY);
  if (!savedProducts) return [];

  try {
    const products = JSON.parse(savedProducts);
    return Array.isArray(products) ? products : [];
  } catch (e) {
    return [];
  }
}

export async function syncSeedVendorProducts(vendorId = '', phone = '') {
  try {
    const user = getCurrentUser();
    const vid = vendorId || (user?.id ? String(user.id) : '');
    const vphone = phone || user?.mobile || '';
    const res = await vendorServiceApi.getMyServices(vid, vphone, 'SEEDS');
    const items = res?.data || (Array.isArray(res) ? res : []);
    if (Array.isArray(items)) {
      memoryStore.setItem(SEED_VENDOR_PRODUCTS_STORAGE_KEY, JSON.stringify(items));
      window.dispatchEvent(new Event(SEED_VENDOR_PRODUCTS_UPDATED_EVENT));
      return items;
    }
  } catch (err) {
    console.warn('[SeedProducts] Sync notice:', err.message);
  }
  return getSeedVendorProducts();
}

export async function saveSeedVendorProducts(products, vendorId = '', phone = '') {
  if (!Array.isArray(products)) {
    throw new Error('Agro products must be saved as a list.');
  }

  memoryStore.setItem(SEED_VENDOR_PRODUCTS_STORAGE_KEY, JSON.stringify(products));
  window.dispatchEvent(new Event(SEED_VENDOR_PRODUCTS_UPDATED_EVENT));

  try {
    const user = getCurrentUser();
    const vid = vendorId || (user?.id ? String(user.id) : '');
    const vphone = phone || user?.mobile || '';
    const res = await vendorServiceApi.bulkSaveServices('SEEDS', products, vid, vphone);
    if (res?.data && Array.isArray(res.data)) {
      memoryStore.setItem(SEED_VENDOR_PRODUCTS_STORAGE_KEY, JSON.stringify(res.data));
      window.dispatchEvent(new Event(SEED_VENDOR_PRODUCTS_UPDATED_EVENT));
      return res.data;
    }
  } catch (err) {
    console.warn('[Axios API] Seed products save notice:', err.message);
  }
  return products;
}
