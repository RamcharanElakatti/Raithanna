import { memoryStore } from '../../../services/dataStore.js';
import { getCurrentUser, setCurrentUser } from '../../../services/authSession.js';
import { userApi } from '../../../services/api.js';

const VENDOR_PROFILES_KEY = 'raithanna-agent-vendor-profiles';
const VENDOR_STATUSES_KEY = 'raithanna-agent-vendor-statuses';
export const VENDOR_PROFILES_UPDATED_EVENT = 'raithanna-agent-vendor-profiles-updated';

function readArray(key) {
  try {
    const saved = memoryStore.getItem(key);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed;
  } catch (error) {
    return [];
  }
}

function readStatusOverrides() {
  try {
    const saved = memoryStore.getItem(VENDOR_STATUSES_KEY);
    if (!saved) return {};
    const parsed = JSON.parse(saved);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed;
  } catch (error) {
    return {};
  }
}

export function getAgentVendorProfiles() {
  const profiles = readArray(VENDOR_PROFILES_KEY);
  try {
    const currentUser = getCurrentUser();
    if (currentUser?.role === 'Vendor') {
      const currentProfile = createVendorRegistration(currentUser);
      if (!profiles.some((profile) => profile.id === currentProfile.id)) {
        profiles.push(currentProfile);
      }
    }
  } catch (error) {
    console.error('Could not read the current vendor account.', error);
  }

  const statuses = readStatusOverrides();
  return profiles.map((profile) => ({
    ...profile,
    status: statuses[profile.id] || profile.status || 'Pending',
  }));
}

export function createVendorRegistration(user) {
  const identity = (user.email || user.mobile || user.fullName || 'vendor')
    .trim()
    .toLowerCase();
  const vendorTypes = (Array.isArray(user.vendorTypes)
    ? user.vendorTypes
    : String(user.vendorTypes || '').split(',')
  )
    .map((type) => String(type).trim())
    .filter(Boolean);
  const primaryVendorType = String(user.vendorType || vendorTypes[0] || '').trim();
  const additionalVendorTypes = [...new Set(vendorTypes.filter((type) => type !== primaryVendorType))];
  if (primaryVendorType && !vendorTypes.includes(primaryVendorType)) {
    vendorTypes.unshift(primaryVendorType);
  }

  const registeredAt = user.vendorRegisteredAt || new Date().toISOString();
  const registeredDate = new Date(registeredAt);
  const registrationDate = Number.isNaN(registeredDate.getTime())
    ? 'Not provided'
    : registeredDate.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

  return {
    id: `vendor-${identity}`,
    name: user.fullName || user.name || 'Vendor',
    businessName: user.businessName || user.companyName || user.fullName || user.name || 'Business name not provided',
    email: user.email || '',
    phone: user.mobile || user.phone || '',
    role: user.role || 'Vendor',
    vendorType: primaryVendorType || 'Not provided',
    categories: [...new Set([primaryVendorType, ...additionalVendorTypes].filter(Boolean))],
    state: user.state || '',
    mandal: user.mandal || '',
    village: user.village || '',
    location: [user.village, user.mandal, user.district, user.state].filter(Boolean).join(', ') || 'Location not provided',
    district: user.district || 'Not provided',
    serviceArea: user.serviceArea || user.district || 'Not provided',
    offerings: [],
    products: [],
    availability: 'Pending approval',
    rating: 'New',
    status: user.vendorApprovalStatus || 'Pending',
    registeredAt,
    registrationDate,
    registrationFields: [
      ['Primary Vendor Type', primaryVendorType || 'Not provided'],
      ['Additional Vendor Types', additionalVendorTypes.join(', ') || 'None'],
      ['Full Name', user.fullName || user.name || 'Not provided'],
      ['Role', user.role || 'Vendor'],
      ['Mobile', user.mobile || user.phone || 'Not provided'],
      ['Email', user.email || 'Not provided'],
      ['State', user.state || 'Not provided'],
      ['District', user.district || 'Not provided'],
      ['Mandal', user.mandal || 'Not provided'],
      ['Village', user.village || 'Not provided'],
      ['Registration Date', registrationDate],
    ],
    source: 'registration',
  };
}

export function saveVendorRegistration(user) {
  const profiles = readArray(VENDOR_PROFILES_KEY);
  const profile = createVendorRegistration(user);
  const nextProfiles = [
    ...profiles.filter((existing) => existing.id !== profile.id),
    profile,
  ];
  memoryStore.setItem(VENDOR_PROFILES_KEY, JSON.stringify(nextProfiles));
}

export function updateAgentVendorStatus(profile, status) {
  const allowedStatuses = ['Active', 'Rejected', 'Blocked'];
  if (!allowedStatuses.includes(status)) {
    throw new Error(`Unsupported vendor status: ${status}`);
  }

  const profiles = readArray(VENDOR_PROFILES_KEY);
  const existing = profiles.find((item) => item.id === profile.id);
  const nextProfiles = existing
    ? profiles.map((item) => (item.id === profile.id ? { ...item, status } : item))
    : [...profiles, { ...profile, status }];
  const statuses = readStatusOverrides();

  try {
    memoryStore.setItem(VENDOR_PROFILES_KEY, JSON.stringify(nextProfiles));
    memoryStore.setItem(
      VENDOR_STATUSES_KEY,
      JSON.stringify({ ...statuses, [profile.id]: status }),
    );

    const currentUser = getCurrentUser();
    if (
      currentUser?.role === 'Vendor' &&
      profile.id === createVendorRegistration(currentUser).id
    ) {
      setCurrentUser({ ...currentUser, vendorApprovalStatus: status });
    }
    window.dispatchEvent(new Event(VENDOR_PROFILES_UPDATED_EVENT));

    if (profile.userId) {
      userApi.updateVendorStatus(profile.userId, status).catch(err => {
        console.warn('[Axios API] Vendor status update notice:', err.message);
      });
    }
  } catch (error) {
    console.error('Could not save the vendor approval status.', error);
  }
}
