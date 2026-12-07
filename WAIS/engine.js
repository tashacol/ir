const Engine = (() => {
  async function loadData(path) {
    const res = await fetch(path, { cache: 'no-store' });
    if (!res.ok) throw new Error(`بارگذاری نشد: ${path}`);
    return await res.json();
  }
  const shuffle = a => { const x = [...a]; for (let i = x.length-1; i>0; i--){ const j = Math.floor(Math.random()*(i+1)); [x[i],x[j]]=[x[j],x[i]]; } return x; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const randInt = (min, max) => Math.floor(Math.random()*(max-min+1))+min;

  function normalizePersian(t) {
    if (!t) return '';
    return t.replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/\u200c/g,' ')
      .replace(/[ًٌٍَُِّْ]/g,'').replace(/[.,،؛:!؟?«»"']/g,'')
      .replace(/\s+/g,' ').trim().toLowerCase();
  }
  function typedMatch(input, expected) {
    const a = normalizePersian(input);
    if (!a) return false;
    return expected.split('/').map(normalizePersian)
      .some(alt => alt === a || (alt.length>3 && a.includes(alt)) || (a.length>3 && alt.includes(a)));
  }

  // SVG shapes
  const SHAPES = {
    circle:    '<circle cx="50" cy="50" r="42"/>',
    triangle:  '<polygon points="50,8 92,88 8,88"/>',
    square:    '<rect x="10" y="10" width="80" height="80"/>',
    diamond:   '<polygon points="50,8 92,50 50,92 8,50"/>',
    star:      '<polygon points="50,5 61,40 98,40 68,62 79,95 50,75 21,95 32,62 2,40 39,40"/>',
    hexagon:   '<polygon points="50,5 88,28 88,72 50,95 12,72 12,28"/>',
    pentagon:  '<polygon points="50,8 92,42 76,90 24,90 8,42"/>',
    cross:     '<polygon points="38,10 62,10 62,38 90,38 90,62 62,62 62,90 38,90 38,62 10,62 10,38 38,38"/>',
    arrow:     '<polygon points="50,5 90,50 65,50 65,95 35,95 35,50 10,50"/>',
  };
  function renderShape(shape, color, size = 56) {
    return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" style="display:block"><g fill="${color}">${SHAPES[shape]}</g></svg>`;
  }

  // Asymmetric shapes for rotation/mirror tasks
  const TARGET_PATHS = {
    L: 'M 20,20 L 60,20 L 60,40 L 40,40 L 40,80 L 20,80 Z',
    F: 'M 20,20 L 70,20 L 70,35 L 35,35 L 35,50 L 60,50 L 60,65 L 35,65 L 35,85 L 20,85 Z',
    P: 'M 20,20 L 60,20 L 60,55 L 45,55 L 45,80 L 20,80 Z',
    T: 'M 20,20 L 80,20 L 80,35 L 55,35 L 55,85 L 45,85 L 45,35 L 20,35 Z',
    G: 'M 70,20 L 70,40 L 40,40 L 40,60 L 60,60 L 60,50 L 80,50 L 80,80 L 20,80 L 20,20 Z',
  };
  function renderTargetPath(shape, transform = '', size = 100, color = '#4f7cff') {
    return `<svg viewBox="0 0 100 100" width="${size}" height="${size}"><g fill="${color}" transform="${transform}"><path d="${TARGET_PATHS[shape]}"/></g></svg>`;
  }
  const TRANSFORMS = {
    none: '',
    rot90cw: 'rotate(90 50 50)',
    rot90ccw: 'rotate(-90 50 50)',
    rot180: 'rotate(180 50 50)',
    mirrorH: 'scale(-1,1) translate(-100,0)',
    mirrorV: 'scale(1,-1) translate(0,-100)',
  };

  // Matrix generator — deterministic from rule
  function generateMatrix(rule, shapes, colors, size = 3) {
    const grid = [];
    for (let r = 0; r < size; r++) {
      const row = [];
      for (let c = 0; c < size; c++) {
        let shape, color;
        switch (rule) {
          case 'row-shape-col-color': shape = shapes[r]; color = colors[c]; break;
          case 'col-shape-row-color': shape = shapes[c]; color = colors[r]; break;
          case 'diagonal':            { const i = (r+c) % Math.min(shapes.length, colors.length); shape = shapes[i]; color = colors[i]; break; }
          case 'col-shape-cyclic-color': shape = shapes[c]; color = colors[(r+c) % colors.length]; break;
          default: shape = shapes[0]; color = colors[0];
        }
        row.push({ shape, color });
      }
      grid.push(row);
    }
    return grid;
  }

  // Balance solver — assumes unit circle = 1
  function solveBalance(relations, question) {
    const values = { circle: 1 };
    for (let iter = 0; iter < 20; iter++) {
      let changed = false;
      for (const rel of relations) {
        const L = rel.left, R = rel.right;
        const lv = values[L.shape], rv = values[R.shape];
        if (lv !== undefined && rv === undefined) { values[R.shape] = (L.count*lv)/R.count; changed = true; }
        if (rv !== undefined && lv === undefined) { values[L.shape] = (R.count*rv)/L.count; changed = true; }
      }
      if (!changed) break;
    }
    const known = values[question.known.shape] * question.known.count;
    const unit = values[question.unknown];
    if (!unit || !known) return null;
    return Math.round(known / unit);
  }

  // Adaptive
  class Adaptive {
    constructor(start = 1, max = 10, win = 6) { this.level = start; this.max = max; this.win = win; this.history = []; }
    record(ok) {
      this.history.push(ok);
      if (this.history.length > this.win) this.history.shift();
      if (this.history.length === this.win) {
        const acc = this.history.filter(x => x).length / this.win;
        if (acc >= 0.83 && this.level < this.max) { this.level++; this.history = []; return 'up'; }
        if (acc <= 0.34 && this.level > 1) { this.level--; this.history = []; return 'down'; }
      }
      return 'stay';
    }
  }

  // UI helpers
  function hud(id, val) { const el = document.getElementById(id); if (el) el.textContent = val; }
  function progress(pct) { const el = document.getElementById('progress'); if (el) el.style.width = Math.max(0, Math.min(100, pct)) + '%'; }
  function feedback(text, ok) {
    const el = document.getElementById('feedback'); if (!el) return;
    el.className = 'feedback show ' + (ok ? 'correct' : 'wrong');
    el.textContent = text;
  }
  function clearFeedback() { const el = document.getElementById('feedback'); if (!el) return; el.className = 'feedback'; el.textContent = ''; }

  return {
    loadData, shuffle, sleep, randInt, normalizePersian, typedMatch,
    SHAPES, renderShape, TARGET_PATHS, renderTargetPath, TRANSFORMS,
    generateMatrix, solveBalance, Adaptive, hud, progress, feedback, clearFeedback
  };
})();
