/* =========================================================
   LiftBook – Body Measurements View (Körpermaße)
   Track weight, body fat %, and body circumferences + charts
   ========================================================= */

import { saveMeasurement, deleteMeasurement, formatDateDE, uid } from '../db.js';
import { renderLineChart } from '../components/charts.js';
import { icons, escapeHtml, openSheet, confirmDialog, showToast } from '../components/ui.js';

const METRICS = [
  { key: 'weight',  label: 'Körpergewicht', unit: 'kg' },
  { key: 'bodyFat', label: 'Körperfettanteil', unit: '%' },
  { key: 'chest',   label: 'Brust', unit: 'cm' },
  { key: 'waist',   label: 'Taille', unit: 'cm' },
  { key: 'hips',    label: 'Hüfte', unit: 'cm' },
  { key: 'shoulders', label: 'Schultern', unit: 'cm' },
  { key: 'neck',    label: 'Nacken', unit: 'cm' },
  { key: 'bicepsL', label: 'Bizeps Links', unit: 'cm' },
  { key: 'bicepsR', label: 'Bizeps Rechts', unit: 'cm' },
  { key: 'thighL',  label: 'Oberschenkel L', unit: 'cm' },
  { key: 'thighR',  label: 'Oberschenkel R', unit: 'cm' },
  { key: 'calfL',   label: 'Wade Links', unit: 'cm' },
  { key: 'calfR',   label: 'Wade Rechts', unit: 'cm' }
];

let selectedMetric = 'weight';

export function renderMeasurementsView(app) {
  app.setHeader({
    title: 'Körpermaße',
    subtitle: `${app.state.measurements.length} ${app.state.measurements.length === 1 ? 'Messung' : 'Messungen'}`,
    right: (() => {
      const btn = document.createElement('button');
      btn.className = 'icon-btn primary';
      btn.setAttribute('aria-label', 'Neue Messung hinzufügen');
      btn.innerHTML = icons.plus;
      btn.addEventListener('click', () => openMeasurementSheet(app, null));
      return btn;
    })()
  });

  const main = app.els.main;
  const list = app.state.measurements;

  const getSeries = (key) => list
    .filter((m) => m[key] !== undefined && m[key] !== null && m[key] !== '')
    .map((m) => ({ date: m.date, value: Number(m[key]) }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const metricObj = METRICS.find((m) => m.key === selectedMetric) || METRICS[0];
  const series = getSeries(metricObj.key);
  const latest = series.length > 0 ? series[series.length - 1] : null;
  const prev = series.length > 1 ? series[series.length - 2] : null;
  const delta = latest && prev ? Math.round((latest.value - prev.value) * 10) / 10 : null;

  main.innerHTML = `
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:10px;">
        <div>
          <div class="small muted">${escapeHtml(metricObj.label)}</div>
          <div style="font-size:28px;font-weight:800;letter-spacing:-0.02em;" class="tabular">
            ${latest ? `${latest.value} ${metricObj.unit}` : '–'}
          </div>
        </div>
        ${delta !== null ? `<span class="badge ${delta <= 0 ? 'green' : 'orange'} tabular">${delta > 0 ? '+' : ''}${delta} ${metricObj.unit}</span>` : ''}
      </div>
      <div id="meas-chart"></div>
    </div>

    <div class="section-header"><h3 class="section-title">Messwerte auswählen</h3></div>
    <div class="kpi-grid">
      ${METRICS.map((m) => {
        const s = getSeries(m.key);
        const l = s.length > 0 ? s[s.length - 1].value : null;
        const p = s.length > 1 ? s[s.length - 2].value : null;
        const d = l !== null && p !== null ? Math.round((l - p) * 10) / 10 : null;
        return `
          <button type="button" class="kpi-card" data-mk="${m.key}" style="text-align:left;${selectedMetric === m.key ? 'border-color:var(--accent);box-shadow:0 0 0 1px var(--accent);' : ''}">
            <div class="kpi-label" style="margin-top:0;">${escapeHtml(m.label)}</div>
            <div class="kpi-value" style="font-size:18px;margin-top:2px;">${l !== null ? `${l} <span style="font-size:12px;font-weight:600;color:var(--text-secondary);">${m.unit}</span>` : '–'}</div>
            ${d !== null ? `<div class="kpi-delta ${d <= 0 ? 'up' : 'down'}">${d > 0 ? '+' : ''}${d} ${m.unit}</div>` : ''}
          </button>
        `;
      }).join('')}
    </div>

    <div class="section-header"><h3 class="section-title">Verlauf</h3></div>
    ${list.length === 0 ? `
      <div class="empty-state">
        ${icons.measurements}
        <h3>Noch keine Messungen</h3>
        <p>Erfasse Körpergewicht, KFA % oder Umfänge, um deine Entwicklung als Kurve zu sehen.</p>
        <button class="btn btn-primary" id="meas-empty-add">${icons.plus} Erste Messung eintragen</button>
      </div>
    ` : `
      <div class="inset-group">
        ${list.map((m) => {
          const summary = METRICS
            .filter((mt) => m[mt.key] !== undefined && m[mt.key] !== null && m[mt.key] !== '')
            .slice(0, 3)
            .map((mt) => `${mt.label.split(' ')[0]}: ${m[mt.key]} ${mt.unit}`)
            .join(' · ');
          return `
            <button type="button" class="list-row tappable" data-mid="${escapeHtml(m.id)}">
              <div class="list-row-content">
                <div class="list-row-title">${formatDateDE(m.date + 'T12:00:00')}</div>
                <div class="list-row-sub tabular">${escapeHtml(summary || 'Leerer Eintrag')}</div>
              </div>
              <div class="list-row-right">${icons.chevronRight}</div>
            </button>
          `;
        }).join('')}
      </div>
    `}
  `;

  renderLineChart(
    main.querySelector('#meas-chart'),
    series.map((s) => ({ label: formatDateDE(s.date + 'T12:00:00', true), value: s.value })),
    { unit: metricObj.unit, height: 165 }
  );

  main.querySelectorAll('[data-mk]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedMetric = btn.getAttribute('data-mk');
      renderMeasurementsView(app);
    });
  });

  main.querySelector('#meas-empty-add')?.addEventListener('click', () => openMeasurementSheet(app, null));

  main.querySelectorAll('[data-mid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = app.state.measurements.find((x) => x.id === btn.getAttribute('data-mid'));
      if (m) openMeasurementSheet(app, m);
    });
  });
}

