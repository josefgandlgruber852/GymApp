/* =========================================================
   LiftBook – Workouts View (Routines + Routine Builder +
   Full-Screen Active Workout Matrix with Supersets & PRs)
   ========================================================= */

import { REGIONS, MUSCLES } from '../data/exercises-seed.js';
import {
  saveRoutine,
  saveRoutines,
  deleteRoutine,
  saveLog,
  saveActiveSession,
  getLastExercisePerformance,
  getExercisePRs,
  computeMuscleStats,
  calcE1RM,
  displayWeightNum,
  toStorageKg,
  formatWeight,
  formatVolume,
  formatDuration,
  formatRelativeDay,
  uid
} from '../db.js';
import { openExerciseDetail, openExerciseEditor, filterExercises, exerciseThumbHtml } from './exercises.js';
import { renderBodyMap } from '../components/body-map.js';
import { renderRadarChart } from '../components/charts.js';
import {
  icons,
  escapeHtml,
  openSheet,
  confirmDialog,
  showToast,
  triggerFileDownload,
  pickFile,
  attachDragReorder
} from '../components/ui.js';

const ROUTINE_COLORS = ['#0A84FF', '#30D158', '#FF9F0A', '#FF453A', '#BF5AF2', '#32ADE6'];
const SET_CYCLE = ['N', 'W', 'D', 'F'];

let workoutClockInterval = null;
let focusedExIdx = 0;

function lastPerformedForRoutine(logs, routineId) {
  const found = logs.find((l) => l.routineId === routineId);
  return found ? found.startTime : null;
}

export function renderWorkoutsView(app) {
  const customCount = app.state.exercises.filter((e) => e.isCustom).length;

  app.setHeader({
    title: 'Workouts',
    subtitle: 'Josefs Gymplan · Pro Features inklusive',
    right: (() => {
      const btn = document.createElement('button');
      btn.className = 'icon-btn primary';
      btn.setAttribute('aria-label', 'Neues Workout erstellen');
      btn.innerHTML = icons.plus;
      btn.addEventListener('click', () => openRoutineEditor(app, null));
      return btn;
    })()
  });

  const main = app.els.main;
  const exMap = new Map(app.state.exercises.map((e) => [e.id, e]));
  const routines = app.state.routines;
  const logs = app.state.logs;

  // Quick stats header
  const weekAgo = Date.now() - 7 * 86400000;
  const weekCount = logs.filter((l) => l.startTime >= weekAgo).length;

  main.innerHTML = `
    <div class="kpi-grid cols-3">
      <div class="kpi-card">
        <div class="kpi-value">${weekCount}</div>
        <div class="kpi-label">Diese Woche</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-value">${routines.length}</div>
        <div class="kpi-label">Routinen</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-value">${app.state.exercises.length}</div>
        <div class="kpi-label">${customCount > 0 ? `+${customCount} eigene` : 'Übungen'}</div>
      </div>
    </div>

    <div class="btn-row" style="margin-bottom:14px;">
      <button type="button" class="btn btn-primary" id="wk-quick-start">${icons.play} Freies Training</button>
      <button type="button" class="btn btn-secondary" id="wk-import-rt">${icons.upload} Import</button>
    </div>

    <div class="section-header">
      <h2 class="section-title">Meine Trainingspläne</h2>
      <span class="section-meta">${routines.length} unbegrenzt</span>
    </div>

    <div id="wk-routines-list">
      ${routines.length === 0 ? `
        <div class="empty-state">
          ${icons.workouts}
          <h3>Keine Workouts vorhanden</h3>
          <p>Erstelle deinen ersten Trainingsplan mit beliebig vielen Übungen und Supersätzen.</p>
          <button type="button" class="btn btn-primary" id="wk-empty-new">${icons.plus} Workout erstellen</button>
        </div>
      ` : routines.map((rt, idx) => {
        const lastTs = lastPerformedForRoutine(logs, rt.id);
        const totalSets = (rt.exercises || []).reduce((a, e) => a + (e.sets?.length || 0), 0);
        const names = (rt.exercises || [])
          .map((e) => exMap.get(e.exerciseId)?.name || 'Übung')
          .join(' · ');
        const regions = Array.from(new Set(
          (rt.exercises || []).map((e) => exMap.get(e.exerciseId)?.region).filter(Boolean)
        )).slice(0, 3);
        return `
          <div class="routine-card" data-rt-id="${escapeHtml(rt.id)}">
            <div class="routine-stripe" style="background:${escapeHtml(rt.color || 'var(--accent)')};"></div>
            <div class="routine-top">
              <div style="min-width:0;flex:1;">
                <h3 class="routine-name">${escapeHtml(rt.name)}</h3>
                <div class="routine-meta">${(rt.exercises || []).length} Übungen · ${totalSets} Sätze · ${formatRelativeDay(lastTs)}</div>
              </div>
              <div style="display:flex;align-items:center;gap:4px;flex-shrink:0;">
                <button type="button" class="icon-btn subtle" data-act="menu" data-idx="${idx}" aria-label="Optionen" style="width:32px;height:32px;">${icons.more}</button>
                <button type="button" class="icon-btn danger" data-act="del" data-rt="${escapeHtml(rt.id)}" aria-label="Workout löschen" style="width:32px;height:32px;">${icons.trash}</button>
              </div>
            </div>
            <div class="routine-exercises-preview">${escapeHtml(names || 'Noch keine Übungen hinzugefügt.')}</div>
            <div class="routine-footer">
              <div class="routine-tags">
                ${regions.map((r) => `<span class="badge">${escapeHtml(r)}</span>`).join('')}
              </div>
              <button type="button" class="btn btn-primary btn-sm" data-act="start" data-rt="${escapeHtml(rt.id)}">${icons.play} Starten</button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  main.querySelector('#wk-quick-start').addEventListener('click', () => startWorkoutSession(app, null));
  main.querySelector('#wk-empty-new')?.addEventListener('click', () => openRoutineEditor(app, null));

  main.querySelector('#wk-import-rt').addEventListener('click', async () => {
    const file = await pickFile('.json,.routine');
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed.name || !Array.isArray(parsed.exercises)) throw new Error('Ungültige Routine-Datei');
      const imported = {
        ...parsed,
        id: uid('rt'),
        order: app.state.routines.length
      };
      await saveRoutine(imported);
      await app.reloadData();
      showToast(`Routine „${imported.name}“ importiert`);
      renderWorkoutsView(app);
    } catch (err) {
      showToast(`Import fehlgeschlagen: ${err.message}`);
    }
  });

  main.querySelectorAll('[data-act="start"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rt = app.state.routines.find((r) => r.id === btn.getAttribute('data-rt'));
      if (rt) startWorkoutSession(app, rt);
    });
  });

  main.querySelectorAll('[data-act="menu"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-idx'));
      const rt = app.state.routines[idx];
      if (rt) openRoutineActionsSheet(app, rt, idx);
    });
  });

  main.querySelectorAll('[data-act="del"]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const rt = app.state.routines.find((r) => r.id === btn.getAttribute('data-rt'));
      if (!rt) return;
      const ok = await confirmDialog('Workout löschen?', `„${rt.name}“ wird dauerhaft gelöscht.`, 'Löschen', true);
      if (!ok) return;
      await deleteRoutine(rt.id);
      await app.reloadData();
      app.notifyDataChanged?.();
      showToast('Workout gelöscht');
      renderWorkoutsView(app);
    });
  });
}

