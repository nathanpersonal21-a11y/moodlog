/* Moodlog — settings tab */
(function () {
  const ML = window.ML, $ = ML.$, esc = ML.esc, S = ML.S;
  const pick = (accept, cb) => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = () => { if (i.files[0]) cb(i.files[0]); }; i.click(); };
  const sw = (id, on) => '<label class="switch"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '><span></span></label>';

  const FX = [['save', 'Save celebration', 'Popup, confetti and chime when you save an entry'], ['xp', 'XP & levels', 'Earn points for entries, tasks and habits'], ['streak', 'Streak flame', 'Daily streak with one forgiven day a week'], ['ring', 'Daily goal ring', 'Entry + tasks + habits closes your ring'], ['bonus', 'Surprise 2x bonuses', 'Random lucky double XP'], ['combo', 'Task combos', 'Quick back-to-back tasks and clear-the-day bonus'], ['insights', 'Insights after saving', 'A little pattern or kind note with each entry'], ['memories', 'On this day', 'Show entries from past years on this date'], ['badges', 'Badges', 'Unlock them as you go'], ['heatmap', 'Mood heatmap', 'Calendar of your mood colours'], ['recap', 'Weekly recap', 'Your week at a glance, shareable'], ['rainbow', 'Rainbows & sparkles', 'Rainbow arcs on popups and rewards'], ['buddy', 'Buddy mascot', 'The little buddy in popups'], ['trivia', 'Swiftie trivia game', 'Taylor Swift song and album trivia'], ['anim', 'Extra animations', 'Count-ups, pops and glows']];
  function render() {
    const body = $('#settings-body'); if (!body) return;
    const st = S.settings, rm = st.reminders;
    let h = '';
    // Appearance
    h += '<div class="set-sec"><div class="set-h">Appearance</div><div class="themes" id="s-themes">' + Object.entries(ML.THEMES).map(([id, t]) => '<button class="theme-sw' + (st.theme === id ? ' on' : '') + '" data-t="' + id + '"><div class="sw" style="background:' + t.bg + '"><i style="background:' + t.accent + '"></i><i style="background:' + t.bg3 + '"></i></div><div class="nm">' + t.label + '</div></button>').join('') + '</div>'
      + '<div class="card" style="display:flex;flex-direction:column;gap:.8rem"><div class="set-line"><div><div class="l">Background picture</div><div class="d">Shown behind the whole app.</div></div><div class="chips"><button class="chip sm" id="s-bg">Choose</button>' + (st.hasBg ? '<button class="chip sm" id="s-bg-rm">Remove</button>' : '') + '</div></div>'
      + (st.hasBg ? '<div><div class="field-label">Dim · ' + st.bgDim + '%</div><input type="range" id="s-dim" min="0" max="90" value="' + st.bgDim + '"></div><div><div class="field-label">Blur cards · ' + st.bgBlur + 'px</div><input type="range" id="s-blur" min="0" max="20" value="' + st.bgBlur + '"></div>' : '')
      + '</div><div class="card"><div class="set-line"><div class="row"><img class="icon-prev" id="s-icon-prev" alt="" src="icons/icon-192.png"><div><div class="l">App icon</div><div class="d">Changes the logo inside the app now. iPhone fixes the Home Screen icon when you add the app, so remove and re-add it to see a new one.</div></div></div></div><div class="chips" style="margin-top:.7rem"><button class="chip sm" id="s-icon">Choose picture</button>' + (st.hasIcon ? '<button class="chip sm" id="s-icon-rm">Reset</button>' : '') + '</div></div></div>';
    // Reminders
    h += '<div class="set-sec"><div class="set-h">Reminders</div><div class="card" style="display:flex;flex-direction:column;gap:.9rem"><div class="set-line"><div><div class="l">Daily journal reminder</div><div class="d">Arrives as a notification from your phone’s calendar app (set up in Backup below).</div></div>' + sw('s-rem', rm.enabled) + '</div>';
    if (rm.enabled) {
      h += '<div class="set-line"><span class="l">Same time every day</span>' + sw('s-same', rm.same) + '</div>';
      if (rm.same) h += '<div class="set-line"><span class="l">Time</span><input type="time" class="input" id="s-time" value="' + rm.time + '" style="width:auto"></div>';
      else h += ML.DOWN.map((d, i) => '<div class="set-line"><div class="row"><label class="switch"><input type="checkbox" class="s-dayon" data-i="' + i + '"' + (rm.days[i].on ? ' checked' : '') + '><span></span></label><span class="l">' + d + '</span></div><input type="time" class="input s-daytime" data-i="' + i + '" value="' + rm.days[i].time + '" style="width:auto"></div>').join('');
      h += '<button class="btn-primary" id="s-rem-save">Save reminders to my calendar</button><button class="btn-secondary" id="s-rem-test">Send a test reminder</button><div class="hint" id="s-rem-msg">' + (rm.lastSync ? 'Last saved ' + ML.fmtDT(rm.lastSync) : 'Not saved to your calendar yet.') + '</div>';
    }
    h += '</div></div>';
    // Backup
    h += '<div class="set-sec"><div class="set-h">Backup to Google Sheets</div><div class="card" style="display:flex;flex-direction:column;gap:.8rem"><div><div class="field-label">Apps Script web app URL</div><input type="url" class="input mono" id="s-url" placeholder="https://script.google.com/macros/s/…/exec" value="' + esc(st.scriptUrl) + '" style="font-size:12.5px"></div><div><div class="field-label">Secret (optional)</div><input type="text" class="input mono" id="s-token" placeholder="only if you set SECRET in the script" value="' + esc(st.scriptToken) + '" style="font-size:12.5px"></div><button class="btn-primary" id="s-url-save">Save &amp; test connection</button><div class="set-line"><div class="hint" id="s-sync-msg"></div><button class="btn-small" id="s-sync-now">Back up now</button></div></div></div>';
    // Tags
    h += '<div class="set-sec"><div class="set-h">Tags</div><div class="card"><div id="s-tags"></div><button class="btn-small" id="s-tag-add" style="margin-top:.4rem">＋ New tag</button></div></div>';
    // Voice
    h += '<div class="set-sec"><div class="set-h">Voice transcription</div><div class="card" style="display:flex;flex-direction:column;gap:.8rem"><div class="hint">By default voice notes use your phone’s built-in speech recognition. When you’re online you can also let a better cloud model re-transcribe each recording (nothing to download). It needs your own API key — Groq has a free tier. The key stays on this device.</div><select class="select" id="s-cloud"><option value="off"' + (st.cloudProvider === 'off' ? ' selected' : '') + '>Phone speech recognition only</option><option value="groq"' + (st.cloudProvider === 'groq' ? ' selected' : '') + '>Cloud model — Groq (free tier)</option><option value="openai"' + (st.cloudProvider === 'openai' ? ' selected' : '') + '>Cloud model — OpenAI (paid)</option></select>' + (st.cloudProvider !== 'off' ? '<input type="password" class="input mono" id="s-cloudkey" placeholder="API key" value="' + esc(st.cloudKey) + '" autocomplete="off" style="font-size:12.5px">' : '') + '</div></div>';
    // Study
    h += '<div class="set-sec"><div class="set-h">Study (AI)</div><div class="card" style="display:flex;flex-direction:column;gap:.8rem"><div class="hint">Study questions are written by Google’s Gemini, which has a free tier. Make a key at aistudio.google.com/app/apikey and paste it here. The key stays on this device. Only send school material: on the free tier Google may use what you send to improve its models. Your journal is never sent.</div><input type="password" class="input mono" id="s-gem" placeholder="Gemini API key" value="' + esc(st.geminiKey || '') + '" autocomplete="off" style="font-size:12.5px"><div><div class="field-label">Model (leave blank unless it stops working)</div><input type="text" class="input mono" id="s-gemmodel" placeholder="gemini-3.6-flash" value="' + esc(st.geminiModel || '') + '" style="font-size:12.5px"></div></div></div>';
    // Lock & feel
    h += '<div class="set-sec"><div class="set-h">Lock &amp; feel</div><div class="card" style="display:flex;flex-direction:column;gap:.9rem"><div class="set-line"><div><div class="l">Lock again after being away</div><div class="d">Passcode screen when you come back to the app.</div></div><select class="select" id="s-lock" style="width:auto"><option value="0">Immediately</option><option value="1">1 minute</option><option value="5">5 minutes</option><option value="15">15 minutes</option><option value="60">1 hour</option><option value="-1">Only on app start</option></select></div><div class="set-line"><div><div class="l">Haptic feedback</div><div class="d">Little taps on the dial and buttons.</div></div>' + sw('s-hap', st.haptics) + '</div><div class="set-line"><div><div class="l">Ask my mood when I open the app</div><div class="d">Shows the mood dial at start unless you logged within this long.</div></div><select class="select" id="s-gap" style="width:auto"><option value="0">Every time</option><option value="2">2 hours</option><option value="4">4 hours</option><option value="8">8 hours</option><option value="24">1 day</option></select></div></div></div>';
    h += '<div class="set-sec"><div class="set-h">Rewards &amp; fun</div><div class="card" style="display:flex;flex-direction:column;gap:.9rem"><div class="set-line"><div><div class="l">Confetti</div><div class="d">When you finish something.</div></div>' + sw('s-conf', st.confetti !== false) + '</div><div class="set-line"><div><div class="l">Celebration sound</div><div class="d">Plays even in silent mode on iPhone (turn your volume up).</div></div>' + sw('s-snd', !!st.sound) + '</div>' + FX.map(f => '<div class="set-line"><div><div class="l">' + f[1] + '</div><div class="d">' + f[2] + '</div></div>' + sw('fx-' + f[0], ML.fx(f[0])) + '</div>').join('') + '<button class="btn-secondary" id="s-celeb">🎉 Try it</button></div></div>';
    // Data
    h += '<div class="set-sec"><div class="set-h">Your data</div><div class="card" style="display:flex;flex-direction:column;gap:.7rem"><div class="hint" id="s-storage">Calculating storage…</div><button class="btn-secondary" id="s-export">Export backup (JSON)</button><button class="btn-secondary" id="s-import">Import backup</button><button class="btn-secondary" id="s-restore">Restore journal from Google Sheet</button><div class="hint">Moving to a new phone: add your script URL above, then restore. To-dos, habits and Study come across with a backup file instead.</div></div><div class="hint" style="text-align:center">Moodlog v2 · everything is stored on this device' + (st.scriptUrl ? ' and backed up to your sheet' : '') + '</div></div>';
    body.innerHTML = h; wire(body); fillDynamic(body);
  }

  function fillDynamic(body) {
    $('#s-lock', body).value = String(S.settings.lockAfter); $('#s-gap', body).value = String(S.settings.checkinGapHours);
    ML.blob.url('icon').then(u => { if (u && S.settings.hasIcon) $('#s-icon-prev', body).src = u; });
    renderTags(body); ML.updateSyncStatus();
    if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(e => { const el = $('#s-storage', body); if (el) el.textContent = 'Storage used: ' + (e.usage / 1048576).toFixed(1) + ' MB' + (e.quota ? ' of ' + Math.round(e.quota / 1048576) + ' MB available' : '') + ' · ' + S.entries.length + ' entries, ' + S.todos.length + ' tasks'; });
    else $('#s-storage', body).textContent = S.entries.length + ' entries, ' + S.todos.length + ' tasks';
  }

  ML.updateSyncStatus = () => {
    const el = $('#s-sync-msg'); if (!el) return;
    el.textContent = !S.settings.scriptUrl ? 'Backup is off — paste your script URL to turn it on.' : (S.queue.length ? S.queue.length + ' item' + (S.queue.length > 1 ? 's' : '') + ' waiting to back up' : '✓ Everything is backed up');
  };

  function renderTags(body) {
    const box = $('#s-tags', body); box.innerHTML = '';
    if (!S.tags.length) { box.innerHTML = '<div class="hint">No tags yet.</div>'; return; }
    S.tags.forEach(t => {
      const row = document.createElement('div'); row.className = 'tag-row';
      row.innerHTML = '<input class="input" value="' + esc(t.emoji) + '" maxlength="4" style="width:58px;text-align:center" aria-label="emoji"><input class="input grow" value="' + esc(t.name) + '" maxlength="24" aria-label="name"><button class="btn-icon" style="width:36px;height:36px" title="Search this tag">⌕</button><button class="btn-icon" style="width:36px;height:36px;color:var(--danger)" title="Delete">✕</button>';
      const [em, nm, sr, dl] = row.children;
      const save = () => ML.data.renameTag(t.id, nm.value, em.value);
      em.onchange = save; nm.onchange = save;
      sr.onclick = () => ML.searchTag(t.id);
      dl.onclick = async () => { if (await ML.confirm('Delete tag?', 'Removes "' + t.name + '" from every entry.', 'Delete', true)) { ML.data.deleteTag(t.id); renderTags(body); ML.renderJournal(); } };
      box.appendChild(row);
    });
  }

  function wire(body) {
    body.querySelectorAll('.theme-sw').forEach(b => b.onclick = () => { S.settings.theme = b.dataset.t; ML.save('settings'); ML.applyBackground(); ML.haptic('tick'); render(); });
    $('#s-bg', body).onclick = () => pick('image/*', async f => { try { await ML.setBackground(f); render(); } catch (e) { ML.toast('Could not use that picture'); } });
    const rb = $('#s-bg-rm', body); if (rb) rb.onclick = async () => { await ML.clearBackground(); render(); };
    const dim = $('#s-dim', body); if (dim) dim.oninput = e => { S.settings.bgDim = +e.target.value; ML.save('settings'); ML.applyTheme(); e.target.previousElementSibling.textContent = 'Dim · ' + e.target.value + '%'; };
    const bl = $('#s-blur', body); if (bl) bl.oninput = e => { S.settings.bgBlur = +e.target.value; ML.save('settings'); ML.applyTheme(); e.target.previousElementSibling.textContent = 'Blur cards · ' + e.target.value + 'px'; };
    $('#s-icon', body).onclick = () => pick('image/*', async f => { try { await ML.setIcon(f); render(); ML.toast('Icon updated'); } catch (e) { ML.toast('Could not use that picture'); } });
    const ri = $('#s-icon-rm', body); if (ri) ri.onclick = async () => { await ML.clearIcon(); render(); };

    const rm = S.settings.reminders;
    $('#s-rem', body).onchange = async e => { rm.enabled = e.target.checked; ML.save('settings'); render(); if (!rm.enabled && S.settings.scriptUrl) { try { await ML.reminders.push(); ML.toast('Reminders turned off'); } catch (x) {} } };
    const same = $('#s-same', body); if (same) same.onchange = e => { rm.same = e.target.checked; ML.save('settings'); render(); };
    const tm = $('#s-time', body); if (tm) tm.onchange = e => { rm.time = e.target.value || '20:00'; ML.save('settings'); };
    body.querySelectorAll('.s-dayon').forEach(i => i.onchange = e => { rm.days[+i.dataset.i].on = e.target.checked; ML.save('settings'); });
    body.querySelectorAll('.s-daytime').forEach(i => i.onchange = e => { rm.days[+i.dataset.i].time = e.target.value || '20:00'; ML.save('settings'); });
    const rs = $('#s-rem-save', body), msg = () => $('#s-rem-msg', body);
    if (rs) rs.onclick = async () => { rs.disabled = true; msg().textContent = 'Saving to your calendar…'; try { await ML.reminders.push(); msg().textContent = '✓ Saved. You’ll get a notification at the times above.'; } catch (e) { msg().textContent = '⚠ ' + e.message; } rs.disabled = false; };
    const rt = $('#s-rem-test', body);
    if (rt) rt.onclick = async () => { rt.disabled = true; msg().textContent = 'Sending…'; try { await ML.reminders.test(); msg().textContent = '✓ A test reminder will pop up on your phone in about a minute.'; } catch (e) { msg().textContent = '⚠ ' + e.message; } rt.disabled = false; };

    $('#s-url-save', body).onclick = async () => {
      const first = !S.settings.scriptUrl;
      S.settings.scriptUrl = $('#s-url', body).value.trim(); S.settings.scriptToken = $('#s-token', body).value.trim(); ML.save('settings');
      const m = $('#s-sync-msg', body);
      if (!S.settings.scriptUrl) { ML.updateSyncStatus(); ML.toast('Backup turned off'); return; }
      m.textContent = 'Testing…';
      try { const j = await ML.sync.ping(); if (j && j.success) { m.textContent = '✓ Connected' + (j.version ? ' (script v' + j.version + ')' : ''); if (first || !S.entries.some(e => e.synced)) ML.sync.queueAll(); ML.sync.flush(); } else m.textContent = '⚠ ' + ((j && j.error) || 'Unexpected reply — is the script deployed for “Anyone”?'); }
      catch (e) { m.textContent = '⚠ Could not reach the script. Check the URL and that access is set to “Anyone”.'; }
    };
    $('#s-sync-now', body).onclick = () => { if (!S.settings.scriptUrl) return ML.toast('Add your script URL first'); ML.sync.queueAll(); ML.sync.flush(); ML.toast('Backing up…'); };

    $('#s-tag-add', body).onclick = () => ML.newTagSheet(() => renderTags(body));
    $('#s-cloud', body).onchange = e => { S.settings.cloudProvider = e.target.value; ML.save('settings'); render(); };
    const ck = $('#s-cloudkey', body); if (ck) ck.onchange = e => { S.settings.cloudKey = e.target.value.trim(); ML.save('settings'); };
    $('#s-gem', body).onchange = e => { S.settings.geminiKey = e.target.value.trim(); ML.save('settings'); ML.toast('Key saved on this phone'); };
    $('#s-gemmodel', body).onchange = e => { S.settings.geminiModel = e.target.value.trim(); ML.save('settings'); };
    $('#s-restore', body).onclick = async () => {
      if (!S.settings.scriptUrl) return ML.toast('Add your script URL first');
      if (!(await ML.confirm('Restore from your sheet?', 'This adds any entries from your Google Sheet that are not on this phone yet. Nothing on this phone is deleted.', 'Restore'))) return;
      ML.toast('Restoring…', 6000);
      try {
        const j = await ML.sync.post({ action: 'listEntries' });
        if (!j || !j.success) throw new Error(/unknown/i.test((j && j.error) || '') ? 'Your Apps Script is the old version. Update it (see README).' : ((j && j.error) || 'No reply from the script.'));
        const n = ML.sync.restore(j.entries || []); ML.refreshHome(); render(); ML.toast('Restored ' + n + ' entr' + (n === 1 ? 'y' : 'ies'), 4000);
      } catch (e) { ML.toast('⚠ ' + e.message, 5000); }
    };
    $('#s-lock', body).onchange = e => { S.settings.lockAfter = +e.target.value; ML.save('settings'); };
    $('#s-gap', body).onchange = e => { S.settings.checkinGapHours = +e.target.value; ML.save('settings'); ML.renderJournal(); };
    $('#s-conf', body).onchange = e => { S.settings.confetti = e.target.checked; ML.save('settings'); };
    $('#s-snd', body).onchange = e => { S.settings.sound = e.target.checked; ML.save('settings'); if (e.target.checked) { ML.sound.unlock(); ML.sound.play('ping'); } };
    FX.forEach(f => { $('#fx-' + f[0], body).onchange = e => { S.settings.fx[f[0]] = e.target.checked; ML.save('settings'); document.documentElement.classList.toggle('noanim', !ML.fx('anim')); ML.rewards.renderStrip(); ML.renderJournal(); }; });
    $('#s-celeb', body).onclick = () => { ML.celebrate($('#s-celeb', body), true); ML.rewards.pop({ title: 'Test celebration', xp: 25, lines: ['💡 This is how rewards look.'] }); };
    $('#s-hap', body).onchange = e => { S.settings.haptics = e.target.checked; ML.save('settings'); if (e.target.checked) ML.haptic('bump'); };

    $('#s-export', body).onclick = async () => {
      const set = Object.assign({}, S.settings); delete set.cloudKey; delete set.scriptToken; delete set.geminiKey;
      const data = JSON.stringify({ app: 'moodlog', version: 2, exportedAt: new Date().toISOString(), settings: set, entries: S.entries, todos: S.todos, game: S.game, habits: S.habits, habitLog: S.habitLog, tags: S.tags, study: S.study }, null, 1);
      const file = new File([data], 'moodlog-backup-' + ML.todayKey() + '.json', { type: 'application/json' });
      try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Moodlog backup' }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    };
    $('#s-import', body).onclick = () => pick('application/json,.json', async f => {
      try {
        const d = JSON.parse(await f.text()); if (d.app !== 'moodlog') throw new Error('not a Moodlog backup');
        let n = 0; const has = (arr, id) => arr.some(x => x.id === id);
        (d.tags || []).forEach(t => { if (!has(S.tags, t.id)) S.tags.push(t); });
        (d.entries || []).forEach(e => { if (!has(S.entries, e.id)) { e.photoId = null; e.audioId = null; e.synced = false; S.entries.push(e); n++; } });
        (d.checkins || []).forEach(c => { if (!c.legacy && !has(S.entries, c.id)) { S.entries.push({ id: c.id, ts: c.ts, updatedAt: c.updatedAt || c.ts, type: 'text', mood: c.mood, moodLabel: c.label || '', text: c.note || '', transcript: '', tags: c.tags || [], loc: null, photoId: null, audioId: null, imageUrl: null, driveUrl: null, synced: false }); n++; } });
        if (d.game && (d.game.xp || 0) > (S.game.xp || 0)) { S.game = Object.assign(S.game, d.game); ML.save('game'); n++; }
        (d.todos || []).forEach(t => { if (!has(S.todos, t.id)) { S.todos.push(t); n++; } });
        (d.habits || []).forEach(h => { if (!has(S.habits, h.id)) S.habits.push(h); });
        Object.keys(d.habitLog || {}).forEach(k => { const a = S.habitLog[k] || []; S.habitLog[k] = [...new Set([...a, ...d.habitLog[k]])]; });
        if (d.study) {
          const ds = d.study, SS = S.study;
          (ds.subjects || []).forEach(x => { if (!SS.subjects.some(y => y.id === x.id)) { SS.subjects.push(x); n++; } });
          (ds.units || []).forEach(x => { if (!SS.units.some(y => y.id === x.id)) { SS.units.push(x); n++; } });
          Object.keys(ds.srs || {}).forEach(k => { if (!SS.srs[k]) SS.srs[k] = ds.srs[k]; });
          Object.keys(ds.weak || {}).forEach(k => { const w = SS.weak[k] || (SS.weak[k] = {}); Object.keys(ds.weak[k]).forEach(t => { if (!w[t]) w[t] = ds.weak[k][t]; }); });
          ML.study.save();
        }
        ['tags', 'entries', 'todos', 'habits', 'habitLog'].forEach(ML.save); ML.refreshHome(); ML.toast('Imported ' + n + ' new items'); render();
      } catch (e) { ML.toast('That file isn’t a Moodlog backup'); }
    });
  }
  ML.renderSettings = render;
})();
