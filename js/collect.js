/* 追星手帳 — 週邊收藏圖鑑 */
(function (A) {
  const { esc } = A;
  const OWNED = ['已收藏', '可交換'];
  const RARITY = ['普通', '稀有', '限定', '超稀有', '絕版'];
  const COND = ['全新未拆', '近全新', '良好', '有使用痕跡', '有損傷'];
  const catOf = it => A.catName(it.catId, 'colCats');
  const dupKey = it => [it.name, it.series, it.memberId, it.groupId].join('|').toLowerCase();
  A.dupSet = () => { const c = {}; A.all('item').filter(i => OWNED.includes(i.status)).forEach(i => c[dupKey(i)] = (c[dupKey(i)] || 0) + 1); return c; };
  const isDup = (it, ds) => it.dup || (it.qty || 1) > 1 || ds[dupKey(it)] > 1;
  const img = (id, alt = '') => id ? `<img src="${A.blob(id)}" alt="${esc(alt)}" loading="lazy">` : '';

  A.views.collect = () => {
    const f = A.ui.f.collect || {}, mode = f.mode || 'grid', s = A.settings();
    const all = A.scoped('item'), q = (f.q || '').toLowerCase();
    let rows = all.filter(i => !f.cat || i.catId === f.cat).filter(i => !f.mem || i.memberId === f.mem).filter(i => !f.st || i.status === f.st)
      .filter(i => !f.series || i.series === f.series).filter(i => !f.year || (i.date || '').startsWith(f.year))
      .filter(i => !q || [i.name, i.series, i.source, i.note, A.get(i.memberId)?.name].join(' ').toLowerCase().includes(q));
    const sort = f.sort || 'new';
    rows.sort((a, b) => sort === 'price' ? (b.price || 0) - (a.price || 0) : sort === 'name' ? (a.name || '').localeCompare(b.name || '', 'zh-Hant') : sort === 'date' ? (b.date || '').localeCompare(a.date || '') : (b.created || '').localeCompare(a.created || ''));
    const owned = rows.filter(i => OWNED.includes(i.status)), ds = A.dupSet();
    const target = rows.filter(i => i.status !== '已出售');
    const rate = target.length ? Math.round(owned.length / target.length * 100) : 0;
    const qty = owned.reduce((s, i) => s + (i.qty || 1), 0), cost = owned.reduce((s, i) => s + A.toTWD((i.price || 0) * (i.qty || 1), i.currency || 'TWD'), 0);
    const dups = owned.filter(i => isDup(i, ds)).length;
    const series = [...new Set(all.map(i => i.series).filter(Boolean))], years = [...new Set(all.map(i => (i.date || '').slice(0, 4)).filter(Boolean))].sort().reverse();
    let h = `<div class="sec"><div class="row"><h1>收藏圖鑑</h1><span class="spacer"></span><button class="btn pri sm" data-act="editItem">＋ 新增收藏</button></div></div>
      <div class="card sec row" style="gap:18px"><div class="prog" style="--p:${rate}"><b>${rate}%</b></div><div style="flex:1"><div class="muted small">收藏完成率（已收藏／目標）</div>
      <div class="row" style="gap:22px;margin-top:6px"><div><div class="mid">${qty}</div><span class="muted small">收藏總數</span></div><div><div class="mid">${A.money(cost)}</div><span class="muted small">總購入金額</span></div><div><div class="mid">${dups}</div><span class="muted small">重複收藏</span></div></div></div></div>`;
    h += A.seg('collect', 'mode', [['grid', '網格'], ['list', '清單'], ['wall', '小卡牆'], ['binder', '收藏冊'], ['shelf', '專輯展示櫃'], ['case', '週邊展示櫃']], mode);
    h += `<div class="filters"><input id="colQ" type="search" placeholder="搜尋名稱、系列、來源" value="${esc(f.q || '')}" data-inp="filtInp" data-k="collect.q" aria-label="搜尋">
      <select data-chg="filt" data-k="collect.cat" aria-label="類別"><option value="">全部類別</option>${s.colCats.map(c => `<option value="${esc(c.id)}"${f.cat === c.id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
      <select data-chg="filt" data-k="collect.mem" aria-label="成員"><option value="">全部成員</option>${A.members(A.cur()).map(m => `<option value="${esc(m.id)}"${f.mem === m.id ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}</select>
      <select data-chg="filt" data-k="collect.series" aria-label="系列"><option value="">全部系列</option>${series.map(x => `<option${f.series === x ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>
      <select data-chg="filt" data-k="collect.year" aria-label="年份"><option value="">全部年份</option>${years.map(x => `<option${f.year === x ? ' selected' : ''}>${x}</option>`).join('')}</select>
      <select data-chg="filt" data-k="collect.st" aria-label="狀態"><option value="">全部狀態</option>${A.COL_STATUS.map(x => `<option${f.st === x ? ' selected' : ''}>${x}</option>`).join('')}</select>
      <select data-chg="filt" data-k="collect.sort" aria-label="排序"><option value="new">最新加入</option><option value="date"${sort === 'date' ? ' selected' : ''}>購買日期</option><option value="price"${sort === 'price' ? ' selected' : ''}>價格</option><option value="name"${sort === 'name' ? ' selected' : ''}>名稱</option></select></div>`;
    if (!all.length) return h + A.empty('圖鑑還是空的，放進第一件收藏品吧', 'editItem', '＋ 新增收藏');
    if (!rows.length) return h + A.empty('沒有符合篩選條件的收藏');
    const card = i => `<div class="pc${OWNED.includes(i.status) ? '' : ' miss'}" data-act="showItem" data-id="${esc(i.id)}">${i.front ? img(i.front, i.name) : `<div class="ph">${esc(i.name)}</div>`}${(i.qty || 1) > 1 ? `<span class="q">×${i.qty}</span>` : ''}${i.photoPending ? '<span class="need">待補照片</span>' : ''}<div class="nm">${esc(A.get(i.memberId)?.name || i.name)}</div></div>`;
    const isCat = (i, names) => names.includes(catOf(i));
    if (mode === 'wall') { const pcs = rows.filter(i => isCat(i, ['小卡'])); return h + (pcs.length ? `<div class="wall sec">${pcs.map(card).join('')}</div>` : A.empty('沒有小卡類別的收藏')); }
    if (mode === 'binder') {
      const pcs = rows.filter(i => isCat(i, ['小卡'])), pages = []; for (let i = 0; i < Math.max(pcs.length, 1); i += 9) pages.push(pcs.slice(i, i + 9));
      const pg = Math.min(+(f.page || 0), Math.ceil(pages.length / 2) - 1 || 0), spread = pages.slice(pg * 2, pg * 2 + 2);
      return h + `<div class="sec binder"><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:24px">${spread.map(p => `<div class="pg">${Array.from({ length: 9 }, (_, k) => p[k] ? `<div class="slot" data-act="showItem" data-id="${esc(p[k].id)}" style="cursor:pointer${OWNED.includes(p[k].status) ? '' : ';filter:grayscale(1);opacity:.5'}">${p[k].front ? img(p[k].front) : `<div class="ph small" style="padding:6px">${esc(p[k].name)}</div>`}</div>` : '<div class="slot"></div>').join('')}</div>`).join('')}</div>
        <div class="row" style="justify-content:center;margin-top:14px"><button class="btn sm" data-act="setf" data-k="collect.page" data-v="${Math.max(0, pg - 1)}">‹ 上一頁</button><span class="muted small">第 ${pg + 1} / ${Math.max(1, Math.ceil(pages.length / 2))} 跨頁</span><button class="btn sm" data-act="setf" data-k="collect.page" data-v="${pg + 1 < Math.ceil(pages.length / 2) ? pg + 1 : pg}">下一頁 ›</button></div></div>`;
    }
    if (mode === 'shelf' || mode === 'case') {
      const names = mode === 'shelf' ? ['專輯', '單曲', '寫真集', '雜誌'] : ['海報', '壓克力立牌', '徽章', '玩偶', '應援手燈', '演唱會週邊', '特典', '親筆簽名', '其他'];
      const its = rows.filter(i => isCat(i, names) || (mode === 'case' && !A.COL_CATS.includes(catOf(i))));
      const chunks = []; for (let i = 0; i < its.length; i += 6) chunks.push(its.slice(i, i + 6));
      return h + (its.length ? chunks.map(c => `<div class="shelf sec">${c.map(i => `<div class="al" data-act="showItem" data-id="${esc(i.id)}" style="${OWNED.includes(i.status) ? '' : 'filter:grayscale(1);opacity:.5'}"><div class="sq" style="${mode === 'case' ? 'aspect-ratio:3/4;border-radius:12px' : ''}">${i.front ? img(i.front, i.name) : esc(i.name)}</div><small>${esc(i.name)}</small></div>`).join('')}</div>`).join('') : A.empty(mode === 'shelf' ? '沒有專輯、單曲、寫真集或雜誌' : '沒有其他週邊'));
    }
    if (mode === 'list') return h + `<div class="list sec">${rows.map(i => `<div class="li" data-act="showItem" data-id="${esc(i.id)}"><span class="av" style="border-radius:10px">${i.front ? img(i.front) : esc(catOf(i).slice(0, 2))}</span><div class="t"><b>${esc(i.name)}</b><span class="muted small">${esc(catOf(i))}${i.series ? '・' + esc(i.series) : ''}${A.get(i.memberId) ? '・' + esc(A.get(i.memberId).name) : ''}</span></div>${isDup(i, ds) && OWNED.includes(i.status) ? '<span class="pill warn">重複</span>' : ''}<span class="pill">${esc(i.status)}</span><div class="amt">${i.price ? A.money(i.price, i.currency || 'TWD') : ''}</div></div>`).join('')}</div>`;
    return h + `<div class="wall sec" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr))">${rows.map(card).join('')}</div>`;
  };

  A.actions.showItem = id => {
    const i = A.get(id); if (!i) return; const ds = A.dupSet();
    const ov = A.sheet(i.name, `<div class="row" style="justify-content:center;gap:16px;align-items:flex-start">
      ${[['front', '正面'], ['back', '背面']].filter(([k]) => i[k]).map(([k, l]) => `<figure style="margin:0;width:min(220px,42vw)"><div class="pc" data-act="zoom" data-id="${esc(i[k])}">${img(i[k])}</div><figcaption class="muted small" style="text-align:center">${l}</figcaption></figure>`).join('') || '<div class="empty" style="width:100%">尚未上傳照片</div>'}</div>
      <div class="sec grid sm">${[['類別', catOf(i)], ['團體', A.gName(i.groupId)], ['成員', A.get(i.memberId)?.name], ['系列', i.series], ['狀態', i.status], ['數量', i.qty || 1], ['稀有度', i.rarity], ['保存狀況', i.cond], ['購買日期', A.fmtD(i.date)], ['購買價格', i.price ? A.money(i.price, i.currency || 'TWD') : ''], ['購買來源', i.source]].filter(x => x[1]).map(([l, v]) => `<div><div class="muted small">${l}</div><b>${esc(v)}</b></div>`).join('')}</div>
      ${isDup(i, ds) && OWNED.includes(i.status) ? '<div class="notice warn small">重複收藏提醒：這件收藏品有多份或與其他紀錄重複，可考慮標記為「可交換」。</div>' : ''}
      ${i.note ? `<p style="white-space:pre-wrap">${esc(i.note)}</p>` : ''}
      ${(i.detail || []).length ? `<div class="row">${i.detail.map(d => `<div class="pc" style="width:80px" data-act="zoom" data-id="${esc(d.id)}">${img(d.id)}</div>`).join('')}</div>` : ''}
      ${i.photoPending ? `<div class="notice warn small">${['預購中', '運送中'].includes(i.status) ? '商品還沒到貨，目前顯示的是暫時圖片。收到後記得補拍實物。' : '這件實體週邊還沒有實物照片，補拍後才算正式收藏。'}</div>` : ''}
      ${i.expenseId && A.get(i.expenseId) ? `<p class="small">關聯儲值紀錄：<button class="link" data-act="editExpense" data-id="${esc(i.expenseId)}">${esc(A.get(i.expenseId).title || '')}・${A.money(A.get(i.expenseId).amount, A.get(i.expenseId).currency)}</button></p>` : ''}
      <div class="fbar">${['預購中', '運送中'].includes(i.status) && i.expenseId ? `<button class="btn" data-act="arrived" data-id="${esc(i.expenseId)}">已到貨，補拍實物</button>` : ''}<button class="btn pri" data-act="editItem" data-id="${esc(i.id)}">${i.photoPending ? '補拍／編輯' : '編輯'}</button></div>`);
    ov.addEventListener('click', e => { if (e.target.closest('[data-act=editItem],[data-act=editExpense],[data-act=arrived]')) ov.close(); });
  };

  const expCatFor = name => { const s = A.settings().expCats, pick = n => s.find(c => c.name === n)?.id; return pick({ 小卡: '小卡', 專輯: '專輯及音樂作品', 單曲: '專輯及音樂作品', 寫真集: '雜誌及寫真集', 雜誌: '雜誌及寫真集' }[name]) || pick('官方週邊') || s[0]?.id; };
  A.editors.item = A.actions.editItem = (id, prefill) => {
    const it = (typeof id === 'string' && A.get(id)) || {}, s = A.settings();
    A.form({
      title: it.id ? '編輯收藏品' : '新增收藏品', key: 'item', id: it.id,
      values: { status: '已收藏', qty: 1, currency: 'TWD', catId: s.colCats[0]?.id, groupId: A.cur() !== 'all' ? A.cur() : '', date: A.today(), syncExp: !it.id, ...it, ...(prefill || {}) },
      fields: [
        { n: 'name', l: '商品名稱', req: true },
        { n: 'catId', l: '收藏類別', t: 'select', o: s.colCats.map(c => [c.id, c.name]), half: true },
        { n: 'status', l: '收藏狀態', t: 'select', o: A.COL_STATUS, half: true },
        { n: 'groupId', l: '所屬團體', t: 'select', o: A.groupOpts(), half: true },
        { n: 'memberId', l: '所屬成員', t: 'select', o: A.memberOpts(), half: true },
        { n: 'series', l: '商品系列', half: true, list: [...new Set(A.all('item').map(i => i.series).filter(Boolean))] },
        { n: 'qty', l: '收藏數量', t: 'number', half: true },
        { n: 'front', l: '正面照片（實物）', t: 'image', half: true, capture: true },
        { n: 'back', l: '背面照片', t: 'image', half: true, capture: true },
        { n: 'detail', l: '細節照片', t: 'media', capture: true },
        { n: 'date', l: '購買日期', t: 'date', half: true },
        { n: 'source', l: '購買來源', half: true },
        ...(it.expenseId ? [{ n: 'lnk', t: 'html', l: '', html: `<p class="notice small">這件收藏品來自儲值紀錄，購買金額請在<button type="button" class="link" data-act="editExpense" data-id="${esc(it.expenseId)}">儲值紀錄</button>修改，避免重複計算。</p>` }] : [{ n: 'price', l: '購買價格（單價）', t: 'number', half: true }, { n: 'currency', l: '幣別', t: 'select', o: A.CURRENCIES, half: true }]),
        { n: 'rarity', l: '稀有程度', t: 'select', o: [['', '—'], ...RARITY], half: true },
        { n: 'cond', l: '保存狀況', t: 'select', o: [['', '—'], ...COND], half: true },
        { n: 'dup', l: '標記為重複收藏', t: 'check' },
        { n: 'note', l: '個人備註', t: 'textarea' },
        ...(it.expenseId ? [] : [{ n: 'syncExp', l: '同步新增一筆儲值紀錄（避免重複輸入）', t: 'check' }])
      ],
      onSave: async v => {
        const sync = v.syncExp; delete v.syncExp;
        const linked = it.expenseId && A.get(it.expenseId);
        if (linked) { delete v.price; delete v.currency; }
        v.photoPending = !v.front || (v.front === it.tempImg && !!it.tempImg);
        if (v.photoPending && OWNED.includes(v.status) && (linked || sync) && !await A.ask('這件實體週邊還沒有實物正面照片，會先標成「待補照片」。要先儲存嗎？', '先儲存', false)) return false;
        if (sync && v.price && !v.front && !['預購中', '運送中', '願望清單', '尚未收藏'].includes(v.status)) { A.toast('購買週邊至少要有一張實物照片（拍照或上傳都可以），才能同步新增儲值紀錄'); return false; }
        const rec = await A.save({ ...it, ...v, kind: 'item' });
        if (linked) {
          // keep the order's line in step with the collectible (amount stays on the order: no double counting)
          const lines = (linked.lines || []).map(l => l.itemId === rec.id ? { ...l, name: v.name, colCatId: v.catId, memberId: v.memberId, qty: v.qty || 1, note: v.note, front: v.photoPending ? '' : v.front, back: v.back, detail: v.detail || [] } : l);
          const arrive = ['預購中', '運送中'].includes(v.status) ? v.status : '已到貨';
          await A.save({ ...linked, lines, arrive, photoPending: lines.some(l => !l.front), title: lines[0] ? lines[0].name + (lines.length > 1 ? ` 等 ${lines.length} 件` : '') : linked.title });
          A.toast('已儲存，並同步更新儲值紀錄');
        } else if (sync && v.price) {
          const rate = A.settings().rates[v.currency] || 1, amount = v.price * (v.qty || 1);
          const st = { 預購中: 'preorder', 願望清單: 'wish', 尚未收藏: 'wish' }[v.status] || 'paid';
          const lid = A.rid('ln'), cat = expCatFor(A.catName(v.catId, 'colCats'));
          const ex = await A.save({ kind: 'expense', title: v.name, amount, currency: v.currency, rate, twd: Math.round(amount * rate * 100) / 100, date: v.date || A.today(), catId: cat, groupId: v.groupId, memberId: v.memberId, status: st, shop: v.source, logDay: A.today(), arrive: ['預購中', '運送中'].includes(v.status) ? v.status : '已到貨', photoPending: v.photoPending, lines: [{ lid, itemId: rec.id, name: v.name, colCatId: v.catId, memberId: v.memberId, qty: v.qty || 1, front: v.photoPending ? '' : v.front, back: v.back, detail: [], temp: '', note: v.note }] });
          await A.save({ ...rec, expenseId: ex.id, lineId: lid });
          A.toast('已加入圖鑑，並同步新增儲值');
          A.dailyReward && setTimeout(A.dailyReward, 700);
        } else A.toast('已加入圖鑑');
      },
      onDelete: it.id ? async () => {
        const ex = it.expenseId && A.get(it.expenseId);
        if (ex) {
          const both = await A.ask(`這件收藏品關聯儲值紀錄「${ex.title || ''}」（${A.money(ex.amount, ex.currency)}）。要連同儲值紀錄一起刪除嗎？選「取消」只刪除收藏品，儲值紀錄保留。`, '一起刪除');
          if (both && (ex.lines || []).length <= 1) await A.del(ex.id);
          else { const lines = (ex.lines || []).filter(l => l.itemId !== it.id); await A.save({ ...ex, lines, photoPending: lines.some(l => !l.front) }); }
        }
        await A.del(it.id);
      } : null
    });
  };
})(App);
