/* =========================================================
   LiftBook – IndexedDB Storage Layer (+ localStorage fallback)
   Includes Analytics, PR detection, JSON Backup & CSV Export
   ========================================================= */

import { SEED_EXERCISES, SEED_ROUTINES, MUSCLES } from './data/exercises-seed.js';

const DB_NAME = 'LiftBookDB';
const DB_VERSION = 1;
const STORES = ['exercises', 'routines', 'logs', 'measurements', 'kv'];

export const DEFAULT_SETTINGS = {
  theme: 'dark',          // 'dark' | 'light' | 'system'
  accent: 'blue',         // 'blue' | 'orange' | 'green' | 'red' | 'purple' | 'cyan'
  unit: 'kg',             // 'kg' | 'lb'
  defaultRest: 90,        // seconds
  timerSound: true,
  assistedMove: false,    // keep scroll position steady when checking sets
  barbellWeight: 20       // kg
};

let dbInstance = null;
let useFallback = false;
const LS_PREFIX = 'liftbook_fb_';

function idbReq(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function openIDB() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      return reject(new Error('IndexedDB unavailable'));
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      STORES.forEach((name) => {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name, { keyPath: name === 'kv' ? 'key' : 'id' });
        }
      });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function lsGetStore(store) {
  try {
    return JSON.parse(localStorage.getItem(LS_PREFIX + store) || '[]');
  } catch {
    return [];
  }
}

function lsSetStore(store, arr) {
  localStorage.setItem(LS_PREFIX + store, JSON.stringify(arr));
}

async function getAll(store) {
  if (useFallback) return lsGetStore(store);
  const tx = dbInstance.transaction(store, 'readonly');
  return idbReq(tx.objectStore(store).getAll());
}

async function putItem(store, item) {
  if (useFallback) {
    const keyField = store === 'kv' ? 'key' : 'id';
    const arr = lsGetStore(store);
    const idx = arr.findIndex((x) => x[keyField] === item[keyField]);
    if (idx >= 0) arr[idx] = item; else arr.push(item);
    lsSetStore(store, arr);
    return item;
  }
  const tx = dbInstance.transaction(store, 'readwrite');
  await idbReq(tx.objectStore(store).put(item));
  return item;
}

