import { businessListingApi } from './api.js';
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
      if (!farmerId && !phone) {
        memoryStore.setItem(storageKey, JSON.stringify(items));
      } else {
        // Merge with existing items in memory store
        const existing = getBusinessListings(type);
        const nonFarmerItems = existing.filter(i => 
          (!farmerId || String(i.farmerId) !== String(farmerId)) && 
          (!phone || i.farmerPhone !== phone)
        );
        memoryStore.setItem(storageKey, JSON.stringify([...nonFarmerItems, ...items]));
      }
      window.dispatchEvent(new Event(BUSINESS_LISTING_UPDATED_EVENT));
      return items;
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
    return items;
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
    return Array.isArray(listings) ? listings : [];
  } catch (e) {
    return [];
  }
}

export function getFarmerBusinessListings(type, farmerId = '', phone = '', farmerName = '') {
  const all = getBusinessListings(type);
  if (!farmerId && !phone && !farmerName) return [];
  return all.filter((item) =>
    (farmerId && String(item.farmerId) === String(farmerId)) ||
    (phone && item.farmerPhone === phone) ||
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
  const defaultFarmerName = currentUser?.fullName || currentUser?.name || 'Farmer';

  const createdAt = new Date().toISOString();
  const newListings = listings.map((listing) => {
    const itemName = listing.name || listing.itemName || listing.machineName || listing.productName || listing.facilityName || listing.title || listing.crop || 'Listing';
    const itemCompany = listing.company || listing.brand || listing.vendorName || listing.farmerName || defaultFarmerName;
    return {
      ...listing,
      id: listing.id || `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: itemName,
      title: listing.title || itemName,
      crop: listing.crop || itemName,
      company: itemCompany,
      brand: listing.brand || itemCompany,
      priceBasis: listing.priceBasis || (listing.unit ? `per ${listing.unit}` : ''),
      farmerId: listing.farmerId || defaultFarmerId,
      farmerPhone: listing.farmerPhone || defaultFarmerPhone,
      farmerName: listing.farmerName || defaultFarmerName,
      createdAt,
      status: listing.status || 'Active',
    };
  });

  const existing = getBusinessListings(type);
  const updated = [...existing, ...newListings];
  memoryStore.setItem(storageKey, JSON.stringify(updated));
  window.dispatchEvent(new Event(BUSINESS_LISTING_UPDATED_EVENT));

  try {
    const res = await businessListingApi.createBatchListings(type, newListings);
    const saved = res?.data || (Array.isArray(res) ? res : null);
    if (Array.isArray(saved) && saved.length > 0) {
      // Refresh with authoritative backend records
      await syncBusinessListingsFromBackend(type);
      return saved;
    }
  } catch (err) {
    console.warn('[Axios API] Business listing sync notice:', err.message);
  }

  return newListings;
}

export async function updateBusinessListing(type, id, updates) {
  const listings = getBusinessListings(type);
  const listingIndex = listings.findIndex((listing) => listing.id === id);
  if (listingIndex === -1) {
    throw new Error('The business listing could not be found.');
  }

  listings[listingIndex] = { ...listings[listingIndex], ...updates, id };
  memoryStore.setItem(STORAGE_KEYS[type], JSON.stringify(listings));
  window.dispatchEvent(new Event(BUSINESS_LISTING_UPDATED_EVENT));

  try {
    await businessListingApi.updateListing(type, id, updates);
  } catch (err) {
    console.warn('[Axios API] Business listing update notice:', err.message);
  }

  return listings[listingIndex];
}

export async function deleteBusinessListing(type, id) {
  const listings = getBusinessListings(type);
  const nextListings = listings.filter((listing) => listing.id !== id);
  if (nextListings.length === listings.length) {
    throw new Error('The business listing could not be found.');
  }

  memoryStore.setItem(STORAGE_KEYS[type], JSON.stringify(nextListings));
  window.dispatchEvent(new Event(BUSINESS_LISTING_UPDATED_EVENT));

  try {
    await businessListingApi.deleteListing(type, id);
  } catch (err) {
    console.warn('[Axios API] Business listing delete notice:', err.message);
  }
}
