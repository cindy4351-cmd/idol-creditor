/* OSHI ARCHIVE — 追星護照、紀念印章、追星世界地圖 */
(function (A) {
  const { esc } = A;
  const ZH = { Taiwan: '台灣', Japan: '日本', 'South Korea': '韓國', China: '中國', Thailand: '泰國', Malaysia: '馬來西亞', Philippines: '菲律賓', Indonesia: '印尼', Vietnam: '越南', 'United States of America': '美國', 'United Kingdom': '英國', France: '法國', Germany: '德國', Australia: '澳洲', Canada: '加拿大', Brazil: '巴西', Mexico: '墨西哥', India: '印度', Spain: '西班牙', Italy: '義大利', Netherlands: '荷蘭', 'New Zealand': '紐西蘭', Chile: '智利', Argentina: '阿根廷', Cambodia: '柬埔寨', Mongolia: '蒙古', Russia: '俄羅斯', 'United Arab Emirates': '阿聯', Turkey: '土耳其', Poland: '波蘭', Sweden: '瑞典', Belgium: '比利時', Switzerland: '瑞士', Austria: '奧地利', Portugal: '葡萄牙', Peru: '秘魯', Colombia: '哥倫比亞' };
  const EXTRA = [['HKG', '香港', 114.17, 22.32], ['MAC', '澳門', 113.54, 22.2], ['SGP', '新加坡', 103.82, 1.35]];
  // public city coordinates (lon, lat) for map dots
  const CITY = { 台北: [121.56, 25.03], 新北: [121.46, 25.01], 桃園: [121.3, 24.99], 台中: [120.68, 24.14], 台南: [120.21, 22.99], 高雄: [120.3, 22.63], 新竹: [120.97, 24.8], 東京: [139.69, 35.69], 大阪: [135.5, 34.69], 名古屋: [136.91, 35.18], 福岡: [130.4, 33.59], 札幌: [141.35, 43.06], 橫濱: [139.64, 35.44], 埼玉: [139.65, 35.86], 千葉: [140.12, 35.61], 神戶: [135.2, 34.69], 京都: [135.77, 35.01], 仙台: [140.87, 38.27], 廣島: [132.46, 34.39], 那霸: [127.68, 26.21], 首爾: [126.98, 37.57], 釜山: [129.08, 35.18], 仁川: [126.7, 37.46], 大邱: [128.6, 35.87], 香港: [114.17, 22.32], 澳門: [113.54, 22.2], 上海: [121.47, 31.23], 北京: [116.4, 39.9], 深圳: [114.06, 22.54], 廣州: [113.26, 23.13], 新加坡: [103.82, 1.35], 曼谷: [100.5, 13.76], 吉隆坡: [101.69, 3.14], 馬尼拉: [120.98, 14.6], 雅加達: [106.85, -6.21], 胡志明市: [106.66, 10.76], 河內: [105.85, 21.03], 洛杉磯: [-118.24, 34.05], 紐約: [-74.01, 40.71], 舊金山: [-122.42, 37.77], 芝加哥: [-87.63, 41.88], 拉斯維加斯: [-115.14, 36.17], 倫敦: [-0.13, 51.51], 巴黎: [2.35, 48.86], 柏林: [13.4, 52.52], 雪梨: [151.21, -33.87], 墨爾本: [144.96, -37.81], 溫哥華: [-123.12, 49.28], 多倫多: [-79.38, 43.65] };
  const ALIAS = { 臺北: '台北', 臺中: '台中', 臺南: '台南', 首尔: '首爾', 横浜: '橫濱', 横濱: '橫濱', 沖繩: '那霸', tokyo: '東京', osaka: '大阪', seoul: '首爾', taipei: '台北', 'hong kong': '香港', singapore: '新加坡', bangkok: '曼谷', 'los angeles': '洛杉磯', 'new york': '紐約', london: '倫敦', paris: '巴黎' };
  const cityKey = c => { const t = (c || '').trim(); return CITY[t] ? t : ALIAS[t.toLowerCase()] || ALIAS[t] || (CITY[t.replace(/市$/, '')] ? t.replace(/市$/, '') : ''); };
  const proj = (lon, lat) => [(lon + 180) / 360 * 1000, (85 - lat) / 145 * 500];

  A.world = null;
  A.loadWorld = () => A._wp ||= fetch('data/world.json').then(r => r.json()).then(j => { A.world = j; return j; }).catch(() => { A._wp = null; return null; });
  A.countryName = id => { const x = EXTRA.find(e => e[0] === id); if (x) return x[1]; const c = (A.world || []).find(w => w.id === id); return c ? (ZH[c.n] || c.n) : id === '158' ? '台灣' : (id || ''); };
  A.countryOpts = () => {
    const base = (A.world || []).map(w => [w.id, ZH[w.n] || w.n, !!ZH[w.n]]).concat(EXTRA.map(e => [e[0], e[1], true]));
    if (!A.world) base.push(['158', '台灣', true], ['392', '日本', true], ['410', '韓國', true]);
    return [['', '（未填）'], ...base.filter(x => x[2]).sort((a, b) => a[1].localeCompare(b[1], 'zh-Hant')), ...base.filter(x => !x[2]).sort((a, b) => a[1].localeCompare(b[1]))].map(([v, l]) => [v, l]);
  };

  /* ---------- stamps ---------- */
  const SHAPES = { '演唱會／巡演': 'circle', '見面會': 'heart', '專輯／單曲發行': 'rect', '官方週邊販售': 'rect', '生日／紀念日': 'star', '售票／抽選': 'rect' };
  A.stampSvg = (p, size = 160) => {
    const c = A.gColor(p.groupId), shape = SHAPES[p.type] || 'oct', t = (p.title || '').slice(0, 14), d = (p.date || '').replace(/-/g, '.'), city = (p.city || A.countryName(p.country) || 'MEMORY').slice(0, 10);
    const rot = ((p.id || '').split('').reduce((s, ch) => s + ch.charCodeAt(0), 0) % 21) - 10;
    const outline = shape === 'circle' ? `<circle cx="80" cy="80" r="70"/><circle cx="80" cy="80" r="60" stroke-dasharray="3 3"/>`
      : shape === 'heart' ? `<path d="M80 140C20 100 10 70 25 45c15-25 45-20 55 5c10-25 40-30 55-5c15 25 5 55-55 95z"/>`
        : shape === 'star' ? `<path d="M80 8l18 44 47 3-36 30 12 46-41-25-41 25 12-46-36-30 47-3z"/>`
          : shape === 'rect' ? `<rect x="12" y="28" width="136" height="104" rx="6"/><rect x="20" y="36" width="120" height="88" rx="3" stroke-dasharray="3 3"/>`
            : `<path d="M50 10h60l40 40v60l-40 40H50L10 110V50z"/>`;
    return `<svg viewBox="0 0 160 160" width="${size}" height="${size}" role="img" aria-label="${esc(p.title)} 紀念印章" style="color:${esc(c)};transform:rotate(${rot}deg)"><g fill="none" stroke="currentColor" stroke-width="3.5">${outline}</g>
      <text x="80" y="66" text-anchor="middle" fill="currentColor" font-size="13" font-family="Silkscreen,monospace">${esc(city)}</text>
      <text x="80" y="88" text-anchor="middle" fill="currentColor" font-size="14" font-weight="900" font-family="Noto Sans TC,sans-serif">${esc(t)}</text>
      <text x="80" y="108" text-anchor="middle" fill="currentColor" font-size="16" font-family="VT323,monospace">${esc(d)}</text></svg>`;
  };

  /* ---------- attend flow (planner ↔ passport, one record per source) ---------- */
  const srcOf = key => { const [t, id] = key.split(':'); return { t, id, rec: A.get(id) }; };
  A.ppIdFor = key => 'pp_' + key.replace(':', '_');
  A.attendBtn = (key, when) => {
    const pp = A.get(A.ppIdFor(key)), future = A.parse(when) > new Date();
    if (pp) return `<button class="btn" data-act="showStamp" data-id="${esc(pp.id)}">已參加・看印章</button>`;
    return future ? `<button class="btn" disabled title="活動尚未發生，僅顯示為計畫">尚未發生（計畫中）</button>` : `<button class="btn pri" data-act="attend" data-id="${esc(key)}">我參加了</button>`;
  };
  A.actions.attend = key => {
    const { t, rec } = srcOf(key); if (!rec) return;
    if (A.get(A.ppIdFor(key))) return A.actions.showStamp(A.ppIdFor(key));
    const when = t === 'ev' ? rec.start : rec.date;
    if (A.parse(when) > new Date()) return A.toast('活動尚未發生，只能先顯示為計畫，不會提前發放印章');
    const isConcert = t === 'ev' ? /演唱會/.test(rec.type) : rec.cat === '演唱會';
    const tks = A.all('ticket');
    A.form({
      title: '完成追星活動：' + rec.title, values: { date: (when || A.today()).slice(0, 10), country: '158', place: rec.place || '', diary: false },
      top: '<p class="fld notice small">完成後會更新活動狀態、建立追星護照紀錄並蓋上紀念印章；有實際造訪地點時，世界地圖也會同步點亮。</p>',
      fields: [
        { n: 'date', l: '參加日期', t: 'date', half: true },
        { n: 'country', l: '國家／地區（線上活動可不填）', t: 'select', o: A.countryOpts(), half: true },
        { n: 'city', l: '城市', half: true, list: Object.keys(CITY) },
        { n: 'place', l: '地點／場館', half: true },
        ...(isConcert ? [{ n: 'ticket', l: '虛擬票根', t: 'select', o: [['', '暫不連結'], ['new', '＋ 建立新的虛擬票根'], ...tks.map(x => [x.id, x.concert])] }] : []),
        { n: 'diary', l: '同時新增一篇追星日記', t: 'check' },
        { n: 'note', l: '一句話心得', t: 'textarea' }
      ],
      onSave: async v => {
        const id = A.ppIdFor(key), old = A.get(id) || {};
        let ticketId = v.ticket && v.ticket !== 'new' ? v.ticket : old.ticketId || '';
        const pp = await A.save({ ...old, kind: 'passport', title: rec.title, date: v.date, type: t === 'ev' ? rec.type : (rec.cat || '追星活動'), groupId: rec.groupId || '', memberIds: rec.memberIds || (rec.memberId ? [rec.memberId] : []), country: v.country, city: v.city, place: v.place, note: v.note, srcKey: key, ticketId }, id);
        await A.save({ ...A.get(rec.id), done: true, attended: true, passportId: id });
        A.toast('已蓋上紀念印章');
        if (v.ticket === 'new') setTimeout(() => A.editors.ticket(null, { concert: rec.title, groupId: rec.groupId, memberIds: rec.memberIds, datetime: when, venue: v.place, city: v.city, country: A.countryName(v.country), _pp: id }), 300);
        else if (v.diary) setTimeout(() => A.newCollageFrom && A.newCollageFrom({ title: rec.title, date: v.date, groupId: rec.groupId, add: [{ type: 'stamp', ref: pp.id }, ...(ticketId ? [{ type: 'ticket', ref: ticketId }] : [])] }), 300);
      }
    });
  };

  /* ---------- passport views ---------- */
  A.views.passport = () => {
    const f = A.ui.f.passport || {}, all = A.scoped('passport').sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const years = [...new Set(all.map(p => (p.date || '').slice(0, 4)).filter(Boolean))].sort().reverse();
    const rows = all.filter(p => !f.year || (p.date || '').startsWith(f.year));
    const countries = new Set(all.map(p => p.country).filter(Boolean)), cities = new Set(all.map(p => p.city).filter(Boolean));
    if (!A.world) A.loadWorld().then(() => A.ui.route === 'passport' && A.render());
    return `<div class="sec row"><h1 class="y2k">追星護照</h1><span class="spacer"></span><a class="btn sm" href="#worldmap">世界地圖</a><button class="btn pri sm" data-act="editStamp">＋ 新增護照紀錄</button></div>
      <div class="passbook sec"><div class="row"><div style="flex:1"><div style="font:400 14px var(--pix)">OSHI PASSPORT</div><h2 style="font-size:24px">${esc(A.settings().profile.name || '我')} 的追星護照</h2></div>
        <div class="row" style="gap:22px"><div><div class="big">${all.length}</div><small>紀念印章</small></div><div><div class="big">${countries.size}</div><small>國家／地區</small></div><div><div class="big">${cities.size}</div><small>城市</small></div></div></div></div>
      <div class="filters"><select data-chg="filt" data-k="passport.year" aria-label="年份"><option value="">全部年份</option>${years.map(y => `<option${f.year === y ? ' selected' : ''}>${y}</option>`).join('')}</select></div>
      ${rows.length ? `<div class="stamps sec">${rows.map(p => `<button class="stamp" data-act="showStamp" data-id="${esc(p.id)}">${A.stampSvg(p)}<small>${esc(p.title)}</small><small class="muted">${A.fmtD(p.date)}</small></button>`).join('')}</div>` : A.empty('在月計畫按「我參加了」，或直接新增紀錄，就能蓋上第一個紀念印章', 'editStamp', '＋ 新增護照紀錄')}`;
  };
  A.actions.showStamp = id => {
    const p = A.get(id); if (!p) return;
    const tk = A.get(p.ticketId), di = A.all('diary').filter(d => JSON.stringify(d.pages || []).includes(p.id) || (d.links?.stamps || []).includes(p.id));
    const src = p.srcKey && A.get(p.srcKey.split(':')[1]);
    const ov = A.sheet('紀念印章', `<div style="max-width:240px;margin:0 auto">${A.stampSvg(p, 240)}</div>
      <div class="grid sm sec">${[['活動', p.title], ['類型', p.type], ['日期', A.fmtD(p.date)], ['地點', [A.countryName(p.country), p.city, p.place].filter(Boolean).join(' ')], ['團體', A.gName(p.groupId)], ['成員', (p.memberIds || []).map(m => A.get(m)?.name).filter(Boolean).join('、')]].filter(x => x[1]).map(([l, v]) => `<div><div class="muted small">${l}</div><b>${esc(v)}</b></div>`).join('')}</div>
      ${p.note ? `<p style="white-space:pre-wrap;font-family:var(--hand)">${esc(p.note)}</p>` : ''}
      <div class="row small">${src ? `<span class="pill">來源：${esc(src.title)}（月計畫）</span>` : ''}${tk ? `<button class="pill" data-act="showTicket" data-id="${esc(tk.id)}">票根・${esc(tk.concert)}</button>` : ''}${di.map(d => `<button class="pill" data-act="openDiary" data-id="${esc(d.id)}">日記・${esc(d.title)}</button>`).join('')}</div>
      <div class="fbar"><button class="btn" data-act="stampDiary" data-id="${esc(p.id)}">寫成拼貼日記</button><button class="btn pri" data-act="editStamp" data-id="${esc(p.id)}">編輯</button></div>`);
    ov.addEventListener('click', e => e.target.closest('[data-act]') && ov.close());
  };
  A.actions.stampDiary = id => { const p = A.get(id); A.newCollageFrom && A.newCollageFrom({ title: p.title, date: p.date, groupId: p.groupId, add: [{ type: 'stamp', ref: p.id }, ...(p.ticketId ? [{ type: 'ticket', ref: p.ticketId }] : [])] }); };
  A.editors.passport = A.actions.editStamp = (id, prefill) => {
    if (prefill && prefill.dataset) prefill = null;
    const p = (typeof id === 'string' && A.get(id)) || {};
    const evs = A.all('event').filter(e => A.parse(e.start) <= new Date()).sort((a, b) => (b.start || '').localeCompare(a.start || '')).slice(0, 80);
    A.form({
      title: p.id ? '編輯護照紀錄' : '新增追星護照紀錄', key: 'passport', id: p.id,
      values: { date: A.today(), type: A.EVENT_TYPES[0], country: '158', groupId: A.cur() !== 'all' ? A.cur() : '', ...p, ...(prefill || {}) },
      fields: [
        { n: 'title', l: '活動名稱', req: true },
        ...(p.id ? [] : [{ n: 'evLink', l: '對應已追蹤的活動（避免重複印章）', t: 'select', o: [['', '不對應'], ...evs.map(e => [e.id, `${A.fmtD(e.start.slice(0, 10))} ${e.title}`])] }]),
        { n: 'date', l: '日期', t: 'date', req: true, half: true },
        { n: 'type', l: '活動類型', t: 'select', o: A.EVENT_TYPES, half: true },
        { n: 'groupId', l: '團體', t: 'select', o: A.groupOpts(), half: true },
        { n: 'memberIds', l: '成員', t: 'chips', o: A.members().map(m => [m.id, m.name, m.groupId]) },
        { n: 'country', l: '國家／地區', t: 'select', o: A.countryOpts(), half: true },
        { n: 'city', l: '城市', half: true, list: Object.keys(CITY) },
        { n: 'place', l: '地點／場館' },
        { n: 'ticketId', l: '連結虛擬票根', t: 'select', o: [['', '不連結'], ...A.all('ticket').map(t => [t.id, t.concert])] },
        { n: 'photos', l: '紀念照片', t: 'media' },
        { n: 'note', l: '心得', t: 'textarea' }
      ],
      onSave: async v => {
        if (A.parse(v.date) > new Date()) { A.toast('還沒發生的活動請放在月計畫，參加後才會發放印章'); return false; }
        const ev = v.evLink && A.get(v.evLink); delete v.evLink;
        let rid = p.id;
        if (ev) { rid = A.ppIdFor('ev:' + ev.id); if (A.get(rid) && !p.id) { A.toast('這個活動已經有印章了，已為你打開原本的紀錄'); setTimeout(() => A.actions.showStamp(rid), 300); return; } v.srcKey = 'ev:' + ev.id; await A.save({ ...ev, attended: true, done: true, passportId: rid }); }
        await A.save({ ...p, ...v, kind: 'passport' }, rid || undefined);
        A.toast(p.id ? '已儲存' : '已蓋上紀念印章');
      },
      onDelete: p.id ? async () => { const src = p.srcKey && A.get(p.srcKey.split(':')[1]); if (src) await A.save({ ...src, attended: false, done: false, passportId: '' }); await A.del(p.id); } : null
    });
  };

  /* ---------- world map ---------- */
  A.views.worldmap = () => {
    if (!A.world) { A.loadWorld().then(() => A.ui.route === 'worldmap' && A.render()); return '<div class="loading">地圖載入中…</div>'; }
    const pps = A.scoped('passport'), vis = new Set(pps.map(p => p.country).filter(Boolean));
    const dots = {}; pps.forEach(p => { const k = cityKey(p.city); if (k) (dots[k] ||= []).push(p); else { const x = EXTRA.find(e => e[0] === p.country); if (x) (dots[x[1]] ||= []).push(p); } });
    const unknown = [...new Set(pps.filter(p => p.city && !cityKey(p.city)).map(p => p.city))];
    const byC = {}; pps.forEach(p => { if (p.country) (byC[p.country] ||= []).push(p); });
    return `<div class="sec row"><h1 class="y2k">追星世界地圖</h1><span class="spacer"></span><a class="btn sm" href="#passport">追星護照</a></div>
      <div class="map sec"><svg viewBox="0 0 1000 500" role="img" aria-label="去過的國家與城市地圖">${A.world.map(w => `<path d="${w.d}" class="${vis.has(w.id) ? 'v' : ''}"><title>${esc(ZH[w.n] || w.n)}</title></path>`).join('')}
        ${Object.entries(dots).map(([c, l]) => { const ll = CITY[c] || EXTRA.find(e => e[1] === c)?.slice(2); const [x, y] = proj(ll[0], ll[1]); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${Math.min(9, 4 + l.length)}"><title>${esc(c)}：${l.length} 次</title></circle>`; }).join('')}</svg></div>
      <div class="grid">${A.win('去過的國家／地區', Object.keys(byC).length ? `<div class="list">${Object.entries(byC).sort((a, b) => b[1].length - a[1].length).map(([c, l]) => `<div class="li" style="cursor:default"><div class="t"><b>${esc(A.countryName(c))}</b><span class="muted small">${[...new Set(l.map(p => p.city).filter(Boolean))].map(esc).join('、') || '未填城市'}</span></div><span class="mid">${l.length}</span></div>`).join('')}</div>` : '<p class="muted">還沒有造訪紀錄</p>')}
        ${A.win('城市足跡', Object.keys(dots).length ? `<div class="list">${Object.entries(dots).map(([c, l]) => `<div class="li" style="cursor:default"><div class="t"><b>${esc(c)}</b><span class="muted small">${l.map(p => esc(p.title)).slice(0, 3).join('、')}</span></div><span class="mid">${l.length}</span></div>`).join('')}</div>` : '<p class="muted">還沒有城市足跡</p>')}</div>
      ${unknown.length ? `<p class="muted small sec">這些城市沒有內建座標，只點亮所在國家：${unknown.map(esc).join('、')}</p>` : ''}`;
  };
})(App);
