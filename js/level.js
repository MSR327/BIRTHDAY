/* ============================================================================
   level.js: builds each level from short terrain pieces, based on how many
   memories and puzzles that room has in content.js.

   Legend:  # ground   = platform (jump up through it)   X block slot
            o floating heart   S start   D door   M him (final level)
   Every level is 9 tiles tall (16px tiles). Ground surface is row 7.
   Jump height ≈ 3 tiles, so every X is placed where she can bump it.
   ========================================================================== */
(function () {
  'use strict';
  const T = 16;
  const ROWS = 9;
  const E = '.';

  const TPL = {
    start: [
      '........', '........', '........', '........', '........', '........',
      '..S.....',
      '########', '########',
    ],
    flat: [
      '......', '......', '......', '......', '......', '......', '......',
      '######', '######',
    ],
    // block over flat ground: jump straight up into it
    block: [
      '.......', '.......', '.......',
      '...X...',
      '.......', '.......', '.......',
      '#######', '#######',
    ],
    // small gap, then a block
    gapBlock: [
      '..........', '..........', '..........',
      '.......X..',
      '...o......', '..........', '..........',
      '##..######', '##..######',
    ],
    // jump onto a platform, block above it
    platBlock: [
      '..........', '..........',
      '......X...',
      '..........', '..........',
      '....====..',
      '..........',
      '##########', '##########',
    ],
    // one step up, block above the step
    stepBlock: [
      '...........', '...........',
      '........X..',
      '...........', '...........', '...........',
      '....#######',
      '###########', '###########',
    ],
    // fillers
    hop: [
      '........', '........', '........',
      '...oo...',
      '........',
      '..====..',
      '........',
      '########', '########',
    ],
    gap: [
      '....', '....', '....', '....',
      '.oo.',
      '....', '....',
      '#..#', '#..#',
    ],
    end: [
      '........', '........', '........', '........', '........',
      '.....D..',
      '........',
      '########', '########',
    ],
    ending: [
      '...........', '...........', '...........', '...........', '...........', '...........',
      '........M..',
      '###########', '###########',
    ],
    wall: Array(ROWS).fill('###'),
  };

  const BLOCK_PIECES = ['block', 'platBlock', 'gapBlock', 'stepBlock'];
  const FILLERS = ['hop', 'flat', 'gap'];

  // Memory first (gentle), then puzzle, alternating.
  function interleave(memories, puzzles) {
    const out = [];
    for (let i = 0; i < Math.max(memories.length, puzzles.length); i++) {
      if (i < memories.length) out.push({ kind: 'memory', ref: i });
      if (i < puzzles.length) out.push({ kind: 'puzzle', ref: i });
    }
    return out;
  }

  function stitch(names) {
    const rows = Array(ROWS).fill('');
    for (const name of names) {
      const piece = TPL[name];
      for (let y = 0; y < ROWS; y++) rows[y] += piece[y];
    }
    return rows;
  }

  function parse(rows, items, levelIndex) {
    const cols = rows[0].length;
    const grid = rows.map((r) => r.split(''));
    const blocks = [];
    const hearts = [];
    let door = null, him = null, spawn = null, k = 0, h = 0;

    // Column-major scan so blocks are numbered left → right.
    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < ROWS; y++) {
        const ch = grid[y][x];
        if (ch === 'X') {
          const item = items[k++];
          grid[y][x] = item ? 'B' : E;
          if (item) blocks.push({ id: `L${levelIndex}${item.kind[0]}${item.ref}`, tx: x, ty: y, kind: item.kind, ref: item.ref, used: false, bump: 0, busy: false });
        } else if (ch === 'o') {
          grid[y][x] = E;
          hearts.push({ id: `L${levelIndex}h${h++}`, x: x * T + 4, y: y * T + 4, got: false });
        } else if (ch === 'D') { grid[y][x] = E; door = { tx: x, ty: y };
        } else if (ch === 'M') { grid[y][x] = E; him = { tx: x, ty: y };
        } else if (ch === 'S') { grid[y][x] = E; spawn = { x: x * T + 3, y: (y + 1) * T - 15 };
        }
      }
    }
    return { cols, rows: ROWS, grid, blocks, hearts, door, him, spawn };
  }

  function build(room, index) {
    const items = interleave(room.memories || [], room.puzzles || []);
    const names = ['start'];
    items.forEach((_, k) => names.push(FILLERS[(k + index) % FILLERS.length], BLOCK_PIECES[(k + index) % BLOCK_PIECES.length]));
    names.push('flat', 'end', 'wall');
    return parse(stitch(names), items, index);
  }

  function buildEnding(index) {
    return parse(stitch(['start', 'hop', 'flat', 'gap', 'flat', 'ending', 'wall']), [], index);
  }

  window.Levels = { T, ROWS, build, buildEnding, _templates: TPL };
})();
