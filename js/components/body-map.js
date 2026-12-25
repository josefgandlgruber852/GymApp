/* =========================================================
   LiftBook – Anatomical SVG Body Map Component
   Supports 3 modes: 'exercise', 'picker', 'heatmap'
   ========================================================= */

import { MUSCLES } from '../data/exercises-seed.js';

function cls(id, { mode, primary, secondary, heatmap }) {
  const parts = ['muscle-part'];
  if (mode === 'picker') parts.push('interactive');
  if (mode === 'exercise' || mode === 'picker') {
    if (primary.has(id)) parts.push('primary');
    else if (secondary.has(id)) parts.push('secondary');
  } else if (mode === 'heatmap') {
    const val = heatmap[id] || 0;
    if (val > 0.72) parts.push('heat-4');
    else if (val > 0.45) parts.push('heat-3');
    else if (val > 0.2) parts.push('heat-2');
    else if (val > 0.01) parts.push('heat-1');
  }
  return parts.join(' ');
}

function frontSVG(opts) {
  const c = (id) => cls(id, opts);
  const t = (id) => MUSCLES[id]?.label || id;
  return `
  <svg viewBox="0 0 160 320" xmlns="http://www.w3.org/2000/svg" aria-label="Vorderseite Muskelkarte">
    <!-- Base Silhouette -->
    <g fill="var(--body-silhouette)" stroke="var(--muscle-stroke)" stroke-width="1">
      <circle cx="80" cy="28" r="17"/>
      <rect x="71" y="43" width="18" height="16" rx="6"/>
      <path d="M52 62 C52 56 64 53 80 53 C96 53 108 56 108 62 L114 96 L104 166 L56 166 L46 96 Z"/>
      <path d="M56 166 L78 166 L73 292 L58 292 L50 220 Z"/>
      <path d="M82 166 L104 166 L110 220 L102 292 L87 292 Z"/>
      <path d="M46 66 L31 116 L24 162 L35 165 L45 122 L54 88 Z"/>
      <path d="M114 66 L129 116 L136 162 L125 165 L115 122 L106 88 Z"/>
    </g>

    <!-- Traps (upper collar) -->
    <path data-muscle="traps" class="${c('traps')}" d="M62 54 L71 48 L71 58 L54 62 Z M98 54 L89 48 L89 58 L106 62 Z"><title>${t('traps')}</title></path>

    <!-- Chest -->
    <path data-muscle="chest" class="${c('chest')}" d="M55 69 C62 64 78 65 78.5 74 L78.5 97 C68 99 56 96 53 86 Z"><title>${t('chest')}</title></path>
    <path data-muscle="chest" class="${c('chest')}" d="M105 69 C98 64 82 65 81.5 74 L81.5 97 C92 99 104 96 107 86 Z"><title>${t('chest')}</title></path>

    <!-- Front Delts -->
    <path data-muscle="front_delts" class="${c('front_delts')}" d="M54 66 C45 66 42 78 46 88 L54 84 Z"><title>${t('front_delts')}</title></path>
    <path data-muscle="front_delts" class="${c('front_delts')}" d="M106 66 C115 66 118 78 114 88 L106 84 Z"><title>${t('front_delts')}</title></path>

    <!-- Side Delts -->
    <path data-muscle="side_delts" class="${c('side_delts')}" d="M46 66 C39 69 36 80 39 90 L46 88 Z"><title>${t('side_delts')}</title></path>
    <path data-muscle="side_delts" class="${c('side_delts')}" d="M114 66 C121 69 124 80 121 90 L114 88 Z"><title>${t('side_delts')}</title></path>

    <!-- Biceps -->
    <path data-muscle="biceps" class="${c('biceps')}" d="M39 92 L48 90 L44 123 L33 121 Z"><title>${t('biceps')}</title></path>
    <path data-muscle="biceps" class="${c('biceps')}" d="M121 92 L112 90 L116 123 L127 121 Z"><title>${t('biceps')}</title></path>

    <!-- Forearms -->
    <path data-muscle="forearms" class="${c('forearms')}" d="M32 125 L43 126 L36 163 L25 161 Z"><title>${t('forearms')}</title></path>
    <path data-muscle="forearms" class="${c('forearms')}" d="M128 125 L117 126 L124 163 L135 161 Z"><title>${t('forearms')}</title></path>

    <!-- Abs (6-pack blocks) -->
    <g data-muscle="abs" class="${c('abs')}">
      <rect x="69" y="101" width="10" height="14" rx="3"/>
      <rect x="81" y="101" width="10" height="14" rx="3"/>
      <rect x="69" y="117" width="10" height="14" rx="3"/>
      <rect x="81" y="117" width="10" height="14" rx="3"/>
      <rect x="70" y="133" width="9" height="14" rx="3"/>
      <rect x="81" y="133" width="9" height="14" rx="3"/>
      <rect x="71" y="149" width="18" height="14" rx="5"/>
      <title>${t('abs')}</title>
    </g>

    <!-- Obliques -->
    <path data-muscle="obliques" class="${c('obliques')}" d="M55 99 L67 101 L67 156 L58 152 Z"><title>${t('obliques')}</title></path>
    <path data-muscle="obliques" class="${c('obliques')}" d="M105 99 L93 101 L93 156 L102 152 Z"><title>${t('obliques')}</title></path>

    <!-- Adductors -->
    <path data-muscle="adductors" class="${c('adductors')}" d="M71 168 L78 168 L76 218 L69 208 Z"><title>${t('adductors')}</title></path>
    <path data-muscle="adductors" class="${c('adductors')}" d="M89 168 L82 168 L84 218 L91 208 Z"><title>${t('adductors')}</title></path>

    <!-- Quads -->
    <path data-muscle="quads" class="${c('quads')}" d="M56 168 L70 168 L72 224 L59 228 L52 200 Z"><title>${t('quads')}</title></path>
    <path data-muscle="quads" class="${c('quads')}" d="M104 168 L90 168 L88 224 L101 228 L108 200 Z"><title>${t('quads')}</title></path>

    <!-- Calves (front side view) -->
    <path data-muscle="calves" class="${c('calves')}" d="M58 238 L71 238 L68 286 L60 286 Z"><title>${t('calves')}</title></path>
    <path data-muscle="calves" class="${c('calves')}" d="M89 238 L102 238 L100 286 L92 286 Z"><title>${t('calves')}</title></path>

    <!-- Hands & Feet accents -->
    <circle cx="29" cy="171" r="6" fill="var(--body-silhouette)"/>
    <circle cx="131" cy="171" r="6" fill="var(--body-silhouette)"/>
    <ellipse cx="64" cy="300" rx="10" ry="6" fill="var(--body-silhouette)"/>
    <ellipse cx="96" cy="300" rx="10" ry="6" fill="var(--body-silhouette)"/>
  </svg>`;
}

