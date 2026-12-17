/* whosaid: real chat quotes, one at a time. She taps who sent it.
   Fields: prompt?, quotes: [{ text, by: 'her'|'him', context? }], hints[], successText?, wrongText?
   `context` is shown after a correct pick (e.g. "Our first ever message, 3 March, 11:42pm"). */
(function () {
  'use strict';
  window.Puzzles = window.Puzzles || {};
  window.Puzzles.whosaid = {
    render(root, p, api) {
      const { el, names } = api;
      const quotes = p.quotes || [];
      let i = 0;

      const counter = el('p', { class: 'kicker' });
      const bubble = el('div', { class: 'bubble' });
      const row = el('div', { class: 'bubble-row' }, bubble);
      const context = el('p', { class: 'quote-context' });
      const herBtn = el('button', { class: 'btn choice her', type: 'button', onclick: () => choose('her') }, names.her);
      const himBtn = el('button', { class: 'btn choice him', type: 'button', onclick: () => choose('him') }, names.him);
      const choices = el('div', { class: 'choices' }, herBtn, himBtn);
      const nextBtn = el('button', { class: 'btn primary', type: 'button', onclick: advance }, 'Next →');

      root.append(el('p', { class: 'prompt', text: p.prompt || 'Who said it? 👀' }), counter, row, context, choices, nextBtn);

      function show() {
        const q = quotes[i];
        counter.textContent = `Message ${i + 1} of ${quotes.length}`;
        bubble.textContent = q.text;
        bubble.className = 'bubble mystery';
        row.className = 'bubble-row';
        context.hidden = true;
        nextBtn.hidden = true;
        choices.hidden = false;
      }

      function choose(who) {
        const q = quotes[i];
        if (who !== q.by) {
          api.wrong(bubble, q.wrongText || p.wrongText || pickWrong());
          return;
        }
        api.clearFeedback();
        // Slide the bubble to the sender's side, like a real chat.
        bubble.className = 'bubble from-' + q.by;
        row.className = 'bubble-row from-' + q.by;
        choices.hidden = true;
        if (q.context) {
          context.textContent = q.context;
          context.hidden = false;
          nextBtn.hidden = false;  // let her read it at her own pace
        } else {
          setTimeout(advance, 900);
        }
      }

      function advance() {
        i++;
        if (i >= quotes.length) api.solve();
        else show();
      }

      function pickWrong() {
        const lines = ["Wrong 😂 you don't remember who said it?", 'Nope! Look again 👀', 'Hmm, are you sure? 🤨'];
        return lines[Math.floor(Math.random() * lines.length)];
      }

      show();
    },
  };
})();
