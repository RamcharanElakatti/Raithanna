import { landApi } from './api.js';
import { memoryStore } from './dataStore.js';

const LAND_LISTINGS_KEY = 'raithanna-land-listings';
const STORE_UPDATED_EVENT = 'raithanna-store-updated';

function readLandListings() {
  const savedListings = memoryStore.getItem(LAND_LISTINGS_KEY);
  if (!savedListings) return [];

  try {
    const listings = JSON.parse(savedListings);
    return Array.isArray(listings) ? listings : [];
  } catch (e) {
    return [];
  }
}

function saveLandListings(listings) {
  memoryStore.setItem(LAND_LISTINGS_KEY, JSON.stringify(listings));
  window.dispatchEvent(new Event(STORE_UPDATED_EVENT));
}

function createAgreement(land, application) {
  return {
    agreementNo: `LSE-${application.id}`,
    agreementDate: new Date().toISOString().slice(0, 10),
    status: 'Agreement Finalized',
    landowner: land.ownerName,
    landownerPhone: land.ownerPhone,
    tenant: application.tenantName,
    tenantPhone: application.tenantPhone,
    landTitle: land.landName,
    landArea: `${land.area} ${land.unit || 'Acres'}`,
    annualRent: application.offeredRent,
    paymentSchedule: land.paymentFrequency || 'As agreed by both parties',
    duration: application.proposedDuration || land.leaseDuration || '2 Years',
  };
}

export const landService = {
  async getAllLands() {
    try {
      const res = await landApi.getAllLands();
      if (res?.data && Array.isArray(res.data)) {
        saveLandListings(res.data);
        return res.data;
      }
    } catch (e) {
      console.warn('[Axios API] Live lands fetch fallback:', e.message);
    }
    return readLandListings();
  },

  async getOwnerLands(ownerId, ownerPhone = '') {
    return readLandListings().filter((land) =>
      (ownerId && String(land.ownerId) === String(ownerId)) ||
      (ownerPhone && (land.ownerPhone === ownerPhone || land.phone === ownerPhone))
    );
  },

  async getAvailableLands() {
    return readLandListings().filter((land) => land.available !== false);
  },

  async createLandListing(listing) {
    const newListing = {
      ...listing,
      id: listing.id || `land-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      ownerId: listing.ownerId || 'usr-3',
      unit: listing.unit || 'Acres',
      available: true,
      applications: [],
      createdAt: new Date().toISOString(),
    };

    saveLandListings([...readLandListings(), newListing]);

    // Axios call to backend
    landApi.createLand(newListing).catch(err => {
      console.warn('[Axios API] Land listing create notice:', err.message);
    });

    return newListing;
  },

  async updateOwnerLandListing(ownerId, listingId, updates) {
    const listings = readLandListings();
    const listingIndex = listings.findIndex(
      (land) => land.id === listingId && (String(land.ownerId) === String(ownerId) || !ownerId),
    );
    if (listingIndex === -1) {
      throw new Error('The farmland listing could not be found.');
    }

    listings[listingIndex] = { ...listings[listingIndex], ...updates, id: listingId };
    saveLandListings(listings);

    // Axios call to backend
    landApi.updateLand(listingId, updates).catch(err => {
      console.warn('[Axios API] Land listing update notice:', err.message);
    });

    return listings[listingIndex];
  },

  async deleteOwnerLandListing(ownerId, listingId) {
    const listings = readLandListings();
    const nextListings = listings.filter(
      (land) => !(land.id === listingId && (String(land.ownerId) === String(ownerId) || !ownerId)),
    );
    if (nextListings.length === listings.length) {
      throw new Error('The farmland listing could not be found.');
    }

    saveLandListings(nextListings);

    // Axios call to backend
    landApi.deleteLand(listingId).catch(err => {
      console.warn('[Axios API] Land listing delete notice:', err.message);
    });
  },
};

export const leaseApplicationService = {
  async getTenantApplications(tenantPhone) {
    return readLandListings().flatMap((land) =>
      (land.applications || [])
        .filter((application) => application.tenantPhone === tenantPhone)
        .map((application) => ({ ...application, listingId: land.id, land })),
    );
  },

  async submitApplication(applicationData) {
    const listings = readLandListings();
    const landIndex = listings.findIndex(
      (land) => land.id === applicationData.listingId,
    );
    if (landIndex === -1) {
      throw new Error('The selected farmland listing could not be found.');
    }

    const application = {
      ...applicationData,
      id: applicationData.id || `application-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      status: 'Application Submitted',
      date: new Date().toLocaleDateString(),
    };
    listings[landIndex] = {
      ...listings[landIndex],
      applications: [...(listings[landIndex].applications || []), application],
    };
    saveLandListings(listings);

    // Axios call to backend
    landApi.submitApplication(applicationData.listingId, application).catch(err => {
      console.warn('[Axios API] Lease application submit notice:', err.message);
    });

    return application;
  },

  async acceptApplication(applicationId) {
    const listings = readLandListings();
    let updated = false;

    const nextListings = listings.map((land) => ({
      ...land,
      applications: (land.applications || []).map((application) => {
        if (application.id !== applicationId) return application;
        updated = true;
        return {
          ...application,
          status: 'Agreement Finalized',
          sampleAgreement: createAgreement(land, application),
        };
      }),
    }));

    if (!updated) {
      throw new Error('The tenant application could not be found.');
    }
    saveLandListings(nextListings);

    // Axios call to backend
    landApi.acceptApplication(applicationId).catch(err => {
      console.warn('[Axios API] Lease application accept notice:', err.message);
    });
  },

  async negotiateApplication(applicationId, counterRent) {
    const listings = readLandListings();
    let updated = false;

    const nextListings = listings.map((land) => ({
      ...land,
      applications: (land.applications || []).map((application) => {
        if (application.id !== applicationId) return application;
        updated = true;
        return {
          ...application,
          offeredRent: Number(counterRent),
          status: 'Under Negotiation',
          date: new Date().toLocaleDateString(),
        };
      }),
    }));

    if (!updated) {
      throw new Error('The tenant application could not be found.');
    }
    saveLandListings(nextListings);

    // Axios call to backend
    landApi.negotiateApplication(applicationId, counterRent).catch(err => {
      console.warn('[Axios API] Lease application negotiate notice:', err.message);
    });
  },
};
