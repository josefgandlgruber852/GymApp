/* =========================================================
   LiftBook – 2-Frame Exercise Execution Preview Engine
   Zero external dependencies · 100% offline · 40+ archetypes
   Renders clean athletic mannequin + gym equipment SVGs
   with Start (Bild 1) & Peak/End (Bild 2) + animation loop
   ========================================================= */

import { escapeHtml, icons } from './ui.js';

/**
 * Helper: renders a clean athletic limb (rounded capsule line + joint dot)
 */
function limb(x1, y1, x2, y2, w, color) {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
}

/**
 * Draws an articulated side/front athletic mannequin from explicit joint coordinates.
 * joints: { head:[x,y], sh:[x,y], hip:[x,y], el:[x,y], ha:[x,y], kn:[x,y], ft:[x,y],
 *           el2?, ha2?, kn2?, ft2?, headR?, torsoW? }
 */
function figure(j, opts = {}) {
  const fg = 'var(--text)';
  const bg = 'var(--text-tertiary)';
  const acc = 'var(--accent)';
  const tw = opts.torsoW || 13;
  const aw = opts.armW || 7.5;
  const lw = opts.legW || 9.5;
  const hr = opts.headR || 8.5;

  const out = [];
  // Back leg
  if (j.kn2 && j.ft2) {
    out.push(limb(j.hip[0], j.hip[1], j.kn2[0], j.kn2[1], lw - 0.5, bg));
    out.push(limb(j.kn2[0], j.kn2[1], j.ft2[0], j.ft2[1], lw - 1.5, bg));
  }
  // Back arm
  if (j.el2 && j.ha2) {
    const sh2 = j.sh2 || j.sh;
    out.push(limb(sh2[0], sh2[1], j.el2[0], j.el2[1], aw - 0.5, bg));
    out.push(limb(j.el2[0], j.el2[1], j.ha2[0], j.ha2[1], aw - 1.2, bg));
  }
  // Front leg
  if (j.kn && j.ft) {
    out.push(limb(j.hip[0], j.hip[1], j.kn[0], j.kn[1], lw, fg));
    out.push(limb(j.kn[0], j.kn[1], j.ft[0], j.ft[1], lw - 1, fg));
  }
  // Torso
  out.push(limb(j.hip[0], j.hip[1], j.sh[0], j.sh[1], tw, fg));
  // Subtle shorts/core accent band
  if (opts.hipAccent !== false) {
    out.push(`<circle cx="${j.hip[0]}" cy="${j.hip[1]}" r="${(tw * 0.42).toFixed(1)}" fill="${acc}" opacity="0.45"/>`);
  }
  // Head
  out.push(`<circle cx="${j.head[0]}" cy="${j.head[1]}" r="${hr}" fill="${fg}"/>`);
  // Front arm
  if (j.el && j.ha) {
    out.push(limb(j.sh[0], j.sh[1], j.el[0], j.el[1], aw, fg));
    out.push(limb(j.el[0], j.el[1], j.ha[0], j.ha[1], aw - 1, fg));
  }
  return out.join('');
}

/* ---------- Equipment primitives ---------- */
const eq = {
  floor: (y = 128) => `<line x1="14" y1="${y}" x2="166" y2="${y}" stroke="var(--separator)" stroke-width="2" stroke-linecap="round"/>`,
  mat: (x = 24, w = 132, y = 126) => `<rect x="${x}" y="${y}" width="${w}" height="5" rx="2.5" fill="var(--surface-3)"/>`,
  plate: (x, y, r = 9.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--accent)" stroke="var(--surface)" stroke-width="1.8"/><circle cx="${x}" cy="${y}" r="2.6" fill="var(--surface)"/>`,
  bbEnd: (x, y, r = 10) => `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--accent)" stroke="var(--surface)" stroke-width="1.6"/><circle cx="${x}" cy="${y}" r="3" fill="var(--text)"/>`,
  bbBar: (x1, y1, x2, y2, r = 8.5) => `
    <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--text-secondary)" stroke-width="3.6" stroke-linecap="round"/>
    ${eq.bbEnd(x1 + 12, y1, r)}${eq.bbEnd(x2 - 12, y2, r)}`,
  db: (x, y, r = 4.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--accent)" stroke="var(--surface)" stroke-width="1.2"/>`,
  dbPair: (x, y) => `
    <line x1="${x - 8}" y1="${y}" x2="${x + 8}" y2="${y}" stroke="var(--text-secondary)" stroke-width="3"/>
    <rect x="${x - 10}" y="${y - 5.5}" width="4.5" height="11" rx="1.6" fill="var(--accent)"/>
    <rect x="${x + 5.5}" y="${y - 5.5}" width="4.5" height="11" rx="1.6" fill="var(--accent)"/>`,
  kb: (x, y) => `<path d="M${x-4},${y-4} A4,4 0 0 1 ${x+4},${y-4}" fill="none" stroke="var(--accent)" stroke-width="2.5"/><circle cx="${x}" cy="${y+3}" r="6.5" fill="var(--accent)"/>`,
  flatBench: () => `
    <rect x="44" y="92" width="90" height="7" rx="3" fill="var(--surface-3)" stroke="var(--text-tertiary)" stroke-width="0.8"/>
    <line x1="56" y1="99" x2="56" y2="128" stroke="var(--surface-3)" stroke-width="4.5" stroke-linecap="round"/>
    <line x1="122" y1="99" x2="122" y2="128" stroke="var(--surface-3)" stroke-width="4.5" stroke-linecap="round"/>`,
  inclineBench: () => `
    <line x1="48" y1="100" x2="96" y2="66" stroke="var(--surface-3)" stroke-width="7.5" stroke-linecap="round"/>
    <line x1="94" y1="102" x2="124" y2="102" stroke="var(--surface-3)" stroke-width="7" stroke-linecap="round"/>
    <line x1="62" y1="92" x2="58" y2="128" stroke="var(--surface-3)" stroke-width="4.5" stroke-linecap="round"/>
    <line x1="112" y1="102" x2="114" y2="128" stroke="var(--surface-3)" stroke-width="4.5" stroke-linecap="round"/>`,
  declineBench: () => `
    <line x1="48" y1="86" x2="98" y2="108" stroke="var(--surface-3)" stroke-width="7.5" stroke-linecap="round"/>
    <line x1="98" y1="106" x2="128" y2="96" stroke="var(--surface-3)" stroke-width="7" stroke-linecap="round"/>
    <line x1="64" y1="94" x2="62" y2="128" stroke="var(--surface-3)" stroke-width="4.5" stroke-linecap="round"/>
    <line x1="116" y1="102" x2="116" y2="128" stroke="var(--surface-3)" stroke-width="4.5" stroke-linecap="round"/>`,
  seat: (x = 76, y = 96, backX = 64, backTop = 58) => `
    <line x1="${backX}" y1="${y}" x2="${backX - 6}" y2="${backTop}" stroke="var(--surface-3)" stroke-width="6.5" stroke-linecap="round"/>
    <line x1="${backX}" y1="${y}" x2="${x + 22}" y2="${y}" stroke="var(--surface-3)" stroke-width="6.5" stroke-linecap="round"/>
    <line x1="${x + 2}" y1="${y}" x2="${x + 2}" y2="128" stroke="var(--surface-3)" stroke-width="4.5" stroke-linecap="round"/>`,
  tower: (x = 34, top = 22) => `
    <line x1="${x}" y1="${top}" x2="${x}" y2="128" stroke="var(--surface-3)" stroke-width="5.5" stroke-linecap="round"/>
    <line x1="${x - 10}" y1="128" x2="${x + 12}" y2="128" stroke="var(--surface-3)" stroke-width="4.5" stroke-linecap="round"/>
    <rect x="${x - 11}" y="62" width="12" height="34" rx="2" fill="var(--surface-3)" opacity="0.65"/>`,
  cable: (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--accent)" stroke-width="1.8" stroke-dasharray="3,2"/>`,
  pullupBar: () => `
    <line x1="40" y1="18" x2="140" y2="18" stroke="var(--text-secondary)" stroke-width="4.5" stroke-linecap="round"/>
    <line x1="44" y1="18" x2="44" y2="128" stroke="var(--surface-3)" stroke-width="3" opacity="0.45"/>
    <line x1="136" y1="18" x2="136" y2="128" stroke="var(--surface-3)" stroke-width="3" opacity="0.45"/>`,
  arrow: (x1, y1, x2, y2) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const ang = Math.atan2(dy, dx);
    const hl = 6.5;
    const a1x = x2 - hl * Math.cos(ang - 0.55);
    const a1y = y2 - hl * Math.sin(ang - 0.55);
    const a2x = x2 - hl * Math.cos(ang + 0.55);
    const a2y = y2 - hl * Math.sin(ang + 0.55);
    return `
      <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" opacity="0.88"/>
      <path d="M${a1x.toFixed(1)},${a1y.toFixed(1)} L${x2},${y2} L${a2x.toFixed(1)},${a2y.toFixed(1)}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="0.88"/>`;
  },
  arcArrow: (d, x, y, dx, dy) => {
    const ang = Math.atan2(dy, dx);
    const hl = 6;
    const a1x = x - hl * Math.cos(ang - 0.55);
    const a1y = y - hl * Math.sin(ang - 0.55);
    const a2x = x - hl * Math.cos(ang + 0.55);
    const a2y = y - hl * Math.sin(ang + 0.55);
    return `<path d="${d}" fill="none" stroke="var(--accent)" stroke-width="1.9" stroke-linecap="round" opacity="0.85"/><path d="M${a1x.toFixed(1)},${a1y.toFixed(1)} L${x},${y} L${a2x.toFixed(1)},${a2y.toFixed(1)}" fill="none" stroke="var(--accent)" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>`;
  }
};