function openRoutineActionsSheet(app, rt, idx) {
  const wrap = document.createElement('div');
  wrap.innerHTML = `
    <div class="inset-group">
      <button type="button" class="list-row tappable" data-a="edit">${icons.edit}<div class="list-row-content"><div class="list-row-title">Bearbeiten</div></div></button>
      <button type="button" class="list-row tappable" data-a="dup">${icons.copy}<div class="list-row-content"><div class="list-row-title">Duplizieren</div></div></button>
      <button type="button" class="list-row tappable" data-a="share">${icons.share}<div class="list-row-content"><div class="list-row-title">Routine exportieren (.json)</div></div></button>
      ${idx > 0 ? `<button type="button" class="list-row tappable" data-a="up">${icons.up}<div class="list-row-content"><div class="list-row-title">Nach oben verschieben</div></div></button>` : ''}
      ${idx < app.state.routines.length - 1 ? `<button type="button" class="list-row tappable" data-a="down">${icons.down}<div class="list-row-content"><div class="list-row-title">Nach unten verschieben</div></div></button>` : ''}
      <button type="button" class="list-row tappable" data-a="del" style="color:var(--red);">${icons.trash}<div class="list-row-content"><div class="list-row-title">Löschen</div></div></button>
    </div>
  `;

  const sheet = openSheet({ title: rt.name, content: wrap });

  const swap = async (targetIdx) => {
    const arr = [...app.state.routines];
    [arr[idx], arr[targetIdx]] = [arr[targetIdx], arr[idx]];
    arr.forEach((r, i) => (r.order = i));
    await saveRoutines(arr);
    await app.reloadData();
    app.notifyDataChanged?.();
    sheet.close();
    renderWorkoutsView(app);
  };

  wrap.querySelector('[data-a="edit"]').addEventListener('click', () => {
    sheet.close();
    openRoutineEditor(app, rt);
  });
  wrap.querySelector('[data-a="dup"]').addEventListener('click', async () => {
    const copy = JSON.parse(JSON.stringify(rt));
    copy.id = uid('rt');
    copy.name = `${rt.name} (Kopie)`;
    copy.order = app.state.routines.length;
    await saveRoutine(copy);
    await app.reloadData();
    app.notifyDataChanged?.();
    sheet.close();
    showToast('Routine dupliziert');
    renderWorkoutsView(app);
  });
  wrap.querySelector('[data-a="share"]').addEventListener('click', () => {
    const slug = rt.name.toLowerCase().replace(/[^a-z0-9äöüß]+/gi, '-').replace(/^-|-$/g, '');
    triggerFileDownload(`${slug || 'routine'}.json`, JSON.stringify(rt, null, 2), 'application/json');
    sheet.close();
    showToast('Routine exportiert');
  });
  wrap.querySelector('[data-a="up"]')?.addEventListener('click', () => swap(idx - 1));
  wrap.querySelector('[data-a="down"]')?.addEventListener('click', () => swap(idx + 1));
  wrap.querySelector('[data-a="del"]').addEventListener('click', async () => {
    const ok = await confirmDialog('Routine löschen?', `„${rt.name}“ wird dauerhaft gelöscht.`, 'Löschen', true);
    if (!ok) return;
    await deleteRoutine(rt.id);
    await app.reloadData();
    app.notifyDataChanged?.();
    sheet.close();
    showToast('Routine gelöscht');
    renderWorkoutsView(app);
  });
}

/* ---------- Exercise Picker Sheet (with quick Create Custom Exercise) ---------- */

