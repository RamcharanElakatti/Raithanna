import { landApi, resolveUploadedFileUrl } from './api.js';
import { getCurrentUser } from './authSession.js';
import { memoryStore } from './dataStore.js';

const LAND_LISTINGS_KEY = 'raithanna-land-listings';
const STORE_UPDATED_EVENT = 'raithanna-store-updated';

function normalizePhoneDigits(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function parseAgreementJson(raw) {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function normalizeApplication(application, land = null) {
  if (!application || typeof application !== 'object') return application;
  const parsedAgreement = application.sampleAgreement || parseAgreementJson(application.sampleAgreementJson);
  return {
    ...application,
    listingId: application.listingId || land?.id || null,
    sampleAgreement: parsedAgreement || null,
  };
}

function normalizeLandListing(land) {
  if (!land || typeof land !== 'object') return land;
  const resolvedPhoto = resolveUploadedFileUrl(land.photo || land.imageUrl || '');
  const resolvedRent = land.proposedRent ?? land.expectedRent ?? land.annualRent ?? '';
  const resolvedIrrigation = land.irrigation || land.waterSource || '';
  const resolvedTerms = land.terms || land.leaseConditions || '';
  return {
    ...land,
    proposedRent: resolvedRent,
    expectedRent: land.expectedRent ?? resolvedRent,
    irrigation: resolvedIrrigation,
    waterSource: land.waterSource || resolvedIrrigation,
    photo: resolvedPhoto,
    imageUrl: resolvedPhoto,
    terms: resolvedTerms,
    leaseConditions: land.leaseConditions || resolvedTerms,
    applications: Array.isArray(land.applications)
      ? land.applications.map((app) => normalizeApplication(app, land))
      : [],
  };
}

function readLandListings() {
  const savedListings = memoryStore.getItem(LAND_LISTINGS_KEY);
  if (!savedListings) return [];

  try {
    const listings = JSON.parse(savedListings);
    return Array.isArray(listings) ? listings.map(normalizeLandListing) : [];
  } catch {
    return [];
  }
}

function saveLandListings(listings, notify = false) {
  const normalized = Array.isArray(listings) ? listings.map(normalizeLandListing) : [];
  memoryStore.setItem(LAND_LISTINGS_KEY, JSON.stringify(normalized));
  if (notify && typeof window !== 'undefined') {
    window.dispatchEvent(new Event(STORE_UPDATED_EVENT));
  }
}

export const landService = {
  async getAllLands() {
    const res = await landApi.getAllLands();
    const items = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
    const normalized = items.map(normalizeLandListing);
    saveLandListings(normalized, false);
    return normalized;
  },

  async getOwnerLands(ownerId = '', ownerPhone = '') {
    const currentUser = getCurrentUser();
    const effectiveOwnerId = String(ownerId || currentUser?.id || '').trim();
    const effectiveOwnerPhone = String(ownerPhone || currentUser?.mobile || currentUser?.phone || '').trim();
    const effectiveDigits = normalizePhoneDigits(effectiveOwnerPhone);

    if (!effectiveOwnerId && !effectiveDigits) {
      return [];
    }

    try {
      const res = await landApi.getOwnerLands(effectiveOwnerId || '_', effectiveOwnerPhone);
      const items = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
      if (Array.isArray(items)) {
        return items.map(normalizeLandListing);
      }
    } catch (err) {
      console.warn('[LandTenancy] Owner lands endpoint fallback notice:', err?.message || err);
    }

    const allLands = await this.getAllLands();
    return allLands.filter((land) => {
      const landOwnerId = land.ownerId ? String(land.ownerId).trim() : '';
      const landPhoneDigits = normalizePhoneDigits(land.ownerPhone || land.phone);
      return (
        (effectiveOwnerId && landOwnerId === effectiveOwnerId) ||
        (effectiveDigits && landPhoneDigits === effectiveDigits)
      );
    });
  },

  async getAvailableLands() {
    const res = await landApi.getAvailableLands();
    const items = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
    return items.map(normalizeLandListing).filter((land) => land.available !== false);
  },

  async createLandListing(listing) {
    const currentUser = getCurrentUser();
    const ownerId = listing.ownerId || (currentUser?.id ? String(currentUser.id) : '');
    const payload = {
      ...listing,
      id: listing.id || `land-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      ownerId,
      unit: listing.unit || 'Acres',
      available: true,
      createdAt: new Date().toISOString(),
    };

    const res = await landApi.createLand(payload);
    const saved = normalizeLandListing(res?.data || payload);
    saveLandListings([...readLandListings().filter((item) => item.id !== saved.id), saved], true);
    return saved;
  },

  async updateOwnerLandListing(ownerId, listingId, updates) {
    const res = await landApi.updateLand(listingId, updates);
    const saved = normalizeLandListing(res?.data || { ...updates, id: listingId });
    const listings = readLandListings();
    const nextListings = listings.some((land) => land.id === listingId)
      ? listings.map((land) => (land.id === listingId ? { ...land, ...saved, id: listingId } : land))
      : [...listings, saved];
    saveLandListings(nextListings, true);
    return saved;
  },

  async deleteOwnerLandListing(ownerId, listingId) {
    await landApi.deleteLand(listingId);
    const nextListings = readLandListings().filter((land) => land.id !== listingId);
    saveLandListings(nextListings, true);
  },
};

export const leaseApplicationService = {
  async getTenantApplications(tenantPhone) {
    const phoneDigits = normalizePhoneDigits(tenantPhone);
    if (!phoneDigits) return [];
    try {
      const res = await landApi.getTenantApplications(phoneDigits);
      const items = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
      if (Array.isArray(items) && items.length > 0) {
        return items.map((app) => normalizeApplication(app));
      }
    } catch (err) {
      console.warn('[LeaseApplication] Direct tenant query fallback notice:', err?.message || err);
    }

    const allLands = await landService.getAllLands();
    return allLands.flatMap((land) =>
      (land.applications || [])
        .filter((application) => normalizePhoneDigits(application.tenantPhone) === phoneDigits)
        .map((application) => ({ ...normalizeApplication(application, land), land })),
    );
  },

  async submitApplication(applicationData) {
    const payload = {
      ...applicationData,
      id: applicationData.id || `application-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      status: 'Application Submitted',
      date: new Date().toISOString().slice(0, 10),
    };

    const res = await landApi.submitApplication(applicationData.listingId, payload);
    const saved = normalizeApplication(res?.data || payload);
    await landService.getAllLands().catch(() => {});
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(STORE_UPDATED_EVENT));
    return saved;
  },

  async acceptApplication(applicationId) {
    const res = await landApi.acceptApplication(applicationId);
    const saved = normalizeApplication(res?.data);
    await landService.getAllLands().catch(() => {});
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(STORE_UPDATED_EVENT));
    return saved;
  },

  async negotiateApplication(applicationId, counterRent) {
    const res = await landApi.negotiateApplication(applicationId, Number(counterRent));
    const saved = normalizeApplication(res?.data);
    await landService.getAllLands().catch(() => {});
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(STORE_UPDATED_EVENT));
    return saved;
  },
};