/* ---------- 40+ Biomechanical Movement Archetypes ---------- */

const ARCHETYPES = {
  bench_flat_bb: {
    startLabel: 'Stange tief',
    endLabel: 'Hochdrücken',
    start: () => eq.floor() + eq.flatBench() + figure({ head:[58,82], sh:[74,84], hip:[112,85], el:[82,102], ha:[78,79], kn:[134,90], ft:[136,125] }) + eq.plate(78, 76, 10) + eq.arrow(62, 74, 62, 46),
    end:   () => eq.floor() + eq.flatBench() + figure({ head:[58,82], sh:[74,84], hip:[112,85], el:[75,65],  ha:[76,44], kn:[134,90], ft:[136,125] }) + eq.plate(76, 42, 10) + eq.arrow(62, 48, 62, 74)
  },
  bench_incline_bb: {
    startLabel: 'Absenken',
    endLabel: 'Schräg drücken',
    start: () => eq.floor() + eq.inclineBench() + figure({ head:[54,56], sh:[66,68], hip:[98,95], el:[74,88], ha:[70,63], kn:[126,95], ft:[130,125] }) + eq.plate(70, 61, 9.5) + eq.arrow(56, 56, 62, 34),
    end:   () => eq.floor() + eq.inclineBench() + figure({ head:[54,56], sh:[66,68], hip:[98,95], el:[72,50], ha:[76,32], kn:[126,95], ft:[130,125] }) + eq.plate(76, 30, 9.5) + eq.arrow(62, 34, 56, 56)
  },
  bench_decline: {
    startLabel: 'Tief absenken',
    endLabel: 'Nach oben drücken',
    start: () => eq.floor() + eq.declineBench() + figure({ head:[54,96], sh:[70,92], hip:[104,102], el:[76,112], ha:[74,85], kn:[130,90], ft:[134,116] }) + eq.plate(74, 83, 9.5) + eq.arrow(58, 82, 58, 52),
    end:   () => eq.floor() + eq.declineBench() + figure({ head:[54,96], sh:[70,92], hip:[104,102], el:[74,72],  ha:[76,50], kn:[130,90], ft:[134,116] }) + eq.plate(76, 48, 9.5) + eq.arrow(58, 52, 58, 82)
  },
  bench_flat_db: {
    startLabel: 'Dehnung unten',
    endLabel: 'Hoch & zusammen',
    start: () => eq.floor() + eq.flatBench() + figure({ head:[58,82], sh:[74,84], hip:[112,85], el:[84,102], ha:[80,78], kn:[134,90], ft:[136,125], el2:[66,100], ha2:[68,78] }) + eq.db(80,77,4.8) + eq.db(68,77,4.2) + eq.arrow(98, 76, 98, 46),
    end:   () => eq.floor() + eq.flatBench() + figure({ head:[58,82], sh:[74,84], hip:[112,85], el:[75,65],  ha:[76,45], kn:[134,90], ft:[136,125], el2:[71,65],  ha2:[72,45] }) + eq.db(76,44,4.8) + eq.arrow(98, 48, 98, 76)
  },
  bench_incline_db: {
    startLabel: 'Unten halten',
    endLabel: 'Schräg nach oben',
    start: () => eq.floor() + eq.inclineBench() + figure({ head:[54,56], sh:[66,68], hip:[98,95], el:[76,88], ha:[72,62], kn:[126,95], ft:[130,125], el2:[62,84], ha2:[64,62] }) + eq.db(72,61,4.8) + eq.db(64,61,4) + eq.arrow(92, 62, 92, 34),
    end:   () => eq.floor() + eq.inclineBench() + figure({ head:[54,56], sh:[66,68], hip:[98,95], el:[72,50], ha:[76,32], kn:[126,95], ft:[130,125], el2:[68,50], ha2:[72,32] }) + eq.db(76,31,4.8) + eq.arrow(92, 34, 92, 62)
  },
  fly_db: {
    startLabel: 'Arme weit öffnen',
    endLabel: 'Oben zusammenführen',
    start: () => eq.floor() + `<rect x="74" y="68" width="32" height="58" rx="6" fill="var(--surface-3)" opacity="0.55"/>` + figure({ head:[90,60], sh:[90,74], hip:[90,104], el:[54,84], ha:[30,78], el2:[126,84], ha2:[150,78], sh2:[90,74], torsoW:16, hipAccent:false }) + eq.db(30,78,5) + eq.db(150,78,5) + eq.arcArrow('M34,62 Q52,36 74,38', 74, 38, 1, 0) + eq.arcArrow('M146,62 Q128,36 106,38', 106, 38, -1, 0),
    end:   () => eq.floor() + `<rect x="74" y="68" width="32" height="58" rx="6" fill="var(--surface-3)" opacity="0.55"/>` + figure({ head:[90,60], sh:[90,74], hip:[90,104], el:[76,56], ha:[82,36], el2:[104,56], ha2:[98,36], sh2:[90,74], torsoW:16, hipAccent:false }) + eq.db(82,35,5) + eq.db(98,35,5)
  },
  fly_cable: {
    startLabel: 'Öffnen (Dehnung)',
    endLabel: 'Vor Brust kreuzen',
    start: () => eq.floor() + eq.tower(22) + eq.tower(158) + eq.cable(24,42,46,66) + eq.cable(156,42,134,66) + figure({ head:[90,34], sh:[90,50], hip:[90,82], el:[66,58], ha:[46,66], el2:[114,58], ha2:[134,66], sh2:[90,50], kn:[76,104], ft:[74,126], kn2:[104,104], ft2:[106,126], torsoW:16 }) + eq.arrow(48,76,78,80) + eq.arrow(132,76,102,80),
    end:   () => eq.floor() + eq.tower(22) + eq.tower(158) + eq.cable(24,42,84,78) + eq.cable(156,42,96,78) + figure({ head:[90,34], sh:[90,50], hip:[90,82], el:[76,68], ha:[85,78], el2:[104,68], ha2:[95,78], sh2:[90,50], kn:[76,104], ft:[74,126], kn2:[104,104], ft2:[106,126], torsoW:16 })
  },
  pec_deck: {
    startLabel: 'Arme geöffnet',
    endLabel: 'Zusammendrücken',
    start: () => eq.floor() + `<rect x="74" y="48" width="32" height="58" rx="6" fill="var(--surface-3)" opacity="0.55"/>` + figure({ head:[90,36], sh:[90,54], hip:[90,90], el:[50,58], ha:[48,38], el2:[130,58], ha2:[132,38], sh2:[90,54], kn:[76,106], ft:[74,126], kn2:[104,106], ft2:[106,126], torsoW:16 }) + eq.arrow(54,40,78,40) + eq.arrow(126,40,102,40),
    end:   () => eq.floor() + `<rect x="74" y="48" width="32" height="58" rx="6" fill="var(--surface-3)" opacity="0.55"/>` + figure({ head:[90,36], sh:[90,54], hip:[90,90], el:[76,58], ha:[84,40], el2:[104,58], ha2:[96,40], sh2:[90,54], kn:[76,106], ft:[74,126], kn2:[104,106], ft2:[106,126], torsoW:16 })
  },
  dips: {
    startLabel: 'Oben stützen',
    endLabel: 'Tief absenken',
    start: () => eq.floor() + `<line x1="62" y1="68" x2="112" y2="68" stroke="var(--surface-3)" stroke-width="5" stroke-linecap="round"/><line x1="68" y1="68" x2="68" y2="128" stroke="var(--surface-3)" stroke-width="4"/><line x1="106" y1="68" x2="106" y2="128" stroke="var(--surface-3)" stroke-width="4"/>` + figure({ head:[92,28], sh:[88,42], hip:[82,74], el:[88,56], ha:[86,68], kn:[82,98], ft:[74,116] }) + eq.arrow(122,42,122,72),
    end:   () => eq.floor() + `<line x1="62" y1="68" x2="112" y2="68" stroke="var(--surface-3)" stroke-width="5" stroke-linecap="round"/><line x1="68" y1="68" x2="68" y2="128" stroke="var(--surface-3)" stroke-width="4"/><line x1="106" y1="68" x2="106" y2="128" stroke="var(--surface-3)" stroke-width="4"/>` + figure({ head:[104,54], sh:[94,68], hip:[80,96], el:[78,56], ha:[86,68], kn:[84,114], ft:[74,124] }) + eq.arrow(122,72,122,42)
  },
  pushup: {
    startLabel: 'Arme gestreckt',
    endLabel: 'Brust tief',
    start: () => eq.floor() + figure({ head:[136,72], sh:[122,82], hip:[78,96], el:[124,104], ha:[124,124], kn:[50,110], ft:[26,124] }) + eq.arrow(150,74,150,104),
    end:   () => eq.floor() + figure({ head:[138,100], sh:[122,108], hip:[76,112], el:[106,96], ha:[122,124], kn:[48,118], ft:[26,124] }) + eq.arrow(150,104,150,74)
  },
  pullover: {
    startLabel: 'Über Kopf dehnen',
    endLabel: 'Über Brust ziehen',
    start: () => eq.floor() + eq.flatBench() + figure({ head:[62,82], sh:[78,84], hip:[114,85], el:[50,72], ha:[32,68], kn:[134,90], ft:[136,125] }) + eq.db(31,67,5) + eq.arcArrow('M34,54 Q52,32 76,36', 76, 36, 1, 0),
    end:   () => eq.floor() + eq.flatBench() + figure({ head:[62,82], sh:[78,84], hip:[114,85], el:[79,64], ha:[80,44], kn:[134,90], ft:[136,125] }) + eq.db(80,42,5)
  },
  deadlift: {
    startLabel: 'Startposition tief',
    endLabel: 'Hüfte strecken',
    start: () => eq.floor() + figure({ head:[118,56], sh:[104,68], hip:[62,88], el:[104,92], ha:[104,116], kn:[90,102], ft:[78,125] }) + eq.plate(104,116,10.5) + eq.arrow(134,110,134,70),
    end:   () => eq.floor() + figure({ head:[86,28], sh:[86,44], hip:[84,78], el:[90,68], ha:[92,88], kn:[84,102], ft:[82,125] }) + eq.plate(92,88,10.5) + eq.arrow(134,70,134,110)
  },
  pullup: {
    startLabel: 'Aushängen',
    endLabel: 'Hochziehen',
    start: () => eq.floor() + eq.pullupBar() + figure({ head:[90,54], sh:[90,68], hip:[90,98], el:[76,42], ha:[68,19], el2:[104,42], ha2:[112,19], sh2:[90,68], kn:[86,112], ft:[84,124], kn2:[94,112], ft2:[96,124], torsoW:15 }) + eq.arrow(132,74,132,38),
    end:   () => eq.floor() + eq.pullupBar() + figure({ head:[90,26], sh:[90,42], hip:[90,74], el:[66,44], ha:[68,19], el2:[114,44], ha2:[112,19], sh2:[90,42], kn:[86,96], ft:[84,112], kn2:[94,96], ft2:[96,112], torsoW:15 }) + eq.arrow(132,38,132,74)
  },
  lat_pulldown: {
    startLabel: 'Arme gestreckt',
    endLabel: 'Zur Brust ziehen',
    start: () => eq.floor() + eq.tower(90, 14) + eq.seat(84, 98, 108, 66) + `<line x1="68" y1="22" x2="112" y2="22" stroke="var(--text-secondary)" stroke-width="3.5" stroke-linecap="round"/>` + eq.cable(90,14,90,22) + figure({ head:[88,52], sh:[90,66], hip:[90,92], el:[82,42], ha:[78,23], el2:[98,42], ha2:[102,23], sh2:[90,66], kn:[74,98], ft:[70,125] }) + eq.arrow(50,30,50,62),
    end:   () => eq.floor() + eq.tower(90, 14) + eq.seat(84, 98, 108, 66) + eq.cable(90,14,90,58) + `<line x1="68" y1="58" x2="112" y2="58" stroke="var(--text-secondary)" stroke-width="3.5" stroke-linecap="round"/>` + figure({ head:[88,52], sh:[90,66], hip:[90,92], el:[70,68], ha:[78,58], el2:[110,68], ha2:[102,58], sh2:[90,66], kn:[74,98], ft:[70,125] }) + eq.arrow(50,62,50,30)
  },
  row_bent: {
    startLabel: 'Arme lang lassen',
    endLabel: 'Zum Bauch rudern',
    start: () => eq.floor() + figure({ head:[122,48], sh:[108,58], hip:[68,78], el:[106,82], ha:[106,104], kn:[76,102], ft:[72,125] }) + eq.plate(106,104,9.5) + eq.arrow(134,100,134,70),
    end:   () => eq.floor() + figure({ head:[122,48], sh:[108,58], hip:[68,78], el:[88,46],  ha:[92,74],  kn:[76,102], ft:[72,125] }) + eq.plate(92,74,9.5) + eq.arrow(134,70,134,100)
  },
  row_seated: {
    startLabel: 'Vorlehnen / Dehnung',
    endLabel: 'Zur Taille ziehen',
    start: () => eq.floor() + eq.tower(26, 40) + `<rect x="74" y="96" width="60" height="7" rx="3" fill="var(--surface-3)"/>` + eq.cable(26,84,84,84) + figure({ head:[84,48], sh:[88,62], hip:[104,92], el:[88,78], ha:[84,84], kn:[74,96], ft:[50,104] }) + eq.arrow(62,64,96,64),
    end:   () => eq.floor() + eq.tower(26, 40) + `<rect x="74" y="96" width="60" height="7" rx="3" fill="var(--surface-3)"/>` + eq.cable(26,84,108,82) + figure({ head:[116,44], sh:[112,58], hip:[104,92], el:[126,76], ha:[108,82], kn:[74,96], ft:[50,104] }) + eq.arrow(96,64,62,64)
  },
  facepull_cable: {
    startLabel: 'Arme gestreckt',
    endLabel: 'Zur Stirn ziehen',
    start: () => eq.floor() + eq.tower(28, 28) + eq.cable(28,44,86,44) + figure({ head:[116,32], sh:[112,48], hip:[106,82], el:[98,46], ha:[86,44], kn:[104,104], ft:[96,125], kn2:[114,104], ft2:[122,125] }) + eq.arrow(72,26,102,26),
    end:   () => eq.floor() + eq.tower(28, 28) + eq.cable(28,44,104,34) + figure({ head:[116,32], sh:[112,48], hip:[106,82], el:[124,42], ha:[104,34], kn:[104,104], ft:[96,125], kn2:[114,104], ft2:[122,125] }) + eq.arrow(102,26,72,26)
  },
  hyperextension: {
    startLabel: 'Oberkörper tief',
    endLabel: 'Rücken strecken',
    start: () => eq.floor() + `<line x1="78" y1="88" x2="128" y2="126" stroke="var(--surface-3)" stroke-width="5"/>` + figure({ head:[116,102], sh:[106,90], hip:[78,78], el:[116,108], ha:[112,96], kn:[56,100], ft:[36,122] }) + eq.arcArrow('M124,96 Q128,72 110,56', 110, 56, -1, -1),
    end:   () => eq.floor() + `<line x1="78" y1="88" x2="128" y2="126" stroke="var(--surface-3)" stroke-width="5"/>` + figure({ head:[122,52], sh:[110,60], hip:[78,78], el:[120,66], ha:[118,54], kn:[56,100], ft:[36,122] })
  },
  shrug: {
    startLabel: 'Schultern tief',
    endLabel: 'Hochziehen',
    start: () => eq.floor() + figure({ head:[90,34], sh:[90,52], hip:[90,86], el:[66,76], ha:[64,96], el2:[114,76], ha2:[116,96], sh2:[90,52], kn:[80,106], ft:[78,126], kn2:[100,106], ft2:[102,126], torsoW:16 }) + eq.db(64,98,5) + eq.db(116,98,5) + eq.arrow(136,68,136,42),
    end:   () => eq.floor() + figure({ head:[90,34], sh:[90,42], hip:[90,86], el:[66,64], ha:[64,84], el2:[114,64], ha2:[116,84], sh2:[90,42], kn:[80,106], ft:[78,126], kn2:[100,106], ft2:[102,126], torsoW:16 }) + eq.db(64,86,5) + eq.db(116,86,5) + eq.arrow(136,42,136,68)
  },
  ohp_stand: {
    startLabel: 'Auf Schulterhöhe',
    endLabel: 'Über Kopf drücken',
    start: () => eq.floor() + figure({ head:[90,40], sh:[90,56], hip:[90,88], el:[82,70], ha:[88,52], kn:[88,108], ft:[86,126], kn2:[94,108], ft2:[96,126] }) + eq.plate(92,50,9.5) + eq.arrow(122,52,122,22),
    end:   () => eq.floor() + figure({ head:[90,40], sh:[90,56], hip:[90,88], el:[90,38], ha:[90,22], kn:[88,108], ft:[86,126], kn2:[94,108], ft2:[96,126] }) + eq.plate(90,20,9.5) + eq.arrow(122,22,122,52)
  },
  ohp_seat: {
    startLabel: 'Schulterhöhe',
    endLabel: 'Über Kopf strecken',
    start: () => eq.floor() + eq.seat(82, 96, 70, 54) + figure({ head:[80,44], sh:[80,58], hip:[82,90], el:[68,70], ha:[72,54], el2:[92,70], ha2:[88,54], sh2:[80,58], kn:[106,96], ft:[110,125] }) + eq.db(72,52,4.5) + eq.db(88,52,4.5) + eq.arrow(124,54,124,22),
    end:   () => eq.floor() + eq.seat(82, 96, 70, 54) + figure({ head:[80,44], sh:[80,58], hip:[82,90], el:[76,40], ha:[78,24], el2:[84,40], ha2:[82,24], sh2:[80,58], kn:[106,96], ft:[110,125] }) + eq.db(80,22,4.8) + eq.arrow(124,22,124,54)
  },
  lateral_raise: {
    startLabel: 'Arme unten',
    endLabel: 'Seitlich anheben',
    start: () => eq.floor() + figure({ head:[90,34], sh:[90,50], hip:[90,82], el:[68,74], ha:[64,96], el2:[112,74], ha2:[116,96], sh2:[90,50], kn:[80,104], ft:[78,126], kn2:[100,104], ft2:[102,126], torsoW:16 }) + eq.db(64,98,4.8) + eq.db(116,98,4.8) + eq.arcArrow('M54,88 Q42,68 44,50', 44, 50, 0, -1) + eq.arcArrow('M126,88 Q138,68 136,50', 136, 50, 0, -1),
    end:   () => eq.floor() + figure({ head:[90,34], sh:[90,50], hip:[90,82], el:[60,52], ha:[36,52], el2:[120,52], ha2:[144,52], sh2:[90,50], kn:[80,104], ft:[78,126], kn2:[100,104], ft2:[102,126], torsoW:16 }) + eq.db(34,52,4.8) + eq.db(146,52,4.8)
  },
  front_raise: {
    startLabel: 'Vor Körper tief',
    endLabel: 'Auf Schulterhöhe',
    start: () => eq.floor() + figure({ head:[82,34], sh:[82,50], hip:[82,82], el:[88,72], ha:[92,94], kn:[82,104], ft:[80,126] }) + eq.db(92,96,5) + eq.arcArrow('M102,90 Q124,78 126,54', 126, 54, 0, -1),
    end:   () => eq.floor() + figure({ head:[82,34], sh:[82,50], hip:[82,82], el:[104,50], ha:[126,50], kn:[82,104], ft:[80,126] }) + eq.db(128,50,5)
  },
  curl_stand: {
    startLabel: 'Arme gestreckt',
    endLabel: 'Hochbeugen (Curl)',
    start: () => eq.floor() + figure({ head:[84,32], sh:[84,48], hip:[84,82], el:[86,70], ha:[90,94], kn:[84,104], ft:[82,126] }) + eq.db(90,96,5) + eq.arcArrow('M102,92 Q122,74 106,52', 106, 52, -1, -1),
    end:   () => eq.floor() + figure({ head:[84,32], sh:[84,48], hip:[84,82], el:[86,72], ha:[102,52], kn:[84,104], ft:[82,126] }) + eq.db(104,50,5)
  },
  curl_seat: {
    startLabel: 'Unten dehnen',
    endLabel: 'Oben anspannen',
    start: () => eq.floor() + eq.seat(76, 94, 62, 54) + figure({ head:[74,40], sh:[74,56], hip:[78,88], el:[76,78], ha:[80,102], kn:[106,94], ft:[110,125] }) + eq.db(80,104,4.8) + eq.arcArrow('M92,102 Q112,82 98,58', 98, 58, -1, -1),
    end:   () => eq.floor() + eq.seat(76, 94, 62, 54) + figure({ head:[74,40], sh:[74,56], hip:[78,88], el:[78,78], ha:[94,58], kn:[106,94], ft:[110,125] }) + eq.db(96,56,4.8)
  },
  tricep_pushdown: {
    startLabel: 'Ellenbogen gebeugt',
    endLabel: 'Voll strecken',
    start: () => eq.floor() + eq.tower(36, 22) + eq.cable(36,28,74,58) + figure({ head:[98,32], sh:[98,48], hip:[96,82], el:[92,70], ha:[74,58], kn:[96,104], ft:[92,126] }) + eq.arrow(58,56,58,92),
    end:   () => eq.floor() + eq.tower(36, 22) + eq.cable(36,28,84,96) + figure({ head:[98,32], sh:[98,48], hip:[96,82], el:[92,72], ha:[84,96], kn:[96,104], ft:[92,126] }) + eq.arrow(58,92,58,56)
  },
  tricep_overhead: {
    startLabel: 'Hinter Kopf tief',
    endLabel: 'Nach oben strecken',
    start: () => eq.floor() + figure({ head:[86,42], sh:[86,56], hip:[86,88], el:[84,36], ha:[70,48], kn:[86,108], ft:[84,126] }) + eq.db(69,50,5) + eq.arrow(112,50,112,20),
    end:   () => eq.floor() + figure({ head:[86,42], sh:[86,56], hip:[86,88], el:[86,38], ha:[88,20], kn:[86,108], ft:[84,126] }) + eq.db(88,18,5) + eq.arrow(112,20,112,50)
  },
  tricep_kickback: {
    startLabel: 'Gebeugt starten',
    endLabel: 'Nach hinten strecken',
    start: () => eq.floor() + figure({ head:[116,56], sh:[102,64], hip:[68,80], el:[82,66], ha:[92,86], kn:[74,104], ft:[70,126] }) + eq.db(92,88,4.6) + eq.arcArrow('M86,92 Q66,94 56,74', 56, 74, -1, -1),
    end:   () => eq.floor() + figure({ head:[116,56], sh:[102,64], hip:[68,80], el:[82,66], ha:[60,68], kn:[74,104], ft:[70,126] }) + eq.db(58,68,4.6)
  },
  squat: {
    startLabel: 'Aufrecht stehen',
    endLabel: 'Tief beugen',
    start: () => eq.floor() + figure({ head:[88,28], sh:[86,44], hip:[84,78], el:[80,62], ha:[88,46], kn:[88,102], ft:[86,126] }) + eq.plate(82,42,10) + eq.arrow(132,46,132,82),
    end:   () => eq.floor() + figure({ head:[104,54], sh:[92,66], hip:[64,96], el:[84,82], ha:[94,68], kn:[98,94], ft:[84,126] }) + eq.plate(88,64,10) + eq.arrow(132,82,132,46)
  },
  leg_press: {
    startLabel: 'Knie gebeugt',
    endLabel: 'Beine strecken',
    start: () => eq.floor() + `<line x1="42" y1="78" x2="72" y2="112" stroke="var(--surface-3)" stroke-width="7" stroke-linecap="round"/><line x1="112" y1="36" x2="142" y2="66" stroke="var(--surface-3)" stroke-width="7" stroke-linecap="round"/>` + figure({ head:[44,68], sh:[56,82], hip:[76,104], el:[70,96], ha:[76,108], kn:[96,76], ft:[122,52] }) + eq.arrow(110,48,136,24),
    end:   () => eq.floor() + `<line x1="42" y1="78" x2="72" y2="112" stroke="var(--surface-3)" stroke-width="7" stroke-linecap="round"/><line x1="126" y1="22" x2="156" y2="52" stroke="var(--surface-3)" stroke-width="7" stroke-linecap="round"/>` + figure({ head:[44,68], sh:[56,82], hip:[76,104], el:[70,96], ha:[76,108], kn:[110,70], ft:[138,40] }) + eq.arrow(136,24,110,48)
  },
  leg_ext: {
    startLabel: 'Knie angewinkelt',
    endLabel: 'Beine strecken',
    start: () => eq.floor() + eq.seat(76, 92, 60, 52) + figure({ head:[68,38], sh:[68,54], hip:[78,86], el:[74,78], ha:[88,88], kn:[106,88], ft:[104,118] }) + `<circle cx="106" cy="116" r="5" fill="var(--accent)"/>` + eq.arcArrow('M114,114 Q134,112 138,94', 138, 94, 0, -1),
    end:   () => eq.floor() + eq.seat(76, 92, 60, 52) + figure({ head:[68,38], sh:[68,54], hip:[78,86], el:[74,78], ha:[88,88], kn:[108,86], ft:[138,88] }) + `<circle cx="136" cy="90" r="5" fill="var(--accent)"/>`
  },
  lunge: {
    startLabel: 'Schritt starten',
    endLabel: 'Tief absenken',
    start: () => eq.floor() + figure({ head:[90,30], sh:[90,46], hip:[88,78], el:[84,70], ha:[84,88], kn:[104,98], ft:[112,126], kn2:[72,102], ft2:[62,126] }) + eq.db(84,90,4.5) + eq.arrow(136,48,136,80),
    end:   () => eq.floor() + figure({ head:[90,48], sh:[90,64], hip:[86,94], el:[84,84], ha:[84,102], kn:[116,96], ft:[118,126], kn2:[66,120], ft2:[42,122] }) + eq.db(84,104,4.5) + eq.arrow(136,80,136,48)
  },
  hip_thrust: {
    startLabel: 'Becken tief',
    endLabel: 'Hüfte hochdrücken',
    start: () => eq.floor() + `<rect x="34" y="88" width="26" height="40" rx="4" fill="var(--surface-3)"/>` + figure({ head:[44,72], sh:[58,84], hip:[86,112], el:[74,98], ha:[84,108], kn:[116,90], ft:[124,126] }) + eq.plate(86,108,8.5) + eq.arrow(102,100,102,74),
    end:   () => eq.floor() + `<rect x="34" y="88" width="26" height="40" rx="4" fill="var(--surface-3)"/>` + figure({ head:[44,72], sh:[58,84], hip:[94,84], el:[76,84], ha:[92,84], kn:[126,84], ft:[128,126] }) + eq.plate(94,80,8.5) + eq.arrow(102,74,102,100)
  },
  leg_curl: {
    startLabel: 'Beine lang',
    endLabel: 'Fersen anziehen',
    start: () => eq.floor() + eq.flatBench() + figure({ head:[48,78], sh:[60,84], hip:[92,84], el:[48,88], ha:[44,98], kn:[124,84], ft:[148,86] }) + `<circle cx="146" cy="84" r="5" fill="var(--accent)"/>` + eq.arcArrow('M148,74 Q146,52 126,48', 126, 48, -1, 0),
    end:   () => eq.floor() + eq.flatBench() + figure({ head:[48,78], sh:[60,84], hip:[92,84], el:[48,88], ha:[44,98], kn:[122,84], ft:[112,52] }) + `<circle cx="114" cy="52" r="5" fill="var(--accent)"/>`
  },
  calf_raise: {
    startLabel: 'Ferse tief',
    endLabel: 'Auf Zehenspitzen',
    start: () => eq.floor() + `<rect x="74" y="122" width="32" height="6" rx="2" fill="var(--surface-3)"/>` + figure({ head:[90,32], sh:[90,48], hip:[90,80], el:[84,70], ha:[84,92], kn:[90,104], ft:[90,126] }) + eq.arrow(124,78,124,48),
    end:   () => eq.floor() + `<rect x="74" y="122" width="32" height="6" rx="2" fill="var(--surface-3)"/>` + figure({ head:[90,22], sh:[90,38], hip:[90,70], el:[84,60], ha:[84,82], kn:[90,94], ft:[92,118] }) + eq.arrow(124,48,124,78)
  },
  crunch: {
    startLabel: 'Flach liegen',
    endLabel: 'Oberkörper einrollen',
    start: () => eq.floor() + eq.mat() + figure({ head:[46,114], sh:[62,118], hip:[96,120], el:[56,102], ha:[50,106], kn:[120,92], ft:[134,124] }) + eq.arcArrow('M48,96 Q60,74 82,76', 82, 76, 1, 0),
    end:   () => eq.floor() + eq.mat() + figure({ head:[74,84], sh:[78,96], hip:[96,120], el:[88,84], ha:[82,78], kn:[120,92], ft:[134,124] })
  },
  leg_raise: {
    startLabel: 'Beine hängen',
    endLabel: 'Beine anheben',
    start: () => eq.floor() + eq.pullupBar() + figure({ head:[80,38], sh:[80,52], hip:[80,82], el:[80,34], ha:[80,19], kn:[80,104], ft:[80,122] }) + eq.arcArrow('M94,116 Q124,106 124,80', 124, 80, 0, -1),
    end:   () => eq.floor() + eq.pullupBar() + figure({ head:[80,38], sh:[80,52], hip:[80,82], el:[80,34], ha:[80,19], kn:[104,80], ft:[124,78] })
  },
  plank: {
    startLabel: 'Position aufbauen',
    endLabel: 'Spannung halten',
    start: () => eq.floor() + eq.mat() + figure({ head:[136,88], sh:[122,98], hip:[78,104], el:[120,122], ha:[136,122], kn:[50,112], ft:[26,124] }) + eq.arrow(78,86,78,96),
    end:   () => eq.floor() + eq.mat() + figure({ head:[136,88], sh:[122,98], hip:[78,102], el:[120,122], ha:[136,122], kn:[50,110], ft:[26,124] }) + `<circle cx="78" cy="102" r="10" fill="none" stroke="var(--accent)" stroke-width="1.8" stroke-dasharray="3,2"/>`
  },
  cardio_run: {
    startLabel: 'Schritt A',
    endLabel: 'Schritt B',
    start: () => eq.floor() + `<line x1="44" y1="126" x2="128" y2="126" stroke="var(--surface-3)" stroke-width="6" stroke-linecap="round"/><line x1="124" y1="126" x2="132" y2="74" stroke="var(--surface-3)" stroke-width="5" stroke-linecap="round"/>` + figure({ head:[96,34], sh:[90,48], hip:[84,78], el:[104,58], ha:[114,48], kn:[104,96], ft:[114,120], kn2:[66,98], ft2:[54,116], el2:[74,60], ha2:[66,70] }),
    end:   () => eq.floor() + `<line x1="44" y1="126" x2="128" y2="126" stroke="var(--surface-3)" stroke-width="6" stroke-linecap="round"/><line x1="124" y1="126" x2="132" y2="74" stroke="var(--surface-3)" stroke-width="5" stroke-linecap="round"/>` + figure({ head:[96,34], sh:[90,48], hip:[84,78], el:[74,60], ha:[66,70], kn:[66,98], ft:[54,116], kn2:[104,96], ft2:[114,120], el2:[104,58], ha2:[114,48] })
  },
  cardio_bike: {
    startLabel: 'Tritt rechts',
    endLabel: 'Tritt links',
    start: () => eq.floor() + `<circle cx="96" cy="108" r="16" fill="none" stroke="var(--surface-3)" stroke-width="3.5"/><line x1="112" y1="108" x2="124" y2="66" stroke="var(--surface-3)" stroke-width="4.5" stroke-linecap="round"/>` + figure({ head:[96,42], sh:[86,54], hip:[70,78], el:[102,58], ha:[118,64], kn:[96,86], ft:[96,120] }),
    end:   () => eq.floor() + `<circle cx="96" cy="108" r="16" fill="none" stroke="var(--surface-3)" stroke-width="3.5"/><line x1="112" y1="108" x2="124" y2="66" stroke="var(--surface-3)" stroke-width="4.5" stroke-linecap="round"/>` + figure({ head:[96,42], sh:[86,54], hip:[70,78], el:[102,58], ha:[118,64], kn:[90,78], ft:[96,94] })
  },
  cardio_row: {
    startLabel: 'Nach vorn greifen',
    endLabel: 'Kraftvoll ziehen',
    start: () => eq.floor() + `<line x1="36" y1="114" x2="144" y2="114" stroke="var(--surface-3)" stroke-width="5" stroke-linecap="round"/>` + eq.cable(46,78,86,78) + figure({ head:[82,50], sh:[84,64], hip:[104,98], el:[82,74], ha:[72,78], kn:[76,84], ft:[52,110] }),
    end:   () => eq.floor() + `<line x1="36" y1="114" x2="144" y2="114" stroke="var(--surface-3)" stroke-width="5" stroke-linecap="round"/>` + eq.cable(46,78,108,76) + figure({ head:[122,50], sh:[114,64], hip:[96,98], el:[124,78], ha:[108,76], kn:[74,98], ft:[52,110] })
  },
  stretch: {
    startLabel: 'Ausgangsposition',
    endLabel: 'Dehnung halten',
    start: () => eq.floor() + eq.mat() + figure({ head:[90,34], sh:[90,50], hip:[90,82], el:[86,72], ha:[88,92], kn:[88,104], ft:[86,126] }) + eq.arcArrow('M102,56 Q128,68 122,100', 122, 100, 0, 1),
    end:   () => eq.floor() + eq.mat() + figure({ head:[116,74], sh:[106,78], hip:[76,82], el:[114,96], ha:[106,118], kn:[80,104], ft:[82,126] }) + `<circle cx="92" cy="80" r="10" fill="none" stroke="var(--accent)" stroke-width="1.8" stroke-dasharray="3,2"/>`
  }
};

