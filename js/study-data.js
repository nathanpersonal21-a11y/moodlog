/* Moodlog — Study: data, spaced repetition, weak spots, and a safe numeric check (so the AI never does arithmetic). */
(function () {
  const ML = window.ML, S = ML.S;
  const KEY = 'ml2_study';
  const blank = () => ({ subjects: [], units: [], srs: {}, weak: {} });
  S.study = blank();
  const ST = (ML.study = ML.study || {});

  ST.load = () => { const d = ML.LS.get(KEY, null); S.study = Object.assign(blank(), d || {}); };
  ST.save = () => ML.LS.set(KEY, S.study);

  // ── subjects / units / items ──
  ST.subject = id => S.study.subjects.find(s => s.id === id);
  ST.unit = id => S.study.units.find(u => u.id === id);
  ST.unitsOf = sid => S.study.units.filter(u => u.subjectId === sid);
  ST.itemsOfUnit = u => (u.items || []);
  ST.itemsOfSubject = sid => ST.unitsOf(sid).reduce((a, u) => a.concat(u.items || []), []);
  ST.itemUnit = id => S.study.units.find(u => (u.items || []).some(i => i.id === id));
  ST.counts = items => ({
    steps: items.filter(i => i.type === 'steps').length,
    card: items.filter(i => i.type === 'card').length,
    tf: items.filter(i => i.type === 'tf').length
  });

  ST.addSubject = (name, kind) => {
    name = String(name || '').trim().slice(0, 40); if (!name) return null;
    const ex = S.study.subjects.find(s => s.name.toLowerCase() === name.toLowerCase()); if (ex) return ex;
    const s = { id: ML.uid(), name, kind: kind === 'text' ? 'text' : 'math', method: '', created: Date.now() };
    S.study.subjects.push(s); ST.save(); return s;
  };
  ST.addUnit = (subjectId, name, data) => {
    const u = Object.assign({ id: ML.uid(), subjectId, name: String(name || 'Untitled unit').trim().slice(0, 60), created: Date.now(), sources: [], flags: [], items: [] }, data || {});
    S.study.units.push(u); ST.save(); return u;
  };
  ST.deleteUnit = id => {
    const u = ST.unit(id); if (!u) return;
    (u.items || []).forEach(i => delete S.study.srs[i.id]);
    S.study.units = S.study.units.filter(x => x.id !== id); ST.save();
  };
  ST.deleteSubject = id => {
    ST.unitsOf(id).forEach(u => ST.deleteUnit(u.id));
    S.study.subjects = S.study.subjects.filter(s => s.id !== id); delete S.study.weak[id]; ST.save();
  };

  // ── spaced repetition (Leitner boxes) ──
  const DAYS = [0, 1, 2, 4, 8, 16];
  ST.rate = (itemId, ok) => {
    const r = S.study.srs[itemId] || { box: 0, due: 0, seen: 0, miss: 0 };
    r.seen++; if (!ok) r.miss++;
    r.box = ok ? Math.min(5, r.box + 1) : 1;
    r.due = ok ? Date.now() + DAYS[r.box] * 86400000 : Date.now() + 10 * 60000;
    r.last = Date.now();
    S.study.srs[itemId] = r; ST.save();
  };
  ST.isDue = id => { const r = S.study.srs[id]; return !!r && r.due <= Date.now(); };
  ST.dueItems = items => items.filter(i => ST.isDue(i.id));
  ST.newItems = items => items.filter(i => !S.study.srs[i.id]);

  // ── weak spots (mistake types) ──
  ST.miss = (sid, tag) => {
    tag = String(tag || '').trim().toLowerCase(); if (!tag) return;
    const w = S.study.weak[sid] || (S.study.weak[sid] = {});
    const t = w[tag] || (w[tag] = { n: 0, last: 0 }); t.n++; t.last = Date.now(); ST.save();
  };
  ST.weakList = sid => { const w = S.study.weak[sid] || {}; return Object.keys(w).map(k => ({ tag: k, n: w[k].n, last: w[k].last })).sort((a, b) => b.n - a.n || b.last - a.last); };
  ST.clearWeak = (sid, tag) => { if (S.study.weak[sid]) { delete S.study.weak[sid][tag]; ST.save(); } };
  // items that practise a given mistake type
  ST.itemsForTags = (sid, tags) => {
    const set = new Set(tags.map(t => t.toLowerCase()));
    return ST.itemsOfSubject(sid).filter(i => {
      if (i.type === 'steps') return (i.parts || []).some(p => (p.steps || []).some(s => (s.options || []).some(o => !o.ok && set.has(String(o.tag || '').toLowerCase()))));
      return set.has(String(i.topic || '').toLowerCase());
    });
  };

  // ── safe numeric integral: the AI supplies an expression, the phone does the arithmetic ──
  const FN = { sin: 'Math.sin', cos: 'Math.cos', tan: 'Math.tan', asin: 'Math.asin', acos: 'Math.acos', atan: 'Math.atan', sqrt: 'Math.sqrt', exp: 'Math.exp', ln: 'Math.log', log: 'Math.log10', abs: 'Math.abs', pow: 'Math.pow', pi: 'Math.PI', e: 'Math.E' };
  function compile(expr, v) {
    let src = String(expr == null ? '' : expr).replace(/Math\./g, '').replace(/\^/g, '**');
    if (!src.trim() || /[^0-9a-zA-Z_+\-*/().,\s]/.test(src) || /\d[eE][+-]?\d/.test(src)) return null;
    let bad = false;
    src = src.replace(/[A-Za-z_][A-Za-z_0-9]*/g, m => { if (v && m === v) return 'X'; if (FN[m]) return FN[m]; bad = true; return m; });
    if (bad) return null;
    try { return new Function('X', '"use strict";return (' + src + ');'); } catch (e) { return null; }
  }
  const num = x => { const f = compile(x, null); if (!f) return NaN; try { return +f(0); } catch (e) { return NaN; } };
  ST.numInt = (expr, v, a, b) => {
    const f = compile(expr, v); const A = typeof a === 'number' ? a : num(a), B = typeof b === 'number' ? b : num(b);
    if (!f || !isFinite(A) || !isFinite(B) || A === B) return null;
    try {
      const n = 4000, h = (B - A) / n; let sum = f(A) + f(B);
      for (let i = 1; i < n; i++) sum += f(A + i * h) * (i % 2 ? 4 : 2);
      const val = sum * h / 3; return isFinite(val) ? val : null;
    } catch (e) { return null; }
  };
  ST.fmtNum = x => { const r = Math.round(x * 100) / 100; return (Object.is(r, -0) ? 0 : r).toLocaleString('en-US', { maximumFractionDigits: 2 }); };
})();
