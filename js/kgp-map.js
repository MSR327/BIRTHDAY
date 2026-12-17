/* ============================================================================
   kgp-map.js — Full-Screen 3D Vector + Pixel-RPG IIT KGP Treasure Hunt Map
   Powered by MapLibre GL JS + OpenFreeMap vector tiles (adapted from
   naze-pixel-light/dark styles) + existing bday-escape puzzle & UI engine.
   ========================================================================== */
(function () {
  'use strict';
  const CFG = window.KGP_MAP;
  const UI = window.UI;
  const Sfx = window.Sfx;
  const qs = new URLSearchParams(location.search);

  const SAVE_KEY = CFG.saveKey || 'kgp-map-v2';
  if (qs.has('reset')) localStorage.removeItem(SAVE_KEY);

  let state = { step: 0, theme: 'light', filter: 'all' };
  let streetMode = false;
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (saved && typeof saved.step === 'number') state = Object.assign(state, saved);
  } catch (_) {}

  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  /* ---------- Build Custom Pixel-RPG MapLibre Style (OpenFreeMap) ---------- */
  function buildStyle(mode) {
    const dark = mode === 'dark';
    const c = dark
      ? {
          bg: '#0E1626',
          water: '#1B3A5C',
          wood: '#244A34',
          grass: '#2D583C',
          park: '#2A5A3E',
          pitch: '#356E4B',
          res: '#151F33',
          path: '#354157',
          minor: '#3E4C66',
          sec: '#4E5F7E',
          prim: '#5E7296',
          rail: '#8D99AE',
          bldg: '#26334D',
          bldgTop: '#334466',
          text: '#D6E2F2',
          halo: 'rgba(10,16,30,0.9)',
        }
      : {
          bg: '#E8EFD9',
          water: '#63B7E6',
          wood: '#88C472',
          grass: '#A9D686',
          park: '#96CE78',
          pitch: '#7EC468',
          res: '#E3DEC8',
          path: '#CBC5A8',
          minor: '#FFFFFF',
          sec: '#F9E79F',
          prim: '#F4CE6A',
          rail: '#7A7F8A',
          bldg: '#D8CBB8',
          bldgTop: '#C9B9A2',
          text: '#2B3E50',
          halo: 'rgba(255,255,255,0.9)',
        };

    const ring = window.KGP_BOUNDARY || [[87.293, 22.306], [87.329, 22.306], [87.329, 22.324], [87.293, 22.324], [87.293, 22.306]];
    const worldRing = [[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]];

    return {
      version: 8,
      name: dark ? 'KGP Pixel Night' : 'KGP Pixel Day',
      glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
      light: {
        anchor: 'viewport',
        color: dark ? '#b8c7ff' : '#fff5dc',
        intensity: dark ? 0.35 : 0.48,
        position: [1.3, 210, 35],
      },
      sources: {
        openmaptiles: {
          type: 'vector',
          url: 'https://tiles.openfreemap.org/planet',
        },
        'kgp-mask': {
          type: 'geojson',
          data: {
            type: 'Feature',
            geometry: {
              type: 'Polygon',
              coordinates: [worldRing, ring],
            },
          },
        },
        'kgp-outline': {
          type: 'geojson',
          data: {
            type: 'Feature',
            geometry: {
              type: 'LineString',
              coordinates: ring,
            },
          },
        },
      },
      layers: [
        { id: 'background', type: 'background', paint: { 'background-color': c.bg } },
        {
          id: 'landcover-biomes',
          type: 'fill',
          source: 'openmaptiles',
          'source-layer': 'landcover',
          paint: {
            'fill-color': [
              'match', ['get', 'class'],
              'wood', c.wood,
              'grass', c.grass,
              'wetland', c.wood,
              'farmland', '#E5D68C',
              'sand', '#F1E2A4',
              'rgba(0,0,0,0)',
            ],
          },
        },
        {
          id: 'landuse-areas',
          type: 'fill',
          source: 'openmaptiles',
          'source-layer': 'landuse',
          paint: {
            'fill-color': [
              'match', ['get', 'class'],
              'park', c.park,
              'pitch', c.pitch,
              'sports_centre', c.pitch,
              'stadium', c.pitch,
              'residential', c.res,
              'school', c.res,
              'university', c.res,
              'rgba(0,0,0,0)',
            ],
            'fill-opacity': 0.55,
          },
        },
        {
          id: 'water',
          type: 'fill',
          source: 'openmaptiles',
          'source-layer': 'water',
          paint: { 'fill-color': c.water },
        },
        {
          id: 'waterway',
          type: 'line',
          source: 'openmaptiles',
          'source-layer': 'waterway',
          paint: { 'line-color': c.water, 'line-width': 2 },
        },
        {
          id: 'road-path',
          type: 'line',
          source: 'openmaptiles',
          'source-layer': 'transportation',
          filter: ['match', ['get', 'class'], ['path', 'pedestrian', 'footway', 'track'], true, false],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': c.path, 'line-width': ['interpolate', ['linear'], ['zoom'], 13, 0.8, 18, 2.5] },
        },
        {
          id: 'road-minor',
          type: 'line',
          source: 'openmaptiles',
          'source-layer': 'transportation',
          filter: ['match', ['get', 'class'], ['minor', 'service', 'residential'], true, false],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': c.minor, 'line-width': ['interpolate', ['linear'], ['zoom'], 13, 1.5, 18, 5] },
        },
        {
          id: 'road-secondary',
          type: 'line',
          source: 'openmaptiles',
          'source-layer': 'transportation',
          filter: ['match', ['get', 'class'], ['secondary', 'tertiary'], true, false],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': c.sec, 'line-width': ['interpolate', ['linear'], ['zoom'], 13, 2.5, 18, 8] },
        },
        {
          id: 'road-primary',
          type: 'line',
          source: 'openmaptiles',
          'source-layer': 'transportation',
          filter: ['match', ['get', 'class'], ['trunk', 'primary'], true, false],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': c.prim, 'line-width': ['interpolate', ['linear'], ['zoom'], 13, 3.5, 18, 10] },
        },
        {
          id: 'railway',
          type: 'line',
          source: 'openmaptiles',
          'source-layer': 'transportation',
          filter: ['==', ['get', 'class'], 'rail'],
          paint: { 'line-color': c.rail, 'line-width': 2.2, 'line-dasharray': [3, 2] },
        },
        {
          id: 'street-overlay-glow',
          type: 'line',
          source: 'openmaptiles',
          'source-layer': 'transportation',
          filter: ['match', ['get', 'class'], ['trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service', 'residential', 'path', 'pedestrian', 'footway'], true, false],
          layout: {
            'line-cap': 'round',
            'line-join': 'round',
            visibility: streetMode ? 'visible' : 'none',
          },
          paint: {
            'line-color': '#38bdf8',
            'line-width': ['interpolate', ['linear'], ['zoom'], 13, 5, 18, 14],
            'line-opacity': 0.32,
          },
        },
        {
          id: 'street-overlay',
          type: 'line',
          source: 'openmaptiles',
          'source-layer': 'transportation',
          filter: ['match', ['get', 'class'], ['trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service', 'residential', 'path', 'pedestrian', 'footway'], true, false],
          layout: {
            'line-cap': 'round',
            'line-join': 'round',
            visibility: streetMode ? 'visible' : 'none',
          },
          paint: {
            'line-color': '#0ea5e9',
            'line-width': ['interpolate', ['linear'], ['zoom'], 13, 2.2, 18, 5.5],
            'line-opacity': 0.92,
          },
        },
        {
          id: 'buildings-shadow',
          type: 'fill',
          source: 'openmaptiles',
          'source-layer': 'building',
          minzoom: 13.5,
          paint: {
            'fill-color': dark ? 'rgba(0,0,0,0.45)' : 'rgba(43,27,58,0.16)',
            'fill-translate': [3, 3],
          },
        },
        {
          id: 'buildings-outline',
          type: 'line',
          source: 'openmaptiles',
          'source-layer': 'building',
          minzoom: 14,
          paint: {
            'line-color': dark ? '#11182b' : '#4a3556',
            'line-width': ['interpolate', ['linear'], ['zoom'], 14, 0.7, 18, 1.8],
          },
        },
        {
          id: 'buildings-3d',
          type: 'fill-extrusion',
          source: 'openmaptiles',
          'source-layer': 'building',
          minzoom: 13.5,
          paint: {
            'fill-extrusion-color': dark
              ? [
                  'step',
                  ['coalesce', ['get', 'render_height'], 8],
                  '#2d3b59',
                  7, '#3b4d73',
                  11, '#4c4070',
                  15, '#6b3e6e',
                  20, '#9e4770',
                ]
              : [
                  'step',
                  ['coalesce', ['get', 'render_height'], 8],
                  '#f4d6b0',
                  7, '#f6b89e',
                  11, '#f29ca3',
                  15, '#9ec5e6',
                  20, '#e87a5d',
                ],
            'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 8],
            'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
            'fill-extrusion-vertical-gradient': true,
            'fill-extrusion-opacity': 0.94,
          },
        },
        {
          id: 'buildings-roof',
          type: 'fill-extrusion',
          source: 'openmaptiles',
          'source-layer': 'building',
          minzoom: 15,
          paint: {
            'fill-extrusion-color': dark ? '#7e6bc4' : '#fff6e8',
            'fill-extrusion-base': ['max', 0, ['-', ['coalesce', ['get', 'render_height'], 8], 0.6]],
            'fill-extrusion-height': ['+', ['coalesce', ['get', 'render_height'], 8], 0.4],
            'fill-extrusion-opacity': 0.72,
          },
        },
        {
          id: 'road-labels',
          type: 'symbol',
          source: 'openmaptiles',
          'source-layer': 'transportation_name',
          minzoom: 14.5,
          layout: {
            'text-field': '{name}',
            'text-font': ['Noto Sans Regular'],
            'text-size': 10,
            'symbol-placement': 'line',
          },
          paint: { 'text-color': c.text, 'text-halo-color': c.halo, 'text-halo-width': 1.5 },
        },
        {
          id: 'kgp-outside-mask',
          type: 'fill',
          source: 'kgp-mask',
          paint: {
            'fill-color': dark ? '#090f1a' : '#dce6cc',
            'fill-opacity': 1,
          },
        },
        {
          id: 'kgp-border',
          type: 'line',
          source: 'kgp-outline',
          paint: {
            'line-color': dark ? '#ff85b3' : '#2b1b3a',
            'line-width': 3,
            'line-dasharray': [4, 2],
          },
        },
      ],
    };
  }

  /* ---------- Crisp 16x16 Pixel-Art SVG Icons per Category ---------- */
  const ICONS = {
    tower: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M6 1h4v2h1v4h2v7H3V7h2V3h1V1zm1 3v2h2V4H7zm-2 5v3h2V9H5zm4 0v3h2V9H9z"/></svg>',
    book: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M2 3h5l1 1 1-1h5v10H9l-1 1-1-1H2V3zm2 2v6h3V5H4zm5 0v6h3V5H9z"/></svg>',
    scroll: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M3 2h10v2h1v8h-2v2H2v-2h1V2zm2 3v2h6V5H5zm0 4v2h5V9H5z"/></svg>',
    food: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M2 8h12v1c0 3-2.5 5-6 5s-6-2-6-5V8zm2-2h8v1H4V6zm2-3h1v2H6V3zm3 0h1v2H9V3z"/></svg>',
    coffee: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M3 6h8v5c0 2-1.5 3-4 3s-4-1-4-3V6zm8 1h2v3h-2V7zM5 2h1v3H5V2zm3 0h1v3H8V2z"/></svg>',
    shop: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M2 3h12l1 4H1l1-4zm1 5h10v6H3V8zm3 2v3h4v-3H6z"/></svg>',
    stage: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M2 3h12v2H2V3zm1 3h10v6H3V6zm-1 6h12v2H2v-2z"/></svg>',
    museum: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M8 1L1 5v1h14V5L8 1zM3 7v5h2V7H3zm4 0v5h2V7H7zm4 0v5h2V7h-2zM1 13h14v2H1v-2z"/></svg>',
    gate: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M2 3h12v3h-2v8h-2V8H6v6H4V6H2V3z"/></svg>',
    trophy: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M4 2h8v4c0 2-1.5 3.5-3 3.9V12h3v2H4v-2h3V9.9C5.5 9.5 4 8 4 6V2zM2 3h2v3H2V3zm10 0h2v3h-2V3z"/></svg>',
    star: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M8 1l2 4.5L15 6l-3.6 3.5.9 5L8 12l-4.3 2.5.9-5L1 6l5-.5L8 1z"/></svg>',
    home: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M8 2L1 8h2v6h4v-4h2v4h4V8h2L8 2z"/></svg>',
    hospital: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M6 2h4v4h4v4h-4v4H6v-4H2V6h4V2z"/></svg>',
    train: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M4 2h8c1 0 2 1 2 2v7c0 1-1 2-2 2l1 2h-2l-1-2H6l-1 2H3l1-2c-1 0-2-1-2-2V4c0-1 1-2 2-2zm1 3v3h6V5H5z"/></svg>',
  };

  const CAT_COLORS = {
    academic: '#3b82f6',
    food: '#f97316',
    hangout: '#ec4899',
    hall: '#8b5cf6',
  };

  /* ---------- Initialize MapLibre GL Map ---------- */
  const map = new maplibregl.Map({
    container: 'kgp-map',
    style: buildStyle(state.theme),
    center: CFG.center,
    zoom: CFG.zoom,
    pitch: CFG.pitch,
    bearing: CFG.bearing,
    minZoom: 14.2,
    maxBounds: [[87.291, 22.304], [87.331, 22.326]],
    attributionControl: true,
  });

  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');

  /* ---------- Couple Avatar Marker (Tsuki & Srishu Pixel Sprites) ---------- */
  const avatarEl = document.createElement('div');
  avatarEl.className = 'couple-avatar';
  const spriteCanvas = document.createElement('canvas');
  spriteCanvas.width = 64;
  spriteCanvas.height = 40;
  spriteCanvas.className = 'avatar-sprites';
  const sctx = spriteCanvas.getContext('2d');
  sctx.imageSmoothingEnabled = false;

  const pillEl = document.createElement('span');
  pillEl.className = 'av-pill';
  pillEl.textContent = 'TSUKI ♥ SRISHU';
  avatarEl.append(spriteCanvas, pillEl);

  const startLm = CFG.landmarks.find((l) => l.id === 'puri_gate') || CFG.landmarks[0];
  let avatarPos = [startLm.lon, startLm.lat];
  const avatarMarker = new maplibregl.Marker({ element: avatarEl, anchor: 'bottom', offset: [0, -14] })
    .setLngLat(avatarPos)
    .addTo(map);

  const chars = window.Sprites ? window.Sprites.buildCharacters() : null;
  let walkAnimId = null;
  let walkFrame = 0;
  let idleBeat = 0;

  function drawCuteGlasses(xOff, eyeY) {
    // Thin 1px-rim glasses on 2x canvas so cute eyes & rosy cheeks stay clearly visible
    sctx.fillStyle = 'rgba(43, 27, 58, 0.55)';
    // Left lens rim (at 2x: eye is at x+6..7, y..y+1)
    sctx.fillRect(xOff + 4, eyeY - 1, 6, 1);
    sctx.fillRect(xOff + 4, eyeY + 3, 6, 1);
    sctx.fillRect(xOff + 3, eyeY, 1, 3);
    sctx.fillRect(xOff + 10, eyeY, 1, 3);
    // Bridge
    sctx.fillRect(xOff + 11, eyeY + 1, 2, 1);
    // Right lens rim
    sctx.fillRect(xOff + 14, eyeY - 1, 6, 1);
    sctx.fillRect(xOff + 14, eyeY + 3, 6, 1);
    sctx.fillRect(xOff + 13, eyeY, 1, 3);
    sctx.fillRect(xOff + 20, eyeY, 1, 3);
    // Tiny lens glint
    sctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    sctx.fillRect(xOff + 5, eyeY, 1, 1);
    sctx.fillRect(xOff + 15, eyeY, 1, 1);
  }

  function renderCoupleSprite(walking) {
    sctx.clearRect(0, 0, 64, 40);
    if (!chars) return;
    const herPose = walking ? (walkFrame % 2 === 0 ? chars.her.run1 : chars.her.run2) : chars.her.stand;
    const bob = walking && walkFrame % 2 === 1 ? -2 : 0;
    // Draw 12x16 sprites at 2x (24x32)
    sctx.drawImage(herPose, 2, 6 + bob, 24, 32);
    sctx.drawImage(chars.him, 36, 6, 24, 32);
    // Cute thin-rimmed glasses aligned over eyes
    drawCuteGlasses(2, 14 + bob);
    drawCuteGlasses(36, 12);
    // Cute bouncing pixel heart between Tsuki & Srishu
    const hb = walking ? 0 : (idleBeat % 2 === 0 ? 0 : -1);
    sctx.fillStyle = '#ff4f8b';
    sctx.fillRect(29, 4 + hb, 2, 2);
    sctx.fillRect(33, 4 + hb, 2, 2);
    sctx.fillRect(29, 6 + hb, 6, 2);
    sctx.fillRect(31, 8 + hb, 2, 2);
  }
  renderCoupleSprite(false);
  setInterval(() => {
    if (!walkAnimId) {
      idleBeat++;
      renderCoupleSprite(false);
    }
  }, 550);

  function walkAvatarTo(targetPos, durationMs) {
    if (walkAnimId) cancelAnimationFrame(walkAnimId);
    const from = [avatarPos[0], avatarPos[1]];
    const start = performance.now();
    const dur = durationMs || 650;
    let lastStep = 0;

    function tick(now) {
      const t = Math.min(1, (now - start) / dur);
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      avatarPos = [
        from[0] + (targetPos[0] - from[0]) * ease,
        from[1] + (targetPos[1] - from[1]) * ease,
      ];
      avatarMarker.setLngLat(avatarPos);
      if (now - lastStep > 110) {
        walkFrame++;
        renderCoupleSprite(t < 1);
        lastStep = now;
      }
      if (t < 1) {
        walkAnimId = requestAnimationFrame(tick);
      } else {
        walkAnimId = null;
        renderCoupleSprite(false);
      }
    }
    walkAnimId = requestAnimationFrame(tick);
  }

  /* ---------- Landmark Markers ---------- */
  const markers = new Map();

  function createMarkers() {
    markers.forEach((m) => m.marker.remove());
    markers.clear();

    const total = CFG.hunt.length;
    const activeTargetId = state.step < total ? CFG.hunt[state.step].landmarkId : null;
    const finaleReady = state.step >= total;

    for (const lm of CFG.landmarks) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `kgp-pin cat-${lm.category}`;
      el.setAttribute('aria-label', lm.name);

      const solvedIdx = CFG.hunt.findIndex((h) => h.landmarkId === lm.id);
      const isSolved = solvedIdx !== -1 && solvedIdx < state.step;
      const isFinale = finaleReady && lm.id === CFG.finale.landmarkId;
      const isTargetTest = qs.has('test') && lm.id === activeTargetId;

      if (isSolved) el.classList.add('is-solved');
      if (isFinale) el.classList.add('is-finale');
      if (isTargetTest) el.classList.add('is-test-target');

      const badge = isSolved
        ? '<span class="pin-badge ok">✓</span>'
        : isFinale
        ? '<span class="pin-badge gold">X</span>'
        : isTargetTest
        ? '<span class="pin-badge test">!</span>'
        : '';

      el.innerHTML = `
        <span class="pin-label">${badge ? badge + ' ' : ''}${lm.short}</span>
      `;

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        handleTap(lm);
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([lm.lon, lm.lat])
        .addTo(map);

      markers.set(lm.id, { marker, el, lm });
    }
    applyFilter();
  }

  function applyFilter() {
    const z = map.getZoom();
    document.getElementById('kgp-map').classList.toggle('zoomed-out', z < 15.2);
  }

  map.on('zoom', applyFilter);

  /* ---------- HUD & Drawer ---------- */
  const clueEl = document.getElementById('hunt-clue');
  const stepBadgeEl = document.getElementById('hunt-step-badge');
  const digitsEl = document.getElementById('hunt-digits');
  const drawerEl = document.getElementById('spots-drawer');
  const spotsListEl = document.getElementById('spots-list');

  function updateHud() {
    const total = CFG.hunt.length;
    if (state.step < total) {
      stepBadgeEl.textContent = `STOP ${state.step + 1} OF ${total}`;
      clueEl.textContent = CFG.hunt[state.step].clue;
    } else {
      stepBadgeEl.textContent = 'TREASURE UNLOCKED ♥';
      clueEl.textContent = CFG.finale.clue;
    }

    digitsEl.innerHTML = '';
    for (let i = 0; i < total; i++) {
      const box = document.createElement('span');
      const solved = i < state.step;
      box.className = 'vault-digit' + (solved ? ' solved' : '');
      box.textContent = solved ? CFG.hunt[i].digit : '?';
      digitsEl.appendChild(box);
    }
  }

  function renderSpotsDrawer() {
    spotsListEl.innerHTML = '';
    for (const lm of CFG.landmarks) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'spot-item';
      btn.innerHTML = `<span class="spot-dot" style="background:${CAT_COLORS[lm.category]}"></span><span>${lm.name}</span>`;
      btn.addEventListener('click', () => {
        drawerEl.classList.remove('open');
        map.flyTo({ center: [lm.lon, lm.lat], zoom: 17, pitch: 48, duration: 900 });
        handleTap(lm);
      });
      spotsListEl.appendChild(btn);
    }
  }

  /* ---------- Landmark Tap & Treasure Hunt Logic ---------- */
  function unlockedDigitsArray() {
    return CFG.hunt.map((h, i) => (i < state.step ? h.digit : null));
  }

  function handleTap(lm) {
    if (!lm || UI.isOpen()) return;
    walkAvatarTo([lm.lon, lm.lat], 700);
    map.flyTo({
      center: [lm.lon, lm.lat],
      zoom: streetMode ? 18.4 : Math.max(map.getZoom(), 16.4),
      pitch: streetMode ? 72 : map.getPitch(),
      duration: 750,
    });
    if (Sfx && Sfx.step) Sfx.step();

    const total = CFG.hunt.length;

    // 1. Finale
    if (state.step >= total && lm.id === CFG.finale.landmarkId) {
      const digits = CFG.hunt.map((h) => h.digit);
      UI.finale(CFG.finale, digits);
      return;
    }

    // 2. Active Hunt Target
    if (state.step < total && lm.id === CFG.hunt[state.step].landmarkId) {
      const stepIdx = state.step;
      const stepCfg = CFG.hunt[stepIdx];
      if (Sfx && Sfx.block) Sfx.block();
      UI.message([stepCfg.memoryCaption], () => {
        let wasSolved = false;
        UI.puzzle(stepCfg.puzzle, {
          label: `🔑 ${lm.name}`,
          onSolved() {
            wasSolved = true;
            state.step = stepIdx + 1;
            save();
            updateHud();
            createMarkers();
          },
          onClose() {
            if (!wasSolved) return;
            UI.digit({
              digit: stepCfg.digit,
              index: stepIdx,
              digits: unlockedDigitsArray(),
              text: state.step < total
                ? 'Next clue is ready on your map!'
                : 'All 4 digits unlocked! Tap the golden X on Scholars\' Avenue ♥',
              last: state.step >= total,
              onNext() {},
            });
          },
        });
      }, { title: `📍 ${lm.name}` });
      return;
    }

    // 3. Banter / Bonus Quiz Exploration
    const lines = lm.banter && lm.banter.length ? lm.banter : [`You visited ${lm.name}!`];
    if (lm.quiz) {
      const line = lines[Math.floor(Math.random() * lines.length)];
      UI.message([line], () => {
        UI.puzzle(lm.quiz, {
          label: `💬 ${lm.name}`,
          onSolved() {},
          onClose() {},
        });
      }, { title: `📍 ${lm.name}` });
      return;
    }
    const line = lines[Math.floor(Math.random() * lines.length)];
    UI.message([line], null, { title: `📍 ${lm.name}` });
  }

  /* ---------- Controls Wiring ---------- */

  const themeBtn = document.getElementById('btn-theme');
  function syncThemeBtn() {
    themeBtn.textContent = state.theme === 'dark' ? '☀️ DAY' : '🌙 NIGHT';
    document.body.classList.toggle('theme-dark', state.theme === 'dark');
  }
  syncThemeBtn();
  themeBtn.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    save();
    syncThemeBtn();
    map.setStyle(buildStyle(state.theme));
  });

  /* ---------- Street View Walk Mode (Click any road like Google Street View) ---------- */
  const streetBtn = document.getElementById('btn-street');
  const streetPad = document.getElementById('street-pad');

  function updateStreetLayer() {
    const vis = streetMode ? 'visible' : 'none';
    if (map.getLayer('street-overlay')) map.setLayoutProperty('street-overlay', 'visibility', vis);
    if (map.getLayer('street-overlay-glow')) map.setLayoutProperty('street-overlay-glow', 'visibility', vis);
  }

  function roadBearingAt(point, lngLat) {
    // Compute bearing along the clicked road LineString so the camera faces down the street
    const feats = map.queryRenderedFeatures(
      [[point.x - 10, point.y - 10], [point.x + 10, point.y + 10]],
      { layers: ['street-overlay', 'road-primary', 'road-secondary', 'road-minor', 'road-path'].filter((id) => map.getLayer(id)) }
    );
    if (!feats.length) return null;
    const geom = feats[0].geometry;
    const coords = geom.type === 'LineString' ? geom.coordinates : geom.type === 'MultiLineString' ? geom.coordinates[0] : null;
    if (!coords || coords.length < 2) return null;

    // Find closest segment on the road
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < coords.length - 1; i++) {
      const mx = (coords[i][0] + coords[i + 1][0]) / 2;
      const my = (coords[i][1] + coords[i + 1][1]) / 2;
      const d = (mx - lngLat.lng) ** 2 + (my - lngLat.lat) ** 2;
      if (d < bestDist) { bestDist = d; bestIdx = i; }
    }
    const [lon1, lat1] = coords[bestIdx];
    const [lon2, lat2] = coords[bestIdx + 1];
    const rad = Math.PI / 180;
    const y = Math.sin((lon2 - lon1) * rad) * Math.cos(lat2 * rad);
    const x = Math.cos(lat1 * rad) * Math.sin(lat2 * rad) - Math.sin(lat1 * rad) * Math.cos(lat2 * rad) * Math.cos((lon2 - lon1) * rad);
    return ((Math.atan2(y, x) / rad) + 360) % 360;
  }

  function dropOnStreet(lngLat, bearing) {
    walkAvatarTo([lngLat.lng, lngLat.lat], 550);
    map.flyTo({
      center: [lngLat.lng, lngLat.lat],
      zoom: 19.1,
      pitch: 78,
      bearing: bearing != null ? bearing : map.getBearing(),
      duration: 700,
    });
    if (Sfx && Sfx.step) Sfx.step();
  }

  function setStreetMode(on) {
    streetMode = on;
    streetBtn.classList.toggle('active', on);
    streetBtn.textContent = on ? '✕ EXIT STREET' : '🚶 STREET';
    streetPad.classList.toggle('active', on);
    updateStreetLayer();
    if (on) {
      map.flyTo({ center: avatarPos, zoom: 18.8, pitch: 76, duration: 800 });
      if (UI.toast) UI.toast('Click any blue road to jump into Street View!', 2800);
    } else {
      map.flyTo({ center: avatarPos, zoom: CFG.zoom, pitch: CFG.pitch, bearing: CFG.bearing, duration: 800 });
    }
  }

  streetBtn.addEventListener('click', () => setStreetMode(!streetMode));

  // Hover cursor & click-on-road Street View navigation
  const roadLayers = ['street-overlay', 'road-primary', 'road-secondary', 'road-minor', 'road-path'];
  map.on('mousemove', (e) => {
    if (!streetMode) { map.getCanvas().style.cursor = ''; return; }
    const active = roadLayers.filter((id) => map.getLayer(id));
    const hits = active.length ? map.queryRenderedFeatures(e.point, { layers: active }) : [];
    map.getCanvas().style.cursor = hits.length ? 'pointer' : 'grab';
  });

  map.on('click', (e) => {
    if (!streetMode || UI.isOpen()) return;
    const bearing = roadBearingAt(e.point, e.lngLat);
    dropOnStreet(e.lngLat, bearing);
  });

  function walkStep(dir) {
    if (!streetMode || UI.isOpen()) return;
    const bearingRad = (map.getBearing() * Math.PI) / 180;
    const stepSize = 0.00022;
    let angle = bearingRad;
    if (dir === 'back') angle += Math.PI;
    else if (dir === 'left') angle -= Math.PI / 2;
    else if (dir === 'right') angle += Math.PI / 2;

    const dLat = Math.cos(angle) * stepSize;
    const dLon = Math.sin(angle) * stepSize;
    avatarPos = [
      Math.max(87.292, Math.min(87.324, avatarPos[0] + dLon)),
      Math.max(22.309, Math.min(22.326, avatarPos[1] + dLat)),
    ];
    avatarMarker.setLngLat(avatarPos);
    walkFrame++;
    renderCoupleSprite(true);
    clearTimeout(walkStep._t);
    walkStep._t = setTimeout(() => renderCoupleSprite(false), 240);
    map.easeTo({ center: avatarPos, duration: 180 });
  }

  function turnCamera(deg) {
    if (!streetMode || UI.isOpen()) return;
    map.easeTo({ bearing: map.getBearing() + deg, duration: 220 });
  }

  document.querySelectorAll('[data-move]').forEach((b) => {
    b.addEventListener('click', () => walkStep(b.dataset.move));
  });
  document.querySelectorAll('[data-turn]').forEach((b) => {
    b.addEventListener('click', () => turnCamera(Number(b.dataset.turn)));
  });

  window.addEventListener('keydown', (e) => {
    if (!streetMode || UI.isOpen()) return;
    const k = e.key.toLowerCase();
    if (k === 'w' || e.key === 'ArrowUp') { e.preventDefault(); walkStep('fwd'); }
    else if (k === 's' || e.key === 'ArrowDown') { e.preventDefault(); walkStep('back'); }
    else if (k === 'a' || e.key === 'ArrowLeft') { e.preventDefault(); walkStep('left'); }
    else if (k === 'd' || e.key === 'ArrowRight') { e.preventDefault(); walkStep('right'); }
    else if (k === 'q') { e.preventDefault(); turnCamera(-18); }
    else if (k === 'e') { e.preventDefault(); turnCamera(18); }
  });

  document.getElementById('btn-recenter').addEventListener('click', () => {
    if (streetMode) setStreetMode(false);
    map.flyTo({ center: CFG.center, zoom: CFG.zoom, pitch: CFG.pitch, bearing: CFG.bearing, duration: 850 });
  });

  document.getElementById('btn-spots').addEventListener('click', () => {
    drawerEl.classList.toggle('open');
  });
  document.getElementById('btn-close-spots').addEventListener('click', () => {
    drawerEl.classList.remove('open');
  });

  const soundBtn = document.getElementById('btn-sound');
  if (soundBtn && Sfx && Sfx.toggle) {
    soundBtn.addEventListener('click', () => Sfx.toggle());
  }

  // Boot
  updateHud();
  createMarkers();
  renderSpotsDrawer();
})();