export function openExercisePicker(app, onPick) {
  let query = '';
  let region = 'Alle';

  const newExBtn = document.createElement('button');
  newExBtn.className = 'text-btn';
  newExBtn.textContent = '+ Eigene';

  const wrap = document.createElement('div');
  wrap.innerHTML = `
    <div class="search-box">
      ${icons.search}
      <input id="pk-search" type="search" placeholder="Übung suchen (DE / EN)...">
    </div>
    <div class="chip-row" id="pk-chips">
      ${['Alle', 'Eigene', ...REGIONS].map((r) => `<button type="button" class="chip ${region === r ? 'active' : ''}" data-r="${escapeHtml(r)}">${escapeHtml(r)}</button>`).join('')}
    </div>
    <div id="pk-list"></div>
  `;

  const sheet = openSheet({
    title: 'Übung hinzufügen',
    subtitle: `${app.state.exercises.length} verfügbar`,
    content: wrap,
    headerRight: newExBtn
  });

  const draw = () => {
    const filtered = filterExercises(app.state.exercises, { query, region });
    const listEl = wrap.querySelector('#pk-list');
    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="empty-state"><p>Kein Treffer.</p><button class="btn btn-primary btn-sm" id="pk-new-inline">${icons.plus} Eigene Übung erstellen</button></div>`;
      listEl.querySelector('#pk-new-inline')?.addEventListener('click', () => {
        openExerciseEditor(app, { name: query }, (created) => {
          if (created) {
            sheet.close();
            onPick(created);
          }
        });
      });
      return;
    }

    listEl.innerHTML = `
      <div class="inset-group">
        ${filtered.map((ex) => {
          const primary = (ex.primaryMuscles || []).map((m) => MUSCLES[m]?.label || m).join(', ');
          return `
            <button type="button" class="list-row tappable ex-row" data-pick="${escapeHtml(ex.id)}">
              ${exerciseThumbHtml(ex)}
              <div class="list-row-content">
                <div class="list-row-title">${escapeHtml(ex.name)}</div>
                <div class="list-row-sub">${escapeHtml(ex.equipment)} · ${escapeHtml(primary || ex.region)}</div>
              </div>
              <div class="list-row-right">
                ${ex.isCustom ? '<span class="badge custom">Eigene</span>' : ''}
                ${icons.plus}
              </div>
            </button>
          `;
        }).join('')}
      </div>
    `;
    listEl.querySelectorAll('[data-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ex = app.state.exercises.find((e) => e.id === btn.getAttribute('data-pick'));
        sheet.close();
        if (ex) onPick(ex);
      });
    });
  };

  newExBtn.addEventListener('click', () => {
    openExerciseEditor(app, null, (created) => {
      if (created) {
        sheet.close();
        onPick(created);
      }
    });
  });

  wrap.querySelector('#pk-search').addEventListener('input', (e) => {
    query = e.target.value;
    draw();
  });
  wrap.querySelectorAll('#pk-chips .chip').forEach((c) => {
    c.addEventListener('click', () => {
      region = c.getAttribute('data-r');
      wrap.querySelectorAll('#pk-chips .chip').forEach((x) => x.classList.toggle('active', x === c));
      draw();
    });
  });

  draw();
}

/* ---------- Routine Builder / Editor Sheet ---------- */

export function openRoutineEditor(app, existing) {
  const isEdit = !!existing;
  const draft = existing
    ? JSON.parse(JSON.stringify(existing))
    : {
        id: uid('rt'),
        name: '',
        color: app.state.settings.accent ? undefined : '#0A84FF',
        notes: '',
        order: app.state.routines.length,
        exercises: []
      };
  if (!draft.color) draft.color = '#0A84FF';

  const saveBtn = document.createElement('button');
  saveBtn.className = 'text-btn';
  saveBtn.textContent = 'Speichern';

  const wrap = document.createElement('div');
  const sheet = openSheet({
    title: isEdit ? 'Workout bearbeiten' : 'Neues Workout',
    content: wrap,
    headerRight: saveBtn
  });

  const drawExercises = () => {
    const exMap = new Map(app.state.exercises.map((e) => [e.id, e]));
    const unit = app.state.settings.unit;
    const listEl = wrap.querySelector('#re-ex-list');

    if (draft.exercises.length === 0) {
      listEl.innerHTML = `<div class="card compact"><span class="small muted">Noch keine Übungen. Tippe unten auf „Übung hinzufügen“.</span></div>`;
      return;
    }

    listEl.innerHTML = draft.exercises.map((item, i) => {
      const exObj = exMap.get(item.exerciseId);
      const isSup = !!item.supersetGroup;
      const lastPerf = getLastExercisePerformance(app.state.logs, item.exerciseId);
      const latestW = lastPerf?.sets?.find((s) => s.type !== 'W')?.weight ?? lastPerf?.sets?.[0]?.weight ?? item.sets[0]?.weight ?? 0;
      return `
        <div class="card compact ${isSup ? 'superset' : ''}" data-drag-item style="${isSup ? 'border-left:3.5px solid var(--orange);' : ''}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:8px;">
            <span class="drag-handle" title="Ziehen zum Sortieren">${icons.grip}</span>
            <div style="min-width:0;flex:1;">
              <strong style="font-size:14px;">${i + 1}. ${escapeHtml(exObj?.name || item.exerciseId)}</strong>
              ${isSup ? `<span class="badge orange" style="margin-left:5px;">Supersatz ${escapeHtml(item.supersetGroup)}</span>` : ''}
            </div>
            <div style="display:flex;gap:2px;">
              ${i > 0 ? `<button type="button" class="icon-btn subtle" style="width:28px;height:28px;" data-re-up="${i}" title="Hoch">${icons.up}</button>` : ''}
              ${i < draft.exercises.length - 1 ? `<button type="button" class="icon-btn subtle" style="width:28px;height:28px;" data-re-dn="${i}" title="Runter">${icons.down}</button>` : ''}
              <button type="button" class="icon-btn subtle" style="width:28px;height:28px;color:${isSup ? 'var(--orange)' : 'var(--text-secondary)'};" data-re-ss="${i}" title="Supersatz mit vorheriger verknüpfen">${icons.link}</button>
              <button type="button" class="icon-btn danger" style="width:28px;height:28px;" data-re-rm="${i}" title="Entfernen">${icons.trash}</button>
            </div>
          </div>
          <div class="form-grid-3">
            <div>
              <label class="form-label" style="font-size:10px;margin-bottom:3px;">Sätze</label>
              <input type="number" class="form-input" style="padding:7px 9px;font-size:15px;" min="1" max="15" value="${item.sets.length}" data-re-sets="${i}">
            </div>
            <div>
              <label class="form-label" style="font-size:10px;margin-bottom:3px;">Ziel-Wdh.</label>
              <input type="number" class="form-input" style="padding:7px 9px;font-size:15px;" min="1" max="300" value="${item.sets[0]?.reps || 10}" data-re-reps="${i}">
            </div>
            <div>
              <label class="form-label" style="font-size:10px;margin-bottom:3px;">Pause (s)</label>
              <input type="number" class="form-input" style="padding:7px 9px;font-size:15px;" min="15" max="600" step="15" value="${item.rest || 90}" data-re-rest="${i}">
            </div>
          </div>
          <div class="small muted" style="margin-top:6px;">Aktuelles Gewicht (alle Pläne): <strong>${formatWeight(latestW, unit)}</strong></div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('[data-re-up]').forEach((b) => b.addEventListener('click', () => {
      const i = Number(b.getAttribute('data-re-up'));
      [draft.exercises[i - 1], draft.exercises[i]] = [draft.exercises[i], draft.exercises[i - 1]];
      drawExercises();
    }));
    listEl.querySelectorAll('[data-re-dn]').forEach((b) => b.addEventListener('click', () => {
      const i = Number(b.getAttribute('data-re-dn'));
      [draft.exercises[i], draft.exercises[i + 1]] = [draft.exercises[i + 1], draft.exercises[i]];
      drawExercises();
    }));
    listEl.querySelectorAll('[data-re-ss]').forEach((b) => b.addEventListener('click', () => {
      const i = Number(b.getAttribute('data-re-ss'));
      if (draft.exercises[i].supersetGroup) {
        draft.exercises[i].supersetGroup = null;
      } else if (i > 0) {
        const grp = draft.exercises[i - 1].supersetGroup || String.fromCharCode(65 + (i % 6));
        draft.exercises[i - 1].supersetGroup = grp;
        draft.exercises[i].supersetGroup = grp;
      } else {
        draft.exercises[i].supersetGroup = 'A';
      }
      drawExercises();
    }));
    listEl.querySelectorAll('[data-re-rm]').forEach((b) => b.addEventListener('click', () => {
      draft.exercises.splice(Number(b.getAttribute('data-re-rm')), 1);
      drawExercises();
    }));

    attachDragReorder(listEl, {
      itemSelector: '[data-drag-item]',
      handleSelector: '.drag-handle',
      scrollContainer: sheet.body,
      onReorder: (from, to) => {
        const [moved] = draft.exercises.splice(from, 1);
        draft.exercises.splice(to, 0, moved);
        drawExercises();
      }
    });
    listEl.querySelectorAll('[data-re-sets]').forEach((inp) => inp.addEventListener('change', () => {
      const i = Number(inp.getAttribute('data-re-sets'));
      const count = Math.max(1, Math.min(15, parseInt(inp.value, 10) || 1));
      const base = draft.exercises[i].sets[draft.exercises[i].sets.length - 1] || { type: 'N', reps: 10, weight: 0 };
      while (draft.exercises[i].sets.length < count) draft.exercises[i].sets.push({ ...base });
      if (draft.exercises[i].sets.length > count) draft.exercises[i].sets.length = count;
    }));
    listEl.querySelectorAll('[data-re-reps]').forEach((inp) => inp.addEventListener('change', () => {
      const i = Number(inp.getAttribute('data-re-reps'));
      const r = Math.max(1, parseInt(inp.value, 10) || 10);
      draft.exercises[i].sets.forEach((s) => (s.reps = r));
    }));
    listEl.querySelectorAll('[data-re-rest]').forEach((inp) => inp.addEventListener('change', () => {
      const i = Number(inp.getAttribute('data-re-rest'));
      draft.exercises[i].rest = Math.max(15, parseInt(inp.value, 10) || 90);
    }));
  };

  wrap.innerHTML = `
    <div class="form-group">
      <label class="form-label">Name des Workouts *</label>
      <input id="re-name" class="form-input" placeholder="z. B. Oberkörper Kraft" value="${escapeHtml(draft.name)}">
    </div>
    <div class="form-group">
      <label class="form-label">Farbe</label>
      <div class="swatch-row" id="re-colors">
        ${ROUTINE_COLORS.map((c) => `<button type="button" class="swatch ${draft.color === c ? 'active' : ''}" data-c="${c}" style="background:${c};"></button>`).join('')}
      </div>
    </div>
    <div class="form-group">
      <label class="form-label">Notizen</label>
      <textarea id="re-notes" class="form-textarea" placeholder="Fokus, Tipps..." style="min-height:60px;">${escapeHtml(draft.notes || '')}</textarea>
    </div>
    <div class="section-header"><h3 class="section-title">Übungen</h3></div>
    <div id="re-ex-list"></div>
    <button type="button" class="btn btn-soft btn-block" id="re-add-ex" style="margin-top:8px;">${icons.plus} Übung hinzufügen</button>
    ${isEdit ? `<button type="button" class="btn btn-danger btn-block btn-sm" id="re-del-rt" style="margin-top:14px;">${icons.trash} Workout löschen</button>` : ''}
  `;

  wrap.querySelectorAll('#re-colors .swatch').forEach((sw) => {
    sw.addEventListener('click', () => {
      draft.color = sw.getAttribute('data-c');
      wrap.querySelectorAll('#re-colors .swatch').forEach((x) => x.classList.toggle('active', x === sw));
    });
  });

  wrap.querySelector('#re-add-ex').addEventListener('click', () => {
    openExercisePicker(app, (ex) => {
      const last = getLastExercisePerformance(app.state.logs, ex.id);
      const defaultW = last?.sets?.[0]?.weight || 0;
      const defaultR = last?.sets?.[0]?.reps || 10;
      draft.exercises.push({
        exerciseId: ex.id,
        rest: ex.defaultRest || app.state.settings.defaultRest || 90,
        supersetGroup: null,
        sets: [
          { type: 'N', reps: defaultR, weight: defaultW },
          { type: 'N', reps: defaultR, weight: defaultW },
          { type: 'N', reps: defaultR, weight: defaultW }
        ]
      });
      drawExercises();
    });
  });

  wrap.querySelector('#re-del-rt')?.addEventListener('click', async () => {
    const ok = await confirmDialog('Workout löschen?', `„${draft.name}“ wird dauerhaft gelöscht.`, 'Löschen', true);
    if (!ok) return;
    await deleteRoutine(draft.id);
    await app.reloadData();
    app.notifyDataChanged?.();
    sheet.close();
    showToast('Workout gelöscht');
    renderWorkoutsView(app);
  });

  drawExercises();

  saveBtn.addEventListener('click', async () => {
    const name = wrap.querySelector('#re-name').value.trim();
    if (!name) {
      showToast('Bitte gib einen Namen ein.');
      wrap.querySelector('#re-name').focus();
      return;
    }
    draft.name = name;
    draft.notes = wrap.querySelector('#re-notes').value.trim();
    await saveRoutine(draft);
    await app.reloadData();
    app.notifyDataChanged?.();
    sheet.close();
    showToast(isEdit ? 'Workout gespeichert' : 'Neues Workout erstellt');
    renderWorkoutsView(app);
  });
}

