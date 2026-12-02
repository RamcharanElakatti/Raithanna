import { agentApi, farmVisitApi } from '../../services/api.js';
import { memoryStore } from '../../services/dataStore.js';
import { getCurrentUser } from '../../services/authSession.js';

const AGENT_REQUESTS_KEY = 'raithanna-agent-requests';
const FARMER_CROP_NEEDS_KEY = 'raithanna-farmer-crop-needs';
const FARM_VISIT_REQUESTS_KEY = 'raithanna-farm-visit-requests';
export const FARM_VISIT_REQUESTS_UPDATED_EVENT = 'raithanna-farm-visit-requests-updated';
const FARMER_CONTACT_REQUESTS_KEY = 'raithanna-farmer-contact-requests';
const AGENT_APPLICATIONS_KEY = 'raithanna-agent-applications';

function readArray(key) {
  const savedValue = memoryStore.getItem(key);
  if (!savedValue) {
    return [];
  }
  try {
    const parsedValue = JSON.parse(savedValue);
    return Array.isArray(parsedValue) ? parsedValue : [];
  } catch {
    return [];
  }
}

export function getAgentRequestsFromStorage() {
  return readArray(AGENT_REQUESTS_KEY);
}

export function getAgentApplicationsFromStorage() {
  return readArray(AGENT_APPLICATIONS_KEY);
}

export function saveAgentApplicationsToStorage(applications) {
  if (!Array.isArray(applications)) return;
  memoryStore.setItem(AGENT_APPLICATIONS_KEY, JSON.stringify(applications));
  window.dispatchEvent(new Event('raithanna-agent-applications-updated'));
}

export async function updateAgentApplicationStatusInStorage(applicationId, status, rejectionReason = '') {
  const res = await agentApi.updateApplicationStatus(applicationId, status);
  const backendApp = res?.data;

  const applications = getAgentApplicationsFromStorage();
  const nextApplications = applications.map((application) => {
    if (application.id !== applicationId) return application;
    return {
      ...application,
      ...(backendApp || {}),
      status,
      rejectionReason: status === 'Rejected' ? rejectionReason.trim() : '',
      reviewedAt: new Date().toISOString(),
    };
  });
  memoryStore.setItem(AGENT_APPLICATIONS_KEY, JSON.stringify(nextApplications));
  window.dispatchEvent(new Event('raithanna-agent-applications-updated'));
  return backendApp || nextApplications.find((a) => a.id === applicationId);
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
  const needs = readArray(key);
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
  memoryStore.setItem(key, JSON.stringify(Array.isArray(cropNeeds) ? cropNeeds : []));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('raithanna-farmer-crop-needs-updated', {
      detail: { userId: userId || getCurrentUser()?.id }
    }));
  }
}

export async function fetchFarmVisitRequests() {
  const res = await farmVisitApi.getRequests();
  const items = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
  memoryStore.setItem(FARM_VISIT_REQUESTS_KEY, JSON.stringify(items));
  return items;
}

export async function createFarmVisitRequest(request) {
  const res = await farmVisitApi.createRequest(request);
  const savedRequest = res?.data || res;
  const requests = readArray(FARM_VISIT_REQUESTS_KEY);
  memoryStore.setItem(
    FARM_VISIT_REQUESTS_KEY,
    JSON.stringify([savedRequest, ...requests.filter((r) => r.id !== savedRequest.id)]),
  );
  window.dispatchEvent(new Event(FARM_VISIT_REQUESTS_UPDATED_EVENT));
  return savedRequest;
}

export function getFarmVisitRequestsFromStorage() {
  return readArray(FARM_VISIT_REQUESTS_KEY);
}

export function addFarmContactRequestToStorage(request) {
  const requests = readArray(FARMER_CONTACT_REQUESTS_KEY);
  requests.push(request);
  memoryStore.setItem(FARMER_CONTACT_REQUESTS_KEY, JSON.stringify(requests));
}

export function cancelFarmVisitRequestInStorage(requestId) {
  return updateFarmVisitRequestStatusInStorage(requestId, 'cancelled');
}

export async function updateFarmVisitRequestStatusInStorage(requestId, status) {
  const res = await farmVisitApi.updateStatus(requestId, status);
  const updatedRequest = res?.data || { id: requestId, status, updatedAt: new Date().toISOString() };
  const requests = readArray(FARM_VISIT_REQUESTS_KEY);
  const nextRequests = requests.some((r) => r.id === requestId)
    ? requests.map((r) => (r.id === requestId ? { ...r, ...updatedRequest } : r))
    : [updatedRequest, ...requests];
  memoryStore.setItem(FARM_VISIT_REQUESTS_KEY, JSON.stringify(nextRequests));
  window.dispatchEvent(new Event(FARM_VISIT_REQUESTS_UPDATED_EVENT));
  return updatedRequest;
}
