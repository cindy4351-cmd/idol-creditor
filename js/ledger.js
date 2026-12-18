/* OSHI ARCHIVE — 儲值紀錄、儲值預算、儲值統計、週邊儲值↔收藏圖鑑同步 */
(function (A) {
  const { esc, $$ } = A;
  const ARRIVE = ['已到貨', '預購中', '運送中'];
  const isSpent = e => !e.zero && (!e.status || e.status === 'paid');
  A.isSpent = isSpent;
  A.spend = (filter, gid = A.cur()) => A.all('expense').filter(e => isSpent(e) && (gid === 'all' || A.gIds(e).includes(gid)) && filter(e)).reduce((s, e) => s + A.expTWD(e), 0);
  A.budget = (gid = A.cur()) => A.settings().budgets[gid] || {};
  A.budgetState = (gid = A.cur()) => {
    const b = A.budget(gid), ym = A.ym(A.today()), y = ym.slice(0, 4);
    const m = A.spend(e => A.ym(e.date) === ym, gid), yr = A.spend(e => (e.date || '').startsWith(y), gid), d = A.spend(e => e.date === A.today(), gid);
    return { b, m, yr, d, mLeft: b.m ? b.m - m : null, yLeft: b.y ? b.y - yr : null };
  };
  A.needsPhoto = e => !!e.photoPending;

  A.views.ledger = () => {
    const f = A.ui.f.ledger || {}, tab = f.tab || 'list', ym = f.month || A.ym(A.today()), s = A.settings();
    const bs = A.budgetState();
    const monthSpend = A.spend(e => A.ym(e.date) === ym);
    let h = `<div class="sec row"><h1 class="y2k">儲值紀錄</h1><span class="spacer"></span><button class="btn sm" data-act="importExpenses">匯入檔案</button><button class="btn sm" data-act="zeroDay">零儲值日</button><button class="btn pri sm" data-act="editExpense">＋ 新增儲值</button></div>`;
    h += A.seg('ledger', 'tab', [['list', '儲值明細'], ['cal', '儲值日曆'], ['pending', '待付款／預購／待補照片'], ['report', '儲值統計'], ['budget', '儲值預算／類別']], tab);
    if (A.kittyFig && A.kitty().mascot_visible && tab !== 'budget') { const ks = A.kittyState(A.cur(), ym); h += `<div class="kled sec"><a href="#kitty" class="kled-f" aria-label="債債貓衣櫃">${A.kittyFig({ state: ks, size: 86, still: true, bg: 'none' })}</a><div><b>${esc(ks.ym.replace('-', ' 年 '))} 月・${esc(ks.def.name)}</b><div class="small muted">${ks.budget > 0 ? `本月儲值 ${A.money(ks.spent)} / 預算 ${A.money(ks.budget)}・使用率 ${Math.round(ks.usage)}%` : '這個月沒有設定儲值預算'}</div><div class="small" style="font-family:var(--hand)">「${esc(A.kittyLine(ks))}」</div></div></div>`; }
    if (tab === 'report') return h + A.reportHtml();
    if (tab === 'budget') return h + budgetHtml();
    if (tab === 'cal') {
      const cells = {}, days = {};
      A.scoped('expense').filter(e => A.ym(e.date) === ym).forEach(e => { const d = (days[e.date] ||= { v: 0, z: false }); if (e.zero) d.z = true; else if (isSpent(e)) d.v += A.expTWD(e); });
      Object.entries(days).forEach(([d, x]) => cells[d] = x.v ? `<i>${A.money(x.v)}</i>` : x.z ? '<i style="--c:var(--ok)">零儲值</i>' : '');
      const sel = f.day, list = sel ? A.scoped('expense').filter(e => e.date === sel) : [];
      return h + `<div class="sec win" style="padding:14px">${A.monthNav('ledger', ym)}<div class="row small" style="margin:8px 0"><span>本月儲值 <b class="mid">${A.money(monthSpend)}</b></span></div>${A.calendar(ym, cells, 'ledDay')}</div>${sel ? `<h2>${A.fmtD(sel)} 每日儲值紀錄</h2><div class="list sec">${list.map(row).join('') || '<p class="muted">這天沒有儲值紀錄</p>'}</div>` : ''}`;
    }
    if (tab === 'pending') {
      const rows = A.scoped('expense').filter(e => ['unpaid', 'preorder', 'wish'].includes(e.status) || e.photoPending).sort((a, b) => (a.due || a.date || '').localeCompare(b.due || b.date || ''));
      const tot = st => rows.filter(e => e.status === st).reduce((s, e) => s + A.expTWD(e), 0);
      return h + `<div class="grid sm sec">${Object.entries({ unpaid: '尚未付款', preorder: '預購中', wish: '願望清單' }).map(([k, l]) => `<div class="card"><div class="muted small">${l}</div><div class="mid">${A.money(tot(k))}</div></div>`).join('')}<div class="card"><div class="muted small">待補實物照片</div><div class="mid">${rows.filter(e => e.photoPending).length} 筆</div></div></div>
        <div class="list">${rows.map(row).join('') || A.empty('沒有待付款、預購、願望清單或待補照片的儲值紀錄')}</div>`;
    }
    const q = (f.q || '').toLowerCase();
    let rows = A.scoped('expense').filter(e => A.ym(e.date) === ym)
      .filter(e => !f.cat || e.catId === f.cat).filter(e => !f.st || (e.status || 'paid') === f.st).filter(e => !f.mem || e.memberId === f.mem || (e.lines || []).some(l => l.memberId === f.mem))
      .filter(e => !q || [e.title, e.note, A.catName(e.catId), A.gNames(e), A.get(e.memberId)?.name, ...(e.lines || []).map(l => l.name)].join(' ').toLowerCase().includes(q));
    const sort = f.sort || 'date';
    rows.sort((a, b) => sort === 'amt' ? A.expTWD(b) - A.expTWD(a) : (b.date || '').localeCompare(a.date || '') || (b.created || '').localeCompare(a.created || ''));
    h += `<div class="sec card"><div class="row">${A.monthNav('ledger', ym)}<span class="spacer"></span><div style="text-align:right"><div class="muted small">本月儲值（已付款）</div><div class="big">${A.money(monthSpend)}</div></div></div>
      ${bs.b.m && ym === A.ym(A.today()) ? `<div style="margin-top:12px"><div class="row small"><span>本月儲值預算 ${A.money(bs.b.m)}</span><span class="spacer"></span><span class="${bs.mLeft < 0 ? 'pill warn' : 'muted'}">${bs.mLeft < 0 ? '已超出 ' + A.money(-bs.mLeft) : '剩餘儲值額度 ' + A.money(bs.mLeft)}</span></div><div class="meter ${bs.mLeft < 0 ? 'over' : ''}"><i style="width:${Math.min(100, bs.m / bs.b.m * 100)}%"></i></div></div>` : ''}</div>`;
    h += `<div class="filters"><input id="ledgerQ" type="search" placeholder="搜尋品項、備註、儲值類別" value="${esc(f.q || '')}" data-inp="filtInp" data-k="ledger.q" aria-label="搜尋">
      <select data-chg="filt" data-k="ledger.cat" aria-label="儲值類別"><option value="">全部儲值類別</option>${s.expCats.map(c => `<option value="${esc(c.id)}"${f.cat === c.id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
      <select data-chg="filt" data-k="ledger.st" aria-label="狀態"><option value="">全部狀態</option>${Object.entries(A.PAY_STATUS).map(([k, l]) => `<option value="${k}"${f.st === k ? ' selected' : ''}>${l}</option>`).join('')}</select>
      <select data-chg="filt" data-k="ledger.mem" aria-label="成員"><option value="">全部成員</option>${A.members(A.cur()).map(m => `<option value="${esc(m.id)}"${f.mem === m.id ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}</select>
      <select data-chg="filt" data-k="ledger.sort" aria-label="排序"><option value="date">依日期</option><option value="amt"${sort === 'amt' ? ' selected' : ''}>依金額</option></select></div>`;
    if (!rows.length) return h + A.empty(A.all('expense').length ? '這個月沒有符合條件的儲值紀錄' : '還沒有任何儲值紀錄，新增第一筆吧', 'editExpense', '＋ 新增儲值');
    let last = '';
    h += '<div class="list">' + rows.map(e => { const d = sort === 'date' && e.date !== last ? `<div class="muted small" style="margin-top:8px">${A.fmtD(e.date)}（${A.wk(e.date)}）每日儲值紀錄</div>` : ''; last = e.date; return d + row(e); }).join('') + '</div>';
    return h;
  };
  A.actions.ledDay = d => { (A.ui.f.ledger ||= {}).day = d; A.render(); };
  function row(e) {
    if (e.zero) return `<div class="li" data-act="editExpense" data-id="${esc(e.id)}"><span class="catic">零</span><div class="t"><b>零儲值日</b><span class="muted small">${A.fmtD(e.date)}${e.note ? '・' + esc(e.note) : ''}</span></div><span class="pill ok">理性追星</span></div>`;
    const m = A.get(e.memberId), st = e.status && e.status !== 'paid' ? `<span class="pill${e.status === 'unpaid' ? ' warn' : ''}">${A.PAY_STATUS[e.status]}</span>` : '';
    const n = (e.lines || []).length;
    return `<div class="li" data-act="editExpense" data-id="${esc(e.id)}"><span class="catic" style="background:${esc(A.gColor(e.groupId))}33">${esc(A.catName(e.catId).slice(0, 2))}</span>
      <div class="t"><b>${esc(e.title || A.catName(e.catId))}</b><span class="muted small">${esc(A.catName(e.catId))}${e.groupId ? '・' + esc(A.gNames(e)) : ''}${m ? '・' + esc(m.name) : ''}${n ? `・${n} 件收藏品` : ''}${e.due ? '・期限 ' + A.fmtD(e.due) : ''}</span></div>
      ${(e.refunds || []).length ? `<span class="pill ok">退款 ${A.money(A.refundTWD(e))}</span>` : ''}${e.photoPending ? '<span class="pill warn">待補照片</span>' : ''}${e.arrive && e.arrive !== '已到貨' ? `<span class="pill">${esc(e.arrive)}</span>` : ''}${st}<div class="amt">${A.money(e.amount, e.currency)}${e.currency !== 'TWD' ? `<div class="muted small">≈ ${A.money(A.expTWD(e))}</div>` : ''}</div></div>`;
  }

  /* ---------- merch lines (one order can hold several collectibles) ---------- */
  const lineHtml = (l, i, F) => {
    const ln = l.lid; F.media[ln + '_photos'] = [...[l.front, l.back].filter(Boolean).map(id => ({ id, type: 'image' })), ...(l.detail || [])]; F.media[ln + '_temp'] = l.temp ? [{ id: l.temp, type: 'image' }] : [];
    const cc = A.settings().colCats;
    return `<div class="line" data-line="${esc(ln)}"><b class="full fld" style="flex-direction:row;align-items:center">第 ${i + 1} 件商品<span class="spacer"></span>${i ? `<button type="button" class="btn sm dan" data-lrm="${esc(ln)}">移除這件</button>` : ''}</b>
      <label class="fld full"><span>商品名稱 *</span><input name="${ln}_name" value="${esc(l.name || '')}" placeholder="例：迷你三輯 A 版、隨機小卡"></label>
      <label class="fld"><span>收藏圖鑑分類</span><select name="${ln}_cc">${cc.map(c => `<option value="${esc(c.id)}"${l.colCatId === c.id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label class="fld"><span>所屬成員</span><select name="${ln}_mem">${A.memberOpts().map(([v, t, g]) => `<option value="${esc(v)}"${g ? ` data-g="${esc(g)}"` : ''}${l.memberId === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      <label class="fld"><span>數量</span><input type="number" min="1" name="${ln}_qty" value="${esc(l.qty || 1)}" inputmode="numeric"></label>
      <label class="fld"><span>個人備註</span><input name="${ln}_note" value="${esc(l.note || '')}"></label>
      <div class="fld full"><span>實物照片 *（拍照或上傳，至少一張，張數不限，第一張當圖鑑封面）</span><div class="media" data-media="${ln}_photos" data-accept="image/*" data-capture="1"></div></div>
      <div class="fld"><span>暫時圖片（只限預購／運送中：訂單截圖或官方商品圖）</span><div class="media" data-media="${ln}_temp" data-single="1" data-accept="image/*"></div></div></div>`;
  };
  const readLines = (form, F) => $$('[data-line]', form).map(el => {
    const ln = el.dataset.line, g = n => form.elements[ln + '_' + n]?.value?.trim() || '';
    return { lid: ln, name: g('name'), colCatId: g('cc'), memberId: g('mem'), qty: Math.max(1, Number(g('qty')) || 1), note: g('note'), front: F.media[ln + '_photos'][0]?.id || '', back: '', detail: F.media[ln + '_photos'].slice(1), temp: F.media[ln + '_temp'][0]?.id || '', itemId: el.dataset.item || '' };
  });

  // write/refresh the collectibles that belong to an expense
  A.syncItemsFromExpense = async (e, oldLines = []) => {
    const lines = e.lines || [], totalQty = lines.reduce((s, l) => s + l.qty, 0) || 1, unit = (e.amount || 0) / totalQty;
    for (const l of lines) {
      const id = l.itemId || ('item_' + e.id.replace(/^expense_/, '') + '_' + l.lid), cur = A.get(id) || {};
      const status = e.status === 'wish' ? '願望清單' : e.arrive && e.arrive !== '已到貨' ? e.arrive : (cur.status && !['預購中', '運送中', '願望清單'].includes(cur.status) ? cur.status : '已收藏');
      await A.save({ ...cur, kind: 'item', name: l.name, catId: l.colCatId, groupId: e.groupId, memberId: l.memberId, qty: l.qty, front: l.front || l.temp || '', back: l.back, detail: l.detail, tempImg: l.temp, photoPending: !l.front, note: l.note, date: e.date, price: Math.round(unit * 100) / 100, currency: e.currency, source: e.shop || '', status, expenseId: e.id, lineId: l.lid }, id);
      l.itemId = id;
    }
    for (const o of oldLines) if (!lines.some(l => l.lid === o.lid) && o.itemId && A.get(o.itemId)) await A.del(o.itemId);
  };

  /* ---------- expense editor ---------- */
  A.editors.expense = A.actions.editExpense = (id, prefill) => {
    if (prefill && prefill.dataset) prefill = null;
    const e = (typeof id === 'string' && A.get(id)) || {}, s = A.settings();
    if (e.zero) return A.ask('刪除這筆零儲值日紀錄？', '刪除').then(ok => ok && A.del(e.id));
    const gid = e.groupId ?? (A.cur() !== 'all' ? A.cur() : '');
    const vals = { date: A.today(), currency: 'TWD', status: 'paid', groupId: gid, catId: s.expCats[0]?.id, arrive: '已到貨', ...e, ...(prefill || {}) };
    let lines = (vals.lines && vals.lines.length ? vals.lines : [{ lid: A.rid('ln'), name: vals.title || '', qty: 1, memberId: vals.memberId || '', colCatId: A.colCatFor(vals.catId) }]).map(l => ({ ...l }));
    A.form({
      title: e.id ? '編輯儲值紀錄' : '新增儲值', key: 'expense', id: e.id, values: vals,
      top: e.id && !e.zero ? `<div class="fld notice small">${(e.refunds || []).length ? `已登錄退款 ${A.money(A.refundTWD(e))}：${e.refunds.map(r => `${A.fmtD(r.date)} ${A.money(r.twd)}${r.note ? '（' + esc(r.note) + '）' : ''} <button type="button" class="link" data-act="delRefund" data-id="${esc(e.id)}|${esc(r.id)}">移除</button>`).join('、')}<br>` : ''}<button type="button" class="btn sm" data-act="addRefund" data-id="${esc(e.id)}">登錄退款</button> <span class="muted">退款會連結這筆儲值紀錄，不會重複扣除。</span></div>` : '',
      fields: [
        { n: 'catId', l: '儲值類別', t: 'select', o: s.expCats.map(c => [c.id, c.name + (A.isPhys(c.id) ? '（實體週邊）' : '')]), half: true },
        { n: 'date', l: '購買日期', t: 'date', req: true, half: true },
        { n: 'amount', l: '儲值金額（整筆訂單）', t: 'number', req: true, half: true },
        { n: 'currency', l: '幣別', t: 'select', o: A.CURRENCIES, half: true },
        { n: 'rate', l: '匯率（1 單位 = ? 台幣）', t: 'number', half: true, hint: '依「設定」的參考匯率帶入，可自行修改' },
        { n: 'status', l: '付款狀態', t: 'select', o: Object.entries(A.PAY_STATUS), half: true },
        { n: 'groupIds', l: '團體（可複選）', t: 'groups' },
        { n: 'memberId', l: '成員', t: 'select', o: A.memberOpts(), half: true },
        { n: 'title', l: '品項名稱', ph: '例：巡演 VIP 票（實體週邊會用商品名稱）' },
        { n: 'merch', t: 'html', l: '', html: `<div class="fsec" id="merchSec"><b>實體週邊：拍下實物並同步收藏圖鑑</b><p class="small muted" style="margin:4px 0 10px">每件商品會自動建立或更新一件收藏品，儲值金額只算這一筆，不會重複計算。尚未收到商品時，可先放訂單截圖，到貨後再補拍。</p>
          <label class="fld"><span>到貨狀態</span><select name="arrive" id="f_arrive">${ARRIVE.map(x => `<option${vals.arrive === x ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
          <div id="lineBox" class="list" style="margin-top:10px"></div><button type="button" class="btn sm" id="addLine" style="margin-top:10px">＋ 同一筆訂單再加一件商品</button></div>` },
        { n: 'due', l: '付款／取貨期限', t: 'date', half: true },
        { n: 'shop', l: '購買來源', half: true },
        { n: 'photos', l: '收據照片', t: 'media' },
        { n: 'note', l: '備註', t: 'textarea' }
      ],
      after: (form, ov, F) => {
        const cur = form.elements.currency, rate = form.elements.rate, cat = form.elements.catId, box = form.querySelector('#lineBox');
        if (!rate.value) rate.value = A.settings().rates[cur.value] ?? 1;
        cur.addEventListener('change', () => { rate.value = A.settings().rates[cur.value] ?? 1; });
        const draw = () => { box.innerHTML = lines.map((l, i) => lineHtml(l, i, F)).join(''); $$('[data-line]', box).forEach((el, i) => { el.dataset.item = lines[i].itemId || ''; }); $$('[data-media]', box).forEach(b => A.drawMedia(b, F)); filt(); };
        const gch = form.querySelector('[data-gchips]'), filt = () => { const gs = gch ? $$('input:checked', gch).map(i => i.value) : []; $$('[data-line] option[data-g]', box).forEach(o => { o.hidden = gs.length > 0 && !gs.includes(o.dataset.g); }); };
        const toggle = () => { const p = A.isPhys(cat.value); form.querySelector('#merchSec').hidden = !p; form.querySelector('#f_title').closest('label').hidden = p; };
        gch && gch.addEventListener('change', filt);
        cat.addEventListener('change', () => { lines = readLines(form, F).map(l => ({ ...l, colCatId: l.colCatId || A.colCatFor(cat.value) })); toggle(); });
        form.querySelector('#addLine').onclick = () => { lines = readLines(form, F); lines.push({ lid: A.rid('ln'), qty: 1, colCatId: A.colCatFor(cat.value) }); draw(); };
        box.addEventListener('click', ev => { const b = ev.target.closest('[data-lrm]'); if (b) { lines = readLines(form, F).filter(l => l.lid !== b.dataset.lrm); draw(); } });
        draw(); toggle();
        // 自動分類：新紀錄在你還沒自己選類別前，依品項名稱判斷
        let touched = !!e.id || !!(prefill && prefill.catId), auto = false, tmr;
        const hint = document.createElement('small'); hint.className = 'hint'; cat.closest('label').appendChild(hint);
        cat.addEventListener('change', () => { if (!auto) { touched = true; hint.textContent = ''; } });
        const guess = (txt, fromLine) => {
          if (touched) return; const g = A.guessExpCat(txt); if (!g || g.id === cat.value) return;
          const title = form.elements.title, wasPhys = A.isPhys(cat.value);
          auto = true; cat.value = g.id; cat.dispatchEvent(new Event('change')); auto = false;
          hint.textContent = `已自動分類為「${A.catName(g.id)}」（${g.why}），可以自己改`;
          if (!fromLine && A.isPhys(g.id) && !wasPhys) { const n = box.querySelector('[name$=_name]'); if (n && !n.value) { n.value = title.value; n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }
          if (fromLine && !A.isPhys(g.id) && !title.value) title.value = txt;
        };
        form.elements.title.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(() => guess(form.elements.title.value), 900); });
        form.elements.title.addEventListener('change', () => { clearTimeout(tmr); guess(form.elements.title.value); });
        box.addEventListener('input', ev => { const n = box.querySelector('[name$=_name]'); if (ev.target === n) { clearTimeout(tmr); tmr = setTimeout(() => guess(n.value, true), 900); } });
      },
      onSave: async (v, form, F) => {
        v.rate = v.rate || A.settings().rates[v.currency] || 1;
        v.twd = Math.round(v.amount * v.rate * 100) / 100;
        const phys = A.isPhys(v.catId), oldLines = e.lines || [];
        if (phys) {
          const ls = readLines(form, F);
          if (ls.some(l => !l.name)) { A.toast('請填寫每件商品的名稱'); return false; }
          v.arrive = form.elements.arrive.value; v.lines = ls;
          v.title = ls[0].name + (ls.length > 1 ? ` 等 ${ls.length} 件` : '');
          v.memberId = v.memberId || ls[0].memberId;
          const noPhoto = ls.filter(l => !l.front);
          if (noPhoto.length && v.status !== 'wish' && (v.arrive === '已到貨' || noPhoto.some(l => !l.temp))) { A.toast(`「${noPhoto[0].name}」還沒有照片：購買週邊至少要有一張實物照片，拍照或從相簿上傳都可以（預購／運送中可先放暫時圖片）`); return false; }
          v.photoPending = noPhoto.length > 0;
        } else { v.lines = []; v.photoPending = false; delete v.arrive; }
        const isNew = !e.id;
        const rec = await A.save({ ...e, ...v, kind: 'expense', logDay: e.logDay || A.today() });
        if (phys) { await A.syncItemsFromExpense(rec, oldLines); await A.save({ ...A.get(rec.id), lines: rec.lines }); }
        else for (const o of oldLines) if (o.itemId && A.get(o.itemId) && await A.ask(`這筆儲值已改成非實體類別。要一併刪除收藏圖鑑中的「${A.get(o.itemId).name}」嗎？`, '刪除')) await A.del(o.itemId);
        A.toast(isNew ? (phys ? (v.photoPending ? '已新增儲值，收藏品待補實物照片' : '已新增儲值，收藏圖鑑已同步') : '已新增儲值') : '已儲存');
        afterLog(v.groupId);
      },
      onDelete: e.id ? async () => {
        const linked = (e.lines || []).map(l => A.get(l.itemId)).filter(Boolean);
        if (linked.length && await A.ask(`這筆儲值關聯 ${linked.length} 件收藏品：${linked.map(i => i.name).join('、')}。要一併刪除這些收藏品嗎？選「取消」會保留收藏品並解除關聯。`, '一併刪除')) { for (const i of linked) await A.del(i.id); }
        else for (const i of linked) await A.save({ ...i, expenseId: '', lineId: '' });
        await A.del(e.id);
      } : null
    });
  };
  A.actions.quickAdd = () => A.editors.expense();
  A.actions.arrived = id => { const e = A.get(id); if (e) A.editors.expense(id, { arrive: '已到貨' }); };
  A.actions.zeroDay = async () => {
    const t = A.today();
    if (A.all('expense').some(e => e.zero && e.date === t)) return A.toast('今天已經記錄零儲值日了');
    await A.save({ kind: 'expense', zero: true, amount: 0, currency: 'TWD', twd: 0, date: t, groupId: A.cur() !== 'all' ? A.cur() : '', logDay: t });
    A.toast('已記錄零儲值日，理性追星！');
    afterLog();
  };
  function afterLog(gid) {
    const bs = A.budgetState('all'), g = gid && A.budgetState(gid);
    setTimeout(() => {
      if (g && g.b.m && g.mLeft < 0) A.toast(`提醒：${A.gName(gid)} 本月儲值已超出儲值預算 ${A.money(-g.mLeft)}`, 4200);
      else if (bs.b.m && bs.mLeft < 0) A.toast(`提醒：本月儲值已超出儲值預算 ${A.money(-bs.mLeft)}`, 4200);
      else if (bs.b.m && bs.mLeft < bs.b.m * .1) A.toast(`剩餘儲值額度只剩 ${A.money(bs.mLeft)} 囉`, 3600);
      A.dailyReward && A.dailyReward();
    }, 600);
  }

  /* ---------- budget & categories ---------- */
  function budgetHtml() {
    const s = A.settings(), scopes = [['all', '全部團體（總儲值預算）'], ...A.groups().map(g => [g.id, g.name])];
    return `<div class="sec card"><h2>儲值預算</h2><p class="muted small">設定每月及每年度儲值上限，超過時會在新增儲值後與首頁提醒。</p>
      <div class="list" style="margin-top:8px">${scopes.map(([id, n]) => { const b = s.budgets[id] || {}, st = A.budgetState(id); return `<div class="li" data-act="editBudget" data-id="${esc(id)}"><div class="t"><b>${esc(n)}</b><span class="muted small">每月 ${b.m ? A.money(b.m) : '未設定'}・每年 ${b.y ? A.money(b.y) : '未設定'}</span></div><div class="amt small">本月儲值 ${A.money(st.m)}<br>年度儲值 ${A.money(st.yr)}</div></div>`; }).join('')}</div></div>
      <div class="sec card"><div class="sechd"><h2>儲值類別</h2><button class="link" data-act="addCat" data-id="expCats">＋ 新增</button></div><p class="muted small">標示「實體週邊」的類別，新增儲值時需要拍下商品照片，並自動同步收藏圖鑑。</p>${A.catListHtml('expCats')}</div>`;
  }
  A.actions.addRefund = id => {
    const e = A.get(id); if (!e) return; const max = A.expGross(e) - A.refundTWD(e);
    if (max <= 0) return A.toast('這筆儲值紀錄已全額退款');
    A.form({ title: '登錄退款：' + (e.title || A.catName(e.catId)), values: { date: A.today(), twd: max }, top: `<p class="fld small muted">原始儲值 ${A.money(A.expGross(e))}，最多可再退 ${A.money(max)}（台幣）。</p>`,
      fields: [{ n: 'date', l: '退款日期', t: 'date', half: true }, { n: 'twd', l: '退款金額（台幣）', t: 'number', half: true, req: true }, { n: 'note', l: '備註' }],
      onSave: async v => { const amt = Math.min(max, Math.max(0, +v.twd || 0)); if (!amt) { A.toast('請輸入退款金額'); return false; } setTimeout(() => A.closeTop(), 50); await A.save({ ...A.get(id), refunds: [...(A.get(id).refunds || []), { id: A.rid('rf'), date: v.date, twd: amt, note: v.note || '' }] }); A.toast('已登錄退款'); } });
  };
  A.actions.delRefund = async id => { const [eid, rid] = id.split('|'), e = A.get(eid); if (!e || !await A.ask('移除這筆退款紀錄？', '移除')) return; A.closeTop && A.closeTop(); await A.save({ ...e, refunds: (e.refunds || []).filter(r => r.id !== rid) }); };
  A.actions.editBudget = id => {
    const b = A.settings().budgets[id] || {};
    A.form({ title: '設定儲值預算：' + (id === 'all' ? '全部團體' : A.gName(id)), values: b, fields: [{ n: 'm', l: '每月儲值預算（台幣）', t: 'number', half: true }, { n: 'y', l: '每年儲值預算（台幣）', t: 'number', half: true }],
      onSave: async v => { const budgets = { ...A.settings().budgets, [id]: { m: v.m || 0, y: v.y || 0 } }; await A.setSettings({ budgets }); if (A.recordBudgetMonth) await A.recordBudgetMonth(id, v.m || 0); A.toast('儲值預算已更新'); } });
  };
  A.catListHtml = which => { const cats = A.settings()[which]; return `<div class="list">${cats.map((c, i) => `<div class="li" style="cursor:default"><div class="t"><b>${esc(c.name)}</b>${which === 'expCats' ? `<span class="muted small">${A.isPhys(c.id) ? '實體週邊（需拍照，同步圖鑑）' : '非實體'}</span>` : ''}</div>${which === 'expCats' ? `<button class="btn sm" data-act="catPhys" data-id="${i}">${A.isPhys(c.id) ? '設為非實體' : '設為實體週邊'}</button>` : ''}<button class="btn sm" data-act="catMove" data-id="${which}:${i}:-1" aria-label="上移"${i ? '' : ' disabled'}>↑</button><button class="btn sm" data-act="catMove" data-id="${which}:${i}:1" aria-label="下移"${i < cats.length - 1 ? '' : ' disabled'}>↓</button><button class="btn sm" data-act="catEdit" data-id="${which}:${i}">改名</button><button class="btn sm dan" data-act="catDel" data-id="${which}:${i}">刪除</button></div>`).join('')}</div>`; };
  A.actions.catPhys = i => { const a = A.settings().expCats.slice(); a[i] = { ...a[i], phys: !A.isPhys(a[i].id) }; A.setSettings({ expCats: a }); };
  A.actions.catMove = id => { const [w, i, d] = id.split(':'), a = A.settings()[w].slice(), j = +i + +d;[a[i], a[j]] = [a[j], a[i]]; A.setSettings({ [w]: a }); };
  A.actions.catEdit = id => { const [w, i] = id.split(':'), a = A.settings()[w].slice(); A.form({ title: '修改類別名稱', values: a[i], fields: [{ n: 'name', l: '名稱', req: true }], onSave: v => { a[i] = { ...a[i], name: v.name }; A.setSettings({ [w]: a }); } }); };
  A.actions.addCat = w => A.form({ title: '新增類別', fields: [{ n: 'name', l: '名稱', req: true }, ...(w === 'expCats' ? [{ n: 'phys', l: '屬於實體收藏品（需拍照並同步收藏圖鑑）', t: 'check' }] : [])], onSave: v => A.setSettings({ [w]: [...A.settings()[w], { id: A.rid('c'), name: v.name, ...(w === 'expCats' ? { phys: !!v.phys } : {}) }] }) });
  A.actions.catDel = async id => { const [w, i] = id.split(':'), a = A.settings()[w].slice(); const used = A.all(w === 'expCats' ? 'expense' : 'item').some(r => r.catId === a[i].id); if (!await A.ask(`刪除類別「${a[i].name}」？${used ? '已使用此類別的紀錄會顯示為「未分類」。' : ''}`, '刪除')) return; a.splice(i, 1); A.setSettings({ [w]: a }); };

  /* ---------- 儲值統計 ---------- */
  A.reportHtml = () => {
    const f = A.ui.f.report || {}, mode = f.mode || 'month', ym = (A.ui.f.ledger || {}).month || A.ym(A.today()), y = f.year || ym.slice(0, 4);
    const inP = e => mode === 'month' ? A.ym(e.date) === ym : (e.date || '').startsWith(y);
    const rows = A.scoped('expense').filter(e => isSpent(e) && inP(e));
    const total = rows.reduce((s, e) => s + A.expTWD(e), 0), lifetime = A.scoped('expense').filter(isSpent).reduce((s, e) => s + A.expTWD(e), 0);
    const by = (key, name, color) => { const m = new Map(); rows.forEach(e => { const k = key(e) || ''; m.set(k, (m.get(k) || 0) + A.expTWD(e)); }); return [...m].map(([k, v]) => ({ l: name(k), v, c: color && color(k) })).sort((a, b) => b.v - a.v); };
    const years = [...new Set(A.all('expense').map(e => (e.date || '').slice(0, 4)).filter(Boolean).concat(A.today().slice(0, 4)))].sort().reverse();
    const pct = v => A.money(v) + ` ・${total ? Math.round(v / total * 100) : 0}%`;
    let h = `<div class="sec row">${A.seg('report', 'mode', [['month', '月度儲值統計'], ['year', '儲值年度報告']], mode)}<span class="spacer"></span>
      ${mode === 'month' ? A.monthNav('ledger', ym) : `<select data-chg="filt" data-k="report.year" class="btn" aria-label="年份">${years.map(x => `<option${x === y ? ' selected' : ''}>${x}</option>`).join('')}</select>`}</div>
      <div class="grid sm"><div class="card"><div class="muted small">${mode === 'month' ? ym.replace('-', ' 年 ') + ' 月儲值總額' : y + ' 年度儲值'}</div><div class="big">${A.money(total)}</div></div>
      <div class="card"><div class="muted small">累計儲值（全部時間）</div><div class="big">${A.money(lifetime)}</div></div>
      <div class="card"><div class="muted small">儲值筆數</div><div class="big">${rows.length}</div></div>
      <div class="card"><div class="muted small">零儲值日</div><div class="big">${A.scoped('expense').filter(e => e.zero && inP(e)).length}</div></div></div>`;
    h += `<div class="sec">${A.receiptHtml(mode === 'month' ? ym : y, rows, total)}</div>`;
    if (mode === 'year') {
      const ms = Array.from({ length: 12 }, (_, i) => rows.filter(e => +e.date.slice(5, 7) === i + 1).reduce((s, e) => s + A.expTWD(e), 0)), mx = Math.max(1, ...ms);
      if (A.kittyYearHtml) h += `<div class="sec">${A.win('債債貓年度財務報告', A.kittyYearHtml(y) + `<div class="fbar"><button class="btn pri" data-act="kittyYearShare" data-id="${esc(y)}">預覽並分享圖片</button></div>`, { id: 'kyr' })}</div>`;
      h += `<div class="sec">${A.win('儲值趨勢', `<div class="cols">${ms.map((v, i) => `<div title="${A.money(v)}"><i style="height:${v / mx * 100}%"></i>${i + 1}</div>`).join('')}</div>`)}</div>`;
    }
    h += `<div class="grid sec">
      ${A.cur() === 'all' ? A.win('團體儲值排行榜', A.bars(by(e => e.groupId, k => A.gName(k) || '未指定團體', k => A.gColor(k)), pct)) : ''}
      ${A.win('成員儲值比例', A.bars(by(e => e.memberId, k => A.get(k)?.name || '全體／未指定', k => A.get(k)?.color), pct))}
      ${A.win('儲值分析：儲值類別', A.bars(by(e => e.catId, k => A.catName(k)), pct))}
      ${A.win('原始幣別', A.bars(by(e => e.currency, k => k)))}</div>
      <div class="row"><button class="btn" data-act="exportCSV">匯出儲值明細 CSV</button><button class="btn" data-act="importExpenses">匯入 CSV／JSON</button><button class="btn" data-act="expTemplate">下載匯入範本</button></div><p class="muted small">匯入時「儲值類別」可以空白，會依你以前的紀錄和關鍵字自動分類。</p>`;
    return h;
  };
  /* ---------- 儲值收據 (thermal-receipt view of a month or year) ---------- */
  A.receiptHtml = (per, rows, total) => {
    const f = A.ui.f.report || {}, grp = f.rgrp || (rows.length > 18 ? 'cat' : 'item'), isM = per.length === 7, gid = A.cur();
    const now = new Date(), stamp = `${A.pad(now.getFullYear() % 100)}/${A.pad(now.getMonth() + 1)}/${A.pad(now.getDate())}  ${A.pad(now.getHours())}:${A.pad(now.getMinutes())}`;
    let lines;
    if (grp === 'cat') { const m = new Map(); rows.forEach(e => { const k = A.catName(e.catId) || '其他'; const o = m.get(k) || { n: 0, v: 0 }; o.n++; o.v += A.expTWD(e); m.set(k, o); }); lines = [...m].sort((a, b) => b[1].v - a[1].v).map(([k, o]) => [`${k} x${o.n}`, o.v, '']); }
    else lines = [...rows].sort((a, b) => (a.date || '').localeCompare(b.date || '')).map(e => [e.title || A.catName(e.catId), A.expTWD(e), (e.date || '').slice(5).replace('-', '/'), e.currency && e.currency !== 'TWD' ? `${e.currency} ${e.amount}` : '']);
    const b = A.budget(gid), bud = isM ? b.m : b.y, zero = A.scoped('expense').filter(e => e.zero && (e.date || '').startsWith(per)).length;
    const amt = v => A.money(v).replace('NT$', '$');
    const row = (l, r, cls = '') => `<div class="rc-r ${cls}"><span>${l}</span><b>${r}</b></div>`;
    const code = [...(per + (gid || 'all'))].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36).toUpperCase().slice(0, 8);
    const bars = [...code.repeat(4)].map((c, i) => `<i style="width:${(c.charCodeAt(0) % 3) + 1}px;margin-right:${((c.charCodeAt(0) >> 2) % 3) + 1}px"></i>`).join('');
    return `<div class="row" style="justify-content:center;margin-bottom:10px">${A.seg('report', 'rgrp', [['item', '逐筆明細'], ['cat', '依儲值類別']], grp)}<button class="btn sm" data-act="receiptPng">存成收據圖片</button></div>
    <div class="rcpt" id="rcpt"><div class="rc-in">
      <div class="rc-logo">OSHI'S</div>
      <div class="rc-tag">Good Oshi Good Smile Good Life</div><div class="rc-tag2">${esc(gid === 'all' ? 'ALL GROUPS' : A.gName(gid))}</div>
      <div class="rc-c">${stamp}</div><div class="rc-hr"></div>
      <div class="rc-c">* * * ${isM ? per.replace('-', '.') + ' 儲值收據' : per + ' 年度儲值收據'} * * *</div><div class="rc-hr"></div>
      ${row('ITEM-', 'AMT(NT$)-')}
      ${lines.length ? lines.map(([n, v, d, fx]) => `<div class="rc-r"><span>${d ? `<small>${esc(d)}</small> ` : ''}${esc(n)}${fx ? `<small class="fx">${esc(fx)}</small>` : ''}</span><b>${amt(v)}</b></div>`).join('') : '<div class="rc-c" style="margin:8px 0">— 本期沒有儲值紀錄 —</div>'}
      ${rows.some(e => (e.refunds || []).length) ? row('含退款', '-' + amt(rows.reduce((s, e) => s + A.refundTWD(e), 0))) : ''}<div class="rc-c" style="text-align:right">(${rows.length} ITEMS)</div><div class="rc-hr"></div>
      ${row('TOTAL', amt(total), 'tot')}
      ${bud ? row(isM ? '儲值預算' : '年度預算', amt(bud)) + row(bud - total >= 0 ? '剩餘額度' : '超出預算', amt(Math.abs(bud - total))) : row('儲值預算', '未設定')}
      ${row('零儲值日', zero + ' DAYS')}
      <div class="rc-hr"></div><div class="rc-c">THANK YOU! SEE YOU AT THE SHOW</div>
      <svg class="rc-art" viewBox="0 0 160 50" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="20" y="22" width="6" height="24" rx="2"/><circle cx="23" cy="14" r="9"/><path d="M23 9l1.6 3.4 3.6.4-2.7 2.4.8 3.6-3.3-1.9-3.3 1.9.8-3.6-2.7-2.4 3.6-.4z" fill="currentColor"/><path d="M62 26h26M82 20l7 6-7 6" stroke-width="3"/><path d="M130 42c-18-12-22-22-16-28 5-5 12-3 16 3 4-6 11-8 16-3 6 6 2 16-16 28z"/><path d="M104 10l3 3M152 8l-3 4M150 40l3 3"/></g></svg>
      <div class="rc-bar">${bars}</div><div class="rc-c" style="letter-spacing:4px">${code}</div>
      <div class="rc-foot">Let's Go Oshi-katsu!</div>
    </div></div>`;
  };
  A.actions.receiptPng = async () => {
    const el = document.getElementById('rcpt'); if (!el) return;
    if (!window.html2canvas) return A.toast('圖片匯出元件尚未載入，請稍候再試');
    try { const c = await html2canvas(el, { scale: 2, backgroundColor: '#d9d9de' }); c.toBlob(b => A.saveFile(`儲值收據_${((A.ui.f.ledger || {}).month || A.today()).slice(0, 7)}.png`, b, 'image/png'), 'image/png'); } catch (e) { A.toast('收據圖片產生失敗'); }
  };
  A.views.report = () => { (A.ui.f.ledger ||= {}).tab = 'report'; return A.views.ledger(); };
  A.actions.exportCSV = () => {
    const cols = ['日期', '品項', '儲值類別', '團體', '成員', '儲值金額', '幣別', '匯率', '台幣金額', '狀態', '到貨狀態', '待補照片', '期限', '購買來源', '備註'];
    const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const lines = A.scoped('expense').sort((a, b) => (a.date || '').localeCompare(b.date || '')).map(e => [e.date, e.zero ? '零儲值日' : e.title, e.zero ? '' : A.catName(e.catId), A.gNames(e), A.get(e.memberId)?.name, e.amount, e.currency, e.rate, A.expTWD(e), e.zero ? '' : A.PAY_STATUS[e.status || 'paid'], e.arrive || '', e.photoPending ? '是' : '', e.due, e.shop, e.note].map(q).join(','));
    A.saveFile(`追星儲值明細_${A.today()}.csv`, '\ufeff' + [cols.map(q).join(','), ...lines].join('\n'), 'text/csv');
  };
})(App);
