/* =========================================================
   LiftBook – Settings, Themes, iOS Install, Supabase DB & Backup
   ========================================================= */

import { SUPABASE_CONFIG } from '../config.js';
import {
  saveSettings,
  saveLogs,
  saveMeasurements,
  exportAllJSON,
  importAllJSON,
  exportLogsCSV,
  resetAllData,
  getCloudConfig,
  saveCloudConfig,
  getSupabaseConfig,
  saveSupabaseConfig,
  getLastBackupAt,
  setLastBackupAt
} from '../db.js';
import {
  signUpSupabase,
  signInSupabase,
  signOutSupabase,
  checkRemoteSupabaseSummary,
  pushAllToSupabase,
  pullAllFromSupabase
} from '../supabase-sync.js';
import {
  connectGitHubSync,
  createCloudGist,
  pushToCloud,
  pullFromCloud
} from '../cloud-sync.js';
import { createDemoHistory } from '../data/exercises-seed.js';
import {
  icons,
  escapeHtml,
  confirmDialog,
  showToast,
  triggerFileDownload,
  pickFile
} from '../components/ui.js';

const ACCENTS = [
  { id: 'blue',   hex: '#0A84FF', label: 'Blau' },
  { id: 'orange', hex: '#FF9F0A', label: 'Orange' },
  { id: 'green',  hex: '#30D158', label: 'Grün' },
  { id: 'red',    hex: '#FF453A', label: 'Rot' },
  { id: 'purple', hex: '#BF5AF2', label: 'Violett' },
  { id: 'cyan',   hex: '#32ADE6', label: 'Cyan' }
];

