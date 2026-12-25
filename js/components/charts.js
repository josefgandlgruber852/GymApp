/* =========================================================
   LiftBook – Pure SVG Charts (Line, Bar, Radar)
   Zero external dependencies · Interactive tap tooltips
   ========================================================= */

import { escapeHtml } from './ui.js';

export function renderLineChart(container, points, { unit = '', color = 'var(--accent)', height = 175 } = {}) {
  if (!points || points.length === 0) {
    container.innerHTML = `<div class="empty-state" style="padding:20px 10px;"><p class="small">Noch keine Verlaufsdaten vorhanden.</p></div>`;
    return;
  }

  const w = 320;
  const h = height;
  const padL = 38;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const vals = points.map((p) => Number(p.value) || 0);
  let minV = Math.min(...vals);
  let maxV = Math.max(...vals);
  if (minV === maxV) {
    minV = Math.max(0, minV - 5);
    maxV = maxV + 5;
  } else {
    const pad = (maxV - minV) * 0.14;
    minV = Math.max(0, minV - pad);
    maxV = maxV + pad;
  }

  const xOf = (i) => points.length === 1 ? padL + plotW / 2 : padL + (i / (points.length - 1)) * plotW;
  const yOf = (v) => padT + plotH - ((v - minV) / (maxV - minV)) * plotH;

  const coords = points.map((p, i) => ({ x: xOf(i), y: yOf(p.value), label: p.label, value: p.value }));
  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaPath = coords.length > 1
    ? `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)} L${coords[0].x.toFixed(1)},${(padT + plotH).toFixed(1)} Z`
    : '';

  const gridLines = [0, 0.5, 1].map((t) => {
    const y = padT + plotH * (1 - t);
    const val = minV + (maxV - minV) * t;
    const lbl = val >= 1000 ? `${(val / 1000).toFixed(1)}k` : (Number.isInteger(val) ? val : val.toFixed(1));
    return `
      <line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="var(--separator)" stroke-dasharray="3,3" stroke-width="0.8"/>
      <text x="${padL - 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" fill="var(--text-tertiary)" font-size="9.5">${lbl}</text>`;
  }).join('');

  const xLabels = coords.length === 1
    ? `<text x="${coords[0].x}" y="${h - 6}" text-anchor="middle" fill="var(--text-tertiary)" font-size="9.5">${escapeHtml(coords[0].label)}</text>`
    : `
      <text x="${padL}" y="${h - 6}" text-anchor="start" fill="var(--text-tertiary)" font-size="9.5">${escapeHtml(coords[0].label)}</text>
      <text x="${w - padR}" y="${h - 6}" text-anchor="end" fill="var(--text-tertiary)" font-size="9.5">${escapeHtml(coords[coords.length - 1].label)}</text>`;

  const dots = coords.map((c, i) => `
    <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.5" fill="var(--surface)" stroke="${color}" stroke-width="2.2" data-idx="${i}" style="cursor:pointer"/>
  `).join('');

  const gradId = `lg_${Math.random().toString(36).slice(2, 7)}`;
  const last = coords[coords.length - 1];

  container.innerHTML = `
    <div class="chart-box">
      <svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${color}" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="${color}" stop-opacity="0.01"/>
          </linearGradient>
        </defs>
        ${gridLines}
        ${areaPath ? `<path d="${areaPath}" fill="url(#${gradId})"/>` : ''}
        ${coords.length > 1 ? `<path d="${linePath}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
        ${dots}
        ${xLabels}
      </svg>
      <div class="chart-tooltip">${escapeHtml(last.label)}: <strong>${Number(last.value).toLocaleString('de-DE')} ${escapeHtml(unit)}</strong></div>
    </div>
  `;

  const tip = container.querySelector('.chart-tooltip');
  container.querySelectorAll('circle[data-idx]').forEach((dot) => {
    const show = () => {
      const p = coords[Number(dot.getAttribute('data-idx'))];
      tip.innerHTML = `${escapeHtml(p.label)}: <strong>${Number(p.value).toLocaleString('de-DE')} ${escapeHtml(unit)}</strong>`;
    };
    dot.addEventListener('click', show);
    dot.addEventListener('mouseenter', show);
  });
}

export function renderBarChart(container, bars, { unit = '', color = 'var(--accent)', height = 160 } = {}) {
  if (!bars || bars.length === 0) {
    container.innerHTML = `<div class="empty-state" style="padding:18px 10px;"><p class="small">Noch keine Daten.</p></div>`;
    return;
  }

  const w = 320;
  const h = height;
  const padL = 10;
  const padR = 10;
  const padT = 18;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxV = Math.max(1, ...bars.map((b) => Number(b.value) || 0));
  const gap = 8;
  const barW = Math.max(12, (plotW - gap * (bars.length - 1)) / bars.length);

  const rects = bars.map((b, i) => {
    const val = Number(b.value) || 0;
    const bh = Math.max(val > 0 ? 4 : 2, (val / maxV) * plotH);
    const x = padL + i * (barW + gap);
    const y = padT + plotH - bh;
    const valLbl = val >= 1000 ? `${(val / 1000).toFixed(1)}t` : (val > 0 ? Math.round(val) : '');
    return `
      <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="6" fill="${val > 0 ? color : 'var(--surface-2)'}" opacity="${val > 0 ? 0.92 : 0.7}"/>
      ${valLbl ? `<text x="${(x + barW / 2).toFixed(1)}" y="${(y - 4).toFixed(1)}" text-anchor="middle" fill="var(--text-secondary)" font-size="9">${valLbl}</text>` : ''}
      <text x="${(x + barW / 2).toFixed(1)}" y="${h - 7}" text-anchor="middle" fill="var(--text-tertiary)" font-size="9.5">${escapeHtml(b.label)}</text>
    `;
  }).join('');

  container.innerHTML = `
    <div class="chart-box">
      <svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
        <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="var(--separator)" stroke-width="1"/>
        ${rects}
      </svg>
      ${unit ? `<div class="chart-tooltip">Einheit: ${escapeHtml(unit)}</div>` : ''}
    </div>
  `;
}

export function renderRadarChart(container, axes, { color = 'var(--accent)', size = 230 } = {}) {
  if (!axes || axes.length < 3) return;
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.34;
  const maxVal = Math.max(1, ...axes.map((a) => Number(a.value) || 0));

  const angleOf = (i) => (-Math.PI / 2) + (i * 2 * Math.PI) / axes.length;

  const gridRings = [0.33, 0.66, 1].map((f) => {
    const pts = axes.map((_, i) => {
      const a = angleOf(i);
      return `${(cx + Math.cos(a) * radius * f).toFixed(1)},${(cy + Math.sin(a) * radius * f).toFixed(1)}`;
    }).join(' ');
    return `<polygon points="${pts}" fill="none" stroke="var(--separator)" stroke-width="0.9"/>`;
  }).join('');

  const spokes = axes.map((_, i) => {
    const a = angleOf(i);
    return `<line x1="${cx}" y1="${cy}" x2="${(cx + Math.cos(a) * radius).toFixed(1)}" y2="${(cy + Math.sin(a) * radius).toFixed(1)}" stroke="var(--separator)" stroke-width="0.8"/>`;
  }).join('');

  const dataPts = axes.map((ax, i) => {
    const a = angleOf(i);
    const ratio = Math.max(0.08, (Number(ax.value) || 0) / maxVal);
    return {
      x: cx + Math.cos(a) * radius * ratio,
      y: cy + Math.sin(a) * radius * ratio,
      lx: cx + Math.cos(a) * (radius + 22),
      ly: cy + Math.sin(a) * (radius + 20),
      label: ax.label,
      value: Math.round(Number(ax.value) || 0)
    };
  });

  const polyStr = dataPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const labels = dataPts.map((p) => `
    <text x="${p.lx.toFixed(1)}" y="${(p.ly + 3).toFixed(1)}" text-anchor="middle" fill="var(--text-secondary)" font-size="10.5" font-weight="600">${escapeHtml(p.label)}</text>
  `).join('');

  const dots = dataPts.map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.4" fill="${color}"/>`).join('');

  container.innerHTML = `
    <div class="chart-box" style="max-width:${size + 30}px;margin:0 auto;">
      <svg viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
        ${gridRings}
        ${spokes}
        <polygon points="${polyStr}" fill="${color}" fill-opacity="0.24" stroke="${color}" stroke-width="2.2" stroke-linejoin="round"/>
        ${dots}
        ${labels}
      </svg>
    </div>
  `;
}
