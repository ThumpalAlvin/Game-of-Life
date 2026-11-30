/**
 * Cross-Device Sync & Backup Manager for "Game of Life"
 * Separates:
 * 1. Local JSON Export & Import with strict schema validation and preview diffing
 * 2. Lightweight Cloud Sync (Supabase REST & Firebase Realtime DB REST) via .env or local config
 *    (Zero hardcoded credentials, controlled on-demand or on-load sync, timestamp conflict protection)
 */

import {
  calculateXpStats,
  getInitialState,
} from './gamification.js';
import { normalizeQuest } from './questDetails.js';

export const SYNC_CONFIG_STORAGE_KEY = 'game_of_life_cloud_sync_config_v1';
export const EXPORT_SCHEMA_VERSION = '1.3.0';

/**
 * Stamps a state object with an updated ISO timestamp (`updatedAt`).
 * @param {object} state
 * @param {string} [isoString]
 * @returns {object}
 */
export function stampStateUpdatedAt(state, isoString = new Date().toISOString()) {
  if (!state || typeof state !== 'object') return state;
  return {
    ...state,
    updatedAt: isoString,
  };
}

/**
 * Parses an ISO date string or timestamp into epoch milliseconds (0 if invalid/missing).
 * @param {string|number|null|undefined} ts
 * @returns {number}
 */
export function parseTimestampMs(ts) {
  if (!ts) return 0;
  if (typeof ts === 'number') return Number.isFinite(ts) ? ts : 0;
  const parsed = Date.parse(String(ts));
  return Number.isNaN(parsed) ? 0 : parsed;
}

/**
 * Formats an ISO timestamp into a readable Indonesian date-time string.
 * @param {string|null|undefined} isoStr
 * @returns {string}
 */
