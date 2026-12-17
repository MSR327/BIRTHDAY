/* ============================================================================
   audio.js: 8-bit sound effects synthesized live (no sound files), plus
   your song through an <audio> element. Phones only allow sound after a tap,
   so Sfx.unlock() is called on her first button press.
   ========================================================================== */
(function () {
  'use strict';
  let ctx = null;
  let muted = false;
  const music = document.getElementById('music');

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol || 0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  const seq = (notes, type, vol) => notes.forEach(([f, d, at]) => tone(f, d, type, vol, null, at));

  function startMusic() {
    if (!music || !music.getAttribute('src') || muted) return;
    music.volume = 0.55;
    music.play().catch(() => {});
  }

  window.Sfx = {
    unlock: ensure,
    jump: () => tone(280, 0.16, 'square', 0.05, 620),
    bump: () => tone(110, 0.09, 'square', 0.07, 70),
    coin: () => seq([[988, 0.07, 0], [1319, 0.2, 0.07]], 'square', 0.045),
    pop: () => seq([[523, 0.07, 0], [659, 0.07, 0.07], [784, 0.07, 0.14], [1047, 0.14, 0.21]], 'square', 0.045),
    wrong: () => tone(170, 0.28, 'sawtooth', 0.05, 90),
    correct: () => seq([[523, 0.1, 0], [659, 0.1, 0.1], [784, 0.1, 0.2], [1047, 0.3, 0.3]], 'square', 0.05),
    door: () => seq([[392, 0.12, 0], [523, 0.12, 0.12], [659, 0.12, 0.24], [784, 0.12, 0.36], [1047, 0.4, 0.48]], 'triangle', 0.12),
    fall: () => tone(700, 0.45, 'triangle', 0.07, 110),
    type: () => tone(760, 0.025, 'square', 0.018),
    fanfare: () => seq([[523, 0.12, 0], [523, 0.12, 0.14], [523, 0.12, 0.28], [698, 0.5, 0.42], [784, 0.15, 0.95], [698, 0.15, 1.1], [784, 0.7, 1.25]], 'square', 0.05),
    startMusic,
    get muted() { return muted; },
    setMuted(m) {
      muted = m;
      if (!music) return;
      if (m) music.pause(); else startMusic();
    },
  };
})();