/* ---------- Active Workout Session & Matrix ---------- */

export async function startWorkoutSession(app, routine) {
  if (app.state.activeSession) {
    const resume = await confirmDialog(
      'Training läuft bereits',
      `Möchtest du „${app.state.activeSession.name}“ fortsetzen oder verwerfen und neu starten?`,
      'Fortsetzen',
      false,
      'Neu starten'
    );
    if (resume) {
      openActiveWorkout(app);
      return;
    }
  }

  const exMap = new Map(app.state.exercises.map((e) => [e.id, e]));
  const session = {
    id: uid('sess'),
    routineId: routine?.id || null,
    name: routine?.name || 'Freies Training',
    color: routine?.color || '#0A84FF',
    startTime: Date.now(),
    notes: '',
    exercises: (routine?.exercises || []).map((item) => {
      const last = getLastExercisePerformance(app.state.logs, item.exerciseId);
      const exObj = exMap.get(item.exerciseId);
      return {
        exerciseId: item.exerciseId,
        exerciseName: exObj?.name || item.exerciseId,
        rest: item.rest || exObj?.defaultRest || app.state.settings.defaultRest || 90,
        supersetGroup: item.supersetGroup || null,
        sets: (item.sets || [{ type: 'N', weight: 0, reps: 10 }]).map((s, idx) => {
          const prevSet = last?.sets?.[idx] || last?.sets?.[last.sets.length - 1];
          return {
            type: s.type || 'N',
            weight: prevSet ? prevSet.weight : (s.weight || 0),
            reps: prevSet ? prevSet.reps : (s.reps || 10),
            done: false,
            prevWeight: prevSet ? prevSet.weight : null,
            prevReps: prevSet ? prevSet.reps : null
          };
        })
      };
    })
  };

  focusedExIdx = 0;
  app.state.activeSession = session;
  await saveActiveSession(session);
  openActiveWorkout(app);
}

export function openActiveWorkout(app) {
  if (!app.state.activeSession) return;
  const root = app.els.activeWorkoutRoot;
  root.classList.remove('hidden');
  app.els.activeWorkoutBar.classList.add('hidden');
  app.timer.setInWorkout(true);

  if (workoutClockInterval) clearInterval(workoutClockInterval);
  workoutClockInterval = setInterval(() => {
    const sess = app.state.activeSession;
    if (!sess) return;
    const el = root.querySelector('#aw-clock');
    if (el) el.textContent = formatDuration(Math.floor((Date.now() - sess.startTime) / 1000));
  }, 1000);

  renderActiveWorkoutContent(app);
}

export function minimizeActiveWorkout(app) {
  app.els.activeWorkoutRoot.classList.add('hidden');
  app.timer.setInWorkout(false);
  if (workoutClockInterval) {
    clearInterval(workoutClockInterval);
    workoutClockInterval = null;
  }
  app.updateActiveWorkoutBar();
}

function computeProgress(sess) {
  let done = 0;
  let total = 0;
  (sess.exercises || []).forEach((ex) => {
    (ex.sets || []).forEach((s) => {
      total++;
      if (s.done) done++;
    });
  });
  return { done, total, pct: total > 0 ? Math.round((done / total) * 100) : 0 };
}

