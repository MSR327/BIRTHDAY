/* photoorder: shuffled photos. She taps them in the order they happened.
   Fields: prompt?, photos: ['path', ...] or [{ src, alt? }] listed in the CORRECT order,
           hints[], successText?, wrongText?
   Tap-to-number instead of drag-and-drop: dragging on a phone fights with scrolling. */
(function () {
  'use strict';
  window.Puzzles = window.Puzzles || {};
  window.Puzzles.photoorder = {
    render(root, p, api) {
      const { el } = api;
      const photos = (p.photos || []).map((ph, i) => ({
        src: typeof ph === 'string' ? ph : ph.src,
        alt: (typeof ph === 'object' && ph.alt) || '',
        id: i, // its position in the correct order
      }));
      let picked = [];  // ids in the order she tapped them
      let busy = false;

      const tiles = api.shuffle(photos).map((ph) => {
        const badge = el('span', { class: 'badge', 'aria-hidden': 'true' });
        const tile = el('button', { class: 'photo-tile', type: 'button', onclick: () => tap(ph.id) },
          el('img', { src: ph.src, alt: ph.alt, loading: 'lazy', draggable: 'false' }), badge);
        return { ph, tile, badge };
      });
      const grid = el('div', { class: 'photo-grid' }, tiles.map((t) => t.tile));
      const reset = el('button', { class: 'btn ghost small', type: 'button', onclick: () => { picked = []; update(); } }, 'Start over ↺');

      root.append(el('p', { class: 'prompt', text: p.prompt || 'Tap the photos in the order they happened 📸' }), grid, reset);
      update();

      function tap(id) {
        if (busy) return;
        api.clearFeedback();
        const at = picked.indexOf(id);
        // Tapping an already-numbered photo un-numbers it and everything after it.
        picked = at >= 0 ? picked.slice(0, at) : picked.concat(id);
        update();
        if (picked.length === photos.length) check();
      }

      function update() {
        tiles.forEach(({ ph, tile, badge }) => {
          const pos = picked.indexOf(ph.id);
          badge.textContent = pos >= 0 ? String(pos + 1) : '';
          tile.classList.toggle('picked', pos >= 0);
          tile.setAttribute('aria-label', pos >= 0 ? `Photo, picked as number ${pos + 1}` : 'Photo, not picked yet');
        });
      }

      function check() {
        if (picked.every((id, k) => id === k)) { api.solve(); return; }
        busy = true;
        api.wrong(grid, p.wrongText || 'Not quite the right order. Try again! 🤔');
        setTimeout(() => { picked = []; update(); busy = false; }, 900);
      }
    },
  };
})();
