/* =========================================================
   LiftBook – Supabase PostgreSQL Cloud Sync (Zero-Dependency)
   E-Mail + Passwort Login · Row Level Security (RLS)
   Offline-First: IndexedDB lokal, Auto-Sync im Hintergrund.
   Credentials werden NUR lokal in IndexedDB gespeichert
   (niemals in JSON-Exports oder im GitHub-Repository).
   ========================================================= */

import {
  getAllExercises,
  getAllRoutines,
  getAllLogs,
  getAllMeasurements,
  getSettings,
  importAllJSON,
  getSupabaseConfig,
  saveSupabaseConfig
} from './db.js';
import { SEED_EXERCISES } from './data/exercises-seed.js';
import { showToast } from './components/ui.js';

let syncTimer = null;
let syncInFlight = false;

function normalizeUrl(raw) {
  return String(raw || '').trim().replace(/\/+$/, '');
}

function summarizeLocal({ exercises, routines, logs, measurements }) {
  const customCount = (exercises || []).filter((e) => e.isCustom).length;
  return `${(logs || []).length} Trainings · ${(routines || []).length} Pläne · ${customCount} eigene Üb. · ${(measurements || []).length} Maße`;
}

function authHeaders(anonKey, accessToken = null) {
  const h = {
    apikey: anonKey,
    'Content-Type': 'application/json'
  };
  if (accessToken) {
    h.Authorization = `Bearer ${accessToken}`;
  }
  return h;
}

async function parseError(res, fallback) {
  try {
    const body = await res.json();
    return body.msg || body.error_description || body.message || body.error || fallback;
  } catch {
    return fallback;
  }
}

export async function signUpSupabase(rawUrl, rawAnonKey, email, password) {
  const url = normalizeUrl(rawUrl);
  const anonKey = String(rawAnonKey || '').trim();
  if (!url.startsWith('https://')) throw new Error('Supabase Project URL muss mit https:// beginnen.');
  if (!anonKey) throw new Error('Bitte den Supabase anon / publishable Key eingeben.');
  if (!email || !password || password.length < 6) throw new Error('Bitte gültige E-Mail und Passwort (mind. 6 Zeichen) eingeben.');

  const res = await fetch(`${url}/auth/v1/signup`, {
    method: 'POST',
    headers: authHeaders(anonKey),
    body: JSON.stringify({ email: email.trim(), password })
  });
  if (!res.ok) {
    throw new Error(await parseError(res, `Registrierung fehlgeschlagen (${res.status}).`));
  }
  const data = await res.json();
  if (!data.access_token) {
    // Email confirmation enabled in Supabase project settings
    return { needsConfirmation: true, email: email.trim(), url, anonKey };
  }
  const expiresAt = Date.now() + ((data.expires_in || 3600) * 1000);
  return {
    needsConfirmation: false,
    config: {
      url,
      anonKey,
      email: data.user?.email || email.trim(),
      userId: data.user?.id,
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt,
      autoSync: true,
      lastSyncedAt: null,
      pendingSync: false
    }
  };
}

export async function signInSupabase(rawUrl, rawAnonKey, email, password) {
  const url = normalizeUrl(rawUrl);
  const anonKey = String(rawAnonKey || '').trim();
  if (!url.startsWith('https://')) throw new Error('Supabase Project URL muss mit https:// beginnen.');
  if (!anonKey) throw new Error('Bitte den Supabase anon / publishable Key eingeben.');
  if (!email || !password) throw new Error('Bitte E-Mail und Passwort eingeben.');

  const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: authHeaders(anonKey),
    body: JSON.stringify({ email: email.trim(), password })
  });
  if (!res.ok) {
    throw new Error(await parseError(res, 'E-Mail oder Passwort falsch.'));
  }
  const data = await res.json();
  const expiresAt = Date.now() + ((data.expires_in || 3600) * 1000);
  return {
    url,
    anonKey,
    email: data.user?.email || email.trim(),
    userId: data.user?.id,
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt,
    autoSync: true,
    lastSyncedAt: null,
    pendingSync: false
  };
}

