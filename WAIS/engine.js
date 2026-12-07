const Engine = (() => {
  async function loadData(path) {
    const res = await fetch(path, { cache: 'no-store' });
    if (!res.ok) throw new Error(`بارگذاری نشد: ${path}`);
    return await res.json();
  }
  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

  // نرمال‌سازی فارسی برای مقایسهٔ متنی
  function normalizePersian(text) {
    if (!text) return '';
    return text
      .replace(/ي/g, 'ی').replace(/ك/g, 'ک')
      .replace(/\u200c/g, ' ')
      .replace(/[ًٌٍَُِّْ]/g, '')
      .replace(/[.,،؛:!؟?«»"']/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }
  // تطبیق متنی با پشتیبانی از چند پاسخ جایگزین با "/"
  function typedMatch(input, expected) {
    const a = normalizePersian(input);
    if (!a) return false;
    const alts = expected.split('/').map(normalizePersian);
    return alts.some(alt => alt === a || (alt.length > 3 && a.includes(alt)) || (a.length > 3 && alt.includes(a)));
  }

  function hud(id, val) { const el = document.getElementById(id); if (el) el.textContent = val; }
  function progress(pct) {
    const el = document.getElementById('progress');
    if (el) el.style.width = Math.max(0, Math.min(100, pct)) + '%';
  }
  function feedback(text, ok) {
    const el = document.getElementById('feedback'); if (!el) return;
    el.className = 'feedback show ' + (ok ? 'correct' : 'wrong');
    el.textContent = text;
  }
  function clearFeedback() {
    const el = document.getElementById('feedback'); if (!el) return;
    el.className = 'feedback'; el.textContent = '';
  }

  class Adaptive {
    constructor(startLevel, maxLevel, windowSize = 6) {
      this.level = startLevel; this.maxLevel = maxLevel;
      this.windowSize = windowSize; this.history = [];
    }
    record(correct) {
      this.history.push(correct);
      if (this.history.length > this.windowSize) this.history.shift();
      if (this.history.length === this.windowSize) {
        const acc = this.history.filter(x => x).length / this.windowSize;
        if (acc >= 0.83 && this.level < this.maxLevel) { this.level++; this.history = []; return 'up'; }
        if (acc <= 0.34 && this.level > 1) { this.level--; this.history = []; return 'down'; }
      }
      return 'stay';
    }
  }
  return { loadData, shuffle, sleep, randInt, normalizePersian, typedMatch, hud, progress, feedback, clearFeedback, Adaptive };
})();