function backSVG(opts) {
  const c = (id) => cls(id, opts);
  const t = (id) => MUSCLES[id]?.label || id;
  return `
  <svg viewBox="0 0 160 320" xmlns="http://www.w3.org/2000/svg" aria-label="Rückseite Muskelkarte">
    <!-- Base Silhouette -->
    <g fill="var(--body-silhouette)" stroke="var(--muscle-stroke)" stroke-width="1">
      <circle cx="80" cy="28" r="17"/>
      <rect x="71" y="43" width="18" height="16" rx="6"/>
      <path d="M52 62 C52 56 64 53 80 53 C96 53 108 56 108 62 L114 96 L104 166 L56 166 L46 96 Z"/>
      <path d="M56 166 L78 166 L73 292 L58 292 L50 220 Z"/>
      <path d="M82 166 L104 166 L110 220 L102 292 L87 292 Z"/>
      <path d="M46 66 L31 116 L24 162 L35 165 L45 122 L54 88 Z"/>
      <path d="M114 66 L129 116 L136 162 L125 165 L115 122 L106 88 Z"/>
    </g>

    <!-- Traps -->
    <path data-muscle="traps" class="${c('traps')}" d="M70 48 L90 48 L104 66 L80 86 L56 66 Z"><title>${t('traps')}</title></path>

    <!-- Rear Delts -->
    <path data-muscle="rear_delts" class="${c('rear_delts')}" d="M54 66 C45 66 42 78 46 88 L56 84 Z"><title>${t('rear_delts')}</title></path>
    <path data-muscle="rear_delts" class="${c('rear_delts')}" d="M106 66 C115 66 118 78 114 88 L104 84 Z"><title>${t('rear_delts')}</title></path>

    <!-- Side Delts -->
    <path data-muscle="side_delts" class="${c('side_delts')}" d="M46 66 C39 69 36 80 39 90 L46 88 Z"><title>${t('side_delts')}</title></path>
    <path data-muscle="side_delts" class="${c('side_delts')}" d="M114 66 C121 69 124 80 121 90 L114 88 Z"><title>${t('side_delts')}</title></path>

    <!-- Upper Back (Rhomboids/Mid-Back) -->
    <path data-muscle="upper_back" class="${c('upper_back')}" d="M58 72 L79 88 L79 114 L60 106 Z"><title>${t('upper_back')}</title></path>
    <path data-muscle="upper_back" class="${c('upper_back')}" d="M102 72 L81 88 L81 114 L100 106 Z"><title>${t('upper_back')}</title></path>

    <!-- Lats -->
    <path data-muscle="lats" class="${c('lats')}" d="M53 88 L60 106 L74 128 L66 144 L55 130 Z"><title>${t('lats')}</title></path>
    <path data-muscle="lats" class="${c('lats')}" d="M107 88 L100 106 L86 128 L94 144 L105 130 Z"><title>${t('lats')}</title></path>

    <!-- Lower Back -->
    <path data-muscle="lower_back" class="${c('lower_back')}" d="M68 118 L92 118 L95 150 L65 150 Z"><title>${t('lower_back')}</title></path>

    <!-- Triceps -->
    <path data-muscle="triceps" class="${c('triceps')}" d="M39 92 L48 90 L44 123 L33 121 Z"><title>${t('triceps')}</title></path>
    <path data-muscle="triceps" class="${c('triceps')}" d="M121 92 L112 90 L116 123 L127 121 Z"><title>${t('triceps')}</title></path>

    <!-- Forearms -->
    <path data-muscle="forearms" class="${c('forearms')}" d="M32 125 L43 126 L36 163 L25 161 Z"><title>${t('forearms')}</title></path>
    <path data-muscle="forearms" class="${c('forearms')}" d="M128 125 L117 126 L124 163 L135 161 Z"><title>${t('forearms')}</title></path>

    <!-- Glutes -->
    <path data-muscle="glutes" class="${c('glutes')}" d="M56 151 L79 151 L79 180 C68 184 56 180 54 168 Z"><title>${t('glutes')}</title></path>
    <path data-muscle="glutes" class="${c('glutes')}" d="M104 151 L81 151 L81 180 C92 184 104 180 106 168 Z"><title>${t('glutes')}</title></path>

    <!-- Hamstrings -->
    <path data-muscle="hamstrings" class="${c('hamstrings')}" d="M56 182 L77 183 L74 228 L57 228 Z"><title>${t('hamstrings')}</title></path>
    <path data-muscle="hamstrings" class="${c('hamstrings')}" d="M83 183 L104 182 L103 228 L86 228 Z"><title>${t('hamstrings')}</title></path>

    <!-- Calves -->
    <path data-muscle="calves" class="${c('calves')}" d="M56 236 L73 236 L70 286 L59 286 Z"><title>${t('calves')}</title></path>
    <path data-muscle="calves" class="${c('calves')}" d="M87 236 L104 236 L101 286 L90 286 Z"><title>${t('calves')}</title></path>

    <!-- Hands & Feet -->
    <circle cx="29" cy="171" r="6" fill="var(--body-silhouette)"/>
    <circle cx="131" cy="171" r="6" fill="var(--body-silhouette)"/>
    <ellipse cx="64" cy="300" rx="10" ry="6" fill="var(--body-silhouette)"/>
    <ellipse cx="96" cy="300" rx="10" ry="6" fill="var(--body-silhouette)"/>
  </svg>`;
}

