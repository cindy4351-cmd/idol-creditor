/* 追星手帳 — 數位手帳日記 */
(function (A) {
  const { esc, $ } = A;
  const STK = [['heart', '♡'], ['star', '★'], ['txt', 'LOVE'], ['txt', 'D-DAY'], ['txt', '最愛'], ['stamp', 'MEMORY'], ['stamp', '入場成功'], ['tape', ''], ['txt', '♪'], ['heart', '❤']];
  const visible = d => !d.private || A.session.diaryUnlocked;
  const cover = d => d.cover || (d.media || []).find(m => m.type === 'image')?.id || (d.pages || []).flatMap(p => p.els || []).find(e => e.type === 'image')?.asset;
  const pageMedia = d => (d.pages || []).flatMap(p => p.els || []).filter(e => (e.type === 'image' || e.type === 'video') && e.asset).map(e => ({ id: e.asset, type: e.type }));
  A.sha = async s => { try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('fanledger:' + s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return 'h' + h; } };

  A.views.diary = () => {
    const f = A.ui.f.diary || {}, mode = f.mode || 'list', q = (f.q || '').toLowerCase();
    const all = A.scoped('diary'), hidden = all.filter(d => !visible(d)).length;
    let rows = all.filter(visible).filter(d => !q || [d.title, A.diaryText ? A.diaryText(d) : d.body, d.mood, (d.tags || []).join(' '), A.gName(d.groupId)].join(' ').toLowerCase().includes(q)).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    let h = `<div class="sec"><div class="row"><h1>拼貼追星日記</h1><span class="spacer"></span>${hidden ? `<button class="btn sm" data-act="unlockDiary"> 解鎖 ${hidden} 篇私人日記</button>` : A.session.diaryUnlocked ? '<button class="btn sm" data-act="lockDiary">重新上鎖</button>' : ''}<button class="btn pri sm" data-act="editDiary">＋ 新拼貼日記</button></div></div>`;
    h += A.seg('diary', 'mode', [['list', '手帳'], ['cal', '月曆'], ['tl', '時間軸'], ['album', '相簿']], mode);
    h += `<div class="filters"><input id="diaryQ" type="search" placeholder="搜尋標題、內容、標籤、心情" value="${esc(f.q || '')}" data-inp="filtInp" data-k="diary.q" aria-label="搜尋日記"></div>`;
    if (!all.length) return h + A.empty('寫下第一篇追星日記，保存這一刻的心動', 'editDiary', '＋ 寫日記');
    const card = d => `<div class="card tap dcard" data-act="openDiary" data-id="${esc(d.id)}"><div class="cv">${d.pages && !d.cover ? A.diaryThumb(d) : cover(d) ? `<img src="${A.blob(cover(d))}" alt="" loading="lazy">` : esc((d.title || '日').slice(0, 1))}</div><div style="flex:1;min-width:0"><b>${esc(d.title || '無標題')}</b>${d.private ? ' <span class="pill">私人</span>' : ''}${d.draft ? ' <span class="pill">草稿</span>' : ''}${d.pages ? ` <span class="pill">${d.pages.length} 頁</span>` : ''}<div class="muted small">${A.fmtD(d.date)}${d.mood ? '・' + esc(d.mood) : ''}${d.rating ? '・' + '★'.repeat(d.rating) : ''}</div><div class="small" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-family:var(--hand)">${esc(A.diaryText ? A.diaryText(d) : d.body || '')}</div></div></div>`;
    if (mode === 'cal') {
      const ym = f.month || A.ym(A.today()), cells = {};
      rows.forEach(d => { if (!cells[d.date]) cells[d.date] = cover(d) ? `<img src="${A.blob(cover(d))}" alt="">` : `<i>${esc(d.title || '日記')}</i>`; });
      const day = f.day, list = day ? rows.filter(d => d.date === day) : [];
      return h + `<div class="card sec">${A.monthNav('diary', ym)}<div style="margin-top:10px">${A.calendar(ym, cells, 'diaryDay')}</div></div>${day ? `<div class="list">${list.map(card).join('') || `<p class="muted">${A.fmtD(day)} 沒有日記 <button class="link" data-act="editDiary" data-day="${day}">＋ 寫一篇</button></p>`}</div>` : ''}`;
    }
    if (mode === 'album') {
      const ms = rows.flatMap(d => [...(d.media || []), ...pageMedia(d)].map(m => ({ ...m, d })));
      return h + (ms.length ? `<div class="album sec">${ms.map(m => `<div data-act="zoom" data-id="${esc(m.id)}" data-type="${m.type}">${m.type === 'video' ? `<video src="${A.blob(m.id)}" muted playsinline preload="metadata"></video>` : `<img src="${A.blob(m.id)}" alt="" loading="lazy">`}</div>`).join('')}</div>` : A.empty('日記裡還沒有照片或影片'));
    }
    if (mode === 'tl') return h + `<div class="tl sec">${rows.map(d => `<div class="ti">${card(d)}</div>`).join('')}</div>`;
    return h + `<div class="list sec">${rows.map(card).join('') || A.empty('沒有符合的日記')}</div>`;
  };
  A.actions.diaryDay = d => { (A.ui.f.diary ||= {}).day = d; A.render(); };

  /* ---------- lock ---------- */
  const pinPad = (title, onDone) => {
    let v = '';
    const ov = A.sheet(title, `<div class="lockscr"><p class="muted small">輸入 4 位數密碼</p><div class="dots">${'<i></i>'.repeat(4)}</div><div class="pinpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(k => k === '' ? '<span></span>' : `<button data-k="${k}">${k}</button>`).join('')}</div></div>`);
    const draw = () => ov.querySelectorAll('.dots i').forEach((d, i) => d.classList.toggle('on', i < v.length));
    const key = async k => { if (k === '⌫') v = v.slice(0, -1); else if (v.length < 4) v += k; draw(); if (v.length === 4) { const ok = await onDone(v); if (ok) ov.close(); else { v = ''; draw(); } } };
    ov.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) key(b.dataset.k); });
    ov.addEventListener('keydown', e => { if (/^\d$/.test(e.key)) key(e.key); if (e.key === 'Backspace') key('⌫'); });
    ov.querySelector('.pinpad button').focus();
  };
  A.actions.unlockDiary = () => {
    const h = A.settings().pinHash;
    if (!h) return A.actions.setPin();
    pinPad('解鎖私人日記', async v => { if (await A.sha(v) === h) { A.session.diaryUnlocked = true; A.render(); A.toast('已解鎖'); return true; } A.toast('密碼錯誤'); return false; });
  };
  A.actions.lockDiary = () => { A.session.diaryUnlocked = false; A.render(); };
  A.actions.setPin = () => {
    let first = '';
    pinPad('設定日記密碼', async v => {
      if (!first) { first = v; A.toast('請再輸入一次確認'); return false; }
      if (v !== first) { first = ''; A.toast('兩次不一致，請重新設定'); return false; }
      await A.setSettings({ pinHash: await A.sha(v) }); A.session.diaryUnlocked = true; A.toast('已設定密碼。私人日記在每次開啟 App 時需要解鎖'); A.render(); return true;
    });
  };

  /* ---------- detail with stickers ---------- */
  A.actions.showDiary = id => {
    const d = A.get(id); if (!d) return;
    if (!visible(d)) return A.actions.unlockDiary();
    const mem = (d.memberIds || []).map(A.get).filter(Boolean), L = d.links || {};
    const linkRow = (ids, fmt) => (ids || []).map(A.get).filter(Boolean).map(fmt).join('');
    const links = linkRow(L.tickets, t => `<span class="pill" data-act="showTicket" data-id="${esc(t.id)}" style="cursor:pointer">票根・${esc(t.concert)}</span>`) + linkRow(L.items, i => `<span class="pill" data-act="showItem" data-id="${esc(i.id)}" style="cursor:pointer">收藏・${esc(i.name)}</span>`) + linkRow(L.expenses, e => `<span class="pill" data-act="editExpense" data-id="${esc(e.id)}" style="cursor:pointer">儲值・${esc(e.title || A.catName(e.catId))} ${A.money(e.amount, e.currency)}</span>`);
    const media = d.media || [];
    const ov = A.sheet(d.title || '日記', `<div class="dpage${d.font === 'hand' ? ' hand' : ''}" id="dpage" style="--ac:${esc(A.gColor(d.groupId))}">
      ${(d.stickers || []).map((s, i) => `<span class="stk ${esc(s.t)}" data-si="${i}" style="left:${+s.x}%;top:${+s.y}%;--rot:${+s.r || 0}deg">${esc(s.txt || '')}</span>`).join('')}
      <div class="muted small">${A.fmtD(d.date)}（${A.wk(d.date)}）${d.mood ? '・心情 ' + esc(d.mood) : ''}${d.rating ? '・' + '★'.repeat(d.rating) : ''}</div>
      <h2 style="font-size:26px;margin:6px 0 10px">${esc(d.title || '')}</h2>
      ${mem.length || d.groupId ? `<div class="row small">${d.groupId ? `<span class="pill">${esc(A.gName(d.groupId))}</span>` : ''}${mem.map(m => `<span class="pill" style="background:${esc(m.color || '')}33">${esc(m.name)}</span>`).join('')}</div>` : ''}
      ${media.length ? `<div class="dmedia ${esc(d.layout || 'grid2')}">${media.map(m => `<div class="fr ${esc(d.frame || '')}" data-act="zoom" data-id="${esc(m.id)}" data-type="${m.type}">${m.type === 'video' ? `<video src="${A.blob(m.id)}" controls playsinline preload="metadata"></video>` : `<img src="${A.blob(m.id)}" alt="">`}</div>`).join('')}</div>` : ''}
      <div class="body">${esc(d.body || '')}</div>
      ${(d.tags || []).length ? `<div class="row small" style="margin-top:10px">${d.tags.map(t => `<span class="muted">#${esc(t)}</span>`).join('')}</div>` : ''}
    </div>
    ${links ? `<div class="sec row">${links}</div>` : ''}
    <div class="card sec"><h3>裝飾貼紙</h3><p class="muted small">點選加入貼紙，拖曳移動位置；點兩下貼紙可移除。</p><div class="row">${STK.map(([t, x], i) => `<button class="btn sm" data-stk="${i}">${t === 'tape' ? '紙膠帶' : esc(x)}</button>`).join('')}</div></div>
    <div class="fbar"><button class="btn" data-act="editDiaryClassic" data-id="${esc(d.id)}">以舊版表單編輯</button><button class="btn pri" data-act="editDiary" data-id="${esc(d.id)}">轉成拼貼並編輯</button></div>`);
    const page = ov.querySelector('#dpage');
    let stickers = (d.stickers || []).map(s => ({ ...s })), dirty = false;
    const persist = () => { if (!dirty) return; dirty = false; const cur = A.get(d.id); if (cur) A.save({ ...cur, stickers }); };
    const redraw = () => { page.querySelectorAll('.stk').forEach(n => n.remove()); page.insertAdjacentHTML('afterbegin', stickers.map((s, i) => `<span class="stk ${esc(s.t)}" data-si="${i}" style="left:${+s.x}%;top:${+s.y}%;--rot:${+s.r || 0}deg">${esc(s.txt || '')}</span>`).join('')); };
    ov.addEventListener('click', e => { const b = e.target.closest('[data-stk]'); if (b) { const [t, txt] = STK[+b.dataset.stk]; stickers.push({ t, txt, x: 20 + Math.random() * 60, y: 10 + Math.random() * 30, r: Math.round(Math.random() * 30 - 15) }); dirty = true; redraw(); persist(); } if (e.target.closest('[data-act]:not([data-act=zoom])')) ov.close(); });
    page.addEventListener('dblclick', e => { const s = e.target.closest('.stk'); if (s) { stickers.splice(+s.dataset.si, 1); dirty = true; redraw(); persist(); } });
    let drag = null;
    page.addEventListener('pointerdown', e => { const s = e.target.closest('.stk'); if (!s) return; drag = s; s.setPointerCapture(e.pointerId); e.preventDefault(); });
    page.addEventListener('pointermove', e => { if (!drag) return; const r = page.getBoundingClientRect(); const x = Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)), y = Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100)); drag.style.left = x + '%'; drag.style.top = y + '%'; const st = stickers[+drag.dataset.si]; st.x = Math.round(x * 10) / 10; st.y = Math.round(y * 10) / 10; dirty = true; });
    page.addEventListener('pointerup', () => { if (drag) { drag = null; persist(); } });
  };

  A.actions.editDiaryClassic = (id, prefill, t) => {
    if (prefill && prefill.dataset) { t = prefill; prefill = null; }
    const d = (typeof id === 'string' && A.get(id)) || {}, L = d.links || {};
    const exps = A.all('expense').filter(e => !e.zero).sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 60);
    A.form({
      title: d.id ? '編輯日記' : '寫一篇追星日記', key: 'diary', id: d.id,
      values: { date: t?.dataset?.day || A.today(), groupId: A.cur() !== 'all' ? A.cur() : '', layout: 'grid2', frame: 'polaroid', font: 'hand', ...d, lt: L.tickets, li: L.items, le: L.expenses, ...(prefill || {}) },
      fields: [
        { n: 'title', l: '標題', req: true },
        { n: 'date', l: '日期', t: 'date', half: true },
        { n: 'mood', l: '心情', t: 'select', o: [['', '—'], ...A.MOODS], half: true },
        { n: 'groupId', l: '關聯團體', t: 'select', o: A.groupOpts(), half: true },
        { n: 'rating', l: '星級評價', t: 'rating', half: true },
        { n: 'memberIds', l: '關聯成員', t: 'chips', o: A.members().map(m => [m.id, m.name, m.groupId]) },
        { n: 'body', l: '內容', t: 'textarea', ph: '今天的心動瞬間…' },
        { n: 'media', l: '照片與影片（可多張、可調整順序）', t: 'media', accept: 'image/*,video/mp4,video/webm,video/quicktime' },
        { n: 'cover', l: '封面（不選則用第一張照片）', t: 'image' },
        { n: 'layout', l: '圖片排列', t: 'select', o: [['grid2', '雙欄'], ['grid3', '三欄'], ['stack', '單欄大圖'], ['collage', '拼貼']], half: true },
        { n: 'frame', l: '相框', t: 'select', o: [['', '無'], ['polaroid', '拍立得'], ['film', '底片'], ['lace', '蕾絲'], ['round', '圓角']], half: true },
        { n: 'font', l: '文字風格', t: 'select', o: [['hand', '手寫風'], ['normal', '一般']], half: true },
        { n: 'tags', l: '標籤', t: 'tags', ph: '用逗號或空格分隔', half: true },
        { n: 'lt', l: '連結演唱會票根', t: 'chips', o: A.all('ticket').map(x => [x.id, x.concert]) },
        { n: 'li', l: '連結收藏品', t: 'chips', o: A.all('item').slice(-40).map(x => [x.id, x.name]) },
        { n: 'le', l: '連結儲值紀錄（最近 60 筆）', t: 'chips', o: exps.map(x => [x.id, `${A.fmtD(x.date)} ${x.title || A.catName(x.catId)}`]) },
        { n: 'private', l: '設為私人日記（需密碼解鎖）', t: 'check' }
      ],
      onSave: async v => {
        const links = { tickets: v.lt, items: v.li, expenses: v.le }; delete v.lt; delete v.li; delete v.le;
        await A.save({ ...d, ...v, links, kind: 'diary' });
        if (v.private && !A.settings().pinHash) { A.toast('請設定日記密碼'); setTimeout(A.actions.setPin, 400); } else A.toast('日記已儲存');
      },
      onDelete: d.id ? () => A.del(d.id) : null
    });
  };
})(App);