function openMeasurementSheet(app, existing) {
  const isEdit = !!existing;
  const dateVal = existing?.date || new Date().toISOString().slice(0, 10);

  const saveBtn = document.createElement('button');
  saveBtn.className = 'text-btn';
  saveBtn.textContent = 'Speichern';

  const wrap = document.createElement('div');
  wrap.innerHTML = `
    <div class="form-group">
      <label class="form-label">Datum</label>
      <input id="mf-date" type="date" class="form-input" value="${dateVal}">
    </div>
    <div class="form-grid-2">
      ${METRICS.map((m) => `
        <div class="form-group">
          <label class="form-label">${escapeHtml(m.label)} (${m.unit})</label>
          <input id="mf-${m.key}" type="number" step="0.1" inputmode="decimal" class="form-input" placeholder="–" value="${existing?.[m.key] ?? ''}">
        </div>
      `).join('')}
    </div>
    ${isEdit ? `<button type="button" class="btn btn-danger btn-block btn-sm" id="mf-del" style="margin-top:8px;">${icons.trash} Messung löschen</button>` : ''}
  `;

  const sheet = openSheet({
    title: isEdit ? 'Messung bearbeiten' : 'Neue Messung',
    content: wrap,
    headerRight: saveBtn
  });

  saveBtn.addEventListener('click', async () => {
    const obj = {
      id: isEdit ? existing.id : uid('meas'),
      date: wrap.querySelector('#mf-date').value || new Date().toISOString().slice(0, 10)
    };
    let hasValue = false;
    METRICS.forEach((m) => {
      const raw = wrap.querySelector(`#mf-${m.key}`).value.trim().replace(',', '.');
      if (raw !== '') {
        const n = parseFloat(raw);
        if (!isNaN(n)) {
          obj[m.key] = Math.round(n * 10) / 10;
          hasValue = true;
        }
      }
    });
    if (!hasValue) {
      showToast('Bitte mindestens einen Messwert eingeben.');
      return;
    }
    await saveMeasurement(obj);
    await app.reloadData();
    app.notifyDataChanged?.();
    sheet.close();
    showToast('Messung gespeichert');
    renderMeasurementsView(app);
  });

  wrap.querySelector('#mf-del')?.addEventListener('click', async () => {
    const ok = await confirmDialog('Messung löschen?', 'Dieser Eintrag wird entfernt.', 'Löschen', true);
    if (!ok) return;
    await deleteMeasurement(existing.id);
    await app.reloadData();
    app.notifyDataChanged?.();
    sheet.close();
    showToast('Messung gelöscht');
    renderMeasurementsView(app);
  });
}
