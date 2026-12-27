/* =========================================================
   LiftBook – Main Application Controller
   Initializes IndexedDB, Service Worker, Theme, Timer+, Tabs
   ========================================================= */

import {
  initDB,
  getAllExercises,
  getAllRoutines,
  getAllLogs,
  getAllMeasurements,
  getSettings,
  getActiveSession,
  formatDuration
} from './db.js';
import { icons, escapeHtml } from './components/ui.js';
import { RestTimer } from './components/timer.js';
import { renderWorkoutsView, openActiveWorkout } from './views/workouts.js';
import { renderExercisesView } from './views/exercises.js';
import { renderHistoryView } from './views/history.js';
import { renderMeasurementsView } from './views/measurements.js';
import { renderSettingsView } from './views/settings.js';
import { scheduleAutoSync, flushPendingSync } from './cloud-sync.js';
import { scheduleSupabaseAutoSync, flushSupabasePendingSync } from './supabase-sync.js';

const app = {
  currentTab: 'workouts',
  state: {
    exercises: [],
    routines: [],
    logs: [],
    measurements: [],
    settings: {},
    activeSession: null
  },
  els: {},
  timer: null,
  miniBarTimer: null,

  setHeader({ title = '', subtitle = '', left = null, right = null }) {
    this.els.headerTitle.textContent = title;
    this.els.headerSubtitle.textContent = subtitle;
    this.els.headerLeft.innerHTML = '';
    this.els.headerRight.innerHTML = '';
    if (left) this.els.headerLeft.appendChild(left);
    if (right) this.els.headerRight.appendChild(right);
  },

  applyTheme() {
    const { theme = 'dark', accent = 'blue' } = this.state.settings;
    let resolved = theme;
    if (theme === 'system') {
      resolved = window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    document.documentElement.setAttribute('data-theme', resolved);
    document.documentElement.setAttribute('data-accent', accent);
    const meta = document.getElementById('meta-theme-color');
    if (meta) meta.setAttribute('content', resolved === 'light' ? '#F2F2F7' : '#000000');
  },

  notifyDataChanged() {
    scheduleSupabaseAutoSync(this);
    scheduleAutoSync(this);
  },

  async reloadData() {
    const [exercises, routines, logs, measurements, settings, activeSession] = await Promise.all([
      getAllExercises(),
      getAllRoutines(),
      getAllLogs(),
      getAllMeasurements(),
      getSettings(),
      getActiveSession()
    ]);
    this.state = { exercises, routines, logs, measurements, settings, activeSession };
  },

  switchTab(tab) {
    this.currentTab = tab;
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tab);
    });
    this.els.main.scrollTop = 0;
    this.renderCurrentTab();
  },

  renderCurrentTab() {
    switch (this.currentTab) {
      case 'workouts':     renderWorkoutsView(this); break;
      case 'exercises':    renderExercisesView(this); break;
      case 'history':      renderHistoryView(this); break;
      case 'measurements': renderMeasurementsView(this); break;
      case 'settings':     renderSettingsView(this); break;
      default:             renderWorkoutsView(this);
    }
    this.updateActiveWorkoutBar();
  },

  updateActiveWorkoutBar() {
    const sess = this.state.activeSession;
    const bar = this.els.activeWorkoutBar;
    const fullOpen = !this.els.activeWorkoutRoot.classList.contains('hidden');

    if (this.miniBarTimer) {
      clearInterval(this.miniBarTimer);
      this.miniBarTimer = null;
    }

    if (!sess || fullOpen) {
      bar.classList.add('hidden');
      bar.innerHTML = '';
      this.els.main?.classList.remove('has-active-bar');
      return;
    }

    this.els.main?.classList.add('has-active-bar');

    let done = 0, total = 0;
    (sess.exercises || []).forEach((ex) => {
      (ex.sets || []).forEach((s) => {
        total++;
        if (s.done) done++;
      });
    });

    const elapsed = formatDuration(Math.floor((Date.now() - sess.startTime) / 1000));
    bar.innerHTML = `
      <div class="awb-left">
        <div class="awb-title">${escapeHtml(sess.name)}</div>
        <div class="awb-sub" id="awb-clock">${elapsed} · ${done}/${total} Sätze</div>
      </div>
      <span class="awb-pill">Fortsetzen</span>
    `;
    bar.classList.remove('hidden');
    bar.onclick = () => openActiveWorkout(this);

    this.miniBarTimer = setInterval(() => {
      const c = bar.querySelector('#awb-clock');
      if (c && this.state.activeSession) {
        c.textContent = `${formatDuration(Math.floor((Date.now() - this.state.activeSession.startTime) / 1000))} · ${done}/${total} Sätze`;
      }
    }, 1000);
  }
};

