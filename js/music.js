/* OSHI ARCHIVE — 音樂作品圖鑑 + 每週最愛歌曲 */
(function (A) {
  const { esc } = A;
  const GENRES = ['抒情', '舞曲', '嘻哈', '搖滾', 'R&B', '電子', 'City Pop', '民謠', 'OST', '其他'];
  const MOODS = ['心動', '療癒', '熱血', '想哭', '放鬆', '戀愛感', '懷舊', '自信'];
  const safeUrl = u => /^https:\/\//i.test(u || '') ? u : '';

  /* ---------- week helpers (local time, ISO weeks Monday–Sunday) ---------- */
  A.isoWeek = (ds = A.today()) => { const d = A.parse(ds), t = new Date(d.getFullYear(), d.getMonth(), d.getDate()); const day = (t.getDay() + 6) % 7; t.setDate(t.getDate() - day + 3); const y = t.getFullYear(), f = new Date(y, 0, 4); const w = 1 + Math.round(((t - f) / 864e5 - 3 + ((f.getDay() + 6) % 7)) / 7); return y + '-W' + A.pad(w); };
  A.weekRange = wk => { const [y, w] = wk.split('-W').map(Number), f = new Date(y, 0, 4), mon = new Date(f); mon.setDate(f.getDate() - ((f.getDay() + 6) % 7) + (w - 1) * 7); const sun = new Date(mon); sun.setDate(mon.getDate() + 6); return [A.dstr(mon), A.dstr(sun)]; };
  const wkId = wk => 'wk_' + wk.replace('-', '_');
  A.songTitle = w => { const s = w.songId && A.get(w.songId); return (w.title || s?.title || '未命名歌曲') + ((w.artist || s?.artist) ? ' － ' + (w.artist || s.artist) : ''); };
  const field = (w, k) => w[k] || (w.songId && A.get(w.songId)?.[k]) || '';
  A.songCardHtml = (w, plain) => { const cv = field(w, 'cover'), g = field(w, 'groupId'); return `<div class="cdcard" style="width:${plain ? '360px;height:140px;grid-template-columns:100px 1fr;padding:12px' : 'auto'}"><div class="cv" style="${plain ? 'width:100px;height:100px' : ''}">${cv ? `<img src="${A.blob(cv)}" alt="">` : '<span>♪<br>NO<br>COVER</span>'}</div><div style="min-width:0"><div class="wk">${esc(w.week || '')} BEST SONG</div><h3 style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(field(w, 'title') || '未命名歌曲')}</h3><div class="small">${esc(field(w, 'artist'))}${g ? '・' + esc(A.gName(g)) : ''}${field(w, 'album') ? '・' + esc(field(w, 'album')) : ''}</div>${w.rating ? `<div>${'★'.repeat(w.rating)}</div>` : ''}${w.reason && !plain ? `<p style="font-family:var(--hand);margin:6px 0 0">${esc(w.reason)}</p>` : plain && w.reason ? `<div class="small" style="font-family:var(--hand);overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${esc(w.reason)}</div>` : ''}</div></div>`; };

  const inScope = r => { const g = A.cur(); return g === 'all' || field(r, 'groupId') === g; };
  const weeks = () => A.all('weekly').filter(inScope).sort((a, b) => (b.week || '').localeCompare(a.week || ''));

  /* ---------- 音樂作品圖鑑 ---------- */
  A.views.music = () => {
    const f = A.ui.f.music || {}, q = (f.q || '').toLowerCase(), gen = f.genre || '';
    const all = A.scoped('song');
    const rows = all.filter(s => (!gen || s.genre === gen) && (!q || [s.title, s.artist, s.album, A.gName(s.groupId), (s.tags || []).join(' ')].join(' ').toLowerCase().includes(q))).sort((a, b) => (b.release || '').localeCompare(a.release || ''));
    const picked = new Set(A.all('weekly').map(w => w.songId).filter(Boolean));
    let h = `<div class="sec row"><h1>音樂作品圖鑑</h1><span class="spacer"></span><a class="btn sm" href="#weekly">每週最愛歌曲</a><button class="btn pri sm" data-act="editSong">＋ 新增作品</button></div>`;
    h += `<p class="muted small">只保存作品資料與官方平台連結，不下載、不儲存、也不播放完整歌曲。</p>`;
    h += `<div class="filters"><input id="musicQ" type="search" placeholder="搜尋歌名、歌手、專輯" value="${esc(f.q || '')}" data-inp="filtInp" data-k="music.q" aria-label="搜尋作品"><select data-chg="filt" data-k="music.genre" aria-label="曲風"><option value="">全部曲風</option>${GENRES.map(g => `<option${gen === g ? ' selected' : ''}>${g}</option>`).join('')}</select></div>`;
    if (!all.length) return h + A.empty('把喜歡的歌曲、專輯收進圖鑑，之後選每週最愛歌曲時可以直接挑', 'editSong', '＋ 新增作品');
    return h + `<div class="grid sm sec">${rows.map(s => `<button class="pc" style="aspect-ratio:1;padding:0" data-act="showSong" data-id="${esc(s.id)}">${s.cover ? `<img src="${A.blob(s.cover)}" alt="">` : `<div class="ph">♪ ${esc(s.title)}</div>`}${picked.has(s.id) ? '<span class="need" style="background:#bfe3ff">本週最愛紀錄</span>' : ''}<span class="nm">${esc(s.title)}<br>${esc(s.artist || A.gName(s.groupId))}</span></button>`).join('') || A.empty('沒有符合的作品')}</div>`;
  };
  A.actions.showSong = id => {
    const s = A.get(id); if (!s) return; const u = safeUrl(s.url), wk = A.all('weekly').filter(w => w.songId === id);
    const ov = A.sheet(s.title, `<div class="cdcard"><div class="cv">${s.cover ? `<img src="${A.blob(s.cover)}" alt="">` : '♪'}</div><div><div class="wk">${esc(s.genre || 'MUSIC')}</div><h3>${esc(s.title)}</h3><div class="small">${esc(s.artist || '')}${s.groupId ? '・' + esc(A.gName(s.groupId)) : ''}</div><div class="small">${s.album ? '專輯：' + esc(s.album) + '<br>' : ''}${s.release ? '發行：' + A.fmtD(s.release) : ''}</div></div></div>
      ${s.note ? `<p style="font-family:var(--hand)">${esc(s.note)}</p>` : ''}${wk.length ? `<p class="small">曾被選為每週最愛：${wk.map(w => esc(w.week)).join('、')}</p>` : ''}
      <div class="fbar">${u ? `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener noreferrer">到官方平台聆聽</a>` : ''}<button class="btn" data-act="pickWeekly" data-id="${esc(s.id)}">選為本週最愛</button><button class="btn pri" data-act="editSong" data-id="${esc(s.id)}">編輯</button></div>`);
    ov.addEventListener('click', e => { if (e.target.closest('[data-act]')) ov.close(); });
  };
  A.editors.song = A.actions.editSong = (id, prefill) => {
    const s = (typeof id === 'string' && A.get(id)) || {};
    A.form({ title: s.id ? '編輯音樂作品' : '新增音樂作品', key: 'song', id: s.id, values: { groupId: A.cur() !== 'all' ? A.cur() : '', ...s, ...(prefill && !prefill.dataset ? prefill : {}) },
      fields: [{ n: 'title', l: '歌曲名稱', req: true }, { n: 'artist', l: '演唱者', half: true }, { n: 'groupId', l: '所屬團體', t: 'select', o: A.groupOpts(), half: true },
        { n: 'album', l: '收錄專輯', half: true }, { n: 'release', l: '發行日期', t: 'date', half: true }, { n: 'genre', l: '曲風', t: 'select', o: [['', '—'], ...GENRES], half: true },
        { n: 'url', l: '官方音樂平台連結（https）', t: 'url', half: true, ph: 'https://' }, { n: 'cover', l: '封面圖片', t: 'image' }, { n: 'tags', l: '標籤', t: 'tags' }, { n: 'note', l: '備註', t: 'textarea' }],
      onSave: async v => { if (v.url && !safeUrl(v.url)) { A.toast('連結需為 https:// 開頭的官方網址'); return false; } await A.save({ ...s, ...v, kind: 'song' }); A.toast('已存入音樂作品圖鑑'); },
      onDelete: s.id ? () => A.del(s.id) : null });
  };

  /* ---------- 每週最愛歌曲 ---------- */
  A.actions.pickWeekly = songId => A.actions.editWeekly(null, { songId });
  A.editors.weekly = A.actions.editWeekly = (id, prefill) => {
    if (prefill && prefill.dataset) prefill = prefill.dataset.week ? { week: prefill.dataset.week } : null;
    const week = (prefill && prefill.week) || (typeof id === 'string' && A.get(id)?.week) || A.isoWeek();
    const w = A.get(wkId(week)) || (typeof id === 'string' && A.get(id)) || {};
    const songs = A.all('song').sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    A.form({ title: `${week} 本週最愛歌曲`, key: 'weekly', id: w.id,
      top: `<p class="muted small">每週只會保留一首；同一週再次儲存會更新原本的紀錄。${w.id ? '' : '可以從圖鑑挑選，或直接手動輸入。'}</p>`,
      values: { week, groupId: A.cur() !== 'all' ? A.cur() : '', ...w, ...(prefill || {}) },
      fields: [
        { n: 'week', l: '週次', t: 'select', o: lastWeeks(week), half: true },
        { n: 'songId', l: '從音樂作品圖鑑挑選', t: 'select', o: [['', '（手動輸入）'], ...songs.map(s => [s.id, s.title + (s.artist ? ' － ' + s.artist : '')])], half: true },
        { n: 'title', l: '歌曲名稱（從圖鑑挑選可留空）', half: true }, { n: 'artist', l: '演唱者', half: true }, { n: 'groupId', l: '所屬團體', t: 'select', o: A.groupOpts(), half: true }, { n: 'album', l: '收錄專輯', half: true },
        { n: 'release', l: '發行日期', t: 'date', half: true }, { n: 'genre', l: '曲風', t: 'select', o: [['', '—'], ...GENRES], half: true }, { n: 'url', l: '官方連結（https）', t: 'url', ph: 'https://' }, { n: 'cover', l: '封面圖片', t: 'image' },
        { n: 'reason', l: '選擇原因', t: 'textarea' }, { n: 'review', l: '個人心得', t: 'textarea' }, { n: 'mood', l: '本週心情', t: 'select', o: [['', '—'], ...MOODS], half: true }, { n: 'rating', l: '評分', t: 'rating', half: true }],
      after: form => { const sel = form.querySelector('#f_songId'); const fill = () => { const s = A.get(sel.value); if (!s) return; ['title', 'artist', 'album', 'release', 'genre', 'url', 'groupId'].forEach(k => { const i = form.querySelector('#f_' + k); if (i && !i.value && s[k]) i.value = s[k]; }); }; sel && sel.addEventListener('change', fill); },
      onSave: async v => {
        const s = A.get(v.songId); if (!v.title && !s) { A.toast('請輸入歌曲名稱或從圖鑑挑選'); return false; }
        if (v.url && !safeUrl(v.url)) { A.toast('連結需為 https:// 開頭的官方網址'); return false; }
        const nid = wkId(v.week), [, sun] = A.weekRange(v.week);
        if (w.id && w.id !== nid) { if (A.get(nid) && !await A.ask(`${v.week} 已經有最愛歌曲，要取代嗎？`, '取代')) return false; await A.del(w.id); }
        else if (!w.id && A.get(nid) && !await A.ask(`${v.week} 已經選過「${A.songTitle(A.get(nid))}」，要改成這首嗎？`, '改成這首', false)) return false;
        await A.save({ ...(A.get(nid) || {}), ...v, kind: 'weekly', date: sun }, nid); A.toast('已存入每週最愛歌曲');
      },
      onDelete: w.id ? () => A.del(w.id) : null });
  };
  const lastWeeks = cur => { const out = [], seen = new Set(); let d = A.parse(A.weekRange(A.isoWeek())[1]); for (let i = 0; i < 60; i++) { const k = A.isoWeek(A.dstr(d)); if (!seen.has(k)) { seen.add(k); const [a, b] = A.weekRange(k); out.push([k, `${k}（${a.slice(5)}～${b.slice(5)}）`]); } d.setDate(d.getDate() - 7); } if (!seen.has(cur)) out.push([cur, cur]); return out; };
  A.actions.showWeekly = id => {
    const w = A.get(id); if (!w) return; const u = safeUrl(field(w, 'url'));
    const ov = A.sheet(w.week + ' 最愛歌曲', `${A.songCardHtml(w)}${w.review ? `<div class="card sec"><h3>心得</h3><p style="font-family:var(--hand);white-space:pre-wrap">${esc(w.review)}</p></div>` : ''}${w.mood ? `<p class="small">本週心情：${esc(w.mood)}</p>` : ''}
      <div class="fbar">${u ? `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener noreferrer">官方連結</a>` : ''}<button class="btn" data-act="weeklyToDiary" data-id="${esc(w.id)}">加入拼貼日記</button><button class="btn" data-act="weeklyPng" data-id="${esc(w.id)}">存成圖片</button><button class="btn pri" data-act="editWeekly" data-id="${esc(w.id)}">編輯</button></div>`);
    ov.addEventListener('click', e => { if (e.target.closest('[data-act]:not([data-act=weeklyPng])')) ov.close(); });
  };
  A.actions.weeklyToDiary = id => { const w = A.get(id); if (w) A.newCollageFrom({ title: w.week + ' 本週最愛歌曲', date: w.date, groupId: field(w, 'groupId'), add: [{ type: 'song', ref: id }] }); };
  const snapPng = async (html, name, width) => {
    if (!window.html2canvas) return A.toast('圖片匯出元件尚未載入，請稍候再試');
    const host = document.createElement('div'); host.style.cssText = `position:fixed;left:-99999px;top:0;width:${width}px;padding:20px;background:#f6f1fd`; host.innerHTML = html; document.body.appendChild(host);
    try { const c = await html2canvas(host, { scale: 2, useCORS: true }); c.toBlob(b => A.saveFile(name, b, 'image/png'), 'image/png'); } catch (e) { A.toast('匯出失敗'); } host.remove();
  };
  A.actions.weeklyPng = id => { const w = A.get(id); if (w) snapPng(A.songCardHtml(w), `最愛歌曲_${w.week}.png`, 420); };

  A.views.weekly = () => {
    const f = A.ui.f.weekly || {}, mode = f.mode || 'tl', all = weeks(), now = A.isoWeek(), mine = A.get(wkId(now)), set = wset();
    const year = +(f.year || A.today().slice(0, 4)), ym = f.month || A.ym(A.today());
    let h = `<div class="sec row"><h1>每週最愛歌曲</h1><span class="spacer"></span><a class="btn sm" href="#music">音樂作品圖鑑</a><button class="btn sm" data-act="weeklySettings">提醒設定</button></div>`;
    h += A.win(`THIS WEEK・${now}`, mine ? `<div class="tap" data-act="showWeekly" data-id="${esc(mine.id)}">${A.songCardHtml(mine)}</div>` : `<div class="row"><span class="disc"></span><div style="flex:1"><b>本週還沒有選歌</b><div class="muted small">每週${'日一二三四五六'[set.day]} ${esc(set.time)} 會提醒你（開啟 App 時顯示，或加入手機行事曆）。</div></div><button class="btn pri" data-act="editWeekly">選本週最愛</button></div>`, { id: 'wkNow' });
    h += A.seg('weekly', 'mode', [['tl', '時間軸'], ['month', '月回顧'], ['year', '年度統計'], ['book', '年度歌曲書'], ['list', '年度歌單']], mode);
    if (!all.length) return h + A.empty('還沒有任何每週最愛歌曲', 'editWeekly', '選本週最愛');
    const card = w => `<div class="tap" data-act="showWeekly" data-id="${esc(w.id)}" style="margin-bottom:10px">${A.songCardHtml(w)}</div>`;
    if (mode === 'tl') return h + `<div class="tl sec">${all.map(w => `<div class="ti">${card(w)}</div>`).join('')}</div><p class="muted small">想補選過去的週次，按「選本週最愛」後切換週次即可。</p><button class="btn" data-act="editWeekly">補選或新增</button>`;
    if (mode === 'month') { const rows = all.filter(w => A.ym(w.date) === ym); return h + `<div class="card sec">${A.monthNav('weekly', ym)}</div>${rows.map(card).join('') || A.empty('這個月沒有選歌紀錄')}`; }
    const yr = all.filter(w => (w.date || '').startsWith(year)), ynav = `<div class="row sec"><button class="btn sm" data-act="setf" data-k="weekly.year" data-v="${year - 1}" aria-label="前一年">‹</button><b class="mid">${year}</b><button class="btn sm" data-act="setf" data-k="weekly.year" data-v="${year + 1}" aria-label="後一年">›</button></div>`;
    if (mode === 'year') {
      const cnt = key => { const m = {}; yr.forEach(w => { const k = key(w); if (k) m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
      const bars = (rows, lab) => rows.length ? rows.slice(0, 8).map(([k, n]) => `<div class="bar"><span>${esc(lab(k))}</span><div class="tr"><div class="fl" style="width:${n / rows[0][1] * 100}%"></div></div><b>${n}</b></div>`).join('') : '<p class="muted small">沒有資料</p>';
      const reps = cnt(w => w.songId || field(w, 'title')).filter(([, n]) => n > 1);
      return h + ynav + `<div class="grid">${A.win('年度選歌', `<div style="font:400 48px var(--num)">${yr.length}<small style="font-size:18px"> / 52 週</small></div><p class="small">平均評分 ${yr.filter(w => w.rating).length ? (yr.reduce((s, w) => s + (+w.rating || 0), 0) / yr.filter(w => w.rating).length).toFixed(1) : '—'} ★</p>`)}
        ${A.win('最常出現的團體', bars(cnt(w => field(w, 'groupId')), A.gName))}${A.win('最常出現的歌手', bars(cnt(w => field(w, 'artist')), k => k))}${A.win('曲風分布', bars(cnt(w => field(w, 'genre')), k => k))}${A.win('心情分布', bars(cnt(w => w.mood), k => k))}
        ${A.win('重複入選的歌曲', reps.length ? reps.map(([k, n]) => `<p>${esc(A.get(k)?.title || k)}　<b>${n} 次</b></p>`).join('') : '<p class="muted small">今年沒有重複入選的歌</p>')}</div>`;
    }
    if (mode === 'book') {
      const map = {}; yr.forEach(w => map[w.week] = w); const cells = []; for (let i = 1; i <= 53; i++) { const k = year + '-W' + A.pad(i); if (i === 53 && A.isoWeek(A.weekRange(k)[0]) !== k) break; const w = map[k]; cells.push(w ? `<button data-act="showWeekly" data-id="${esc(w.id)}" title="${esc(A.songTitle(w))}">${field(w, 'cover') ? `<img src="${A.blob(field(w, 'cover'))}" alt="">` : `<span style="font-size:11px;padding:4px">${esc(field(w, 'title').slice(0, 8))}</span>`}</button>` : `<button data-act="editWeekly" data-week="${k}" aria-label="補選 ${k}">${i}</button>`); }
      return h + ynav + A.win(`${year} SONG BOOK`, `<div class="weekbook">${cells.join('')}</div><div class="fbar"><button class="btn" data-act="bookPng" data-id="${year}">匯出年度歌曲書圖片</button></div>`);
    }
    // playlist
    return h + ynav + A.win(`${year} PLAYLIST`, `<div class="list">${[...yr].reverse().map((w, i) => { const u = safeUrl(field(w, 'url')); return `<div class="li"><b style="font:400 20px var(--num);width:28px">${i + 1}</b><div class="t" data-act="showWeekly" data-id="${esc(w.id)}"><b>${esc(A.songTitle(w))}</b><span class="muted small">${esc(w.week)}</span></div>${u ? `<a class="btn sm" href="${esc(u)}" target="_blank" rel="noopener noreferrer">官方連結</a>` : ''}</div>`; }).join('')}</div><div class="fbar"><button class="btn" data-act="copyPlaylist" data-id="${year}">複製歌單文字</button></div><p class="muted small">歌單只列出歌曲與官方連結，播放請到各官方音樂平台。</p>`);
  };
  A.actions.bookPng = y => { const yr = weeks().filter(w => (w.date || '').startsWith(y)).reverse(); snapPng(`<div style="font:400 28px 'Bagel Fat One',sans-serif;color:#ff5fae;margin-bottom:12px">${esc(y)} SONG BOOK</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">${yr.map(w => A.songCardHtml(w, true).replace('width:360px', 'width:auto').replace('height:140px', 'height:auto')).join('')}</div>`.replace(/grid-template-columns:100px 1fr/g, 'grid-template-columns:60px 1fr').replace(/width:100px;height:100px/g, 'width:60px;height:60px'), `年度歌曲書_${y}.png`, 1100); };
  A.actions.copyPlaylist = async y => { const txt = weeks().filter(w => (w.date || '').startsWith(y)).reverse().map((w, i) => `${i + 1}. ${A.songTitle(w)}（${w.week}）${safeUrl(field(w, 'url')) ? ' ' + field(w, 'url') : ''}`).join('\n'); try { await navigator.clipboard.writeText(`${y} 我的每週最愛歌單\n` + txt); A.toast('歌單已複製'); } catch (e) { A.saveFile(`年度歌單_${y}.txt`, txt, 'text/plain'); } };

  /* ---------- reminder (Sunday 20:00 by default, local time) ---------- */
  const wset = () => ({ on: true, day: 0, time: '20:00', ...(A.settings().weeklyRemind || {}) });
  A.actions.weeklySettings = () => {
    const s = wset();
    A.form({ title: '每週選歌提醒', values: { ...s, day: String(s.day) }, top: `<p class="muted small">時間以這台裝置的時區（${esc(Intl.DateTimeFormat().resolvedOptions().timeZone || '本地')}）計算。開啟 App 時會跳出提醒；要準時通知，請加入手機行事曆。</p>`,
      fields: [{ n: 'on', l: '開啟每週提醒', t: 'check' }, { n: 'day', l: '提醒日', t: 'select', o: [...'日一二三四五六'].map((d, i) => [String(i), '星期' + d]), half: true }, { n: 'time', l: '提醒時間', t: 'time', half: true }, { n: 'html', t: 'html', html: '<button type="button" class="btn" data-act="weeklyICS">加入手機行事曆（每週重複）</button>' }],
      onSave: async v => { await A.setSettings({ weeklyRemind: { on: !!v.on, day: +v.day, time: v.time || '20:00' } }); A.toast('提醒設定已儲存'); } });
  };
  A.actions.weeklyICS = () => {
    const s = wset(), d = new Date(); d.setDate(d.getDate() + ((s.day - d.getDay() + 7) % 7)); const [hh, mm] = s.time.split(':');
    const st = A.dstr(d).replace(/-/g, '') + 'T' + hh + mm + '00', en = A.dstr(d).replace(/-/g, '') + 'T' + A.pad((+hh + 1) % 24) + mm + '00';
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//oshi-archive//zh-TW', 'BEGIN:VEVENT', 'UID:weekly-song@oshi-archive', `DTSTAMP:${st}`, `DTSTART:${st}`, `DTEND:${+hh < 23 ? en : st}`, `RRULE:FREQ=WEEKLY;BYDAY=${['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][s.day]}`, 'SUMMARY:選出本週最愛歌曲 ♪', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:選出本週最愛歌曲', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
    A.saveFile('每週選歌提醒.ics', L.join('\r\n'), 'text/calendar');
  };
  (A.extraReminders ||= []).push(now => {
    const s = wset(); if (!s.on) return [];
    const wk = A.isoWeek(A.dstr(now)); if (A.get(wkId(wk))) return [];
    const [mon] = A.weekRange(wk), at = A.parse(mon); at.setDate(at.getDate() + ((s.day + 6) % 7)); const [hh, mm] = s.time.split(':'); at.setHours(+hh, +mm, 0, 0);
    return now >= at ? [{ key: 'wk' + wk, title: '該選出本週最愛歌曲了 ♪', at: new Date(now.getTime() + 60000) }] : [];
  });
})(App);
