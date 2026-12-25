/* =========================================================
   LiftBook – Timer+ Rest Timer (GymBook Pro style)
   Wall-clock accurate, expandable SVG ring, Web Audio chime
   ========================================================= */

import { formatDuration } from '../db.js';
import { icons } from './ui.js';

let audioCtx = null;

function unlockAudio() {
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  } catch {
    // ignore audio restrictions
  }
}

function playChime() {
  try {
    unlockAudio();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const playTone = (freq, start, dur) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.2, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.02);
    };
    playTone(880, 0, 0.18);
    playTone(1174.66, 0.2, 0.28);
  } catch {
    // silent fallback
  }
}

export class RestTimer {
  constructor(containerEl, getSoundEnabled) {
    this.el = containerEl;
    this.getSoundEnabled = getSoundEnabled;
    this.totalSec = 90;
    this.remainingSec = 0;
    this.endTime = null;
    this.paused = false;
    this.expanded = false;
    this.active = false;
    this.interval = null;
    this.inWorkout = false;
    this.label = 'Pause';
  }

  setInWorkout(flag) {
    this.inWorkout = !!flag;
    this.el.classList.toggle('in-workout', this.inWorkout);
  }

  start(seconds, label = 'Pause') {
    unlockAudio();
    const sec = Math.max(5, Math.round(seconds || 90));
    this.totalSec = sec;
    this.remainingSec = sec;
    this.endTime = Date.now() + sec * 1000;
    this.paused = false;
    this.active = true;
    this.label = label;
    this.el.classList.remove('hidden');
    this.startTicking();
    this.render();
  }

  adjust(deltaSec) {
    if (!this.active) return;
    if (this.paused) {
      this.remainingSec = Math.max(5, this.remainingSec + deltaSec);
    } else {
      const rem = Math.max(0, Math.ceil((this.endTime - Date.now()) / 1000));
      const next = Math.max(5, rem + deltaSec);
      this.endTime = Date.now() + next * 1000;
      this.remainingSec = next;
    }
    this.totalSec = Math.max(this.totalSec, this.remainingSec);
    this.render();
  }

  togglePause() {
    if (!this.active) return;
    if (this.paused) {
      this.paused = false;
      this.endTime = Date.now() + this.remainingSec * 1000;
    } else {
      this.remainingSec = Math.max(0, Math.ceil((this.endTime - Date.now()) / 1000));
      this.paused = true;
      this.endTime = null;
    }
    this.render();
  }

  toggleExpand() {
    this.expanded = !this.expanded;
    this.render();
  }

  stop() {
    this.active = false;
    this.paused = false;
    this.expanded = false;
    this.endTime = null;
    this.remainingSec = 0;
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    this.el.classList.add('hidden');
    this.el.innerHTML = '';
  }

  startTicking() {
    if (this.interval) clearInterval(this.interval);
    this.interval = setInterval(() => {
      if (!this.active || this.paused) return;
      const rem = Math.ceil((this.endTime - Date.now()) / 1000);
      if (rem <= 0) {
        this.remainingSec = 0;
        if (this.getSoundEnabled()) playChime();
        if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
        this.stop();
        return;
      }
      if (rem !== this.remainingSec) {
        this.remainingSec = rem;
        this.updateNumbers();
      }
    }, 250);
  }

  updateNumbers() {
    const timeStr = formatDuration(this.remainingSec);
    const numEl = this.el.querySelector('[data-timer-val]');
    if (numEl) numEl.textContent = timeStr;
    const ringEl = this.el.querySelector('[data-timer-ring]');
    if (ringEl) {
      const circ = 2 * Math.PI * 66;
      const progress = this.totalSec > 0 ? this.remainingSec / this.totalSec : 0;
      ringEl.setAttribute('stroke-dashoffset', String(circ * (1 - progress)));
    }
  }

  render() {
    if (!this.active) return;
    const timeStr = formatDuration(this.remainingSec);

    if (!this.expanded) {
      this.el.innerHTML = `
        <div class="timer-pill">
          <button type="button" data-act="expand" style="display:flex;align-items:center;gap:8px;min-width:0;">
            <span style="color:var(--accent);display:inline-flex;width:20px;height:20px;">${icons.timer}</span>
            <span class="timer-pill-time" data-timer-val>${timeStr}</span>
            <span class="small muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${this.paused ? 'Pausiert' : this.label}</span>
          </button>
          <div style="display:flex;align-items:center;gap:4px;">
            <button type="button" class="tool-pill" data-act="minus">-15</button>
            <button type="button" class="tool-pill" data-act="plus">+15</button>
            <button type="button" class="tool-pill" data-act="stop" aria-label="Timer schließen" style="color:var(--red);">${icons.close}</button>
          </div>
        </div>
      `;
    } else {
      const circ = 2 * Math.PI * 66;
      const progress = this.totalSec > 0 ? this.remainingSec / this.totalSec : 0;
      const offset = circ * (1 - progress);
      this.el.innerHTML = `
        <div class="timer-panel">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
            <strong style="font-size:15px;">Timer+ · ${this.label}</strong>
            <button type="button" class="text-btn muted" data-act="expand" style="padding:2px 6px;">Minimieren</button>
          </div>
          <div class="timer-ring-wrap">
            <svg width="156" height="156" viewBox="0 0 156 156" style="transform:rotate(-90deg);">
              <circle cx="78" cy="78" r="66" fill="none" stroke="var(--surface-2)" stroke-width="10"/>
              <circle data-timer-ring cx="78" cy="78" r="66" fill="none" stroke="var(--accent)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${offset}" style="transition:stroke-dashoffset 250ms linear;"/>
            </svg>
            <div class="timer-ring-center">
              <div class="timer-ring-value" data-timer-val>${timeStr}</div>
              <div class="timer-ring-label">${this.paused ? 'Pausiert' : `von ${formatDuration(this.totalSec)}`}</div>
            </div>
          </div>
          <div class="btn-row" style="margin-bottom:8px;flex-wrap:nowrap;">
            <button type="button" class="btn btn-secondary btn-sm" style="min-width:0;padding:8px 6px;" data-act="minus">-15s</button>
            <button type="button" class="btn btn-soft btn-sm" style="min-width:0;padding:8px 6px;" data-act="pause">${this.paused ? 'Weiter' : 'Pause'}</button>
            <button type="button" class="btn btn-secondary btn-sm" style="min-width:0;padding:8px 6px;" data-act="plus">+15s</button>
          </div>
          <div class="btn-row" style="margin-bottom:8px;">
            ${[60, 90, 120, 180].map((s) => `<button type="button" class="tool-pill" style="flex:1;justify-content:center;height:32px;" data-preset="${s}">${s}s</button>`).join('')}
          </div>
          <button type="button" class="btn btn-danger btn-block btn-sm" data-act="stop">Pause überspringen</button>
        </div>
      `;
    }

    this.el.querySelector('[data-act="expand"]')?.addEventListener('click', () => this.toggleExpand());
    this.el.querySelector('[data-act="minus"]')?.addEventListener('click', () => this.adjust(-15));
    this.el.querySelector('[data-act="plus"]')?.addEventListener('click', () => this.adjust(15));
    this.el.querySelector('[data-act="pause"]')?.addEventListener('click', () => this.togglePause());
    this.el.querySelector('[data-act="stop"]')?.addEventListener('click', () => this.stop());
    this.el.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => this.start(Number(btn.getAttribute('data-preset')), this.label));
    });
  }
}