/**
 * Renders the front & back anatomical body map into a DOM container.
 * In `picker` mode, clicking any muscle toggles: off → primary → secondary → off.
 */
export function renderBodyMap(container, {
  mode = 'exercise',
  primaryMuscles = [],
  secondaryMuscles = [],
  heatmap = {},
  showLegend = true,
  onToggle = null
} = {}) {
  const opts = {
    mode,
    primary: new Set(primaryMuscles),
    secondary: new Set(secondaryMuscles),
    heatmap
  };

  let legendHtml = '';
  if (showLegend) {
    if (mode === 'heatmap') {
      legendHtml = `
        <div class="bodymap-legend">
          <span><i class="legend-dot" style="background:var(--muscle-idle)"></i>0</span>
          <span><i class="legend-dot" style="background:var(--heat-1)"></i>Niedrig</span>
          <span><i class="legend-dot" style="background:var(--heat-2)"></i>Mittel</span>
          <span><i class="legend-dot" style="background:var(--heat-3)"></i>Hoch</span>
          <span><i class="legend-dot" style="background:var(--heat-4)"></i>Max</span>
        </div>`;
    } else {
      legendHtml = `
        <div class="bodymap-legend">
          <span><i class="legend-dot" style="background:var(--accent)"></i>Primär</span>
          <span><i class="legend-dot" style="background:var(--secondary-muscle)"></i>Sekundär</span>
          ${mode === 'picker' ? '<span>Tippen zum Umschalten</span>' : ''}
        </div>`;
    }
  }

  container.innerHTML = `
    <div class="bodymap-wrap">
      <div class="bodymap-side">${frontSVG(opts)}<div class="bodymap-caption">Vorderseite</div></div>
      <div class="bodymap-side">${backSVG(opts)}<div class="bodymap-caption">Rückseite</div></div>
    </div>
    ${legendHtml}
  `;

  if (mode === 'picker' && typeof onToggle === 'function') {
    container.querySelectorAll('[data-muscle]').forEach((el) => {
      el.addEventListener('click', () => {
        onToggle(el.getAttribute('data-muscle'));
      });
    });
  }
}
