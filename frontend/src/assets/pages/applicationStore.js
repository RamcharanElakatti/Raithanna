import { agentApi } from '../../services/api.js';
import {
  FARMER_CROP_NEEDS_CACHE_PREFIX,
  memoryStore,
} from '../../services/dataStore.js';
import { getCurrentUser } from '../../services/authSession.js';

const AGENT_REQUESTS_KEY = 'raithanna-agent-requests';
const FARMER_CROP_NEEDS_KEY = 'raithanna-farmer-crop-needs';
const FARM_VISIT_REQUESTS_KEY = 'farm-visit-requests-v1';
export const FARM_VISIT_REQUESTS_UPDATED_EVENT = 'raithanna-farm-visit-requests-updated';
const FARMER_CONTACT_REQUESTS_KEY = 'raithanna-farmer-contact-requests';
const AGENT_APPLICATIONS_KEY = 'raithanna-agent-applications';

function readArray(key, label) {
  const savedValue = memoryStore.getItem(key);
  if (!savedValue) {
    return [];
  }
  try {
    const parsedValue = JSON.parse(savedValue);
    if (!Array.isArray(parsedValue)) {
      return [];
    }
    return parsedValue;
  } catch (e) {
    return [];
  }
}

function readFarmVisitRequests() {
  if (typeof window === 'undefined') return [];

  try {
    let savedValue = window.localStorage.getItem(FARM_VISIT_REQUESTS_KEY);
    if (!savedValue) {
      savedValue = window.sessionStorage.getItem(FARM_VISIT_REQUESTS_KEY);
    }
    if (!savedValue) {
      savedValue = memoryStore.getItem('raithanna-farm-visit-requests');
    }
    if (savedValue) {
      window.localStorage.setItem(FARM_VISIT_REQUESTS_KEY, savedValue);
    }
    if (!savedValue) return [];

    const requests = JSON.parse(savedValue);
    if (!Array.isArray(requests)) {
      throw new Error('Saved farm visit requests are not in the expected format.');
    }
    return requests;
  } catch (error) {
    console.error('Unable to read saved farm visit requests.', error);
    throw new Error('Saved farm visit requests could not be read from this browser.');
  }
}

function writeFarmVisitRequests(requests) {
  try {
    window.localStorage.setItem(FARM_VISIT_REQUESTS_KEY, JSON.stringify(requests));
  } catch (error) {
    console.error('Unable to save farm visit requests in this browser.', error);
    throw new Error('Farm visit requests could not be saved in this browser.');
  }
}

export function getAgentRequestsFromStorage() {
  return readArray(AGENT_REQUESTS_KEY, 'farmer requests');
}

export function getAgentApplicationsFromStorage() {
  return readArray(AGENT_APPLICATIONS_KEY, 'agent applications');
}

export function updateAgentApplicationStatusInStorage(applicationId, status, rejectionReason = '') {
  const applications = getAgentApplicationsFromStorage();
  const applicationIndex = applications.findIndex((application) => application.id === applicationId);
  if (applicationIndex === -1) {
    throw new Error('The agent application could not be found.');
  }

  const application = applications[applicationIndex];
  const updatedApplication = {
    ...application,
    status,
    rejectionReason: status === 'Rejected' ? rejectionReason.trim() : '',
    reviewedAt: new Date().toISOString(),
    ...(status === 'Active' && !application.accountId
      ? { accountId: `RA-AG-${String(Date.now()).slice(-6)}` }
      : {}),
  };
  applications[applicationIndex] = updatedApplication;
  memoryStore.setItem(AGENT_APPLICATIONS_KEY, JSON.stringify(applications));
  window.dispatchEvent(new Event('raithanna-agent-applications-updated'));

  // Sync to backend
  agentApi.updateApplicationStatus(applicationId, status).catch(err => {
    console.warn('[Axios API] Agent application status notice:', err.message);
  });

  return updatedApplication;
}

export function saveAgentRequestsToStorage(requests) {
  if (!Array.isArray(requests)) return;
  memoryStore.setItem(AGENT_REQUESTS_KEY, JSON.stringify(requests));
  window.dispatchEvent(new Event('raithanna-agent-requests-updated'));
}

function getCropNeedsKey(userId) {
  const effectiveId = userId || getCurrentUser()?.id;
  return effectiveId ? `${FARMER_CROP_NEEDS_KEY}-${effectiveId}` : null;
}

