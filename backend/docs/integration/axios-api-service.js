/**
 * Raithanna Production Axios API Integration Client
 * Base URL: http://localhost:8080/api
 */

import axios from 'axios';

const API_BASE_URL = 'http://localhost:8080/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
  try {
    const user = JSON.parse(localStorage.getItem('raithannaUser') || 'null');
    if (user?.token) {
      config.headers.Authorization = `Bearer ${user.token}`;
    }
  } catch (e) {
    // ignore
  }
  return config;
});

// Authentication APIs
export const authApi = {
  sendOtp: (mobile) => apiClient.post('/auth/otp', { mobile }),
  login: (credentials) => apiClient.post('/auth/login', credentials),
  register: (userData) => apiClient.post('/auth/register', userData),
};

// Users & Profile APIs
export const userApi = {
  getAllUsers: () => apiClient.get('/users'),
  getUserByMobile: (mobile) => apiClient.get(`/users/mobile/${mobile}`),
  updateProfile: (mobile, updates) => apiClient.put(`/users/profile?mobile=${mobile}`, updates),
};

// Land Tenancy APIs
export const landApi = {
  getAllLands: () => apiClient.get('/land-listings'),
  getAvailableLands: () => apiClient.get('/land-listings/available'),
  getOwnerLands: (ownerId) => apiClient.get(`/land-listings/owner/${ownerId}`),
  getLandById: (id) => apiClient.get(`/land-listings/${id}`),
  createLand: (data) => apiClient.post('/land-listings', data),
  updateLand: (id, data) => apiClient.put(`/land-listings/${id}`, data),
  deleteLand: (id) => apiClient.delete(`/land-listings/${id}`),
  getTenantApplications: (phone) => apiClient.get(`/lease-applications/tenant/${phone}`),
  submitApplication: (listingId, data) => apiClient.post(`/land-listings/${listingId}/applications`, data),
  negotiateApplication: (id, counterRent) => apiClient.put(`/lease-applications/${id}/negotiate`, { counterRent }),
  acceptApplication: (id) => apiClient.put(`/lease-applications/${id}/accept`),
};

// Business Listings (Crops, Value Addition, Inventory, Storage, Projects)
export const businessListingApi = {
  getListings: (type = 'crops') => apiClient.get(`/business-listings?type=${type}`),
  getListingById: (id) => apiClient.get(`/business-listings/${id}`),
  createListing: (type, data) => apiClient.post(`/business-listings?type=${type}`, data),
  createBatchListings: (type, list) => apiClient.post(`/business-listings/batch?type=${type}`, list),
  updateListing: (type, id, data) => apiClient.put(`/business-listings/${id}?type=${type}`, data),
  deleteListing: (type, id) => apiClient.delete(`/business-listings/${id}?type=${type}`),
};

// Soil Testing APIs
export const soilTestingApi = {
  getRequests: () => apiClient.get('/soil-tests/requests'),
  createRequest: (data) => apiClient.post('/soil-tests/requests', data),
  acceptRequest: (id, testerId) => apiClient.put(`/soil-tests/requests/${id}/accept`, { testerId }),
  getReports: () => apiClient.get('/soil-tests/reports'),
  createReport: (data) => apiClient.post('/soil-tests/reports', data),
};

// Crop Disease APIs
export const cropDiseaseApi = {
  getRequests: () => apiClient.get('/crop-diseases/requests'),
  getFarmerRequests: (farmerKey) => apiClient.get(`/crop-diseases/requests/farmer/${farmerKey}`),
  createRequest: (data) => apiClient.post('/crop-diseases/requests', data),
  getReports: () => apiClient.get('/crop-diseases/reports'),
  createReport: (data) => apiClient.post('/crop-diseases/reports', data),
};

// Daily Updates APIs
export const dailyUpdateApi = {
  getAllUpdates: () => apiClient.get('/daily-updates'),
  createUpdate: (data) => apiClient.post('/daily-updates', data),
  deleteUpdate: (id) => apiClient.delete(`/daily-updates/${id}`),
};

// Vendor Services APIs
export const vendorServiceApi = {
  getServices: (type) => apiClient.get(type ? `/vendor-services?type=${type}` : '/vendor-services'),
  createService: (data) => apiClient.post('/vendor-services', data),
  bulkSaveServices: (type, list) => apiClient.post(`/vendor-services/bulk?type=${type}`, list),
  deleteService: (id) => apiClient.delete(`/vendor-services/${id}`),
  getMachineryRequests: () => apiClient.get('/vendor-services/machinery-requests'),
  createMachineryRequest: (data) => apiClient.post('/vendor-services/machinery-requests', data),
};

// Agent APIs
export const agentApi = {
  getRequests: () => apiClient.get('/agent/requests'),
  createRequest: (data) => apiClient.post('/agent/requests', data),
  updateRequestStatus: (id, status) => apiClient.patch(`/agent/requests/${id}/status`, { status }),
  getFarmerCropNeeds: () => apiClient.get('/agent/farmer-crop-needs'),
  createFarmerCropNeed: (data) => apiClient.post('/agent/farmer-crop-needs', data),
  getApplications: () => apiClient.get('/agent/applications'),
  submitApplication: (data) => apiClient.post('/agent/applications', data),
};

// Buyer Orders APIs
export const buyerOrderApi = {
  getAllOrders: () => apiClient.get('/buyer-orders'),
  getBuyerOrders: (phone) => apiClient.get(`/buyer-orders/buyer/${phone}`),
  createOrder: (data) => apiClient.post('/buyer-orders', data),
};

// Admin APIs
export const adminApi = {
  getDashboardStats: () => apiClient.get('/admin/dashboard'),
  getSettings: () => apiClient.get('/admin/settings'),
  saveSetting: (key, value) => apiClient.post('/admin/settings', { key, value }),
};

// Bridge API (Single snapshot of live database for seamless zero-code synchronization)
export const bridgeApi = {
  getSnapshot: () => apiClient.get('/bridge/snapshot'),
};

export default apiClient;