/**
 * Deterministically maps any built-in OR custom exercise to the best
 * 2-frame biomechanical illustration archetype.
 */
export function resolveExerciseMotion(ex = {}) {
  const id = (ex.id || '').toLowerCase();
  const txt = `${ex.name || ''} ${ex.en || ''}`.toLowerCase();
  const eqp = (ex.equipment || '').toLowerCase();
  const reg = (ex.region || '').toLowerCase();

  const has = (re) => re.test(txt);

  // Mobility / Stretching
  if (ex.category === 'Stretching' || reg === 'mobility') return ARCHETYPES.stretch;

  // Cardio
  if (ex.category === 'Cardio' || reg === 'cardio') {
    if (has(/rad|bike|ergometer|cycling|spin/)) return ARCHETYPES.cardio_bike;
    if (has(/ruderger|rowing|skierg/)) return ARCHETYPES.cardio_row;
    return ARCHETYPES.cardio_run;
  }

  // Chest
  if (has(/pec deck|butterfly/) && !has(/reverse/)) return ARCHETYPES.pec_deck;
  if (has(/fliegende|fly|crossover/) && has(/kabel|cable/)) return ARCHETYPES.fly_cable;
  if (has(/fliegende|fly/)) return ARCHETYPES.fly_db;
  if (has(/überzug|pullover/)) return ARCHETYPES.pullover;
  if (has(/dip/)) return ARCHETYPES.dips;
  if (has(/liegestütz|push-up|pushup/) && !has(/pike/)) return ARCHETYPES.pushup;
  if (has(/negativ|decline/)) return ARCHETYPES.bench_decline;
  if (has(/schräg|incline/) && has(/bank|brust|press/)) {
    return eqp.includes('kurz') ? ARCHETYPES.bench_incline_db : ARCHETYPES.bench_incline_bb;
  }
  if (has(/bankdrücken|bench|brustpresse|chest press/) && !has(/eng|close/)) {
    return eqp.includes('kurz') ? ARCHETYPES.bench_flat_db : ARCHETYPES.bench_flat_bb;
  }

  // Back
  if (has(/klimmzug|klimmzüge|pull-up|chin-up/)) return ARCHETYPES.pullup;
  if (has(/latzug|pulldown/) && !has(/straight/)) return ARCHETYPES.lat_pulldown;
  if (has(/straight-arm/)) return ARCHETYPES.tricep_pushdown;
  if (has(/face pull|reverse pec|reverse butterfly|rear delt/)) return ARCHETYPES.facepull_cable;
  if (has(/hyperext|rückenstrecker|back extension/)) return ARCHETYPES.hyperextension;
  if (has(/shrug/)) return ARCHETYPES.shrug;
  if (has(/kreuzheben|deadlift|rdl|rack pull|good morning|kettlebell swing/)) return ARCHETYPES.deadlift;
  if (has(/sitzendes kabelrudern|seated cable row|rudermaschine|high row/)) return ARCHETYPES.row_seated;
  if (has(/rudern|row/)) return ARCHETYPES.row_bent;

  // Shoulders
  if (has(/seitheben|lateral raise/)) return ARCHETYPES.lateral_raise;
  if (has(/frontheben|front raise/)) return ARCHETYPES.front_raise;
  if (has(/schulterdrücken|schulterpresse|overhead press|arnold press|landmine press|pike push/)) {
    return has(/sitz|seated|maschine|arnold/) ? ARCHETYPES.ohp_seat : ARCHETYPES.ohp_stand;
  }
  if (has(/aufrechtes rudern|upright row/)) return ARCHETYPES.row_bent;

  // Arms
  if (has(/kickback/) && reg === 'trizeps') return ARCHETYPES.tricep_kickback;
  if (has(/überkopf|overhead/) && reg === 'trizeps') return ARCHETYPES.tricep_overhead;
  if (has(/stirndrücken|skullcrusher|jm press/)) return ARCHETYPES.bench_flat_bb;
  if (has(/trizepsdrücken|pushdown|trizeps-maschine|tricep extension/)) return ARCHETYPES.tricep_pushdown;
  if (has(/enges bankdrücken|close-grip/)) return ARCHETYPES.bench_flat_bb;
  if (has(/diamant|diamond/)) return ARCHETYPES.pushup;
  if (has(/scott|preacher|konzentration|concentration|spider/)) return ARCHETYPES.curl_seat;
  if (has(/curl/)) return ARCHETYPES.curl_stand;
  if (has(/dead hang/)) return ARCHETYPES.pullup;
  if (has(/farmer/)) return ARCHETYPES.shrug;

  // Legs
  if (has(/beinpresse|leg press/)) return ARCHETYPES.leg_press;
  if (has(/beinstrecker|leg extension/)) return ARCHETYPES.leg_ext;
  if (has(/beinbeuger|leg curl|nordic/)) return ARCHETYPES.leg_curl;
  if (has(/hip thrust|glute bridge/)) return ARCHETYPES.hip_thrust;
  if (has(/ausfallschritt|lunge|split squat|step-up/)) return ARCHETYPES.lunge;
  if (has(/wadenheben|calf/)) return ARCHETYPES.calf_raise;
  if (has(/kniebeuge|squat|wall sit|wandsitzen/)) return ARCHETYPES.squat;
  if (has(/glute kickback|abduktor|adduktor/)) return ARCHETYPES.lunge;

  // Core
  if (has(/plank|seitstütz|hollow|ab wheel|mountain climber/)) return ARCHETYPES.plank;
  if (has(/beinheben|knieheben|leg raise|knee raise/)) return ARCHETYPES.leg_raise;
  if (has(/crunch|sit-up|v-up|dead bug|russian/)) return ARCHETYPES.crunch;
  if (has(/woodchop|pallof/)) return ARCHETYPES.fly_cable;

  // Region fallback for arbitrary custom exercises
  if (id.startsWith('ch_') || reg === 'brust') return eqp.includes('kabel') ? ARCHETYPES.fly_cable : ARCHETYPES.bench_flat_bb;
  if (id.startsWith('bk_') || reg === 'rücken') return eqp.includes('kabel') ? ARCHETYPES.lat_pulldown : ARCHETYPES.row_bent;
  if (id.startsWith('sh_') || reg === 'schultern') return ARCHETYPES.ohp_seat;
  if (id.startsWith('bi_') || reg === 'bizeps') return ARCHETYPES.curl_stand;
  if (id.startsWith('tr_') || reg === 'trizeps') return ARCHETYPES.tricep_pushdown;
  if (id.startsWith('lg_') || reg === 'beine') return ARCHETYPES.squat;
  if (id.startsWith('ab_') || reg === 'bauch') return ARCHETYPES.crunch;
  if (id.startsWith('fa_') || reg === 'unterarme') return ARCHETYPES.curl_seat;

  return ARCHETYPES.bench_flat_bb;
}