function isStandalonePWA() {
  return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function formatTs(ts) {
  if (!ts) return 'Noch nie';
  const d = new Date(ts);
  if (isNaN(d.getTime())) return '–';
  return d.toLocaleString('de-DE', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

async function saveBackupToFilesOrDownload(filename, jsonString) {
  try {
    const file = new File([jsonString], filename, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: 'LiftBook Backup',
        text: 'Sichere diese Datei in iCloud Drive / Dateien.',
        files: [file]
      });
      await setLastBackupAt(Date.now());
      showToast('Backup geteilt / in Dateien gespeichert');
      return;
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return;
  }
  triggerFileDownload(filename, jsonString, 'application/json');
  await setLastBackupAt(Date.now());
  showToast('JSON-Backup heruntergeladen');
}

export async function renderSettingsView(app) {
  app.setHeader({
    title: 'Mehr & Backup',
    subtitle: 'LiftBook v1.3 · Auto-Update & Supabase'
  });

  const [sbCfg, cloudCfg, lastBackupAt] = await Promise.all([
    getSupabaseConfig(),
    getCloudConfig(),
    getLastBackupAt()
  ]);

  const s = app.state.settings;
  const standalone = isStandalonePWA();
  const main = app.els.main;
  const sbConnected = !!(sbCfg && sbCfg.url && sbCfg.refreshToken);
  const gistConnected = !!(cloudCfg && cloudCfg.token && cloudCfg.gistId);
  const defaultSbUrl = sbCfg?.url || SUPABASE_CONFIG.url || '';
  const defaultSbKey = sbCfg?.anonKey || SUPABASE_CONFIG.anonKey || '';
  const sbPreconfigured = !!(defaultSbUrl && defaultSbKey);

  main.innerHTML = `
    ${!standalone ? `
      <div class="card install-card">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
          <span style="color:var(--accent);display:inline-flex;width:20px;height:20px;">${icons.sparkle}</span>
          <strong style="font-size:15px;">Als iPhone-App installieren</strong>
        </div>
        <ol class="install-steps">
          <li>Öffne diese Seite auf dem iPhone in <strong>Safari</strong>.</li>
          <li>Tippe unten auf das <strong>Teilen-Symbol</strong> (Quadrat mit Pfeil).</li>
          <li>Wähle <strong>„Zum Home-Bildschirm“</strong> → eigenes Icon, Vollbild, 100 % offline &amp; kostenlos!</li>
        </ol>
      </div>
    ` : ''}

    <div class="section-header"><h3 class="section-title">Cloud-Datenbank · Supabase (Empfohlen)</h3></div>
    <div class="card cloud-card">
      ${sbConnected ? `
        <div class="cloud-status-row">
          <div style="font-size:14px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
            <span class="cloud-dot ${sbCfg.pendingSync ? 'pending' : ''}"></span>
            ${escapeHtml(sbCfg.email || 'Angemeldet')}
          </div>
          <span class="badge ${sbCfg.pendingSync ? 'orange' : 'green'}">${sbCfg.pendingSync ? 'Ausstehend' : 'Sync aktiv'}</span>
        </div>
        <div class="small muted" style="line-height:1.45;margin-bottom:10px;">
          Alle Trainings, eigenen Übungen (inkl. Fotos), Pläne &amp; Körpermaße werden verschlüsselt in deiner eigenen <strong>Supabase PostgreSQL-Datenbank</strong> mit <strong>Row Level Security (RLS)</strong> gesichert.<br>
          Zuletzt synchronisiert: <strong>${formatTs(sbCfg.lastSyncedAt)}</strong>
          ${sbCfg.lastSummary ? `<br>${escapeHtml(sbCfg.lastSummary)}` : ''}
        </div>
        <div class="list-row" style="padding:8px 0 10px;border-top:0.5px solid var(--separator);border-bottom:0.5px solid var(--separator);margin-bottom:10px;">
          <div class="list-row-content">
            <div class="list-row-title" style="font-size:14px;">Auto-Sync nach Änderungen</div>
            <div class="list-row-sub">Läuft automatisch im Hintergrund (offline-fähig)</div>
          </div>
          <label class="toggle">
            <input type="checkbox" id="sb-auto" ${sbCfg.autoSync !== false ? 'checked' : ''}>
            <span class="toggle-slider"></span>
          </label>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-primary btn-sm" id="sb-push">${icons.upload} Jetzt sichern</button>
          <button type="button" class="btn btn-secondary btn-sm" id="sb-pull">${icons.download} Aus Cloud laden</button>
        </div>
        <button type="button" class="text-btn danger" id="sb-logout" style="display:block;margin:8px auto 0;font-size:13px;">Abmelden</button>
      ` : `
        <div class="cloud-status-row">
          <div style="font-size:14px;font-weight:700;">
            <span class="cloud-dot off"></span>
            Eigene Cloud-Datenbank verbinden
          </div>
          <span class="badge green">0 € · DSGVO</span>
        </div>
        <p class="small muted" style="margin:0 0 10px;line-height:1.45;">
          Mit <strong>Supabase (PostgreSQL, Server in Frankfurt/EU)</strong> überleben alle Daten jeden iPhone-Reset: Einfach nach der Wiederherstellung mit <strong>E-Mail + Passwort</strong> anmelden.
        </p>
        ${sbPreconfigured ? `
          <details style="margin-bottom:8px;">
            <summary class="small muted" style="cursor:pointer;margin-bottom:6px;">Supabase-Verbindung vorbelegt (ändern)</summary>
            <div class="form-group" style="margin-bottom:7px;">
              <input id="sb-url" type="url" class="form-input" placeholder="Project URL (https://xxx.supabase.co)" value="${escapeHtml(defaultSbUrl)}" autocomplete="off" style="font-size:15px;">
            </div>
            <div class="form-group" style="margin-bottom:7px;">
              <input id="sb-key" type="password" class="form-input" placeholder="anon / publishable Key" value="${escapeHtml(defaultSbKey)}" autocomplete="off" style="font-size:15px;">
            </div>
          </details>
        ` : `
          <div class="form-group" style="margin-bottom:7px;">
            <input id="sb-url" type="url" class="form-input" placeholder="Project URL (https://xxx.supabase.co)" value="${escapeHtml(defaultSbUrl)}" autocomplete="off" style="font-size:15px;">
          </div>
          <div class="form-group" style="margin-bottom:7px;">
            <input id="sb-key" type="password" class="form-input" placeholder="anon / publishable Key" value="${escapeHtml(defaultSbKey)}" autocomplete="off" style="font-size:15px;">
          </div>
        `}
        <div class="form-group" style="margin-bottom:7px;">
          <input id="sb-email" type="email" class="form-input" placeholder="E-Mail-Adresse" autocomplete="email" style="font-size:15px;">
        </div>
        <div class="form-group" style="margin-bottom:10px;">
          <input id="sb-pass" type="password" class="form-input" placeholder="Passwort (mind. 6 Zeichen)" autocomplete="current-password" style="font-size:15px;">
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-primary btn-sm" id="sb-login">Anmelden</button>
          <button type="button" class="btn btn-soft btn-sm" id="sb-signup">Konto erstellen</button>
        </div>
        <p class="small subtle" style="margin:8px 0 0;line-height:1.4;">
          ${sbPreconfigured
            ? 'Projekt ist bereits fest verknüpft – nur noch mit E-Mail &amp; Passwort anmelden.'
            : 'Project URL ist bereits eingetragen – nur noch den öffentlichen <code>anon / publishable Key</code> einfügen.'}
        </p>
      `}
    </div>

    <div class="section-header"><h3 class="section-title">Erscheinungsbild</h3></div>
    <div class="card">
      <div class="form-label" style="margin-left:0;">Modus</div>
      <div class="segmented" id="st-theme-seg">
        <button type="button" class="${s.theme === 'dark' ? 'active' : ''}" data-t="dark">Dunkel</button>
        <button type="button" class="${s.theme === 'light' ? 'active' : ''}" data-t="light">Hell</button>
        <button type="button" class="${s.theme === 'system' ? 'active' : ''}" data-t="system">System</button>
      </div>
      <div class="form-label" style="margin-left:0;margin-top:12px;">Akzentfarbe</div>
      <div class="swatch-row" id="st-accent-row">
        ${ACCENTS.map((a) => `
          <button type="button" class="swatch ${s.accent === a.id ? 'active' : ''}" data-ac="${a.id}" style="background:${a.hex};" aria-label="${a.label}">
            ${s.accent === a.id ? icons.check.replace('<svg', '<svg style="width:16px;height:16px;"') : ''}
          </button>
        `).join('')}
      </div>
    </div>

    <div class="section-header"><h3 class="section-title">Training &amp; Timer+</h3></div>
    <div class="inset-group">
      <div class="list-row">
        <div class="list-row-content">
          <div class="list-row-title">Gewichtseinheit</div>
          <div class="list-row-sub">Gilt für alle Übungen &amp; Diagramme</div>
        </div>
        <select id="st-unit" class="form-select" style="width:auto;padding:6px 10px;">
          <option value="kg" ${s.unit === 'kg' ? 'selected' : ''}>kg</option>
          <option value="lb" ${s.unit === 'lb' ? 'selected' : ''}>lb</option>
        </select>
      </div>
      <div class="list-row">
        <div class="list-row-content">
          <div class="list-row-title">Standard-Pausentimer</div>
          <div class="list-row-sub">Für neue Übungen</div>
        </div>
        <select id="st-rest" class="form-select" style="width:auto;padding:6px 10px;">
          ${[45, 60, 75, 90, 120, 150, 180].map((v) => `<option value="${v}" ${s.defaultRest === v ? 'selected' : ''}>${v} s</option>`).join('')}
        </select>
      </div>
      <div class="list-row">
        <div class="list-row-content">
          <div class="list-row-title">Langhantel-Gewicht</div>
          <div class="list-row-sub">Für den Scheibenrechner</div>
        </div>
        <select id="st-bar" class="form-select" style="width:auto;padding:6px 10px;">
          ${[20, 15, 10].map((v) => `<option value="${v}" ${s.barbellWeight === v ? 'selected' : ''}>${v} kg</option>`).join('')}
        </select>
      </div>
      <div class="list-row">
        <div class="list-row-content">
          <div class="list-row-title">Timer+ Signalton</div>
          <div class="list-row-sub">Ton &amp; Vibration nach Ablauf</div>
        </div>
        <label class="toggle">
          <input type="checkbox" id="st-sound" ${s.timerSound ? 'checked' : ''}>
          <span class="toggle-slider"></span>
        </label>
      </div>
      <div class="list-row">
        <div class="list-row-content">
          <div class="list-row-title">Assistierter Modus</div>
          <div class="list-row-sub">Springt automatisch zur nächsten Übung</div>
        </div>
        <label class="toggle">
          <input type="checkbox" id="st-assist" ${s.assistedMove ? 'checked' : ''}>
          <span class="toggle-slider"></span>
        </label>
      </div>
    </div>

    <div class="section-header"><h3 class="section-title">iCloud Drive &amp; Datei-Backup</h3></div>
    <div class="inset-group">
      <button type="button" class="list-row tappable" id="st-icloud-backup">
        <span style="color:var(--accent);display:inline-flex;width:20px;height:20px;">${icons.share}</span>
        <div class="list-row-content">
          <div class="list-row-title">In iCloud Drive / Dateien sichern</div>
          <div class="list-row-sub">Öffnet iOS Teilen-Menü${lastBackupAt ? ` · Zuletzt: ${formatTs(lastBackupAt)}` : ''}</div>
        </div>
        ${icons.chevronRight}
      </button>
      <button type="button" class="list-row tappable" id="st-exp-json">
        <span style="color:var(--cyan);display:inline-flex;width:20px;height:20px;">${icons.download}</span>
        <div class="list-row-content">
          <div class="list-row-title">JSON-Backup herunterladen</div>
          <div class="list-row-sub">Übungen, Pläne, Verlauf &amp; Maße</div>
        </div>
        ${icons.chevronRight}
      </button>
      <button type="button" class="list-row tappable" id="st-imp-json">
        <span style="color:var(--green);display:inline-flex;width:20px;height:20px;">${icons.upload}</span>
        <div class="list-row-content">
          <div class="list-row-title">JSON-Backup importieren</div>
          <div class="list-row-sub">Aus iCloud Drive / Dateien wiederherstellen</div>
        </div>
        ${icons.chevronRight}
      </button>
      <button type="button" class="list-row tappable" id="st-exp-csv">
        <span style="color:var(--orange);display:inline-flex;width:20px;height:20px;">${icons.exercises}</span>
        <div class="list-row-content">
          <div class="list-row-title">Workouts als CSV exportieren</div>
          <div class="list-row-sub">Kompatibel mit Excel &amp; Numbers</div>
        </div>
        ${icons.chevronRight}
      </button>
      <button type="button" class="list-row tappable" id="st-demo">
        <span style="color:var(--purple);display:inline-flex;width:20px;height:20px;">${icons.sparkle}</span>
        <div class="list-row-content">
          <div class="list-row-title">Demo-Daten laden</div>
          <div class="list-row-sub">4 Wochen Beispiel-Historie für Charts &amp; Heatmap</div>
        </div>
        ${icons.chevronRight}
      </button>
    </div>

    <details class="card" style="padding:10px 14px;" ${gistConnected ? 'open' : ''}>
      <summary style="font-size:13px;font-weight:700;color:var(--text-secondary);cursor:pointer;">
        Alternative: GitHub-Gist Cloud-Sync ${gistConnected ? '(Aktiv)' : '(Optional)'}
      </summary>
      <div style="margin-top:10px;">
        ${gistConnected ? `
          <div class="small muted" style="margin-bottom:8px;">
            Verbunden: <strong>@${escapeHtml(cloudCfg.username || 'GitHub')}</strong> · Zuletzt: ${formatTs(cloudCfg.lastSyncedAt)}
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary btn-sm" id="cl-push">${icons.upload} Sichern</button>
            <button type="button" class="btn btn-secondary btn-sm" id="cl-pull">${icons.download} Laden</button>
          </div>
          <button type="button" class="text-btn danger" id="cl-disconnect" style="display:block;margin:6px auto 0;font-size:13px;">Trennen</button>
        ` : `
          <a href="https://github.com/settings/tokens/new?scopes=gist&description=LiftBook+Sync" target="_blank" rel="noopener noreferrer" class="btn btn-soft btn-block btn-sm" style="margin-bottom:8px;text-decoration:none;">
            GitHub-Token erstellen (Scope „gist“)
          </a>
          <input id="cl-token-input" type="password" class="form-input" placeholder="Token hier einfügen (ghp_...)" autocomplete="off" style="font-size:15px;margin-bottom:8px;">
          <button type="button" class="btn btn-secondary btn-block btn-sm" id="cl-connect">${icons.link} Verbinden &amp; Prüfen</button>
        `}
      </div>
    </details>

    <div class="inset-group">
      <button type="button" class="list-row tappable" id="st-reset" style="color:var(--red);">
        <span style="display:inline-flex;width:20px;height:20px;">${icons.trash}</span>
        <div class="list-row-content">
          <div class="list-row-title">Alle Daten zurücksetzen</div>
          <div class="list-row-sub">Setzt App auf Auslieferungszustand zurück</div>
        </div>
      </button>
    </div>

    <p class="small subtle" style="text-align:center;margin:12px 0 8px;">
      Lokal gespeichert in IndexedDB · Mit Supabase Cloud-Datenbank oder iCloud Drive Backup vor jedem iPhone-Reset geschützt.
    </p>
  `;

  // ---------- Supabase Auth & Sync Handlers ----------
  const handlePostAuth = async (cfg) => {
    await saveSupabaseConfig(cfg);
    try {
      const remote = await checkRemoteSupabaseSummary(cfg);
      if (remote.total > 0) {
        const restore = await confirmDialog(
          'Cloud-Daten gefunden!',
          `In deiner Supabase-Datenbank liegen bereits Daten (${remote.summary}). Möchtest du sie wiederherstellen oder deine lokalen Daten hochladen?`,
          'Wiederherstellen',
          false,
          'Lokal hochladen'
        );
        if (restore) {
          await pullAllFromSupabase(app, { silent: false });
        } else {
          await pushAllToSupabase(app, { silent: false });
        }
      } else {
        await pushAllToSupabase(app, { silent: false });
      }
      renderSettingsView(app);
    } catch (err) {
      showToast(`Hinweis: ${err.message}`);
      renderSettingsView(app);
    }
  };

  if (sbConnected) {
    main.querySelector('#sb-auto').addEventListener('change', async (e) => {
      await saveSupabaseConfig({ ...sbCfg, autoSync: e.target.checked });
      showToast(e.target.checked ? 'Supabase Auto-Sync aktiv' : 'Auto-Sync pausiert');
    });
    main.querySelector('#sb-push').addEventListener('click', async () => {
      await pushAllToSupabase(app, { silent: false });
      renderSettingsView(app);
    });
    main.querySelector('#sb-pull').addEventListener('click', async () => {
      const ok = await confirmDialog('Aus Supabase laden?', 'Lokale Daten werden durch den Stand deiner Cloud-Datenbank ersetzt.', 'Laden', false);
      if (!ok) return;
      try {
        await pullAllFromSupabase(app, { silent: false });
        renderSettingsView(app);
      } catch (err) {
        showToast(`Fehler: ${err.message}`);
      }
    });
    main.querySelector('#sb-logout').addEventListener('click', async () => {
      const ok = await confirmDialog('Abmelden?', 'Deine Daten bleiben sicher in Supabase gespeichert. Auf diesem Gerät wird nur die Sitzung beendet.', 'Abmelden', true);
      if (!ok) return;
      await signOutSupabase();
      showToast('Erfolgreich abgemeldet');
      renderSettingsView(app);
    });
  } else {
    main.querySelector('#sb-login')?.addEventListener('click', async () => {
      const btn = main.querySelector('#sb-login');
      const url = main.querySelector('#sb-url').value.trim();
      const key = main.querySelector('#sb-key').value.trim();
      const email = main.querySelector('#sb-email').value.trim();
      const pass = main.querySelector('#sb-pass').value;
      btn.disabled = true;
      btn.textContent = 'Anmelden...';
      try {
        const cfg = await signInSupabase(url, key, email, pass);
        await handlePostAuth(cfg);
      } catch (err) {
        showToast(`Fehler: ${err.message}`);
        btn.disabled = false;
        btn.textContent = 'Anmelden';
      }
    });

    main.querySelector('#sb-signup')?.addEventListener('click', async () => {
      const btn = main.querySelector('#sb-signup');
      const url = main.querySelector('#sb-url').value.trim();
      const key = main.querySelector('#sb-key').value.trim();
      const email = main.querySelector('#sb-email').value.trim();
      const pass = main.querySelector('#sb-pass').value;
      btn.disabled = true;
      btn.textContent = 'Erstelle...';
      try {
        const res = await signUpSupabase(url, key, email, pass);
        if (res.needsConfirmation) {
          await saveSupabaseConfig({ url: res.url, anonKey: res.anonKey, email: res.email });
          showToast('Bestätigungs-E-Mail gesendet! Danach bitte anmelden.', 4500);
          btn.disabled = false;
          btn.textContent = 'Konto erstellen';
          return;
        }
        await handlePostAuth(res.config);
      } catch (err) {
        showToast(`Fehler: ${err.message}`);
        btn.disabled = false;
        btn.textContent = 'Konto erstellen';
      }
    });
  }

  // ---------- Optional GitHub Gist Handlers ----------
  if (gistConnected) {
    main.querySelector('#cl-push')?.addEventListener('click', async () => {
      await pushToCloud(app, { silent: false });
      renderSettingsView(app);
    });
    main.querySelector('#cl-pull')?.addEventListener('click', async () => {
      const ok = await confirmDialog('Aus Cloud laden?', 'Lokale Daten werden durch dein letztes GitHub-Cloud-Backup ersetzt.', 'Laden', false);
      if (!ok) return;
      try {
        await pullFromCloud(app, { silent: false });
        renderSettingsView(app);
      } catch (err) {
        showToast(`Fehler: ${err.message}`);
      }
    });
    main.querySelector('#cl-disconnect')?.addEventListener('click', async () => {
      const ok = await confirmDialog('Cloud-Sync trennen?', 'Dein Backup bleibt im privaten GitHub-Gist erhalten.', 'Trennen', true);
      if (!ok) return;
      await saveCloudConfig(null);
      showToast('GitHub-Sync getrennt');
      renderSettingsView(app);
    });
  } else {
    main.querySelector('#cl-connect')?.addEventListener('click', async () => {
      const btn = main.querySelector('#cl-connect');
      const token = main.querySelector('#cl-token-input').value.trim();
      if (!token) {
        showToast('Bitte zuerst den GitHub-Token einfügen.');
        return;
      }
      btn.disabled = true;
      btn.textContent = 'Prüfe...';
      try {
        const { username, existingGist } = await connectGitHubSync(token);
        if (existingGist) {
          const restore = await confirmDialog(
            'Cloud-Backup gefunden!',
            `Auf @${username} liegt bereits ein Backup (${existingGist.summary}). Wiederherstellen oder lokal hochladen?`,
            'Wiederherstellen',
            false,
            'Lokal hochladen'
          );
          await saveCloudConfig({
            token, username, gistId: existingGist.id, autoSync: true,
            lastSyncedAt: Date.now(), lastSyncStatus: 'ok', pendingSync: false,
            lastSummary: existingGist.summary
          });
          if (restore) await pullFromCloud(app, { silent: false });
          else await pushToCloud(app, { silent: false });
        } else {
          const payload = await exportAllJSON();
          const created = await createCloudGist(token, payload);
          await saveCloudConfig({
            token, username, gistId: created.id, autoSync: true,
            lastSyncedAt: Date.now(), lastSyncStatus: 'ok', pendingSync: false
          });
          showToast('☁️ Privates Cloud-Backup eingerichtet!');
        }
        renderSettingsView(app);
      } catch (err) {
        showToast(`Fehler: ${err.message}`);
        btn.disabled = false;
        btn.innerHTML = `${icons.link} Verbinden &amp; Prüfen`;
      }
    });
  }

  // ---------- Theme, Training & Backup Handlers ----------
  const updateSetting = async (patch, rerender = false) => {
    app.state.settings = { ...app.state.settings, ...patch };
    await saveSettings(app.state.settings);
    app.applyTheme();
    app.notifyDataChanged?.();
    if (rerender) renderSettingsView(app);
  };

  main.querySelectorAll('#st-theme-seg button').forEach((b) => {
    b.addEventListener('click', () => updateSetting({ theme: b.getAttribute('data-t') }, true));
  });
  main.querySelectorAll('#st-accent-row .swatch').forEach((sw) => {
    sw.addEventListener('click', () => updateSetting({ accent: sw.getAttribute('data-ac') }, true));
  });

  main.querySelector('#st-unit').addEventListener('change', (e) => updateSetting({ unit: e.target.value }));
  main.querySelector('#st-rest').addEventListener('change', (e) => updateSetting({ defaultRest: Number(e.target.value) }));
  main.querySelector('#st-bar').addEventListener('change', (e) => updateSetting({ barbellWeight: Number(e.target.value) }));
  main.querySelector('#st-sound').addEventListener('change', (e) => updateSetting({ timerSound: e.target.checked }));
  main.querySelector('#st-assist').addEventListener('change', (e) => updateSetting({ assistedMove: e.target.checked }));

  main.querySelector('#st-icloud-backup').addEventListener('click', async () => {
    const data = await exportAllJSON();
    const date = new Date().toISOString().slice(0, 10);
    await saveBackupToFilesOrDownload(`liftbook-backup-${date}.json`, JSON.stringify(data, null, 2));
    renderSettingsView(app);
  });

  main.querySelector('#st-exp-json').addEventListener('click', async () => {
    const data = await exportAllJSON();
    const date = new Date().toISOString().slice(0, 10);
    triggerFileDownload(`liftbook-backup-${date}.json`, JSON.stringify(data, null, 2), 'application/json');
    await setLastBackupAt(Date.now());
    showToast('JSON-Backup heruntergeladen');
    renderSettingsView(app);
  });

  main.querySelector('#st-imp-json').addEventListener('click', async () => {
    const file = await pickFile('.json');
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const ok = await confirmDialog('Backup importieren?', 'Bestehende Daten werden durch das ausgewählte Backup ersetzt.', 'Importieren', false);
      if (!ok) return;
      await importAllJSON(parsed);
      await app.reloadData();
      app.applyTheme();
      app.notifyDataChanged?.();
      showToast('Backup erfolgreich wiederhergestellt');
      renderSettingsView(app);
    } catch (err) {
      showToast(`Fehler: ${err.message}`);
    }
  });

  main.querySelector('#st-exp-csv').addEventListener('click', async () => {
    const csv = await exportLogsCSV();
    const date = new Date().toISOString().slice(0, 10);
    triggerFileDownload(`liftbook-workouts-${date}.csv`, csv, 'text/csv;charset=utf-8');
    showToast('CSV-Export heruntergeladen');
  });

  main.querySelector('#st-demo').addEventListener('click', async () => {
    const ok = await confirmDialog('Demo-Daten laden?', 'Es werden 7 Beispiel-Workouts und 5 Körpermaße hinzugefügt, um Charts & Heatmap zu testen.', 'Laden', false);
    if (!ok) return;
    const { logs, measurements } = createDemoHistory();
    await saveLogs(logs);
    await saveMeasurements(measurements);
    await app.reloadData();
    app.notifyDataChanged?.();
    showToast('Demo-Daten geladen!');
  });

  main.querySelector('#st-reset').addEventListener('click', async () => {
    const first = await confirmDialog('Alle Daten löschen?', 'Eigene Übungen, Trainingspläne, Verlauf und Körpermaße werden gelöscht.', 'Weiter', true);
    if (!first) return;
    const second = await confirmDialog('Wirklich zurücksetzen?', 'Dieser Vorgang kann ohne Cloud-Sync/JSON-Backup nicht rückgängig gemacht werden.', 'Endgültig löschen', true);
    if (!second) return;
    await resetAllData();
    await app.reloadData();
    app.applyTheme();
    showToast('App zurückgesetzt');
    renderSettingsView(app);
  });
}
