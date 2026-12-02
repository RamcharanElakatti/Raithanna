import { businessListingApi, resolveUploadedFileUrl } from './api.js';
import { memoryStore } from './dataStore.js';
import { getCurrentUser } from './authSession.js';

export const BUSINESS_CROP_LISTINGS_STORAGE_KEY = 'raithanna-business-crop-listings';

const STORAGE_KEYS = {
  crops: BUSINESS_CROP_LISTINGS_STORAGE_KEY,
  inventory: 'raithanna-business-inventory-listings',
  valueAddition: 'raithanna-business-value-addition-listings',
  storageFacilities: 'raithanna-business-storage-facilities',
  projects: 'raithanna-business-project-listings',
};

export const BUSINESS_LISTING_UPDATED_EVENT = 'raithanna-business-listing-updated';

function normalizePhoneDigits(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function parseDetailsJson(raw) {
  if (!raw) return {};
  if (typeof raw === 'object' && !Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function normalizeBusinessListing(type, item) {
  if (!item || typeof item !== 'object') return item;
  const extra = parseDetailsJson(item.additionalDetailsJson || item.extraDataJson);
  const resolvedImage = resolveUploadedFileUrl(item.image || item.imageUrl || extra.image || extra.imageUrl || '');
  const resolvedItemType = item.itemType || extra.itemType || (item.type && item.type !== type && item.type !== 'inventory' ? item.type : '');
  return {
    ...extra,
    ...item,
    listingCategoryKey: type,
    itemType: resolvedItemType || item.itemType || '',
    type: type === 'inventory'
      ? (resolvedItemType || extra.type || item.category || item.type)
      : (item.type || type),
    image: resolvedImage || item.image || '',
    imageUrl: resolvedImage || item.imageUrl || '',
    facilityName: item.facilityName || extra.facilityName || item.title || item.name || '',
  };
}

export async function syncBusinessListingsFromBackend(type = 'crops', farmerId = '', phone = '') {
  const storageKey = STORAGE_KEYS[type];
  if (!storageKey) return [];
  try {
    const res = await businessListingApi.getListings(type, farmerId, phone);
    let items = [];
    if (res && res.success && Array.isArray(res.data)) {
      items = res.data;
    } else if (Array.isArray(res)) {
      items = res;
    } else if (res && Array.isArray(res.data)) {
      items = res.data;
    }
    if (items) {
      const normalized = items.map((item) => normalizeBusinessListing(type, item));
      if (!farmerId && !phone) {
        memoryStore.setItem(storageKey, JSON.stringify(normalized));
      } else {
        // Merge with existing items in memory store
        const existing = getBusinessListings(type);
        const nonFarmerItems = existing.filter(i => 
          (!farmerId || String(i.farmerId) !== String(farmerId)) && 
          (!phone || normalizePhoneDigits(i.farmerPhone) !== normalizePhoneDigits(phone))
        );
        memoryStore.setItem(storageKey, JSON.stringify([...nonFarmerItems, ...normalized]));
      }
      window.dispatchEvent(new Event(BUSINESS_LISTING_UPDATED_EVENT));
      return normalized;
    }
  } catch (err) {
    console.warn(`[BusinessListing] Sync ${type} notice:`, err.message);
  }
  return getBusinessListings(type);
}

export async function fetchFarmerListingsFromBackend(type = '', farmerId = '', phone = '') {
  try {
    const res = await businessListingApi.getMyListings(type, farmerId, phone);
    let items = [];
    if (res && res.success && Array.isArray(res.data)) {
      items = res.data;
    } else if (Array.isArray(res)) {
      items = res;
    }
    return items.map((item) => normalizeBusinessListing(type || item.type || 'crops', item));
  } catch (err) {
    console.warn('[BusinessListing] Fetch farmer listings notice:', err.message);
    return [];
  }
}

// Initial background sync for all business listing types
if (typeof window !== 'undefined') {
  syncBusinessListingsFromBackend('crops').catch(() => {});
  syncBusinessListingsFromBackend('inventory').catch(() => {});
  syncBusinessListingsFromBackend('storageFacilities').catch(() => {});
  syncBusinessListingsFromBackend('valueAddition').catch(() => {});
  syncBusinessListingsFromBackend('projects').catch(() => {});
}

export function getBusinessListings(type) {
  const storageKey = STORAGE_KEYS[type];
  if (!storageKey) {
    throw new Error(`Unknown business listing type: ${type}`);
  }

  const savedListings = memoryStore.getItem(storageKey);
  if (!savedListings) return [];

  try {
    const listings = JSON.parse(savedListings);
    return Array.isArray(listings) ? listings.map((item) => normalizeBusinessListing(type, item)) : [];
  } catch {
    return [];
  }
}

export function getFarmerBusinessListings(type, farmerId = '', phone = '', farmerName = '') {
  const all = getBusinessListings(type);
  const phoneDigits = normalizePhoneDigits(phone);
  if (!farmerId && !phoneDigits && !farmerName) return [];
  return all.filter((item) =>
    (farmerId && String(item.farmerId) === String(farmerId)) ||
    (phoneDigits && normalizePhoneDigits(item.farmerPhone) === phoneDigits) ||
    (farmerName && item.farmerName === farmerName)
  );
}

export async function addBusinessListing(type, listing) {
  const results = await addBusinessListings(type, [listing]);
  return results[0];
}

export async function addBusinessListings(type, listings) {
  const storageKey = STORAGE_KEYS[type];
  if (!storageKey) {
    throw new Error(`Unknown business listing type: ${type}`);
  }

  const currentUser = getCurrentUser();
  const defaultFarmerId = currentUser?.id ? String(currentUser.id) : '';
  const defaultFarmerPhone = currentUser?.mobile || '';
  const defaultFarmerName = currentUser?.fullName || currentUser?.name || '';

  const createdAt = new Date().toISOString();
  const newListings = listings.map((listing) => {
    const itemName = listing.name || listing.itemName || listing.machineName || listing.productName || listing.facilityName || listing.title || listing.crop || '';
    const itemCompany = listing.company || listing.brand || listing.vendorName || listing.farmerName || defaultFarmerName;
    const itemType = listing.itemType || (type === 'inventory' && listing.type && listing.type !== 'inventory' ? listing.type : '');
    const baseListing = {
      ...listing,
      id: listing.id || `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: itemName,
      title: listing.title || itemName,
      crop: listing.crop || itemName,
      company: itemCompany,
      brand: listing.brand || itemCompany,
      itemType: itemType || listing.itemType || '',
      priceBasis: listing.priceBasis || (listing.unit ? `per ${listing.unit}` : ''),
      farmerId: listing.farmerId || defaultFarmerId,
      farmerPhone: listing.farmerPhone || defaultFarmerPhone,
      farmerName: listing.farmerName || defaultFarmerName,
      createdAt,
      status: listing.status || 'Active',
    };
    return {
      ...baseListing,
      additionalDetailsJson: listing.additionalDetailsJson || JSON.stringify(baseListing),
    };
  });

  const res = await businessListingApi.createBatchListings(type, newListings);
  const rawSaved = res?.data || (Array.isArray(res) ? res : []);
  if (!Array.isArray(rawSaved) || rawSaved.length === 0) {
    throw new Error('Unable to save listing to the database.');
  }
  const saved = rawSaved.map((item) => normalizeBusinessListing(type, item));

  const existing = getBusinessListings(type);
  const savedIds = new Set(saved.map((item) => item.id));
  const merged = [...existing.filter((item) => !savedIds.has(item.id)), ...saved];
  memoryStore.setItem(storageKey, JSON.stringify(merged));
  window.dispatchEvent(new Event(BUSINESS_LISTING_UPDATED_EVENT));
  return saved;
}

export async function updateBusinessListing(type, id, updates) {
  const res = await businessListingApi.updateListing(type, id, updates);
  const saved = normalizeBusinessListing(type, res?.data || { ...updates, id });
  const listings = getBusinessListings(type);
  const listingIndex = listings.findIndex((listing) => listing.id === id);
  const nextListings = listingIndex === -1
    ? [...listings, saved]
    : listings.map((listing, idx) => (idx === listingIndex ? { ...listing, ...saved, id } : listing));

  memoryStore.setItem(STORAGE_KEYS[type], JSON.stringify(nextListings));
  window.dispatchEvent(new Event(BUSINESS_LISTING_UPDATED_EVENT));
  return saved;
}

export async function deleteBusinessListing(type, id) {
  await businessListingApi.deleteListing(type, id);
  const listings = getBusinessListings(type);
  const nextListings = listings.filter((listing) => listing.id !== id);
  memoryStore.setItem(STORAGE_KEYS[type], JSON.stringify(nextListings));
  window.dispatchEvent(new Event(BUSINESS_LISTING_UPDATED_EVENT));
}
