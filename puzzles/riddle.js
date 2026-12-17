/* riddle: a question (optionally with a photo), she types the answer.
   Fields: prompt, answers[], photo?, placeholder?, hints[], successText?, wrongText? */
(function () {
  'use strict';
  window.Puzzles = window.Puzzles || {};
  window.Puzzles.riddle = {
    render(root, p, api) {
      const { el } = api;
      // filter(Boolean): drop optional parts that are missing (append() would print "undefined").
      root.append(...[
        p.photo && el('img', { class: 'puzzle-photo', src: p.photo, alt: '', loading: 'lazy' }),
        el('p', { class: 'prompt', text: p.prompt }),
        api.answerForm(p),
      ].filter(Boolean));
    },
  };
})();
