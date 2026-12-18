/* OSHI ARCHIVE — 紙娃娃拼貼式追星日記（畫布編輯器、素材庫、紙娃娃） */
(function (A) {
  const { esc, $, $$ } = A;
  const SIZE = { p: [600, 850], l: [850, 600] };

  /* ---------- built-in sticker art (original SVG, coloured with the group / member colour) ---------- */
  const S = {
    heart: c => `<path d="M50 88C15 62 6 42 16 26c10-15 28-13 34 2 6-15 24-17 34-2 10 16 1 36-34 62z" fill="${c}" stroke="#2a1f3d" stroke-width="3"/><path d="M28 32c4-6 10-7 14-4" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    star: c => `<path d="M50 6l12 30 32 2-25 20 9 32-28-18-28 18 9-32L6 38l32-2z" fill="${c}" stroke="#2a1f3d" stroke-width="3" stroke-linejoin="round"/><circle cx="40" cy="38" r="4" fill="#fff"/>`,
    sparkle: c => `<path d="M50 4C54 38 62 46 96 50 62 54 54 62 50 96 46 62 38 54 4 50 38 46 46 38 50 4z" fill="${c}" stroke="#2a1f3d" stroke-width="2.5"/>`,
    flower: c => `<g stroke="#2a1f3d" stroke-width="2.5">${[0, 72, 144, 216, 288].map(r => `<ellipse cx="50" cy="26" rx="15" ry="22" fill="${c}" transform="rotate(${r} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="12" fill="#ffe14d"/></g>`,
    bow: c => `<g stroke="#2a1f3d" stroke-width="3" fill="${c}"><path d="M50 48L12 24v52zM50 48l38-24v52z"/><path d="M44 52l-10 36h10l6-20 6 20h10l-10-36z"/><rect x="42" y="40" width="16" height="18" rx="5"/></g>`,
    butterfly: c => `<g stroke="#2a1f3d" stroke-width="2.5"><path d="M50 50C30 10 4 18 10 42c4 14 22 14 40 8zM50 50C70 10 96 18 90 42c-4 14-22 14-40 8zM50 52c-18 4-32 14-28 28 4 12 20 6 28-14zM50 52c18 4 32 14 28 28-4 12-20 6-28-14z" fill="${c}" opacity=".9"/><path d="M50 30v44" stroke-width="5"/></g>`,
    cloud: () => `<path d="M24 74h56a16 16 0 0 0 0-32 22 22 0 0 0-42-6A18 18 0 0 0 24 74z" fill="#fff" stroke="#2a1f3d" stroke-width="3"/>`,
    sakura: c => `<g stroke="#2a1f3d" stroke-width="2">${[0, 72, 144, 216, 288].map(r => `<path d="M50 50c-10-14-10-30 0-38 4 4 6 4 10 0 8 10 4 26-10 38z" fill="#ffc4e6" transform="rotate(${r} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="6" fill="${c}"/></g>`,
    snow: () => `<g stroke="#7fb8ff" stroke-width="5" stroke-linecap="round">${[0, 60, 120].map(r => `<path d="M50 8v84M38 18l12 10 12-10M38 82l12-10 12 10" transform="rotate(${r} 50 50)" fill="none"/>`).join('')}</g>`,
    maple: () => `<path d="M50 6l8 20 14-6-4 18 18-2-12 16 14 8-24 6 2 16-16-10-16 10 2-16-24-6 14-8-12-16 18 2-4-18 14 6z" fill="#ff8a3d" stroke="#2a1f3d" stroke-width="2.5"/><path d="M50 60v34" stroke="#2a1f3d" stroke-width="3"/>`,
    tapeS: c => `<rect x="2" y="30" width="96" height="40" fill="${c}" opacity=".75"/><g opacity=".55" fill="#fff">${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${4 + i * 14}" y="30" width="6" height="40"/>`).join('')}</g><path d="M2 30l4 5-4 5 4 5-4 5 4 5-4 5 4 5M98 30l-4 5 4 5-4 5 4 5-4 5 4 5-4 5" stroke="#fff" fill="none"/>`,
    tapeD: c => `<rect x="2" y="30" width="96" height="40" fill="#fff" opacity=".85"/><g fill="${c}">${[0, 1, 2, 3, 4, 5, 6].map(i => `<circle cx="${9 + i * 14}" cy="42" r="4"/><circle cx="${16 + i * 14}" cy="58" r="4"/>`).join('')}</g>`,
    tapeG: c => `<rect x="2" y="30" width="96" height="40" fill="${c}" opacity=".35"/><g fill="${c}" opacity=".45">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect x="${2 + i * 12}" y="30" width="6" height="40"/>`).join('')}<rect x="2" y="36" width="96" height="6"/><rect x="2" y="50" width="96" height="6"/><rect x="2" y="64" width="96" height="6"/></g>`,
    lace: () => `<rect x="0" y="34" width="100" height="16" fill="#fff" stroke="#e8d9ff"/><g fill="#fff" stroke="#d9c8ff" stroke-width="1.5">${[0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M${i * 15} 50a7.5 9 0 0 0 15 0"/><circle cx="${i * 15 + 7.5}" cy="42" r="2.5"/>`).join('')}</g>`,
    paper: () => `<rect x="6" y="6" width="88" height="88" fill="#fbf3dc" stroke="#c9b48a" stroke-width="2"/>${[22, 34, 46, 58, 70, 82].map(y => `<path d="M12 ${y}h76" stroke="#b9d3f0" stroke-width="1.2"/>`).join('')}<path d="M24 8v84" stroke="#f3a0b6" stroke-width="1.2"/>`,
    clip: () => `<rect x="8" y="10" width="84" height="80" fill="#f2efe6" stroke="#2a1f3d" stroke-width="2"/><rect x="14" y="16" width="72" height="12" fill="#2a1f3d"/>${[36, 44, 52, 60, 68, 76].map(y => `<path d="M14 ${y}h${y % 16 ? 72 : 46}" stroke="#8a8478" stroke-width="3"/>`).join('')}<rect x="64" y="50" width="22" height="30" fill="#cfc8b6"/>`,
    postage: c => `<rect x="10" y="10" width="80" height="80" fill="#fff" stroke="#2a1f3d" stroke-width="2" stroke-dasharray="4 3"/><rect x="18" y="18" width="64" height="64" fill="${c}" opacity=".85"/><path d="M50 66C34 54 28 44 34 36c5-7 13-6 16 1 3-7 11-8 16-1 6 8 0 18-16 30z" fill="#fff"/><text x="78" y="30" font-size="10" text-anchor="end" fill="#fff" font-family="VT323">100</text>`,
    inkstamp: c => `<g fill="none" stroke="${c}" stroke-width="3.5" opacity=".85"><circle cx="50" cy="50" r="42"/><circle cx="50" cy="50" r="34" stroke-dasharray="3 3"/></g><text x="50" y="57" text-anchor="middle" font-size="18" font-weight="900" fill="${c}" font-family="Bagel Fat One,sans-serif" opacity=".85">LOVE</text>`,
    polaroid: () => `<rect x="10" y="6" width="80" height="90" fill="#fff" stroke="#2a1f3d" stroke-width="2"/><rect x="17" y="13" width="66" height="60" fill="#e6e0f5"/>`,
    stub: c => `<path d="M4 26h92v14a8 8 0 0 0 0 20v14H4V60a8 8 0 0 0 0-20z" fill="#fdf8ef" stroke="#2a1f3d" stroke-width="2"/><path d="M70 26v48" stroke="#2a1f3d" stroke-dasharray="3 3"/><rect x="74" y="30" width="18" height="40" fill="${c}"/><text x="38" y="54" text-anchor="middle" font-size="12" font-family="Silkscreen">ADMIT ONE</text>`,
    cd: () => `<circle cx="50" cy="50" r="44" fill="url(#cdg)" stroke="#2a1f3d" stroke-width="2"/><defs><linearGradient id="cdg" x1="0" x2="1"><stop offset="0" stop-color="#e6e6f0"/><stop offset=".3" stop-color="#bfe3ff"/><stop offset=".55" stop-color="#ffc4e6"/><stop offset=".8" stop-color="#fff7c9"/><stop offset="1" stop-color="#d9ffe0"/></linearGradient></defs><circle cx="50" cy="50" r="12" fill="#fff" stroke="#2a1f3d" stroke-width="2"/>`,
    phone: c => `<rect x="30" y="6" width="40" height="40" rx="8" fill="${c}" stroke="#2a1f3d" stroke-width="2.5"/><rect x="36" y="12" width="28" height="22" rx="3" fill="#cfe9ff" stroke="#2a1f3d" stroke-width="2"/><rect x="30" y="50" width="40" height="44" rx="8" fill="${c}" stroke="#2a1f3d" stroke-width="2.5"/>${[0, 1, 2].map(r => [0, 1, 2].map(k => `<rect x="${36 + k * 10}" y="${58 + r * 10}" width="7" height="6" rx="2" fill="#fff" stroke="#2a1f3d"/>`).join('')).join('')}`,
    lightstick: c => `<rect x="44" y="50" width="12" height="44" rx="5" fill="#fff" stroke="#2a1f3d" stroke-width="2.5"/><circle cx="50" cy="32" r="24" fill="${c}" opacity=".35"/><circle cx="50" cy="32" r="18" fill="${c}" stroke="#2a1f3d" stroke-width="2.5"/><path d="M50 22l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z" fill="#fff"/>`,
    banner: c => `<rect x="4" y="28" width="92" height="44" rx="4" fill="${c}" stroke="#2a1f3d" stroke-width="2.5"/><text x="50" y="58" text-anchor="middle" font-size="20" font-weight="900" fill="#fff" font-family="Bagel Fat One,Noto Sans TC" stroke="#2a1f3d" stroke-width=".8">I ♡ U</text>`,
    datelabel: c => `<path d="M8 30h76l10 20-10 20H8z" fill="#fff" stroke="#2a1f3d" stroke-width="2.5"/><circle cx="20" cy="50" r="4" fill="${c}"/><text x="54" y="57" text-anchor="middle" font-size="18" fill="#2a1f3d" font-family="VT323">D-DAY</text>`,
    pcframe: c => `<rect x="22" y="4" width="56" height="92" rx="6" fill="none" stroke="${c}" stroke-width="6"/><rect x="22" y="4" width="56" height="92" rx="6" fill="none" stroke="#2a1f3d" stroke-width="2"/><circle cx="30" cy="12" r="5" fill="#ffe14d" stroke="#2a1f3d"/><path d="M70 86l3 6 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z" fill="#ffe14d" stroke="#2a1f3d"/>`,
    sticker: c => `<path d="M50 6c22 0 44 18 44 44S72 94 50 94 6 76 6 50 28 6 50 6z" fill="${c}" opacity=".45" stroke="#fff" stroke-width="5"/><text x="50" y="58" text-anchor="middle" font-size="20" font-weight="900" fill="#fff" font-family="Bagel Fat One">cute!</text>`
  };
  A.STICKER_KEYS = Object.keys(S);
  const STK_GROUPS = [['手帳', ['tapeS', 'tapeD', 'tapeG', 'lace', 'paper', 'clip', 'polaroid', 'postage', 'inkstamp', 'stub', 'datelabel', 'pcframe']], ['可愛', ['heart', 'star', 'sparkle', 'flower', 'bow', 'butterfly', 'cloud', 'sticker', 'cd', 'phone']], ['應援', ['lightstick', 'banner', 'pcframe', 'heart', 'star']], ['季節限定', ['sakura', 'snow', 'maple', 'cloud']], ['債債貓', A.KITTY_STICKERS || []]];
  // 紙娃娃衣櫥：使用者提供的 Y2K 素材圖切出的單品（paperdoll/lib.json）
  const PD_CATS = [['people', '人物'], ['top', '上衣外套'], ['bottom', '下身'], ['shoes', '鞋子'], ['bag', '包包'], ['acc', '配件美妝'], ['tech', '3C 電器'], ['paper', '拼貼紙片'], ['cat', '黑貓']];
  let PD = null; A.pdLoad = () => PD ? Promise.resolve(PD) : fetch('pd/lib.json').then(r => r.ok ? r.json() : []).then(j => (PD = j)).catch(() => (PD = []));
  A.pdSrc = id => 'pd/' + encodeURIComponent(id) + '.webp';
  A.stickerHtml = s => s.k && String(s.k).startsWith('pd:') ? `<img src="${A.pdSrc(String(s.k).slice(3))}" alt="" style="width:100%;height:100%;object-fit:contain" draggable="false">` : s.k && String(s.k).startsWith('kitty:') ? `<img src="${A.kittyStickerSrc(s.k)}" alt="債債貓" style="width:100%;height:100%;object-fit:contain">` : s.asset ? `<img src="${A.blob(s.asset)}" alt="" style="width:100%;height:100%;object-fit:contain">` : `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${(S[s.k] || S.heart)(s.c || 'var(--ac)')}</svg>`;

  /* ---------- paper doll ---------- */
  const SKIN = ['#ffe3d0', '#f2c6a0', '#c98e64', '#8d5a3c'];
  const D = {
    hair: { 短髮: '', 鮑伯頭: 'bob', 長髮: 'long', 雙馬尾: 'twin', 丸子頭: 'buns' },
    face: { 微笑: 'smile', 眨眼: 'wink', 開心: 'happy', 驚喜: 'wow' },
    outfit: { 洋裝: 'dress', 帽T: 'hoodie', 演唱會服裝: 'stage', 制服: 'uniform', 應援T恤: 'tee' },
    shoes: { 球鞋: 'sneak', 長靴: 'boots', 厚底鞋: 'plat' },
    hat: { 無: '', 貝蕾帽: 'beret', 棒球帽: 'cap', 貓耳: 'ears', 皇冠: 'crown' },
    bag: { 無: '', 愛心包: 'heart', 星星包: 'star' },
    acc: { 無: '', 眼鏡: 'glasses', 星星髮夾: 'clips', 項鍊: 'neck' },
    hold: { 無: '', 應援手燈: 'stick', 手幅: 'banner', 小卡: 'card' }
  };
  const DOLL_LABEL = { hair: '髮型', face: '表情', outfit: '服裝', shoes: '鞋子', hat: '帽子', bag: '包包', acc: '配件', hold: '應援道具' };
  A.dollSvg = (p = {}, col = {}) => {
    const skin = SKIN[p.skin || 0], hc = col.hair || '#6b3f2a', oc = col.outfit || '#ff5fae', ink = '#2a1f3d', st = `stroke="${ink}" stroke-width="2"`;
    const back = { long: `<path d="M20 44c0 30 4 52 8 60h44c4-8 8-30 8-60z" fill="${hc}" ${st}/>`, bob: `<path d="M20 44c0 16 2 26 6 30h48c4-4 6-14 6-30z" fill="${hc}" ${st}/>`, twin: `<path d="M18 40c-14 10-14 40-4 56 6-14 8-30 8-44zM82 40c14 10 14 40 4 56-6-14-8-30-8-44z" fill="${hc}" ${st}/>`, buns: `<circle cx="27" cy="20" r="11" fill="${hc}" ${st}/><circle cx="73" cy="20" r="11" fill="${hc}" ${st}/>` }[p.hair] || '';
    const outfit = {
      dress: `<path d="M38 76h24l14 52H24z" fill="${oc}" ${st}/><path d="M38 76q12 8 24 0" fill="none" stroke="#fff" stroke-width="2"/>`,
      hoodie: `<rect x="34" y="74" width="32" height="40" rx="8" fill="${oc}" ${st}/><path d="M40 74q10 10 20 0" fill="none" ${st}/><rect x="40" y="98" width="20" height="9" rx="3" fill="none" ${st}/><rect x="38" y="112" width="24" height="18" fill="#5b7bd5" ${st}/>`,
      stage: `<path d="M34 74h32l4 40H30z" fill="${oc}" ${st}/><path d="M30 76l-6 4M70 76l6 4" stroke="#ffe14d" stroke-width="5"/><path d="M44 84l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1zM58 96l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" fill="#ffe14d"/><rect x="36" y="112" width="28" height="18" fill="#2a1f3d"/>`,
      uniform: `<rect x="34" y="74" width="32" height="30" rx="4" fill="#fff" ${st}/><path d="M34 74l16 14 16-14" fill="${oc}" ${st}/><path d="M32 104h36l6 22H26z" fill="${oc}" ${st}/>`,
      tee: `<path d="M34 74h32l8 10-6 4-2-4v30H34V84l-2 4-6-4z" fill="${oc}" ${st}/><text x="50" y="98" font-size="8" text-anchor="middle" fill="#fff" font-family="Silkscreen">LOVE</text><rect x="36" y="114" width="28" height="16" fill="#6f8fd8" ${st}/>`
    }[p.outfit || 'dress'];
    const shoes = { sneak: `<ellipse cx="40" cy="152" rx="9" ry="5" fill="#fff" ${st}/><ellipse cx="60" cy="152" rx="9" ry="5" fill="#fff" ${st}/>`, boots: `<rect x="33" y="136" width="13" height="20" rx="3" fill="${oc}" ${st}/><rect x="54" y="136" width="13" height="20" rx="3" fill="${oc}" ${st}/>`, plat: `<rect x="31" y="146" width="17" height="10" rx="2" fill="#ff9bd2" ${st}/><rect x="52" y="146" width="17" height="10" rx="2" fill="#ff9bd2" ${st}/>` }[p.shoes || 'sneak'];
    const eye = { smile: `<circle cx="40" cy="48" r="3.5" fill="${ink}"/><circle cx="60" cy="48" r="3.5" fill="${ink}"/><path d="M44 58q6 5 12 0" fill="none" ${st}/>`, wink: `<circle cx="40" cy="48" r="3.5" fill="${ink}"/><path d="M56 48q4-4 8 0" fill="none" ${st}/><path d="M44 58q6 6 12 0" fill="#ff7aa8" ${st}/>`, happy: `<path d="M36 49q4-5 8 0M56 49q4-5 8 0" fill="none" ${st}/><path d="M43 57q7 8 14 0z" fill="#ff7aa8" ${st}/>`, wow: `<circle cx="40" cy="48" r="4" fill="${ink}"/><circle cx="60" cy="48" r="4" fill="${ink}"/><ellipse cx="50" cy="60" rx="4" ry="5" fill="#ff7aa8" ${st}/>` }[p.face || 'smile'];
    const hat = { beret: `<ellipse cx="46" cy="22" rx="30" ry="10" fill="${oc}" ${st}/><circle cx="46" cy="11" r="3" fill="${oc}" ${st}/>`, cap: `<path d="M22 32q28-28 56 0z" fill="${oc}" ${st}/><path d="M70 30h16q2 4-4 6H70z" fill="${oc}" ${st}/>`, ears: `<path d="M24 26l4-22 16 14zM76 26l-4-22-16 14z" fill="${hc}" ${st}/><path d="M28 20l2-10 7 6zM72 20l-2-10-7 6z" fill="#ffc4e6"/>`, crown: `<path d="M32 22l4-16 8 10 6-12 6 12 8-10 4 16z" fill="#ffe14d" ${st}/>` }[p.hat] || '';
    const bag = { heart: `<path d="M20 126c-10-7-12-12-9-16 3-4 8-3 9 1 1-4 6-5 9-1 3 4 1 9-9 16z" fill="${oc}" ${st}/><path d="M16 110q4-20 12-30" fill="none" ${st}/>`, star: `<path d="M20 104l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#ffe14d" ${st}/><path d="M20 104q6-14 14-24" fill="none" ${st}/>` }[p.bag] || '';
    const acc = { glasses: `<circle cx="40" cy="48" r="7" fill="rgb(190 230 255/.4)" ${st}/><circle cx="60" cy="48" r="7" fill="rgb(190 230 255/.4)" ${st}/><path d="M47 48h6" ${st}/>`, clips: `<path d="M26 34l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" fill="#ffe14d" ${st}/><path d="M74 30l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" fill="#ff9bd2" ${st}/>`, neck: `<path d="M40 76q10 10 20 0" fill="none" stroke="#c0c0d0" stroke-width="2"/><path d="M50 84c-3-2-4-4-2-5 1-1 2 0 2 1 0-1 1-2 2-1 2 1 1 3-2 5z" fill="#ff5fae"/>` }[p.acc] || '';
    const hold = { stick: `<rect x="80" y="84" width="5" height="26" rx="2" fill="#fff" ${st}/><circle cx="82" cy="78" r="9" fill="${oc}" ${st}/><circle cx="82" cy="78" r="14" fill="${oc}" opacity=".3"/>`, banner: `<rect x="62" y="86" width="36" height="16" rx="2" fill="${oc}" ${st}/><text x="80" y="98" font-size="9" text-anchor="middle" fill="#fff" font-family="Bagel Fat One">♡ U</text>`, card: `<rect x="74" y="84" width="14" height="22" rx="2" fill="#fff" ${st}/><rect x="76" y="86" width="10" height="13" fill="${oc}" opacity=".6"/>` }[p.hold] || '';
    return `<svg viewBox="0 0 100 160" xmlns="http://www.w3.org/2000/svg">${back}
      <path d="M44 128v20M56 128v20" stroke="${skin}" stroke-width="8" stroke-linecap="round"/><path d="M34 80l-12 26M66 80l14 22" stroke="${skin}" stroke-width="7" stroke-linecap="round"/>
      ${outfit}${shoes}<rect x="45" y="66" width="10" height="10" fill="${skin}"/><circle cx="50" cy="45" r="27" fill="${skin}" ${st}/>
      <circle cx="34" cy="56" r="4" fill="#ffb3c8" opacity=".8"/><circle cx="66" cy="56" r="4" fill="#ffb3c8" opacity=".8"/>${eye}
      <path d="M23 42q2-26 27-26t27 26q-10-12-27-12-8 0-14 6-6-2-13 6z" fill="${hc}" ${st}/>${acc}${hat}${bag}${hold}</svg>`;
  };

  /* ---------- element rendering ---------- */
  const NAT = { ticket: [520, 240], stamp: [160, 160], item: [110, 170], tmi: [150, 230], song: [360, 140], spend: [260, 150], cover: [160, 160], dm: [300, 200] };
  const scaled = (el, html) => { const [nw, nh] = NAT[el.type]; return `<div style="width:${nw}px;height:${nh}px;transform:scale(${el.w / nw},${el.h / nh});transform-origin:0 0">${html}</div>`; };
  const ref = el => A.get(el.ref);
  A.elInner = (el, exporting) => {
    const c = el.c || A.gColor(A.cur());
    switch (el.type) {
      case 'image': { const im = `<img src="${A.blob(el.asset)}" alt="" style="${el.fit === 'contain' ? 'object-fit:contain' : ''}">`; return el.frame === 'polaroid' ? `<div class="cg-pol">${im}</div>` : el.frame === 'round' ? `<div style="border-radius:18px;overflow:hidden;border:4px solid #fff;box-shadow:0 3px 10px rgb(0 0 0/.2)">${im}</div>` : el.frame === 'tape' ? `<div style="position:relative;box-shadow:0 3px 10px rgb(0 0 0/.2)">${im}<div style="position:absolute;left:30%;top:-10px;width:40%;height:22px;background:${esc(c)};opacity:.6;transform:rotate(-4deg)"></div></div>` : im; }
      case 'video': return exporting || el.poster ? `<div class="cg-vid">${el.poster ? `<img src="${A.blob(el.poster)}" alt="">` : ''}<div class="pb">▶</div><span style="position:absolute;left:8px;bottom:6px;color:#fff;font-size:12px">影片</span></div>` : `<div class="cg-vid"><video src="${A.blob(el.asset)}" playsinline preload="metadata" controls></video></div>`;
      case 'text': return `<div class="cg-txt" style="font-family:${{ hand: 'var(--hand)', bub: 'var(--bub)', pix: 'var(--pix)', sans: 'Noto Sans TC' }[el.font || 'hand']};font-size:${+el.size || 24}px;color:${esc(el.color || '#2a1f3d')};${el.bg ? `background:${esc(el.bg)};padding:6px 10px;border-radius:6px;` : ''}">${esc(el.text || '')}</div>`;
      case 'sticker': return A.stickerHtml({ k: el.k, asset: el.asset, c });
      case 'doll': return A.dollSvg(el.parts, el.colors);
      case 'ticket': { const t = ref(el); return t ? scaled(el, A.ticketHtml(t).replace('data-act="showTicket"', '')) : missing(); }
      case 'stamp': { const p = ref(el); return p ? A.stampSvg(p, el.w) : missing(); }
      case 'item': { const i = ref(el); return i ? scaled(el, `<div class="pc" style="width:110px;height:170px;cursor:default">${i.front ? `<img src="${A.blob(i.front)}" alt="">` : `<div class="ph">${esc(i.name)}</div>`}<div class="nm">${esc(i.name)}</div></div>`) : missing(); }
      case 'tmi': { const t = ref(el); return t ? scaled(el, `<div class="mini" style="width:150px;height:230px;cursor:default;background:#fff;color:#2a1f3d"><b>${esc(A.get(t.memberId)?.name || A.gName(t.groupId))}</b><p>${esc(t.content)}</p><small class="src">${esc(t.sourceName || '')}</small></div>`) : missing(); }
      case 'song': { const w = ref(el); return w ? scaled(el, A.songCardHtml(w, true)) : missing(); }
      case 'cover': { const s = ref(el); return s && s.cover ? `<img src="${A.blob(s.cover)}" alt="" style="border:2px solid #2a1f3d">` : missing('封面'); }
      case 'spend': { const ym = el.ym || A.ym(A.today()), rows = A.all('expense').filter(e => A.isSpent(e) && A.ym(e.date) === ym && (!el.g || e.groupId === el.g)), tot = rows.reduce((s, e) => s + A.expTWD(e), 0); return scaled(el, `<div style="width:260px;height:150px;background:#fff;border:2px solid #2a1f3d;border-radius:8px;padding:12px;color:#2a1f3d;font-family:Noto Sans TC"><div style="font:400 12px Silkscreen">${esc(ym)} 儲蓄摘要</div><div style="font:400 40px VT323">${A.money(tot)}</div><div style="font-size:12px">${rows.length} 筆・最多：${esc(rows.sort((a, b) => A.expTWD(b) - A.expTWD(a))[0]?.title || '—')}</div></div>`); }
      case 'dm': { const d = ref(el); return d ? scaled(el, `<div style="width:300px;height:200px;background:#fff;border:2px solid #2a1f3d;border-radius:10px 10px 10px 2px;padding:12px;color:#2a1f3d;overflow:hidden;font-family:Noto Sans TC"><div style="font:400 12px Silkscreen">DM ${esc(d.date || '')}</div><b>${esc(A.get(d.memberId)?.name || '')}</b><p style="font-size:13px;margin:4px 0;font-family:var(--hand)">${esc((d.summary?.topics || []).join('、') || d.summary?.shared || '')}</p></div>`) : missing(); }
      default: return missing();
    }
  };
  const missing = (w = '資料') => `<div style="display:grid;place-items:center;border:2px dashed #b9a9e6;color:#7a6c93;font-size:12px">${w}已刪除</div>`;
  const elHtml = (el, sel, exporting, view) => `<div class="cg-el${sel ? ' sel' : ''}${el.lock ? ' lock' : ''}" data-eid="${esc(el.id)}" style="left:${+el.x}px;top:${+el.y}px;width:${+el.w}px;height:${+el.h}px;transform:rotate(${+el.rot || 0}deg);opacity:${el.op ?? 1};z-index:${+el.z || 1}${view && el.type === 'video' ? ';pointer-events:auto' : ''}">${A.elInner(el, exporting)}</div>`;
  A.pageHtml = (pg, opts = {}) => { const [w, h] = SIZE[pg.o || 'p']; return `<div class="cg-page" style="width:${w}px;height:${h}px;${pg.bgColor ? `background-color:${esc(pg.bgColor)};` : ''}${pg.bg ? `background-image:url('${A.blob(pg.bg)}');` : ''}${opts.scale ? `transform:scale(${opts.scale})` : ''}">${[...(pg.els || [])].sort((a, b) => (a.z || 0) - (b.z || 0)).map(el => elHtml(el, opts.sel && opts.sel.has(el.id), opts.exporting, opts.view)).join('')}</div>`; };

  /* ---------- default element sizes ---------- */
  const DEF = { image: [240, 240], video: [280, 180], text: [260, 90], sticker: [110, 110], doll: [150, 240], ticket: [520, 240], stamp: [150, 150], item: [110, 170], tmi: [150, 230], song: [360, 140], spend: [260, 150], cover: [160, 160], dm: [300, 200] };
  const mk = (type, extra = {}, pg) => { const [w, h] = DEF[type]; const [pw, ph] = SIZE[pg?.o || 'p']; const z = Math.max(0, ...((pg?.els) || []).map(e => e.z || 0)) + 1; return { id: A.rid('el'), type, x: Math.round((pw - w) / 2 + (Math.random() * 60 - 30)), y: Math.round((ph - h) / 2 + (Math.random() * 60 - 30)), w, h, rot: 0, op: 1, z, ...extra }; };
  A.newCollageFrom = async ({ title, date, groupId, add = [] }) => {
    const pg = { o: 'p', bgColor: '#fffaf3', els: [] };
    pg.els.push({ ...mk('text', { text: title || '追星日記', font: 'bub', size: 34, color: '#ff5fae' }, pg), x: 40, y: 40, w: 520, h: 70 });
    add.forEach((a, i) => { const e = mk(a.type, { ref: a.ref }, pg); e.x = 40 + (i % 2) * 150; e.y = 140 + i * 120; pg.els.push(e); });
    pg.els.push({ ...mk('sticker', { k: 'sparkle' }, pg), x: 480, y: 700, w: 80, h: 80 });
    const d = await A.save({ kind: 'diary', title: title || '追星日記', date: date || A.today(), groupId: groupId || (A.cur() !== 'all' ? A.cur() : ''), pages: [pg], draft: true });
    A.openEditor(d.id);
  };

  /* ---------- editor ---------- */
  let E = null; // {id, doc, pg, sel:Set, hist:[], fut:[], scale}
  const cur = () => E.doc.pages[E.pg];
  const snap = () => { E.hist.push(JSON.stringify(E.doc.pages)); if (E.hist.length > 60) E.hist.shift(); E.fut = []; };
  let saveT = 0;
  const dirty = () => { E.state = '儲存中…'; stateTxt(); clearTimeout(saveT); saveT = setTimeout(persist, 1200); };
  const persist = async () => { const e0 = E; if (!e0) return; clearTimeout(saveT); const d = A.get(e0.id); if (!d) return; try { await A.save({ ...d, ...e0.meta, pages: e0.doc.pages, kind: 'diary' }, e0.id); e0.state = e0.meta.draft ? '草稿已自動儲存' : '已自動儲存'; } catch (e) { e0.state = '儲存失敗'; } if (E === e0) stateTxt(); };
  const stateTxt = () => { const s = $('#cgState'); if (s) s.textContent = E.state || ''; };

  A.openEditor = id => {
    const d = A.get(id); if (!d) return;
    if (d.private && !A.session.diaryUnlocked) return A.actions.unlockDiary();
    const pages = JSON.parse(JSON.stringify(d.pages && d.pages.length ? d.pages : legacyPages(d)));
    E = { id, doc: { pages }, meta: { title: d.title, date: d.date, draft: d.draft ?? false, private: !!d.private }, pg: 0, sel: new Set(), hist: [], fut: [], tab: 'stk', multi: false, state: d.pages ? '已儲存' : '已從舊版日記轉換，編輯後會自動儲存' };
    const ov = A.sheet('拼貼日記編輯器', `<div class="row" style="margin-bottom:10px"><input id="cgTitle" class="btn" style="flex:1 1 180px;font-weight:700;justify-content:flex-start" value="${esc(d.title || '')}" aria-label="日記標題"><input id="cgDate" type="date" class="btn" value="${esc(d.date || A.today())}" aria-label="日期">
      <button class="btn sm" data-c="undo" title="復原 Ctrl+Z">↶ 復原</button><button class="btn sm" data-c="redo" title="重做 Ctrl+Y">↷ 重做</button><button class="btn sm" data-c="meta">日記資訊</button><button class="btn sm" data-c="png">匯出圖片</button><button class="btn pri sm" data-c="done">完成</button></div>
      <div class="row small" style="margin-bottom:8px"><span id="cgPages" class="row" style="gap:4px"></span><button class="btn sm" data-c="addpage">＋ 頁</button><button class="btn sm" data-c="orient">直式／橫式</button><button class="btn sm" data-c="delpage">刪除此頁</button><label class="chk" style="min-height:0"><input type="checkbox" id="cgDraft"${E.meta.draft ? ' checked' : ''}> 草稿</label><label class="chk" style="min-height:0"><input type="checkbox" id="cgPriv"${E.meta.private ? ' checked' : ''}> 私人鎖定</label><label class="chk" style="min-height:0"><input type="checkbox" id="cgMulti"> 多選</label><span class="spacer"></span><span id="cgState" class="muted"></span></div>
      <div class="cg-wrap"><div><div class="cg-stage" id="cgStage"></div></div><div class="cg-tools" id="cgTools"></div></div>`, { onClose: () => { persist(); E = null; A.render(); } });
    ov.querySelector('.sheet').classList.add('wide');
    ov.addEventListener('click', onCmd);
    ov.querySelector('#cgTitle').addEventListener('input', e => { E.meta.title = e.target.value; dirty(); });
    ov.querySelector('#cgDate').addEventListener('change', e => { E.meta.date = e.target.value; dirty(); });
    ov.querySelector('#cgDraft').addEventListener('change', e => { E.meta.draft = e.target.checked; dirty(); });
    ov.querySelector('#cgPriv').addEventListener('change', e => { E.meta.private = e.target.checked; dirty(); if (e.target.checked && !A.settings().pinHash) setTimeout(A.actions.setPin, 300); });
    ov.querySelector('#cgMulti').addEventListener('change', e => { E.multi = e.target.checked; });
    ov.addEventListener('keydown', e => { if (e.target.matches('input,textarea,select')) return; if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); } if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); } if (e.key === 'Delete' || e.key === 'Backspace') { if (E.sel.size) { e.preventDefault(); act('del'); } } });
    E.ov = ov; drawAll(); stateTxt();
    new ResizeObserver(() => E && drawStage()).observe(ov.querySelector('#cgStage'));
  };
  A.actions.editDiary = (id, t) => { if (typeof id === 'string' && A.get(id)) return A.openEditor(id); A.newCollageFrom({ title: '', date: t?.dataset?.day || A.today() }); };
  A.editors.diary = id => A.actions.editDiary(id);
  const legacyPages = d => { const pg = { o: 'p', bgColor: '#fffaf3', els: [] }; let y = 30; pg.els.push({ ...mk('text', { text: d.title || '', font: 'bub', size: 32, color: '#ff5fae' }, pg), x: 30, y, w: 540, h: 60 }); y += 80;
    if (d.body) { pg.els.push({ ...mk('text', { text: d.body, font: d.font === 'normal' ? 'sans' : 'hand', size: 20 }, pg), x: 30, y, w: 540, h: 220 }); y += 240; }
    (d.media || []).slice(0, 6).forEach((m, i) => pg.els.push({ ...mk(m.type === 'video' ? 'video' : 'image', { asset: m.id, frame: 'polaroid' }, pg), x: 40 + (i % 2) * 270, y: y + Math.floor(i / 2) * 200, w: 240, h: 200, rot: i % 2 ? 3 : -3 }));
    (d.stickers || []).forEach(s => pg.els.push({ ...mk('text', { text: s.txt || '♡', font: 'hand', size: 26, color: '#ff5fae' }, pg), x: s.x / 100 * 600, y: s.y / 100 * 850, w: 120, h: 50 }));
    return [pg]; };

  function drawAll() { drawPages(); drawStage(); drawTools(); }
  function drawPages() { $('#cgPages').innerHTML = E.doc.pages.map((p, i) => `<button class="btn sm${i === E.pg ? ' pri' : ''}" data-c="page" data-i="${i}">${i + 1}</button>`).join('') + (E.doc.pages.length > 1 ? `<button class="btn sm" data-c="pmove" data-d="-1" aria-label="此頁往前">‹</button><button class="btn sm" data-c="pmove" data-d="1" aria-label="此頁往後">›</button>` : ''); }
  function drawStage() {
    const st = $('#cgStage'); if (!st) return; const pg = cur(), [w, h] = SIZE[pg.o || 'p'];
    E.scale = st.clientWidth / w; st.style.height = (h * E.scale) + 'px';
    st.innerHTML = A.pageHtml(pg, { scale: E.scale, sel: E.sel });
    const one = E.sel.size === 1 && pg.els.find(e => E.sel.has(e.id));
    if (one && !one.lock) { const el = st.querySelector(`[data-eid="${CSS.escape(one.id)}"]`), hs = 22 / E.scale; el.insertAdjacentHTML('beforeend', `<span class="cg-h rot" data-h="rot" style="width:${hs}px;height:${hs}px;left:calc(50% - ${hs / 2}px);top:${-hs * 1.8}px;pointer-events:auto" title="旋轉"></span><span class="cg-h sc" data-h="sc" style="width:${hs}px;height:${hs}px;right:${-hs / 2}px;bottom:${-hs / 2}px;pointer-events:auto" title="縮放"></span>`); }
    pg.els.filter(e => E.sel.has(e.id) && e.grp).forEach(e => st.querySelector(`[data-eid="${CSS.escape(e.id)}"]`)?.classList.add('grp'));
    bindStage(st);
  }
  const P2 = (st, e) => { const r = st.getBoundingClientRect(); return [(e.clientX - r.left) / E.scale, (e.clientY - r.top) / E.scale]; };
  function bindStage(st) {
    st.onpointerdown = e => {
      const h = e.target.closest('[data-h]'), node = e.target.closest('[data-eid]');
      if (!node) { E.sel.clear(); drawStage(); drawTools(); return; }
      const el = cur().els.find(x => x.id === node.dataset.eid); if (!el) return;
      if (!h) {
        const ids = el.grp ? cur().els.filter(x => x.grp === el.grp).map(x => x.id) : [el.id];
        if (E.multi || e.shiftKey) ids.forEach(i => E.sel.has(i) && E.sel.size > 1 ? E.sel.delete(i) : E.sel.add(i)); else if (!E.sel.has(el.id)) { E.sel = new Set(ids); }
      }
      const [px, py] = P2(st, e), moving = cur().els.filter(x => E.sel.has(x.id) && !x.lock), start = moving.map(x => ({ x: x.x, y: x.y, w: x.w, h: x.h, rot: x.rot || 0 }));
      const cx = el.x + el.w / 2, cy = el.y + el.h / 2, a0 = Math.atan2(py - cy, px - cx), d0 = Math.hypot(px - cx, py - cy);
      let changed = false; st.setPointerCapture(e.pointerId);
      drawStage(); drawTools();
      st.onpointermove = ev => {
        const [qx, qy] = P2(st, ev); if (!changed && Math.hypot(qx - px, qy - py) < 2) return; if (!changed) { snap(); changed = true; }
        if (h && h.dataset.h === 'rot' && !el.lock) { el.rot = Math.round((start[0].rot + (Math.atan2(qy - cy, qx - cx) - a0) * 180 / Math.PI) % 360); }
        else if (h && !el.lock) { const k = Math.max(.15, Math.hypot(qx - cx, qy - cy) / d0), s0 = start[moving.indexOf(el)] || start[0]; el.w = Math.round(s0.w * k); el.h = Math.round(s0.h * k); el.x = Math.round(cx - el.w / 2); el.y = Math.round(cy - el.h / 2); }
        else moving.forEach((x, i) => { x.x = Math.round(start[i].x + qx - px); x.y = Math.round(start[i].y + qy - py); });
        const nodes = moving.length ? moving : [el]; nodes.forEach(x => { const n = st.querySelector(`[data-eid="${CSS.escape(x.id)}"]`); if (n) Object.assign(n.style, { left: x.x + 'px', top: x.y + 'px', width: x.w + 'px', height: x.h + 'px', transform: `rotate(${x.rot || 0}deg)` }); });
      };
      st.onpointerup = () => { st.onpointermove = null; st.onpointerup = null; if (changed) { dirty(); drawStage(); } };
    };
  }

  function drawTools() {
    const box = $('#cgTools'); if (!box) return;
    const tabs = [['stk', '素材'], ['pd', '紙娃娃衣櫥'], ['doll', '紙娃娃'], ['add', '加入'], ['mine', '我的素材'], ['bg', '背景']];
    const sel = cur().els.filter(e => E.sel.has(e.id));
    let body = '';
    if (E.tab === 'stk') body = STK_GROUPS.map(([g, ks]) => `<b class="small">${g}</b><div class="cg-lib" style="margin:6px 0 12px">${ks.map(k => `<button data-c="stk" data-k="${k}" aria-label="加入貼紙">${A.stickerHtml({ k, c: A.gColor(A.cur()) })}</button>`).join('')}</div>`).join('') + `<b class="small">文字</b><div class="row" style="margin-top:6px"><button class="btn sm" data-c="text" data-f="hand">手寫文字</button><button class="btn sm" data-c="text" data-f="bub">泡泡字</button><button class="btn sm" data-c="text" data-f="pix">像素字</button><button class="btn sm" data-c="text" data-f="date">日期標籤</button></div>`;
    if (E.tab === 'pd') {
      if (!PD) { body = '<p class="muted small">正在載入衣櫥…</p>'; A.pdLoad().then(() => E.tab === 'pd' && drawTools()); }
      else if (!PD.length) body = '<p class="muted small">衣櫥素材載入失敗，請重新整理再試一次。</p>';
      else { const pc = E.pdCat || 'people', list = PD.filter(x => x.c === pc);
        body = `<div class="chips" style="margin-bottom:8px">${PD_CATS.map(([k, l]) => `<label><input type="radio" name="pdc" data-c="pdcat" data-v="${k}"${k === pc ? ' checked' : ''}>${l}<span class="muted">${PD.filter(x => x.c === k).length}</span></label>`).join('')}</div>
          <p class="muted small" style="margin:0 0 8px">點一下放進日記，可拖曳、縮放、旋轉疊在人物身上。</p><div class="cg-lib pdlib">${list.map(x => `<button data-c="pdadd" data-k="${esc(x.id)}" data-w="${x.w}" data-h="${x.h}" aria-label="加入${esc(PD_CATS.find(c => c[0] === x.c)[1])}素材">${A.stickerHtml({ k: 'pd:' + x.id })}</button>`).join('')}</div>`; }
    }
    if (E.tab === 'doll') { const d = E.doll ||= { parts: { skin: 0, hair: 'twin', face: 'smile', outfit: 'stage', shoes: 'plat', hat: '', bag: 'heart', acc: 'clips', hold: 'stick' }, colors: { hair: '#6b3f2a', outfit: A.gColor(A.cur()) } };
      body = `<div style="width:120px;margin:0 auto">${A.dollSvg(d.parts, d.colors)}</div><div class="row small" style="justify-content:center">${SKIN.map((c, i) => `<button class="btn sm" data-c="dskin" data-i="${i}" style="background:${c};width:36px;padding:0" aria-label="膚色 ${i + 1}">${d.parts.skin === i ? '✓' : ''}</button>`).join('')}<label>髮色 <input type="color" data-c2="hair" value="${esc(d.colors.hair)}"></label><label>服裝色 <input type="color" data-c2="outfit" value="${esc(d.colors.outfit)}"></label></div>
        ${Object.entries(D).map(([part, opts]) => `<b class="small">${DOLL_LABEL[part]}</b><div class="dollpick" style="margin:4px 0 10px">${Object.entries(opts).map(([lab, v]) => `<button data-c="dpart" data-p="${part}" data-v="${v}" class="${(d.parts[part] || '') === v ? 'on' : ''}" title="${lab}"><span class="small">${lab}</span></button>`).join('')}</div>`).join('')}
        <button class="btn pri" data-c="dadd" style="width:100%">${sel.length === 1 && sel[0].type === 'doll' ? '套用到選取的紙娃娃' : '把紙娃娃放進日記'}</button>`; }
    if (E.tab === 'add') {
      const ts = A.all('ticket'), ps = A.all('passport'), its = A.all('item').slice(-30).reverse(), tm = A.all('tmi').filter(t => t.unlockedAt), ws = A.all('weekly').sort((a, b) => (b.week || '').localeCompare(a.week || '')), songs = A.all('song').filter(s => s.cover), dms = A.all('dmday').filter(x => x.summary);
      const pick = (lab, type, arr, name) => `<label class="fld"><span>${lab}</span><select data-c3="${type}"><option value="">選擇…（${arr.length}）</option>${arr.map(x => `<option value="${esc(x.id)}">${esc(name(x))}</option>`).join('')}</select></label>`;
      body = `<div class="list"><label class="btn" style="width:100%">上傳照片或影片<input type="file" accept="image/*,video/mp4,video/webm,video/quicktime" multiple hidden data-c4="up"></label>
        ${pick('虛擬票根', 'ticket', ts, x => x.concert)}${pick('追星護照印章', 'stamp', ps, x => x.title)}${pick('收藏圖鑑商品照片', 'item', its, x => x.name)}${pick('每日 TMI 卡片', 'tmi', tm, x => (A.get(x.memberId)?.name || '') + '：' + x.content.slice(0, 16))}${pick('每週最愛歌曲卡片', 'song', ws, x => x.week + ' ' + A.songTitle(x))}${pick('音樂作品封面', 'cover', songs, x => x.title)}${pick('DM 每日摘要', 'dm', dms, x => x.date + ' ' + (A.get(x.memberId)?.name || ''))}
        <button class="btn" data-c="spend">加入本月儲蓄摘要</button></div>`;
    }
    if (E.tab === 'mine') {
      const q = (E.mq || '').toLowerCase(), cat = E.mc || '';
      const as = A.all('asset').filter(a => (!cat || a.cat === cat) && (!q || [a.name, ...(a.tags || [])].join(' ').toLowerCase().includes(q))).sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0));
      body = `<div class="row"><input class="btn" style="flex:1;justify-content:flex-start" placeholder="搜尋素材" value="${esc(E.mq || '')}" data-c5="q" aria-label="搜尋素材"><select class="btn" data-c5="c" aria-label="分類"><option value="">全部</option>${Object.entries(ACAT).map(([k, l]) => `<option value="${k}"${cat === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
        <button class="btn sm" data-c="upasset" style="margin:8px 0;width:100%">＋ 上傳素材（可裁切、去背）</button>
        ${as.length ? `<div class="cg-lib">${as.map(a => `<div style="position:relative"><button data-c="useasset" data-id="${esc(a.id)}" title="${esc(a.name || '')}" style="width:100%;background:repeating-conic-gradient(#eee 0 25%,#fff 0 50%) 0 0/12px 12px"><img src="${A.blob(a.assetId)}" alt=""></button><button class="link small" data-c="favasset" data-id="${esc(a.id)}" style="position:absolute;top:-6px;right:0;padding:0" aria-label="收藏">${a.fav ? '★' : '☆'}</button></div>`).join('')}</div>` : '<p class="muted small">還沒有素材。可上傳透明背景 PNG、自製貼紙、紙娃娃配件或手帳背景。</p>'}
        ${as.length ? '<p class="muted small">背景類素材點選後會設為此頁背景。長按或右鍵可管理素材，或到「我的 › 資料管理」。</p>' : ''}`;
    }
    if (E.tab === 'bg') body = `<label class="fld"><span>背景顏色</span><input type="color" data-c6="bgColor" value="${esc(cur().bgColor || '#fffaf3')}"></label><div class="row" style="margin:8px 0">${['#fffaf3', '#fff0f8', '#eef6ff', '#f3ffef', '#2a1f3d', '#fbf3dc'].map(c => `<button class="btn sm" data-c="bgc" data-v="${c}" style="background:${c};width:40px;padding:0" aria-label="背景色 ${c}"></button>`).join('')}</div>
      <label class="btn" style="width:100%">上傳背景圖片<input type="file" accept="image/*" hidden data-c4="bg"></label>${A.all('asset').filter(a => a.cat === 'bg').length ? `<div class="cg-lib" style="margin-top:8px">${A.all('asset').filter(a => a.cat === 'bg').map(a => `<button data-c="bgasset" data-v="${esc(a.assetId)}"><img src="${A.blob(a.assetId)}" alt=""></button>`).join('')}</div>` : ''}${cur().bg ? '<button class="btn sm dan" data-c="bgclear" style="margin-top:8px">移除背景圖</button>' : ''}`;
    // properties of the selection
    let props = '';
    if (sel.length) {
      const o = sel[0];
      props = A.win(sel.length > 1 ? `已選取 ${sel.length} 個素材` : '素材屬性', `<label class="fld"><span>透明度 ${Math.round((o.op ?? 1) * 100)}%</span><input type="range" min="10" max="100" value="${Math.round((o.op ?? 1) * 100)}" data-c7="op"></label>
        <label class="fld"><span>旋轉 ${o.rot || 0}°</span><input type="range" min="-180" max="180" value="${o.rot || 0}" data-c7="rot"></label>
        <div class="cg-props" style="margin-top:8px"><button class="btn" data-c="front">移到最上層</button><button class="btn" data-c="up">上移一層</button><button class="btn" data-c="down">下移一層</button><button class="btn" data-c="back">移到最下層</button><button class="btn" data-c="dup">複製</button><button class="btn" data-c="lock">${o.lock ? '解除鎖定' : '鎖定位置'}</button>
          ${sel.length > 1 ? '<button class="btn" data-c="group">群組</button><button class="btn" data-c="al" data-v="l">靠左對齊</button><button class="btn" data-c="al" data-v="c">置中對齊</button><button class="btn" data-c="al" data-v="t">靠上對齊</button><button class="btn" data-c="al" data-v="row">平均排列</button>' : ''}${o.grp ? '<button class="btn" data-c="ungroup">取消群組</button>' : ''}<button class="btn" data-c="bigger">放大</button><button class="btn" data-c="smaller">縮小</button><button class="btn dan" data-c="del">刪除</button></div>
        ${sel.length === 1 && o.type === 'text' ? `<label class="fld" style="margin-top:8px"><span>文字內容</span><textarea data-c8="text">${esc(o.text || '')}</textarea></label><div class="row"><select class="btn" data-c8="font" aria-label="字體">${[['hand', '手寫風'], ['bub', '泡泡字'], ['pix', '像素字'], ['sans', '一般']].map(([v, l]) => `<option value="${v}"${o.font === v ? ' selected' : ''}>${l}</option>`).join('')}</select><input type="number" class="btn" style="width:80px" data-c8="size" value="${+o.size || 24}" aria-label="字級"><input type="color" data-c8="color" value="${esc(o.color || '#2a1f3d')}" aria-label="文字顏色"><label class="small"><input type="checkbox" data-c8="bgOn"${o.bg ? ' checked' : ''}> 底色</label></div>` : ''}
        ${sel.length === 1 && o.type === 'image' ? `<div class="row" style="margin-top:8px"><select class="btn" data-c8="frame" aria-label="相框">${[['', '無相框'], ['polaroid', '拍立得'], ['round', '圓角白邊'], ['tape', '膠帶黏貼']].map(([v, l]) => `<option value="${v}"${(o.frame || '') === v ? ' selected' : ''}>${l}</option>`).join('')}</select><button class="btn sm" data-c="crop">裁切／去背</button><button class="btn sm" data-c="savemine">存到我的素材</button></div>` : ''}
        ${sel.length === 1 && o.type === 'sticker' && !o.asset ? `<label class="fld" style="margin-top:8px"><span>貼紙顏色</span><input type="color" data-c8="c" value="${esc(o.c || A.gColor(A.cur()))}"></label><div class="row">${A.members(A.cur()).slice(0, 8).map(m => `<button class="btn sm" data-c="setc" data-v="${esc(m.color || '')}" style="background:${esc(m.color || '')};color:#fff">${esc(m.name)}</button>`).join('')}</div>` : ''}
        ${sel.length === 1 && o.type === 'doll' ? '<p class="small muted">到「紙娃娃」分頁換裝後按「套用」。</p>' : ''}`);
    }
    box.innerHTML = `<div class="seg">${tabs.map(([k, l]) => `<button data-c="tab" data-v="${k}" class="${E.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>${A.win('素材庫', body)}${props}`;
    if (E.tab === 'doll' && sel.length === 1 && sel[0].type === 'doll' && !E._dollLoaded) { E.doll = { parts: { ...sel[0].parts }, colors: { ...sel[0].colors } }; E._dollLoaded = sel[0].id; drawTools(); }
    bindTools(box);
  }
  const ACAT = { sticker: '貼紙', doll: '紙娃娃素材', bg: '手帳背景', photo: '照片' };

  function bindTools(box) {
    box.oninput = e => {
      const t = e.target, sel = cur().els.filter(x => E.sel.has(x.id));
      if (t.dataset.c7) { if (!E._sl) { snap(); E._sl = 1; } sel.forEach(x => x[t.dataset.c7] = t.dataset.c7 === 'op' ? t.value / 100 : +t.value); t.previousElementSibling.textContent = t.dataset.c7 === 'op' ? `透明度 ${t.value}%` : `旋轉 ${t.value}°`; drawStage(); dirty(); }
      if (t.dataset.c8 === 'text') { if (!E._tx) { snap(); E._tx = 1; } sel[0].text = t.value; drawStage(); dirty(); }
      if (t.dataset.c5 === 'q') { E.mq = t.value; clearTimeout(E._qt); E._qt = setTimeout(() => { drawTools(); const i = box.querySelector('[data-c5=q]'); i && (i.focus(), i.setSelectionRange(i.value.length, i.value.length)); }, 300); }
      if (t.dataset.c2) { E.doll.colors[t.dataset.c2] = t.value; }
    };
    box.onchange = async e => {
      const t = e.target, sel = cur().els.filter(x => E.sel.has(x.id)); E._sl = E._tx = 0;
      if (t.dataset.c8 && t.dataset.c8 !== 'text') { snap(); const k = t.dataset.c8; sel.forEach(x => { if (k === 'bgOn') x.bg = t.checked ? '#ffffffcc' : ''; else x[k] = k === 'size' ? +t.value : t.value; }); drawStage(); dirty(); }
      if (t.dataset.c5 === 'c') { E.mc = t.value; drawTools(); }
      if (t.dataset.c2) drawTools();
      if (t.dataset.c6) { snap(); cur().bgColor = t.value; drawStage(); dirty(); }
      if (t.dataset.c3 && t.value) { snap(); const el = mk(t.dataset.c3, { ref: t.value }, cur()); cur().els.push(el); E.sel = new Set([el.id]); t.value = ''; drawStage(); drawTools(); dirty(); }
      if (t.dataset.c4) {
        const files = [...t.files]; t.value = ''; if (!A.canUpload()) return A.toast('此檢視無法上傳檔案');
        A.toast('上傳中…');
        for (const f of files) { try { const r = await A.upload(f); snap(); if (t.dataset.c4 === 'bg') { cur().bg = r.id; } else { const el = mk(r.type === 'video' ? 'video' : 'image', { asset: r.id, frame: r.type === 'video' ? '' : 'polaroid' }, cur()); if (r.type === 'video') el.poster = await videoPoster(f); cur().els.push(el); A.kittyReact && A.kittyReact(r.type === 'video' ? 'video' : 'camera'); E.sel = new Set([el.id]); } } catch (err) { A.toast('上傳失敗：' + (err.message || '')); } }
        drawStage(); drawTools(); dirty();
      }
    };
  }
  // a still frame for exports (a static image cannot play video)
  const videoPoster = file => new Promise(res => { try { const v = document.createElement('video'), u = URL.createObjectURL(file); v.muted = true; v.playsInline = true; v.src = u; v.onloadeddata = () => { v.currentTime = Math.min(1, v.duration / 3 || 0); }; v.onseeked = async () => { const c = document.createElement('canvas'); c.width = Math.min(640, v.videoWidth); c.height = Math.round(c.width * v.videoHeight / v.videoWidth); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(async b => { try { res((await A.assets.upload(b)).id); } catch (e) { res(''); } }, 'image/jpeg', .85); }; v.onerror = () => res(''); setTimeout(() => res(''), 8000); } catch (e) { res(''); } });

  const undo = () => { if (!E.hist.length) return; E.fut.push(JSON.stringify(E.doc.pages)); E.doc.pages = JSON.parse(E.hist.pop()); E.pg = Math.min(E.pg, E.doc.pages.length - 1); E.sel.clear(); drawAll(); dirty(); };
  const redo = () => { if (!E.fut.length) return; E.hist.push(JSON.stringify(E.doc.pages)); E.doc.pages = JSON.parse(E.fut.pop()); E.sel.clear(); drawAll(); dirty(); };
  function act(c, b) {
    const pg = cur(), sel = pg.els.filter(x => E.sel.has(x.id)), zs = pg.els.map(x => x.z || 0), mx = Math.max(0, ...zs), mn = Math.min(0, ...zs);
    snap();
    if (c === 'del') { pg.els = pg.els.filter(x => !E.sel.has(x.id)); E.sel.clear(); }
    if (c === 'front') sel.forEach((x, i) => x.z = mx + 1 + i);
    if (c === 'back') sel.forEach((x, i) => x.z = mn - 1 - i);
    if (c === 'up') sel.forEach(x => { const above = pg.els.filter(y => (y.z || 0) > (x.z || 0)).sort((a, b) => a.z - b.z)[0]; if (above) [x.z, above.z] = [above.z, x.z]; });
    if (c === 'down') sel.forEach(x => { const below = pg.els.filter(y => (y.z || 0) < (x.z || 0)).sort((a, b) => b.z - a.z)[0]; if (below) [x.z, below.z] = [below.z, x.z]; });
    if (c === 'dup') { const g = sel.some(x => x.grp) ? A.rid('g') : ''; const copies = sel.map((x, i) => ({ ...JSON.parse(JSON.stringify(x)), id: A.rid('el'), x: x.x + 20, y: x.y + 20, z: mx + 1 + i, lock: false, grp: x.grp ? g : '' })); pg.els.push(...copies); E.sel = new Set(copies.map(x => x.id)); }
    if (c === 'lock') { const v = !sel[0].lock; sel.forEach(x => x.lock = v); }
    if (c === 'group') { const g = A.rid('g'); sel.forEach(x => x.grp = g); }
    if (c === 'ungroup') sel.forEach(x => x.grp = '');
    if (c === 'bigger' || c === 'smaller') { const k = c === 'bigger' ? 1.15 : 1 / 1.15; sel.forEach(x => { const cx = x.x + x.w / 2, cy = x.y + x.h / 2; x.w = Math.round(x.w * k); x.h = Math.round(x.h * k); x.x = Math.round(cx - x.w / 2); x.y = Math.round(cy - x.h / 2); }); }
    if (c === 'al') { const v = b.dataset.v; if (v === 'l') { const m = Math.min(...sel.map(x => x.x)); sel.forEach(x => x.x = m); } if (v === 't') { const m = Math.min(...sel.map(x => x.y)); sel.forEach(x => x.y = m); } if (v === 'c') { const [w] = SIZE[pg.o || 'p']; sel.forEach(x => x.x = Math.round((w - x.w) / 2)); } if (v === 'row') { const s = [...sel].sort((a, b) => a.x - b.x), L = s[0].x, R = s[s.length - 1].x + s[s.length - 1].w, tot = s.reduce((t, x) => t + x.w, 0), gap = s.length > 1 ? (R - L - tot) / (s.length - 1) : 0; let p = L; s.forEach(x => { x.x = Math.round(p); p += x.w + gap; }); } }
    if (c === 'setc') sel.forEach(x => x.c = b.dataset.v);
    drawStage(); drawTools(); dirty();
  }
  async function onCmd(e) {
    const b = e.target.closest('[data-c]'); if (!b || !E) return; const c = b.dataset.c, pg = cur();
    if (['del', 'front', 'back', 'up', 'down', 'dup', 'lock', 'group', 'ungroup', 'bigger', 'smaller', 'al', 'setc'].includes(c)) return act(c, b);
    if (c === 'undo') return undo(); if (c === 'redo') return redo();
    if (c === 'tab') { E.tab = b.dataset.v; E._dollLoaded = ''; return drawTools(); }
    if (c === 'page') { E.pg = +b.dataset.i; E.sel.clear(); $('#cgStage').classList.remove('flipin'); void $('#cgStage').offsetWidth; $('#cgStage').classList.add('flipin'); return drawAll(); }
    if (c === 'addpage') { snap(); E.doc.pages.splice(E.pg + 1, 0, { o: pg.o || 'p', bgColor: pg.bgColor || '#fffaf3', els: [] }); E.pg++; E.sel.clear(); drawAll(); return dirty(); }
    if (c === 'delpage') { if (E.doc.pages.length < 2) return A.toast('至少要保留一頁'); if (!await A.ask('刪除這一頁？可以按復原找回。', '刪除')) return; snap(); E.doc.pages.splice(E.pg, 1); E.pg = Math.max(0, E.pg - 1); E.sel.clear(); drawAll(); return dirty(); }
    if (c === 'pmove') { const j = E.pg + +b.dataset.d; if (j < 0 || j >= E.doc.pages.length) return; snap(); const ps = E.doc.pages;[ps[E.pg], ps[j]] = [ps[j], ps[E.pg]]; E.pg = j; drawAll(); return dirty(); }
    if (c === 'orient') { snap(); const [ow, oh] = SIZE[pg.o || 'p']; pg.o = pg.o === 'l' ? 'p' : 'l'; const [nw, nh] = SIZE[pg.o]; pg.els.forEach(x => { x.x = Math.round(x.x * nw / ow); x.y = Math.round(x.y * nh / oh); }); drawStage(); return dirty(); }
    if (c === 'pdcat') { E.pdCat = b.dataset.v; return drawTools(); }
    if (c === 'pdadd') { snap(); const el = mk('sticker', { k: 'pd:' + b.dataset.k }, pg); const bw = +b.dataset.w || 1, bh = +b.dataset.h || 1, sc = 200 / Math.max(bw, bh); el.w = Math.round(bw * sc); el.h = Math.round(bh * sc); pg.els.push(el); E.sel = new Set([el.id]); drawStage(); drawTools(); return dirty(); }
    if (c === 'stk') { snap(); const el = mk('sticker', { k: b.dataset.k, c: A.gColor(A.cur()) }, pg); if (/^tape|lace/.test(b.dataset.k)) { el.w = 200; el.h = 90; } pg.els.push(el); E.sel = new Set([el.id]); drawStage(); drawTools(); return dirty(); }
    if (c === 'text') { snap(); const f = b.dataset.f, el = mk('text', f === 'date' ? { text: A.fmtD(E.meta.date || A.today()), font: 'pix', size: 22, bg: '#ffffffcc', color: '#2a1f3d' } : { text: f === 'bub' ? 'LOVE!' : '在這裡寫下心情…', font: f, size: f === 'bub' ? 40 : 24, color: f === 'bub' ? '#ff5fae' : '#2a1f3d' }, pg); pg.els.push(el); E.sel = new Set([el.id]); drawStage(); drawTools(); return dirty(); }
    if (c === 'spend') { snap(); const el = mk('spend', { ym: A.ym(E.meta.date || A.today()), g: A.cur() !== 'all' ? A.cur() : '' }, pg); pg.els.push(el); E.sel = new Set([el.id]); drawStage(); drawTools(); return dirty(); }
    if (c === 'dskin') { E.doll.parts.skin = +b.dataset.i; return drawTools(); }
    if (c === 'dpart') { E.doll.parts[b.dataset.p] = b.dataset.v; return drawTools(); }
    if (c === 'dadd') { snap(); const sel = pg.els.filter(x => E.sel.has(x.id)); if (sel.length === 1 && sel[0].type === 'doll') { sel[0].parts = { ...E.doll.parts }; sel[0].colors = { ...E.doll.colors }; } else { const el = mk('doll', { parts: { ...E.doll.parts }, colors: { ...E.doll.colors } }, pg); pg.els.push(el); E.sel = new Set([el.id]); } drawStage(); drawTools(); return dirty(); }
    if (c === 'useasset') { const a = A.get(b.dataset.id); if (!a) return; snap(); if (a.cat === 'bg') pg.bg = a.assetId; else { const el = mk('sticker', { asset: a.assetId }, pg); el.w = el.h = 160; pg.els.push(el); E.sel = new Set([el.id]); } drawStage(); drawTools(); return dirty(); }
    if (c === 'favasset') { const a = A.get(b.dataset.id); if (a) { await A.save({ ...a, fav: !a.fav }); drawTools(); } return; }
    if (c === 'upasset') return A.assetUpload(() => drawTools());
    if (c === 'bgc') { snap(); pg.bgColor = b.dataset.v; drawStage(); drawTools(); return dirty(); }
    if (c === 'bgasset') { snap(); pg.bg = b.dataset.v; drawStage(); drawTools(); return dirty(); }
    if (c === 'bgclear') { snap(); pg.bg = ''; drawStage(); drawTools(); return dirty(); }
    if (c === 'crop') { const el = pg.els.find(x => E.sel.has(x.id)); if (el) A.imageTool(el.asset, async r => { snap(); el.asset = r.id; if (r.png) el.fit = 'contain', el.frame = ''; drawStage(); dirty(); }); return; }
    if (c === 'savemine') { const el = pg.els.find(x => E.sel.has(x.id)); if (el) { await A.save({ kind: 'asset', assetId: el.asset, name: E.meta.title || '照片', cat: 'photo' }); A.toast('已存到我的素材'); } return; }
    if (c === 'meta') return metaForm();
    if (c === 'png') return exportPng();
    if (c === 'done') { const dr = E.meta.draft, ov = E.ov; await persist(); ov.close(); if (dr) A.toast('草稿已儲存'); else if (A.kittyReact) A.kittyReact('diaryDone'); else A.toast('日記已儲存'); }
  }
  function metaForm() {
    const d = A.get(E.id) || {};
    A.form({ title: '日記資訊', values: d, fields: [
      { n: 'groupId', l: '關聯團體', t: 'select', o: A.groupOpts(), half: true }, { n: 'mood', l: '心情', t: 'select', o: [['', '—'], ...A.MOODS], half: true },
      { n: 'memberIds', l: '關聯成員', t: 'chips', o: A.members().map(m => [m.id, m.name, m.groupId]) }, { n: 'rating', l: '星級評價', t: 'rating' }, { n: 'tags', l: '標籤', t: 'tags' },
      { n: 'cover', l: '封面（不選則使用第一頁）', t: 'image' }],
      onSave: async v => { await A.save({ ...A.get(E.id), ...v, title: E.meta.title, date: E.meta.date, pages: E.doc.pages }); A.toast('已更新日記資訊'); },
      onDelete: async () => { const id = E.id; clearTimeout(saveT); const ov = E.ov; E = null; await A.del(id); ov.close(); A.toast('日記已刪除'); } });
  }
  async function exportPng() {
    if (!window.html2canvas) return A.toast('圖片匯出元件尚未載入，請稍候再試');
    A.toast('正在產生拼貼圖片…');
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-99999px;top:0';
    const out = [];
    for (const pg of E.doc.pages) { host.innerHTML = A.pageHtml(pg, { exporting: true }); document.body.appendChild(host); try { out.push(await html2canvas(host.firstElementChild, { scale: 2, useCORS: true, backgroundColor: null })); } catch (e) {} host.remove(); }
    if (!out.length) return A.toast('匯出失敗');
    const W = Math.max(...out.map(c => c.width)), H = out.reduce((s, c) => s + c.height, 0) + (out.length - 1) * 24, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d'); x.fillStyle = '#f6f1fd'; x.fillRect(0, 0, W, H); let y = 0; out.forEach(c => { x.drawImage(c, (W - c.width) / 2, y); y += c.height + 24; });
    cv.toBlob(b => A.saveFile(`拼貼日記_${(E.meta.title || 'diary').slice(0, 20)}.png`, b, 'image/png'), 'image/png');
  }

  /* ---------- personal asset library: upload, crop, remove background ---------- */
  A.assetUpload = done => {
    if (!A.canUpload()) return A.toast('此檢視無法上傳檔案');
    const ov = A.sheet('上傳素材', `<form class="f"><label class="fld"><span>選擇圖片（透明背景 PNG 會保留透明）</span><input type="file" accept="image/png,image/jpeg,image/webp" id="auFile"></label>
      <label class="fld half"><span>名稱</span><input id="auName"></label><label class="fld half"><span>分類</span><select id="auCat">${Object.entries(ACAT).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
      <label class="fld"><span>標籤</span><input id="auTags" placeholder="用空格分隔"></label><div class="fbar"><button class="btn pri" type="submit">下一步：裁切／去背</button></div></form>`);
    ov.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault(); const f = ov.querySelector('#auFile').files[0]; if (!f) return A.toast('請先選擇圖片');
      const meta = { name: ov.querySelector('#auName').value.trim() || f.name.replace(/\.\w+$/, ''), cat: ov.querySelector('#auCat').value, tags: ov.querySelector('#auTags').value.split(/\s+/).filter(Boolean) };
      ov.close(); A.imageTool(f, async r => { await A.save({ kind: 'asset', assetId: r.id, ...meta }); A.toast('已加入我的素材'); done && done(); });
    });
  };
  // crop + simple background removal (flood fill from the edges) on a canvas
  A.imageTool = (src, onDone) => {
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => {
      const max = 1400, k = Math.min(1, max / Math.max(img.width, img.height)), W = Math.round(img.width * k), H = Math.round(img.height * k);
      const base = document.createElement('canvas'); base.width = W; base.height = H; base.getContext('2d').drawImage(img, 0, 0, W, H);
      let work = base, crop = { x: 0, y: 0, w: W, h: H }, removed = false;
      const ov = A.sheet('裁切與去背', `<p class="muted small">在圖片上拖曳框選要保留的範圍；去背會從圖片邊緣移除相近的背景色，適合單色背景。</p>
        <div style="position:relative;background:repeating-conic-gradient(#ddd 0 25%,#fff 0 50%) 0 0/16px 16px;border:1.5px solid var(--frame);touch-action:none" id="itBox"><canvas id="itCv" style="width:100%;display:block"></canvas><div id="itSel" style="position:absolute;border:2px dashed #ff2d95;background:rgb(255 45 149/.08);pointer-events:none"></div></div>
        <div class="row" style="margin-top:10px"><label class="small" style="flex:1">去背容許度 <input type="range" id="itTol" min="5" max="120" value="40"></label><button class="btn sm" id="itRm">去背</button><button class="btn sm" id="itReset">重設</button></div>
        <div class="fbar"><button class="btn" id="itSkip">不裁切直接使用</button><button class="btn pri" id="itOk">完成</button></div>`);
      const cv = ov.querySelector('#itCv'), sel = ov.querySelector('#itSel'), box = ov.querySelector('#itBox');
      const draw = () => { cv.width = work.width; cv.height = work.height; cv.getContext('2d').drawImage(work, 0, 0); const s = box.clientWidth / work.width; Object.assign(sel.style, { left: crop.x * s + 'px', top: crop.y * s + 'px', width: crop.w * s + 'px', height: crop.h * s + 'px' }); };
      requestAnimationFrame(draw);
      let p0 = null;
      box.onpointerdown = e => { const r = box.getBoundingClientRect(), s = work.width / r.width; p0 = [(e.clientX - r.left) * s, (e.clientY - r.top) * s]; box.setPointerCapture(e.pointerId); };
      box.onpointermove = e => { if (!p0) return; const r = box.getBoundingClientRect(), s = work.width / r.width, x = Math.max(0, Math.min(work.width, (e.clientX - r.left) * s)), y = Math.max(0, Math.min(work.height, (e.clientY - r.top) * s)); crop = { x: Math.min(p0[0], x), y: Math.min(p0[1], y), w: Math.abs(x - p0[0]), h: Math.abs(y - p0[1]) }; draw(); };
      box.onpointerup = () => { p0 = null; if (crop.w < 10 || crop.h < 10) crop = { x: 0, y: 0, w: work.width, h: work.height }; draw(); };
      ov.querySelector('#itRm').onclick = () => { work = removeBg(work, +ov.querySelector('#itTol').value); removed = true; draw(); };
      ov.querySelector('#itReset').onclick = () => { work = base; removed = false; crop = { x: 0, y: 0, w: W, h: H }; draw(); };
      const finish = async whole => {
        const c = whole ? { x: 0, y: 0, w: work.width, h: work.height } : crop, out = document.createElement('canvas'); out.width = Math.round(c.w); out.height = Math.round(c.h);
        out.getContext('2d').drawImage(work, c.x, c.y, c.w, c.h, 0, 0, out.width, out.height);
        const png = removed || (src instanceof File && src.type === 'image/png');
        out.toBlob(async b => { try { const r = await A.assets.upload(b); ov.close(); onDone({ id: r.id, png }); } catch (e) { A.toast('上傳失敗'); } }, png ? 'image/png' : 'image/jpeg', .9);
      };
      ov.querySelector('#itOk').onclick = () => finish(false); ov.querySelector('#itSkip').onclick = () => finish(true);
    };
    img.onerror = () => A.toast('無法讀取這張圖片');
    img.src = src instanceof Blob ? URL.createObjectURL(src) : A.blob(src);
  };
  function removeBg(cv, tol) {
    const w = cv.width, h = cv.height, out = document.createElement('canvas'); out.width = w; out.height = h; const x = out.getContext('2d'); x.drawImage(cv, 0, 0);
    const d = x.getImageData(0, 0, w, h), p = d.data, seen = new Uint8Array(w * h), q = [];
    const corners = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]].map(([a, b]) => (b * w + a) * 4), ref = corners.map(i => [p[i], p[i + 1], p[i + 2]]);
    const near = i => ref.some(r => Math.abs(p[i] - r[0]) + Math.abs(p[i + 1] - r[1]) + Math.abs(p[i + 2] - r[2]) < tol * 1.5);
    for (let i = 0; i < w; i++) q.push(i, (h - 1) * w + i); for (let j = 0; j < h; j++) q.push(j * w, j * w + w - 1);
    while (q.length) { const n = q.pop(); if (seen[n]) continue; seen[n] = 1; const i = n * 4; if (!near(i) || p[i + 3] === 0) continue; p[i + 3] = 0; const a = n % w, b = (n / w) | 0; if (a > 0) q.push(n - 1); if (a < w - 1) q.push(n + 1); if (b > 0) q.push(n - w); if (b < h - 1) q.push(n + w); }
    x.putImageData(d, 0, 0); return out;
  }

  /* ---------- viewer with page flip ---------- */
  A.actions.openDiary = id => {
    const d = A.get(id); if (!d) return;
    if (d.private && !A.session.diaryUnlocked) return A.actions.unlockDiary();
    if (!d.pages) return A.actions.showDiary(id);
    let i = 0;
    const ov = A.sheet(d.title || '追星日記', `<div class="row small" style="margin-bottom:8px"><span class="muted">${A.fmtD(d.date)}${d.mood ? '・' + esc(d.mood) : ''}${d.rating ? '・' + '★'.repeat(d.rating) : ''}${d.draft ? '・草稿' : ''}</span><span class="spacer"></span><button class="btn sm" data-v="prev" aria-label="上一頁">‹ 上一頁</button><span id="dvN"></span><button class="btn sm" data-v="next" aria-label="下一頁">下一頁 ›</button></div>
      <div class="cg-stage" id="dvStage" style="touch-action:auto"></div><div class="fbar"><button class="btn pri" data-v="edit">編輯拼貼</button></div>`);
    ov.querySelector('.sheet').classList.add('wide');
    const st = ov.querySelector('#dvStage');
    const draw = anim => { const pg = d.pages[i], [w, h] = SIZE[pg.o || 'p'], s = Math.min(st.clientWidth / w, (innerHeight * .7) / h); st.style.height = h * s + 'px'; st.style.width = w * s + 'px'; st.style.margin = '0 auto'; st.innerHTML = A.pageHtml(pg, { scale: s, view: true }); ov.querySelector('#dvN').textContent = `${i + 1} / ${d.pages.length}`; if (anim) { st.classList.remove('flipin'); void st.offsetWidth; st.classList.add('flipin'); } };
    requestAnimationFrame(() => draw());
    ov.addEventListener('click', e => { const v = e.target.closest('[data-v]')?.dataset.v; if (v === 'prev' && i > 0) { i--; draw(1); } if (v === 'next' && i < d.pages.length - 1) { i++; draw(1); } if (v === 'edit') { ov.close(); A.openEditor(id); } const el = e.target.closest('[data-eid]'); if (el && !v) { const x = d.pages[i].els.find(z => z.id === el.dataset.eid); if (x && x.type === 'image') A.lightbox(x.asset, 'image'); } });
    ov.addEventListener('keydown', e => { if (e.key === 'ArrowRight' && i < d.pages.length - 1) { i++; draw(1); } if (e.key === 'ArrowLeft' && i > 0) { i--; draw(1); } });
  };
  A.diaryThumb = d => { const pg = d.pages && d.pages[0]; if (!pg) return ''; const [w, h] = SIZE[pg.o || 'p'], s = 96 / Math.max(w, h); return `<div style="width:${w * s}px;height:${h * s}px;position:relative;overflow:hidden;margin:auto;pointer-events:none">${A.pageHtml(pg, { scale: s, exporting: true })}</div>`; };
  A.diaryText = d => (d.pages || []).flatMap(p => p.els || []).filter(e => e.type === 'text').map(e => e.text).join(' ') + ' ' + (d.body || '');
})(App);
