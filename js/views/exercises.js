/* =========================================================
   LiftBook – Exercises View (+Exercises & Unlimited Custom)
   Search (DE/EN), Filters, Body Map, Photo, Progress Charts
   ========================================================= */

import { MUSCLES, MUSCLE_IDS, REGIONS, EQUIPMENT_TYPES, TRACKING_TYPES } from '../data/exercises-seed.js';
import {
  saveExercise,
  deleteExercise,
  getExerciseHistory,
  getExercisePRs,
  displayWeightNum,
  formatWeight,
  formatDateDE,
  uid
} from '../db.js';
import { renderBodyMap } from '../components/body-map.js';
import { renderLineChart } from '../components/charts.js';
import {
  renderExerciseThumbSVG,
  renderExerciseExecutionCard,
  renderFrameSVG
} from '../components/exercise-preview.js';
import {
  icons,
  escapeHtml,
  openSheet,
  confirmDialog,
  showToast,
  compressImageToDataURL
} from '../components/ui.js';

let searchTerm = '';
let activeRegion = 'Alle';
let activeEquipment = 'Alle';

export function exerciseThumbHtml(ex, extraClass = '') {
  const customPhoto = ex.photoStart || ex.photo || null;
  if (customPhoto) {
    return `<div class="ex-thumb ${extraClass}"><img src="${customPhoto}" alt="${escapeHtml(ex.name)}"></div>`;
  }
  return `<div class="ex-thumb svg-thumb ${extraClass}">${renderExerciseThumbSVG(ex)}</div>`;
}

export function filterExercises(exercises, { query = '', region = 'Alle', equipment = 'Alle' } = {}) {
  const q = query.trim().toLowerCase();
  return exercises.filter((ex) => {
    if (region === 'Eigene' && !ex.isCustom) return false;
    if (region !== 'Alle' && region !== 'Eigene' && ex.region !== region) return false;
    if (equipment !== 'Alle' && ex.equipment !== equipment) return false;
    if (!q) return true;
    const muscleLabels = [...(ex.primaryMuscles || []), ...(ex.secondaryMuscles || [])]
      .map((m) => MUSCLES[m]?.label || m)
      .join(' ')
      .toLowerCase();
    return (
      ex.name.toLowerCase().includes(q) ||
      (ex.en || '').toLowerCase().includes(q) ||
      (ex.region || '').toLowerCase().includes(q) ||
      (ex.equipment || '').toLowerCase().includes(q) ||
      muscleLabels.includes(q)
    );
  });
}

