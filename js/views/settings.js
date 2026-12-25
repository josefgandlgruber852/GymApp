/* =========================================================
   LiftBook – Settings, Themes, iOS Install & Backup View
   ========================================================= */

import {
  saveSettings,
  saveLogs,
  saveMeasurements,
  exportAllJSON,
  importAllJSON,
  exportLogsCSV,
  resetAllData
} from '../db.js';
import { createDemoHistory } from '../data/exercises-seed.js';
import { icons, confirmDialog, showToast, triggerFileDownload, pickFile } from '../components/ui.js';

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

export function renderSettingsView(app) {
  app.setHeader({
    title: 'Mehr & Backup',
    subtitle: 'LiftBook v1.0 · Offline-bereit'
  });

  const s = app.state.settings;
  const standalone = isStandalonePWA();
  const main = app.els.main;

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
          <li>Wähle <strong>„Zum Home-Bildschirm“</strong> → eigenes Icon, Vollbild, 100 % offline & kostenlos!</li>
        </ol>
      </div>
    ` : ''}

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

    <div class="section-header"><h3 class="section-title">Training & Timer+</h3></div>
    <div class="inset-group">
      <div class="list-row">
        <div class="list-row-content">
          <div class="list-row-title">Gewichtseinheit</div>
          <div class="list-row-sub">Gilt für alle Übungen & Diagramme</div>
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
          <div class="list-row-sub">Ton & Vibration nach Ablauf</div>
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

    <div class="section-header"><h3 class="section-title">Daten, Backup & Export</h3></div>
    <div class="inset-group">
      <button type="button" class="list-row tappable" id="st-exp-json">
        <span style="color:var(--accent);display:inline-flex;width:20px;height:20px;">${icons.download}</span>
        <div class="list-row-content">
          <div class="list-row-title">JSON-Backup exportieren</div>
          <div class="list-row-sub">Übungen, Pläne, Verlauf & Maße</div>
        </div>
        ${icons.chevronRight}
      </button>
      <button type="button" class="list-row tappable" id="st-imp-json">
        <span style="color:var(--green);display:inline-flex;width:20px;height:20px;">${icons.upload}</span>
        <div class="list-row-content">
          <div class="list-row-title">JSON-Backup importieren</div>
          <div class="list-row-sub">Vorhandene Sicherung wiederherstellen</div>
        </div>
        ${icons.chevronRight}
      </button>
      <button type="button" class="list-row tappable" id="st-exp-csv">
        <span style="color:var(--orange);display:inline-flex;width:20px;height:20px;">${icons.share}</span>
        <div class="list-row-content">
          <div class="list-row-title">Workouts als CSV exportieren</div>
          <div class="list-row-sub">Kompatibel mit Excel & Numbers</div>
        </div>
        ${icons.chevronRight}
      </button>
      <button type="button" class="list-row tappable" id="st-demo">
        <span style="color:var(--purple);display:inline-flex;width:20px;height:20px;">${icons.sparkle}</span>
        <div class="list-row-content">
          <div class="list-row-title">Demo-Daten laden</div>
          <div class="list-row-sub">4 Wochen Beispiel-Historie für Charts & Heatmap</div>
        </div>
        ${icons.chevronRight}
      </button>
    </div>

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
      Alle Daten werden lokal & privat auf deinem Gerät gespeichert.<br>
      Regelmäßige JSON-Backups sichern deinen Fortschritt dauerhaft.
    </p>
  `;

  const updateSetting = async (patch, rerender = false) => {
    app.state.settings = { ...app.state.settings, ...patch };
    await saveSettings(app.state.settings);
    app.applyTheme();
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

  main.querySelector('#st-exp-json').addEventListener('click', async () => {
    const data = await exportAllJSON();
    const date = new Date().toISOString().slice(0, 10);
    triggerFileDownload(`liftbook-backup-${date}.json`, JSON.stringify(data, null, 2), 'application/json');
    showToast('JSON-Backup heruntergeladen');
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
    showToast('Demo-Daten geladen!');
  });

  main.querySelector('#st-reset').addEventListener('click', async () => {
    const first = await confirmDialog('Alle Daten löschen?', 'Eigene Übungen, Trainingspläne, Verlauf und Körpermaße werden gelöscht.', 'Weiter', true);
    if (!first) return;
    const second = await confirmDialog('Wirklich zurücksetzen?', 'Dieser Vorgang kann ohne JSON-Backup nicht rückgängig gemacht werden.', 'Endgültig löschen', true);
    if (!second) return;
    await resetAllData();
    await app.reloadData();
    app.applyTheme();
    showToast('App zurückgesetzt');
    renderSettingsView(app);
  });
}
