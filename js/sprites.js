/* ============================================================================
   sprites.js: all pixel art, drawn in code (no image files needed).
   Characters are text grids: each letter is one pixel, colored by a palette.
   ========================================================================== */
(function () {
  'use strict';
  const G = window.GAME;
  const T = 16;

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function fromGrid(rows, palette) {
    const c = makeCanvas(rows[0].length, rows.length);
    const ctx = c.getContext('2d');
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const color = palette[row[x]];
        if (color) { ctx.fillStyle = color; ctx.fillRect(x, y, 1, 1); }
      }
    });
    return c;
  }

  /* ---------- characters (12 × 16) ---------- */
  // h hair · s skin · e eyes · c cheeks · m mouth · t top · p bottom · b shoes
  const HER_TOP = [
    '...hhhhhh...',
    '..hhhhhhhh..',
    '.hhhhhhhhhh.',
    '.hhsssssshh.',
    '.hhsesseshh.',
    '.hhcsssschh.',
    '.hhssmmsshh.',
    '..hhsssshh..',
    '.htttttttth.',
    '.htttttttth.',
    '.stttttttts.',
    '.stttttttts.',
    '..pppppppp..',
    '.pppppppppp.',
  ];
  const HER_LEGS = {
    stand: ['...ss..ss...', '..bbb..bbb..'],
    run1: ['..ss....ss..', '.bbb....bbb.'],
    run2: ['....ssss....', '....bbbb....'],
    jump: ['..ss...ss...', '..bb....bb..'],
  };
  const HIM = [
    '...hhhhhh...',
    '..hhhhhhhh..',
    '..hsssssshh.',
    '..ssessess..',
    '..ssssssss..',
    '...ssmmss...',
    '....ssss....',
    '..tttttttt..',
    '.tttttttttt.',
    '.stttttttts.',
    '.stttttttts.',
    '..tttttttt..',
    '..pppppppp..',
    '..ppp..ppp..',
    '..ppp..ppp..',
    '.bbbb..bbbb.',
  ];

  /* ---------- icons (8 × 8) ---------- */
  const HEART = [
    '.rr..rr.',
    'rrrrrrrr',
    'rwrrrrrr',
    'rrrrrrrr',
    '.rrrrrr.',
    '..rrrr..',
    '...rr...',
    '........',
  ];
  const KEY = [
    '........',
    '.yyy....',
    'y...yyyy',
    'y...y.y.',
    '.yyy..y.',
    '........',
    '........',
    '........',
  ];
  const LOCK = [
    '..yyyy..',
    '.y....y.',
    '.y....y.',
    'yyyyyyyy',
    'yyyddyyy',
    'yyyddyyy',
    'yyyyyyyy',
    '........',
  ];

  function charPalette(look, defaults) {
    const l = Object.assign({}, defaults, look);
    return { h: l.hair, s: l.skin, e: '#1b1430', c: '#ff8fa3', m: '#b8323f', t: l.top, p: l.bottom, b: l.shoes };
  }

  function buildCharacters() {
    const herPal = charPalette(G.her, { hair: '#3a1f14', skin: '#f2c49b', top: '#ff4f8b', bottom: '#5b3fa0', shoes: '#2b1b3a' });
    const himPal = charPalette(G.him, { hair: '#1e1a1a', skin: '#e0ac7e', top: '#3f8efc', bottom: '#2f3550', shoes: '#1a1a24' });
    const her = {};
    for (const [name, legs] of Object.entries(HER_LEGS)) her[name] = fromGrid(HER_TOP.concat(legs), herPal);
    return { her, him: fromGrid(HIM, himPal) };
  }

  const icons = {
    heart: fromGrid(HEART, { r: '#ff3b6b', w: '#ffd0dc' }),
    key: fromGrid(KEY, { y: '#ffd23f' }),
    lock: fromGrid(LOCK, { y: '#ffd23f', d: '#7a5200' }),
  };

  /* ---------- themes: one tileset, recolored per level ---------- */
  const THEMES = {
    cafe: { sky: ['#ff9e7a', '#ffd9a8'], far: '#e08a6c', near: '#b85c4a', window: '#ffe9a8', ground: '#8a5a3b', groundTop: '#e0a06a', groundDark: '#6b412a', plat: '#c98552', platDark: '#7e4b2a', deco: 'cafe' },
    city: { sky: ['#6fb8ff', '#cdeaff'], far: '#9fbde0', near: '#5d7aa6', window: '#fff3b0', ground: '#5a5f73', groundTop: '#9aa3b8', groundDark: '#41455a', plat: '#7a8197', platDark: '#4a4f63', deco: 'city' },
    beach: { sky: ['#48c9f0', '#c4f4ff'], far: '#2fa7d6', near: '#1b86b8', window: '#ffffff', ground: '#e2b66d', groundTop: '#f7dfa3', groundDark: '#c0924d', plat: '#b5835a', platDark: '#7d5638', deco: 'beach' },
    night: { sky: ['#140c2e', '#3b2575'], far: '#2a1d55', near: '#1e1442', window: '#ffd27a', ground: '#3a2c5e', groundTop: '#8a6bd1', groundDark: '#271d42', plat: '#6b55a8', platDark: '#3b2c66', deco: 'night' },
  };
  const THEME_ORDER = ['cafe', 'city', 'beach', 'night'];

  const BLOCK_COLORS = {
    memory: { face: '#ff8fb8', light: '#ffd6e6', dark: '#c2416f', icon: icons.heart },
    puzzle: { face: '#ffc93f', light: '#fff0a8', dark: '#c48a12', icon: icons.key },
    used: { face: '#9b8a96', light: '#c4b6bf', dark: '#5c4e57', icon: null },
  };

  // Deterministic "random" so the same level always looks the same.
  function rnd(n) {
    let x = Math.imul(n | 0, 374761393) + 668265263;
    x = Math.imul(x ^ (x >>> 13), 1274126177);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }

  function mix(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const ch = (s) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
    return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
  }

  function drawBlock(ctx, colors) {
    ctx.fillStyle = '#2a1424'; ctx.fillRect(0, 0, T, T);                 // outline
    ctx.fillStyle = colors.face; ctx.fillRect(1, 1, T - 2, T - 2);
    ctx.fillStyle = colors.light; ctx.fillRect(1, 1, T - 2, 1); ctx.fillRect(1, 1, 1, T - 2);
    ctx.fillStyle = colors.dark; ctx.fillRect(1, T - 2, T - 2, 1); ctx.fillRect(T - 2, 1, 1, T - 2);
    [[3, 3], [T - 4, 3], [3, T - 4], [T - 4, T - 4]].forEach(([x, y]) => ctx.fillRect(x, y, 1, 1)); // rivets
    if (colors.icon) ctx.drawImage(colors.icon, 4, colors.icon === icons.key ? 5 : 4);
  }

  const tileCache = {};
  function tiles(themeName) {
    if (tileCache[themeName]) return tileCache[themeName];
    const th = THEMES[themeName];
    const out = {};

    out.groundTop = makeCanvas(T, T);
    let c = out.groundTop.getContext('2d');
    c.fillStyle = th.ground; c.fillRect(0, 0, T, T);
    c.fillStyle = th.groundTop; c.fillRect(0, 0, T, 4);
    c.fillRect(2, 4, 2, 1); c.fillRect(9, 4, 3, 1);                        // drips
    c.fillStyle = th.groundDark;
    [[4, 8], [11, 10], [7, 13], [1, 12], [13, 6]].forEach(([x, y]) => c.fillRect(x, y, 2, 1));

    out.ground = makeCanvas(T, T);
    c = out.ground.getContext('2d');
    c.fillStyle = th.ground; c.fillRect(0, 0, T, T);
    c.fillStyle = th.groundDark;
    [[3, 2], [10, 5], [6, 9], [13, 12], [1, 14], [8, 14]].forEach(([x, y]) => c.fillRect(x, y, 2, 1));

    out.plat = makeCanvas(T, 6);
    c = out.plat.getContext('2d');
    c.fillStyle = th.platDark; c.fillRect(0, 0, T, 6);
    c.fillStyle = th.plat; c.fillRect(0, 1, T, 4);
    c.fillStyle = mix(th.plat, '#ffffff', 0.35); c.fillRect(0, 1, T, 1);
    c.fillStyle = th.platDark; c.fillRect(7, 1, 1, 4);

    for (const kind of ['memory', 'puzzle', 'used']) {
      out[kind] = makeCanvas(T, T);
      drawBlock(out[kind].getContext('2d'), BLOCK_COLORS[kind]);
    }

    // Door: 16 × 32, closed (with padlock) and open (glowing)
    out.doorClosed = makeCanvas(T, 32);
    c = out.doorClosed.getContext('2d');
    c.fillStyle = '#2a1424'; c.fillRect(0, 0, T, 32);
    c.fillStyle = '#9a5a34'; c.fillRect(2, 2, T - 4, 30);
    c.fillStyle = '#7a4424'; c.fillRect(5, 2, 1, 30); c.fillRect(10, 2, 1, 30);
    c.fillStyle = '#c47a48'; c.fillRect(2, 2, T - 4, 1);
    c.drawImage(icons.lock, 4, 13);

    out.doorOpen = makeCanvas(T, 32);
    c = out.doorOpen.getContext('2d');
    c.fillStyle = '#2a1424'; c.fillRect(0, 0, T, 32);
    c.fillStyle = '#ffd27a'; c.fillRect(2, 2, T - 4, 30);
    c.fillStyle = '#fff3c4'; c.fillRect(4, 6, T - 8, 26);
    c.fillStyle = '#ffffff'; c.fillRect(6, 12, T - 12, 20);

    tileCache[themeName] = out;
    return out;
  }

  /* ---------- backgrounds ---------- */
  function disc(ctx, cx, cy, r, color) {
    ctx.fillStyle = color;
    for (let dy = -r; dy <= r; dy++) {
      const w = Math.floor(Math.sqrt(r * r - dy * dy));
      ctx.fillRect(cx - w, cy + dy, w * 2, 1);
    }
  }

  function cloud(ctx, x, y) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y + 4, 26, 6);
    ctx.fillRect(x + 4, y, 12, 10);
    ctx.fillRect(x + 14, y + 2, 9, 8);
    ctx.fillStyle = '#e6eefc';
    ctx.fillRect(x, y + 9, 26, 1);
  }

  // Calls fn(i, screenX) for repeating items every `gap` px in a parallax layer.
  function layer(cam, factor, gap, W, fn) {
    const off = cam * factor;
    const first = Math.floor(off / gap) - 1;
    for (let i = first; i <= first + Math.ceil(W / gap) + 2; i++) fn(i, Math.round(i * gap - off));
  }

  function background(ctx, themeName, cam, W, H, time) {
    const th = THEMES[themeName];
    const groundY = H - 32;
    const bands = 8;
    for (let i = 0; i < bands; i++) {
      ctx.fillStyle = mix(th.sky[0], th.sky[1], i / (bands - 1));
      ctx.fillRect(0, Math.floor((i * H) / bands), W, Math.ceil(H / bands) + 1);
    }

    if (th.deco === 'night') {
      for (let i = 0; i < 70; i++) {
        const x = Math.floor((((rnd(i) * W * 3 - cam * 0.08) % W) + W) % W);
        const y = Math.floor(rnd(i + 999) * (groundY - 30));
        const on = rnd(i + Math.floor(time * 2 + rnd(i) * 7) * 13) > 0.15;
        ctx.fillStyle = on ? '#fff6d8' : '#8f7cc7';
        ctx.fillRect(x, y, 1, 1);
        if (rnd(i + 5) > 0.9 && on) { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); }
      }
      disc(ctx, W - 36, 30, 11, '#fff2c4');
      disc(ctx, W - 40, 27, 3, '#e8d9a0');
      layer(cam, 0.3, 4, W, (i, x) => {
        const h = 18 + Math.round(Math.sin(i * 0.07) * 8 + Math.sin(i * 0.19) * 4);
        ctx.fillStyle = th.far; ctx.fillRect(x, groundY - h, 4, h);
      });
      return;
    }

    layer(cam, 0.15, 96, W, (i, x) => { if (rnd(i) > 0.3) cloud(ctx, x, 8 + Math.floor(rnd(i + 7) * 34)); });

    if (th.deco === 'beach') {
      disc(ctx, W - 34, 30, 13, '#fff3b0');
      ctx.fillStyle = th.far; ctx.fillRect(0, groundY - 22, W, 22);
      ctx.fillStyle = mix(th.far, '#ffffff', 0.5);
      layer(cam, 0.25, 14, W, (i, x) => {
        const y = groundY - 18 + ((i * 7) % 15);
        const wobble = Math.round(Math.sin(time * 2 + i) * 2);
        ctx.fillRect(x + wobble, y, 5, 1);
      });
      layer(cam, 0.6, 110, W, (i, x) => {
        if (rnd(i + 3) < 0.35) return;
        ctx.fillStyle = '#8a5a3b';
        for (let k = 0; k < 9; k++) ctx.fillRect(x + Math.round(k * 0.5), groundY - 4 * k - 4, 3, 4);
        ctx.fillStyle = '#2fa36b';
        const tx = x + 4, ty = groundY - 40;
        ctx.fillRect(tx - 10, ty, 22, 3); ctx.fillRect(tx - 13, ty + 3, 5, 3); ctx.fillRect(tx + 9, ty + 3, 5, 3);
        ctx.fillRect(tx - 3, ty - 4, 8, 4);
      });
      return;
    }

    if (th.deco === 'city') {
      [[0.3, th.far, 70, 26], [0.55, th.near, 40, 34]].forEach(([factor, color, maxH, gap], li) => {
        layer(cam, factor, gap, W, (i, x) => {
          const h = 22 + Math.floor(rnd(i * 3 + li * 101) * maxH);
          const w = gap - 3;
          ctx.fillStyle = color; ctx.fillRect(x, groundY - h, w, h);
          ctx.fillStyle = th.window;
          for (let wy = groundY - h + 4; wy < groundY - 6; wy += 7)
            for (let wx = x + 3; wx < x + w - 3; wx += 5)
              if (rnd(i * 977 + wy * 7 + wx) > 0.55) ctx.fillRect(wx, wy, 2, 3);
        });
      });
      return;
    }

    // cafe street: little shops with striped awnings, plus lamp posts
    layer(cam, 0.4, 44, W, (i, x) => {
      const h = 30 + Math.floor(rnd(i) * 22);
      ctx.fillStyle = th.far; ctx.fillRect(x, groundY - h, 38, h);
      ctx.fillStyle = mix(th.far, '#000000', 0.2); ctx.fillRect(x - 2, groundY - h - 3, 42, 3);
      for (let s = 0; s < 6; s++) {
        ctx.fillStyle = s % 2 ? '#ffffff' : (i % 2 ? '#e8456b' : '#3f8e6b');
        ctx.fillRect(x + 2 + s * 6, groundY - 22, 6, 4);
      }
      ctx.fillStyle = th.window; ctx.fillRect(x + 5, groundY - 16, 12, 9);
      ctx.fillStyle = mix(th.far, '#000000', 0.35); ctx.fillRect(x + 23, groundY - 16, 9, 16);
    });
    layer(cam, 0.7, 72, W, (i, x) => {
      ctx.fillStyle = th.near; ctx.fillRect(x, groundY - 30, 2, 30); ctx.fillRect(x - 2, groundY - 31, 6, 2);
      ctx.fillStyle = th.window; ctx.fillRect(x - 1, groundY - 29, 4, 3);
    });
  }

  window.Sprites = {
    T, THEMES, THEME_ORDER, icons, tiles, background, buildCharacters, mix, rnd,
    // exposed for the sprite self-check in tools/
    _grids: { HER_TOP, HER_LEGS, HIM, HEART, KEY, LOCK },
  };
})();
