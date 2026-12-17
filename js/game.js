/* ============================================================================
   game.js: the platformer. Fixed-timestep physics (same speed on 60Hz and
   120Hz phones), multi-touch controls, camera, rendering, level flow, saving.
   You shouldn't need to edit this file. Edit content.js instead.
   ========================================================================== */
(function () {
  'use strict';
  const G = window.GAME, S = window.Sprites, L = window.Levels, UI = window.UI, Sfx = window.Sfx;
  const ROOMS = G.rooms;
  const T = 16, WORLD_H = L.ROWS * T;   // 144px of level; extra screen height becomes sky

  const params = new URLSearchParams(location.search);
  const TEST = params.has('test');
  const SAVE_KEY = 'us-unlocked-pixel:' + (G.saveKey || 'v1');

  // Physics (pixels, seconds). Tuned to be forgiving for a non-gamer.
  const STEP = 1 / 120, GRAV = 900, JUMP_V = 315, MAX_FALL = 420, RUN = 82;
  const ACC_GROUND = 1000, ACC_AIR = 700, COYOTE = 0.1, BUFFER = 0.15, EPS = 0.01;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const wrap = document.getElementById('screen-wrap');
  let W = 160, H = WORLD_H, scale = 2;

  const chars = S.buildCharacters();

  /* ---------- saved progress ---------- */
  function loadSave() {
    try {
      if (params.has('reset')) localStorage.removeItem(SAVE_KEY);
      const s = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (s && Number.isInteger(s.level) && Array.isArray(s.used)) {
        s.level = Math.min(Math.max(0, s.level), ROOMS.length);
        s.hearts = s.hearts | 0;
        return s;
      }
    } catch (e) { /* fall through */ }
    return { level: 0, used: [], hearts: 0, started: false };
  }
  let save = loadSave();
  if (TEST && params.has('level')) save = { level: Math.min(ROOMS.length, Math.max(0, (params.get('level') | 0) - 1)), used: [], hearts: save.hearts, started: true };
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }

  /* ---------- screen size: integer pixel scaling, crisp on any phone ---------- */
  function resize() {
    const r = wrap.getBoundingClientRect();
    if (!r.width || !r.height) return;
    scale = Math.max(1, Math.floor(Math.min(r.width / 150, r.height / WORLD_H)));
    W = Math.max(120, Math.floor(r.width / scale));
    H = Math.min(340, Math.max(WORLD_H, Math.floor(r.height / scale)));   // extra height = more sky
    canvas.width = W;
    canvas.height = H;
    canvas.style.width = W * scale + 'px';
    canvas.style.height = H * scale + 'px';
    ctx.imageSmoothingEnabled = false;
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);

  /* ---------- input: D-pad + A/B, multi-touch, keyboard ---------- */
  const input = { left: false, right: false, jumpHeld: false, jumpPressed: false };
  const dpad = document.getElementById('dpad');
  const dpadTouches = new Map();   // pointerId → -1 | 0 | 1
  const jumpTouches = new Set();

  function dpadDir(e) {
    const r = dpad.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    return Math.abs(dx) < 6 ? 0 : Math.sign(dx);
  }
  function syncDpad() {
    let l = false, rr = false;
    dpadTouches.forEach((d) => { if (d < 0) l = true; if (d > 0) rr = true; });
    input.left = l; input.right = rr;
    dpad.classList.toggle('press-l', l);
    dpad.classList.toggle('press-r', rr);
  }
  dpad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try { dpad.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    dpadTouches.set(e.pointerId, dpadDir(e));
    syncDpad();
    pressAny();
  });
  dpad.addEventListener('pointermove', (e) => {
    if (dpadTouches.has(e.pointerId)) { dpadTouches.set(e.pointerId, dpadDir(e)); syncDpad(); }
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => dpad.addEventListener(ev, (e) => {
    dpadTouches.delete(e.pointerId);
    syncDpad();
  }));

  document.querySelectorAll('.btn-jump').forEach((btn) => {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      jumpTouches.add(e.pointerId);
      btn.classList.add('down');
      input.jumpHeld = true;
      pressA();
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => btn.addEventListener(ev, (e) => {
      jumpTouches.delete(e.pointerId);
      btn.classList.remove('down');
      input.jumpHeld = jumpTouches.size > 0;
    }));
  });

  const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'jump', ArrowUp: 'jump', KeyW: 'jump', KeyZ: 'jump', KeyX: 'jump', Enter: 'jump' };
  window.addEventListener('keydown', (e) => {
    if (UI.isOpen()) return;   // let dialogs have the keyboard (typing answers)
    const k = KEYS[e.code];
    if (!k) return;
    e.preventDefault();
    if (k === 'jump') { if (!e.repeat) pressA(); input.jumpHeld = true; }
    else { input[k] = true; pressAny(); }
  });
  window.addEventListener('keyup', (e) => {
    const k = KEYS[e.code];
    if (k === 'jump') input.jumpHeld = false;
    else if (k) input[k] = false;
  });

  // Tapping the game screen also works as "A" on the title (for non-gamers).
  canvas.addEventListener('pointerdown', () => { if (mode === 'title') pressA(); });

  function clearInput() {
    dpadTouches.clear();
    syncDpad();
    input.left = input.right = input.jumpHeld = input.jumpPressed = false;
  }

  // Stop iOS double-tap zoom / pinch zoom while she's playing.
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });

  /* ---------- game state ---------- */
  let mode = 'boot';   // boot → title → play ⇄ (dialogs) → transition → …
  let level = null, player = null, theme = 'night', cam = 0, time = 0, banner = 0;
  let particles = [], lastSafe = null, doorLatch = false, doorOpen = false, himMet = false;

  function themeFor(i) {
    if (i >= ROOMS.length) return 'night';
    const t = ROOMS[i].theme;
    return S.THEMES[t] ? t : S.THEME_ORDER[i % S.THEME_ORDER.length];
  }

  function digitsFound(upTo) { return ROOMS.map((r, k) => (k < upTo ? String(r.digit) : null)); }

  function startLevel(i) {
    const ending = i >= ROOMS.length;
    level = ending ? L.buildEnding(i) : L.build(ROOMS[i], i);
    level.index = i;
    level.blocks.forEach((b) => { if (save.used.includes(b.id)) b.used = true; });
    level.hearts.forEach((h) => { if (save.used.includes(h.id)) h.got = true; });
    level.puzzleTotal = level.blocks.filter((b) => b.kind === 'puzzle').length;
    player = { x: level.spawn.x, y: level.spawn.y, w: 10, h: 15, vx: 0, vy: 0, onGround: false, facing: 1, coyote: 0, buffer: 0, blink: 0 };
    lastSafe = { x: player.x, y: player.y };
    theme = themeFor(i);
    cam = 0; banner = 2.6; particles = []; doorLatch = false; doorOpen = false; himMet = false;
    mode = 'play';
    clearInput();
  }

  function pressAny() { Sfx.unlock(); }

  function pressA() {
    Sfx.unlock();
    if (UI.isOpen()) return;
    if (mode === 'title') { beginFromTitle(); return; }
    input.jumpPressed = true;
  }

  function beginFromTitle() {
    mode = 'starting';
    Sfx.coin();
    Sfx.startMusic();
    const go = () => { save.started = true; persist(); startLevel(save.level); };
    if (save.started) { go(); return; }
    const intro = G.intro || {};
    UI.message(intro.story || ['Your present is locked.'], go, { title: intro.heading });
  }

  /* ---------- tiles & collision ---------- */
  function tileAt(tx, ty) {
    if (tx < 0 || tx >= level.cols) return '#';
    if (ty < 0 || ty >= level.rows) return '.';
    return level.grid[ty][tx];
  }
  const solid = (ch) => ch === '#' || ch === 'B';
  const blockAt = (tx, ty) => level.blocks.find((b) => b.tx === tx && b.ty === ty);

  function moveX(p, dx) {
    p.x += dx;
    const top = Math.floor(p.y / T), bottom = Math.floor((p.y + p.h - EPS) / T);
    if (dx > 0) {
      const tx = Math.floor((p.x + p.w - EPS) / T);
      for (let ty = top; ty <= bottom; ty++) if (solid(tileAt(tx, ty))) { p.x = tx * T - p.w; p.vx = 0; return; }
    } else if (dx < 0) {
      const tx = Math.floor(p.x / T);
      for (let ty = top; ty <= bottom; ty++) if (solid(tileAt(tx, ty))) { p.x = (tx + 1) * T; p.vx = 0; return; }
    }
  }

  function moveY(p, dy) {
    const prevBottom = p.y + p.h;
    p.y += dy;
    const left = Math.floor(p.x / T), right = Math.floor((p.x + p.w - EPS) / T);
    if (dy > 0) {
      p.onGround = false;
      const ty = Math.floor((p.y + p.h - EPS) / T);
      for (let tx = left; tx <= right; tx++) {
        const ch = tileAt(tx, ty);
        // '=' platforms are one-way: solid only when landing from above
        if (solid(ch) || (ch === '=' && prevBottom <= ty * T + 0.5)) {
          p.y = ty * T - p.h; p.vy = 0; p.onGround = true; return;
        }
      }
    } else if (dy < 0) {
      const ty = Math.floor(p.y / T);
      const center = Math.floor((p.x + p.w / 2) / T);
      let hitTx = null;
      if (solid(tileAt(center, ty))) hitTx = center;
      else for (let tx = left; tx <= right; tx++) if (solid(tileAt(tx, ty))) { hitTx = tx; break; }
      if (hitTx === null) return;
      p.y = (ty + 1) * T;
      p.vy = 0;
      const b = tileAt(hitTx, ty) === 'B' && blockAt(hitTx, ty);
      if (b) hitBlock(b); else Sfx.bump();
    }
  }

  /* ---------- blocks ---------- */
  function hitBlock(b) {
    b.bump = 1;
    if (b.busy) return;
    if (b.kind === 'puzzle' && b.used) { Sfx.bump(); return; }
    Sfx.pop();
    b.busy = true;
    particles.push({ icon: b.kind === 'memory' ? 'heart' : 'key', x: b.tx * T + 4, y: b.ty * T - 4, vy: -70, life: 0.45 });
    setTimeout(() => { clearInput(); openBlock(b); }, 420);
  }

  function markUsed(b) {
    if (!b.used) { b.used = true; save.used.push(b.id); persist(); }
  }

  function openBlock(b) {
    const room = ROOMS[level.index];
    if (b.kind === 'memory') {
      UI.memory(room.memories[b.ref], () => { b.busy = false; markUsed(b); });
      return;
    }
    const number = level.blocks.filter((x) => x.kind === 'puzzle').indexOf(b) + 1;
    UI.puzzle(room.puzzles[b.ref], {
      label: `🔑 PUZZLE ${number}/${level.puzzleTotal}`,
      onSolved: () => {
        markUsed(b);
        if (puzzlesLeft() === 0) setTimeout(() => { Sfx.door(); UI.toast('🔓 THE DOOR IS OPEN! ▶▶'); }, 400);
      },
      onClose: () => { b.busy = false; },
    });
    // When the dialog closes after solving, free the block too.
    const poll = setInterval(() => { if (!UI.isOpen()) { b.busy = false; clearInterval(poll); } }, 200);
  }

  const puzzlesLeft = () => level.blocks.filter((b) => b.kind === 'puzzle' && !b.used).length;

  /* ---------- update ---------- */
  function update(dt) {
    time += dt;
    if (banner > 0) banner -= dt;
    for (const pt of particles) { pt.y += pt.vy * dt; pt.vy += 160 * dt; pt.life -= dt; }
    particles = particles.filter((pt) => pt.life > 0);
    if (level) for (const b of level.blocks) if (b.bump > 0) b.bump = Math.max(0, b.bump - dt / 0.18);
    if (mode === 'transition' && himMet && player) {   // let her land beside him instead of freezing mid-air
      player.vx = 0;
      player.vy = Math.min(MAX_FALL, player.vy + GRAV * dt);
      moveY(player, player.vy * dt);
      return;
    }
    if (mode !== 'play' || UI.isOpen()) return;

    const p = player;
    if (p.blink > 0) p.blink -= dt;
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const target = dir * RUN;
    const acc = (p.onGround ? ACC_GROUND : ACC_AIR) * dt;
    p.vx = p.vx < target ? Math.min(target, p.vx + acc) : Math.max(target, p.vx - acc);
    if (dir) p.facing = dir;

    // Forgiving jump: buffered presses + a short grace period after leaving a ledge.
    if (input.jumpPressed) { p.buffer = BUFFER; input.jumpPressed = false; }
    p.coyote = p.onGround ? COYOTE : p.coyote - dt;
    p.buffer -= dt;
    if (p.buffer > 0 && p.coyote > 0) {
      p.vy = -JUMP_V; p.buffer = 0; p.coyote = 0; p.onGround = false;
      Sfx.jump();
    }
    p.vy = Math.min(MAX_FALL, p.vy + GRAV * dt);
    moveX(p, p.vx * dt);
    moveY(p, p.vy * dt);

    // Remember safe ground (both feet supported) for gentle respawns.
    if (p.onGround) {
      const ty = Math.floor((p.y + p.h + 1) / T);
      const under = (x) => { const ch = tileAt(Math.floor(x / T), ty); return solid(ch) || ch === '='; };
      if (under(p.x) && under(p.x + p.w - EPS)) lastSafe = { x: p.x, y: p.y };
    }
    if (p.y > WORLD_H + 24) {   // fell in a gap: no lives, just pop back
      Sfx.fall();
      Object.assign(p, { x: lastSafe.x, y: lastSafe.y, vx: 0, vy: 0, blink: 1 });
    }

    for (const h of level.hearts) {
      if (!h.got && p.x < h.x + 8 && p.x + p.w > h.x && p.y < h.y + 8 && p.y + p.h > h.y) {
        h.got = true; save.hearts++; save.used.push(h.id); persist(); Sfx.coin();
        particles.push({ icon: 'heart', x: h.x, y: h.y, vy: -50, life: 0.35 });
      }
    }

    if (level.door) {
      const dx = level.door.tx * T, dy = level.door.ty * T;
      const over = p.x + p.w > dx + 3 && p.x < dx + 13 && p.y + p.h > dy && p.y < dy + 32;
      if (over && !doorLatch) {
        doorLatch = true;
        if (puzzlesLeft() === 0) completeLevel();
        else {
          clearInput();
          const n = puzzlesLeft();
          UI.message([`🔒 The door is locked!`, `Find the ${n} 🔑 block${n > 1 ? 's' : ''} in this level and solve ${n > 1 ? 'them' : 'it'} first.`]);
        }
      } else if (!over) doorLatch = false;
    }

    if (level.him && !himMet) {
      const hx = level.him.tx * T;
      if (p.x + p.w > hx - 2) meetHim();
    }

    const targetCam = Math.max(0, Math.min(level.cols * T - W, p.x + p.w / 2 - W * 0.42));
    cam += (targetCam - cam) * Math.min(1, dt * 8);
  }

  function completeLevel() {
    mode = 'transition';
    doorOpen = true;
    Sfx.door();
    const i = level.index;
    save.level = i + 1;
    save.used = [];
    persist();
    setTimeout(() => {
      UI.digit({
        index: i, digit: ROOMS[i].digit, digits: digitsFound(i + 1), text: ROOMS[i].revealText,
        last: i === ROOMS.length - 1, onNext: () => startLevel(i + 1),
      });
    }, 900);
  }

  function meetHim() {
    himMet = true;
    mode = 'transition';
    player.vx = 0;
    Sfx.correct();
    for (let k = 0; k < 14; k++) particles.push({ icon: 'heart', x: player.x + Math.random() * 24 - 4, y: player.y - 4, vy: -40 - Math.random() * 80, life: 0.8 + Math.random() * 0.8 });
    setTimeout(() => UI.finale(G.finale || {}, ROOMS.map((r) => String(r.digit))), 1400);
  }

  /* ---------- rendering ---------- */
  function text(str, x, y, color, size, align) {
    ctx.font = `${size || 8}px "Press Start 2P", monospace`;
    ctx.textBaseline = 'top';
    ctx.textAlign = align || 'left';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillText(str, Math.round(x) + 1, Math.round(y) + 1);
    ctx.fillStyle = color;
    ctx.fillText(str, Math.round(x), Math.round(y));
  }

  function drawSprite(img, x, y, flip) {
    x = Math.round(x); y = Math.round(y);
    if (!flip) { ctx.drawImage(img, x, y); return; }
    ctx.save();
    ctx.translate(x + img.width, y);
    ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  }

  function playerFrame(p) {
    if (!p.onGround) return chars.her.jump;
    if (Math.abs(p.vx) > 12) return Math.floor(time * 9) % 2 ? chars.her.run1 : chars.her.run2;
    return chars.her.stand;
  }

  function drawWorld() {
    const tl = S.tiles(theme);
    const first = Math.max(0, Math.floor(cam / T)), last = Math.min(level.cols - 1, Math.ceil((cam + W) / T));
    for (let ty = 0; ty < level.rows; ty++) {
      for (let tx = first; tx <= last; tx++) {
        const ch = level.grid[ty][tx];
        if (ch === '#') ctx.drawImage(tileAt(tx, ty - 1) === '#' ? tl.ground : tl.groundTop, tx * T, ty * T);
        else if (ch === '=') ctx.drawImage(tl.plat, tx * T, ty * T);
      }
    }
    if (level.door) ctx.drawImage(doorOpen || puzzlesLeft() === 0 ? tl.doorOpen : tl.doorClosed, level.door.tx * T, level.door.ty * T);
    if (level.door && puzzlesLeft() === 0 && !doorOpen && Math.floor(time * 2) % 2) {
      const ax = level.door.tx * T + 4, ay = level.door.ty * T - 10 + Math.round(Math.sin(time * 6) * 2);
      ctx.fillStyle = '#ffd23f';
      for (let r = 0; r < 4; r++) ctx.fillRect(ax + r, ay + r, 8 - r * 2, 1);   // pixel ▼ "go here" arrow
    }
    if (level.him) {
      const hx = level.him.tx * T + 2, hy = (level.him.ty + 1) * T - 16;
      drawSprite(chars.him, hx, hy, true);
      if (!himMet) ctx.drawImage(S.icons.heart, hx + 2, hy - 12 + Math.round(Math.sin(time * 4) * 2));
    }
    for (const h of level.hearts) if (!h.got) ctx.drawImage(S.icons.heart, h.x, h.y + Math.round(Math.sin(time * 4 + h.x) * 1.5));
    for (const b of level.blocks) {
      const lift = b.bump > 0 ? -Math.round(Math.sin(b.bump * Math.PI) * 5) : 0;
      const img = b.kind === 'puzzle' ? (b.used ? tl.used : tl.puzzle) : (b.used ? tl.used : tl.memory);
      ctx.drawImage(img, b.tx * T, b.ty * T + lift);
      if (b.kind === 'memory' && b.used) ctx.drawImage(S.icons.heart, b.tx * T + 4, b.ty * T + 4 + lift);  // re-openable
    }
    const p = player;
    if (!(p.blink > 0 && Math.floor(p.blink * 12) % 2) && !(doorOpen && mode === 'transition')) {
      drawSprite(playerFrame(p), p.x - 1, p.y - 1, p.facing < 0);
    }
    for (const pt of particles) ctx.drawImage(S.icons[pt.icon], Math.round(pt.x), Math.round(pt.y));
  }

  function drawHUD() {
    ctx.drawImage(S.icons.heart, 4, 4);
    text('×' + save.hearts, 14, 4, '#ffffff');
    const n = ROOMS.length, bw = 10, gap = 2;
    const x0 = W - 4 - n * (bw + gap) + gap;
    const found = level ? Math.min(level.index, n) : 0;
    for (let i = 0; i < n; i++) {
      const x = x0 + i * (bw + gap);
      ctx.fillStyle = '#120a20'; ctx.fillRect(x - 1, 2, bw + 2, 13);
      ctx.fillStyle = i < found ? '#ffd23f' : '#3a2a63'; ctx.fillRect(x, 3, bw, 11);
      text(i < found ? String(ROOMS[i].digit) : '?', x + 1, 5, i < found ? '#120a20' : '#b9a6d6');
    }
  }

  function wrapText(str, maxW) {
    ctx.font = '8px "Press Start 2P", monospace';
    const words = String(str).split(' '), lines = [];
    let line = '';
    for (const w of words) {
      const next = line ? line + ' ' + w : w;
      if (ctx.measureText(next).width > maxW && line) { lines.push(line); line = w; } else line = next;
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawBanner() {
    const ending = level.index >= ROOMS.length;
    const title = ending ? (G.finale && G.finale.levelName) || 'ONE LAST THING' : `LEVEL ${level.index + 1}`;
    const sub = ending ? '' : (ROOMS[level.index].title || '').toUpperCase();
    const lines = sub ? wrapText(sub, W - 40) : [];
    const bh = 22 + lines.length * 11;
    const by = Math.round(H * 0.3 - bh / 2);
    ctx.fillStyle = '#120a20'; ctx.fillRect(14, by - 2, W - 28, bh + 4);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(16, by, W - 32, bh);
    ctx.fillStyle = '#241640'; ctx.fillRect(18, by + 2, W - 36, bh - 4);
    text(title, W / 2, by + 7, '#ffd23f', 8, 'center');
    lines.forEach((ln, k) => text(ln, W / 2, by + 19 + k * 11, '#ffffff', 8, 'center'));
  }

  function renderTitle() {
    S.background(ctx, 'night', time * 20, W, H, time);
    const tl = S.tiles('night');
    for (let x = 0; x < W; x += T) { ctx.drawImage(tl.groundTop, x, H - 32); ctx.drawImage(tl.ground, x, H - 16); }
    const lines = G.gameTitle || ['US,', 'UNLOCKED'];
    const top = Math.max(18, Math.round((H - 32) * 0.18));
    lines.forEach((ln, k) => text(ln, W / 2, top + k * 20, k === lines.length - 1 ? '#ff4f8b' : '#ffd23f', 16, 'center'));
    const gy = H - 32 - 16;
    drawSprite(chars.her.stand, W / 2 - 22, gy, false);
    drawSprite(chars.him, W / 2 + 10, gy, true);
    ctx.drawImage(S.icons.heart, W / 2 - 4, gy - 6 + Math.round(Math.sin(time * 4) * 2));
    if (Math.floor(time * 2) % 2 === 0) text(save.started ? 'PRESS A: CONTINUE' : 'PRESS A TO START', W / 2, gy - 28, '#ffffff', 8, 'center');
  }

  function render() {
    if (mode === 'title' || mode === 'boot' || mode === 'starting') { renderTitle(); return; }
    S.background(ctx, theme, cam, W, H, time);
    ctx.save();
    ctx.translate(-Math.round(cam), H - WORLD_H);   // level sits at the bottom; extra height = sky
    drawWorld();
    ctx.restore();
    drawHUD();
    if (banner > 0 && mode === 'play') drawBanner();
  }

  /* ---------- loop: fixed 120Hz physics, render every frame ---------- */
  let lastT = performance.now(), acc = 0;
  function frame(now) {
    let dt = (now - lastT) / 1000;
    lastT = now;
    if (dt > 0.1) dt = 0.1;   // tab was hidden: don't fast-forward
    acc += dt;
    while (acc >= STEP) { update(STEP); acc -= STEP; }
    render();
    requestAnimationFrame(frame);
  }

  /* ---------- console buttons ---------- */
  const musicBtn = document.getElementById('btn-music');
  musicBtn.addEventListener('click', () => {
    Sfx.unlock();
    Sfx.setMuted(!Sfx.muted);
    musicBtn.classList.toggle('off', Sfx.muted);
    UI.toast(Sfx.muted ? '🔇 SOUND OFF' : '🎵 SOUND ON', 1200);
  });
  document.getElementById('btn-help').addEventListener('click', () => {
    if (UI.isOpen()) return;
    clearInput();
    UI.message([
      '◀ ▶ to walk. Ⓐ or Ⓑ to jump.',
      'Jump up into 💗 blocks for memories and 🔑 blocks for puzzles.',
      'Solve every 🔑 in a level to open the door 🚪. Each door gives one digit of the code.',
      'Stuck? Every puzzle has hints 💡, and a skip button after the last hint. You can\'t lose. 💕',
    ], null, { title: 'HOW TO PLAY' });
  });

  // Test-mode handle so automated checks can read the game state.
  if (TEST) window.__game = { get player() { return player; }, get level() { return level; }, get mode() { return mode; }, get cam() { return cam; } };

  /* ---------- boot ---------- */
  async function boot() {
    resize();
    requestAnimationFrame(frame);
    try { await Promise.race([document.fonts.load('8px "Press Start 2P"'), new Promise((r) => setTimeout(r, 1500))]); } catch (e) { /* use fallback font */ }
    const problems = UI.validate();
    problems.forEach((p) => console.warn('[content.js]', p));
    if (TEST) UI.testPanel(problems, ROOMS.map((r) => r.digit).join(''));
    const unlockAt = G.unlockAt && new Date(G.unlockAt).getTime();
    if (unlockAt && !TEST && Date.now() < unlockAt) {
      mode = 'title';
      UI.countdown(unlockAt, () => { mode = 'title'; });
      return;
    }
    mode = 'title';
    if (TEST && params.has('level')) startLevel(save.level);
  }
  boot();
})();