export function renderExercisesView(app) {
  const all = app.state.exercises;
  const customCount = all.filter((e) => e.isCustom).length;

  app.setHeader({
    title: 'Übungen',
    subtitle: `${all.length} gesamt · ${customCount} eigene (unbegrenzt)`,
    right: (() => {
      const btn = document.createElement('button');
      btn.className = 'icon-btn primary';
      btn.setAttribute('aria-label', 'Neue Übung erstellen');
      btn.innerHTML = icons.plus;
      btn.addEventListener('click', () => openExerciseEditor(app, null, () => app.renderCurrentTab()));
      return btn;
    })()
  });

  const main = app.els.main;
  const chips = ['Alle', 'Eigene', ...REGIONS];

  main.innerHTML = `
    <div class="search-box">
      ${icons.search}
      <input id="ex-search-input" type="search" placeholder="Übung suchen (Deutsch / Englisch)..." value="${escapeHtml(searchTerm)}">
      <button id="ex-search-clear" class="search-clear ${searchTerm ? '' : 'hidden'}" aria-label="Suche löschen">×</button>
    </div>

    <div class="chip-row" id="ex-region-chips">
      ${chips.map((r) => `<button class="chip ${activeRegion === r ? 'active' : ''}" data-region="${escapeHtml(r)}">${escapeHtml(r)}${r === 'Eigene' && customCount > 0 ? ` (${customCount})` : ''}</button>`).join('')}
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
      <select id="ex-equip-select" class="form-select" style="padding:7px 11px;font-size:14px;border-radius:10px;max-width:190px;">
        <option value="Alle">Alle Geräte</option>
        ${EQUIPMENT_TYPES.map((eq) => `<option value="${escapeHtml(eq)}" ${activeEquipment === eq ? 'selected' : ''}>${escapeHtml(eq)}</option>`).join('')}
      </select>
      <span id="ex-result-count" class="small muted tabular"></span>
    </div>

    <div id="ex-list-container"></div>
  `;

  const searchInput = main.querySelector('#ex-search-input');
  const clearBtn = main.querySelector('#ex-search-clear');
  const equipSel = main.querySelector('#ex-equip-select');
  const listEl = main.querySelector('#ex-list-container');
  const countEl = main.querySelector('#ex-result-count');

  const drawList = () => {
    const filtered = filterExercises(app.state.exercises, {
      query: searchTerm,
      region: activeRegion,
      equipment: activeEquipment
    });
    countEl.textContent = `${filtered.length} Treffer`;

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          ${icons.exercises}
          <h3>Keine Übung gefunden</h3>
          <p>Du kannst jederzeit unbegrenzt viele eigene Übungen anlegen.</p>
          <button class="btn btn-primary" id="ex-empty-create">${icons.plus} Eigene Übung anlegen</button>
        </div>
      `;
      listEl.querySelector('#ex-empty-create')?.addEventListener('click', () => {
        openExerciseEditor(app, { name: searchTerm }, () => app.renderCurrentTab());
      });
      return;
    }

    const html = `
      <div class="inset-group">
        ${filtered.map((ex) => {
          const primaryStr = (ex.primaryMuscles || []).map((m) => MUSCLES[m]?.label || m).join(', ');
          return `
            <button type="button" class="list-row tappable ex-row" data-ex-id="${escapeHtml(ex.id)}">
              ${exerciseThumbHtml(ex)}
              <div class="list-row-content">
                <div class="list-row-title">${escapeHtml(ex.name)}</div>
                <div class="list-row-sub">
                  ${escapeHtml(ex.equipment)} · ${escapeHtml(primaryStr || ex.region)}
                </div>
              </div>
              <div class="list-row-right">
                ${ex.isCustom ? '<span class="badge custom">Eigene</span>' : ''}
                ${icons.chevronRight}
              </div>
            </button>
          `;
        }).join('')}
      </div>
    `;
    listEl.innerHTML = html;

    listEl.querySelectorAll('[data-ex-id]').forEach((row) => {
      row.addEventListener('click', () => {
        const ex = app.state.exercises.find((e) => e.id === row.getAttribute('data-ex-id'));
        if (ex) openExerciseDetail(app, ex);
      });
    });
  };

  searchInput.addEventListener('input', () => {
    searchTerm = searchInput.value;
    clearBtn.classList.toggle('hidden', !searchTerm);
    drawList();
  });

  clearBtn.addEventListener('click', () => {
    searchTerm = '';
    searchInput.value = '';
    clearBtn.classList.add('hidden');
    searchInput.focus();
    drawList();
  });

  main.querySelectorAll('#ex-region-chips .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      activeRegion = chip.getAttribute('data-region');
      main.querySelectorAll('#ex-region-chips .chip').forEach((c) => c.classList.toggle('active', c === chip));
      drawList();
    });
  });

  equipSel.addEventListener('change', () => {
    activeEquipment = equipSel.value;
    drawList();
  });

  drawList();
}

export function openExerciseDetail(app, ex) {
  const unit = app.state.settings.unit;
  let subTab = 'overview';
  let chartMetric = 'e1rm';
  let stopPreviewAnim = null;

  const clearAnim = () => {
    if (typeof stopPreviewAnim === 'function') {
      stopPreviewAnim();
      stopPreviewAnim = null;
    }
  };

  const editBtn = document.createElement('button');
  editBtn.className = 'text-btn';
  editBtn.textContent = 'Bearbeiten';

  const wrap = document.createElement('div');
  const sheet = openSheet({
    title: ex.name,
    subtitle: `${ex.region} · ${ex.equipment}${ex.isCustom ? ' · Eigene Übung' : ''}`,
    content: wrap,
    headerRight: editBtn,
    onClose: clearAnim
  });

  editBtn.addEventListener('click', () => {
    clearAnim();
    sheet.close();
    openExerciseEditor(app, ex, (updated) => {
      app.renderCurrentTab();
      if (updated) openExerciseDetail(app, updated);
    });
  });

  const renderTab = () => {
    clearAnim();
    const history = getExerciseHistory(app.state.logs, ex.id);
    const prs = getExercisePRs(app.state.logs, ex.id);
    const primaryNames = (ex.primaryMuscles || []).map((m) => MUSCLES[m]?.label || m);
    const secondaryNames = (ex.secondaryMuscles || []).map((m) => MUSCLES[m]?.label || m);

    wrap.innerHTML = `
      <div class="segmented" id="ed-seg">
        <button class="${subTab === 'overview' ? 'active' : ''}" data-st="overview">Übersicht</button>
        <button class="${subTab === 'history' ? 'active' : ''}" data-st="history">Verlauf (${history.length})</button>
        <button class="${subTab === 'progress' ? 'active' : ''}" data-st="progress">Fortschritt</button>
      </div>
      <div id="ed-body"></div>
    `;

    wrap.querySelectorAll('#ed-seg button').forEach((b) => {
      b.addEventListener('click', () => {
        subTab = b.getAttribute('data-st');
        renderTab();
      });
    });

    const body = wrap.querySelector('#ed-body');

    if (subTab === 'overview') {
      body.innerHTML = `
        <div class="card">
          <div class="form-label" style="margin-left:0;">Ausführung (2 Bilder)</div>
          <div id="ed-exec-preview"></div>
        </div>
        <div class="card">
          <div class="form-label" style="margin-left:0;">Beanspruchte Muskelgruppen</div>
          <div id="ed-bodymap"></div>
        </div>
        <div class="inset-group">
          <div class="list-row">
            <div class="list-row-content">
              <div class="list-row-sub">Primäre Muskelgruppen</div>
              <div class="list-row-title" style="white-space:normal;margin-top:3px;">${escapeHtml(primaryNames.join(', ') || 'Keine')}</div>
            </div>
          </div>
          ${secondaryNames.length ? `
          <div class="list-row">
            <div class="list-row-content">
              <div class="list-row-sub">Sekundäre Muskelgruppen</div>
              <div class="list-row-title" style="white-space:normal;margin-top:3px;">${escapeHtml(secondaryNames.join(', '))}</div>
            </div>
          </div>` : ''}
          <div class="list-row">
            <div class="list-row-content">
              <div class="list-row-sub">Englische Bezeichnung / Suche</div>
              <div class="list-row-title">${escapeHtml(ex.en || '–')}</div>
            </div>
          </div>
          <div class="list-row">
            <div class="list-row-content">
              <div class="list-row-sub">Standard-Pause · Kategorie</div>
              <div class="list-row-title">${ex.defaultRest || 90} Sek. · ${escapeHtml(ex.category)}</div>
            </div>
          </div>
        </div>
        ${ex.notes ? `<div class="card"><div class="form-label" style="margin-left:0;">Ausführung & Notizen</div><p style="margin:0;font-size:14px;line-height:1.5;color:var(--text-secondary);">${escapeHtml(ex.notes)}</p></div>` : ''}
        <div class="btn-row" style="margin-top:6px;">
          <button class="btn btn-secondary btn-sm" id="ed-dup">${icons.copy} Duplizieren</button>
          <button class="btn btn-danger btn-sm" id="ed-del">${icons.trash} Löschen</button>
        </div>
      `;

      stopPreviewAnim = renderExerciseExecutionCard(body.querySelector('#ed-exec-preview'), ex);

      renderBodyMap(body.querySelector('#ed-bodymap'), {
        mode: 'exercise',
        primaryMuscles: ex.primaryMuscles || [],
        secondaryMuscles: ex.secondaryMuscles || []
      });

      body.querySelector('#ed-dup').addEventListener('click', async () => {
        const copy = { ...ex, id: uid('ex'), name: `${ex.name} (Kopie)`, isCustom: true };
        await saveExercise(copy);
        await app.reloadData();
        app.notifyDataChanged?.();
        clearAnim();
        sheet.close();
        showToast('Übung dupliziert');
        app.renderCurrentTab();
      });

      body.querySelector('#ed-del').addEventListener('click', async () => {
        const ok = await confirmDialog('Übung löschen?', `„${ex.name}“ wird aus der Bibliothek entfernt.`, 'Löschen', true);
        if (!ok) return;
        await deleteExercise(ex.id);
        await app.reloadData();
        app.notifyDataChanged?.();
        clearAnim();
        sheet.close();
        showToast('Übung gelöscht');
        app.renderCurrentTab();
      });
    } else if (subTab === 'history') {
      if (history.length === 0) {
        body.innerHTML = `<div class="empty-state">${icons.history}<h3>Noch kein Eintrag</h3><p>Sobald du diese Übung im Training absolvierst, erscheinen hier alle Sätze.</p></div>`;
      } else {
        body.innerHTML = history.map((h) => `
          <div class="card compact">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <strong style="font-size:14px;">${escapeHtml(h.workoutName)}</strong>
              <span class="small muted">${formatDateDE(h.date, true)}</span>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              ${h.sets.map((s) => `<span class="badge ${s.type === 'W' ? 'orange' : 'accent'} tabular">${s.type !== 'N' ? `${s.type}: ` : ''}${formatWeight(s.weight, unit)} × ${s.reps}</span>`).join('')}
            </div>
            <div class="small muted" style="margin-top:6px;">Best e1RM: <strong>${formatWeight(h.bestE1RM, unit)}</strong> · Volumen: ${formatWeight(h.volume, unit)}</div>
          </div>
        `).join('');
      }
    } else {
      body.innerHTML = `
        <div class="kpi-grid cols-3">
          <div class="kpi-card">
            <div class="kpi-value">${prs.maxWeight > 0 ? displayWeightNum(prs.maxWeight, unit) : '–'}</div>
            <div class="kpi-label">Max (${unit})</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-value">${prs.bestE1RM > 0 ? displayWeightNum(prs.bestE1RM, unit) : '–'}</div>
            <div class="kpi-label">Best e1RM</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-value">${prs.totalSessions}</div>
            <div class="kpi-label">Einheiten</div>
          </div>
        </div>
        <div class="chip-row" id="ed-metric-chips">
          <button class="chip ${chartMetric === 'e1rm' ? 'active' : ''}" data-m="e1rm">Gesch. 1RM</button>
          <button class="chip ${chartMetric === 'max' ? 'active' : ''}" data-m="max">Max-Gewicht</button>
          <button class="chip ${chartMetric === 'vol' ? 'active' : ''}" data-m="vol">Volumen</button>
        </div>
        <div class="card" id="ed-chart"></div>
      `;

      body.querySelectorAll('#ed-metric-chips .chip').forEach((c) => {
        c.addEventListener('click', () => {
          chartMetric = c.getAttribute('data-m');
          renderTab();
        });
      });

      const chrono = [...history].reverse();
      const pts = chrono.map((h) => ({
        label: formatDateDE(h.date, true),
        value: chartMetric === 'e1rm'
          ? displayWeightNum(h.bestE1RM, unit)
          : chartMetric === 'max'
          ? displayWeightNum(h.maxWeight, unit)
          : Math.round(displayWeightNum(h.volume, unit))
      }));
      renderLineChart(body.querySelector('#ed-chart'), pts, { unit, height: 190 });
    }
  };

  renderTab();
}

/**
 * Full-featured Unlimited Custom Exercise Creator / Editor Sheet.
 * Includes interactive Anatomical Body Map + photo compression upload.
 */
export function openExerciseEditor(app, existing = null, onSaved = null) {
  const isEdit = !!(existing && existing.id);
  const draft = {
    id: isEdit ? existing.id : uid('ex'),
    name: existing?.name || '',
    en: existing?.en || '',
    category: existing?.category || 'Kraft',
    region: existing?.region || 'Brust',
    equipment: existing?.equipment || 'Kurzhantel',
    trackingType: existing?.trackingType || 'weight_reps',
    defaultRest: existing?.defaultRest ?? app.state.settings.defaultRest ?? 90,
    notes: existing?.notes || '',
    photoStart: existing?.photoStart || existing?.photo || null,
    photoEnd: existing?.photoEnd || null,
    primaryMuscles: [...(existing?.primaryMuscles || [])],
    secondaryMuscles: [...(existing?.secondaryMuscles || [])],
    isCustom: isEdit ? !!existing.isCustom : true
  };

  const saveBtn = document.createElement('button');
  saveBtn.className = 'text-btn';
  saveBtn.textContent = 'Speichern';

  const container = document.createElement('div');
  const sheet = openSheet({
    title: isEdit ? 'Übung bearbeiten' : 'Neue Übung erstellen',
    subtitle: 'Unbegrenzt eigene Übungen',
    content: container,
    headerRight: saveBtn
  });

  const renderMuscleUI = () => {
    const mapEl = container.querySelector('#exf-bodymap');
    renderBodyMap(mapEl, {
      mode: 'picker',
      primaryMuscles: draft.primaryMuscles,
      secondaryMuscles: draft.secondaryMuscles,
      onToggle: (mId) => toggleMuscle(mId)
    });

    const pillsEl = container.querySelector('#exf-muscle-pills');
    pillsEl.innerHTML = MUSCLE_IDS.map((mId) => {
      const cls = draft.primaryMuscles.includes(mId) ? 'primary' : draft.secondaryMuscles.includes(mId) ? 'secondary' : '';
      return `<button type="button" class="muscle-chip ${cls}" data-mp="${mId}">${escapeHtml(MUSCLES[mId].label)}</button>`;
    }).join('');
    pillsEl.querySelectorAll('[data-mp]').forEach((btn) => {
      btn.addEventListener('click', () => toggleMuscle(btn.getAttribute('data-mp')));
    });
  };

  const toggleMuscle = (mId) => {
    if (draft.primaryMuscles.includes(mId)) {
      draft.primaryMuscles = draft.primaryMuscles.filter((x) => x !== mId);
      draft.secondaryMuscles.push(mId);
    } else if (draft.secondaryMuscles.includes(mId)) {
      draft.secondaryMuscles = draft.secondaryMuscles.filter((x) => x !== mId);
    } else {
      draft.primaryMuscles.push(mId);
    }
    renderMuscleUI();
  };

  const renderPhotoUI = () => {
    const previewWrap = container.querySelector('#exf-photo-wrap');
    const previewDraft = {
      ...draft,
      name: container.querySelector('#exf-name')?.value || draft.name,
      en: container.querySelector('#exf-en')?.value || draft.en,
      region: container.querySelector('#exf-region')?.value || draft.region,
      equipment: container.querySelector('#exf-equip')?.value || draft.equipment,
      category: container.querySelector('#exf-cat')?.value || draft.category
    };

    const slotHtml = (slot, title, imgVal, frameNum) => `
      <div class="photo-slot">
        <div class="photo-slot-title">${title}</div>
        <div class="exec-frame-media" style="border-radius:10px;border:0.5px solid var(--border);">
          ${imgVal ? `<img src="${imgVal}" alt="${title}">` : renderFrameSVG(previewDraft, frameNum)}
        </div>
        <div style="display:flex;gap:5px;">
          <label class="btn btn-soft btn-sm" style="flex:1;padding:6px 6px;font-size:12px;cursor:pointer;">
            ${icons.camera} ${imgVal ? 'Ändern' : 'Foto'}
            <input type="file" accept="image/*" data-photo-slot="${slot}" hidden>
          </label>
          ${imgVal ? `<button type="button" class="btn btn-danger btn-sm" style="padding:6px 8px;" data-photo-rm="${slot}" title="Zurücksetzen">${icons.trash}</button>` : ''}
        </div>
      </div>
    `;

    previewWrap.innerHTML = `
      <div class="photo-pair-grid">
        ${slotHtml('photoStart', 'Bild 1 · Start', draft.photoStart, 1)}
        ${slotHtml('photoEnd', 'Bild 2 · Ausführung', draft.photoEnd, 2)}
      </div>
      <div class="small muted" style="margin-top:6px;">Ohne eigene Fotos wird automatisch die passende 2-Bilder-Illustration erzeugt.</div>
    `;

    previewWrap.querySelectorAll('[data-photo-slot]').forEach((inp) => {
      inp.addEventListener('change', async (e) => {
        const slot = inp.getAttribute('data-photo-slot');
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          draft[slot] = await compressImageToDataURL(file, 480, 0.78);
          renderPhotoUI();
        } catch {
          showToast('Bild konnte nicht verarbeitet werden.');
        }
      });
    });

    previewWrap.querySelectorAll('[data-photo-rm]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = btn.getAttribute('data-photo-rm');
        draft[slot] = null;
        renderPhotoUI();
      });
    });
  };

  container.innerHTML = `
    <div class="form-group">
      <label class="form-label">Name der Übung *</label>
      <input id="exf-name" class="form-input" placeholder="z. B. Kabel-Überzüge Spezial" value="${escapeHtml(draft.name)}" required>
    </div>
    <div class="form-group">
      <label class="form-label">Englischer Name / Alias (optional)</label>
      <input id="exf-en" class="form-input" placeholder="z. B. Cable Pullover" value="${escapeHtml(draft.en)}">
    </div>
    <div class="form-grid-2">
      <div class="form-group">
        <label class="form-label">Region</label>
        <select id="exf-region" class="form-select">
          ${REGIONS.map((r) => `<option value="${escapeHtml(r)}" ${draft.region === r ? 'selected' : ''}>${escapeHtml(r)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Equipment</label>
        <select id="exf-equip" class="form-select">
          ${EQUIPMENT_TYPES.map((eq) => `<option value="${escapeHtml(eq)}" ${draft.equipment === eq ? 'selected' : ''}>${escapeHtml(eq)}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="form-grid-2">
      <div class="form-group">
        <label class="form-label">Kategorie</label>
        <select id="exf-cat" class="form-select">
          ${['Kraft', 'Cardio', 'Stretching'].map((c) => `<option value="${c}" ${draft.category === c ? 'selected' : ''}>${c}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Standard-Pause (Sek.)</label>
        <input id="exf-rest" class="form-input" type="number" inputmode="numeric" min="15" max="600" step="15" value="${draft.defaultRest}">
      </div>
    </div>
    <div class="form-group">
      <label class="form-label">Messart</label>
      <select id="exf-track" class="form-select">
        ${TRACKING_TYPES.map((t) => `<option value="${t.id}" ${draft.trackingType === t.id ? 'selected' : ''}>${escapeHtml(t.label)}</option>`).join('')}
      </select>
    </div>

    <div class="card">
      <div class="form-label" style="margin-left:0;">Zielmuskeln (1× Tippen = Primär, 2× = Sekundär)</div>
      <div id="exf-bodymap"></div>
      <div class="muscle-picker-grid" id="exf-muscle-pills"></div>
    </div>

    <div class="form-group">
      <label class="form-label">Vorschau-Bilder (Start & Ausführung)</label>
      <div id="exf-photo-wrap"></div>
    </div>

    <div class="form-group">
      <label class="form-label">Notizen / Ausführung</label>
      <textarea id="exf-notes" class="form-textarea" placeholder="Tipps zu Griff, Sitzhöhe, Tempo...">${escapeHtml(draft.notes)}</textarea>
    </div>
  `;

  renderMuscleUI();
  renderPhotoUI();

  // Keep auto-generated 2-frame preview in sync while user edits metadata
  ['#exf-name', '#exf-en', '#exf-region', '#exf-equip', '#exf-cat'].forEach((sel) => {
    container.querySelector(sel)?.addEventListener('change', () => renderPhotoUI());
  });
  container.querySelector('#exf-name')?.addEventListener('input', () => renderPhotoUI());

  saveBtn.addEventListener('click', async () => {
    const name = container.querySelector('#exf-name').value.trim();
    if (!name) {
      showToast('Bitte gib einen Übungsnamen ein.');
      container.querySelector('#exf-name').focus();
      return;
    }
    draft.name = name;
    draft.en = container.querySelector('#exf-en').value.trim();
    draft.region = container.querySelector('#exf-region').value;
    draft.equipment = container.querySelector('#exf-equip').value;
    draft.category = container.querySelector('#exf-cat').value;
    draft.defaultRest = Math.max(15, parseInt(container.querySelector('#exf-rest').value, 10) || 90);
    draft.trackingType = container.querySelector('#exf-track').value;
    draft.notes = container.querySelector('#exf-notes').value.trim();
    delete draft.photo;

    await saveExercise(draft);
    await app.reloadData();
    app.notifyDataChanged?.();
    sheet.close();
    showToast(isEdit ? 'Übung aktualisiert' : 'Eigene Übung gespeichert');
    if (typeof onSaved === 'function') onSaved(draft);
  });
}