async function ensureValidSession(cfg) {
  if (!cfg || !cfg.url || !cfg.anonKey || !cfg.refreshToken) {
    throw new Error('Nicht bei Supabase angemeldet.');
  }
  // Refresh if token expires within 60 seconds
  if (cfg.accessToken && cfg.expiresAt && Date.now() < cfg.expiresAt - 60000) {
    return cfg;
  }
  const res = await fetch(`${cfg.url}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: authHeaders(cfg.anonKey),
    body: JSON.stringify({ refresh_token: cfg.refreshToken })
  });
  if (!res.ok) {
    throw new Error('Sitzung abgelaufen – bitte erneut anmelden.');
  }
  const data = await res.json();
  const updated = {
    ...cfg,
    accessToken: data.access_token,
    refreshToken: data.refresh_token || cfg.refreshToken,
    userId: data.user?.id || cfg.userId,
    email: data.user?.email || cfg.email,
    expiresAt: Date.now() + ((data.expires_in || 3600) * 1000)
  };
  await saveSupabaseConfig(updated);
  return updated;
}

export async function signOutSupabase() {
  const cfg = await getSupabaseConfig();
  if (cfg && cfg.accessToken) {
    fetch(`${cfg.url}/auth/v1/logout`, {
      method: 'POST',
      headers: authHeaders(cfg.anonKey, cfg.accessToken)
    }).catch(() => {});
  }
  await saveSupabaseConfig(null);
}

/**
 * Checks if remote database already has saved records for this user.
 */
export async function checkRemoteSupabaseSummary(rawCfg) {
  const cfg = await ensureValidSession(rawCfg);
  const h = authHeaders(cfg.anonKey, cfg.accessToken);
  const [exRes, rtRes, logRes, mRes] = await Promise.all([
    fetch(`${cfg.url}/rest/v1/exercises?select=id`, { headers: h }),
    fetch(`${cfg.url}/rest/v1/routines?select=id`, { headers: h }),
    fetch(`${cfg.url}/rest/v1/workout_logs?select=id`, { headers: h }),
    fetch(`${cfg.url}/rest/v1/measurements?select=id`, { headers: h })
  ]);
  if (!exRes.ok || !rtRes.ok || !logRes.ok || !mRes.ok) {
    const errText = await parseError(exRes.ok ? rtRes : exRes, 'Tabellen noch nicht eingerichtet.');
    throw new Error(`${errText} (Hast du supabase/schema.sql im SQL Editor ausgeführt?)`);
  }
  const [exRows, rtRows, logRows, mRows] = await Promise.all([
    exRes.json(), rtRes.json(), logRes.json(), mRes.json()
  ]);
  const total = exRows.length + rtRows.length + logRows.length + mRows.length;
  return {
    total,
    summary: `${logRows.length} Trainings · ${rtRows.length} Pläne · ${exRows.length} eigene Üb. · ${mRows.length} Maße`
  };
}

async function syncTableUpsertAndPrune(cfg, table, rows, idField = 'id') {
  const h = authHeaders(cfg.anonKey, cfg.accessToken);

  if (rows.length > 0) {
    const upRes = await fetch(`${cfg.url}/rest/v1/${table}?on_conflict=user_id,${idField}`, {
      method: 'POST',
      headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(rows)
    });
    if (!upRes.ok) {
      throw new Error(await parseError(upRes, `Upload in ${table} fehlgeschlagen (${upRes.status}).`));
    }
  }

  // Prune remote rows deleted locally
  const listRes = await fetch(`${cfg.url}/rest/v1/${table}?select=${idField}`, { headers: h });
  if (listRes.ok) {
    const remoteRows = await listRes.json();
    const localSet = new Set(rows.map((r) => r[idField]));
    const staleIds = remoteRows.map((r) => r[idField]).filter((id) => !localSet.has(id));
    if (staleIds.length > 0) {
      const inList = staleIds.map((id) => `"${String(id).replace(/"/g, '\\"')}"`).join(',');
      await fetch(`${cfg.url}/rest/v1/${table}?${idField}=in.(${encodeURIComponent(inList)})`, {
        method: 'DELETE',
        headers: h
      });
    }
  }
}

