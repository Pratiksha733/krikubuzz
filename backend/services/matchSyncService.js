import { fetchProviderFixtures } from './cricketProvider.js';
import { upsertProviderFixtures } from './fixtureService.js';

let syncTimer = null;
let isSyncing = false;
let lastSyncStatus = {
  lastAttemptAt: null,
  lastSuccessAt: null,
  configured: false,
  upsertedCount: 0,
  error: null,
};

export function getLastSyncStatus() {
  return lastSyncStatus;
}

export async function runMatchSync() {
  if (isSyncing) return lastSyncStatus;
  isSyncing = true;
  lastSyncStatus.lastAttemptAt = new Date().toISOString();

  try {
    const result = await fetchProviderFixtures();
    if (!result.configured) {
      lastSyncStatus = {
        ...lastSyncStatus,
        configured: false,
        upsertedCount: 0,
        error: null,
      };
      return lastSyncStatus;
    }

    const count = await upsertProviderFixtures(result.provider, result.fixtures);
    lastSyncStatus = {
      lastAttemptAt: lastSyncStatus.lastAttemptAt,
      lastSuccessAt: new Date().toISOString(),
      configured: true,
      upsertedCount: count,
      error: null,
    };
    return lastSyncStatus;
  } catch (err) {
    console.error('Match sync failed:', err.message);
    lastSyncStatus = {
      ...lastSyncStatus,
      error: err.message,
    };
    return lastSyncStatus;
  } finally {
    isSyncing = false;
  }
}

export function startMatchSync(intervalMs = 60_000) {
  if (syncTimer) return syncTimer;
  runMatchSync();
  syncTimer = setInterval(() => {
    runMatchSync();
  }, intervalMs);
  return syncTimer;
}