function getPersistentCropNeeds(userId) {
  if (typeof window === 'undefined' || !userId) {
    return [];
  }

  try {
    const savedValue = window.localStorage.getItem(
      `${FARMER_CROP_NEEDS_CACHE_PREFIX}-${userId}`,
    );
    const parsedValue = savedValue ? JSON.parse(savedValue) : [];
    return Array.isArray(parsedValue) ? parsedValue : [];
  } catch (error) {
    console.warn('Unable to read the saved crop needs cache.', error);
    return [];
  }
}

export function mergeFarmerCropNeeds(savedNeeds, remoteNeeds) {
  const mergedById = new Map();
  const withoutIds = [];
  const allNeeds = [
    ...(Array.isArray(savedNeeds) ? savedNeeds : []),
    ...(Array.isArray(remoteNeeds) ? remoteNeeds : []),
  ];

  allNeeds
    .filter((need) => need && typeof need === 'object')
    .forEach((need) => {
      if (need.id === undefined || need.id === null || need.id === '') {
        withoutIds.push(need);
        return;
      }

      const id = String(need.id);
      mergedById.set(id, { ...mergedById.get(id), ...need });
    });

  return [...mergedById.values(), ...withoutIds];
}

export function getFarmerCropNeedsFromStorage(userId) {
  const key = getCropNeedsKey(userId);
  if (!key) {
    return [];
  }
  const effectiveId = userId || getCurrentUser()?.id;
  const needs = mergeFarmerCropNeeds(
    getPersistentCropNeeds(effectiveId),
    readArray(key, 'crop needs'),
  );
  return needs.map((need) => ({
    ...need,
    crop: need.crop || need.cropName || 'Crop Need',
    cropName: need.cropName || need.crop || 'Crop Need',
    landSize: need.landSize || '',
    soil: need.soil || need.soilType || '',
    stage: need.stage || '',
    needs: (need.needs && typeof need.needs === 'object') ? need.needs : {},
    progress: (need.progress && typeof need.progress === 'object') ? need.progress : {
      submitted: false,
      agentNotified: false,
      needStatuses: {},
      completed: false,
    },
  }));
}

export function saveFarmerCropNeedsToStorage(cropNeeds, userId) {
  const key = getCropNeedsKey(userId);
  if (!key) {
    return;
  }
  const serializedNeeds = JSON.stringify(cropNeeds);
  memoryStore.setItem(key, serializedNeeds);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        `${FARMER_CROP_NEEDS_CACHE_PREFIX}-${userId || getCurrentUser()?.id}`,
        serializedNeeds,
      );
    } catch (error) {
      console.warn('Unable to persist the crop needs browser cache.', error);
    }
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('raithanna-farmer-crop-needs-updated', {
      detail: { userId: userId || getCurrentUser()?.id }
    }));
  }
}

export async function createFarmVisitRequest(request) {
  const savedRequest = {
    ...request,
    id: `farm-visit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    status: 'pending',
    submittedAt: new Date().toISOString(),
  };
  const requests = readFarmVisitRequests();
  requests.push(savedRequest);
  writeFarmVisitRequests(requests);
  window.dispatchEvent(new Event(FARM_VISIT_REQUESTS_UPDATED_EVENT));
  return savedRequest;
}

export function getFarmVisitRequestsFromStorage() {
  return readFarmVisitRequests();
}

export function addFarmContactRequestToStorage(request) {
  const requests = readArray(FARMER_CONTACT_REQUESTS_KEY, 'farmer contact requests');
  requests.push(request);
  memoryStore.setItem(FARMER_CONTACT_REQUESTS_KEY, JSON.stringify(requests));
}

export function cancelFarmVisitRequestInStorage(requestId) {
  return updateFarmVisitRequestStatusInStorage(requestId, 'cancelled');
}

export function updateFarmVisitRequestStatusInStorage(requestId, status) {
  const requests = readFarmVisitRequests();
  const requestIndex = requests.findIndex(({ id }) => id === requestId);
  if (requestIndex === -1) {
    throw new Error('The farm visit request could not be found.');
  }
  const updatedRequest = {
    ...requests[requestIndex],
    status,
    updatedAt: new Date().toISOString(),
  };
  requests[requestIndex] = updatedRequest;
  writeFarmVisitRequests(requests);
  window.dispatchEvent(new Event(FARM_VISIT_REQUESTS_UPDATED_EVENT));
  return updatedRequest;
}