export function formatSyncTimestamp(isoStr) {
  const ms = parseTimestampMs(isoStr);
  if (!ms) return 'Belum tercatat';
  return new Date(ms).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

/**
 * Compares local and incoming/remote timestamps (`updatedAt`) to prevent accidental overwrites.
 * @param {object} localState
 * @param {object} incomingState
 * @returns {{
 *   decision: 'incoming_newer' | 'local_newer' | 'equal',
 *   localMs: number,
 *   incomingMs: number,
 *   diffSeconds: number
 * }}
 */
export function compareSyncTimestamps(localState, incomingState) {
  const localMs = parseTimestampMs(localState?.updatedAt);
  const incomingMs = parseTimestampMs(incomingState?.updatedAt);
  const diffSeconds = Math.round((incomingMs - localMs) / 1000);

  if (incomingMs > localMs) {
    return {
      decision: 'incoming_newer',
      localMs,
      incomingMs,
      diffSeconds,
    };
  }
  if (localMs > incomingMs) {
    return {
      decision: 'local_newer',
      localMs,
      incomingMs,
      diffSeconds,
    };
  }
  return {
    decision: 'equal',
    localMs,
    incomingMs,
    diffSeconds: 0,
  };
}

/**
 * Creates a portable, versioned JSON export bundle from the current application state.
 * @param {object} state
 * @returns {object}
 */
export function createExportBundle(state) {
  const nowIso = new Date().toISOString();
  const safeState = {
    ...state,
    updatedAt: state?.updatedAt || nowIso,
  };

  return {
    app: 'game-of-life',
    schemaVersion: EXPORT_SCHEMA_VERSION,
    exportedAt: nowIso,
    updatedAt: safeState.updatedAt,
    data: safeState,
  };
}

/**
 * Triggers a browser download of the entire application state as a `.json` file.
 * @param {object} state
 */
export function downloadProgressJson(state) {
  const bundle = createExportBundle(state);
  const jsonString = JSON.stringify(bundle, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const datePart = state?.currentDate || new Date().toISOString().slice(0, 10);

  const link = document.createElement('a');
  link.href = url;
  link.download = `game-of-life-progress-${datePart}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return bundle;
}

/**
 * Validates and normalizes an imported JSON string or object before allowing any state overwrite.
 * Supports both wrapped export bundles (`{ app: 'game-of-life', data: {...} }`) and raw state objects.
 *
 * @param {string|object} rawInput
 * @returns {{
 *   valid: boolean,
 *   error: string | null,
 *   normalizedState: object | null,
 *   summary: {
 *     level: number,
 *     totalXp: number,
 *     dailyStrike: number,
 *     currentDate: string,
 *     currentDay: number | null,
 *     durationDays: number | null,
 *     questsCount: number,
 *     completedQuestsCount: number,
 *     habitsCount: number,
 *     endGoalTitle: string,
 *     updatedAt: string | null
 *   } | null
 * }}
 */
export function validateAndParseProgressJson(rawInput) {
  if (!rawInput) {
    return {
      valid: false,
      error: 'Data JSON kosong. Pilih file .json atau tempel isi JSON terlebih dahulu.',
      normalizedState: null,
      summary: null,
    };
  }

  let parsed = null;
  try {
    parsed = typeof rawInput === 'string' ? JSON.parse(rawInput) : rawInput;
  } catch (err) {
    return {
      valid: false,
      error: 'Format file bukan JSON yang valid (Syntax Error).',
      normalizedState: null,
      summary: null,
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      valid: false,
      error: 'Struktur JSON tidak dikenali sebagai data Game of Life.',
      normalizedState: null,
      summary: null,
    };
  }

  // Unwrap if wrapped in export bundle { app, schemaVersion, data }
  const candidate =
    parsed.data && typeof parsed.data === 'object' && !Array.isArray(parsed.data)
      ? parsed.data
      : parsed;

  // Validate required core fields
  const hasValidXp =
    typeof candidate.totalXp === 'number' &&
    Number.isFinite(candidate.totalXp) &&
    candidate.totalXp >= 0;
  const hasValidQuests = Array.isArray(candidate.quests);
  const hasValidEndGoal =
    typeof candidate.endGoal === 'string' ||
    (candidate.endGoal && typeof candidate.endGoal.title === 'string');

  if (!hasValidXp || !hasValidQuests || !hasValidEndGoal) {
    return {
      valid: false,
      error:
        'File JSON tidak memiliki struktur wajib Game of Life (totalXp, endGoal, dan daftar quests).',
      normalizedState: null,
      summary: null,
    };
  }

  const fallback = getInitialState();
  const currentDate = candidate.currentDate || fallback.currentDate;
  const updatedAt =
    candidate.updatedAt || parsed.updatedAt || parsed.exportedAt || new Date().toISOString();

  const normalizedQuests = candidate.quests.map((q) => normalizeQuest(q));
  const normalizedRoadmap =
    candidate.roadmap && Array.isArray(candidate.roadmap.days)
      ? {
          ...candidate.roadmap,
          currentDay: Math.max(1, Number(candidate.roadmap.currentDay) || 1),
          durationDays: Math.max(
            1,
            Number(candidate.roadmap.durationDays) || candidate.roadmap.days.length
          ),
          days: candidate.roadmap.days.map((d) => ({
            ...d,
            quests: Array.isArray(d.quests)
              ? d.quests.map((q) => normalizeQuest(q))
              : [],
          })),
        }
      : null;

  const normalizedEndGoal =
    typeof candidate.endGoal === 'string'
      ? {
          title: candidate.endGoal,
          category: 'Tujuan Utama',
          targetNote: 'Fokus konsisten setiap hari untuk mencapai Tujuan Akhir.',
          updatedAt: currentDate,
        }
      : {
          ...fallback.endGoal,
          ...candidate.endGoal,
        };

  const normalizedHabits =
    Array.isArray(candidate.habits) && candidate.habits.length > 0
      ? candidate.habits
      : fallback.habits;

  const normalizedState = {
    ...fallback,
    ...candidate,
    endGoal: normalizedEndGoal,
    totalXp: Math.max(0, Number(candidate.totalXp) || 0),
    dailyStrike: Math.max(0, Number(candidate.dailyStrike) || 0),
    currentDate,
    updatedAt,
    quests: normalizedQuests,
    habits: normalizedHabits,
    roadmap: normalizedRoadmap,
  };

  const xpStats = calculateXpStats(normalizedState.totalXp);

  return {
    valid: true,
    error: null,
    normalizedState,
    summary: {
      level: xpStats.level,
      totalXp: normalizedState.totalXp,
      dailyStrike: normalizedState.dailyStrike,
      currentDate: normalizedState.currentDate,
      currentDay: normalizedRoadmap ? normalizedRoadmap.currentDay : null,
      durationDays: normalizedRoadmap ? normalizedRoadmap.durationDays : null,
      questsCount: normalizedQuests.length,
      completedQuestsCount: normalizedQuests.filter((q) => q.completed).length,
      habitsCount: normalizedHabits.length,
      endGoalTitle: normalizedEndGoal.title,
      updatedAt,
    },
  };
}

/**
 * Summarizes an active local state for side-by-side comparison before import/sync overwrite.
 * @param {object} state
 */
export function buildStateSummary(state) {
  const safe = state || getInitialState();
  const xpStats = calculateXpStats(safe.totalXp);
  const quests = Array.isArray(safe.quests) ? safe.quests : [];
  const habits = Array.isArray(safe.habits) ? safe.habits : [];

  return {
    level: xpStats.level,
    totalXp: safe.totalXp || 0,
    dailyStrike: safe.dailyStrike || 0,
    currentDate: safe.currentDate || '-',
    currentDay: safe.roadmap ? safe.roadmap.currentDay : null,
    durationDays: safe.roadmap ? safe.roadmap.durationDays : null,
    questsCount: quests.length,
    completedQuestsCount: quests.filter((q) => q.completed).length,
    habitsCount: habits.length,
    endGoalTitle: safe.endGoal?.title || '-',
    updatedAt: safe.updatedAt || null,
  };
}

// ============================================================================
// 2. LIGHTWEIGHT CLOUD SYNC MODULE (Firebase Realtime DB REST / Supabase REST)
//    Reads defaults from .env (VITE_FIREBASE_DB_URL / VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY)
//    or user's local browser settings. Never hardcoded!
// ============================================================================

/**
 * Reads default cloud configuration from Vite .env variables (if provided) merged with localStorage settings.
 * @returns {{
 *   provider: 'firebase' | 'supabase',
 *   profileId: string,
 *   firebaseDbUrl: string,
 *   supabaseUrl: string,
 *   supabaseAnonKey: string,
 *   supabaseTable: string,
 *   syncOnLoad: boolean,
 *   lastSyncedAt: string | null
 * }}
 */
export function getCloudSyncConfig() {
  let envFirebaseUrl = '';
  let envSupabaseUrl = '';
  let envSupabaseKey = '';
  let envProfileId = '';

  try {
    if (typeof import.meta !== 'undefined' && import.meta.env) {
      envFirebaseUrl = String(import.meta.env.VITE_FIREBASE_DB_URL || '').trim();
      envSupabaseUrl = String(import.meta.env.VITE_SUPABASE_URL || '').trim();
      envSupabaseKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
      envProfileId = String(import.meta.env.VITE_SYNC_PROFILE_ID || '').trim();
    }
  } catch (e) {
    // Ignore in non-Vite environments
  }

  const defaults = {
    provider: envSupabaseUrl ? 'supabase' : 'firebase',
    profileId: envProfileId || '',
    firebaseDbUrl: envFirebaseUrl,
    supabaseUrl: envSupabaseUrl,
    supabaseAnonKey: envSupabaseKey,
    supabaseTable: 'game_of_life_sync',
    syncOnLoad: false,
    lastSyncedAt: null,
  };

  try {
    const raw = window.localStorage.getItem(SYNC_CONFIG_STORAGE_KEY);
    if (!raw) return defaults;
    const saved = JSON.parse(raw);
    return {
      ...defaults,
      ...saved,
      firebaseDbUrl: saved.firebaseDbUrl || defaults.firebaseDbUrl,
      supabaseUrl: saved.supabaseUrl || defaults.supabaseUrl,
      supabaseAnonKey: saved.supabaseAnonKey || defaults.supabaseAnonKey,
      profileId: saved.profileId || defaults.profileId,
    };
  } catch (e) {
    return defaults;
  }
}

/**
 * Saves the user's cloud sync configuration in localStorage.
 * @param {object} configUpdate
 */
export function saveCloudSyncConfig(configUpdate) {
  const current = getCloudSyncConfig();
  const merged = {
    ...current,
    ...configUpdate,
    profileId: String(configUpdate.profileId ?? current.profileId)
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '-'),
  };
  try {
    window.localStorage.setItem(SYNC_CONFIG_STORAGE_KEY, JSON.stringify(merged));
  } catch (e) {
    console.error('Failed to save cloud sync config:', e);
  }
  return merged;
}

/**
 * Checks whether the current cloud configuration has a valid endpoint and profileId ready to sync.
 * @param {object} [config]
 * @returns {boolean}
 */
export function isCloudSyncConfigured(config = getCloudSyncConfig()) {
  if (!config || !config.profileId || !config.profileId.trim()) return false;
  if (config.provider === 'firebase') {
    return Boolean(
      config.firebaseDbUrl &&
        config.firebaseDbUrl.trim().startsWith('https://')
    );
  }
  if (config.provider === 'supabase') {
    return Boolean(
      config.supabaseUrl &&
        config.supabaseUrl.trim().startsWith('https://') &&
        config.supabaseAnonKey &&
        config.supabaseAnonKey.trim().length > 10
    );
  }
  return false;
}

/**
 * Fetches the remote snapshot for `config.profileId` from Firebase Realtime DB or Supabase REST API.
 * @param {object} config
 * @returns {Promise<object|null>} Remote export bundle or null if not found yet
 */
export async function fetchCloudSnapshot(config) {
  const cleanProfileId = encodeURIComponent(config.profileId.trim());

  if (config.provider === 'firebase') {
    const baseUrl = config.firebaseDbUrl.trim().replace(/\/+$/, '');
    const endpoint = `${baseUrl}/game_of_life_profiles/${cleanProfileId}.json`;
    const res = await fetch(endpoint, { method: 'GET' });
    if (!res.ok) {
      throw new Error(`Firebase GET gagal (HTTP ${res.status})`);
    }
    const data = await res.json();
    return data || null;
  }

  if (config.provider === 'supabase') {
    const baseUrl = config.supabaseUrl.trim().replace(/\/+$/, '');
    const table = (config.supabaseTable || 'game_of_life_sync').trim();
    const endpoint = `${baseUrl}/rest/v1/${table}?profile_id=eq.${cleanProfileId}&select=payload,updated_at&limit=1`;
    const res = await fetch(endpoint, {
      method: 'GET',
      headers: {
        apikey: config.supabaseAnonKey.trim(),
        Authorization: `Bearer ${config.supabaseAnonKey.trim()}`,
        Accept: 'application/json',
      },
    });
    if (!res.ok) {
      throw new Error(`Supabase GET gagal (HTTP ${res.status})`);
    }
    const rows = await res.json();
    if (!Array.isArray(rows) || rows.length === 0) return null;
    return rows[0].payload || null;
  }

  throw new Error('Provider Cloud Sync tidak dikenali.');
}

/**
 * Pushes the local state bundle to Firebase Realtime DB or Supabase REST API for `config.profileId`.
 * @param {object} config
 * @param {object} localState
 * @returns {Promise<object>} The uploaded bundle
 */
export async function pushCloudSnapshot(config, localState) {
  const cleanProfileId = config.profileId.trim();
  const bundle = createExportBundle(localState);

  if (config.provider === 'firebase') {
    const baseUrl = config.firebaseDbUrl.trim().replace(/\/+$/, '');
    const endpoint = `${baseUrl}/game_of_life_profiles/${encodeURIComponent(
      cleanProfileId
    )}.json`;
    const res = await fetch(endpoint, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bundle),
    });
    if (!res.ok) {
      throw new Error(`Firebase PUT gagal (HTTP ${res.status})`);
    }
    return bundle;
  }

  if (config.provider === 'supabase') {
    const baseUrl = config.supabaseUrl.trim().replace(/\/+$/, '');
    const table = (config.supabaseTable || 'game_of_life_sync').trim();
    const endpoint = `${baseUrl}/rest/v1/${table}?on_conflict=profile_id`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        apikey: config.supabaseAnonKey.trim(),
        Authorization: `Bearer ${config.supabaseAnonKey.trim()}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        profile_id: cleanProfileId,
        updated_at: bundle.updatedAt,
        payload: bundle,
      }),
    });
    if (!res.ok) {
      throw new Error(`Supabase UPSERT gagal (HTTP ${res.status})`);
    }
    return bundle;
  }

  throw new Error('Provider Cloud Sync tidak dikenali.');
}

