/**
 * Raithanna Production In-Memory Authentication Session Store
 * Single Source of Truth: MySQL via Spring Boot REST APIs & HttpOnly Cookies
 * Browser localStorage / sessionStorage is completely eliminated.
 */

import { authApi, setAuthToken } from './api';

let currentUser = null;
let initialized = false;
let initPromise = null;

export const AUTH_CHANGE_EVENT = 'raithanna-auth-change';

export function getCurrentUser() {
  return currentUser;
}

export function getStoredUser() {
  return currentUser;
}

export function setCurrentUser(user) {
  currentUser = user;
  if (user?.token) {
    setAuthToken(user.token);
  } else {
    setAuthToken(null);
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(AUTH_CHANGE_EVENT, { detail: user }));
  }
}

export async function fetchCurrentUser() {
  try {
    const res = await authApi.me();
    if (res && res.success && res.data) {
      currentUser = res.data;
      if (currentUser?.token) {
        setAuthToken(currentUser.token);
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(AUTH_CHANGE_EVENT, { detail: currentUser }));
      }
      return currentUser;
    }
  } catch (err) {
    // Unauthenticated or expired session
  }
  currentUser = null;
  setAuthToken(null);
  return null;
}

export async function initAuthSession() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    await fetchCurrentUser();
    initialized = true;
    return currentUser;
  })();
  return initPromise;
}

export async function loginUser(credentials) {
  const res = await authApi.login(credentials);
  if (res && res.success && res.data) {
    setCurrentUser(res.data);
    return res.data;
  }
  throw new Error(res?.message || 'Login failed');
}

export async function registerUser(userData) {
  const res = await authApi.register(userData);
  if (res && res.success && res.data) {
    setCurrentUser(res.data);
    return res.data;
  }
  throw new Error(res?.message || 'Registration failed');
}

export async function logoutUser() {
  try {
    await authApi.logout();
  } catch (err) {
    console.warn('Logout API warning:', err);
  } finally {
    setCurrentUser(null);
  }
}

// Automatically fetch active session on load
if (typeof window !== 'undefined') {
  initAuthSession();
}
