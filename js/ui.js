/* ============================================================================
   ui.js: retro RPG-style dialog boxes drawn over the game: memories,
   puzzles (with hints + skip), door messages, digit reveals, the letter.
   Also the forgiving answer matcher and the ?test content checker.
   ========================================================================== */
(function () {
  'use strict';
  const G = window.GAME;
  const PUZZLES = window.Puzzles || {};
  const Sfx = window.Sfx;
  const overlay = document.getElementById('overlay');
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const NAMES = Object.assign({ her: 'Her', him: 'Me' }, G.names);
  const TEXT = Object.assign({
    correct: ['YES!! 💖', 'Correct, obviously 😌', 'Look at you go ✨', 'Big brain 🧠💕'],
    wrong: ['Nope 😝 try again', 'Hmm, not quite 🤔', 'So close… maybe? 👀', 'Wrong! (but cute) 😘'],
    skipped: "Skipped. I'll let it slide this once 😘",
    hintButton: 'HINT 💡',
    skip: 'SKIP ▶▶',
  }, G.text);

  let openCount = 0;

  /* ---------- tiny DOM helper (textContent only, never innerHTML) ---------- */
  function el(tag, props, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : v);
    }
    add(node, ...children);
    return node;
  }
  function add(node, ...children) {
    for (const c of children.flat()) {
      if (c == null || c === false) continue;
      node.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return node;
  }
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  function shuffle(list) {
    const copy = list.slice();
    for (let attempt = 0; attempt < 10; attempt++) {
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      if (copy.length < 2 || copy.some((item, i) => item !== list[i])) break; // never pre-solved
    }
    return copy;
  }

  function shake(node) {
    node.classList.remove('shake');
    void node.offsetWidth;
    node.classList.add('shake');
    if (navigator.vibrate) navigator.vibrate(80);
  }

  /* ---------- forgiving answer matching ---------- */
  // "The Café!!" → "cafe": case, accents, spaces, punctuation, emoji and a
  // leading "the/a/an" are ignored.
  function normalize(s) {
    return String(s)
      .normalize('NFKD').replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim()
      .replace(/^(the|a|an) /, '')
      .replace(/ /g, '');
  }

  function editDistance(a, b) {
    const row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      let prev = row[0];
      row[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const tmp = row[j];
        row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = tmp;
      }
    }
    return row[b.length];
  }

  // Long word answers allow 1–2 typos; answers with digits must be exact.
  function matches(input, answers) {
    const guess = normalize(input);
    if (!guess) return false;
    return [].concat(answers || []).some((answer) => {
      const target = normalize(answer);
      if (guess === target) return true;
      if (/\d/.test(target)) return false;
      const tolerance = target.length >= 8 ? 2 : target.length >= 5 ? 1 : 0;
      return tolerance > 0 && editDistance(guess, target) <= tolerance;
    });
  }

  /* ---------- dialog frame ---------- */
  function dialog(kind, build, opts) {
    const { closable = false, onClose } = opts || {};
    openCount++;
    const box = el('div', { class: 'box ' + kind, role: 'dialog', 'aria-modal': 'true' });
    const layer = el('div', { class: 'dlg' }, box);
    let closed = false;
    const keyHandlers = [];
    function close() {
      if (closed) return;
      closed = true;
      openCount--;
      keyHandlers.forEach((h) => document.removeEventListener('keydown', h));
      layer.classList.add('out');
      setTimeout(() => layer.remove(), 160);
    }
    function onKey(handler) { keyHandlers.push(handler); document.addEventListener('keydown', handler); }
    if (closable) {
      box.append(el('button', {
        class: 'x', type: 'button', 'aria-label': 'Back to the game',
        onclick(e) { e.stopPropagation(); close(); if (onClose) onClose(); },
      }, '✕'));
    }
    build(box, close, onKey);
    overlay.append(layer);
    const focusable = box.querySelector('input');
    if (focusable && !('ontouchstart' in window)) setTimeout(() => focusable.focus(), 50);
    return close;
  }

  // Types text out letter by letter. Returns finish() to complete instantly.
  function typewriter(node, text, onDone) {
    const chars = Array.from(text || '');   // Array.from keeps emoji in one piece
    let i = 0, done = false, iv = null;
    function finish() {
      if (done) return;
      done = true;
      clearInterval(iv);
      node.textContent = chars.join('');
      if (onDone) onDone();
    }
    if (REDUCED || !chars.length) { finish(); return finish; }
    node.textContent = '';
    iv = setInterval(() => {
      i++;
      node.textContent = chars.slice(0, i).join('');
      if (i % 3 === 0) Sfx.type();
      if (i >= chars.length) finish();
    }, 28);
    return finish;
  }

  /* ---------- message: RPG text box, tap to continue ---------- */
  function message(pages, onDone, opts) {
    const { speaker, title } = opts || {};
    const list = pages.filter(Boolean);
    let page = 0, typing = false, finish = null;
    dialog('msg', (box, close, onKey) => {
      const text = el('p', { class: 'msg-text' });
      const more = el('button', { class: 'btn next', type: 'button' }, '▼');
      add(box,
        speaker && el('div', { class: 'speaker', text: speaker }),
        title && el('div', { class: 'box-title', text: title }),
        text, more);
      function show() {
        typing = true;
        more.hidden = true;
        finish = typewriter(text, list[page], () => {
          typing = false;
          more.hidden = false;
          more.textContent = page < list.length - 1 ? 'NEXT ▼' : 'OK ▶';
        });
      }
      function advance() {
        if (typing) { finish(); return; }
        page++;
        if (page >= list.length) { close(); if (onDone) onDone(); }
        else show();
      }
      box.addEventListener('click', advance);
      onKey((e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); advance(); } });
      show();
    });
  }

  /* ---------- memory block ---------- */
  function memory(mem, onDone) {
    dialog('memory', (box, close, onKey) => {
      const caption = el('p', { class: 'msg-text' });
      const ok = () => { close(); if (onDone) onDone(); };
      add(box,
        el('div', { class: 'box-title', text: '💗 MEMORY UNLOCKED' }),
        mem.photo && el('div', { class: 'photo-frame' }, el('img', { src: mem.photo, alt: '' })),
        caption,
        el('button', { class: 'btn', type: 'button', onclick: ok }, 'OK ▶'));
      typewriter(caption, mem.caption || '');
      onKey((e) => { if (e.key === 'Enter') ok(); });
    });
  }

  /* ---------- puzzle block ---------- */
  function hintBox(p, onSkip) {
    const hints = p.hints || [];
    let shown = 0;
    const list = el('ol', { class: 'hint-list' });
    const skip = el('button', { class: 'btn ghost', type: 'button', hidden: true, onclick: onSkip }, TEXT.skip);
    const btn = el('button', {
      class: 'btn ghost', type: 'button',
      onclick() {
        if (shown < hints.length) list.append(el('li', { text: hints[shown++] }));
        const left = hints.length - shown;
        if (left <= 0) { btn.hidden = true; skip.hidden = false; }   // after the last hint: a visible skip
        else btn.textContent = `HINT (${left} LEFT)`;
      },
    }, TEXT.hintButton);
    return el('div', { class: 'hints' }, list, el('div', { class: 'hint-btns' }, btn, skip));
  }

  function puzzle(p, opts) {
    const { label, onSolved, onClose } = opts;
    dialog('puzzle', (box, close) => {
      const card = el('div', { class: 'puzzle-card', 'aria-live': 'polite' });
      const hints = hintBox(p, () => solve(true));
      add(box, el('div', { class: 'box-title', text: label }), card, hints);

      let solving = false, feedback = null;
      function solve(skipped) {
        // card.isConnected: ignore late timers from a puzzle no longer on screen
        if (solving || !card.isConnected) return;
        solving = true;
        onSolved(skipped);            // saves progress right away
        if (!skipped) Sfx.correct();
        hints.remove();
        card.replaceChildren(el('div', { class: 'success' },
          el('div', { class: 'success-title', text: skipped ? 'SKIPPED' : 'CORRECT!' }),
          el('p', { class: 'msg-text', text: skipped ? TEXT.skipped : (p.successText || pick(TEXT.correct)) }),
          el('button', { class: 'btn', type: 'button', onclick: close }, 'OK ▶')));
      }

      const impl = PUZZLES[p.type];
      if (!impl) {
        card.append(el('p', { class: 'feedback', text: `Unknown puzzle type "${p.type}" in content.js` }));
        return;
      }
      const api = {
        el, shake, shuffle, matches, names: NAMES,
        solve: () => solve(false),
        wrong(node, msg) {
          shake(node);
          Sfx.wrong();
          if (!feedback || !feedback.isConnected) { feedback = el('p', { class: 'feedback', role: 'status' }); card.append(feedback); }
          feedback.textContent = msg || pick(TEXT.wrong);
        },
        clearFeedback() { if (feedback) feedback.textContent = ''; },
        answerForm(q) {
          const input = el('input', {
            class: 'answer', type: 'text', placeholder: q.placeholder || 'type here…', 'aria-label': 'Your answer',
            autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done',
          });
          const form = el('form', {
            class: 'answer-form',
            onsubmit(e) {
              e.preventDefault();
              if (!input.value.trim()) return shake(input);
              if (matches(input.value, q.answers)) { input.blur(); api.solve(); }
              else { api.wrong(form, q.wrongText); input.select(); }
            },
          }, input, el('button', { class: 'btn', type: 'submit' }, q.button || 'UNLOCK 🔑'));
          return form;
        },
      };
      impl.render(card, p, api);
    }, { closable: true, onClose });
  }

  /* ---------- digit reveal ---------- */
  function lockRow(digits, highlight) {
    return el('div', { class: 'lock' }, digits.map((d, i) =>
      el('span', { class: 'dial' + (d != null ? ' got' : '') + (i === highlight ? ' new' : '') }, d != null ? String(d) : '?')));
  }

  function digit(o) {
    dialog('digit', (box, close, onKey) => {
      const big = el('div', { class: 'big-digit', text: REDUCED ? String(o.digit) : '0' });
      const next = () => { close(); o.onNext(); };
      add(box,
        el('div', { class: 'box-title', text: `LEVEL ${o.index + 1} CLEAR!` }),
        lockRow(o.digits, o.index),
        el('p', { class: 'msg-text center', text: `Digit ${o.index + 1} of the code is` }),
        big,
        o.text && el('p', { class: 'msg-text center dim', text: o.text }),
        el('button', { class: 'btn', type: 'button', onclick: next }, o.last ? 'FINAL LEVEL ▶' : 'NEXT LEVEL ▶'));
      onKey((e) => { if (e.key === 'Enter') next(); });
      if (REDUCED) return;
      let spins = 0;
      const iv = setInterval(() => {
        if (++spins < 16) { big.textContent = Math.floor(Math.random() * 10); return; }
        clearInterval(iv);
        big.textContent = String(o.digit);
        big.classList.add('landed');
        Sfx.coin();
      }, 70);
    });
  }

  /* ---------- finale: letter, then the code ---------- */
  function finale(f, digits) {
    const pages = [f.heading].concat(f.letter || [], f.signoff ? [f.signoff] : []);
    message(pages, () => {
      Sfx.fanfare();
      dialog('codebox', (box) => {
        add(box,
          el('div', { class: 'box-title', text: '🔓 ALL DIGITS FOUND' }),
          lockRow(digits, -1),
          el('p', { class: 'msg-text center', text: f.boxInstruction || 'Now go open the box. The code is:' }),
          el('div', { class: 'code', text: digits.join(' ') }),
          el('p', { class: 'msg-text center dim', text: '♥ THE END ♥' }));
      });
    }, { speaker: NAMES.him });
  }

  /* ---------- countdown (locks the game until a moment) ---------- */
  function countdown(target, onDone) {
    const cd = G.countdown || {};
    dialog('countdown', (box, close) => {
      const clock = el('div', { class: 'clock' });
      add(box,
        el('div', { class: 'box-title', text: cd.heading || 'NOT YET… 🤫' }),
        el('p', { class: 'msg-text center', text: cd.text || 'Come back at midnight.' }),
        clock);
      const unit = (v, label) => el('div', { class: 'unit' }, el('b', { text: String(v).padStart(2, '0') }), el('span', { text: label }));
      function tick() {
        const left = target - Date.now();
        if (left <= 0) { clearInterval(iv); close(); onDone(); return; }
        const s = Math.floor(left / 1000);
        const days = Math.floor(s / 86400);
        clock.replaceChildren(...[
          days > 0 && unit(days, 'DAY'),
          unit(Math.floor((s % 86400) / 3600), 'HR'),
          unit(Math.floor((s % 3600) / 60), 'MIN'),
          unit(s % 60, 'SEC'),
        ].filter(Boolean));
      }
      const iv = setInterval(tick, 1000);
      tick();
    });
  }

  function toast(msg, ms) {
    const t = el('div', { class: 'toast', role: 'status', text: msg });
    document.body.append(t);
    setTimeout(() => t.classList.add('out'), ms || 2400);
    setTimeout(() => t.remove(), (ms || 2400) + 400);
  }

  /* ---------- content check (shown in ?test mode) ---------- */
  function validate() {
    const rooms = G.rooms || [];
    const problems = [];
    if (!rooms.length) problems.push('No rooms in content.js');
    rooms.forEach((room, r) => {
      const where = `Level ${r + 1}`;
      if (!/^\d$/.test(String(room.digit))) problems.push(`${where}: digit must be one number 0–9`);
      if (!(room.puzzles || []).length) problems.push(`${where}: needs at least 1 puzzle (the door opens when all are solved)`);
      (room.puzzles || []).forEach((p, i) => {
        const at = `${where}, puzzle ${i + 1}`;
        if (!PUZZLES[p.type]) problems.push(`${at}: unknown type "${p.type}"`);
        if ((p.type === 'riddle' || p.type === 'decode') && !(p.answers || []).some((a) => normalize(a))) problems.push(`${at}: needs answers with letters or numbers`);
        if (p.type === 'whosaid' && !(p.quotes || []).every((q) => q.by === 'her' || q.by === 'him')) problems.push(`${at}: every quote needs by: 'her' or 'him'`);
        if (p.type === 'photoorder' && !((p.photos || []).length >= 2)) problems.push(`${at}: needs at least 2 photos`);
      });
    });
    const placeholders = (JSON.stringify(G).match(/✏️/g) || []).length;
    if (placeholders) problems.push(`${placeholders} sample texts (marked ✏️) still to replace`);
    return problems;
  }

  function testPanel(problems, code) {
    document.body.append(el('details', { class: 'test-panel' },
      el('summary', { text: `TEST · CODE ${code} · ${problems.length ? problems.length + ' TO FIX' : 'OK'}` }),
      el('ul', {}, problems.map((p) => el('li', { text: p }))),
      el('p', { text: '?reset = start over · ?level=2 = jump to level 2 · remove ?test before sending her the link' })));
  }

  window.UI = {
    isOpen: () => openCount > 0,
    message, memory, puzzle, digit, finale, countdown, toast, validate, testPanel,
    names: NAMES,
    _matches: matches,
  };
})();
