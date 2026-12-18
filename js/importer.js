/* Idol Creditor — 自動分類、儲值紀錄檔案匯入、TMI PDF 匯入 */
(function (A) {
  const { esc } = A;
  const low = s => String(s || '').toLowerCase();

  /* ---------- 儲值自動分類 ---------- */
  // 依序比對：越前面越優先（例：「非官方」要比「官方」先判斷）
  const EXP_RULES = [
    ['非官方週邊', /非官方|自製|飯製|同人|手幅|slogan/i],
    ['代購費用', /代購|代收|集運|國際運費|運費|轉運/i],
    ['線上會員訂閱', /訂閱|bubble|weverse\s*(dm|plus)|lysn|universe|fromm|月費方案|會員方案|plus\b/i],
    ['粉絲俱樂部會費', /後援會|fan\s*club|fanclub|官方會員|會員費|入會費|續會|membership/i],
    ['海外追星旅費', /機票|航空|簽證|出國|海外|旅費|eticket|e-ticket|桃園機場/i],
    ['住宿費', /住宿|飯店|酒店|旅館|民宿|hotel|airbnb|agoda|booking\.com/i],
    ['交通費', /高鐵|台鐵|捷運|客運|計程車|uber|taxi|交通|停車|油資|油錢|悠遊卡|新幹線|地鐵|公車/i],
    ['應援活動', /應援(?!棒)|生日咖啡|生咖|咖啡車|應援廣告|募資|花籃|花牆|點歌|投票/i],
    ['雜誌及寫真集', /雜誌|寫真|photo\s*book|photobook|季節問候|season'?s?\s*greeting|年曆|月曆|magazine/i],
    ['小卡', /小卡|photo\s*card|photocard|特典卡|拍立得|\bpc\b|卡包/i],
    ['專輯及音樂作品', /專輯|album|單曲|迷你.?輯|正規.?輯|\bep\b|\bcd\b|\blp\b|黑膠|音源|數位|kit\b|ost/i],
    ['演唱會門票', /門票|演唱會|concert|巡演|tour|見面會|fan\s*meeting|fanmeeting|fancon|搖滾區|vip|入場|抽選|售票|ticket/i],
    ['官方週邊', /週邊|周邊|\bmd\b|手燈|應援棒|light\s*stick|lightstick|徽章|吊飾|帽t|t恤|海報|毛巾|壓克力|立牌|娃娃|official/i]
  ];
  const norm = t => low(t).replace(/[\s\-_/｜|·・,，。.!！?？()（）\[\]【】「」]/g, '');
  A.guessExpCat = (title, extra = '') => {
    const cats = A.settings().expCats, t = norm(title);
    if (!t) return null;
    // 1. 以前記過同名品項：沿用你自己選的類別
    const past = {};
    A.all('expense').forEach(e => { if (!e.zero && e.catId && norm(e.title) === t) past[e.catId] = (past[e.catId] || 0) + 1; });
    const best = Object.entries(past).sort((a, b) => b[1] - a[1])[0];
    if (best && cats.some(c => c.id === best[0])) return { id: best[0], why: '依照你以前同名紀錄的類別' };
    // 2. 類別名稱本身出現在品項裡（含自訂類別）
    const hay = title + ' ' + extra;
    const byName = cats.filter(c => c.name && c.name.length >= 2 && hay.includes(c.name)).sort((a, b) => b.name.length - a.name.length)[0];
    if (byName) return { id: byName.id, why: '品項含有類別名稱' };
    // 3. 關鍵字
    for (const [name, re] of EXP_RULES) if (re.test(hay)) { const c = cats.find(x => x.name === name); if (c) return { id: c.id, why: '依關鍵字判斷' }; }
    return null;
  };

  /* ---------- 小工具 ---------- */
  const pickFile = (accept, cb) => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = () => i.files[0] && cb(i.files[0]); i.click(); };
  const normDate = d => { const s = String(d || '').trim().replace(/[年月/.]/g, '-').replace(/日/, ''); const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : ''; };
  const num = v => { const n = Number(String(v ?? '').replace(/[,\s$＄元NT]/gi, '')); return isFinite(n) ? n : NaN; };
  const readTable = async file => {
    const txt = await file.text();
    if (/^\s*[\[{]/.test(txt)) { const j = JSON.parse(txt); return Array.isArray(j) ? j : (j.records || j.expenses || j.tmi || []); }
    const rows = A.parseCSV(txt), head = (rows.shift() || []).map(h => h.trim());
    return rows.map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
  };
  const col = (o, names) => { for (const n of names) { const k = Object.keys(o).find(k => low(k).trim() === low(n)); if (k != null && String(o[k]).trim() !== '') return String(o[k]).trim(); } return ''; };
  const findGroup = name => name ? A.groups().find(g => low(g.name) === low(name) || low(g.name).replace(/（範例.*?）/, '') === low(name)) : null;
  const findMember = (name, gid) => name ? A.members(gid).find(m => low(m.name) === low(name) || low(m.name).replace(/（範例.*?）/, '') === low(name)) : null;

  /* ---------- 儲值紀錄匯入 ---------- */
  const EXP_COLS = {
    date: ['日期', '購買日期', '交易日期', '消費日期', 'date'],
    title: ['品項', '品名', '名稱', '商品名稱', '項目', '說明', '摘要', '內容', 'title', 'item'],
    cat: ['儲值類別', '類別', '分類', 'category'],
    group: ['團體', 'group'], member: ['成員', 'member'],
    amount: ['儲值金額', '金額', '價格', '總額', 'amount', 'price'],
    currency: ['幣別', 'currency'], rate: ['匯率', 'rate'],
    status: ['狀態', '付款狀態', 'status'], due: ['期限', '付款期限', 'due'],
    shop: ['購買來源', '商店', '店家', 'shop', 'store'], note: ['備註', 'note', 'memo']
  };
  A.actions.expTemplate = () => {
    const cols = ['日期', '品項', '儲值類別', '團體', '成員', '儲值金額', '幣別', '狀態', '購買來源', '備註'];
    const ex = [A.today(), '（範例）迷你三輯 A 版', '', '', '', '520', 'TWD', '已付款', '官方商店', '儲值類別可空白，匯入時會自動分類；這一列會被略過'];
    const q = v => /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
    A.saveFile('儲值紀錄匯入範本.csv', '\ufeff' + [cols.join(','), ex.map(q).join(',')].join('\n'), 'text/csv');
  };
  A.actions.importExpenses = () => pickFile('.csv,text/csv,.json,application/json,.txt', async file => {
    let objs;
    try { objs = await readTable(file); } catch (e) { return A.toast('讀不懂這個檔案，請用範本欄位存成 CSV（UTF-8）'); }
    const s = A.settings(), rows = [], bad = [];
    const statusOf = v => Object.entries(A.PAY_STATUS).find(([k, l]) => l === v || k === v)?.[0] || 'paid';
    objs.forEach((o, i) => {
      if (!o || typeof o !== 'object') return;
      const g = k => col(o, EXP_COLS[k]), n = i + 2, title = g('title');
      if (!title || /^（範例）/.test(title) || title === '零儲值日') return;
      const date = normDate(g('date')), amount = num(g('amount'));
      if (!date) return bad.push(`第 ${n} 列日期格式不對`);
      if (!isFinite(amount) || amount < 0) return bad.push(`第 ${n} 列金額不是數字`);
      let cat = s.expCats.find(c => c.name === g('cat')), how = cat ? 'file' : '';
      if (!cat) { const gu = A.guessExpCat(title, g('note') + ' ' + g('shop')); if (gu) { cat = s.expCats.find(c => c.id === gu.id); how = 'auto'; } }
      if (!cat) { cat = s.expCats.find(c => c.name === '其他') || s.expCats[s.expCats.length - 1]; how = 'other'; }
      const currency = (g('currency') || 'TWD').toUpperCase(), rate = num(g('rate')) || s.rates[currency] || 1;
      const grp = findGroup(g('group')), mem = grp ? findMember(g('member'), grp.id) : null;
      rows.push({ date, title, amount, currency, rate, catId: cat.id, how, groupName: g('group'), grp, memName: g('member'), mem, status: statusOf(g('status')), due: normDate(g('due')), shop: g('shop'), note: g('note') });
    });
    if (!rows.length) return A.toast(bad.length ? '沒有可匯入的紀錄：' + bad.slice(0, 3).join('；') : '檔案中沒有可匯入的紀錄');
    const key = e => [e.date, norm(e.title), Math.round(Number(e.amount) * 100)].join('|');
    const have = new Set(A.all('expense').map(key));
    const fresh = rows.filter(r => !have.has(key(r))), dup = rows.length - fresh.length;
    const auto = fresh.filter(r => r.how === 'auto').length, other = fresh.filter(r => r.how === 'other').length, phys = fresh.filter(r => A.isPhys(r.catId)).length;
    const newG = [...new Set(fresh.filter(r => r.groupName && !r.grp).map(r => r.groupName))];
    const byCat = {}; fresh.forEach(r => byCat[A.catName(r.catId)] = (byCat[A.catName(r.catId)] || 0) + 1);
    if (!fresh.length) return A.toast(`這 ${rows.length} 筆都已經記過了，沒有新增`);
    if (!await A.ask(`匯入 ${fresh.length} 筆儲值紀錄？\n分類：${Object.entries(byCat).map(([k, v]) => `${k} ${v}`).join('、')}${auto ? `\n其中 ${auto} 筆是自動分類` : ''}${other ? `，${other} 筆判斷不出來先放「其他」` : ''}。${phys ? `\n${phys} 筆是實體週邊，會同步建立收藏品並標成「待補照片」，之後到圖鑑補拍或上傳照片。` : ''}${newG.length ? `\n會新增團體：${newG.join('、')}` : ''}${dup ? `\n${dup} 筆已經記過，會略過。` : ''}${bad.length ? `\n${bad.length} 列資料不完整，會略過。` : ''}`, '匯入', false)) return;
    A.toast('匯入中…');
    let add = 0;
    for (const r of fresh) {
      let grp = r.grp || (r.groupName ? findGroup(r.groupName) : null);
      if (!grp && r.groupName) grp = await A.save({ kind: 'group', name: r.groupName, color: '#e2798f' });
      let mem = grp && r.memName ? (r.mem || findMember(r.memName, grp.id)) : null;
      if (grp && r.memName && !mem) mem = await A.save({ kind: 'member', name: r.memName, groupId: grp.id, color: grp.color || '#e2798f' });
      const isP = A.isPhys(r.catId), gid = grp?.id || '';
      const rec = { kind: 'expense', title: r.title, amount: r.amount, currency: r.currency, rate: r.rate, twd: Math.round(r.amount * r.rate * 100) / 100, date: r.date, catId: r.catId, groupId: gid, groupIds: gid ? [gid] : [], memberId: mem?.id || '', status: r.status, due: r.due, shop: r.shop, note: r.note, logDay: A.today(), imported: file.name.slice(0, 80) };
      if (isP) Object.assign(rec, { arrive: r.status === 'preorder' ? '預購中' : '已到貨', photoPending: true, lines: [{ lid: A.rid('ln'), name: r.title, qty: 1, memberId: mem?.id || '', colCatId: A.colCatFor(r.catId), front: '', back: '', detail: [], temp: '' }] });
      const saved = await A.save(rec);
      if (isP && A.syncItemsFromExpense) { await A.syncItemsFromExpense(saved, []); await A.save({ ...A.get(saved.id), lines: saved.lines }); }
      add++;
    }
    A.toast(`已匯入 ${add} 筆儲值紀錄`, 4000);
  });

  /* ---------- TMI 自動分類 ---------- */
  const TMI_RULES = [
    ['出道前的公開故事', /出道前|練習生|學生時期|小時候|童年|試鏡|選秀|入社/],
    ['喜歡的食物', /食物|愛吃|喜歡吃|最愛吃|料理|宵夜|零食|飲料|咖啡|甜點|口味|拉麵|炸雞|水果|吃/],
    ['音樂喜好', /聽歌|歌單|playlist|喜歡的歌|喜歡的歌手|音樂人|愛聽|樂器|彈|唱/i],
    ['創作及作品幕後', /作詞|作曲|編曲|錄音|mv|拍攝|製作|幕後|編舞|創作|靈感/i],
    ['演唱會趣聞', /演唱會|巡演|安可|舞台|應援|彩排|concert|tour/i],
    ['成員之間的趣事', /成員們|宿舍|室友|互相|隊長|忙內|吵架|惡作劇|同房/],
    ['公開分享的生活習慣', /習慣|每天|睡前|起床|作息|健身|保養|運動|睡覺|早餐/],
    ['團體歷史及紀念事件', /週年|周年|紀念|首次|第一次|一位|得獎|成立|出道日|里程碑/],
    ['官方訪談', /訪談|採訪|專訪|雜誌|interview|受訪/i],
    ['節目中的發言', /節目|綜藝|直播|廣播|vlive|說|表示|提到|透露|分享/i],
    ['成員興趣', /興趣|愛好|嗜好|遊戲|收集|畫畫|攝影|看書|電影|動畫/]
  ];
  A.guessTMIType = text => { for (const [t, re] of TMI_RULES) if (re.test(text) && A.TMI_TYPES.includes(t)) return t; return A.TMI_TYPES[0]; };
  const nameKeys = n => { const b = String(n || '').replace(/（範例.*?）|\(.*?\)/g, '').trim(); return [...new Set([b, ...b.split(/[\s｜|/]+/)].filter(x => x.length >= 2))]; };
  A.guessTMIWho = (text, gidHint) => {
    const ms = A.members().map(m => ({ m, k: nameKeys(m.name) })).filter(x => x.k.some(k => text.includes(k)));
    const m = ms.find(x => !gidHint || x.m.groupId === gidHint) || ms[0];
    if (m) return { groupId: m.m.groupId, memberId: m.m.id };
    const g = A.groups().find(g => nameKeys(g.name).some(k => text.includes(k)));
    return { groupId: g?.id || gidHint || '', memberId: '' };
  };

  /* ---------- TMI 從 PDF 匯入 ---------- */
  let pdfP = null;
  const loadPdf = () => pdfP ||= new Promise((ok, no) => {
    if (window.pdfjsLib) return ok(window.pdfjsLib);
    const sc = document.createElement('script'); sc.src = 'vendor/pdfjs/pdf.min.js';
    sc.onload = () => { const L = window.pdfjsLib; if (!L) return no(new Error('pdf')); L.GlobalWorkerOptions.workerSrc = new URL('vendor/pdfjs/pdf.worker.min.js', location.href).href; ok(L); };
    sc.onerror = () => { pdfP = null; no(new Error('pdf')); }; document.head.appendChild(sc);
  });
  const pdfText = async file => {
    const L = await loadPdf(), data = new Uint8Array(await file.arrayBuffer());
    const doc = await L.getDocument({ data, cMapUrl: new URL('vendor/pdfjs/cmaps/', location.href).href, cMapPacked: true, isEvalSupported: false }).promise;
    const pages = [];
    for (let i = 1; i <= Math.min(doc.numPages, 200); i++) {
      const tc = await (await doc.getPage(i)).getTextContent();
      let s = '', lastY = null;
      for (const it of tc.items) { const y = it.transform ? it.transform[5] : null; if (lastY != null && y != null && Math.abs(y - lastY) > 2 && !s.endsWith('\n')) s += '\n'; s += it.str; if (it.hasEOL) s += '\n'; lastY = y; }
      pages.push(s);
    }
    return { text: pages.join('\n\n'), pages: doc.numPages };
  };
  // 把文字切成一則一則的候選小知識：空行、項目符號、編號，或句號結尾的段落
  const splitTMI = text => {
    const lines = text.replace(/\r/g, '').split('\n').map(l => l.trim());
    const paras = []; let cur = '';
    const flush = () => { if (cur.trim()) paras.push(cur.trim()); cur = ''; };
    for (const l of lines) {
      if (!l) { flush(); continue; }
      if (/^([•●○◆◇■□▪▶►★☆※・\-–—*]|\d{1,3}[.)、．]|[（(]\d{1,3}[)）]|[一二三四五六七八九十]+、)\s*/.test(l)) { flush(); cur = l.replace(/^([•●○◆◇■□▪▶►★☆※・\-–—*]|\d{1,3}[.)、．]|[（(]\d{1,3}[)）]|[一二三四五六七八九十]+、)\s*/, ''); continue; }
      cur += (cur && /[A-Za-z0-9]$/.test(cur) && /^[A-Za-z0-9]/.test(l) ? ' ' : '') + l;
      if (/[。！？!?」』]$/.test(l) && cur.length > 60) flush();
    }
    flush();
    // 太長的段落再依句號切開
    const out = [];
    paras.forEach(p => { if (p.length <= 220) return out.push(p); let buf = ''; p.split(/(?<=[。！？!?])/).forEach(sn => { if ((buf + sn).length > 200 && buf) { out.push(buf); buf = ''; } buf += sn; }); if (buf) out.push(buf); });
    return out.map(x => x.replace(/\s+/g, ' ').trim()).filter(x => x.length >= 8 && x.length <= 400 && !/^(第?\s*\d+\s*頁|page\s*\d+)/i.test(x));
  };
  A.actions.importTMIPdf = async file => {
    A.toast('正在讀取 PDF…', 8000);
    let r;
    try { r = await pdfText(file); } catch (e) { return A.toast('這個 PDF 讀不到文字。若是掃描圖片檔，請先用可選取文字的 PDF，或改用 CSV 範本。', 6000); }
    const parts = splitTMI(r.text);
    if (!parts.length) return A.toast('PDF 裡沒有找到可以當作 TMI 的文字段落（可能是掃描圖片檔）', 6000);
    const gid0 = A.cur() !== 'all' ? A.cur() : '';
    A.toast(`讀取完成，找到 ${Math.min(parts.length, 300)} 則候選內容`, 1500);
    const cand = parts.slice(0, 300).map((c, i) => ({ i, c, type: A.guessTMIType(c), ...A.guessTMIWho(c, gid0) }));
    const dateIn = (r.text.match(/(20\d{2})[年/.\-](\d{1,2})[月/.\-](\d{1,2})/) || []);
    const guessDate = dateIn.length ? normDate(dateIn[0]) : '';
    const gOpts = A.groupOpts('（選擇團體）'), mOpts = A.memberOpts('（不指定成員）');
    const sel = (name, opts, v) => `<select name="${name}" class="btn sm" style="max-width:100%">${opts.map(([val, l]) => `<option value="${esc(val)}"${val === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    const ov = A.sheet('從 PDF 匯入 TMI', `<form class="f" novalidate>
      <p class="fld notice small">共讀到 ${r.pages} 頁，切出 ${cand.length} 則候選內容，已自動分類並比對團體／成員。請勾選要匯入的內容、確認分類。內容會原文保留，不會改寫；請只匯入藝人或官方公開過、可以查證的資訊。</p>
      <label class="fld half"><span>來源名稱 *</span><input name="src" value="${esc(file.name.replace(/\.pdf$/i, ''))}" placeholder="例：官方雜誌 2025 年 3 月號專訪"></label>
      <label class="fld half"><span>公開日期 *</span><input name="pub" type="date" value="${esc(guessDate)}"></label>
      <label class="fld full"><span>來源網址（選填）</span><input name="url" type="url" placeholder="https://"></label>
      <div class="fld full row"><button type="button" class="btn sm" data-all="1">全選</button><button type="button" class="btn sm" data-all="0">全不選</button><span class="muted small" data-cnt></span></div>
      <div class="fld full list">${cand.map(x => `<div class="li tmic-imp" style="display:block;cursor:default"><label class="chk" style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" name="on_${x.i}" checked><textarea name="c_${x.i}" rows="2" style="flex:1;min-height:52px">${esc(x.c)}</textarea></label>
        <div class="row small" style="gap:6px;margin-top:6px">${sel('t_' + x.i, A.TMI_TYPES.map(t => [t, t]), x.type)}${sel('g_' + x.i, gOpts, x.groupId)}${sel('m_' + x.i, mOpts, x.memberId)}</div></div>`).join('')}</div>
      <div class="fbar"><button type="button" class="btn" data-fcancel>取消</button><button type="submit" class="btn pri">匯入勾選的內容</button></div></form>`);
    const form = ov.querySelector('form'), cnt = form.querySelector('[data-cnt]');
    const upd = () => { cnt.textContent = `已勾選 ${cand.filter(x => form.elements['on_' + x.i].checked).length} 則`; };
    upd();
    form.addEventListener('change', e => { if (/^m_/.test(e.target.name)) { const m = A.get(e.target.value); if (m) form.elements['g_' + e.target.name.slice(2)].value = m.groupId; } upd(); });
    form.addEventListener('click', e => { const b = e.target.closest('[data-all]'); if (b) { cand.forEach(x => form.elements['on_' + x.i].checked = b.dataset.all === '1'); upd(); } if (e.target.closest('[data-fcancel]')) ov.close(); });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const src = form.elements.src.value.trim(), pub = form.elements.pub.value, url = form.elements.url.value.trim();
      if (!src) return A.toast('請填寫來源名稱');
      if (!pub) return A.toast('請填寫公開日期');
      if (url && !A.safeUrl(url)) return A.toast('來源網址請以 https:// 開頭');
      const pick = cand.filter(x => form.elements['on_' + x.i].checked).map(x => ({ c: form.elements['c_' + x.i].value.trim(), type: form.elements['t_' + x.i].value, groupId: form.elements['g_' + x.i].value, memberId: form.elements['m_' + x.i].value })).filter(x => x.c);
      if (!pick.length) return A.toast('還沒有勾選任何內容');
      const noG = pick.filter(x => !x.groupId && !x.memberId).length;
      if (noG) return A.toast(`有 ${noG} 則還沒選團體，請選好再匯入`);
      let add = 0, dup = 0;
      for (const x of pick) {
        const gid = x.groupId || A.get(x.memberId)?.groupId || '';
        if (A.all('tmi').some(t => t.groupId === gid && (t.memberId || '') === x.memberId && (t.content || '').trim() === x.c)) { dup++; continue; }
        await A.save({ kind: 'tmi', groupId: gid, memberId: x.memberId, type: x.type, content: x.c, sourceName: src, publishedAt: pub, sourceUrl: url, status: 'verified', imported: file.name.slice(0, 80) });
        add++;
      }
      ov.close(); A.toast(`已匯入 ${add} 張 TMI 卡${dup ? `，${dup} 張重複已略過` : ''}，完成每日儲值紀錄時解鎖`, 5000);
    });
  };
})(App);