export function renderFrameSVG(ex, frame = 2) {
  const m = resolveExerciseMotion(ex);
  const inner = frame === 1 ? m.start() : m.end();
  return `<svg viewBox="0 0 180 142" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
}

export function renderExerciseThumbSVG(ex) {
  const m = resolveExerciseMotion(ex);
  return `<svg viewBox="0 0 180 142" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${m.end()}</svg>`;
}

/**
 * Renders the 2-image Execution Preview card ("1 · Startposition" & "2 · Endposition")
 * with optional user-uploaded photos (photoStart / photoEnd / legacy photo)
 * and a play/pause animation loop. Returns cleanup() to clear interval.
 */
export function renderExerciseExecutionCard(container, ex) {
  const motion = resolveExerciseMotion(ex);
  const photo1 = ex.photoStart || ex.photo || null;
  const photo2 = ex.photoEnd || null;

  let playing = false;
  let activeFrame = 1;
  let timer = null;

  const frameContent = (num) => {
    const customImg = num === 1 ? photo1 : photo2;
    if (customImg) {
      return `<img src="${customImg}" alt="${escapeHtml(ex.name)} – Bild ${num}">`;
    }
    return renderFrameSVG(ex, num);
  };

  container.innerHTML = `
    <div class="exec-frames-grid">
      <div class="exec-frame-box" data-frame="1">
        <div class="exec-frame-media">${frameContent(1)}</div>
        <div class="exec-frame-label"><strong>1. Start</strong> · ${escapeHtml(motion.startLabel)}</div>
      </div>
      <div class="exec-frame-box" data-frame="2">
        <div class="exec-frame-media">${frameContent(2)}</div>
        <div class="exec-frame-label"><strong>2. Ausführung</strong> · ${escapeHtml(motion.endLabel)}</div>
      </div>
    </div>
    <div id="exec-anim-stage" class="exec-anim-stage hidden"></div>
    <div style="display:flex;justify-content:center;margin-top:8px;">
      <button type="button" class="btn btn-soft btn-sm" id="exec-play-btn">${icons.play} Bewegung animieren</button>
    </div>
  `;

  const playBtn = container.querySelector('#exec-play-btn');
  const stage = container.querySelector('#exec-anim-stage');
  const box1 = container.querySelector('[data-frame="1"]');
  const box2 = container.querySelector('[data-frame="2"]');

  const syncVisual = () => {
    box1.classList.toggle('playing-active', playing && activeFrame === 1);
    box2.classList.toggle('playing-active', playing && activeFrame === 2);
    if (playing) {
      stage.classList.remove('hidden');
      stage.innerHTML = `
        <div class="exec-frame-media">${frameContent(activeFrame)}</div>
        <div class="exec-frame-label"><strong>${activeFrame === 1 ? '1. Start' : '2. Ausführung'}</strong> · ${escapeHtml(activeFrame === 1 ? motion.startLabel : motion.endLabel)}</div>
      `;
    } else {
      stage.classList.add('hidden');
    }
  };

  const stop = () => {
    playing = false;
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    playBtn.innerHTML = `${icons.play} Bewegung animieren`;
    syncVisual();
  };

  playBtn.addEventListener('click', () => {
    if (playing) {
      stop();
    } else {
      playing = true;
      activeFrame = 1;
      playBtn.textContent = '⏸ Animation stoppen';
      syncVisual();
      timer = setInterval(() => {
        activeFrame = activeFrame === 1 ? 2 : 1;
        syncVisual();
      }, 1050);
    }
  });

  return stop;
}