function renderActiveWorkoutContent(app) {
  const sess = app.state.activeSession;
  if (!sess) return;
  const root = app.els.activeWorkoutRoot;
  const unit = app.state.settings.unit;
  const exMap = new Map(app.state.exercises.map((e) => [e.id, e]));
  const prog = computeProgress(sess);
  const elapsed = formatDuration(Math.floor((Date.now() - sess.startTime) / 1000));
  const prevBodyScroll = root.querySelector('#aw-body')?.scrollTop || 0;
  const prevMatrixScroll = root.querySelector('#aw-matrix')?.scrollLeft || 0;

  root.innerHTML = `
    <div class="aw-header">
      <div class="aw-header-row">
        <button type="button" class="text-btn muted" id="aw-minimize" style="padding-left:2px;">${icons.chevronDown.replace('<svg', '<svg style="width:18px;height:18px;vertical-align:middle;"')} Minimieren</button>
        <div class="aw-title-block">
          <div class="aw-title">${escapeHtml(sess.name)}</div>
          <div class="aw-clock" id="aw-clock">${elapsed}</div>
        </div>
        <button type="button" class="btn btn-success btn-sm" id="aw-finish" style="padding:6px 12px;">Beenden</button>
      </div>
      <div class="aw-progress-wrap">
        <div class="aw-progress-bar"><div class="aw-progress-fill" style="width:${prog.pct}%;"></div></div>
        <span class="aw-progress-text">${prog.done}/${prog.total} Sätze</span>
      </div>
    </div>

    ${sess.exercises.length > 0 ? `
      <div class="workout-matrix" id="aw-matrix">
        ${sess.exercises.map((ex, i) => {
          const exObj = exMap.get(ex.exerciseId);
          const allDone = ex.sets.length > 0 && ex.sets.every((s) => s.done);
          const cls = ['matrix-pill', i === focusedExIdx ? 'active' : '', allDone ? 'done' : '', ex.supersetGroup ? 'superset' : ''].filter(Boolean).join(' ');
          return `
            <button type="button" class="${cls}" data-mx-idx="${i}">
              <div class="matrix-pill-name">${i + 1}. ${escapeHtml(exObj?.name || ex.exerciseName)}</div>
              <div class="matrix-dots">
                ${ex.sets.map((s) => `<span class="matrix-dot ${s.done ? 'done' : ''}"></span>`).join('')}
              </div>
            </button>
          `;
        }).join('')}
      </div>
    ` : ''}

    <div class="aw-body" id="aw-body">
      ${sess.exercises.length === 0 ? `
        <div class="empty-state">
          ${icons.workouts}
          <h3>Freies Training</h3>
          <p>Füge deine erste Übung hinzu, um Sätze und Pausenzeiten zu loggen.</p>
        </div>
      ` : sess.exercises.map((ex, ei) => {
        const exObj = exMap.get(ex.exerciseId);
        const prs = getExercisePRs(app.state.logs, ex.exerciseId);
        const isBarbell = exObj?.equipment === 'Langhantel';
        const dispStep = unit === 'lb' ? 2.5 : 1.25;
        return `
          <div class="aw-ex-card ${ex.supersetGroup ? 'superset' : ''} ${ei === focusedExIdx ? 'focused' : ''}" id="aw-ex-${ei}">
            <div class="aw-ex-head">
              <span class="drag-handle" title="Ziehen zum Sortieren">${icons.grip}</span>
              ${exObj ? `<div data-open-ex="${escapeHtml(ex.exerciseId)}" title="Ausführung anzeigen">${exerciseThumbHtml(exObj, 'aw-mini')}</div>` : ''}
              <div style="min-width:0;flex:1;">
                <div class="aw-ex-name" data-open-ex="${escapeHtml(ex.exerciseId)}" style="cursor:pointer;">${escapeHtml(exObj?.name || ex.exerciseName)}</div>
                <div class="aw-ex-meta">
                  ${ex.supersetGroup ? `<span class="badge orange">Supersatz ${escapeHtml(ex.supersetGroup)}</span>` : ''}
                  <span>${escapeHtml(exObj?.equipment || '')}</span>
                  ${prs.maxWeight > 0 ? `<span>PR: ${formatWeight(prs.maxWeight, unit)}</span>` : ''}
                </div>
              </div>
              <div class="aw-ex-tools">
                <button type="button" class="tool-pill" data-rest-ei="${ei}" title="Pausentimer">${icons.timer} ${ex.rest || 90}s</button>
                ${isBarbell ? `<button type="button" class="tool-pill" data-plate-ei="${ei}" title="Scheibenrechner">${icons.plate}</button>` : ''}
                <button type="button" class="tool-pill" data-info-ex="${escapeHtml(ex.exerciseId)}" title="Übungsinfo">${icons.info}</button>
              </div>
            </div>

            <div class="set-header">
              <span>Satz</span>
              <span>Letztes</span>
              <span>${unit}</span>
              <span>Wdh</span>
              <span>✓</span>
            </div>

            ${ex.sets.map((s, si) => {
              const workNum = ex.sets.slice(0, si + 1).filter((x) => x.type !== 'W').length;
              const badgeTxt = s.type === 'N' ? String(workNum || si + 1) : s.type;
              const prevTxt = s.prevWeight !== null && s.prevReps !== null
                ? `${displayWeightNum(s.prevWeight, unit)}×${s.prevReps}`
                : '–';
              const isPR = s.done && s.type !== 'W' && s.weight > 0 && prs.bestE1RM > 0 && calcE1RM(s.weight, s.reps) > prs.bestE1RM;
              const wVal = displayWeightNum(s.weight, unit);
              return `
                <div class="set-row ${s.done ? 'done' : ''} ${isPR ? 'is-pr' : ''}">
                  <button type="button" class="set-type-btn" data-type="${s.type}" data-st-ei="${ei}" data-st-si="${si}" title="Satz-Typ wechseln">${badgeTxt}</button>
                  <button type="button" class="set-prev-btn tabular" data-copy-ei="${ei}" data-copy-si="${si}" title="Letzten Wert übernehmen">${prevTxt}</button>
                  <div class="num-stepper">
                    <button type="button" data-dw="${-dispStep}" data-ei="${ei}" data-si="${si}">−</button>
                    <input type="text" inputmode="decimal" autocomplete="off" autocorrect="off" spellcheck="false" value="${wVal}" data-in-w="${ei}-${si}">
                    <button type="button" data-dw="${dispStep}" data-ei="${ei}" data-si="${si}">+</button>
                  </div>
                  <div class="num-stepper">
                    <button type="button" data-dr="-1" data-ei="${ei}" data-si="${si}">−</button>
                    <input type="text" inputmode="numeric" autocomplete="off" autocorrect="off" spellcheck="false" value="${s.reps}" data-in-r="${ei}-${si}">
                    <button type="button" data-dr="1" data-ei="${ei}" data-si="${si}">+</button>
                  </div>
                  <button type="button" class="set-check-btn ${s.done ? 'checked' : ''}" data-chk="${ei}-${si}" aria-label="Satz abhaken">${icons.check}</button>
                </div>
              `;
            }).join('')}

            <div class="aw-ex-actions">
              <button type="button" class="btn btn-secondary btn-sm" style="flex:1;" data-add-set="${ei}">${icons.plus} Satz</button>
              ${ex.sets.length > 1 ? `<button type="button" class="btn btn-secondary btn-sm" data-rm-set="${ei}" title="Letzten Satz entfernen">−</button>` : ''}
              <button type="button" class="btn btn-danger btn-sm" data-rm-ex="${ei}" title="Übung entfernen">${icons.trash}</button>
            </div>
          </div>
        `;
      }).join('')}

      <button type="button" class="btn btn-soft btn-block" id="aw-add-ex" style="margin-bottom:12px;">${icons.plus} Übung hinzufügen</button>

      <div class="form-group">
        <label class="form-label">Trainingsnotizen</label>
        <textarea id="aw-notes" class="form-textarea" placeholder="Gefühl, Pump, Besonderheiten..." style="min-height:60px;">${escapeHtml(sess.notes || '')}</textarea>
      </div>

      <button type="button" class="btn btn-danger btn-block btn-sm" id="aw-discard">Training verwerfen</button>
    </div>
  `;

  // Preserve scroll positions across re-renders (prevents wild jump on set check)
  const newBodyEl = root.querySelector('#aw-body');
  if (newBodyEl) newBodyEl.scrollTop = prevBodyScroll;
  const newMatrixEl = root.querySelector('#aw-matrix');
  if (newMatrixEl) newMatrixEl.scrollLeft = prevMatrixScroll;

  attachDragReorder(newBodyEl, {
    itemSelector: '.aw-ex-card',
    handleSelector: '.drag-handle',
    scrollContainer: newBodyEl,
    onReorder: async (from, to) => {
      const [moved] = sess.exercises.splice(from, 1);
      sess.exercises.splice(to, 0, moved);
      focusedExIdx = to;
      await saveActiveSession(sess);
      renderActiveWorkoutContent(app);
    }
  });

  // Bind header & matrix
  root.querySelector('#aw-minimize').addEventListener('click', () => minimizeActiveWorkout(app));
  root.querySelector('#aw-finish').addEventListener('click', () => finishActiveWorkout(app));
  root.querySelector('#aw-notes').addEventListener('input', (e) => {
    sess.notes = e.target.value;
    saveActiveSession(sess);
  });

  root.querySelector('#aw-discard').addEventListener('click', async () => {
    const ok = await confirmDialog('Training verwerfen?', 'Alle ungespeicherten Sätze dieser Einheit gehen verloren.', 'Verwerfen', true);
    if (!ok) return;
    app.timer.stop();
    app.state.activeSession = null;
    await saveActiveSession(null);
    minimizeActiveWorkout(app);
    showToast('Training verworfen');
    app.renderCurrentTab();
  });

  root.querySelector('#aw-add-ex').addEventListener('click', () => {
    openExercisePicker(app, async (ex) => {
      const last = getLastExercisePerformance(app.state.logs, ex.id);
      const prevSet = last?.sets?.[0];
      sess.exercises.push({
        exerciseId: ex.id,
        exerciseName: ex.name,
        rest: ex.defaultRest || app.state.settings.defaultRest || 90,
        supersetGroup: null,
        sets: [0, 1, 2].map((idx) => {
          const ps = last?.sets?.[idx] || prevSet;
          return {
            type: 'N',
            weight: ps ? ps.weight : 0,
            reps: ps ? ps.reps : 10,
            done: false,
            prevWeight: ps ? ps.weight : null,
            prevReps: ps ? ps.reps : null
          };
        })
      });
      focusedExIdx = sess.exercises.length - 1;
      await saveActiveSession(sess);
      renderActiveWorkoutContent(app);
      root.querySelector(`#aw-ex-${focusedExIdx}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  root.querySelectorAll('[data-mx-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      focusedExIdx = Number(btn.getAttribute('data-mx-idx'));
      root.querySelectorAll('.matrix-pill').forEach((p, idx) => p.classList.toggle('active', idx === focusedExIdx));
      root.querySelectorAll('.aw-ex-card').forEach((c, idx) => c.classList.toggle('focused', idx === focusedExIdx));
      root.querySelector(`#aw-ex-${focusedExIdx}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // Open exercise info / detail
  root.querySelectorAll('[data-info-ex], [data-open-ex]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-info-ex') || btn.getAttribute('data-open-ex');
      const ex = exMap.get(id);
      if (ex) openExerciseDetail(app, ex);
    });
  });

  // Manual rest timer trigger
  root.querySelectorAll('[data-rest-ei]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ei = Number(btn.getAttribute('data-rest-ei'));
      const ex = sess.exercises[ei];
      app.timer.start(ex.rest || app.state.settings.defaultRest || 90, ex.exerciseName);
    });
  });

  // Plate calculator
  root.querySelectorAll('[data-plate-ei]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ei = Number(btn.getAttribute('data-plate-ei'));
      const ex = sess.exercises[ei];
      const nextSet = ex.sets.find((s) => !s.done) || ex.sets[0];
      openPlateCalculatorSheet(app, nextSet?.weight || 60);
    });
  });

  // Set type cycle (N -> W -> D -> F)
  root.querySelectorAll('[data-st-ei]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ei = Number(btn.getAttribute('data-st-ei'));
      const si = Number(btn.getAttribute('data-st-si'));
      const s = sess.exercises[ei].sets[si];
      const cur = SET_CYCLE.indexOf(s.type || 'N');
      s.type = SET_CYCLE[(cur + 1) % SET_CYCLE.length];
      await saveActiveSession(sess);
      renderActiveWorkoutContent(app);
    });
  });

  // Copy previous performance
  root.querySelectorAll('[data-copy-ei]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ei = Number(btn.getAttribute('data-copy-ei'));
      const si = Number(btn.getAttribute('data-copy-si'));
      const s = sess.exercises[ei].sets[si];
      if (s.prevWeight !== null && s.prevReps !== null) {
        s.weight = s.prevWeight;
        s.reps = s.prevReps;
        await saveActiveSession(sess);
        renderActiveWorkoutContent(app);
        showToast('Letzten Wert übernommen');
      }
    });
  });

  // Weight stepper buttons
  root.querySelectorAll('[data-dw]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ei = Number(btn.getAttribute('data-ei'));
      const si = Number(btn.getAttribute('data-si'));
      const delta = parseFloat(btn.getAttribute('data-dw'));
      const s = sess.exercises[ei].sets[si];
      const curDisp = displayWeightNum(s.weight, unit);
      const nextDisp = Math.max(0, Math.round((curDisp + delta) * 100) / 100);
      s.weight = toStorageKg(nextDisp, unit);
      const inp = root.querySelector(`[data-in-w="${ei}-${si}"]`);
      if (inp) inp.value = nextDisp;
      await saveActiveSession(sess);
    });
  });

  // Reps stepper buttons
  root.querySelectorAll('[data-dr]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ei = Number(btn.getAttribute('data-ei'));
      const si = Number(btn.getAttribute('data-si'));
      const delta = parseInt(btn.getAttribute('data-dr'), 10);
      const s = sess.exercises[ei].sets[si];
      s.reps = Math.max(0, (parseInt(s.reps, 10) || 0) + delta);
      const inp = root.querySelector(`[data-in-r="${ei}-${si}"]`);
      if (inp) inp.value = s.reps;
      await saveActiveSession(sess);
    });
  });

  // Direct 1-tap overwrite numeric inputs (no magnifying glass / cursor fiddling on iOS)
  root.querySelectorAll('[data-in-w]').forEach((inp) => {
    const [ei, si] = inp.getAttribute('data-in-w').split('-').map(Number);
    inp.addEventListener('focus', () => {
      inp.dataset.prev = inp.value;
      inp.placeholder = inp.value;
      inp.value = '';
    });
    inp.addEventListener('input', () => {
      const cleaned = inp.value.replace(/[^0-9.,]/g, '');
      if (cleaned !== inp.value) inp.value = cleaned;
      if (cleaned !== '') {
        sess.exercises[ei].sets[si].weight = toStorageKg(cleaned, unit);
        saveActiveSession(sess);
      }
    });
    inp.addEventListener('blur', () => {
      if (inp.value.trim() === '') {
        inp.value = inp.dataset.prev || String(displayWeightNum(sess.exercises[ei].sets[si].weight, unit));
      } else {
        const kg = toStorageKg(inp.value, unit);
        sess.exercises[ei].sets[si].weight = kg;
        inp.value = String(displayWeightNum(kg, unit));
        saveActiveSession(sess);
      }
      inp.placeholder = '';
    });
  });
  root.querySelectorAll('[data-in-r]').forEach((inp) => {
    const [ei, si] = inp.getAttribute('data-in-r').split('-').map(Number);
    inp.addEventListener('focus', () => {
      inp.dataset.prev = inp.value;
      inp.placeholder = inp.value;
      inp.value = '';
    });
    inp.addEventListener('input', () => {
      const cleaned = inp.value.replace(/[^0-9]/g, '');
      if (cleaned !== inp.value) inp.value = cleaned;
      if (cleaned !== '') {
        sess.exercises[ei].sets[si].reps = Math.max(0, parseInt(cleaned, 10) || 0);
        saveActiveSession(sess);
      }
    });
    inp.addEventListener('blur', () => {
      if (inp.value.trim() === '') {
        inp.value = inp.dataset.prev || String(sess.exercises[ei].sets[si].reps);
      } else {
        const r = Math.max(0, parseInt(inp.value, 10) || 0);
        sess.exercises[ei].sets[si].reps = r;
        inp.value = String(r);
        saveActiveSession(sess);
      }
      inp.placeholder = '';
    });
  });

  // Checkmark completion -> save + Timer+ + PR toast + Assisted Move
  root.querySelectorAll('[data-chk]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const [ei, si] = btn.getAttribute('data-chk').split('-').map(Number);
      const ex = sess.exercises[ei];
      const s = ex.sets[si];
      s.done = !s.done;
      focusedExIdx = ei;

      if (s.done) {
        const prs = getExercisePRs(app.state.logs, ex.exerciseId);
        if (s.type !== 'W' && s.weight > 0 && prs.bestE1RM > 0 && calcE1RM(s.weight, s.reps) > prs.bestE1RM) {
          showToast('🏆 Neuer persönlicher Rekord!');
        }
        // Start Timer+ for this exercise
        app.timer.start(ex.rest || app.state.settings.defaultRest || 90, ex.exerciseName);

        // Assisted Move Mode: focus next exercise if all sets of current are done
        if (app.state.settings.assistedMove && ex.sets.every((x) => x.done)) {
          const nextIdx = sess.exercises.findIndex((item, idx) => idx > ei && item.sets.some((x) => !x.done));
          if (nextIdx >= 0) focusedExIdx = nextIdx;
        }
      }

      await saveActiveSession(sess);
      renderActiveWorkoutContent(app);
    });
  });

  // Add / remove sets & remove exercise
  root.querySelectorAll('[data-add-set]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ei = Number(btn.getAttribute('data-add-set'));
      const ex = sess.exercises[ei];
      const last = ex.sets[ex.sets.length - 1] || { type: 'N', weight: 0, reps: 10 };
      ex.sets.push({ type: 'N', weight: last.weight, reps: last.reps, done: false, prevWeight: null, prevReps: null });
      await saveActiveSession(sess);
      renderActiveWorkoutContent(app);
    });
  });
  root.querySelectorAll('[data-rm-set]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ei = Number(btn.getAttribute('data-rm-set'));
      if (sess.exercises[ei].sets.length > 1) {
        sess.exercises[ei].sets.pop();
        await saveActiveSession(sess);
        renderActiveWorkoutContent(app);
      }
    });
  });
  root.querySelectorAll('[data-rm-ex]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ei = Number(btn.getAttribute('data-rm-ex'));
      const ok = await confirmDialog('Übung entfernen?', 'Diese Übung wird aus dem aktuellen Training entfernt.', 'Entfernen', true);
      if (!ok) return;
      sess.exercises.splice(ei, 1);
      focusedExIdx = Math.max(0, Math.min(focusedExIdx, sess.exercises.length - 1));
      await saveActiveSession(sess);
      renderActiveWorkoutContent(app);
    });
  });
}

