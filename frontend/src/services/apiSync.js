/**
 * Raithanna Real-Time Backend API Synchronizer
 * Connects frontend state directly with Spring Boot REST APIs and MySQL.
 * Single source of truth: MySQL. Zero browser localStorage persistence.
 */

import { syncPlatformDataFromBackend, memoryStore } from './dataStore.js';

export async function clearAllLocalDummyData() {
  memoryStore.clear();
}

export async function syncFromBackend() {
  await syncPlatformDataFromBackend();
}

// Auto-run on load
if (typeof window !== 'undefined') {
  syncFromBackend();
}
