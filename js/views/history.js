/* =========================================================
   LiftBook – History & Analytics View
   Calendar · Log List · Muscle Heatmap · Radar & Volume Charts
   ========================================================= */

import {
  deleteLog,
  saveRoutine,
  computeMuscleStats,
  getExercisePRs,
  formatWeight,
  formatVolume,
  formatDuration,
  formatDateDE,
  uid
} from '../db.js';
import { renderBodyMap } from '../components/body-map.js';
import { renderBarChart, renderRadarChart } from '../components/charts.js';
import { icons, escapeHtml, openSheet, confirmDialog, showToast } from '../components/ui.js';

let subTab = 'calendar'; // 'calendar' | 'logs' | 'stats'
let calCursor = new Date();
let selectedDateKey = new Date().toISOString().slice(0, 10);
let statsRange = '30'; // '7' | '30' | '90' | 'all'

function toDateKey(ts) {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function renderHistoryView(app) {
  app.setHeader({
    title: 'Verlauf',
    subtitle: `${app.state.logs.length} ${app.state.logs.length === 1 ? 'Training' : 'Trainings'} gespeichert`
  });

  const main = app.els.main;
  main.innerHTML = `
    <div class="segmented" id="hist-seg">
      <button class="${subTab === 'calendar' ? 'active' : ''}" data-st="calendar">Kalender</button>
      <button class="${subTab === 'logs' ? 'active' : ''}" data-st="logs">Protokoll</button>
      <button class="${subTab === 'stats' ? 'active' : ''}" data-st="stats">Statistik</button>
    </div>
    <div id="hist-body"></div>
  `;

  main.querySelectorAll('#hist-seg button').forEach((b) => {
    b.addEventListener('click', () => {
      subTab = b.getAttribute('data-st');
      renderHistoryView(app);
    });
  });

  const body = main.querySelector('#hist-body');
  if (subTab === 'calendar') renderCalendarTab(app, body);
  else if (subTab === 'logs') renderLogsTab(app, body);
  else renderStatsTab(app, body);
}

function workoutLogCardHtml(log, unit) {
  const exCount = (log.exercises || []).length;
  return `
    <button type="button" class="list-row tappable" data-log-id="${escapeHtml(log.id)}">
      <div style="width:6px;align-self:stretch;border-radius:4px;background:${escapeHtml(log.color || 'var(--accent)')};flex-shrink:0;"></div>
      <div class="list-row-content">
        <div class="list-row-title">${escapeHtml(log.name)}</div>
        <div class="list-row-sub tabular">${formatDateDE(log.startTime)} · ${formatDuration(log.durationSec)} · ${exCount} Übungen</div>
      </div>
      <div class="list-row-right">
        <span class="badge accent tabular">${formatVolume(log.totalVolume || 0, unit)}</span>
        ${icons.chevronRight}
      </div>
    </button>
  `;
}

function bindLogClicks(app, root) {
  root.querySelectorAll('[data-log-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const log = app.state.logs.find((l) => l.id === btn.getAttribute('data-log-id'));
      if (log) openWorkoutLogDetail(app, log);
    });
  });
}

function renderCalendarTab(app, container) {
  const unit = app.state.settings.unit;
  const year = calCursor.getFullYear();
  const month = calCursor.getMonth();
  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayKey = toDateKey(Date.now());

  const logsByDay = new Map();
  let monthVol = 0;
  let monthSec = 0;
  let monthCount = 0;

  app.state.logs.forEach((log) => {
    const k = toDateKey(log.startTime);
    if (!logsByDay.has(k)) logsByDay.set(k, []);
    logsByDay.get(k).push(log);
    const d = new Date(log.startTime);
    if (d.getFullYear() === year && d.getMonth() === month) {
      monthCount++;
      monthVol += log.totalVolume || 0;
      monthSec += log.durationSec || 0;
    }
  });

  const monthLabel = calCursor.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push('<div class="cal-day empty"></div>');
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const has = logsByDay.has(key);
    const cls = ['cal-day', key === todayKey ? 'today' : '', key === selectedDateKey ? 'selected' : '', has ? 'has-workout' : ''].filter(Boolean).join(' ');
    cells.push(`<button type="button" class="${cls}" data-day="${key}">${d}</button>`);
  }

  const selectedLogs = logsByDay.get(selectedDateKey) || [];

  container.innerHTML = `
    <div class="kpi-grid cols-3">
      <div class="kpi-card">
        <div class="kpi-value">${monthCount}</div>
        <div class="kpi-label">Trainings</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-value">${formatVolume(monthVol, unit)}</div>
        <div class="kpi-label">Volumen</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-value">${Math.round(monthSec / 60)} min</div>
        <div class="kpi-label">Zeit</div>
      </div>
    </div>

    <div class="card">
      <div class="cal-header">
        <button type="button" class="icon-btn subtle" id="cal-prev" aria-label="Vorheriger Monat">${icons.chevronLeft}</button>
        <div class="cal-month-label" style="text-transform:capitalize;">${escapeHtml(monthLabel)}</div>
        <button type="button" class="icon-btn subtle" id="cal-next" aria-label="Nächster Monat">${icons.chevronRight}</button>
      </div>
      <div class="cal-weekdays">
        <span>Mo</span><span>Di</span><span>Mi</span><span>Do</span><span>Fr</span><span>Sa</span><span>So</span>
      </div>
      <div class="cal-days">${cells.join('')}</div>
    </div>

    <div class="section-header">
      <h3 class="section-title">${formatDateDE(selectedDateKey + 'T12:00:00')}</h3>
    </div>
    ${selectedLogs.length
      ? `<div class="inset-group">${selectedLogs.map((l) => workoutLogCardHtml(l, unit)).join('')}</div>`
      : `<div class="card compact"><span class="small muted">Kein Training an diesem Tag eingetragen.</span></div>`
    }
  `;

  container.querySelector('#cal-prev').addEventListener('click', () => {
    calCursor = new Date(year, month - 1, 1);
    renderCalendarTab(app, container);
  });
  container.querySelector('#cal-next').addEventListener('click', () => {
    calCursor = new Date(year, month + 1, 1);
    renderCalendarTab(app, container);
  });
  container.querySelectorAll('[data-day]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedDateKey = btn.getAttribute('data-day');
      renderCalendarTab(app, container);
    });
  });
  bindLogClicks(app, container);
}

