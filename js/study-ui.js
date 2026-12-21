/* Moodlog — Study tab screens: subjects, units, step-by-step, flashcards, true/false, review, weak spots */
(function () {
  const ML = window.ML, S = ML.S, ST = ML.study, $ = ML.$;
  const h = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const shuf = a => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); const t = a[k]; a[k] = a[j]; a[j] = t; } return a; };
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

  // text with $math$ (KaTeX is bundled, so it works offline). "\$" is a literal dollar sign.
  const mx = (node, str) => {
    str = String(str == null ? '' : str).replace(/\\\$/g, '\uE000');
    const segs = str.split('$');
    if (segs.length % 2 === 0) { node.appendChild(document.createTextNode(str.replace(/\uE000/g, '$'))); return node; }
    segs.forEach((s, k) => {
      if (!s) return;
      if (k % 2 === 1) {
        const sp = document.createElement('span'), m = s.replace(/\uE000/g, '\\$');
        if (window.katex) { try { window.katex.render(m, sp, { throwOnError: false }); } catch (e) { sp.textContent = m; } } else sp.textContent = m;
        node.appendChild(sp);
      } else node.appendChild(document.createTextNode(s.replace(/\uE000/g, '$')));
    });
    return node;
  };
  const mxe = (cls, str, tag) => mx(h(tag || 'div', cls), str);

  // ── navigation inside the tab ──
  let nav = [{ v: 'home' }];
  const cur = () => nav[nav.length - 1];
  const go = v => { nav.push(v); render(); };
  const back = () => { if (nav.length > 1) nav.pop(); render(); };
  const root = () => $('#study-body');
  const hdr = (title, o) => {
    o = o || {}; const d = h('div', 'st-hdr');
    if (o.back) { const b = h('button', 'btn-back', '←'); b.setAttribute('aria-label', 'Back'); b.onclick = o.onBack || back; d.appendChild(b); }
    d.appendChild(h('div', 'st-title', title)); (o.actions || []).forEach(a => d.appendChild(a)); return d;
  };
  const btn = (cls, text, fn) => { const b = h('button', cls, text); b.onclick = fn; return b; };
  const row = (title, sub, badge, fn) => {
    const r = h('button', 'st-row'); const m = h('div', 'st-row-main'); m.appendChild(h('div', 'st-row-t', title)); if (sub) m.appendChild(h('div', 'st-row-s', sub)); r.appendChild(m);
    if (badge) r.appendChild(h('span', 'st-badge', badge)); r.appendChild(h('span', 'st-chev', '›')); r.onclick = fn; return r;
  };
  const countText = items => { const c = ST.counts(items), p = []; if (c.steps) p.push(plural(c.steps, 'problem')); if (c.card) p.push(plural(c.card, 'card')); if (c.tf) p.push(plural(c.tf, 'T/F')); return p.join(' · ') || 'Empty'; };

  ST.init = () => { ST.load(); };
  const views = {};
  function render() {
    const b = root(); if (!b) return;
    if (cur().v === 'run') { nav.pop(); }
    b.textContent = ''; const v = cur(); (views[v.v] || home)(b, v);
  }
  ST.render = () => render();
  ST.home = () => { nav = [{ v: 'home' }]; render(); };

  // ── home ──
  function home(b) {
    const plus = h('button', 'btn-icon', '＋'); plus.setAttribute('aria-label', 'Add materials'); plus.onclick = () => openAdd();
    b.appendChild(hdr('Study', { actions: [plus] }));
    if (!(S.settings.geminiKey || '').trim()) {
      const c = h('div', 'card st-note'); c.appendChild(h('div', '', 'To make questions from your materials, add a free Gemini key first.'));
      c.appendChild(btn('btn-secondary', 'Set up in Settings', () => ML.showTab('settings'))); b.appendChild(c);
    }
    const all = S.study.units.reduce((a, u) => a.concat(u.items || []), []), due = ST.dueItems(all);
    if (due.length) { const c = h('div', 'card st-due'); c.appendChild(h('div', 'st-due-t', plural(due.length, 'item') + ' ready to review')); c.appendChild(btn('btn-primary', 'Review now', () => runSession('Review', shuf(due).slice(0, 15)))); b.appendChild(c); }
    if (!S.study.subjects.length) {
      const c = h('div', 'card st-empty'); c.appendChild(h('div', 'st-empty-t', 'Your study space'));
      c.appendChild(h('div', 'hint', 'Add a photo, PDF, slides or notes. Gemini turns them into flashcards, true/false and step-by-step problems where you tap each move instead of typing.'));
      c.appendChild(btn('btn-primary', 'Add materials', () => openAdd())); b.appendChild(c); return;
    }
    S.study.subjects.forEach(s => {
      const items = ST.itemsOfSubject(s.id), d = ST.dueItems(items).length, w = ST.weakList(s.id).length;
      const sub = plural(ST.unitsOf(s.id).length, 'unit') + ' · ' + countText(items);
      b.appendChild(row(s.name, sub, d ? d + ' due' : (w ? plural(w, 'weak spot') : ''), () => go({ v: 'subject', sid: s.id, tab: 'units' })));
    });
    b.appendChild(btn('btn-secondary', '＋ Add materials', () => openAdd()));
  }

  // ── subject ──
  function subject(b, v) {
    const s = ST.subject(v.sid); if (!s) { nav = [{ v: 'home' }]; return render(); }
    const gear = h('button', 'btn-icon', '⚙'); gear.setAttribute('aria-label', 'Subject settings'); gear.onclick = () => subjectSheet(s);
    b.appendChild(hdr(s.name, { back: true, actions: [gear] }));
    const seg = h('div', 'st-seg');
    [['units', 'Units'], ['practice', 'Practice'], ['weak', 'Weak spots']].forEach(t => { const x = h('button', v.tab === t[0] ? 'on' : '', t[1]); x.onclick = () => { v.tab = t[0]; render(); }; seg.appendChild(x); });
    b.appendChild(seg);
    const items = ST.itemsOfSubject(s.id);
    if (v.tab === 'units') {
      const us = ST.unitsOf(s.id); if (!us.length) b.appendChild(h('div', 'hint', 'No units yet.'));
      us.forEach(u => b.appendChild(row(u.name, countText(u.items || []), ST.dueItems(u.items || []).length ? ST.dueItems(u.items || []).length + ' due' : '', () => go({ v: 'unit', uid: u.id, off: [] }))));
      b.appendChild(btn('btn-secondary', '＋ Add materials to ' + s.name, () => openAdd(s.id)));
      if (s.kind === 'math') {
        const c = h('div', 'card st-note'); c.appendChild(h('div', 'st-row-t', 'My method')); c.appendChild(h('div', 'hint', s.method ? 'New problems follow the method you saved.' : 'Show the app how you solve problems and it will copy your steps and notation.'));
        c.appendChild(btn('btn-secondary', s.method ? 'Edit my method' : 'Teach it my method', () => methodSheet(s))); b.appendChild(c);
      }
    } else if (v.tab === 'practice') {
      const due = ST.dueItems(items), fresh = ST.newItems(items);
      if (!items.length) b.appendChild(h('div', 'hint', 'Add materials first.'));
      else {
        b.appendChild(modeBtn('Review what’s due', due.length ? plural(due.length, 'item') + ' ready' : 'Nothing due right now', due.length, () => runSession('Review', shuf(due).slice(0, 15))));
        b.appendChild(modeBtn('Mixed practice', '10 items from every unit', items.length, () => runSession('Mixed practice', shuf(due.concat(shuf(fresh)).concat(shuf(items.filter(i => !due.includes(i) && !fresh.includes(i))))).filter((x, k, a) => a.indexOf(x) === k).slice(0, 10))));
        const c = ST.counts(items);
        if (c.steps) b.appendChild(modeBtn('All step-by-step problems', plural(c.steps, 'problem'), c.steps, () => runSession('Step by step', items.filter(i => i.type === 'steps'))));
        if (c.card) b.appendChild(modeBtn('All flashcards', plural(c.card, 'card'), c.card, () => runSession('Flashcards', shuf(items.filter(i => i.type === 'card')))));
        if (c.tf) b.appendChild(modeBtn('All true / false', plural(c.tf, 'statement'), c.tf, () => runSession('True / false', shuf(items.filter(i => i.type === 'tf')))));
      }
    } else {
      const w = ST.weakList(s.id);
      if (!w.length) b.appendChild(h('div', 'hint', 'Nothing here yet. When you pick a wrong step or miss a card, the mistake type shows up so you can practise it.'));
      w.forEach(x => {
        const r = h('div', 'st-row static'); const m = h('div', 'st-row-main'); m.appendChild(h('div', 'st-row-t', x.tag)); m.appendChild(h('div', 'st-row-s', plural(x.n, 'miss') + ' · ' + ST.itemsForTags(s.id, [x.tag]).length + ' to practise'));
        r.appendChild(m); const c = h('button', 'btn-small', 'Clear'); c.onclick = () => { ST.clearWeak(s.id, x.tag); render(); }; r.appendChild(c); b.appendChild(r);
      });
      if (w.length) b.appendChild(btn('btn-primary', 'Practise my weak spots', () => { const its = ST.itemsForTags(s.id, w.slice(0, 5).map(x => x.tag)); if (!its.length) return ML.toast('No questions match these yet'); runSession('Weak spots', shuf(its).slice(0, 10)); }));
    }
  }
  const modeBtn = (t, sub, n, fn) => { const b = h('button', 'st-mode'); b.appendChild(h('div', 'st-row-t', t)); b.appendChild(h('div', 'st-row-s', sub)); b.onclick = () => { if (!n) return ML.toast('Nothing to practise here yet'); fn(); }; return b; };

  // ── unit ──
  function unit(b, v) {
    const u = ST.unit(v.uid); if (!u) { back(); return; }
    const sub = ST.subject(u.subjectId);
    const del = h('button', 'btn-icon', '✕'); del.setAttribute('aria-label', 'Delete unit'); del.style.color = 'var(--danger)';
    del.onclick = async () => { if (await ML.confirm('Delete unit?', '“' + u.name + '” and its questions will be removed.', 'Delete', true)) { ST.deleteUnit(u.id); nav.pop(); render(); } };
    b.appendChild(hdr(u.name, { back: true, actions: [del] }));
    (u.flags || []).forEach(f => b.appendChild(h('div', 'st-flag', '⚠ ' + f)));
    const srcs = u.sources || [];
    if (srcs.length > 1) {
      b.appendChild(h('div', 'field-label', 'Sources (tap to include or leave out)'));
      const ch = h('div', 'chips'); srcs.forEach(n => { const c = h('button', 'chip' + (v.off.includes(n) ? '' : ' on'), n); c.onclick = () => { v.off = v.off.includes(n) ? v.off.filter(x => x !== n) : v.off.concat(n); render(); }; ch.appendChild(c); }); b.appendChild(ch);
    }
    const items = (u.items || []).filter(i => !(i.src && v.off.some(n => i.src.indexOf(n) >= 0)));
    const c = ST.counts(items), due = ST.dueItems(items);
    if (c.steps) b.appendChild(modeBtn('Solve step by step', plural(c.steps, 'problem') + ' · tap each move', c.steps, () => runSession(u.name, items.filter(i => i.type === 'steps'))));
    if (c.card) b.appendChild(modeBtn('Flashcards', plural(c.card, 'card'), c.card, () => runSession(u.name, shuf(items.filter(i => i.type === 'card')))));
    if (c.tf) b.appendChild(modeBtn('True / false', plural(c.tf, 'statement'), c.tf, () => runSession(u.name, shuf(items.filter(i => i.type === 'tf')))));
    b.appendChild(modeBtn('Review what’s due', due.length ? plural(due.length, 'item') + ' ready' : 'Nothing due right now', due.length, () => runSession('Review', shuf(due))));
    b.appendChild(btn('btn-secondary', '＋ Add more materials', () => openAdd(sub && sub.id, u.name)));
  }

  views.home = home; views.subject = subject; views.unit = unit;

  // ── sessions: a queue of items of any type ──
  function runSession(title, items) {
    if (!items.length) return ML.toast('Nothing to practise here yet');
    nav.push({ v: 'run' }); const q = items.slice(); let idx = 0; const res = { ok: 0, miss: 0, missed: [], tags: {} };
    const quit = () => { nav.pop(); render(); };
    function step() {
      const b = root(); b.textContent = '';
      if (idx >= q.length) return summary(b);
      b.appendChild(hdr(title, { back: true, onBack: quit }));
      const bar = h('div', 'st-bar'); const f = document.createElement('i'); f.style.width = (idx / q.length * 100) + '%'; bar.appendChild(f); b.appendChild(bar);
      b.appendChild(h('div', 'st-prog', 'Item ' + (idx + 1) + ' of ' + q.length));
      const box = h('div', 'st-box'); b.appendChild(box); const it = q[idx];
      const done = (ok, tags) => { ST.rate(it.id, ok); if (ok) res.ok++; else { res.miss++; res.missed.push(it); } (tags || []).forEach(t => { res.tags[t] = (res.tags[t] || 0) + 1; }); idx++; step(); };
      ({ card: runCard, tf: runTf, steps: runSteps })[it.type](it, box, done);
      document.getElementById('tab-study').querySelector('.scroll').scrollTop = 0;
    }
    function summary(b) {
      b.appendChild(hdr('Done', { back: true, onBack: quit }));
      const c = h('div', 'card st-sum'); c.appendChild(h('div', 'st-sum-n', res.ok + ' of ' + q.length)); c.appendChild(h('div', 'hint', res.miss ? 'right the first time. The rest are scheduled to come back soon.' : 'right the first time. Nice.')); b.appendChild(c);
      const tags = Object.keys(res.tags); if (tags.length) { b.appendChild(h('div', 'field-label', 'Mistake types this round')); const ch = h('div', 'chips'); tags.forEach(t => ch.appendChild(h('span', 'chip static', t + (res.tags[t] > 1 ? ' ×' + res.tags[t] : '')))); b.appendChild(ch); }
      if (res.missed.length) b.appendChild(btn('btn-primary', 'Practise the ones I missed', () => { nav.pop(); runSession(title, res.missed); }));
      b.appendChild(btn('btn-secondary', 'Back', quit)); ML.haptic('bump');
    }
    step();
  }
  const sidOf = it => (ST.itemUnit(it.id) || {}).subjectId;
  const srcLine = it => it.src ? h('div', 'st-src', 'Source: ' + it.src) : null;

  function runCard(it, box, done) {
    if (it.topic) box.appendChild(h('div', 'st-topic', it.topic));
    const c = h('div', 'card st-card'), ci = h('div', 'st-card-in'); mx(ci, it.front); c.appendChild(ci); box.appendChild(c);
    const rev = h('div'); box.appendChild(rev);
    const show = btn('btn-primary', 'Show answer', () => {
      c.classList.add('flip'); ci.textContent = ''; mx(ci, it.back); show.remove();
      const s = srcLine(it); if (s) rev.appendChild(s);
      const r = h('div', 'st-two'); r.appendChild(btn('btn-secondary st-miss', 'Missed it', () => { ST.miss(sidOf(it), it.topic || 'general'); done(false, [it.topic || 'general']); })); r.appendChild(btn('btn-primary', 'Got it', () => done(true))); rev.appendChild(r);
    }); box.appendChild(show);
  }

  function runTf(it, box, done) {
    if (it.topic) box.appendChild(h('div', 'st-topic', it.topic));
    const c = h('div', 'card st-card'), ci = h('div', 'st-card-in'); mx(ci, it.statement); c.appendChild(ci); box.appendChild(c);
    const two = h('div', 'st-two'), fb = h('div', 'st-fb'); fb.setAttribute('aria-live', 'polite'); let locked = false;
    const pick = val => b => {
      if (locked) return; locked = true; const ok = val === it.answer;
      two.querySelectorAll('button').forEach(x => x.classList.add('lock')); b.classList.add(ok ? 'good' : 'bad');
      fb.className = 'st-fb ' + (ok ? 'ok' : 'no'); fb.textContent = ''; fb.appendChild(h('b', '', ok ? 'Right. ' : 'It’s ' + (it.answer ? 'true' : 'false') + '. ')); mx(fb, it.why || '');
      const s = srcLine(it); if (s) box.appendChild(s);
      if (!ok) ST.miss(sidOf(it), it.topic || 'general');
      box.appendChild(btn('btn-primary', 'Next', () => done(ok, ok ? [] : [it.topic || 'general'])));
    };
    [['True', true], ['False', false]].forEach(p => { const x = h('button', 'st-tf', p[0]); x.onclick = () => pick(p[1])(x); two.appendChild(x); });
    box.appendChild(two); box.appendChild(fb);
  }

  function runSteps(it, box, done) {
    const list = []; it.parts.forEach((p, pi) => p.steps.forEach((s, si) => list.push({ p, pi, s, last: si === p.steps.length - 1 })));
    const mistakes = [], sid = sidOf(it); let i = 0, hn = 0, locked = false, order = [];
    const enter = () => { hn = 0; locked = false; order = shuf(list[i].s.options); };
    const checkBox = p => { if (!p.check) return null; const c = h('div', 'st-check'); c.textContent = 'Calculator check (definite integral from ' + p.check.a + ' to ' + p.check.b + '): ≈ ' + ST.fmtNum(p.check.value) + (p.check.unit ? ' ' + p.check.unit : ''); return c; };
    const partHead = p => { if (!p.label && !p.prompt) return null; const d = h('div', 'st-pt'); mx(d, (p.label ? 'Part ' + p.label : '') + (p.label && p.prompt ? ': ' : '') + (p.prompt || '')); return d; };
    function draw() {
      box.textContent = '';
      box.appendChild(mxe('st-prob', it.problem));
      let lastPart = -1;
      for (let k = 0; k < i; k++) {
        const e = list[k]; if (e.pi !== lastPart) { lastPart = e.pi; const ph = partHead(e.p); if (ph) box.appendChild(ph); }
        box.appendChild(mxe('st-wk', e.s.done)); if (e.last) { const c = checkBox(e.p); if (c) box.appendChild(c); }
      }
      if (i >= list.length) return finish();
      const cu = list[i]; if (cu.pi !== lastPart) { const ph = partHead(cu.p); if (ph) box.appendChild(ph); }
      box.appendChild(h('div', 'st-count', 'Step ' + (i + 1) + ' of ' + list.length));
      box.appendChild(mxe('st-q', cu.s.ask));
      const fb = h('div', 'st-fb'); fb.setAttribute('aria-live', 'polite'); fb.setAttribute('aria-atomic', 'true');
      const act = h('div', 'st-two');
      order.forEach(o => {
        const bt = h('button', 'st-opt'); mx(bt, o.t); box.appendChild(bt);
        bt.onclick = () => {
          if (locked || bt.classList.contains('bad')) return;
          if (o.ok) {
            locked = true; bt.classList.add('good'); fb.className = 'st-fb ok'; fb.textContent = ''; mx(fb, o.why);
            const s = cu.s.src ? h('div', 'st-src', 'Source: ' + cu.s.src) : null; if (s) box.appendChild(s);
            act.textContent = ''; act.appendChild(btn('btn-primary', i === list.length - 1 ? 'See my work' : 'Next step', () => { i++; if (i < list.length) enter(); draw(); }));
          } else { bt.classList.add('bad'); fb.className = 'st-fb no'; fb.textContent = ''; mx(fb, o.why + ' Try another.'); mistakes.push(o.tag); ST.miss(sid, o.tag); ML.haptic('tick'); }
        };
      });
      box.appendChild(fb);
      const hb = btn('btn-secondary', 'Hint', () => { const hs = cu.s.hints || []; fb.className = 'st-fb hint-on'; fb.textContent = 'Hint: ' + (hs.length ? hs[Math.min(hn, hs.length - 1)] : 'Read the step again and think about which rule applies.'); hn++; hb.textContent = 'More help'; });
      act.appendChild(hb); box.appendChild(act);
    }
    function finish() {
      const tags = [...new Set(mistakes)];
      box.appendChild(h('div', 'st-done', 'That’s your full solution path, ready to copy.'));
      box.appendChild(h('div', 'hint', tags.length ? 'Mistake types this time: ' + tags.join(', ') : 'No wrong turns.'));
      box.appendChild(btn('btn-primary', 'Continue', () => done(!mistakes.length, tags)));
    }
    enter(); draw();
  }

  const sheet = (title, html, mount) => ML.sheet(title, html, (el, close) => { el.classList.add('st-sheet'); mount(el, close); });

  // ── adding materials ──
  const hasKey = () => !!(S.settings.geminiKey || '').trim();
  function openAdd(sid, unitName) {
    let files = [];
    sheet('Add study materials', '<div class="hint">Photos, PDFs, Word, PowerPoint or text. They’re sent to Gemini to read, and only the questions are kept on this phone.</div>' +
      (hasKey() ? '' : '<div class="card st-note"><div class="hint">First, paste your free Gemini key (get one at aistudio.google.com/app/apikey).</div><input type="password" class="input mono" id="sa-key" placeholder="Gemini API key" autocomplete="off" style="font-size:12.5px"><button class="btn-secondary" id="sa-keysave">Save key</button></div>') +
      '<button class="btn-secondary" id="sa-pick">Choose files or photos</button><input type="file" id="sa-in" multiple accept="image/*,.pdf,.docx,.pptx,.txt,.md,.csv" style="display:none"><div id="sa-files" class="st-files"></div><textarea class="ta" id="sa-notes" placeholder="…or paste notes here" style="min-height:90px"></textarea><button class="btn-primary" id="sa-go">Read my materials</button><div class="hint" id="sa-msg"></div>', (el, close) => {
      const msg = $('#sa-msg', el), list = () => { const f = $('#sa-files', el); f.textContent = ''; files.forEach((x, k) => { const r = h('div', 'st-file', x.name); const rm = h('button', 'btn-small', 'Remove'); rm.onclick = () => { files.splice(k, 1); list(); }; r.appendChild(rm); f.appendChild(r); }); };
      const ks = $('#sa-keysave', el); if (ks) ks.onclick = () => { const v = $('#sa-key', el).value.trim(); if (!v) return; S.settings.geminiKey = v; ML.save('settings'); ks.parentNode.remove(); ML.toast('Key saved on this phone'); };
      $('#sa-pick', el).onclick = () => $('#sa-in', el).click();
      $('#sa-in', el).onchange = e => { files = files.concat(Array.from(e.target.files)); e.target.value = ''; list(); };
      $('#sa-go', el).onclick = async () => {
        if (!hasKey()) { msg.textContent = 'Save your Gemini key first.'; return; }
        const go = $('#sa-go', el); go.disabled = true; msg.textContent = 'Reading your materials…';
        try {
          const read = await ST.ai.readFiles(files, $('#sa-notes', el).value); msg.textContent = 'Working out what this is…';
          const info = await ST.ai.analyze(read.parts); close(); confirmSheet(read, info, sid, unitName);
        } catch (e) { msg.textContent = '⚠ ' + e.message; go.disabled = false; }
      };
    });
  }

  function confirmSheet(read, info, sid, unitName) {
    const subs = S.study.subjects, match = sid ? ST.subject(sid) : subs.find(s => s.name.toLowerCase() === info.subject.toLowerCase());
    const opts = subs.map(s => '<option value="' + ML.esc(s.id) + '"' + (match && match.id === s.id ? ' selected' : '') + '>' + ML.esc(s.name) + '</option>').join('') + '<option value=""' + (match ? '' : ' selected') + '>New subject…</option>';
    sheet('Where should this go?', (read.warn.length ? '<div class="st-flag">' + read.warn.map(ML.esc).join('<br>') + '</div>' : '') +
      '<div><div class="field-label">Subject</div><select class="select" id="sc-sub">' + opts + '</select><input class="input" id="sc-new" placeholder="Subject name" value="' + ML.esc(info.subject) + '" style="margin-top:.5rem"></div>' +
      '<div><div class="field-label">Unit</div><input class="input" id="sc-unit" value="' + ML.esc(unitName || info.unit) + '"></div>' +
      '<div><div class="field-label">Type of subject</div><select class="select" id="sc-kind"><option value="math"' + (info.kind === 'math' ? ' selected' : '') + '>Math or problem solving</option><option value="text"' + (info.kind === 'text' ? ' selected' : '') + '>Reading, law, history, science facts</option></select></div>' +
      '<div><div class="field-label">Make</div><div class="chips"><button class="chip on" data-k="steps">Step-by-step</button><button class="chip on" data-k="cards">Flashcards</button><button class="chip on" data-k="tf">True / false</button></div></div>' +
      '<button class="btn-primary" id="sc-go">Make study set</button><div class="hint" id="sc-msg"></div>', (el, close) => {
      const sel = $('#sc-sub', el), nw = $('#sc-new', el), make = { steps: true, cards: true, tf: true };
      const sync = () => { nw.style.display = sel.value ? 'none' : ''; }; sel.onchange = sync; sync();
      el.querySelectorAll('.chip[data-k]').forEach(c => c.onclick = () => { make[c.dataset.k] = !make[c.dataset.k]; c.classList.toggle('on', make[c.dataset.k]); });
      $('#sc-go', el).onclick = async () => {
        const go = $('#sc-go', el), msg = $('#sc-msg', el), kind = $('#sc-kind', el).value;
        if (!make.steps && !make.cards && !make.tf) { msg.textContent = 'Pick at least one thing to make.'; return; }
        const name = $('#sc-unit', el).value.trim() || info.unit, sName = nw.value.trim();
        if (!sel.value && !sName) { msg.textContent = 'Give the subject a name.'; return; }
        go.disabled = true;
        try {
          const subj = sel.value ? ST.subject(sel.value) : ST.addSubject(sName, kind);
          const out = await ST.ai.build({ parts: read.parts, unit: name, kind, topics: info.topics, make, method: subj.method }, t => { msg.textContent = t; });
          if (!out.items.length) throw new Error('Nothing usable came back. Try a clearer photo or more material.');
          let u = ST.unitsOf(subj.id).find(x => x.name.toLowerCase() === name.toLowerCase());
          if (u) { u.items = (u.items || []).concat(out.items); u.sources = [...new Set((u.sources || []).concat(read.names))]; u.flags = (u.flags || []).concat(out.flags); ST.save(); }
          else u = ST.addUnit(subj.id, name, { sources: read.names, flags: out.flags, items: out.items });
          close(); ML.toast('Made ' + out.items.length + ' items' + (out.dropped ? ' (' + out.dropped + ' dropped by the check)' : ''), 4000);
          nav = [{ v: 'home' }, { v: 'subject', sid: subj.id, tab: 'units' }, { v: 'unit', uid: u.id, off: [] }]; ML.showTab('study');
        } catch (e) { msg.textContent = '⚠ ' + e.message; go.disabled = false; }
      };
    });
  }

  function subjectSheet(s) {
    sheet('Subject settings', '<div><div class="field-label">Name</div><input class="input" id="ss-name" value="' + ML.esc(s.name) + '" maxlength="40"></div><div><div class="field-label">Type</div><select class="select" id="ss-kind"><option value="math"' + (s.kind === 'math' ? ' selected' : '') + '>Math or problem solving</option><option value="text"' + (s.kind === 'text' ? ' selected' : '') + '>Reading, law, history, science facts</option></select></div><button class="btn-primary" id="ss-save">Save</button><button class="btn-danger" id="ss-del">Delete subject</button>', (el, close) => {
      $('#ss-save', el).onclick = () => { s.name = $('#ss-name', el).value.trim() || s.name; s.kind = $('#ss-kind', el).value; ST.save(); close(); render(); };
      $('#ss-del', el).onclick = async () => { close(); if (await ML.confirm('Delete subject?', '“' + s.name + '” and everything in it will be removed from this phone.', 'Delete', true)) { ST.deleteSubject(s.id); nav = [{ v: 'home' }]; render(); } };
    });
  }

  // "my method": describe it by hand or from a photo of your own worked solution
  function methodSheet(s) {
    sheet('My method', '<div class="hint">Upload a photo or PDF of one problem you solved your way. Gemini writes down how you work, and new problems copy it. You can edit the text.</div><button class="btn-secondary" id="sm-pick">Choose a worked example</button><input type="file" id="sm-in" accept="image/*,.pdf" style="display:none"><textarea class="ta" id="sm-text" placeholder="e.g. Solve for dt first, substitute, factor, cross out, then power rule written as (3/2)/(4/3)." style="min-height:150px">' + ML.esc(s.method || '') + '</textarea><button class="btn-primary" id="sm-save">Save my method</button><div class="hint" id="sm-msg"></div>', (el, close) => {
      const msg = $('#sm-msg', el);
      $('#sm-pick', el).onclick = () => { if (!hasKey()) { msg.textContent = 'Add your Gemini key in Settings first.'; return; } $('#sm-in', el).click(); };
      $('#sm-in', el).onchange = async e => {
        const f = e.target.files[0]; if (!f) return; msg.textContent = 'Reading how you solve it…';
        try { const r = await ST.ai.readFiles([f], ''); const m = await ST.ai.describeMethod(r.parts); $('#sm-text', el).value = m; msg.textContent = 'Check the text below, then save.'; } catch (x) { msg.textContent = '⚠ ' + x.message; }
      };
      $('#sm-save', el).onclick = () => { s.method = $('#sm-text', el).value.trim(); ST.save(); close(); ML.toast('Saved'); render(); };
    });
  }
})();
