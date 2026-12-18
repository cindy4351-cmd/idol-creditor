/* 追星手帳 — core: data store, helpers, defaults */
window.App = (function () {
  const A = {};
  A.docs = new Map();          // id -> record (plain object incl. kind)
  A.mode = 'loading';          // loading | cloud | local
  A.db = null; A.col = null; A.uid = null; A.assets = null; A.downloads = null;
  A.views = {}; A.actions = {};
  A.session = { diaryUnlocked: false };

  /* ---------- helpers ---------- */
  A.$ = (s, r = document) => r.querySelector(s);
  A.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  A.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  A.rid = p => (p || 'x') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const pad = n => String(n).padStart(2, '0');
  A.pad = pad;
  A.dstr = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  A.today = () => A.dstr(new Date());
  A.nowLocal = () => { const d = new Date(); return A.dstr(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  A.parse = s => { if (!s) return null; if (/^\d{4}-\d\d-\d\d$/.test(s)) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); } const d = new Date(s); return isNaN(d) ? null : d; };
  A.ym = s => (s || '').slice(0, 7);
  A.fmtD = s => { const d = A.parse(s); return d ? `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}` : ''; };
  A.fmtDT = s => { const d = A.parse(s); if (!d) return ''; const t = /T\d/.test(s) ? ` ${pad(d.getHours())}:${pad(d.getMinutes())}` : ''; return A.fmtD(A.dstr(d)) + t; };
  A.wk = s => '日一二三四五六'[A.parse(s)?.getDay() ?? 0];
  A.daysUntil = s => { const d = A.parse(s); if (!d) return null; const t = new Date(); t.setHours(0, 0, 0, 0); const x = new Date(d); x.setHours(0, 0, 0, 0); return Math.round((x - t) / 864e5); };
  A.money = (n, cur = 'TWD') => {
    const sym = { TWD: 'NT$', JPY: '¥', KRW: '₩', USD: 'US$', CNY: 'CN¥', HKD: 'HK$', EUR: '€', THB: '฿', GBP: '£' }[cur] || cur + ' ';
    const dec = ['JPY', 'KRW'].includes(cur) ? 0 : (Math.abs(n) % 1 ? 2 : 0);
    return sym + Number(n || 0).toLocaleString('zh-TW', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  };
  // 本機模式（獨立網址、未登入或沒有雲端權限）：照片存在這台裝置的 IndexedDB，id 以 local_ 開頭
  A.localBlobs = new Map();
  const IDB = { db: null, open() { return this.db ||= new Promise((res, rej) => { try { const r = indexedDB.open('idol-creditor-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('b'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }); },
    async tx(mode, fn) { const d = await this.open(); return new Promise((res, rej) => { const t = d.transaction('b', mode), st = t.objectStore('b'), out = fn(st); t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error); }); } };
  A.idbOk = typeof indexedDB !== 'undefined';
  A.localPut = async (id, blob) => { await IDB.tx('readwrite', st => st.put(blob, id)); A.localBlobs.set(id, URL.createObjectURL(blob)); };
  A.localLoadAll = async () => { if (!A.idbOk) return; try { const d = await IDB.open(); await new Promise(res => { const t = d.transaction('b', 'readonly'), c = t.objectStore('b').openCursor(); c.onsuccess = () => { const cur = c.result; if (!cur) return res(); if (!A.localBlobs.has(cur.key)) A.localBlobs.set(cur.key, URL.createObjectURL(cur.value)); cur.continue(); }; c.onerror = () => res(); }); } catch (e) {} };
  A.localDel = id => IDB.tx('readwrite', st => st.delete(id)).catch(() => {});
  A.blob = id => id ? (A.localBlobs.get(id) || (String(id).startsWith('local_') ? '' : '/_blob/' + encodeURIComponent(id))) : '';
  A.safeUrl = u => /^https:\/\//i.test(u || '') ? u : '';
  A.initials = s => (s || '?').trim().slice(0, 2);

  /* ---------- defaults ---------- */
  A.CURRENCIES = ['TWD', 'JPY', 'KRW', 'USD', 'CNY', 'HKD', 'EUR', 'THB', 'GBP'];
  // 參考匯率（1 單位外幣 = ? 台幣）。無法連線取得即時匯率，請在「我的 › 設定」自行更新。
  A.DEFAULT_RATES = { TWD: 1, JPY: 0.21, KRW: 0.023, USD: 32, CNY: 4.5, HKD: 4.1, EUR: 35, THB: 0.95, GBP: 41 };
  A.EXP_CATS = ['演唱會門票', '專輯及音樂作品', '小卡', '官方週邊', '非官方週邊', '粉絲俱樂部會費', '線上會員訂閱', '交通費', '住宿費', '海外追星旅費', '代購費用', '應援活動', '雜誌及寫真集', '其他'];
  A.COL_CATS = ['小卡', '專輯', '單曲', '寫真集', '雜誌', '海報', '壓克力立牌', '徽章', '玩偶', '應援手燈', '演唱會週邊', '特典', '親筆簽名', '其他'];
  A.EVENT_TYPES = ['演唱會／巡演', '專輯／單曲發行', '電視節目', '廣播節目', '官方直播', '電影／戲劇', '雜誌發售', '官方週邊販售', '見面會', '售票／抽選', '粉絲俱樂部公告', '生日／紀念日', '其他'];
  A.GROUP_TYPES = ['偶像團體', '樂團', '個人歌手', '演員', '其他'];
  A.COL_STATUS = ['已收藏', '尚未收藏', '願望清單', '預購中', '運送中', '可交換', '已出售'];
  A.PAY_STATUS = { paid: '已付款', unpaid: '尚未付款', preorder: '預購中', wish: '願望清單' };
  A.MOODS = ['心動', '幸福', '感動到哭', '興奮', '平靜', '想念', '疲憊但值得', '難過'];
  A.TMI_TYPES = ['成員興趣', '喜歡的食物', '音樂喜好', '出道前的公開故事', '成員之間的趣事', '創作及作品幕後', '演唱會趣聞', '官方訪談', '節目中的發言', '公開分享的生活習慣', '團體歷史及紀念事件'];

  A.PHYS_EXP = ['專輯及音樂作品', '小卡', '官方週邊', '非官方週邊', '雜誌及寫真集'];
  const catObjs = (names, p) => names.map((n, i) => ({ id: p + i, name: n, ...(p === 'ec' ? { phys: A.PHYS_EXP.includes(n) } : {}) }));
  // physical-merch category? (custom categories can be switched on in settings)
  A.isPhys = catId => { const c = A.settings().expCats.find(x => x.id === catId); return !!c && (c.phys ?? A.PHYS_EXP.includes(c.name)); };
  A.colCatFor = expCatId => { const n = A.catName(expCatId), cc = A.settings().colCats, f = x => cc.find(c => c.name === x)?.id; return f({ 小卡: '小卡', 專輯及音樂作品: '專輯', 雜誌及寫真集: '寫真集', 官方週邊: '演唱會週邊', 非官方週邊: '其他' }[n]) || f(n) || cc[cc.length - 1]?.id; };
  A.settings = () => {
    const s = A.docs.get('settings') || {};
    return {
      currentGroup: 'all', baseCurrency: 'TWD', rates: { ...A.DEFAULT_RATES }, ui: 'auto', skin: 'holo', tmiMode: 'bias',
      expCats: catObjs(A.EXP_CATS, 'ec'), colCats: catObjs(A.COL_CATS, 'cc'),
      budgets: {}, profile: { name: '' }, homeCover: '', bgImage: '', pinHash: '', remindDefault: [1440],
      ...s, rates: { ...A.DEFAULT_RATES, ...(s.rates || {}) }
    };
  };
  A.setSettings = patch => A.save({ ...A.settings(), ...patch, kind: 'settings' }, 'settings');

  /* ---------- queries ---------- */
  A.all = kind => [...A.docs.values()].filter(d => d.kind === kind);
  A.get = id => A.docs.get(id);
  A.cur = () => A.settings().currentGroup || 'all';
  A.inGroup = r => { const g = A.cur(); return g === 'all' || r.groupId === g || (Array.isArray(r.groupIds) && r.groupIds.includes(g)); };
  A.scoped = kind => A.all(kind).filter(A.inGroup);
  A.groups = () => A.all('group').sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.created || '').localeCompare(b.created || ''));
  A.members = gid => A.all('member').filter(m => !gid || gid === 'all' || m.groupId === gid).sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.created || '').localeCompare(b.created || ''));
  A.gName = id => A.get(id)?.name || '';
  A.gIds = r => r && Array.isArray(r.groupIds) && r.groupIds.length ? r.groupIds : r && r.groupId ? [r.groupId] : [];
  A.gNames = r => A.gIds(r).map(A.gName).filter(Boolean).join('、');
  A.gColor = id => A.get(id)?.color || '#e2798f';
  A.catName = (id, which = 'expCats') => A.settings()[which].find(c => c.id === id)?.name || '未分類';
  A.toTWD = (amt, cur) => Math.round(Number(amt || 0) * (A.settings().rates[cur] ?? 1) * 100) / 100;
  A.expGross = e => e.twd != null ? e.twd : A.toTWD(e.amount, e.currency);
  A.refundTWD = e => Math.min(A.expGross(e), (e.refunds || []).reduce((s, r) => s + (+r.twd || 0), 0));
  A.expTWD = e => Math.max(0, A.expGross(e) - A.refundTWD(e));

  /* ---------- storage ---------- */
  const LKEY = 'fanledger.v1';
  const queues = new Map();
  A.save = async (rec, id) => {
    id = id || rec.id || A.rid(rec.kind);
    const now = new Date().toISOString();
    const data = { ...rec, id, updated: now, created: rec.created || now };
    A.docs.set(id, data);
    A.changed();
    if (A.mode === 'cloud') {
      const prev = queues.get(id) || Promise.resolve();
      const p = prev.catch(() => {}).then(() => A.col.doc(id).set(JSON.parse(JSON.stringify(data))));
      queues.set(id, p);
      try { await p; } catch (e) { A.storeErr(e); throw e; }
    } else A.persistLocal();
    return data;
  };
  A.del = async id => {
    A.docs.delete(id); A.changed();
    if (A.mode === 'cloud') {
      const prev = queues.get(id) || Promise.resolve();
      const p = prev.catch(() => {}).then(() => A.col.doc(id).delete());
      queues.set(id, p);
      try { await p; } catch (e) { A.storeErr(e); }
    } else A.persistLocal();
  };
  A.persistLocal = () => { try { localStorage.setItem(LKEY, JSON.stringify([...A.docs.values()])); } catch (e) { A.toast('此瀏覽器無法儲存資料'); } };
  A.loadLocal = () => { try { (JSON.parse(localStorage.getItem(LKEY) || '[]')).forEach(d => A.docs.set(d.id, d)); } catch (e) {} };
  A.storeErr = e => {
    const c = e && e.code;
    if (c === 'quota_exceeded') A.toast('雲端空間已滿，請刪除部分資料後再試');
    else if (c === 'invalid_argument') A.toast('無法儲存：你目前只有檢視權限，或資料過大');
    else A.toast('儲存失敗，請稍後再試');
  };

  /* uploads: images are shrunk before upload */
  A.canUpload = () => !!A.assets || (A.mode === 'local' && A.idbOk);
  A.shrink = (file, max = 1600) => new Promise(res => {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return res(file);
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      if (k === 1 && file.size < 900000) { URL.revokeObjectURL(url); return res(file); }
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      c.toBlob(b => res(b || file), 'image/jpeg', .86);
    };
    img.onerror = () => { URL.revokeObjectURL(url); res(file); };
    img.src = url;
  });
  A.upload = async file => {
    const blob = await A.shrink(file);
    const kind = (file.type || '').startsWith('video') ? 'video' : 'image';
    if (!A.assets || A.mode === 'local') {
      if (!A.idbOk) throw new Error('目前無法上傳檔案');
      const id = 'local_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      await A.localPut(id, blob); return { id, type: kind };
    }
    const r = await A.assets.upload(blob);
    return { id: r.id, type: (file.type || '').startsWith('video') ? 'video' : 'image' };
  };
  A.dataUrlToBlob = du => { const [h, b] = du.split(','); const bin = atob(b); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: h.match(/:(.*?);/)[1] }); };

  /* download (capability) with clipboard fallback */
  A.saveFile = async (filename, data, mime = 'text/plain') => {
    if (A.downloads) {
      try { await A.downloads.save({ filename, data: typeof data === 'string' ? new Blob([data], { type: mime }) : data }); A.toast('已送出下載：' + filename); return true; }
      catch (e) { A.toast('下載已取消或無法完成'); return false; }
    }
    try { // 獨立網址或手機瀏覽器：直接用瀏覽器下載
      const b = typeof data === 'string' ? new Blob([data], { type: mime }) : data, u = URL.createObjectURL(b), a = document.createElement('a');
      a.href = u; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
      A.toast('已下載：' + filename); return true;
    } catch (e) {}
    if (typeof data === 'string') {
      try { await navigator.clipboard.writeText(data); A.toast('此檢視無法下載，內容已複製到剪貼簿'); return true; } catch (e) {}
    }
    A.toast('此檢視無法下載檔案，請在 claude.ai 開啟本頁'); return false;
  };

  /* render scheduling */
  let rq = 0;
  A.changed = () => { if (rq) return; rq = requestAnimationFrame(() => { rq = 0; A.render(); }); };
  A.toast = (msg, ms = 2600) => { const t = A.$('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(A._tt); A._tt = setTimeout(() => t.classList.remove('on'), ms); };

  return A;
})();