async function putMany(store, items) {
  if (useFallback) {
    const keyField = store === 'kv' ? 'key' : 'id';
    const map = new Map(lsGetStore(store).map((x) => [x[keyField], x]));
    items.forEach((item) => map.set(item[keyField], item));
    lsSetStore(store, Array.from(map.values()));
    return;
  }
  return new Promise((resolve, reject) => {
    const tx = dbInstance.transaction(store, 'readwrite');
    const os = tx.objectStore(store);
    items.forEach((item) => os.put(item));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function removeItem(store, key) {
  if (useFallback) {
    const keyField = store === 'kv' ? 'key' : 'id';
    const arr = lsGetStore(store).filter((x) => x[keyField] !== key);
    lsSetStore(store, arr);
    return;
  }
  const tx = dbInstance.transaction(store, 'readwrite');
  await idbReq(tx.objectStore(store).delete(key));
}

async function clearStore(store) {
  if (useFallback) {
    lsSetStore(store, []);
    return;
  }
  const tx = dbInstance.transaction(store, 'readwrite');
  await idbReq(tx.objectStore(store).clear());
}

async function getKV(key) {
  if (useFallback) {
    const arr = lsGetStore('kv');
    return arr.find((x) => x.key === key)?.value ?? null;
  }
  const tx = dbInstance.transaction('kv', 'readonly');
  const row = await idbReq(tx.objectStore('kv').get(key));
  return row ? row.value : null;
}

async function setKV(key, value) {
  return putItem('kv', { key, value });
}

export async function initDB() {
  try {
    dbInstance = await openIDB();
  } catch (err) {
    console.warn('Falling back to localStorage:', err);
    useFallback = true;
  }

  // Request persistent storage on iOS Safari to reduce eviction risk
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persisted().then((persisted) => {
      if (!persisted) navigator.storage.persist().catch(() => {});
    }).catch(() => {});
  }

  const seeded = await getKV('seeded_v1');
  if (!seeded) {
    await putMany('exercises', SEED_EXERCISES);
    await putMany('routines', SEED_ROUTINES);
    await setKV('settings', DEFAULT_SETTINGS);
    await setKV('seeded_v1', true);
    await setKV('seeded_routines_v2', true);
  } else {
    // Ensure any newly added seed exercises are present without touching custom/edited ones
    const existing = await getAll('exercises');
    const existingIds = new Set(existing.map((e) => e.id));
    const missing = SEED_EXERCISES.filter((e) => !existingIds.has(e.id));
    if (missing.length > 0) await putMany('exercises', missing);

    // One-time abbreviation migration: (Langhantel) -> (LH), (Kurzhantel) -> (KH)
    const migratedAbbr = await getKV('migrated_lh_kh_v1');
    if (!migratedAbbr) {
      const seedMap = new Map(SEED_EXERCISES.map((e) => [e.id, e]));
      const toUpdate = [];
      for (const ex of existing) {
        if (ex.isCustom) continue;
        const seed = seedMap.get(ex.id);
        if (seed && seed.name !== ex.name) {
          toUpdate.push({ ...ex, name: seed.name });
        }
      }
      if (toUpdate.length > 0) await putMany('exercises', toUpdate);
      const actSess = await getKV('activeSession');
      if (actSess && Array.isArray(actSess.exercises)) {
        actSess.exercises.forEach((item) => {
          const seed = seedMap.get(item.exerciseId);
          if (seed) item.exerciseName = seed.name;
        });
        await setKV('activeSession', actSess);
      }
      await setKV('migrated_lh_kh_v1', true);
    }

    // One-time upgrade to the 4 tailored time-based routines
    const migratedRoutines = await getKV('seeded_routines_v2');
    if (!migratedRoutines) {
      const curRoutines = await getAll('routines');
      const curLogs = await getAll('logs');
      const oldDefaultIds = new Set(['rt_push', 'rt_pull', 'rt_legs', 'rt_full']);
      const loggedRoutineIds = new Set(curLogs.map((l) => l.routineId).filter(Boolean));
      const kept = curRoutines.filter((r) => !oldDefaultIds.has(r.id) || loggedRoutineIds.has(r.id));
      const keptIds = new Set(kept.map((r) => r.id));
      const toAdd = SEED_ROUTINES.filter((r) => !keptIds.has(r.id));
      const merged = [...toAdd, ...kept].map((r, idx) => ({ ...r, order: idx }));
      await clearStore('routines');
      await putMany('routines', merged);
      await setKV('seeded_routines_v2', true);
    }
  }
}

/* ---------- Public CRUD API ---------- */

export async function getAllExercises() {
  const list = await getAll('exercises');
  return list.sort((a, b) => a.name.localeCompare(b.name, 'de'));
}
export const saveExercise = (ex) => putItem('exercises', ex);
export const deleteExercise = (id) => removeItem('exercises', id);

export async function getAllRoutines() {
  const list = await getAll('routines');
  return list.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
}
export const saveRoutine = (r) => putItem('routines', r);
export const saveRoutines = (arr) => putMany('routines', arr);
export const deleteRoutine = (id) => removeItem('routines', id);

export async function getAllLogs() {
  const list = await getAll('logs');
  return list.sort((a, b) => (b.startTime || 0) - (a.startTime || 0));
}
export const saveLog = (log) => putItem('logs', log);
export const saveLogs = (arr) => putMany('logs', arr);
export const deleteLog = (id) => removeItem('logs', id);

export async function getAllMeasurements() {
  const list = await getAll('measurements');
  return list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}
export const saveMeasurement = (m) => putItem('measurements', m);
export const saveMeasurements = (arr) => putMany('measurements', arr);
export const deleteMeasurement = (id) => removeItem('measurements', id);

export async function getSettings() {
  const saved = await getKV('settings');
  return { ...DEFAULT_SETTINGS, ...(saved || {}) };
}
export const saveSettings = (s) => setKV('settings', s);

export const getActiveSession = () => getKV('activeSession');
export async function saveActiveSession(session) {
  if (session === null) {
    return removeItem('kv', 'activeSession');
  }
  return setKV('activeSession', session);
}

/* ---------- Cloud Sync & Backup Metadata (kept local only, never exported) ---------- */

export const getCloudConfig = () => getKV('cloudConfig');
export async function saveCloudConfig(cfg) {
  if (cfg === null) return removeItem('kv', 'cloudConfig');
  return setKV('cloudConfig', cfg);
}

export const getSupabaseConfig = () => getKV('supabaseConfig');
export async function saveSupabaseConfig(cfg) {
  if (cfg === null) return removeItem('kv', 'supabaseConfig');
  return setKV('supabaseConfig', cfg);
}

export const getLastBackupAt = () => getKV('lastBackupAt');
export const setLastBackupAt = (ts) => setKV('lastBackupAt', ts);

/* ---------- Backup, Import, CSV & Reset ---------- */

export async function exportAllJSON() {
  const [exercises, routines, logs, measurements, settings] = await Promise.all([
    getAllExercises(),
    getAllRoutines(),
    getAllLogs(),
    getAllMeasurements(),
    getSettings()
  ]);
  return {
    app: 'LiftBook',
    version: 1,
    exportedAt: new Date().toISOString(),
    exercises,
    routines,
    logs,
    measurements,
    settings
  };
}

export async function importAllJSON(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('Ungültiges Backup-Format.');
  }
  if (!Array.isArray(data.exercises) && !Array.isArray(data.routines) && !Array.isArray(data.logs)) {
    throw new Error('Backup enthält keine erkennbaren LiftBook-Daten.');
  }
  if (Array.isArray(data.exercises)) {
    await clearStore('exercises');
    await putMany('exercises', data.exercises);
  }
  if (Array.isArray(data.routines)) {
    await clearStore('routines');
    await putMany('routines', data.routines);
  }
  if (Array.isArray(data.logs)) {
    await clearStore('logs');
    if (data.logs.length > 0) await putMany('logs', data.logs);
  }
  if (Array.isArray(data.measurements)) {
    await clearStore('measurements');
    if (data.measurements.length > 0) await putMany('measurements', data.measurements);
  }
  if (data.settings && typeof data.settings === 'object') {
    await saveSettings({ ...DEFAULT_SETTINGS, ...data.settings });
  }
  await setKV('seeded_v1', true);
}

export async function exportLogsCSV() {
  const [logs, exercises] = await Promise.all([getAllLogs(), getAllExercises()]);
  const exMap = new Map(exercises.map((e) => [e.id, e]));
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

  const lines = [
    ['Datum', 'Workout', 'Übung', 'Muskelgruppe', 'Satz-Nr', 'Typ', 'Gewicht (kg)', 'Wdh/Zeit', 'Volumen', 'Notizen'].join(';')
  ];

  logs.forEach((log) => {
    const date = new Date(log.startTime).toISOString().slice(0, 10);
    (log.exercises || []).forEach((item) => {
      const exObj = exMap.get(item.exerciseId);
      const exName = exObj?.name || item.exerciseName || item.exerciseId;
      const region = exObj?.region || '';
      (item.sets || []).forEach((s, idx) => {
        if (!s.done) return;
        const w = Number(s.weight) || 0;
        const r = Number(s.reps) || 0;
        lines.push([
          esc(date),
          esc(log.name),
          esc(exName),
          esc(region),
          idx + 1,
          esc(s.type || 'N'),
          w,
          r,
          Math.round(w * r * 10) / 10,
          esc(log.notes || '')
        ].join(';'));
      });
    });
  });

  // UTF-8 BOM for proper Excel umlaut display
  return '\uFEFF' + lines.join('\r\n');
}

export async function resetAllData() {
  await Promise.all(STORES.map((s) => clearStore(s)));
  await putMany('exercises', SEED_EXERCISES);
  await putMany('routines', SEED_ROUTINES);
  await setKV('settings', DEFAULT_SETTINGS);
  await setKV('seeded_v1', true);
}

/* ---------- Units & Analytics Helpers ---------- */

const KG_TO_LB = 2.20462262;

export function displayWeightNum(kg, unit = 'kg') {
  const n = Number(kg) || 0;
  if (unit === 'lb') return Math.round(n * KG_TO_LB * 10) / 10;
  return Math.round(n * 100) / 100;
}

export function toStorageKg(val, unit = 'kg') {
  const n = parseFloat(String(val).replace(',', '.'));
  if (isNaN(n) || n < 0) return 0;
  if (unit === 'lb') return Math.round((n / KG_TO_LB) * 100) / 100;
  return Math.round(n * 100) / 100;
}

export function formatWeight(kg, unit = 'kg') {
  const v = displayWeightNum(kg, unit);
  const str = Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100).replace('.', ',');
  return `${str} ${unit}`;
}

