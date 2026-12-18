/* 追星手帳 — 演唱會紀錄與虛擬票根 */
(function (A) {
  const { esc } = A;
  const STYLES = [['retro', '復古紙本'], ['holo', '全息雷射'], ['clear', '透明'], ['minimal', '極簡']];
  const tColor = t => t.colorMode === 'member' && A.get((t.memberIds || [])[0]) ? A.get(t.memberIds[0]).color : t.colorMode === 'custom' && t.color ? t.color : A.gColor(t.groupId);
  A.ticketHtml = t => {
    const d = A.parse(t.datetime);
    const serial = (t.id || 'TICKET').slice(-6).toUpperCase();
    return `<div class="tk ${esc(t.style || 'retro')}" style="--tc:${esc(tColor(t))}${t.bgImage ? `;--tbg:linear-gradient(rgb(255 255 255/.78),rgb(255 255 255/.78)),url('${A.blob(t.bgImage)}')` : ''}" data-act="showTicket" data-id="${esc(t.id)}">
      <div class="main"><div class="tn">${esc(t.headline || 'ADMIT ONE ・ MEMORIAL TICKET')}</div>
        <h3>${esc(t.concert || '演唱會')}</h3><div class="small">${esc([A.gName(t.groupId), t.tour].filter(Boolean).join('｜'))}</div>
        <div class="meta"><div>日期<b>${d ? `${d.getFullYear()}.${A.pad(d.getMonth() + 1)}.${A.pad(d.getDate())}` : '—'}</b></div><div>開演<b>${d && /T/.test(t.datetime) ? A.pad(d.getHours()) + ':' + A.pad(d.getMinutes()) : '—'}</b></div><div>城市<b>${esc(t.city || '—')}</b></div><div>場館<b style="font-size:13px;font-family:inherit">${esc(t.venue || '—')}</b></div></div>
        <div class="note">${esc(t.footnote || '本票根為個人紀念收藏，不具實際入場效力')}</div></div>
      <div class="stub"><div class="small">${esc(t.area || 'AREA')}${t.floor ? ' ・' + esc(t.floor) : ''}</div><div><div class="small">ROW ${esc(t.row || '-')}</div><div class="seatno">${esc(t.seat || '—')}</div></div><div><div class="bc"></div><div class="small" style="margin-top:4px;font-family:var(--num)">No.${esc(t.entryNo || serial)}</div></div></div></div>`;
  };

  A.views.tickets = () => {
    const f = A.ui.f.tickets || {}, mode = f.mode || 'book';
    const rows = A.scoped('ticket').sort((a, b) => (b.datetime || '').localeCompare(a.datetime || ''));
    let h = `<div class="sec"><div class="row"><h1>演唱會票根</h1><span class="spacer"></span><button class="btn sm" data-act="nav" data-id="seat">3D 座位回憶</button><button class="btn pri sm" data-act="editTicket">＋ 新增票根</button></div></div>`;
    h += A.seg('tickets', 'mode', [['book', '票根收藏冊'], ['tl', '時間軸']], mode);
    if (!rows.length) return h + A.empty('參加演唱會後，為那一晚做一張專屬票根', 'editTicket', '＋ 新增票根');
    const total = rows.reduce((s, t) => s + A.toTWD(t.price || 0, t.currency || 'TWD'), 0);
    h += `<div class="grid sm sec"><div class="card"><div class="muted small">參加場次</div><div class="big">${rows.length}</div></div><div class="card"><div class="muted small">票價總計</div><div class="big">${A.money(total)}</div></div><div class="card"><div class="muted small">去過的城市</div><div class="big">${new Set(rows.map(t => t.city).filter(Boolean)).size}</div></div></div>`;
    if (mode === 'tl') return h + `<div class="tl sec">${rows.map(t => `<div class="ti"><div class="muted small">${A.fmtDT(t.datetime)}</div>${A.ticketHtml(t)}</div>`).join('')}</div>`;
    return h + `<div class="grid sec" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,420px),1fr));gap:22px">${rows.map(A.ticketHtml).join('')}</div>`;
  };

  A.actions.showTicket = id => {
    const t = A.get(id); if (!t) return;
    const mem = (t.memberIds || []).map(A.get).filter(Boolean), media = t.media || [];
    const block = (l, v) => v ? `<div class="sec"><h3>${l}</h3><div style="white-space:pre-wrap;margin-top:6px">${esc(v)}</div></div>` : '';
    const ov = A.sheet(t.concert || '票根', `<div id="tkx" style="padding:10px 4px">${A.ticketHtml(t)}</div>
      <div class="row"><button class="btn" data-x="png">匯出票根圖片</button><button class="btn" data-act="seatFor" data-id="${esc(t.id)}">3D 座位回憶</button><button class="btn pri" data-act="editTicket" data-id="${esc(t.id)}">編輯</button></div>
      <div class="grid sm sec">${[['巡演', t.tour], ['演出成員', mem.map(m => m.name).join('、')], ['國家／城市', [t.country, t.city].filter(Boolean).join(' ')], ['場館', t.venue], ['座位', [t.area, t.floor && t.floor + '樓', t.row && t.row + '排', t.seat && t.seat + '號'].filter(Boolean).join(' ')], ['票價', t.price ? A.money(t.price, t.currency || 'TWD') : ''], ['入場序號', t.entryNo], ['同行者', t.companions]].filter(x => x[1]).map(([l, v]) => `<div><div class="muted small">${l}</div><b>${esc(v)}</b></div>`).join('')}</div>
      ${t.seatShot ? `<div class="sec"><h3>座位視角截圖（模擬）</h3><img src="${A.blob(t.seatShot)}" alt="座位視角截圖" style="border-radius:14px;margin-top:6px;cursor:zoom-in" data-act="zoom" data-id="${esc(t.seatShot)}"></div>` : ''}
      ${block('最難忘的瞬間', t.moment)}${block('個人心得', t.review)}${block('演出歌單', t.setlist)}
      ${[t.poster, t.stub].some(Boolean) || media.length ? `<div class="sec"><h3>海報、實體票根與現場照片</h3><div class="album" style="margin-top:8px">${[t.poster, t.stub].filter(Boolean).map(x => ({ id: x, type: 'image' })).concat(media).map(m => `<div data-act="zoom" data-id="${esc(m.id)}" data-type="${m.type}">${m.type === 'video' ? `<video src="${A.blob(m.id)}" muted playsinline preload="metadata"></video>` : `<img src="${A.blob(m.id)}" alt="">`}</div>`).join('')}</div></div>` : ''}`);
    ov.addEventListener('click', async e => {
      if (e.target.closest('[data-x=png]')) {
        if (!window.html2canvas) return A.toast('圖片匯出元件尚未載入，請稍候再試');
        A.toast('正在產生圖片…');
        const el = ov.querySelector('#tkx .tk'); el.style.animation = 'none';
        try { const c = await html2canvas(el, { scale: 2, backgroundColor: null, useCORS: true }); c.toBlob(b => A.saveFile(`票根_${(t.concert || 'ticket').slice(0, 20)}.png`, b, 'image/png'), 'image/png'); }
        catch (err) { A.toast('匯出失敗'); }
        el.style.animation = '';
      } else if (e.target.closest('[data-act]:not([data-act=zoom])')) ov.close();
    });
  };

  A.editors.ticket = A.actions.editTicket = (id, prefill) => {
    if (prefill && prefill.dataset) prefill = null;
    const t = (typeof id === 'string' && A.get(id)) || {}, ppLink = prefill && prefill._pp;
    A.form({
      title: t.id ? '編輯票根' : '建立虛擬票根', key: 'ticket', id: t.id,
      values: { style: 'retro', colorMode: 'group', currency: 'TWD', groupId: A.cur() !== 'all' ? A.cur() : '', ...t, ...(prefill || {}) },
      top: '<p class="fld notice small">虛擬票根僅供個人收藏，不具備實際入場效力。所有欄位都可以之後再修改。</p>',
      fields: [
        { n: 'concert', l: '演唱會名稱', req: true },
        { n: 'tour', l: '巡演名稱', half: true },
        { n: 'datetime', l: '日期及時間', t: 'datetime', half: true },
        { n: 'groupId', l: '演出團體', t: 'select', o: A.groupOpts(), half: true },
        { n: 'memberIds', l: '演出成員', t: 'chips', o: A.members().map(m => [m.id, m.name, m.groupId]) },
        { n: 'country', l: '國家', half: true }, { n: 'city', l: '城市', half: true },
        { n: 'venue', l: '演出場館', list: [...new Set(A.all('ticket').map(x => x.venue).filter(Boolean))] },
        { n: 'area', l: '座位區域', half: true }, { n: 'floor', l: '樓層', half: true },
        { n: 'row', l: '排數', half: true }, { n: 'seat', l: '座位號碼', half: true },
        { n: 'price', l: '票價', t: 'number', half: true }, { n: 'currency', l: '幣別', t: 'select', o: A.CURRENCIES, half: true },
        { n: 'entryNo', l: '入場序號', half: true }, { n: 'companions', l: '同行者', half: true },
        { n: 'style', l: '票根樣式', t: 'select', o: STYLES, half: true },
        { n: 'colorMode', l: '票根配色', t: 'select', o: [['group', '團體代表色'], ['member', '成員應援色（第一位成員）'], ['custom', '自訂顏色']], half: true },
        { n: 'color', l: '自訂顏色', t: 'color', half: true },
        { n: 'headline', l: '票根抬頭文字', ph: 'ADMIT ONE ・ MEMORIAL TICKET', half: true },
        { n: 'footnote', l: '票根底部文字', ph: '本票根為個人紀念收藏，不具實際入場效力' },
        { n: 'bgImage', l: '票根背景圖', t: 'image', half: true },
        { n: 'poster', l: '演唱會海報', t: 'image', half: true },
        { n: 'stub', l: '實體票根照片', t: 'image', half: true },
        { n: 'media', l: '演唱會照片及影片', t: 'media', accept: 'image/*,video/mp4,video/webm,video/quicktime' },
        { n: 'moment', l: '最難忘的瞬間', t: 'textarea' },
        { n: 'review', l: '個人心得', t: 'textarea' },
        { n: 'setlist', l: '演出歌單（一行一首）', t: 'textarea' },
        ...(t.id ? [] : [{ n: 'syncExp', l: '同步新增一筆「演唱會門票」儲值紀錄', t: 'check' }])
      ],
      onSave: async v => {
        const sync = v.syncExp; delete v.syncExp;
        const rec = await A.save({ ...t, ...v, kind: 'ticket' });
        if (ppLink && A.get(ppLink)) await A.save({ ...A.get(ppLink), ticketId: rec.id });
        if (sync && v.price) {
          const rate = A.settings().rates[v.currency] || 1, cat = A.settings().expCats.find(c => c.name === '演唱會門票')?.id;
          await A.save({ kind: 'expense', title: v.concert + ' 門票', amount: v.price, currency: v.currency, rate, twd: Math.round(v.price * rate * 100) / 100, date: (v.datetime || A.today()).slice(0, 10), catId: cat, groupId: v.groupId, status: 'paid', ticketId: rec.id, logDay: A.today() });
          A.dailyReward && setTimeout(A.dailyReward, 700);
        }
        A.toast('票根已收進收藏冊');
      },
      onDelete: t.id ? () => A.del(t.id) : null
    });
  };
})(App);