async function finishActiveWorkout(app) {
  const sess = app.state.activeSession;
  if (!sess) return;

  const doneSetsTotal = sess.exercises.reduce((acc, ex) => acc + ex.sets.filter((s) => s.done).length, 0);
  if (doneSetsTotal === 0) {
    const discard = await confirmDialog('Keine Sätze abgehakt', 'Es wurde noch kein Satz erledigt. Möchtest du das Training verwerfen?', 'Verwerfen', true);
    if (discard) {
      app.timer.stop();
      app.state.activeSession = null;
      await saveActiveSession(null);
      minimizeActiveWorkout(app);
      app.renderCurrentTab();
    }
    return;
  }

  let totalVolume = 0;
  let prCount = 0;
  sess.exercises.forEach((ex) => {
    const prevPrs = getExercisePRs(app.state.logs, ex.exerciseId);
    let hitPr = false;
    ex.sets.forEach((s) => {
      if (!s.done) return;
      if (s.type !== 'W') {
        totalVolume += (Number(s.weight) || 0) * (Number(s.reps) || 0);
        if (s.weight > 0 && prevPrs.bestE1RM > 0 && calcE1RM(s.weight, s.reps) > prevPrs.bestE1RM) {
          hitPr = true;
        }
      }
    });
    if (hitPr) prCount++;
  });

  const endTime = Date.now();
  const log = {
    id: uid('log'),
    routineId: sess.routineId,
    name: sess.name,
    color: sess.color,
    startTime: sess.startTime,
    endTime,
    durationSec: Math.max(1, Math.floor((endTime - sess.startTime) / 1000)),
    totalVolume: Math.round(totalVolume),
    totalSets: doneSetsTotal,
    notes: sess.notes || '',
    exercises: sess.exercises
      .filter((ex) => ex.sets.some((s) => s.done))
      .map((ex) => ({
        exerciseId: ex.exerciseId,
        exerciseName: ex.exerciseName,
        supersetGroup: ex.supersetGroup || null,
        sets: ex.sets.filter((s) => s.done).map((s) => ({
          type: s.type || 'N',
          weight: Number(s.weight) || 0,
          reps: Number(s.reps) || 0,
          done: true
        }))
      }))
  };

  await saveLog(log);

  // Sync latest exercise weights/reps across ALL routines that share these exercises
  const performedByEx = new Map();
  log.exercises.forEach((ex) => {
    if (ex.sets && ex.sets.length > 0) performedByEx.set(ex.exerciseId, ex.sets);
  });
  let routinesChanged = false;
  const updatedRoutines = app.state.routines.map((rt) => {
    let touched = false;
    const nextEx = (rt.exercises || []).map((item) => {
      const latestSets = performedByEx.get(item.exerciseId);
      if (!latestSets) return item;
      touched = true;
      return {
        ...item,
        sets: latestSets.map((s) => ({
          type: s.type || 'N',
          reps: Number(s.reps) || 10,
          weight: Number(s.weight) || 0
        }))
      };
    });
    if (touched) {
      routinesChanged = true;
      return { ...rt, exercises: nextEx };
    }
    return rt;
  });
  if (routinesChanged) {
    await saveRoutines(updatedRoutines);
  }

  app.timer.stop();
  app.state.activeSession = null;
  await saveActiveSession(null);
  await app.reloadData();
  app.notifyDataChanged?.();
  minimizeActiveWorkout(app);
  app.renderCurrentTab();

  openPostWorkoutSummary(app, log, prCount);
}