async function boot() {
  app.els = {
    headerTitle: document.getElementById('header-title'),
    headerSubtitle: document.getElementById('header-subtitle'),
    headerLeft: document.getElementById('header-left'),
    headerRight: document.getElementById('header-right'),
    main: document.getElementById('app-main'),
    activeWorkoutBar: document.getElementById('active-workout-bar'),
    activeWorkoutRoot: document.getElementById('active-workout-root'),
    timerOverlay: document.getElementById('rest-timer-overlay')
  };

  // Inject crisp tabbar SVG icons
  document.getElementById('tab-icon-workouts').innerHTML = icons.workouts;
  document.getElementById('tab-icon-exercises').innerHTML = icons.exercises;
  document.getElementById('tab-icon-history').innerHTML = icons.history;
  document.getElementById('tab-icon-measurements').innerHTML = icons.measurements;
  document.getElementById('tab-icon-settings').innerHTML = icons.settings;

  await initDB();
  await app.reloadData();
  app.applyTheme();

  // React to OS theme changes if 'system' is selected
  window.matchMedia?.('(prefers-color-scheme: light)').addEventListener?.('change', () => {
    if (app.state.settings.theme === 'system') app.applyTheme();
  });

  app.timer = new RestTimer(app.els.timerOverlay, () => !!app.state.settings.timerSound);

  // Enable smooth touch-sliding on iOS .toggle switches (non-passive so Safari doesn't hijack)
  document.addEventListener('touchstart', (e) => {
    const lbl = e.target.closest('label.toggle');
    if (!lbl) return;
    const inp = lbl.querySelector('input[type="checkbox"]');
    if (!inp) return;
    const startX = e.touches[0].clientX;
    let moved = false;
    const onMove = (ev) => {
      const dx = ev.touches[0].clientX - startX;
      if (Math.abs(dx) > 6) {
        if (ev.cancelable) ev.preventDefault();
        moved = true;
        const next = dx > 0;
        if (inp.checked !== next) {
          inp.checked = next;
          inp.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
    };
    const onEnd = () => {
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('touchcancel', onEnd);
      if (moved) {
        lbl.addEventListener('click', (ce) => ce.preventDefault(), { once: true });
      }
    };
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onEnd);
    window.addEventListener('touchcancel', onEnd);
  }, { passive: true });

  // Swipe left/right on main view to switch between the 5 tabs
  const TAB_ORDER = ['workouts', 'exercises', 'history', 'measurements', 'settings'];
  let swStartX = null;
  let swStartY = null;
  let swStartTime = 0;
  let swActive = false;
  let swDeltaX = 0;

  const canStartTabSwipe = (target) => {
    if (document.getElementById('modal-root')?.children.length > 0) return false;
    if (!app.els.activeWorkoutRoot.classList.contains('hidden')) return false;
    if (target.closest('.chip-row, .workout-matrix, label.toggle, input, select, textarea, [data-no-tab-swipe]')) return false;
    return true;
  };

  app.els.main.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || !canStartTabSwipe(e.target)) {
      swStartX = null;
      return;
    }
    swStartX = e.touches[0].clientX;
    swStartY = e.touches[0].clientY;
    swStartTime = Date.now();
    swActive = false;
    swDeltaX = 0;
  }, { passive: true });

  app.els.main.addEventListener('touchmove', (e) => {
    if (swStartX === null) return;
    const dx = e.touches[0].clientX - swStartX;
    const dy = e.touches[0].clientY - swStartY;
    if (!swActive) {
      if (Math.abs(dx) > 18 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        swActive = true;
        app.els.main.style.transition = 'none';
      } else if (Math.abs(dy) > 14) {
        swStartX = null;
        return;
      } else {
        return;
      }
    }
    if (e.cancelable) e.preventDefault();
    swDeltaX = dx;
    app.els.main.style.transform = `translateX(${Math.max(-90, Math.min(90, dx * 0.35))}px)`;
  }, { passive: false });

  const finishTabSwipe = () => {
    if (swStartX === null) return;
    const dx = swDeltaX;
    const elapsed = Math.max(1, Date.now() - swStartTime);
    const wasActive = swActive;
    swStartX = null;
    swStartY = null;
    swActive = false;
    swDeltaX = 0;
    if (!wasActive) return;

    app.els.main.style.transition = 'transform 160ms ease';
    app.els.main.style.transform = '';
    const idx = TAB_ORDER.indexOf(app.currentTab);
    const isFlick = Math.abs(dx) > 36 && elapsed < 260;
    if ((dx < -55 || (isFlick && dx < 0)) && idx < TAB_ORDER.length - 1) {
      app.switchTab(TAB_ORDER[idx + 1]);
    } else if ((dx > 55 || (isFlick && dx > 0)) && idx > 0) {
      app.switchTab(TAB_ORDER[idx - 1]);
    }
  };
  app.els.main.addEventListener('touchend', finishTabSwipe);
  app.els.main.addEventListener('touchcancel', finishTabSwipe);

  document.addEventListener('mousedown', (e) => {
    const strip = e.target.closest('.chip-row, .workout-matrix');
    if (!strip || e.button !== 0) return;
    const startX = e.clientX;
    const startLeft = strip.scrollLeft;
    let dragged = false;
    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      if (Math.abs(dx) > 5) {
        dragged = true;
        strip.classList.add('dragging');
        strip.scrollLeft = startLeft - dx;
      }
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      strip.classList.remove('dragging');
      if (dragged) {
        strip.addEventListener('click', (ce) => { ce.preventDefault(); ce.stopPropagation(); }, { capture: true, once: true });
      }
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  });

  // Bind 5-tab bar
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => app.switchTab(btn.getAttribute('data-tab')));
  });

  app.switchTab('workouts');

  // Register Service Worker for offline PWA support + automatic reload on new version
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    const hadController = !!navigator.serviceWorker.controller;
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || refreshing) return;
      refreshing = true;
      window.location.reload();
    });
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
      reg.update?.().catch(() => {});
    }).catch((err) => {
      console.warn('Service Worker registration failed:', err);
    });
  }

  // Sync any offline changes whenever connection returns
  window.addEventListener('online', () => {
    flushSupabasePendingSync(app);
    flushPendingSync(app);
  });
  flushSupabasePendingSync(app);
  flushPendingSync(app);
}

boot();
