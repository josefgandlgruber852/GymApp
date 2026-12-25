/* =========================================================
   LiftBook – Free Cloud Sync via Private GitHub Gist
   Keeps workouts, custom exercises & measurements safe
   across iPhone resets, device switches & browser clears.
   Token is stored strictly locally in IndexedDB (never exported).
   ========================================================= */

import {
  exportAllJSON,
  importAllJSON,
  getCloudConfig,
  saveCloudConfig
} from './db.js';
import { showToast } from './components/ui.js';

const GIST_FILENAME = 'liftbook-cloud-backup.json';
const GH_API = 'https://api.github.com';

let autoSyncTimer = null;
let syncInFlight = false;

function ghHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json'
  };
}

function summarizeBackup(data) {
  const customCount = (data?.exercises || []).filter((e) => e.isCustom).length;
  const logCount = (data?.logs || []).length;
  const rtCount = (data?.routines || []).length;
  const measCount = (data?.measurements || []).length;
  return `${logCount} Trainings · ${rtCount} Pläne · ${customCount} eigene Üb. · ${measCount} Maße`;
}

/**
 * Validates a GitHub Personal Access Token (scope: gist) and searches for
 * an existing private LiftBook backup gist.
 */
export async function connectGitHubSync(rawToken) {
  const token = String(rawToken || '').trim();
  if (!token) throw new Error('Bitte einen GitHub Token eingeben.');

  const userRes = await fetch(`${GH_API}/user`, {
    headers: ghHeaders(token)
  });
  if (userRes.status === 401) {
    throw new Error('Token ungültig oder abgelaufen. Bitte Scope „gist“ aktivieren.');
  }
  if (!userRes.ok) {
    throw new Error(`GitHub-Fehler (${userRes.status}).`);
  }
  const user = await userRes.json();

  const gistsRes = await fetch(`${GH_API}/gists?per_page=100`, {
    headers: ghHeaders(token)
  });
  if (!gistsRes.ok) {
    throw new Error(`Gists konnten nicht geladen werden (${gistsRes.status}).`);
  }
  const gists = await gistsRes.json();
  const match = Array.isArray(gists)
    ? gists.find((g) => g.files && g.files[GIST_FILENAME])
    : null;

  let existingGist = null;
  if (match) {
    const detailRes = await fetch(`${GH_API}/gists/${match.id}`, {
      headers: ghHeaders(token)
    });
    if (detailRes.ok) {
      const detail = await detailRes.json();
      const fileObj = detail.files?.[GIST_FILENAME];
      let contentText = fileObj?.content || '';
      if (fileObj?.truncated && fileObj?.raw_url) {
        const rawRes = await fetch(fileObj.raw_url);
        if (rawRes.ok) contentText = await rawRes.text();
      }
      try {
        const parsed = JSON.parse(contentText);
        existingGist = {
          id: detail.id,
          updatedAt: detail.updated_at,
          summary: summarizeBackup(parsed),
          data: parsed
        };
      } catch {
        existingGist = {
          id: detail.id,
          updatedAt: detail.updated_at,
          summary: 'Backup gefunden',
          data: null
        };
      }
    }
  }

  return { username: user.login, existingGist };
}

export async function createCloudGist(token, payload) {
  const res = await fetch(`${GH_API}/gists`, {
    method: 'POST',
    headers: ghHeaders(token),
    body: JSON.stringify({
      description: 'LiftBook Cloud-Backup (privat – nicht teilen)',
      public: false,
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(payload)
        }
      }
    })
  });
  if (!res.ok) {
    throw new Error(`Cloud-Backup konnte nicht erstellt werden (${res.status}).`);
  }
  const gist = await res.json();
  return { id: gist.id, updatedAt: gist.updated_at };
}

export async function pushToCloud(app, { silent = false } = {}) {
  const cfg = await getCloudConfig();
  if (!cfg || !cfg.token || !cfg.gistId) return false;
  if (syncInFlight) return false;

  if (!navigator.onLine) {
    await saveCloudConfig({ ...cfg, pendingSync: true, lastSyncStatus: 'offline' });
    if (!silent) showToast('Offline – wird automatisch synchronisiert, sobald Internet da ist.');
    return false;
  }

  syncInFlight = true;
  try {
    const payload = await exportAllJSON();
    const res = await fetch(`${GH_API}/gists/${cfg.gistId}`, {
      method: 'PATCH',
      headers: ghHeaders(cfg.token),
      body: JSON.stringify({
        files: {
          [GIST_FILENAME]: {
            content: JSON.stringify(payload)
          }
        }
      })
    });
    if (!res.ok) {
      throw new Error(`Upload fehlgeschlagen (${res.status}).`);
    }
    const now = Date.now();
    await saveCloudConfig({
      ...cfg,
      lastSyncedAt: now,
      lastSyncStatus: 'ok',
      pendingSync: false,
      lastSummary: summarizeBackup(payload)
    });
    if (!silent) showToast('☁️ In GitHub Cloud gesichert');
    return true;
  } catch (err) {
    await saveCloudConfig({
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

export async function pullFromCloud(app, { silent = false } = {}) {
  const cfg = await getCloudConfig();
  if (!cfg || !cfg.token || !cfg.gistId) {
    throw new Error('Cloud-Sync ist nicht verbunden.');
  }
  const res = await fetch(`${GH_API}/gists/${cfg.gistId}`, {
    headers: ghHeaders(cfg.token)
  });
  if (!res.ok) {
    throw new Error(`Cloud-Download fehlgeschlagen (${res.status}).`);
  }
  const detail = await res.json();
  const fileObj = detail.files?.[GIST_FILENAME];
  if (!fileObj) {
    throw new Error(`Datei ${GIST_FILENAME} nicht im Gist gefunden.`);
  }
  let text = fileObj.content || '';
  if (fileObj.truncated && fileObj.raw_url) {
    const rawRes = await fetch(fileObj.raw_url);
    if (rawRes.ok) text = await rawRes.text();
  }
  const parsed = JSON.parse(text);
  await importAllJSON(parsed);
  await app.reloadData();
  app.applyTheme();

  const now = Date.now();
  await saveCloudConfig({
    ...cfg,
    lastSyncedAt: now,
    lastSyncStatus: 'ok',
    pendingSync: false,
    lastSummary: summarizeBackup(parsed)
  });
  if (!silent) showToast('☁️ Daten aus der Cloud geladen');
  return parsed;
}

export function scheduleAutoSync(app) {
  if (autoSyncTimer) clearTimeout(autoSyncTimer);
  autoSyncTimer = setTimeout(async () => {
    const cfg = await getCloudConfig();
    if (cfg && cfg.token && cfg.gistId && cfg.autoSync !== false) {
      await pushToCloud(app, { silent: true });
    }
  }, 2500);
}

export async function flushPendingSync(app) {
  const cfg = await getCloudConfig();
  if (cfg && cfg.token && cfg.gistId && cfg.pendingSync && navigator.onLine) {
    await pushToCloud(app, { silent: true });
  }
}