function openPostWorkoutSummary(app, log, prCount) {
  const unit = app.state.settings.unit;
  const { heatmap, radarGroups } = computeMuscleStats([log], app.state.exercises);

  const wrap = document.createElement('div');
  wrap.innerHTML = `
    <div style="text-align:center;margin-bottom:14px;">
      <div style="font-size:34px;margin-bottom:4px;">🎉</div>
      <h3 style="margin:0;font-size:20px;">Starkes Training!</h3>
      <div class="small muted">${escapeHtml(log.name)} abgeschlossen</div>
      ${prCount > 0 ? `<div style="margin-top:8px;"><span class="badge pr">🏆 ${prCount} neuer Rekord${prCount > 1 ? 'e' : ''}</span></div>` : ''}
    </div>

    <div class="kpi-grid cols-3">
      <div class="kpi-card">
        <div class="kpi-value">${formatDuration(log.durationSec)}</div>
        <div class="kpi-label">Dauer</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-value">${log.totalSets}</div>
        <div class="kpi-label">Sätze</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-value">${formatVolume(log.totalVolume, unit)}</div>
        <div class="kpi-label">Volumen</div>
      </div>
    </div>

    <div class="card">
      <div class="form-label" style="margin-left:0;">Muskel-Heatmap</div>
      <div id="pw-heatmap"></div>
    </div>

    <div class="card">
      <div class="form-label" style="margin-left:0;">Muskel-Fokus (Radar)</div>
      <div id="pw-radar"></div>
    </div>

    <button type="button" class="btn btn-primary btn-block" id="pw-done">Fertig</button>
  `;

  const sheet = openSheet({
    title: 'Zusammenfassung',
    content: wrap
  });

  renderBodyMap(wrap.querySelector('#pw-heatmap'), { mode: 'heatmap', heatmap });
  renderRadarChart(wrap.querySelector('#pw-radar'), Object.entries(radarGroups).map(([label, value]) => ({ label, value })), { size: 210 });
  wrap.querySelector('#pw-done').addEventListener('click', () => sheet.close());
}