function renderLogsTab(app, container) {
  const unit = app.state.settings.unit;
  if (app.state.logs.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        ${icons.history}
        <h3>Noch keine Trainings protokolliert</h3>
        <p>Starte dein erstes Workout im Tab „Workouts“ oder lade Demo-Daten unter „Mehr“.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `<div class="inset-group">${app.state.logs.map((l) => workoutLogCardHtml(l, unit)).join('')}</div>`;
  bindLogClicks(app, container);
}

function renderStatsTab(app, container) {
  const unit = app.state.settings.unit;
  const now = Date.now();
  const filteredLogs = statsRange === 'all'
    ? app.state.logs
    : app.state.logs.filter((l) => l.startTime >= now - Number(statsRange) * 86400000);

  const totalVol = filteredLogs.reduce((a, l) => a + (l.totalVolume || 0), 0);
  const totalSets = filteredLogs.reduce((a, l) => a + (l.totalSets || 0), 0);
  const { heatmap, radarGroups } = computeMuscleStats(filteredLogs, app.state.exercises);

  // Weekly volume (last 6 weeks)
  const weeks = [];
  for (let i = 5; i >= 0; i--) {
    const start = now - (i + 1) * 7 * 86400000;
    const end = now - i * 7 * 86400000;
    const wVol = app.state.logs
      .filter((l) => l.startTime >= start && l.startTime < end)
      .reduce((a, l) => a + (l.totalVolume || 0), 0);
    weeks.push({ label: i === 0 ? 'Diese W.' : `-${i}W`, value: Math.round(unit === 'lb' ? wVol * 2.20462 : wVol) });
  }

  // Top PRs across exercised movements
  const touchedIds = new Set();
  app.state.logs.forEach((l) => (l.exercises || []).forEach((e) => touchedIds.add(e.exerciseId)));
  const exMap = new Map(app.state.exercises.map((e) => [e.id, e]));
  const prRows = Array.from(touchedIds)
    .map((id) => ({ ex: exMap.get(id), prs: getExercisePRs(app.state.logs, id) }))
    .filter((r) => r.ex && r.prs.maxWeight > 0)
    .sort((a, b) => b.prs.bestE1RM - a.prs.bestE1RM)
    .slice(0, 6);

  container.innerHTML = `
    <div class="chip-row" id="stats-range-chips">
      ${[['7', '7 Tage'], ['30', '30 Tage'], ['90', '90 Tage'], ['all', 'Alle']].map(([val, lbl]) => `
        <button class="chip ${statsRange === val ? 'active' : ''}" data-r="${val}">${lbl}</button>
      `).join('')}
    </div>

    <div class="kpi-grid cols-3">
      <div class="kpi-card">
        <div class="kpi-value">${filteredLogs.length}</div>
        <div class="kpi-label">Einheiten</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-value">${totalSets}</div>
        <div class="kpi-label">Sätze</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-value">${formatVolume(totalVol, unit)}</div>
        <div class="kpi-label">Volumen</div>
      </div>
    </div>

    <div class="card">
      <div class="form-label" style="margin-left:0;">Muskel-Heatmap (Trainingsbelastung)</div>
      <div id="stats-heatmap"></div>
    </div>

    <div class="card">
      <div class="form-label" style="margin-left:0;">Muskelgruppen-Verteilung</div>
      <div id="stats-radar"></div>
    </div>

    <div class="card">
      <div class="form-label" style="margin-left:0;">Wöchentliches Volumen (6 Wochen)</div>
      <div id="stats-bars"></div>
    </div>

    ${prRows.length > 0 ? `
      <div class="section-header"><h3 class="section-title">Top Bestleistungen (e1RM)</h3></div>
      <div class="inset-group">
        ${prRows.map((r) => `
          <div class="list-row">
            <span style="color:var(--yellow);display:inline-flex;width:20px;height:20px;">${icons.trophy}</span>
            <div class="list-row-content">
              <div class="list-row-title">${escapeHtml(r.ex.name)}</div>
              <div class="list-row-sub">Max: ${formatWeight(r.prs.maxWeight, unit)} · ${r.prs.totalSessions}× trainiert</div>
            </div>
            <div class="list-row-right">
              <span class="badge pr tabular">${formatWeight(r.prs.bestE1RM, unit)}</span>
            </div>
          </div>
        `).join('')}
      </div>
    ` : ''}
  `;

  container.querySelectorAll('#stats-range-chips .chip').forEach((c) => {
    c.addEventListener('click', () => {
      statsRange = c.getAttribute('data-r');
      renderStatsTab(app, container);
    });
  });

  renderBodyMap(container.querySelector('#stats-heatmap'), { mode: 'heatmap', heatmap });
  renderRadarChart(container.querySelector('#stats-radar'), Object.entries(radarGroups).map(([label, value]) => ({ label, value })));
  renderBarChart(container.querySelector('#stats-bars'), weeks, { unit });
}

export function openWorkoutLogDetail(app, log) {
  const unit = app.state.settings.unit;
  const exMap = new Map(app.state.exercises.map((e) => [e.id, e]));
  const { heatmap } = computeMuscleStats([log], app.state.exercises);

  const wrap = document.createElement('div');
  wrap.innerHTML = `
    <div class="kpi-grid cols-3">
      <div class="kpi-card">
        <div class="kpi-value">${formatDuration(log.durationSec)}</div>
        <div class="kpi-label">Dauer</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-value">${log.totalSets || 0}</div>
        <div class="kpi-label">Sätze</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-value">${formatVolume(log.totalVolume || 0, unit)}</div>
        <div class="kpi-label">Volumen</div>
      </div>
    </div>

    <div class="card">
      <div class="form-label" style="margin-left:0;">Beanspruchte Muskeln</div>
      <div id="ld-heatmap"></div>
    </div>

    ${(log.exercises || []).map((item) => {
      const exObj = exMap.get(item.exerciseId);
      const name = exObj?.name || item.exerciseName || item.exerciseId;
      const doneSets = (item.sets || []).filter((s) => s.done);
      return `
        <div class="card compact">
          <div style="font-size:15px;font-weight:700;margin-bottom:6px;color:var(--accent);">${escapeHtml(name)}</div>
          <div style="display:flex;flex-direction:column;gap:4px;">
            ${doneSets.map((s, idx) => `
              <div style="display:flex;justify-content:space-between;font-size:13px;" class="tabular">
                <span class="muted">${s.type && s.type !== 'N' ? `${s.type}` : idx + 1}. Satz</span>
                <strong>${formatWeight(s.weight, unit)} × ${s.reps}</strong>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }).join('')}

    ${log.notes ? `<div class="card compact"><div class="form-label" style="margin-left:0;">Notizen</div><div class="small muted">${escapeHtml(log.notes)}</div></div>` : ''}

    <div class="btn-row" style="margin-top:8px;">
      <button type="button" class="btn btn-soft btn-sm" id="ld-save-rt">${icons.plus} Als Routine</button>
      <button type="button" class="btn btn-danger btn-sm" id="ld-del">${icons.trash} Löschen</button>
    </div>
  `;

  const sheet = openSheet({
    title: log.name,
    subtitle: formatDateDE(log.startTime),
    content: wrap
  });

  renderBodyMap(wrap.querySelector('#ld-heatmap'), { mode: 'heatmap', heatmap });

  wrap.querySelector('#ld-save-rt').addEventListener('click', async () => {
    const newRt = {
      id: uid('rt'),
      name: `${log.name} (Vorlage)`,
      color: log.color || '#0A84FF',
      notes: log.notes || '',
      order: app.state.routines.length,
      exercises: (log.exercises || []).map((item) => ({
        exerciseId: item.exerciseId,
        rest: exMap.get(item.exerciseId)?.defaultRest || 90,
        supersetGroup: item.supersetGroup || null,
        sets: (item.sets || []).filter((s) => s.done).map((s) => ({
          type: s.type || 'N',
          reps: s.reps || 10,
          weight: s.weight || 0
        }))
      }))
    };
    await saveRoutine(newRt);
    await app.reloadData();
    app.notifyDataChanged?.();
    showToast('Als neue Routine gespeichert');
  });

  wrap.querySelector('#ld-del').addEventListener('click', async () => {
    const ok = await confirmDialog('Eintrag löschen?', 'Dieses Training wird dauerhaft aus dem Verlauf entfernt.', 'Löschen', true);
    if (!ok) return;
    await deleteLog(log.id);
    await app.reloadData();
    app.notifyDataChanged?.();
    sheet.close();
    showToast('Training gelöscht');
    app.renderCurrentTab();
  });
}
