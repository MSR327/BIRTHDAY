/* decode: an emoji riddle or a "finish the message" chat bubble, she types the answer.
   Fields: prompt, clue? (big emoji line), bubble? (chat text with ___), bubbleFrom? ('her'|'him'),
           answers[], hints[], successText?, wrongText? */
(function () {
  'use strict';
  window.Puzzles = window.Puzzles || {};
  window.Puzzles.decode = {
    render(root, p, api) {
      const { el } = api;
      // filter(Boolean): drop optional parts that are missing (append() would print "undefined").
      root.append(...[
        el('p', { class: 'prompt', text: p.prompt }),
        p.clue && el('div', { class: 'clue', text: p.clue }),
        p.bubble && el('div', { class: 'bubble-row from-' + (p.bubbleFrom || 'her') },
          el('div', { class: 'bubble from-' + (p.bubbleFrom || 'her'), text: p.bubble })),
        api.answerForm(p),
      ].filter(Boolean));
    },
  };
})();