/* ---------- Barbell Plate Calculator Sheet ---------- */

function openPlateCalculatorSheet(app, initialKg = 60) {
  let target = Number(initialKg) || 60;
  let barKg = app.state.settings.barbellWeight || 20;
  const plates = [
    { w: 25, color: '#FF453A', h: 68 },
    { w: 20, color: '#0A84FF', h: 64 },
    { w: 15, color: '#FFD60A', h: 56 },
    { w: 10, color: '#30D158', h: 48 },
    { w: 5,  color: '#FFFFFF', h: 40 },
    { w: 2.5,color: '#8E8E93', h: 34 },
    { w: 1.25,color: '#636366', h: 28 }
  ];

  const wrap = document.createElement('div');
  const draw = () => {
    let perSide = Math.max(0, (target - barKg) / 2);
    const chosen = [];
    for (const p of plates) {
      while (perSide + 0.001 >= p.w) {
        chosen.push(p);
        perSide -= p.w;
      }
    }
    const visual = wrap.querySelector('#pc-visual');
    visual.innerHTML = chosen.length === 0
      ? `<span class="small muted">Nur leere Stange (${barKg} kg)</span>`
      : `
        <div class="bar-shaft-mini"></div>
        ${chosen.map((p) => `<div class="plate-chip" style="background:${p.color};height:${p.h}px;${p.w === 5 || p.w === 15 ? 'color:#111;' : ''}">${p.w}</div>`).join('')}
      `;
    const sum = barKg + chosen.reduce((a, p) => a + p.w * 2, 0);
    wrap.querySelector('#pc-summary').textContent = `Pro Seite: ${chosen.length ? chosen.map((p) => `${p.w}`).join(' + ') + ' kg' : '0 kg'} · Gesamt: ${sum} kg`;
  };

  wrap.innerHTML = `
    <div class="form-grid-2">
      <div class="form-group">
        <label class="form-label">Zielgewicht (kg)</label>
        <input id="pc-target" type="number" step="1.25" inputmode="decimal" class="form-input" value="${target}">
      </div>
      <div class="form-group">
        <label class="form-label">Stange</label>
        <select id="pc-bar" class="form-select">
          ${[20, 15, 10].map((b) => `<option value="${b}" ${barKg === b ? 'selected' : ''}>${b} kg</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="barbell-visual" id="pc-visual"></div>
    <div class="small muted" id="pc-summary" style="text-align:center;"></div>
  `;

  openSheet({ title: 'Scheibenrechner', subtitle: 'Gewicht pro Seite', content: wrap });
  wrap.querySelector('#pc-target').addEventListener('input', (e) => {
    target = parseFloat(e.target.value) || 0;
    draw();
  });
  wrap.querySelector('#pc-bar').addEventListener('change', (e) => {
    barKg = Number(e.target.value) || 20;
    draw();
  });
  draw();
}
