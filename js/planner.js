/* OSHI ARCHIVE — 月度追星計畫 Monthly Oshi Planner */
(function (A) {
  const { esc, $$ } = A;
  const TODO_T = { todo: '待辦', activity: '追星行程', ticketing: '搶票／抽選' };
  const planId = (ym, g) => `plan_${ym.replace('-', '')}_${g}`;
  const P = () => (A.ui.f.plan ||= {});
  const monthRange = ym => { const [y, m] = ym.split('-').map(Number); return [new Date(y, m - 1, 1), new Date(y, m, 0, 23, 59, 59)]; };
  const inM = (d, ym) => (d || '').slice(0, 7) === ym;

  A.monthData = ym => {
    const [from, to] = monthRange(ym), occ = A.occurrences(from, to);
    const evs = occ.filter(o => o.main), auto = occ.filter(o => o.auto), dls = occ.filter(o => o.dl);
    const todos = A.scoped('todo').filter(t => inM(t.date, ym)).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    const tickets = A.scoped('ticket').filter(t => inM(t.datetime, ym));
    return {
      occ, todos, tickets, dls,
      concerts: evs.filter(o => /演唱會/.test(o.type)),
      publicEv: evs.filter(o => !/演唱會|專輯|週邊/.test(o.type)),
      releases: evs.filter(o => /專輯/.test(o.type)),
      merch: evs.filter(o => /週邊/.test(o.type)),
      bdays: auto.filter(o => /生日/.test(o.title)), annis: auto.filter(o => !/生日/.test(o.title)),
      wish: A.scoped('expense').filter(e => e.status === 'wish' && inM(e.date, ym)).concat(A.scoped('item').filter(i => i.status === '願望清單' && inM(i.date || i.created, ym))),
      spend: A.scoped('expense').filter(e => A.isSpent(e) && inM(e.date, ym)),
      items: A.scoped('item').filter(i => inM(i.created, ym) || inM(i.date, ym)),
      songs: A.scoped('weekly').filter(w => inM(w.date, ym)),
      stamps: A.scoped('passport').filter(p => inM(p.date, ym)),
      diaries: A.scoped('diary').filter(d => inM(d.date, ym) && (!d.private || A.session.diaryUnlocked))
    };
  };

  const occLine = o => { const ev = o.ev, key = ev ? 'ev:' + ev.id : ''; return `<div class="li ev" style="--c:${esc(A.gColor(ev ? ev.groupId : o.groupId))}"${ev ? ` data-act="showEvent" data-id="${esc(ev.id)}"` : ''}><div class="t"><b>${esc(o.title)}</b><span class="muted small">${A.fmtD(A.dstr(o.at))}（${A.wk(A.dstr(o.at))}）・${esc(o.type || '')}${ev && ev.attended ? '・已參加' : ''}</span></div><span class="cd" style="font-size:20px">${A.cdText(o.at)}</span></div>${ev && o.main && !A.get(A.ppIdFor(key)) && A.parse(ev.start) <= new Date() ? `<div style="margin:-4px 0 6px 12px">${A.attendBtn(key, ev.start)}</div>` : ''}`; };
  const todoLine = t => `<div class="li" style="cursor:default;--c:${esc(t.color || A.gColor(t.groupId))};border-left:5px solid var(--c)"><label class="chk" style="min-height:0"><input type="checkbox" data-chg="todoDone" data-id="${esc(t.id)}"${t.done ? ' checked' : ''} aria-label="完成"></label><div class="t" data-act="editTodo" data-id="${esc(t.id)}" style="cursor:pointer"><b style="${t.done ? 'text-decoration:line-through;opacity:.6' : ''}">${esc(t.title)}</b><span class="muted small">${A.fmtD(t.date)}${t.time ? ' ' + esc(t.time) : ''}・${TODO_T[t.type] || '待辦'}${t.remindAt ? '・提醒 ' + A.fmtDT(t.remindAt) : ''}</span></div>${t.type === 'activity' ? A.attendBtn('td:' + t.id, t.date + 'T' + (t.time || '00:00')) : ''}</div>`;
  const list = (arr, f, empty) => arr.length ? `<div class="list">${arr.map(f).join('')}</div>` : `<p class="muted small">${empty}</p>`;

  A.views.plan = () => {
    const f = P(), ym = f.month || A.ym(A.today()), mode = f.mode || 'book', gid = A.cur();
    const plan = A.get(planId(ym, gid)) || {}, M = A.monthData(ym), bs = budgetFor(gid, ym);
    let h = `<div class="sec row"><h1 class="y2k">${ym.replace('-', '.')} 追星計畫</h1><span class="spacer"></span><button class="btn sm" data-act="editPlan">編輯本月計畫</button><button class="btn pri sm" data-act="editTodo">＋ 行程／待辦</button></div>
      <div class="row">${A.monthNav('plan', ym)}<span class="pill">${esc(A.get(gid)?.name || '全部團體')}</span><span class="spacer"></span><a class="link" href="#events">公開活動追蹤</a></div>`;
    h += `<div style="margin-top:12px">${A.seg('plan', 'mode', [['book', '手帳'], ['cal', '月曆'], ['list', '清單']], mode)}</div>`;
    if (mode === 'cal') {
      // 正方形月曆：每天只放一張照片＋紀念章（印章直接讀取追星護照紀錄，兩邊同一份資料）
      const cells = {}, today = A.today();
      const days = new Set([...A.all('calphoto').filter(c => inM(c.date, ym)).map(c => c.date), ...M.stamps.map(p => p.date)]);
      days.forEach(d => {
        const ph = A.get(A.calPhotoId(d)), st = M.stamps.filter(p => p.date === d);
        cells[d] = (ph && ph.photo ? `<img class="cp" src="${esc(A.blob(ph.photo))}" alt="" loading="lazy">` : '') + (st.length ? `<span class="cst" aria-label="紀念章 ${st.length} 枚">${A.stampSvg(st[0], 64)}${st.length > 1 ? `<em>×${st.length}</em>` : ''}</span>` : '');
      });
      const day = f.day;
      let panel = '';
      if (day) {
        const ph = A.get(A.calPhotoId(day)), st = M.stamps.filter(p => p.date === day), future = day > today;
        const dayList = [...M.occ.filter(o => A.dstr(o.at) === day).map(occLine), ...M.todos.filter(t => t.date === day).map(todoLine)];
        panel = `<section class="win sec calday"><div class="wt"><span class="ti">${A.fmtD(day)}</span></div><div class="wb2"><div class="cdgrid">
          <div><h3>這天的照片</h3><div class="cdph">${ph && ph.photo ? `<img src="${esc(A.blob(ph.photo))}" alt="${A.fmtD(day)} 的照片">` : '<span class="muted small">還沒有照片</span>'}</div>
            <div class="row" style="margin-top:8px">${A.canUpload() ? `<button class="btn sm pri" data-act="calPhoto" data-id="${day}">${ph && ph.photo ? '更換照片' : '＋ 放一張照片'}</button>` : '<span class="muted small">目前無法上傳照片</span>'}${ph && ph.photo ? `<button class="btn sm dan" data-act="calPhotoDel" data-id="${day}">移除照片</button>` : ''}</div></div>
          <div><h3>紀念章</h3><div class="cdst">${st.map(p => `<button class="stamp" data-act="showStamp" data-id="${esc(p.id)}">${A.stampSvg(p, 96)}</button>`).join('') || `<span class="muted small">${future ? '活動尚未發生，僅顯示為計畫，不會提前蓋章。' : '這天還沒有紀念章。'}</span>`}</div>
            <div class="row" style="margin-top:8px">${future ? '<button class="btn sm" disabled>尚未發生（計畫中）</button>' : `<button class="btn sm pri" data-act="calStamp" data-id="${day}">${st.length ? '＋ 再蓋一枚' : '蓋紀念章'}</button>`}<a class="link" href="#passport">追星護照</a></div>
            <p class="muted small" style="margin:6px 0 0">印章會同步存進追星護照；有對應的已追蹤活動時請在表單中選擇，避免重複蓋章。</p></div>
        </div></div></section>
        <div class="sechd"><h2>這天的行程</h2><button class="link" data-act="editTodo" data-day="${day}">＋ 這天新增</button></div><div class="list">${dayList.join('') || '<p class="muted">這天沒有安排</p>'}</div>`;
      }
      return h + `<div class="win sec" style="padding:12px"><p class="muted small" style="margin:0 0 8px">月曆每天放一張照片、蓋上追星護照的紀念章。點日期可放照片、蓋章、查看當天行程。</p>${A.calendar(ym, cells, 'planDay', 'sq')}</div>${panel}`;
    }
    if (mode === 'list') {
      const all = [...M.occ.map(o => [A.dstr(o.at), occLine(o)]), ...M.todos.map(t => [t.date, todoLine(t)]), ...M.tickets.map(t => [t.datetime.slice(0, 10), `<div class="li" data-act="showTicket" data-id="${esc(t.id)}"><div class="t"><b>票根・${esc(t.concert)}</b><span class="muted small">${A.fmtDT(t.datetime)}</span></div></div>`]), ...M.stamps.map(p => [p.date, `<div class="li" data-act="showStamp" data-id="${esc(p.id)}"><div class="t"><b>已參加・${esc(p.title)}</b><span class="muted small">${A.fmtD(p.date)}・追星護照印章</span></div></div>`])].sort((a, b) => a[0].localeCompare(b[0]));
      return h + `<div class="list sec">${all.map(x => x[1]).join('') || A.empty('這個月還沒有任何安排', 'editTodo', '＋ 行程／待辦')}</div>`;
    }
    // 手帳 mode
    const W = (t, b, id, links) => A.win(t, b, { id: 'pl_' + id, links });
    const sum = M.spend.reduce((s, e) => s + A.expTWD(e), 0);
    const ant = plan.anticipated && (A.get(plan.anticipated)) ;
    h += `<div class="sec planbook" id="planbook" style="position:relative;padding:14px;border-radius:10px;border:1.5px dashed var(--frame);${plan.bgColor ? `background:${esc(plan.bgColor)};` : ''}${plan.bg ? `background:url('${A.blob(plan.bg)}') center/cover;` : ''}">
      <div id="planStk" style="position:absolute;inset:0;pointer-events:none;z-index:3"></div>
      <div class="grid">
      ${W('本月追星目標', `<p style="white-space:pre-wrap;font-family:var(--hand);font-size:18px;margin:0">${esc(plan.goal || '還沒寫下本月目標')}</p><div class="small" style="margin-top:8px"><b>本月最期待</b>：${esc(ant ? (ant.title || ant.concert) : plan.anticipatedText || '未設定')}</div>`, 'goal', '<button class="wl" data-act="editPlan">編輯</button>')}
      ${W('本月儲值預算・存錢目標', `${bs.b ? `<div class="row small"><span>本月儲值 ${A.money(sum)}</span><span class="spacer"></span><span>儲值預算 ${A.money(bs.b)}</span></div><div class="meter ${sum > bs.b ? 'over' : ''}"><i style="width:${Math.min(100, sum / bs.b * 100)}%"></i></div>` : `<p class="muted small">尚未設定儲值預算 <button class="link" data-act="editBudget" data-id="${esc(gid)}">設定</button></p>`}
        <div class="row small" style="margin-top:10px"><span>存錢目標 ${plan.saveGoal ? A.money(plan.saveGoal) : '未設定'}</span><span class="spacer"></span><span>已存 ${A.money(plan.saved || 0)}</span></div>${plan.saveGoal ? `<div class="meter"><i style="width:${Math.min(100, (plan.saved || 0) / plan.saveGoal * 100)}%;background:repeating-linear-gradient(90deg,var(--ok) 0 10px,transparent 10px 12px)"></i></div>` : ''}`, 'budget', '<button class="wl" data-act="editPlan">編輯</button>')}
      ${W('本月待辦事項', list(M.todos.filter(t => t.type !== 'ticketing'), todoLine, '沒有待辦'), 'todo', '<button class="wl" data-act="editTodo">＋ 新增</button>')}
      ${W('本月搶票及抽選計畫', list(M.todos.filter(t => t.type === 'ticketing'), todoLine, '') + list(M.dls, occLine, M.todos.some(t => t.type === 'ticketing') ? '' : '沒有搶票或抽選期限'), 'tix', '<button class="wl" data-act="editTodo" data-type="ticketing">＋ 新增</button>')}
      ${W('本月演唱會', list(M.concerts, occLine, '') + (M.tickets.length ? `<div class="list" style="margin-top:6px">${M.tickets.map(t => `<div class="li" data-act="showTicket" data-id="${esc(t.id)}"><div class="t"><b>票根・${esc(t.concert)}</b><span class="muted small">${A.fmtDT(t.datetime)}</span></div></div>`).join('')}</div>` : M.concerts.length ? '' : '<p class="muted small">這個月沒有演唱會</p>'), 'concert')}
      ${W('本月公開活動', list(M.publicEv, occLine, '沒有其他公開活動'), 'pub', '<a href="#events">追蹤</a>')}
      ${W('本月專輯發售', list(M.releases, occLine, '沒有專輯發售'), 'rel')}
      ${W('本月週邊發售', list(M.merch, occLine, '沒有週邊發售'), 'merch')}
      ${W('本月成員生日・團體紀念日', list([...M.bdays, ...M.annis], occLine, '沒有生日或紀念日'), 'bday')}
      ${W('本月願望清單', M.wish.length ? `<div class="list">${M.wish.map(w => w.kind === 'item' ? `<div class="li" data-act="showItem" data-id="${esc(w.id)}"><div class="t"><b>${esc(w.name)}</b><span class="muted small">收藏圖鑑・願望清單</span></div></div>` : `<div class="li" data-act="editExpense" data-id="${esc(w.id)}"><div class="t"><b>${esc(w.title || '')}</b><span class="muted small">儲值・願望清單</span></div><span class="amt">${A.money(w.amount, w.currency)}</span></div>`).join('')}</div>` : '<p class="muted small">沒有願望清單</p>', 'wish')}
      ${W('本月儲值', `<div class="big">${A.money(sum)}</div>${list(M.spend.slice(0, 5), e => `<div class="li" data-act="editExpense" data-id="${esc(e.id)}"><div class="t"><b>${esc(e.title || A.catName(e.catId))}</b><span class="muted small">${A.fmtD(e.date)}</span></div><span class="amt">${A.money(e.amount, e.currency)}</span></div>`, '這個月還沒有儲值')}`, 'spend', '<a href="#ledger">儲值明細</a>')}
      ${W('本月新增收藏品', M.items.length ? `<div class="scroll">${M.items.slice(0, 12).map(i => `<div class="pc" style="width:80px" data-act="showItem" data-id="${esc(i.id)}">${i.front ? `<img src="${A.blob(i.front)}" alt="">` : `<div class="ph">${esc(i.name)}</div>`}</div>`).join('')}</div>` : '<p class="muted small">這個月沒有新收藏</p>', 'items')}
      ${W('本月最愛歌曲', (M.songs.length ? `<div class="list">${M.songs.map(w => `<div class="li" data-act="showWeekly" data-id="${esc(w.id)}"><span class="disc" style="width:36px;height:36px"></span><div class="t"><b>${esc(A.songTitle(w))}</b><span class="muted small">${esc(w.week)}</span></div></div>`).join('')}</div>` : '') + (plan.favSong ? `<p style="font-family:var(--hand);margin:8px 0 0">♪ ${esc(plan.favSong)}</p>` : M.songs.length ? '' : '<p class="muted small">每週日選一首本週最愛歌曲，會自動出現在這裡</p>'), 'song', '<a href="#weekly">每週選歌</a>')}
      ${W('本月追星護照印章', M.stamps.length ? `<div class="stamps" style="grid-template-columns:repeat(auto-fill,minmax(80px,1fr))">${M.stamps.map(p => `<button class="stamp" data-act="showStamp" data-id="${esc(p.id)}">${A.stampSvg(p, 80)}</button>`).join('')}</div>` : '<p class="muted small">參加活動後按「我參加了」就能蓋章</p>', 'stamp')}
      ${W('本月追星心得', `<p style="white-space:pre-wrap;font-family:var(--hand);font-size:17px;margin:0">${esc(plan.review || '月底回來寫下這個月的心得吧')}</p>`, 'review', '<button class="wl" data-act="editPlan">編輯</button>')}
      ${W('本月回憶照片', (plan.photos || []).length ? `<div class="album">${plan.photos.map(m => `<div data-act="zoom" data-id="${esc(m.id)}" data-type="${m.type}">${m.type === 'video' ? `<video src="${A.blob(m.id)}" muted playsinline></video>` : `<img src="${A.blob(m.id)}" alt="" loading="lazy">`}</div>`).join('')}</div>` : '<p class="muted small">還沒有回憶照片</p>', 'photo', '<button class="wl" data-act="editPlan">上傳</button>')}
      </div></div>
      <div class="row"><button class="btn sm" data-act="planDeco">裝飾：貼紙與背景</button>${(plan.stickers || []).length ? '<span class="muted small">拖曳貼紙調整位置，點兩下移除</span>' : ''}</div>`;
    return h;
  };
  const budgetFor = (gid, ym) => { const b = A.settings().budgets[gid] || {}; return { b: b.m || 0 }; };
  A.actions.planDay = d => { P().day = d; A.render(); };
  A.calPhotoId = d => 'calp_' + d;
  A.actions.calPhoto = d => {
    const cur = A.get(A.calPhotoId(d));
    A.form({ title: A.fmtD(d) + '・這天的照片', values: { photo: cur?.photo || '' }, fields: [{ n: 'photo', l: '照片（每天一張）', t: 'image', req: true }],
      onSave: async v => { if (!v.photo) { A.toast('請先選一張照片'); return false; } await A.save({ ...(cur || {}), kind: 'calphoto', date: d, photo: v.photo, groupId: A.cur() !== 'all' ? A.cur() : '' }, A.calPhotoId(d)); A.toast('已放上這天的照片'); } });
  };
  A.actions.calPhotoDel = async d => { await A.del(A.calPhotoId(d)); A.toast('已移除這天的照片'); A.render(); };
  A.actions.calStamp = d => { if (d > A.today()) return A.toast('活動尚未發生，只能先顯示為計畫，不會提前發放印章'); A.actions.editStamp(null, { date: d }); };
  A.actions.todoDone = async (v, t) => { const r = A.get(t.dataset.id); if (r) await A.save({ ...r, done: t.checked }); };

  /* plan stickers overlay + calendar drag */
  A.afterRender.push(r => {
    if (r !== 'plan') return;
    const f = P(), ym = f.month || A.ym(A.today()), id = planId(ym, A.cur());
    const lay = document.getElementById('planStk'), book = document.getElementById('planbook');
    if (lay && book) {
      const plan = A.get(id) || {}, stk = (plan.stickers || []).map(s => ({ ...s }));
      lay.innerHTML = stk.map((s, i) => `<div data-si="${i}" style="position:absolute;left:${+s.x}%;top:${+s.y}%;width:${+s.w || 70}px;height:${+s.w || 70}px;transform:translate(-50%,-50%) rotate(${+s.r || 0}deg);pointer-events:auto;cursor:grab;touch-action:none">${A.stickerHtml ? A.stickerHtml(s) : ''}</div>`).join('');
      let drag = null;
      const save = () => A.save({ ...(A.get(id) || { kind: 'plan', ym, gid: A.cur() }), stickers: stk }, id);
      lay.onpointerdown = e => { const el = e.target.closest('[data-si]'); if (!el) return; drag = el; el.setPointerCapture(e.pointerId); e.preventDefault(); };
      lay.onpointermove = e => { if (!drag) return; const rc = book.getBoundingClientRect(), s = stk[+drag.dataset.si]; s.x = Math.round(Math.max(0, Math.min(100, (e.clientX - rc.left) / rc.width * 100)) * 10) / 10; s.y = Math.round(Math.max(0, Math.min(100, (e.clientY - rc.top) / rc.height * 100)) * 10) / 10; drag.style.left = s.x + '%'; drag.style.top = s.y + '%'; };
      lay.onpointerup = () => { if (drag) { drag = null; save(); } };
      lay.ondblclick = e => { const el = e.target.closest('[data-si]'); if (el) { stk.splice(+el.dataset.si, 1); save(); } };
    }
    // drag personal plan items between days
    $$('.cal [data-drag]').forEach(chip => {
      chip.addEventListener('pointerdown', e => {
        e.stopPropagation(); const sx = e.clientX, sy = e.clientY; let moving = false, over = null;
        chip.setPointerCapture(e.pointerId);
        const mv = ev => { if (!moving && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return; moving = true; chip.style.transform = `translate(${ev.clientX - sx}px,${ev.clientY - sy}px)`; chip.style.position = 'relative'; chip.style.zIndex = 9; const c = document.elementsFromPoint(ev.clientX, ev.clientY).find(x => x.classList?.contains('d')); if (over !== c) { over && over.classList.remove('drop'); over = c; c && c.classList.add('drop'); } };
        const up = async () => { chip.removeEventListener('pointermove', mv); chip.removeEventListener('pointerup', up); chip.style.transform = ''; over && over.classList.remove('drop');
          if (moving) { A._noDayClick = Date.now(); const t = A.get(chip.dataset.drag); if (t && over && over.dataset.id && over.dataset.id !== t.date) { await A.save({ ...t, date: over.dataset.id }); A.toast(`已移到 ${A.fmtD(over.dataset.id)}`); } }
          else A.editors.todo(chip.dataset.drag); };
        chip.addEventListener('pointermove', mv); chip.addEventListener('pointerup', up);
      });
      chip.addEventListener('click', e => e.stopPropagation());
    });
  });
  const _pd = A.actions.planDay; A.actions.planDay = d => { if (Date.now() - (A._noDayClick || 0) < 400) return; _pd(d); };

  A.actions.planDeco = () => {
    const f = P(), ym = f.month || A.ym(A.today()), id = planId(ym, A.cur()), plan = A.get(id) || {};
    const lib = A.STICKER_KEYS || [];
    const ov = A.sheet('裝飾本月手帳', `<h3>貼紙</h3><div class="cg-lib" style="margin:8px 0 16px">${lib.map(k => `<button data-k="${esc(k)}" aria-label="加入貼紙">${A.stickerHtml({ k })}</button>`).join('')}${A.all('asset').filter(a => a.cat !== 'bg').map(a => `<button data-a="${esc(a.assetId)}" aria-label="加入我的素材"><img src="${A.blob(a.assetId)}" alt=""></button>`).join('')}</div>
      <form class="f" id="decoF"><label class="fld half"><span>背景顏色</span><input type="color" name="bgColor" value="${esc(plan.bgColor || '#fff7fc')}"></label><div class="fld half"><span>背景圖片</span><div class="media" data-media="bg" data-single="1" data-accept="image/*"></div></div><div class="fbar"><button type="button" class="btn" data-clear>清除背景</button><button class="btn pri">套用背景</button></div></form>`);
    const F = { media: { bg: plan.bg ? [{ id: plan.bg, type: 'image' }] : [] } };
    const mb = ov.querySelector('[data-media]'); A.drawMedia(mb, F);
    const base = () => A.get(id) || { kind: 'plan', ym, gid: A.cur() };
    ov.addEventListener('click', async e => {
      const b = e.target.closest('[data-k],[data-a]');
      if (b) { const s = { k: b.dataset.k || '', asset: b.dataset.a || '', x: 20 + Math.random() * 60, y: 10 + Math.random() * 40, w: 70, r: Math.round(Math.random() * 24 - 12), c: A.gColor(A.cur()) }; await A.save({ ...base(), stickers: [...(base().stickers || []), s] }, id); A.toast('已貼上，可在手帳上拖曳'); }
      const rm = e.target.closest('[data-rm]'); if (rm) { F.media.bg = []; A.drawMedia(mb, F); }
      if (e.target.closest('[data-clear]')) { await A.save({ ...base(), bg: '', bgColor: '' }, id); ov.close(); }
    });
    ov.addEventListener('change', async e => { if (e.target.type === 'file') { const file = e.target.files[0]; if (file) { try { F.media.bg = [await A.upload(file)]; } catch (err) { A.toast('上傳失敗'); } A.drawMedia(mb, F); } } });
    ov.querySelector('#decoF').addEventListener('submit', async e => { e.preventDefault(); await A.save({ ...base(), bgColor: e.target.elements.bgColor.value, bg: F.media.bg[0]?.id || '' }, id); ov.close(); A.toast('已套用背景'); });
  };

  A.editors.plan = A.actions.editPlan = () => {
    const f = P(), ym = f.month || A.ym(A.today()), gid = A.cur(), id = planId(ym, gid), plan = A.get(id) || {}, M = A.monthData(ym);
    const antOpts = [['', '（自己填寫）'], ...M.occ.filter(o => o.ev && o.main).map(o => [o.ev.id, o.title]), ...M.tickets.map(t => [t.id, '票根・' + t.concert]), ...M.todos.filter(t => t.type === 'activity').map(t => [t.id, t.title])];
    A.form({
      title: `${ym.replace('-', ' 年 ')} 月追星計畫`, key: 'plan', values: plan,
      fields: [
        { n: 'goal', l: '本月追星目標', t: 'textarea' },
        { n: 'anticipated', l: '本月最期待的活動', t: 'select', o: antOpts, half: true },
        { n: 'anticipatedText', l: '或自己填寫', half: true },
        { n: 'saveGoal', l: '本月存錢目標（台幣）', t: 'number', half: true },
        { n: 'saved', l: '目前已存（台幣）', t: 'number', half: true },
        { n: 'favSong', l: '本月最愛歌曲（文字備註）', hint: '每週選的最愛歌曲會自動顯示，這裡可以另外寫一句' },
        { n: 'review', l: '本月追星心得', t: 'textarea' },
        { n: 'photos', l: '本月回憶照片', t: 'media', accept: 'image/*,video/mp4,video/webm,video/quicktime' }
      ],
      onSave: async v => { await A.save({ ...plan, ...v, kind: 'plan', ym, gid }, id); A.toast('本月計畫已儲存'); }
    });
  };

  A.editors.todo = A.actions.editTodo = (id, prefill, t) => {
    if (prefill && prefill.dataset) { t = prefill; prefill = null; }
    const td = (typeof id === 'string' && A.get(id)) || {};
    A.form({
      title: td.id ? '編輯行程／待辦' : '新增行程／待辦', key: 'todo', id: td.id,
      values: { date: t?.dataset?.day || P().day || A.today(), type: t?.dataset?.type || 'todo', groupId: A.cur() !== 'all' ? A.cur() : '', cat: '演唱會', ...td, ...(prefill || {}) },
      fields: [
        { n: 'title', l: '內容', req: true },
        { n: 'type', l: '種類', t: 'select', o: Object.entries(TODO_T), half: true },
        { n: 'cat', l: '行程類型（追星行程用）', t: 'select', o: ['演唱會', '見面會', '應援活動', '展覽／快閃店', '電影／節目', '其他'], half: true },
        { n: 'date', l: '日期', t: 'date', req: true, half: true },
        { n: 'time', l: '時間', t: 'time', half: true },
        { n: 'groupId', l: '團體', t: 'select', o: A.groupOpts(), half: true },
        { n: 'memberId', l: '成員', t: 'select', o: A.memberOpts(), half: true },
        { n: 'color', l: '標籤顏色（預設用團體／成員應援色）', t: 'color', half: true, def: A.gColor(A.cur()) },
        { n: 'remindAt', l: '個人提醒時間', t: 'datetime', half: true },
        { n: 'done', l: '已完成', t: 'check' },
        { n: 'note', l: '備註', t: 'textarea' }
      ],
      onSave: async v => { if (v.memberId && !td.color && v.color === A.gColor(A.cur())) v.color = A.get(v.memberId)?.color || v.color; await A.save({ ...td, ...v, kind: 'todo' }); A.toast('已儲存'); },
      onDelete: td.id ? async () => { if (td.passportId && A.get(td.passportId) && await A.ask('這個行程已經有追星護照印章，要一起刪除印章嗎？', '一起刪除')) await A.del(td.passportId); await A.del(td.id); } : null
    });
  };

  // personal reminders + weekly song reminder feed the shared reminder list
  (A.extraReminders ||= []).push(now => A.all('todo').filter(t => t.remindAt && !t.done).map(t => ({ key: 'td' + t.id + t.remindAt, title: t.title, at: A.parse(t.date + 'T' + (t.time || '09:00')) || A.parse(t.remindAt), fire: A.parse(t.remindAt) })).filter(r => r.fire && now >= r.fire && r.at >= new Date(now - 864e5)));
})(App);