export function formatVolume(kg, unit = 'kg') {
  const v = Math.round(unit === 'lb' ? kg * KG_TO_LB : kg);
  if (v >= 1000) return `${(v / 1000).toFixed(v >= 10000 ? 1 : 2).replace('.', ',')} t`;
  return `${v.toLocaleString('de-DE')} ${unit}`;
}

/** Epley formula for Estimated 1RM */
export function calcE1RM(weight, reps) {
  const w = Number(weight) || 0;
  const r = Number(reps) || 0;
  if (w <= 0 || r <= 0) return 0;
  if (r === 1) return w;
  return Math.round(w * (1 + r / 30) * 10) / 10;
}

export function getLastExercisePerformance(logs, exerciseId) {
  for (const log of logs) {
    const found = (log.exercises || []).find((e) => e.exerciseId === exerciseId);
    if (found && found.sets && found.sets.some((s) => s.done)) {
      return {
        date: log.startTime,
        workoutName: log.name,
        sets: found.sets.filter((s) => s.done)
      };
    }
  }
  return null;
}

export function getExerciseHistory(logs, exerciseId) {
  const out = [];
  for (const log of logs) {
    const found = (log.exercises || []).find((e) => e.exerciseId === exerciseId);
    if (!found) continue;
    const doneSets = (found.sets || []).filter((s) => s.done);
    if (doneSets.length === 0) continue;
    const workSets = doneSets.filter((s) => s.type !== 'W');
    const source = workSets.length > 0 ? workSets : doneSets;
    let maxWeight = 0;
    let bestE1RM = 0;
    let volume = 0;
    source.forEach((s) => {
      const w = Number(s.weight) || 0;
      const r = Number(s.reps) || 0;
      if (w > maxWeight) maxWeight = w;
      const e1 = calcE1RM(w, r);
      if (e1 > bestE1RM) bestE1RM = e1;
      volume += w * r;
    });
    out.push({
      logId: log.id,
      date: log.startTime,
      workoutName: log.name,
      sets: doneSets,
      maxWeight,
      bestE1RM,
      volume: Math.round(volume)
    });
  }
  return out;
}