export async function pushAllToSupabase(app, { silent = false } = {}) {
  let cfg = await getSupabaseConfig();
  if (!cfg || !cfg.url || !cfg.refreshToken) return false;
  if (syncInFlight) return false;

  if (!navigator.onLine) {
    await saveSupabaseConfig({ ...cfg, pendingSync: true, lastSyncStatus: 'offline' });
    if (!silent) showToast('Offline – wird synchronisiert, sobald Internet da ist.');
    return false;
  }

  syncInFlight = true;
  try {
    cfg = await ensureValidSession(cfg);
    const [exercises, routines, logs, measurements, settings] = await Promise.all([
      getAllExercises(),
      getAllRoutines(),
      getAllLogs(),
      getAllMeasurements(),
      getSettings()
    ]);

    const userId = cfg.userId;
    const nowIso = new Date().toISOString();

    // Only sync custom exercises (or seed exercises that have custom photos/edits)
    const customExercises = exercises.filter((e) => e.isCustom || e.photoStart || e.photoEnd || e.photo);

    await syncTableUpsertAndPrune(
      cfg,
      'exercises',
      customExercises.map((e) => ({
        user_id: userId,
        id: e.id,
        name: e.name,
        is_custom: !!e.isCustom,
        data: e,
        updated_at: nowIso
      }))
    );

    await syncTableUpsertAndPrune(
      cfg,
      'routines',
      routines.map((r, idx) => ({
        user_id: userId,
        id: r.id,
        name: r.name,
        sort_order: r.order ?? idx,
        data: r,
        updated_at: nowIso
      }))
    );

    await syncTableUpsertAndPrune(
      cfg,
      'workout_logs',
      logs.map((l) => ({
        user_id: userId,
        id: l.id,
        name: l.name,
        start_time: Math.round(l.startTime || Date.now()),
        total_volume: Number(l.totalVolume) || 0,
        total_sets: Number(l.totalSets) || 0,
        data: l,
        updated_at: nowIso
      }))
    );

    await syncTableUpsertAndPrune(
      cfg,
      'measurements',
      measurements.map((m) => ({
        user_id: userId,
        id: m.id,
        measure_date: m.date,
        weight: m.weight !== undefined && m.weight !== '' ? Number(m.weight) : null,
        data: m,
        updated_at: nowIso
      }))
    );

    // Settings upsert
    const setRes = await fetch(`${cfg.url}/rest/v1/user_settings?on_conflict=user_id`, {
      method: 'POST',
      headers: { ...authHeaders(cfg.anonKey, cfg.accessToken), Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([{ user_id: userId, data: settings, updated_at: nowIso }])
    });
    if (!setRes.ok) {
      throw new Error(await parseError(setRes, 'Einstellungen konnten nicht gesichert werden.'));
    }

    const updatedCfg = {
      ...cfg,
      lastSyncedAt: Date.now(),
      lastSyncStatus: 'ok',
      pendingSync: false,
      lastSummary: summarizeLocal({ exercises, routines, logs, measurements })
    };
    await saveSupabaseConfig(updatedCfg);
    if (!silent) showToast('🗄️ In Supabase-Datenbank gesichert');
    return true;
  } catch (err) {
    await saveSupabaseConfig({
      ...cfg,
      pendingSync: true,
      lastSyncStatus: 'error',
      lastSyncError: err.message
    });
    if (!silent) showToast(`Sync-Fehler: ${err.message}`);
    return false;
  } finally {
    syncInFlight = false;
  }
}

export async function pullAllFromSupabase(app, { silent = false } = {}) {
  let cfg = await getSupabaseConfig();
  cfg = await ensureValidSession(cfg);
  const h = authHeaders(cfg.anonKey, cfg.accessToken);

  const [exRes, rtRes, logRes, mRes, setRes] = await Promise.all([
    fetch(`${cfg.url}/rest/v1/exercises?select=data`, { headers: h }),
    fetch(`${cfg.url}/rest/v1/routines?select=data&order=sort_order.asc`, { headers: h }),
    fetch(`${cfg.url}/rest/v1/workout_logs?select=data&order=start_time.desc`, { headers: h }),
    fetch(`${cfg.url}/rest/v1/measurements?select=data&order=measure_date.desc`, { headers: h }),
    fetch(`${cfg.url}/rest/v1/user_settings?select=data&limit=1`, { headers: h })
  ]);

  if (!exRes.ok || !rtRes.ok || !logRes.ok || !mRes.ok) {
    throw new Error('Fehler beim Laden aus Supabase.');
  }

  const [exRows, rtRows, logRows, mRows, setRows] = await Promise.all([
    exRes.json(), rtRes.json(), logRes.json(), mRes.json(), setRes.ok ? setRes.json() : []
  ]);

  // Merge remote custom/edited exercises on top of built-in seed catalog
  const exMap = new Map(SEED_EXERCISES.map((e) => [e.id, e]));
  exRows.forEach((r) => {
    if (r.data && r.data.id) exMap.set(r.data.id, r.data);
  });

  const payload = {
    exercises: Array.from(exMap.values()),
    routines: rtRows.map((r) => r.data).filter(Boolean),
    logs: logRows.map((r) => r.data).filter(Boolean),
    measurements: mRows.map((r) => r.data).filter(Boolean),
    settings: setRows?.[0]?.data || app.state.settings
  };

  await importAllJSON(payload);
  await app.reloadData();
  app.applyTheme();

  await saveSupabaseConfig({
    ...cfg,
    lastSyncedAt: Date.now(),
    lastSyncStatus: 'ok',
    pendingSync: false,
    lastSummary: summarizeLocal(payload)
  });

  if (!silent) showToast('🗄️ Daten aus Supabase geladen');
  return payload;
}

export function scheduleSupabaseAutoSync(app) {
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    const cfg = await getSupabaseConfig();
    if (cfg && cfg.url && cfg.refreshToken && cfg.autoSync !== false) {
      await pushAllToSupabase(app, { silent: true });
    }
  }, 2200);
}

export async function flushSupabasePendingSync(app) {
  const cfg = await getSupabaseConfig();
  if (cfg && cfg.url && cfg.refreshToken && cfg.pendingSync && navigator.onLine) {
    await pushAllToSupabase(app, { silent: true });
  }
}
