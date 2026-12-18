/* 偶像債權人 Idol Creditor — 債債貓 Debt Kitty 吉祥物系統
   Reads the 儲蓄紀錄 and budgets only; never writes 儲蓄 data. */
(function (A) {
  const { esc, $ } = A;
  const ROOT = 'mascot/debt-kitty/';
  const DOC = 'mascot_main';
  const LV = [
    { lv: 0, key: 'idle', name: '待機中', file: 'base/idle', fx: 'none', anim: 'breathe' },
    { lv: 1, key: 'level1', name: 'Lv.1 富裕債權人', file: 'budget/level-01-rich', fx: 'coins', anim: 'sway' },
    { lv: 2, key: 'level2', name: 'Lv.2 幸福儲蓄人', file: 'budget/level-02-happy', fx: 'hearts', anim: 'hop' },
    { lv: 3, key: 'level3', name: 'Lv.3 理智保衛戰', file: 'budget/level-03-counting', fx: 'sweat', anim: 'shiver' },
    { lv: 4, key: 'level4', name: 'Lv.4 破產預警', file: 'budget/level-04-crying', fx: 'tears', anim: 'sob' },
    { lv: 5, key: 'level5', name: 'Lv.5 債權人覺醒', file: 'budget/level-05-creditor', fx: 'alert', anim: 'stomp' }];
  // where things sit on each picture (percent of the 640×640 canvas): hat, eyes [x,y,width], hand, neck
  const ANCHOR = { // 剪影風債債貓（200×200 畫布）的頭、眼、手、頸位置（%）
    0: { hat: [44, 21], eyes: [44, 38, 30], hand: [74, 76], neck: [44, 52] },
    1: { hat: [42, 19], eyes: [42, 35, 28], hand: [80, 66], neck: [42, 48] },
    2: { hat: [31, 47], eyes: [31, 61, 28], hand: [14, 42], neck: [36, 74] },
    3: { hat: [69, 28], eyes: [69, 43, 24], hand: [18, 60], neck: [69, 56] },
    4: { hat: [42, 21], eyes: [42, 37, 30], hand: [86, 60], neck: [42, 52] },
    5: { hat: [46, 21], eyes: [46, 37, 30], hand: [82, 70], neck: [46, 52] },
    sleep: { hat: [70, 51], eyes: [70, 66, 26], hand: [24, 78], neck: [70, 80] }};
  let manifest = { base: ['idle', 'sleep'], budget: LV.slice(1).map(l => l.file.split('/')[1]), interaction: [] };
  let LINES = { idle: ['愛情可以盲目，帳目必須清楚。'], level1: ['本貓今日財務狀況良好。'], level2: ['本命一笑，本貓幸福。'], level3: ['理智正在重新連線。'], level4: ['本貓宣布暫停撥款。'], level5: ['偶像債權管理局宣布停止撥款。'], sleep: ['呼嚕……'], react: {} };
  fetch(ROOT + 'dialogues/zh-TW.json').then(r => r.ok ? r.json() : null).then(j => { if (j) { LINES = j; A.render && A.mode !== 'loading' && A.render(); } }).catch(() => {});
  fetch(ROOT + 'manifest.json').then(r => r.ok ? r.json() : null).then(j => { if (j) manifest = j; }).catch(() => {});
  const pick = a => a && a.length ? a[Math.floor(Math.random() * a.length)] : '';
  const has = (folder, name) => (manifest[folder] || []).includes(name);
  A.kittySrc = (file, sm) => ROOT + file + (sm ? '-sm' : '') + '.webp';

  /* ---------- persisted mascot document (settings, wardrobe, notified thresholds) ---------- */
  const DEF = { mascot_id: 'debt-kitty', selected_outfit: 'y2k', selected_accessories: { deco: '', neck: '', glasses: '', hat: '', outfit: '', stick: '', prop: '', bg: 'checker', fx: 'auto', stamp: 'paw' },
    animation_enabled: true, sound_enabled: false, mascot_visible: true, remind_enabled: true, thresholds: [75, 100, 120], quiet: { on: false, from: '23:00', to: '08:00' }, reduced_motion: false, notified_thresholds: [], groups: {} };
  A.kitty = () => { const d = A.get(DOC) || {}; return { ...DEF, ...d, selected_accessories: { ...DEF.selected_accessories, ...(d.selected_accessories || {}) }, quiet: { ...DEF.quiet, ...(d.quiet || {}) }, groups: d.groups || {} }; };
  let saveT = 0, pend = {}, waiters = [];
  A.setKitty = patch => { pend = { ...pend, ...patch }; clearTimeout(saveT); return new Promise(res => { waiters.push(res); saveT = setTimeout(async () => { const p = pend, ws = waiters; pend = {}; waiters = []; try { await A.save({ ...A.kitty(), ...p, kind: 'mascot', user_id: A.uid || 'local' }, DOC); } catch (e) {} ws.forEach(f => f()); }, 250); }); };
  const motion = () => A.kitty().animation_enabled && !A.kitty().reduced_motion && !matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- budget history: each month keeps the budget it was judged with ---------- */
  A.budgetFor = (gid, ym) => {
    const cur = A.ym(A.today()), b = A.settings().budgets[gid] || {}, h = (A.settings().budgetHist || {})[gid] || {};
    if (ym >= cur) return +b.m || 0;
    if (h[ym]) return +h[ym].m || 0;
    const earlier = Object.keys(h).filter(k => k < ym).sort().pop(); return earlier ? +h[earlier].m || 0 : 0; // no budget saved back then → idle
  };
  A.recordBudgetMonth = async (gid, m) => { const all = { ...(A.settings().budgetHist || {}) }; all[gid] = { ...(all[gid] || {}), [A.ym(A.today())]: { m: +m || 0 } }; await A.setSettings({ budgetHist: all }); };

  /* ---------- state ---------- */
  A.kittyLevel = u => u == null ? 0 : u < 30 ? 1 : u < 75 ? 2 : u <= 100 ? 3 : u <= 120 ? 4 : 5;
  A.kittyState = (gid = A.cur(), ym = A.ym(A.today())) => {
    const budget = A.budgetFor(gid, ym), spent = A.spend(e => A.ym(e.date) === ym, gid);
    const usage = budget > 0 ? spent / budget * 100 : null, lv = A.kittyLevel(usage);
    return { gid, ym, budget, spent, usage, lv, def: LV[lv], left: budget > 0 ? budget - spent : null };
  };
  A.kittyLine = (st, gid = A.cur()) => { const g = A.kitty().groups[gid] || {}; const extra = (g.lines || []).filter(Boolean); return pick([...(LINES[st.def.key] || []), ...(st.lv ? extra : [])]) || '愛情可以盲目，帳目必須清楚。'; };
  A.LV_KITTY = LV;

  /* ---------- special moods (time & date based) ---------- */
  const md = d => A.pad(d.getMonth() + 1) + '-' + A.pad(d.getDate());
  A.kittyMood = () => {
    const now = new Date(), h = now.getHours(), t = md(now), out = {};
    if (h < 5) out.sleep = true;
    const bias = A.all('member').filter(m => m.role === 'bias' && m.birthday && m.birthday.slice(5) === t); if (bias.length) out.biasBday = bias.map(m => m.name);
    const pb = A.settings().profile?.birthday; if (pb && pb.slice(5) === t) out.myBday = true;
    if (t === '12-31' || t === '01-01') out.newyear = true;
    const d = new Date(now.getFullYear(), now.getMonth() - 1, 1), pym = A.ym(A.dstr(d)), pbud = A.budgetFor(A.cur(), pym);
    if (pbud > 0 && A.spend(e => A.ym(e.date) === pym, A.cur()) <= pbud && A.all('expense').some(e => A.ym(e.date) === pym)) out.crown = true;
    if (A.maxStreak && A.maxStreak() >= 30) out.star = true;
    return out;
  };

  /* ---------- art: props, accessories, effects (original SVG) ---------- */
  const ink = '#18181F', sil = '#C5C8D4', pink = '#FF69B4', lav = '#BCA7F2', st = `stroke="${ink}" stroke-width="3" stroke-linejoin="round"`;
  const P = {
    paw: `<g ${st}><ellipse cx="50" cy="60" rx="24" ry="20" fill="#FFF0F8"/><circle cx="28" cy="34" r="9" fill="#FFF0F8"/><circle cx="44" cy="26" r="9" fill="#FFF0F8"/><circle cx="60" cy="26" r="9" fill="#FFF0F8"/><circle cx="74" cy="36" r="9" fill="#FFF0F8"/></g><ellipse cx="50" cy="62" rx="13" ry="10" fill="${pink}"/>`,
    photocard: `<rect x="26" y="10" width="48" height="76" rx="6" fill="#fff" ${st}/><rect x="32" y="16" width="36" height="46" fill="${lav}"/><path d="M50 50c-8-6-10-11-7-14 2-2 6-1 7 2 1-3 5-4 7-2 3 3 1 8-7 14z" fill="${pink}"/><path d="M34 70h32M34 76h20" stroke="${ink}" stroke-width="2"/>`,
    album: `<rect x="14" y="16" width="70" height="70" rx="4" fill="${pink}" ${st}/><circle cx="49" cy="51" r="22" fill="${sil}" ${st}/><circle cx="49" cy="51" r="6" fill="#fff" ${st}/><path d="M22 24l8 0" stroke="#fff" stroke-width="3"/>`,
    magnifier: `<circle cx="42" cy="42" r="24" fill="rgb(190 230 255/.55)" stroke="${sil}" stroke-width="7"/><circle cx="42" cy="42" r="24" fill="none" ${st}/><path d="M60 60l22 22" stroke="${ink}" stroke-width="10" stroke-linecap="round"/><path d="M30 34q4-8 12-8" stroke="#fff" stroke-width="4" fill="none"/>`,
    stick: c => `<rect x="44" y="46" width="12" height="46" rx="5" fill="${sil}" ${st}/><circle cx="50" cy="30" r="26" fill="${c}" opacity=".35"/><circle cx="50" cy="30" r="19" fill="${c}" ${st}/><path d="M50 18l3.5 7.5 8 1-6 5.5 1.5 8-7-4-7 4 1.5-8-6-5.5 8-1z" fill="#fff"/>`,
    ticket: `<path d="M8 28h84v14a8 8 0 0 0 0 16v14H8V58a8 8 0 0 0 0-16z" fill="#fff" ${st}/><path d="M66 28v44" stroke="${ink}" stroke-dasharray="4 4" stroke-width="2"/><rect x="70" y="32" width="18" height="36" fill="${pink}"/><path d="M16 42h40M16 52h30M16 62h36" stroke="${lav}" stroke-width="4"/>`,
    suitcase: `<rect x="18" y="30" width="64" height="54" rx="8" fill="${lav}" ${st}/><path d="M38 30v-10h24v10" fill="none" ${st}/><path d="M18 50h64" stroke="${ink}" stroke-width="3"/><circle cx="30" cy="88" r="5" fill="${ink}"/><circle cx="70" cy="88" r="5" fill="${ink}"/><path d="M44 62l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#fff"/>`,
    pawstamp: c => `<rect x="38" y="6" width="24" height="30" rx="6" fill="${sil}" ${st}/><rect x="22" y="34" width="56" height="16" rx="4" fill="${ink}"/><g fill="${c}" opacity=".9"><ellipse cx="50" cy="80" rx="12" ry="9"/><circle cx="36" cy="66" r="5"/><circle cx="46" cy="61" r="5"/><circle cx="56" cy="61" r="5"/><circle cx="65" cy="67" r="5"/></g>`,
    clipboard: `<rect x="20" y="16" width="60" height="76" rx="6" fill="#fff" ${st}/><rect x="36" y="8" width="28" height="16" rx="4" fill="${sil}" ${st}/><path d="M30 40h40M30 52h40M30 64h28" stroke="${lav}" stroke-width="5"/><path d="M30 76l6 6 12-12" stroke="${pink}" stroke-width="5" fill="none"/>`,
    scissors: `<circle cx="28" cy="70" r="12" fill="none" stroke="${pink}" stroke-width="7"/><circle cx="56" cy="78" r="12" fill="none" stroke="${pink}" stroke-width="7"/><path d="M36 62L82 14M50 68L74 22" stroke="${sil}" stroke-width="7" stroke-linecap="round"/><path d="M36 62L82 14M50 68L74 22" stroke="${ink}" stroke-width="2"/><path d="M70 60l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="${lav}" ${st}/>`,
    camera: `<rect x="12" y="30" width="76" height="52" rx="10" fill="${pink}" ${st}/><rect x="30" y="20" width="22" height="12" rx="3" fill="${sil}" ${st}/><circle cx="50" cy="56" r="17" fill="${sil}" ${st}/><circle cx="50" cy="56" r="9" fill="${ink}"/><circle cx="76" cy="40" r="4" fill="#fff"/>`,
    video: `<rect x="8" y="32" width="58" height="44" rx="8" fill="${lav}" ${st}/><path d="M66 46l24-12v40L66 62z" fill="${sil}" ${st}/><circle cx="24" cy="24" r="10" fill="${pink}" ${st}/><circle cx="48" cy="24" r="10" fill="${pink}" ${st}/>`,
    notes: `<path d="M30 70V24l40-10v46" fill="none" ${st}/><ellipse cx="22" cy="72" rx="10" ry="8" fill="${pink}" ${st}/><ellipse cx="62" cy="62" rx="10" ry="8" fill="${pink}" ${st}/><path d="M30 34l40-10" ${st}/>`,
    phone: `<rect x="28" y="8" width="44" height="84" rx="10" fill="${pink}" ${st}/><rect x="34" y="18" width="32" height="56" rx="3" fill="#fff"/><path d="M38 28h22M38 38h16M38 48h22M38 58h12" stroke="${lav}" stroke-width="4"/><circle cx="50" cy="82" r="4" fill="#fff"/>`,
    envelope: `<rect x="10" y="34" width="80" height="54" rx="4" fill="#fff" ${st}/><path d="M10 34l40-26 40 26" fill="${lav}" ${st}/><path d="M10 34l40 30 40-30" fill="none" ${st}/><path d="M50 56c-6-5-8-8-5-11 2-2 4-1 5 1 1-2 3-3 5-1 3 3 1 6-5 11z" fill="${pink}"/>`,
    box: `<path d="M14 40h72v46H14z" fill="${lav}" ${st}/><path d="M10 28h80v14H10z" fill="${pink}" ${st}/><rect x="34" y="14" width="34" height="22" fill="#fff" ${st} transform="rotate(-12 50 25)"/><path d="M42 54h16" stroke="${ink}" stroke-width="4"/>`,
    calendar: `<rect x="12" y="20" width="76" height="68" rx="6" fill="#fff" ${st}/><rect x="12" y="20" width="76" height="18" fill="${pink}" ${st}/><path d="M30 12v16M70 12v16" stroke="${ink}" stroke-width="5" stroke-linecap="round"/><g fill="${lav}"><rect x="22" y="46" width="12" height="10"/><rect x="44" y="46" width="12" height="10"/><rect x="66" y="46" width="12" height="10"/><rect x="22" y="64" width="12" height="10"/></g><path d="M50 78c-6-5-8-8-5-11 2-2 4-1 5 1 1-2 3-3 5-1 3 3 1 6-5 11z" fill="${pink}"/>`,
    alarm: `<circle cx="50" cy="54" r="32" fill="#fff" ${st}/><path d="M50 34v22l14 8" stroke="${pink}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M16 26l14-12M84 26L70 14" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>`,
    cake: `<rect x="16" y="52" width="68" height="34" rx="6" fill="#FFF0F8" ${st}/><path d="M16 62q11 8 22 0t22 0 22 0" fill="none" stroke="${pink}" stroke-width="5"/><rect x="46" y="30" width="8" height="22" fill="${lav}" ${st}/><path d="M50 14c6 6 4 14 0 14s-6-8 0-14z" fill="#ffcf3d" ${st}/>`,
    gift: `<rect x="16" y="40" width="68" height="48" fill="${pink}" ${st}/><rect x="12" y="30" width="76" height="14" fill="${lav}" ${st}/><path d="M50 30v58" stroke="${sil}" stroke-width="8"/><path d="M50 30c-14-18-28-8-16 0zM50 30c14-18 28-8 16 0z" fill="${sil}" ${st}/>`,
    coin: `<circle cx="50" cy="50" r="34" fill="#ffd34d" ${st}/><circle cx="50" cy="50" r="24" fill="none" stroke="#c9961a" stroke-width="3"/><text x="50" y="62" text-anchor="middle" font-size="34" font-weight="900" fill="#c9961a" font-family="sans-serif">$</text>`,
    wallet: `<rect x="12" y="28" width="76" height="52" rx="8" fill="${lav}" ${st}/><rect x="56" y="44" width="32" height="20" rx="5" fill="${sil}" ${st}/><circle cx="68" cy="54" r="4" fill="${ink}"/>`
  };
  const HAT = {
    crown: `<path d="M14 72l8-48 18 24 10-34 10 34 18-24 8 48z" fill="${sil}" ${st}/><circle cx="50" cy="16" r="6" fill="${pink}" ${st}/><path d="M14 72h72" stroke="${ink}" stroke-width="5"/>`,
    party: `<path d="M50 6L22 84h56z" fill="${pink}" ${st}/><path d="M36 46h28M30 64h40" stroke="#fff" stroke-width="6"/><circle cx="50" cy="8" r="8" fill="${lav}" ${st}/>`,
    beret: `<ellipse cx="50" cy="62" rx="44" ry="20" fill="${pink}" ${st}/><circle cx="54" cy="40" r="5" fill="${pink}" ${st}/>`,
    night: `<path d="M8 76q40-70 84 0z" fill="${lav}" ${st}/><path d="M80 66q20-40-8-54 4 20-10 34" fill="${lav}" ${st}/><circle cx="72" cy="12" r="8" fill="#fff" ${st}/><path d="M8 76h84" stroke="#fff" stroke-width="8"/>`,
    cap: `<path d="M14 70q36-60 72 0z" fill="${ink}" stroke="${sil}" stroke-width="3"/><path d="M60 66h34q2 8-8 10H60z" fill="${ink}" stroke="${sil}" stroke-width="3"/><path d="M44 46l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="${pink}"/>`,
    tiara: `<path d="M14 74q36-40 72 0" fill="none" stroke="${sil}" stroke-width="7"/><path d="M50 22l6 14 15 2-11 10 3 15-13-7-13 7 3-15-11-10 15-2z" fill="${sil}" ${st}/><circle cx="50" cy="42" r="5" fill="${pink}"/>`,
    santa: `<path d="M10 74q30-70 72-30l8 26z" fill="#e8394d" ${st}/><circle cx="84" cy="70" r="9" fill="#fff" ${st}/><path d="M8 76h80" stroke="#fff" stroke-width="12" stroke-linecap="round"/>`
  };
  const GLASS = {
    lawyer: `<circle cx="28" cy="50" r="20" fill="rgb(255 255 255/.18)" stroke="${sil}" stroke-width="6"/><circle cx="72" cy="50" r="20" fill="rgb(255 255 255/.18)" stroke="${sil}" stroke-width="6"/><path d="M48 50h4" stroke="${sil}" stroke-width="6"/><path d="M90 46l8-6" stroke="${sil}" stroke-width="3"/>`,
    star: `<path d="M28 22l8 17 19 2-14 13 4 19-17-10-17 10 4-19L1 41l19-2z" fill="${pink}" ${st}/><path d="M72 22l8 17 19 2-14 13 4 19-17-10-17 10 4-19-14-13 19-2z" fill="${pink}" ${st}/><path d="M44 50h12" stroke="${ink}" stroke-width="4"/>`,
    sun: `<path d="M4 38h40l-4 26q-16 8-32 0zM56 38h40l-4 26q-16 8-32 0z" fill="${ink}" stroke="${sil}" stroke-width="3"/><path d="M44 42h12" stroke="${sil}" stroke-width="4"/><path d="M12 46l10 0" stroke="#fff" stroke-width="3"/>`,
    heart: `<path d="M28 74C8 58 4 46 10 38c6-7 14-6 18 1 4-7 12-8 18-1 6 8 2 20-18 36zM72 74C52 58 48 46 54 38c6-7 14-6 18 1 4-7 12-8 18-1 6 8 2 20-18 36z" fill="rgb(255 105 180/.55)" stroke="${sil}" stroke-width="4"/>`
  };
  const NECK = { heart: `<path d="M50 80C30 64 26 52 32 44c6-7 14-6 18 1 4-7 12-8 18-1 6 8 2 20-18 36z" fill="${sil}" ${st}/>`, chain: `<path d="M10 20q40 50 80 0" fill="none" stroke="${sil}" stroke-width="7" stroke-dasharray="8 4"/><circle cx="50" cy="45" r="9" fill="${pink}" ${st}/>`, pearl: `<g fill="#fff" ${st}>${[0, 1, 2, 3, 4, 5, 6].map(i => `<circle cx="${14 + i * 12}" cy="${24 + Math.sin(i / 6 * Math.PI) * 26}" r="6"/>`).join('')}</g>`, card: `<rect x="26" y="34" width="48" height="32" rx="5" fill="${lav}" ${st}/><rect x="26" y="42" width="48" height="7" fill="${ink}"/><rect x="32" y="54" width="14" height="6" fill="${sil}"/>` };
  const OUTFIT = { bowtie: `<path d="M50 50L14 30v40zM50 50l36-20v40z" fill="${pink}" ${st}/><circle cx="50" cy="50" r="8" fill="${sil}" ${st}/>`, scarf: `<path d="M8 30q42 30 84 0l-4 18q-38 24-76 0z" fill="${lav}" ${st}/><path d="M66 44l6 40 12-4-6-38" fill="${lav}" ${st}/>`, tie: `<path d="M42 10h16l-3 12 9 58-14 14-14-14 9-58z" fill="${pink}" ${st}/>`, cape: `<path d="M14 20h72l8 70H6z" fill="${ink}" stroke="${sil}" stroke-width="3" opacity=".85"/><path d="M14 20h72" stroke="${pink}" stroke-width="6"/>`, jersey: `<path d="M22 18l18-8h20l18 8 12 22-14 6v46H24V46l-14-6z" fill="${pink}" ${st}/><text x="50" y="66" text-anchor="middle" font-size="26" font-weight="900" fill="#fff" font-family="sans-serif">01</text>` };
  const DECO = { star: `<path d="M50 6l11 30 32 2-25 20 9 32-27-18-27 18 9-32L7 38l32-2z" fill="${sil}" ${st}/>`, heart: `<path d="M50 86C14 60 6 40 16 26c10-14 28-12 34 4 6-16 24-18 34-4 10 14 2 34-34 60z" fill="${pink}" ${st}/>`, holo: `<circle cx="50" cy="50" r="40" fill="url(#holo)" ${st}/><defs><linearGradient id="holo" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#ffc4e6"/><stop offset=".35" stop-color="#bfe3ff"/><stop offset=".65" stop-color="${lav}"/><stop offset="1" stop-color="#d9ffe0"/></linearGradient></defs>` };
  const svg = (inner, vb = '0 0 100 100') => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
  const BADGE = svg(`<path d="M50 4l12 30 32 2-25 20 9 32-28-18-28 18 9-32L6 36l32-2z" fill="#ffd34d" ${st}/><text x="50" y="60" text-anchor="middle" font-size="18" font-weight="900" fill="${ink}" font-family="sans-serif">30</text>`);
  const FX = {
    coins: () => sprinkle(7, i => `<span class="kfx c" style="--x:${8 + i * 13}%;--d:${i * .35}s">${svg(P.coin)}</span>`),
    hearts: () => sprinkle(7, i => `<span class="kfx h" style="--x:${6 + i * 14}%;--d:${i * .3}s">${svg(DECO.heart)}</span>`) + `<span class="kfx lights"></span>`,
    sweat: () => `<span class="kfx q" style="--x:12%">?</span><span class="kfx q" style="--x:80%;--d:.6s">÷</span><span class="kfx q" style="--x:70%;--d:1.2s">＋</span>`,
    tears: () => sprinkle(4, i => `<span class="kfx t" style="--x:${18 + i * 20}%;--d:${i * .5}s">${svg(`<path d="M50 8C70 40 80 56 80 70a30 30 0 0 1-60 0c0-14 10-30 30-62z" fill="rgb(200 230 255/.8)" stroke="#fff" stroke-width="4"/>`)}</span>`) + `<span class="kfx h broken" style="--x:82%">${svg(`<path d="M48 86C14 60 6 40 16 26c10-14 28-12 32 4l-6 18 10 8-4 30z" fill="${pink}" ${st}/><path d="M56 86l6-30-10-8 6-18c6-16 24-18 34-4 10 14 2 34-36 60z" fill="${pink}" ${st}/>`)}</span>`,
    alert: () => `<span class="kfx x" style="--x:82%">!</span><span class="kfx x" style="--x:10%;--d:.5s">!</span><span class="kfx seal" style="--x:14%">${svg(`<circle cx="50" cy="50" r="40" fill="none" stroke="#e0365c" stroke-width="6"/><text x="50" y="58" text-anchor="middle" font-size="22" font-weight="900" fill="#e0365c" font-family="sans-serif">債權</text>`)}</span>`,
    sparkle: () => sprinkle(6, i => `<span class="kfx s" style="--x:${8 + i * 16}%;--d:${i * .4}s">✦</span>`),
    confetti: () => sprinkle(10, i => `<span class="kfx cf" style="--x:${i * 10}%;--d:${i * .2}s;--c:${[pink, lav, sil, '#ffd34d'][i % 4]}"></span>`),
    zzz: () => `<span class="kfx z" style="--x:70%">Z</span><span class="kfx z" style="--x:78%;--d:.8s">z</span><span class="kfx z" style="--x:84%;--d:1.6s">z</span>`,
    notes: () => sprinkle(5, i => `<span class="kfx n" style="--x:${10 + i * 18}%;--d:${i * .35}s">${i % 2 ? '♪' : '♫'}</span>`),
    none: () => ''
  };
  function sprinkle(n, f) { return Array.from({ length: n }, (_, i) => f(i)).join(''); }
  const BG = { checker: 'Y2K 格紋', holo: '全息雷射', stars: '四芒星夜空', concert: '演唱會燈光', receipt: '儲蓄收據', silver: '液態銀', none: '透明' };

  /* ---------- wardrobe catalogue ---------- */
  const W = {
    deco: { l: '臉頰貼飾', o: [['', '無'], ['star', '四芒星貼'], ['heart', '愛心貼'], ['holo', '全息貼']] },
    neck: { l: '項鍊', o: [['', '原廠四芒星'], ['heart', '銀色愛心'], ['chain', '金屬鏈條'], ['pearl', '珍珠'], ['card', '信用卡吊牌']] },
    glasses: { l: '眼鏡', o: [['', '無'], ['lawyer', '銀色律師眼鏡'], ['star', '星星眼鏡'], ['sun', '墨鏡'], ['heart', '愛心眼鏡']] },
    hat: { l: '帽子', o: [['', '無'], ['crown', '銀色皇冠'], ['party', '生日帽'], ['beret', '貝蕾帽'], ['night', '睡帽'], ['cap', '棒球帽'], ['tiara', '星星髮冠'], ['santa', '聖誕帽']] },
    outfit: { l: '衣服', o: [['', '無'], ['bowtie', '粉紅領結'], ['scarf', '應援圍巾'], ['tie', '局長領帶'], ['cape', '銀河披風'], ['jersey', '應援球衣']] },
    stick: { l: '應援棒', o: [['', '不拿'], ['group', '團體應援色'], ['pink', '心動粉'], ['lav', '雷射紫'], ['silver', '液態銀']] },
    prop: { l: '手持道具', o: [['', '無'], ['photocard', '小卡'], ['album', '專輯'], ['ticket', '票根'], ['clipboard', '記事板'], ['wallet', '錢包'], ['camera', '相機']] },
    bg: { l: '背景', o: Object.entries(BG) },
    fx: { l: '特效', o: [['auto', '依儲蓄狀態'], ['sparkle', '閃亮四芒星'], ['hearts', '粉色愛心'], ['coins', '金幣'], ['confetti', '彩帶'], ['none', '關閉']] },
    stamp: { l: '肉球印章', o: [['paw', '粉紅肉球'], ['lav', '雷射紫肉球'], ['silver', '液態銀肉球'], ['ink', '電子黑肉球']] }
  };
  const PRESET = [
    ['y2k', 'Y2K 基礎造型', { deco: '', neck: '', glasses: '', hat: '', outfit: '', stick: '', prop: '', bg: 'checker', fx: 'auto' }],
    ['concert', '演唱會造型', { deco: 'heart', outfit: 'jersey', stick: 'group', hat: '', glasses: '', prop: '', bg: 'concert', fx: 'hearts' }],
    ['travel', '旅行造型', { glasses: 'sun', hat: 'cap', prop: 'ticket', outfit: 'scarf', stick: '', bg: 'stars', fx: 'auto' }],
    ['lawyer', '律師造型', { glasses: 'lawyer', outfit: 'tie', hat: '', prop: 'clipboard', stick: '', bg: 'receipt', fx: 'auto' }],
    ['director', '金融局長造型', { glasses: 'lawyer', outfit: 'tie', neck: 'card', hat: 'crown', prop: 'wallet', stick: '', bg: 'silver', fx: 'coins' }],
    ['pajama', '睡衣造型', { hat: 'night', outfit: 'scarf', glasses: '', prop: '', stick: '', bg: 'stars', fx: 'none' }],
    ['bday', '本命生日造型', { hat: 'party', outfit: 'bowtie', stick: 'group', prop: '', glasses: '', bg: 'concert', fx: 'confetti' }],
    ['holiday', '節日限定造型', { hat: 'santa', glasses: 'star', outfit: 'scarf', prop: '', stick: '', bg: 'stars', fx: 'sparkle' }],
    ['fandom', '各團體應援造型', { stick: 'group', outfit: 'jersey', deco: 'star', hat: '', glasses: '', prop: 'photocard', bg: 'concert', fx: 'hearts' }]];
  A.KITTY_WARDROBE = W;

  /* ---------- figure ---------- */
  const at = (pos, w, inner, cls = '') => `<span class="kacc ${cls}" style="left:${pos[0]}%;top:${pos[1]}%;width:${w}%">${svg(inner)}</span>`;
  const stickColor = (v, gid) => ({ pink, lav, silver: sil, group: (A.kitty().groups[gid] || {}).color || A.gColor(gid === 'all' ? '' : gid) || pink }[v] || pink);
  // opts: {state, size, react, mood, acc, gid, fx, bg, hot, still}
  A.kittyFig = (o = {}) => {
    const K = A.kitty(), state = o.state || A.kittyState(o.gid), mood = o.mood || {}, acc = { ...K.selected_accessories, ...(o.acc || {}) }, gid = o.gid || A.cur();
    let lv = state.lv, file = LV[lv].file;
    if (mood.sleep) { lv = 0; file = has('base', 'sleep') ? 'base/sleep' : LV[0].file; }
    const an = mood.sleep ? ANCHOR.sleep : ANCHOR[lv], g = K.groups[gid] || {};
    const sm = (o.size || 200) <= 120;
    const hat = mood.sleep ? 'night' : mood.biasBday ? 'party' : (acc.hat || (mood.crown ? 'crown' : ''));
    const glasses = mood.newyear ? 'star' : lv === 5 && !acc.glasses ? '' : acc.glasses;
    const propK = o.react || acc.prop || (mood.biasBday ? 'cake' : mood.myBday ? 'gift' : '');
    const propHtml = propK && (P[propK] || propK === 'stick') ? at([an.hand[0], an.hand[1]], 30, typeof P[propK] === 'function' ? P[propK](stickColor('group', gid)) : P[propK], 'prop') : '';
    const stick = acc.stick && lv !== 2 && !o.react ? at([an.hand[0] - 2, an.hand[1] - 10], 26, P.stick(stickColor(acc.stick, gid)), 'stick') : '';
    const fxKey = mood.sleep ? 'zzz' : o.fx || (acc.fx === 'auto' ? LV[lv].fx : acc.fx);
    const bg = o.bg ?? (g.bg || acc.bg);
    const animOn = motion() && !o.still;
    return `<div class="kt kbg-${esc(bg || 'none')}${animOn ? ' anim a-' + (mood.sleep ? 'sleep' : LV[lv].anim) : ''}${mood.sleep ? ' sleeping' : ''}" style="--ks:${o.size || 200}px" data-lv="${lv}">
      <div class="kfxl">${animOn || fxKey === 'zzz' ? (FX[fxKey] || FX.none)() : ''}</div>
      <img class="kimg" src="${A.kittySrc(file, sm)}" alt="債債貓：${esc(mood.sleep ? '睡覺中' : LV[lv].name)}" draggable="false" data-fb="${A.kittySrc(LV[0].file, sm)}">
      ${acc.outfit ? at([an.neck[0], an.neck[1] + 4], 30, OUTFIT[acc.outfit] || '', 'outfit') : ''}${acc.neck ? at(an.neck, 16, NECK[acc.neck] || '', 'neck') : ''}
      ${acc.deco ? at([lv === 3 ? 30 : 17, an.eyes[1] - 2], 12, DECO[acc.deco] || '', 'deco') + at([lv === 3 ? 74 : 83, an.eyes[1] - 2], 12, DECO[acc.deco] || '', 'deco') : ''}
      ${glasses && GLASS[glasses] ? at([an.eyes[0], an.eyes[1]], an.eyes[2], GLASS[glasses], 'glasses') : ''}
      ${hat && HAT[hat] ? at([an.hat[0], an.hat[1] - 4], 30, HAT[hat], 'hat') : ''}
      ${mood.star ? `<span class="kbadge" title="紀律之星徽章：連續紀錄 30 天">${BADGE}</span>` : ''}
      ${stick}${propHtml}
      ${o.hot ? `<button class="khot ear l" data-kt="ear" aria-label="摸耳朵"></button><button class="khot ear r" data-kt="ear" aria-label="摸耳朵"></button><button class="khot tail" data-kt="tail" aria-label="摸尾巴"></button><button class="khot paw" data-kt="paw" aria-label="按肉球"></button><button class="khot body" data-kt="body" aria-label="和債債貓互動（長按撒嬌）"></button>` : ''}
    </div>`;
  };
  // fall back to the idle art if a picture is missing
  document.addEventListener('error', e => { const t = e.target; if (t && t.classList && t.classList.contains('kimg') && t.dataset.fb && !t.src.endsWith(t.dataset.fb)) t.src = t.dataset.fb; }, true);

  /* ---------- sound (tiny synthesized chirp, off by default) ---------- */
  let actx = null;
  const chirp = (hi = 880) => { if (!A.kitty().sound_enabled) return; try { actx ||= new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(hi, actx.currentTime); o.frequency.exponentialRampToValueAtTime(hi * 1.6, actx.currentTime + .12); o.frequency.exponentialRampToValueAtTime(hi * .9, actx.currentTime + .25); g.gain.setValueAtTime(.08, actx.currentTime); g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + .3); o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + .32); } catch (e) {} };

  /* ---------- reaction bubble (never blocks the UI: pointer-events none, auto hides) ---------- */
  const REACT = { highfive: ['paw', 'confetti'], roll: ['', 'hearts', 'roll'], refund: ['coin', 'sparkle'], photocard: ['photocard', 'hearts', 'rub'], album: ['album', 'hearts'], magnifier: ['magnifier', 'sparkle'], concert: ['stick', 'hearts'], ticket: ['ticket', 'hearts'], travel: ['suitcase', 'sparkle'], concertTrip: ['suitcase', 'sparkle', '', { glasses: 'sun' }], stamp: ['pawstamp', 'sparkle', 'stamp'], clipboard: ['clipboard', 'sparkle'], planDone: ['pawstamp', 'confetti', 'stamp'], scissors: ['scissors', 'sparkle'], camera: ['camera', 'sparkle'], video: ['video', 'sparkle'], diaryDone: ['photocard', 'hearts'], music: ['notes', 'notes', 'sway'], phone: ['phone', 'sparkle'], envelope: ['envelope', 'hearts'], box: ['box', 'sparkle'], calendar: ['calendar', 'sparkle'], alarm: ['alarm', 'sparkle', 'shake'], birthday: ['cake', 'confetti', '', { hat: 'party' }], myBirthday: ['gift', 'confetti'], newyear: ['', 'sparkle', '', { glasses: 'star' }], crown: ['', 'sparkle', '', { hat: 'crown' }], ear: ['', 'none', 'ear'], tail: ['', 'none', 'tail'], paw: ['paw', 'hearts'], cuddle: ['', 'hearts', 'roll'] };
  let popT = 0, queueT = 0, lastKey = '';
  A.kittyReact = (key, line, extra = {}) => {
    const K = A.kitty(); if (!K.mascot_visible || A.mode === 'loading' || A._kittyMute) return;
    clearTimeout(queueT); queueT = setTimeout(() => show(key, line, extra), 120); // debounce bursts (imports, bulk saves)
  };
  function show(key, line, extra) {
    const R = REACT[key] || ['', 'sparkle'], st = A.kittyState();
    const ln = line || pick((LINES.react || {})[key]) || A.kittyLine(st);
    const useImg = has('interaction', key);
    const mini0 = $('#kittyBtn'); if (document.querySelector('#layer .ov')) { if (mini0 && motion()) { mini0.classList.remove('bump'); void mini0.offsetWidth; mini0.classList.add('bump'); } return; } // never cover an open dialog
    let box = $('#kittyPop'); if (!box) { box = document.createElement('div'); box.id = 'kittyPop'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    const fig = useImg ? `<div class="kt" style="--ks:110px"><img class="kimg" src="${ROOT}interaction/${esc(key)}.webp" alt="" data-fb="${A.kittySrc(LV[0].file, true)}"></div>` : A.kittyFig({ state: st, size: 110, react: R[0] || undefined, fx: R[1], acc: { ...(R[3] || {}), prop: R[0] ? '' : undefined }, bg: 'none' });
    box.innerHTML = `<div class="kpop${motion() ? ' in m-' + (R[2] || 'pop') : ''}">${fig}<div class="kmsg">${extra.title ? `<b>${esc(extra.title)}</b><br>` : ''}${esc(ln)}</div></div>`;
    box.hidden = false; chirp(key === 'alarm' ? 660 : 880);
    clearTimeout(popT); popT = setTimeout(() => { box.hidden = true; }, extra.ms || 3200);
    const mini = $('#kittyBtn'); if (mini && motion()) { mini.classList.remove('bump'); void mini.offsetWidth; mini.classList.add('bump'); }
    try { A.setKitty({ last_interaction: new Date().toISOString(), current_dialogue: ln }); } catch (e) {}
  }

  /* ---------- watch saves & deletes (reactions + live state) ---------- */
  const lastLv = {};
  const scopes = rec => [...new Set(['all', A.cur(), rec && rec.groupId].filter(Boolean))];
  const checkLevel = (rec, quiet) => {
    let changed = null;
    scopes(rec).forEach(gid => { const s = A.kittyState(gid); if (lastLv[gid] != null && lastLv[gid] !== s.lv && gid === A.cur()) changed = { from: lastLv[gid], to: s.lv }; lastLv[gid] = s.lv; });
    if (changed && !quiet) A.kittyReact(changed.to > changed.from ? 'alarm' : 'refund', A.kittyLine(A.kittyState()), { title: `狀態變化：${LV[changed.from].name} → ${LV[changed.to].name}` });
    checkThresholds();
    return changed;
  };
  const origSave = A.save, origDel = A.del;
  A.save = async (rec, id) => {
    const rid = id || rec.id, before = rid ? A.get(rid) : null, r = await origSave(rec, id);
    try { if (rec.kind === 'settings') { if (JSON.stringify((before || {}).budgets) !== JSON.stringify(rec.budgets)) checkLevel(null); } else if (rec.kind !== 'mascot') afterSave(rec, before, r); } catch (e) { console.error(e); }
    return r;
  };
  A.del = async id => { const before = A.get(id); const r = await origDel(id); try { if (before && before.kind === 'expense') checkLevel(before); } catch (e) {} return r; };
  function afterSave(rec, before, r) {
    const isNew = !before, k = rec.kind;
    if (k === 'expense') {
      const ch = checkLevel(rec);
      if (ch) return;
      const rf = (rec.refunds || []).length > ((before && before.refunds) || []).length;
      if (rf) return A.kittyReact('refund');
      if (isNew) { const today = A.today(), roll = A.streak() >= 7 && A.kitty().last_roll !== today; if (roll) { A.setKitty({ last_roll: today }); return A.kittyReact('roll'); } return A.kittyReact('highfive'); }
      return;
    }
    if (k === 'item' && isNew) { const c = A.catName(rec.catId, 'colCats') || ''; return A.kittyReact(/小卡/.test(c) ? 'photocard' : /專輯|音樂/.test(c) ? 'album' : 'magnifier'); }
    if (k === 'event' && isNew) return A.kittyReact(/演唱會/.test(rec.type || '') ? 'concert' : 'calendar');
    if (k === 'ticket' && isNew) return A.kittyReact('ticket');
    if (k === 'passport' && isNew) { const away = rec.country && rec.country !== '158'; return A.kittyReact(away && /演唱會/.test(rec.type || '') ? 'concertTrip' : away ? 'travel' : 'stamp'); }
    if (k === 'todo') {
      if (isNew) return A.kittyReact('clipboard');
      if (rec.done && before && !before.done) { const ym = A.ym(rec.date), all = A.all('todo').filter(t => A.ym(t.date) === ym); return A.kittyReact(all.length && all.every(t => t.done) ? 'planDone' : 'stamp'); }
      return;
    }
    if (k === 'diary' && isNew) return A.kittyReact('scissors');
    if (k === 'weekly') return A.kittyReact('music');
    if (k === 'dmmsg' && isNew) return A.kittyReact('phone');
    if (k === 'dmmsg' && rec.trBy === 'Claude' && before && !before.tr) return A.kittyReact('envelope');
    if (k === 'dmday' && rec.sumBy && rec.sumAt && (!before || before.sumAt !== rec.sumAt)) return A.kittyReact('box');
  }
  // settings changes (budgets) and month change re-evaluate on every render
  A.afterRender.push(() => { try { renderMini(); } catch (e) {} });
  const wrap = (name, key) => { const f = A.actions[name]; if (f) A.actions[name] = (...a) => { const r = f(...a); A.kittyReact(key); return r; }; };
  setTimeout(() => {
    wrap('showTicket', 'concert');
    const ls = A.actions.loadSample; if (ls) A.actions.loadSample = async (...a) => { A._kittyMute = true; try { return await ls(...a); } finally { A._kittyMute = false; Object.keys(lastLv).forEach(k => delete lastLv[k]); } };
    const cr = A.checkReminders; if (cr) A.checkReminders = () => { const before = (() => { try { return JSON.parse(sessionStorage.getItem('fl.rem') || '[]').length; } catch (e) { return 0; } })(); cr(); let after = before; try { after = JSON.parse(sessionStorage.getItem('fl.rem') || '[]').length; } catch (e) {} if (after > before) A.kittyReact('alarm'); };
    const eb = A.actions.editBudget; if (eb) A.actions.editBudget = id => { eb(id); };
  }, 0);

  { const os = A.sheet; A.sheet = (...a) => { const p = $('#kittyPop'); if (p) p.hidden = true; return os(...a); }; }

  /* ---------- taskbar mini kitty ---------- */
  function renderMini() {
    const K = A.kitty(), tb = $('#tabs'); if (!tb) return;
    let b = $('#kittyBtn');
    if (!K.mascot_visible) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('a'); b.id = 'kittyBtn'; b.href = '#kitty'; b.className = 'kmini'; const clock = $('#clock'); tb.insertBefore(b, clock); }
    const s = A.kittyState(), mood = A.kittyMood(), file = mood.sleep ? LV[0].file : s.def.file;
    const src = A.kittySrc(file, true);
    if (b.dataset.src !== src) { b.dataset.src = src; b.innerHTML = `<img src="${src}" alt="" data-fb="${A.kittySrc(LV[0].file, true)}" class="kimg">`; }
    b.setAttribute('aria-label', `債債貓：${mood.sleep ? '睡覺中' : s.def.name}${s.usage != null ? '，預算使用率 ' + Math.round(s.usage) + '%' : ''}`);
    b.title = b.getAttribute('aria-label');
  }

  /* ---------- threshold reminders (once per scope, month and threshold) ---------- */
  const inQuiet = () => { const q = A.kitty().quiet; if (!q.on) return false; const n = new Date(), m = n.getHours() * 60 + n.getMinutes(), [a, b] = [q.from, q.to].map(t => { const [h, mm] = (t || '0:0').split(':').map(Number); return h * 60 + mm; }); return a <= b ? m >= a && m < b : m >= a || m < b; };
  let thrBusy = false;
  function checkThresholds() {
    const K = A.kitty(); if (!K.remind_enabled || !K.mascot_visible || thrBusy || A._kittyMute || A.mode === 'loading') return;
    if (inQuiet()) return;
    const ym = A.ym(A.today()), thr = [...new Set((K.thresholds || []).map(Number).filter(x => x > 0))].sort((a, b) => a - b), done = new Set(K.notified_thresholds || []);
    const hits = [];
    ['all', ...A.groups().map(g => g.id)].forEach(gid => { const s = A.kittyState(gid, ym); if (s.usage == null) return; thr.forEach(t => { const key = `${gid}|${ym}|${t}`; const reached = t === 120 ? s.usage > 120 : s.usage >= t; if (reached && !done.has(key)) hits.push({ gid, t, s, key }); }); });
    if (!hits.length) return;
    thrBusy = true;
    const top = hits.filter(h => h.gid === A.cur()).sort((a, b) => b.t - a.t)[0] || hits.sort((a, b) => b.t - a.t)[0];
    A.setKitty({ notified_thresholds: [...done, ...hits.map(h => h.key)].slice(-400) }).then(() => { thrBusy = false; });
    setTimeout(() => notify(top), 450);
  }
  function notify(h) {
    const pop = $('#kittyPop'); if (pop) pop.hidden = true;
    const s = h.s, name = h.gid === 'all' ? '全部團體' : A.gName(h.gid);
    const ov = A.sheet('債債貓預算提醒', `<div class="row" style="align-items:center;gap:16px">${A.kittyFig({ state: s, size: 150, gid: h.gid })}<div style="flex:1;min-width:180px">
      <p class="small muted" style="margin:0">${esc(name)}・${esc(s.ym.replace('-', ' 年 '))} 月・已${h.t === 120 ? '超過' : '達到'} ${h.t}%</p><h2 style="margin:4px 0">${esc(s.def.name)}</h2>
      <p style="font-family:var(--hand);font-size:18px;margin:6px 0">「${esc(A.kittyLine(s, h.gid))}」</p>
      <p style="margin:0">預算使用率 <b>${Math.round(s.usage)}%</b>・${s.left >= 0 ? `本月剩餘 <b>${A.money(s.left)}</b>` : `已超出 <b style="color:var(--warn)">${A.money(-s.left)}</b>`}</p></div></div>
      <div class="fbar"><a class="btn" href="#plan" data-x="go">調整月計畫</a><a class="btn pri" href="#ledger" data-x="go">查看儲蓄紀錄</a></div>`);
    ov.addEventListener('click', e => { if (e.target.closest('[data-x=go]')) ov.close(); });
    chirp(660);
  }

  /* ---------- home module ---------- */
  A.kittyHome = () => {
    const K = A.kitty(); if (!K.mascot_visible) return ['<p class="muted small">債債貓目前隱藏中。<a href="#kitty">到衣櫃設定</a>重新顯示。</p>', 'kitty'];
    const s = A.kittyState(), mood = A.kittyMood();
    const line = mood.sleep ? pick(LINES.sleep) : mood.biasBday ? `今天是 ${mood.biasBday.join('、')} 的生日！` : mood.myBday ? pick(LINES.react?.myBirthday) : mood.newyear ? pick(LINES.react?.newyear) : A.kittyLine(s);
    const gname = A.cur() === 'all' ? '全部團體' : A.gName(A.cur()), g = K.groups[A.cur()] || {};
    return [`<div class="khome"><div class="kstage" id="kStage">${A.kittyFig({ state: s, size: 210, mood, hot: true })}</div>
      <div class="kinfo"><div class="pill">${esc(mood.sleep ? '深夜睡覺中' : s.def.name)}</div>
        <p class="kline" id="kLine">「${esc(line)}」</p>
        <div class="kstats"><div><small>本月累計儲蓄</small><b>${A.money(s.spent)}</b></div>${s.budget > 0 ? `<div><small>${s.left >= 0 ? '剩餘預算' : '超出預算'}</small><b style="${s.left < 0 ? 'color:var(--warn)' : ''}">${A.money(Math.abs(s.left))}</b></div><div><small>預算使用率</small><b>${Math.round(s.usage)}%</b></div>` : ''}</div>
        ${s.budget > 0 ? `<div class="meter kmeter ${s.usage > 100 ? 'over' : ''}"><i style="width:${Math.min(100, s.usage)}%"></i>${[30, 75, 100].map(t => `<span style="left:${t}%"></span>`).join('')}</div>` : `<p class="small muted" style="margin:6px 0">${esc(gname)} 還沒有設定月預算，債債貓先待機。</p><button class="btn sm pri" data-act="editBudget" data-id="${esc(A.cur())}">設定儲蓄預算</button>`}
        ${g.biasName ? `<p class="small" style="margin:6px 0 0">本命：${esc(g.biasName)}</p>` : ''}
        <div class="row small" style="margin-top:8px"><button class="link" data-act="kittyLine">換一句</button><a href="#kitty">衣櫃與設定</a></div></div></div>`, 'kitty'];
  };
  A.actions.kittyLine = () => { const l = $('#kLine'); if (l) l.textContent = `「${A.kittyLine(A.kittyState())}」`; };
  // clicks, hot spots and long-press on the home kitty
  let lp = 0, lpFired = false;
  document.addEventListener('pointerdown', e => { const h = e.target.closest('#kStage [data-kt]'); if (!h) return; lpFired = false; clearTimeout(lp); lp = setTimeout(() => { lpFired = true; play('cuddle'); }, 600); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => document.addEventListener(t, () => clearTimeout(lp)));
  document.addEventListener('click', e => { const h = e.target.closest('#kStage [data-kt]'); if (!h) return; e.preventDefault(); if (lpFired) { lpFired = false; return; } const k = h.dataset.kt; play(k === 'body' ? 'tap' : k); });
  function play(k) {
    const fig = $('#kStage .kt'); if (!fig) return;
    const cls = { ear: 'p-ear', tail: 'p-tail', paw: 'p-paw', cuddle: 'p-roll', tap: 'p-tap' }[k] || 'p-tap';
    if (motion()) { fig.classList.remove('p-ear', 'p-tail', 'p-paw', 'p-roll', 'p-tap'); void fig.offsetWidth; fig.classList.add(cls); }
    if (k === 'paw') { const fx = fig.querySelector('.kfxl'); if (fx && motion()) fx.insertAdjacentHTML('beforeend', sprinkle(5, i => `<span class="kfx pp" style="--x:${15 + i * 16}%;--d:${i * .08}s">${svg(P.paw)}</span>`)); }
    const l = $('#kLine'); const ln = k === 'tap' ? A.kittyLine(A.kittyState()) : pick((LINES.react || {})[k]); if (l && ln) l.textContent = `「${ln}」`;
    chirp(k === 'tail' ? 1000 : 880);
  }

  /* ---------- once per app open: moods & reminders ---------- */
  let opened = false;
  A.afterRender.push(() => {
    if (opened || A.mode === 'loading' || !A.groups().length) return; opened = true;
    A.groups().concat([{ id: 'all' }]).forEach(g => { lastLv[g.id] = A.kittyState(g.id).lv; });
    { const ym = A.ym(A.today()), S = A.settings(), hist = { ...(S.budgetHist || {}) }; let ch = false; Object.entries(S.budgets || {}).forEach(([gid, b]) => { if (+b.m > 0 && !(hist[gid] || {})[ym]) { hist[gid] = { ...(hist[gid] || {}), [ym]: { m: +b.m } }; ch = true; } }); if (ch) setTimeout(() => A.setSettings({ budgetHist: hist }), 800); }
    const m = A.kittyMood(), key = 'fl.kmood.' + A.today();
    let seen = ''; try { seen = sessionStorage.getItem(key) || ''; } catch (e) {}
    const say = m.biasBday ? 'birthday' : m.myBday ? 'myBirthday' : m.newyear ? 'newyear' : m.crown && A.today().slice(8) <= '03' ? 'crown' : '';
    if (say && !seen.includes(say)) { try { sessionStorage.setItem(key, seen + say); } catch (e) {} setTimeout(() => A.kittyReact(say, say === 'birthday' ? `今天是 ${m.biasBday.join('、')} 的生日！` : ''), 1200); }
    setTimeout(checkThresholds, 1500);
  });

  /* ---------- 債債貓衣櫃 page ---------- */
  A.views.kitty = () => {
    const K = A.kitty(), f = A.ui.f.kitty || {}, tab = f.tab || 'wear', acc = K.selected_accessories, prevLv = f.prev ?? 'auto';
    const st = prevLv === 'auto' ? A.kittyState() : { ...A.kittyState(), lv: +prevLv, def: LV[+prevLv] };
    let h = `<div class="sec row"><h1 class="y2k">債債貓衣櫃</h1><span class="spacer"></span><span class="small muted">愛情可以盲目，帳目必須清楚。</span></div>`;
    h += A.seg('kitty', 'tab', [['wear', '換裝'], ['book', '狀態圖鑑'], ['group', '團體應援'], ['set', '提醒與設定']], tab);
    if (tab === 'wear') {
      const cat = f.cat || 'preset';
      const opts = cat === 'preset' ? PRESET.map(([k, l]) => `<button class="kopt${K.selected_outfit === k ? ' on' : ''}" data-act="kPreset" data-id="${k}">${A.kittyFig({ state: { ...st, lv: 0, def: LV[0] }, size: 84, acc: PRESET.find(p => p[0] === k)[2], still: true, fx: 'none' })}<span>${esc(l)}</span></button>`).join('')
        : W[cat].o.map(([v, l]) => `<button class="kopt${(acc[cat] || '') === v ? ' on' : ''}" data-act="kWear" data-id="${cat}:${esc(v)}">${optIcon(cat, v)}<span>${esc(l)}</span></button>`).join('');
      h += `<div class="kwrap sec">${A.win('PREVIEW', `<div class="kprev">${A.kittyFig({ state: st, size: 260, hot: false })}</div><label class="fld"><span>預覽狀態（不影響實際判定）</span><select data-chg="filt" data-k="kitty.prev"><option value="auto"${prevLv === 'auto' ? ' selected' : ''}>依目前儲蓄狀態</option>${LV.map(l => `<option value="${l.lv}"${String(prevLv) === String(l.lv) ? ' selected' : ''}>${l.name}</option>`).join('')}</select></label><p class="small muted">造型與預算判定分開保存，換衣服不會改變儲蓄狀態。</p>`, { id: 'kPrev' })}
        <div>${A.seg('kitty', 'cat', [['preset', '造型組合'], ...Object.entries(W).map(([k, x]) => [k, x.l])], cat)}<div class="kopts">${opts}</div>${cat !== 'preset' && cat !== 'bg' && cat !== 'fx' ? `<p class="small muted">「${esc(W[cat].l)}」也可在拼貼日記裡當作貼紙使用。</p>` : ''}</div></div>`;
    }
    if (tab === 'book') {
      h += `<p class="muted small sec">所有狀態都可以免費預覽。狀態只依「本月累計儲蓄 ÷ 本月儲蓄預算」判定，不會因為高額儲蓄解鎖任何稀有造型。</p><div class="grid sm">${LV.map(l => `<div class="card kcard">${A.kittyFig({ state: { ...st, lv: l.lv, def: l }, size: 150, bg: 'none' })}<b>${esc(l.name)}</b><span class="small muted">${['未設定預算或預算為 0', '使用率未滿 30%', '30% 以上、未滿 75%', '75% 以上、未超過 100%', '超過 100%、未超過 120%', '超過 120%'][l.lv]}</span><p class="small" style="font-family:var(--hand)">「${esc(pick(LINES[l.key]))}」</p></div>`).join('')}
        <div class="card kcard">${A.kittyFig({ state: { ...st, lv: 0, def: LV[0] }, size: 150, mood: { sleep: true }, bg: 'none' })}<b>深夜睡覺</b><span class="small muted">00:00～05:00 開啟 App</span></div></div>
        <h2 class="sec">互動反應</h2><div class="grid sm">${Object.keys(REACT).filter(k => !['ear', 'tail'].includes(k)).map(k => `<button class="card kcard tap" data-act="kDemo" data-id="${k}">${A.kittyFig({ state: { ...st, lv: 0, def: LV[0] }, size: 96, react: REACT[k][0] || undefined, acc: REACT[k][3] || {}, fx: 'none', bg: 'none', still: true })}<span class="small">${esc((pick((LINES.react || {})[k]) || k).slice(0, 18))}</span></button>`).join('')}</div>
        <p class="muted small">目前互動反應使用基本立繪加上道具與動態效果；之後若在 interaction 資料夾加入專屬動畫圖，會自動改用新圖。</p>`;
    }
    if (tab === 'group') {
      const gs = A.groups();
      h += gs.length ? `<p class="muted small sec">每個團體可以有自己的應援棒顏色、背景、本命稱呼與專屬台詞；債債貓本體不會改變。團體月預算在「儲蓄 › 儲蓄預算」設定。</p>${gs.map(g => { const c = K.groups[g.id] || {}; return `<div class="card sec row" style="border-left:6px solid ${esc(c.color || g.color)}">${A.kittyFig({ state: A.kittyState(g.id), size: 90, gid: g.id, still: true, acc: { stick: 'group' } })}<div style="flex:1"><b>${esc(g.name)}</b><div class="small muted">應援色 ${esc(c.color || g.color || '')}・背景 ${esc(BG[c.bg] || '跟隨衣櫃')}${c.biasName ? '・本命 ' + esc(c.biasName) : ''}・專屬台詞 ${(c.lines || []).length} 句</div><div class="small">本月 ${esc(A.kittyState(g.id).def.name)}・預算 ${A.budgetFor(g.id, A.ym(A.today())) ? A.money(A.budgetFor(g.id, A.ym(A.today()))) : '未設定'}</div></div><button class="btn sm" data-act="editBudget" data-id="${esc(g.id)}">團體月預算</button><button class="btn sm pri" data-act="kGroup" data-id="${esc(g.id)}">應援設定</button></div>`; }).join('')}` : A.empty('先新增追星對象，才能設定團體應援', 'editGroup', '＋ 新增追星對象');
    }
    if (tab === 'set') {
      const tog = (k, l, d) => `<label class="chk"><input type="checkbox" data-chg="kSet" data-k="${k}"${K[k] ? ' checked' : ''}> ${l}${d ? `<small class="muted">　${d}</small>` : ''}</label>`;
      h += `<div class="grid sec">${A.win('顯示', tog('mascot_visible', '顯示債債貓') + tog('animation_enabled', '播放動畫') + tog('reduced_motion', '降低動態效果模式') + tog('sound_enabled', '音效', '輕聲提示音'), { id: 'ks1' })}
        ${A.win('預算提醒', tog('remind_enabled', '開啟預算提醒') + `<label class="fld"><span>提醒門檻（%，用逗號分隔）</span><input data-chg="kThr" value="${esc((K.thresholds || []).join(', '))}"></label><p class="small muted">同一月份、同一預算範圍、同一門檻只提醒一次。預設 75%、100%、超過 120%。</p>`, { id: 'ks2' })}
        ${A.win('勿擾時間', `<label class="chk"><input type="checkbox" data-chg="kQuiet" data-k="on"${K.quiet.on ? ' checked' : ''}> 開啟勿擾</label><div class="row"><label class="fld half"><span>開始</span><input type="time" data-chg="kQuiet" data-k="from" value="${esc(K.quiet.from)}"></label><label class="fld half"><span>結束</span><input type="time" data-chg="kQuiet" data-k="to" value="${esc(K.quiet.to)}"></label></div><p class="small muted">勿擾時間內不跳提醒，結束後開啟 App 時再提醒。</p>`, { id: 'ks3' })}
        ${A.win('我的生日', `<p class="small muted">設定後，生日當天債債貓會抱著禮物出現。</p><button class="btn" data-act="editProfile">設定生日</button>`, { id: 'ks4' })}</div>`;
    }
    return h;
  };
  const optIcon = (cat, v) => {
    if (!v) return `<span class="kicon none">—</span>`;
    const map = { deco: DECO, neck: NECK, glasses: GLASS, hat: HAT, outfit: OUTFIT };
    if (map[cat]) return `<span class="kicon">${svg(map[cat][v] || '')}</span>`;
    if (cat === 'stick') return `<span class="kicon">${svg(P.stick(stickColor(v, A.cur())))}</span>`;
    if (cat === 'prop') return `<span class="kicon">${svg(typeof P[v] === 'function' ? P[v](pink) : P[v] || '')}</span>`;
    if (cat === 'bg') return `<span class="kicon kbg-${esc(v)}"></span>`;
    if (cat === 'fx') return `<span class="kicon">${v === 'auto' ? 'AUTO' : v === 'none' ? '—' : svg(v === 'coins' ? P.coin : v === 'hearts' ? DECO.heart : DECO.star)}</span>`;
    if (cat === 'stamp') return `<span class="kicon">${svg(P.pawstamp(stampColor(v)))}</span>`;
    return '';
  };
  const stampColor = v => ({ paw: pink, lav, silver: '#9aa0b4', ink }[v] || pink);
  A.kittyStampColor = () => stampColor(A.kitty().selected_accessories.stamp);
  A.actions.kWear = id => { const i = id.indexOf(':'), cat = id.slice(0, i), v = id.slice(i + 1); A.setKitty({ selected_accessories: { ...A.kitty().selected_accessories, [cat]: v }, selected_outfit: 'custom' }); };
  A.actions.kPreset = k => { const p = PRESET.find(x => x[0] === k); if (p) A.setKitty({ selected_outfit: k, selected_accessories: { ...A.kitty().selected_accessories, ...p[2] } }); };
  A.actions.kDemo = k => A.kittyReact(k);
  A.actions.kSet = (v, t) => A.setKitty({ [t.dataset.k]: t.checked });
  A.actions.kQuiet = (v, t) => A.setKitty({ quiet: { ...A.kitty().quiet, [t.dataset.k]: t.type === 'checkbox' ? t.checked : v } });
  A.actions.kThr = v => { const a = String(v).split(/[,，\s]+/).map(Number).filter(x => x > 0 && x < 1000); A.setKitty({ thresholds: a.length ? a : [75, 100, 120] }); };
  A.actions.kGroup = gid => {
    const K = A.kitty(), c = K.groups[gid] || {}, g = A.get(gid) || {};
    A.form({ title: '團體應援設定：' + (g.name || ''), values: { color: c.color || g.color || pink, bg: c.bg || '', biasName: c.biasName || A.bias(gid)?.name || '', acc: c.acc || '', lines: (c.lines || []).join('\n') },
      fields: [{ n: 'color', l: '應援色（應援棒顏色）', t: 'color', half: true }, { n: 'bg', l: '吉祥物背景', t: 'select', o: [['', '跟隨衣櫃'], ...Object.entries(BG)], half: true }, { n: 'biasName', l: '本命名稱', half: true }, { n: 'acc', l: '應援配件', t: 'select', o: [['', '無'], ...W.outfit.o.filter(x => x[0])], half: true }, { n: 'lines', l: '專屬台詞（一行一句，會加入隨機台詞）', t: 'textarea' }],
      onSave: async v => { await A.setKitty({ groups: { ...A.kitty().groups, [gid]: { color: v.color, bg: v.bg, biasName: v.biasName, acc: v.acc, lines: String(v.lines || '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 30) } } }); A.toast('應援設定已儲存'); } });
  };

  /* ---------- 債債貓年度財務報告 ---------- */
  A.kittyYearHtml = (y, opt = {}) => {
    const gid = A.cur(), months = Array.from({ length: 12 }, (_, i) => `${y}-${A.pad(i + 1)}`), cur = A.ym(A.today());
    const ms = months.map(ym => ({ ym, ...A.kittyState(gid, ym), future: ym > cur }));
    const total = ms.reduce((s, m) => s + m.spent, 0), withB = ms.filter(m => m.budget > 0 && !m.future && A.all('expense').some(e => A.ym(e.date) === m.ym || true));
    const ok = withB.filter(m => m.spent <= m.budget), best = withB.filter(m => m.spent > 0 || m.budget > 0).sort((a, b) => a.usage - b.usage)[0];
    const items = A.scoped('item').filter(i => (i.date || i.created || '').startsWith(y)).reduce((s, i) => s + (+i.qty || 1), 0);
    const concerts = A.scoped('ticket').filter(t => (t.datetime || '').startsWith(y)).length;
    const pps = A.scoped('passport').filter(p => (p.date || '').startsWith(y));
    const ws = A.all('weekly').filter(w => (w.date || '').startsWith(y) && (gid === 'all' || (w.groupId || A.get(w.songId)?.groupId) === gid));
    const fav = ws.sort((a, b) => (+b.rating || 0) - (+a.rating || 0))[0];
    const byG = gid === 'all' ? A.groups().map(g => ({ l: g.name, v: A.spend(e => (e.date || '').startsWith(y), g.id), c: g.color })).filter(x => x.v > 0).sort((a, b) => b.v - a.v) : [];
    const $$m = v => opt.hide ? '＊＊＊' : A.money(v);
    return `<div class="kyear" id="kYear"><div class="kyh"><div><div style="font:400 13px var(--pix)">DEBT KITTY ANNUAL REPORT</div><div class="y2k" style="font-size:34px">${esc(y)} 債債貓年度財務報告</div><div class="small">${esc(gid === 'all' ? '全部團體' : (opt.hideG ? '我的追星對象' : A.gName(gid)))}・NO MONEY, STILL MEOW.</div></div>${A.kittyFig({ state: ms.find(m => m.ym === cur) || ms[11], size: 120, still: true, bg: 'none' })}</div>
      <div class="kmonths">${ms.map(m => `<div class="${m.future ? 'fut' : ''}"><img src="${A.kittySrc(m.def.file, true)}" alt="${esc(m.def.name)}"><b>${+m.ym.slice(5)} 月</b><small>${m.future ? '—' : m.usage == null ? '未設預算' : Math.round(m.usage) + '%'}</small></div>`).join('')}</div>
      <div class="kys"><div><small>年度儲蓄總額</small><b>${$$m(total)}</b></div><div><small>預算達成</small><b>${ok.length} / ${withB.length} 個月</b></div><div><small>最成功的預算月份</small><b>${best ? +best.ym.slice(5) + ' 月（' + Math.round(best.usage) + '%）' : '—'}</b></div><div><small>收藏週邊</small><b>${items} 件</b></div><div><small>演唱會參與</small><b>${concerts} 場</b></div><div><small>追星護照</small><b>${pps.length} 枚印章</b></div><div><small>年度最愛歌曲</small><b>${fav ? esc(A.songTitle(fav)) : '—'}</b></div></div>
      ${byG.length && !opt.hideG ? `<div class="kyg">${byG.map(x => `<div class="bar"><span>${esc(x.l)}</span><div class="tr"><div class="fl" style="width:${x.v / byG[0].v * 100}%;--c:${esc(x.c || pink)}"></div></div><b>${opt.hide ? Math.round(x.v / total * 100) + '%' : A.money(x.v)}</b></div>`).join('')}</div>` : ''}
      <div class="kyfoot">愛情可以盲目，帳目必須清楚。　— 偶像債權管理局局長 債債貓</div></div>`;
  };
  A.actions.kittyYearShare = y => {
    let hide = false, hideG = false;
    const ov = A.sheet('分享年度財務報告', `<div class="row small" style="margin-bottom:10px"><label class="chk"><input type="checkbox" id="kyHide"> 隱藏儲蓄金額</label><label class="chk"><input type="checkbox" id="kyHideG"> 隱藏團體名稱</label></div><div id="kyPrev"></div><div class="fbar"><button class="btn pri" id="kyGo">下載分享圖片</button></div>`);
    ov.querySelector('.sheet').classList.add('wide');
    const draw = () => { ov.querySelector('#kyPrev').innerHTML = A.kittyYearHtml(y, { hide, hideG }); };
    draw();
    ov.querySelector('#kyHide').onchange = e => { hide = e.target.checked; draw(); };
    ov.querySelector('#kyHideG').onchange = e => { hideG = e.target.checked; draw(); };
    ov.querySelector('#kyGo').onclick = async () => { if (!window.html2canvas) return A.toast('圖片匯出元件尚未載入，請稍候再試'); try { const c = await html2canvas(ov.querySelector('#kYear'), { scale: 2, backgroundColor: '#18181F' }); c.toBlob(b => A.saveFile(`債債貓年度財務報告_${y}.png`, b, 'image/png'), 'image/png'); } catch (e) { A.toast('圖片產生失敗'); } };
  };

  /* ---------- stickers for the collage diary ---------- */
  A.KITTY_STICKERS = ['idle', 'sleep', 'level-01-rich', 'level-02-happy', 'level-03-counting', 'level-04-crying', 'level-05-creditor'].map(n => 'kitty:' + n);
  A.kittyStickerSrc = k => ROOT + 'stickers/' + k.slice(6) + '.webp';
})(App);