export function getExercisePRs(logs, exerciseId) {
  const hist = getExerciseHistory(logs, exerciseId);
  let maxWeight = 0;
  let bestE1RM = 0;
  let bestVolume = 0;
  let totalSessions = hist.length;
  hist.forEach((h) => {
    if (h.maxWeight > maxWeight) maxWeight = h.maxWeight;
    if (h.bestE1RM > bestE1RM) bestE1RM = h.bestE1RM;
    if (h.volume > bestVolume) bestVolume = h.volume;
  });
  return { maxWeight, bestE1RM, bestVolume, totalSessions };
}

/**
 * Computes normalized muscle heatmap intensities (0..1) and 6-group radar scores
 * from a list of workout logs.
 */
export function computeMuscleStats(logs, exercises) {
  const exMap = new Map(exercises.map((e) => [e.id, e]));
  const raw = {};
  Object.keys(MUSCLES).forEach((m) => (raw[m] = 0));

  const radarGroups = {
    Brust: 0,
    Rücken: 0,
    Schultern: 0,
    Arme: 0,
    Beine: 0,
    Core: 0
  };

  logs.forEach((log) => {
    (log.exercises || []).forEach((item) => {
      const exObj = exMap.get(item.exerciseId);
      if (!exObj) return;
      const workSets = (item.sets || []).filter((s) => s.done && s.type !== 'W').length;
      if (workSets === 0) return;

      (exObj.primaryMuscles || []).forEach((m) => {
        if (m in raw) {
          raw[m] += workSets * 1.0;
          const g = MUSCLES[m].group;
          if (g in radarGroups) radarGroups[g] += workSets * 1.0;
        }
      });
      (exObj.secondaryMuscles || []).forEach((m) => {
        if (m in raw) {
          raw[m] += workSets * 0.45;
          const g = MUSCLES[m].group;
          if (g in radarGroups) radarGroups[g] += workSets * 0.4;
        }
      });
    });
  });

  const maxRaw = Math.max(0, ...Object.values(raw));
  const heatmap = {};
  Object.keys(raw).forEach((m) => {
    heatmap[m] = maxRaw > 0 ? Math.min(1, raw[m] / maxRaw) : 0;
  });

  return { raw, heatmap, radarGroups };
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

export function formatDateDE(tsOrStr, short = false) {
  const d = typeof tsOrStr === 'number' ? new Date(tsOrStr) : new Date(tsOrStr);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('de-DE', short
    ? { day: '2-digit', month: '2-digit' }
    : { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatRelativeDay(ts) {
  if (!ts) return 'Noch nie';
  const diffDays = Math.floor((Date.now() - ts) / 86400000);
  if (diffDays <= 0) return 'Heute';
  if (diffDays === 1) return 'Gestern';
  if (diffDays < 7) return `Vor ${diffDays} Tagen`;
  const weeks = Math.floor(diffDays / 7);
  if (weeks === 1) return 'Vor 1 Woche';
  return `Vor ${weeks} Wochen`;
}