/**
 * Smart Timestamp-Aware Cloud Sync (`syncProgressWithCloud`):
 * - Controlled & quota-friendly: only called when user clicks "Sync Progress" or optionally once on app load.
 * - Compares `localState.updatedAt` vs `remoteState.updatedAt`:
 *   1. If no remote record exists yet -> Pushes localState to cloud.
 *   2. If localState.updatedAt > remoteState.updatedAt -> Pushes localState to cloud.
 *   3. If remoteState.updatedAt > localState.updatedAt -> Returns remoteState (or prompts confirmation if forceConfirm=true).
 *   4. If equal -> Does nothing (0 extra writes).
 *
 * @param {{
 *   localState: object,
 *   config?: object,
 *   direction?: 'auto' | 'push' | 'pull'
 * }} params
 * @returns {Promise<{
 *   action: 'pushed' | 'pulled' | 'up_to_date',
 *   syncedState: object,
 *   remoteSummary: object | null,
 *   message: string
 * }>}
 */
export async function syncProgressWithCloud({
  localState,
  config = getCloudSyncConfig(),
  direction = 'auto',
}) {
  if (!isCloudSyncConfigured(config)) {
    throw new Error(
      'Lengkapi ID Profil dan URL Cloud Sync (Firebase / Supabase) terlebih dahulu.'
    );
  }

  const nowIso = new Date().toISOString();

  if (direction === 'push') {
    const stamped = stampStateUpdatedAt(localState, localState.updatedAt || nowIso);
    await pushCloudSnapshot(config, stamped);
    saveCloudSyncConfig({ lastSyncedAt: nowIso });
    return {
      action: 'pushed',
      syncedState: stamped,
      remoteSummary: buildStateSummary(stamped),
      message: `Progress lokal (ID: "${config.profileId}") berhasil di-upload ke Cloud!`,
    };
  }

  const remoteBundle = await fetchCloudSnapshot(config);

  if (!remoteBundle) {
    if (direction === 'pull') {
      throw new Error(
        `Belum ada data tersimpan di Cloud untuk ID Profil "${config.profileId}".`
      );
    }
    // Auto mode: initialize cloud profile with local data
    const stamped = stampStateUpdatedAt(localState, localState.updatedAt || nowIso);
    await pushCloudSnapshot(config, stamped);
    saveCloudSyncConfig({ lastSyncedAt: nowIso });
    return {
      action: 'pushed',
      syncedState: stamped,
      remoteSummary: buildStateSummary(stamped),
      message: `Profil baru "${config.profileId}" dibuat di Cloud dan data lokal berhasil disimpan.`,
    };
  }

  const validation = validateAndParseProgressJson(remoteBundle);
  if (!validation.valid || !validation.normalizedState) {
    throw new Error(
      validation.error || 'Data di Cloud tidak valid.'
    );
  }

  const remoteState = validation.normalizedState;

  if (direction === 'pull') {
    saveCloudSyncConfig({ lastSyncedAt: nowIso });
    return {
      action: 'pulled',
      syncedState: remoteState,
      remoteSummary: validation.summary,
      message: `Progress dari Cloud (ID: "${config.profileId}") berhasil dimuat ke perangkat ini!`,
    };
  }

  // Auto mode: compare updatedAt timestamps so older data never overwrites newer data
  const comparison = compareSyncTimestamps(localState, remoteState);

  if (comparison.decision === 'incoming_newer') {
    saveCloudSyncConfig({ lastSyncedAt: nowIso });
    return {
      action: 'pulled',
      syncedState: remoteState,
      remoteSummary: validation.summary,
      message: `Data Cloud lebih baru (${formatSyncTimestamp(
        remoteState.updatedAt
      )}). Progress perangkat ini otomatis diperbarui dari Cloud!`,
    };
  }

  if (comparison.decision === 'local_newer') {
    await pushCloudSnapshot(config, localState);
    saveCloudSyncConfig({ lastSyncedAt: nowIso });
    return {
      action: 'pushed',
      syncedState: localState,
      remoteSummary: buildStateSummary(localState),
      message: `Data perangkat ini lebih baru (${formatSyncTimestamp(
        localState.updatedAt
      )}). Progress terbaru berhasil di-upload ke Cloud!`,
    };
  }

  saveCloudSyncConfig({ lastSyncedAt: nowIso });
  return {
    action: 'up_to_date',
    syncedState: localState,
    remoteSummary: validation.summary,
    message: `Data lokal dan Cloud sudah sinkron (terakhir diperbarui: ${formatSyncTimestamp(
      localState.updatedAt
    )}).`,
  };
}
