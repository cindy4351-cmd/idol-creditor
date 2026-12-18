/* 追星手帳 — UI kit: router, sheets, forms, dialogs, shared widgets */
(function (A) {
  const { esc, $, $$ } = A;
  A.ui = { route: 'home', f: {} };       // f: per-view filter state
  A.editors = {};                         // kind -> (id, prefill) => opens form

  /* ---------- router ---------- */
  const TABS = { home: 'home', ledger: 'ledger', report: 'ledger', plan: 'plan', events: 'plan', archive: 'archive', collect: 'archive', tickets: 'archive', passport: 'archive', worldmap: 'archive', diary: 'archive', music: 'archive', weekly: 'archive', tmi: 'archive', dm: 'archive', museum: 'archive', seat: 'archive', me: 'me', kitty: 'me', achievements: 'me', groups: 'me', settings: 'me', data: 'me' };
  A.SECTIONS = [['home', '首頁'], ['ledger', '儲值紀錄'], ['report', '儲值統計'], ['plan', '月度追星計畫'], ['events', '公開活動'], ['archive', '典藏'], ['collect', '週邊收藏圖鑑'], ['tickets', '演唱會票根'], ['seat', '3D 座位回憶'], ['passport', '追星護照'], ['worldmap', '追星世界地圖'], ['diary', '紙娃娃拼貼日記'], ['music', '音樂作品圖鑑'], ['weekly', '每週最愛歌曲'], ['tmi', 'TMI 圖鑑'], ['dm', 'DM 訊息收藏'], ['museum', '虛擬博物館'], ['kitty', '債債貓衣櫃'], ['achievements', '成就徽章'], ['groups', '團體與成員'], ['settings', '設定'], ['data', '資料管理']];
  A.actions.startMenu = () => { const ov = A.sheet('start ▸ 所有功能', `<div class="grid sm desk">${A.SECTIONS.map(([k, l]) => `<a class="li" href="#${k}">${esc(l)}</a>`).join('')}</div>`); ov.addEventListener('click', e => e.target.closest('a') && ov.close()); };
  // window helper: title bar with a working minimise button
  A.win = (title, body, o = {}) => { const id = o.id || ''; let min = false; try { min = id && localStorage.getItem('fl.min.' + id) === '1'; } catch (e) {} return `<section class="win${min ? ' min' : ''}${o.cls ? ' ' + o.cls : ''}"${o.color ? ` style="--wc:${esc(o.color)}"` : ''}${id ? ` data-win="${esc(id)}"` : ''}><div class="wt"><span class="ti">${esc(title)}</span>${o.links || ''}${id ? `<button class="wb" data-act="winMin" data-id="${esc(id)}" aria-label="${min ? '展開' : '縮小'}視窗" title="${min ? '展開' : '縮小'}">${min ? '▢' : '_'}</button>` : ''}</div><div class="wb2">${body}</div></section>`; };
  A.actions.winMin = (id, t) => { const w = t.closest('.win'), m = !w.classList.contains('min'); w.classList.toggle('min', m); t.textContent = m ? '▢' : '_'; t.setAttribute('aria-label', (m ? '展開' : '縮小') + '視窗'); try { localStorage.setItem('fl.min.' + id, m ? '1' : '0'); } catch (e) {} };
  A.route = () => { const h = location.hash.slice(1); return A.views[h] ? h : 'home'; };
  A.go = r => { if (location.hash.slice(1) === r) A.render(); else location.hash = r; window.scrollTo(0, 0); };
  window.addEventListener('hashchange', () => { A.render(); window.scrollTo(0, 0); });

  A.SKINS = [['holo', '全息聊天室（粉紫雷射）'], ['zine', '拼貼雜誌（粉紅＋鈷藍）'], ['lime', '螢光速寫（萊姆綠）'], ['warn', '藍色警告視窗（鈷藍＋橘）']];
  A.applyTheme = () => {
    const s = A.settings(), g = A.get(A.cur());
    const root = document.documentElement;
    root.style.setProperty('--ac', g?.color || s.accent || '#e2798f');
    if (s.ui === 'auto') root.removeAttribute('data-ui'); else root.setAttribute('data-ui', s.ui);
    root.setAttribute('data-skin', A.SKINS.some(k => k[0] === s.skin) ? s.skin : 'holo');
    const bg = (g?.bg) || s.bgImage;
    document.body.classList.toggle('custombg', !!bg);
    document.body.style.setProperty('--bgimg', bg ? `linear-gradient(color-mix(in srgb,var(--bg) 82%,transparent),color-mix(in srgb,var(--bg) 82%,transparent)),url("${A.blob(bg)}")` : 'none');
    $('#groupName').textContent = g ? g.name : '全部團體';
    const st = $('#syncState');
    st.textContent = A.mode === 'cloud' ? '已同步雲端' : A.mode === 'local' ? '僅存本機' : '連線中…';
    st.className = 'sync' + (A.mode === 'local' ? ' local' : '');
  };

  A.render = () => {
    if (A.mode === 'loading') return;
    const r = A.route(); A.ui.route = r;
    A.applyTheme();
    $$('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === TABS[r]));
    const ae = document.activeElement, fid = ae && ae.id && $('#view').contains(ae) ? ae.id : null;
    const sel = fid && ae.selectionStart != null ? [ae.selectionStart, ae.selectionEnd] : null;
    let html = '';
    try { html = A.views[r](); } catch (e) { console.error(e); html = `<div class="empty">畫面載入時發生錯誤：${esc(e.message)}</div>`; }
    $('#view').innerHTML = html;
    A.afterRender.forEach(f => { try { f(r); } catch (e) { console.error(e); } });
    if (fid) { const el = document.getElementById(fid); if (el) { el.focus(); if (sel) try { el.setSelectionRange(...sel); } catch (e) {} } }
  };
  A.afterRender = [];

  /* ---------- taskbar clock + ticker (built only from the user's own data) ---------- */
  const tickClock = () => { const c = $('#clock'); if (c) { const d = new Date(); c.textContent = A.pad(d.getHours()) + ':' + A.pad(d.getMinutes()); } };
  setInterval(tickClock, 15000); tickClock();
  let lastTick = '';
  A.afterRender.push(() => {
    const box = $('#tickerIn'); if (!box || A.mode === 'loading') return;
    const out = [], now = new Date(), today = A.today();
    try {
      const n0 = new Date(now); n0.setHours(0, 0, 0, 0); const end = new Date(n0); end.setDate(end.getDate() + 30);
      A.occurrences(n0, end).slice(0, 3).forEach(o => out.push(`<b>${A.cdText(o.at)}</b> ${esc(o.title)}`));
      const bs = A.budgetState(); out.push(`<b>本月儲值</b> ${A.money(bs.m)}${bs.b.m ? `・剩餘儲值額度 ${A.money(bs.mLeft)}` : ''}`);
      const w = A.get('wk_' + (A.isoWeek ? A.isoWeek() : '').replace('-', '_')); if (w) out.push(`<b>THIS WEEK ♪</b> ${esc(A.songTitle(w))}`);
      const pend = A.scoped('item').filter(i => i.photoPending).length; if (pend) out.push(`<b>待補實物照片</b> ${pend} 件`);
      if (!A.scoped('expense').some(e => e.date === today || e.logDay === today)) out.push('<b>今日儲值</b> 還沒紀錄喔');
    } catch (e) {}
    out.unshift('<b>IDOL CREDITOR</b> NO MONEY, STILL MEOW. 錢包空空，依然喵喵。');
    const h = out.map(x => `<span>${x}</span>`).join('');
    if (h !== lastTick) { lastTick = h; box.innerHTML = h; }
  });

  /* ---------- actions (event delegation) ---------- */
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-act]');
    if (!t) return;
    const fn = A.actions[t.dataset.act];
    if (fn) { e.preventDefault(); fn(t.dataset.id, t, e); }
  });
  document.addEventListener('change', e => {
    const t = e.target.closest('[data-chg]');
    if (t && A.actions[t.dataset.chg]) A.actions[t.dataset.chg](t.value, t, e);
  });
  document.addEventListener('input', e => {
    const t = e.target.closest('[data-inp]');
    if (t && A.actions[t.dataset.inp]) A.actions[t.dataset.inp](t.value, t, e);
  });
  // generic filter setter: data-chg="filt" data-k="ledger.month"
  A.actions.filt = (v, t) => { const [view, k] = t.dataset.k.split('.'); (A.ui.f[view] ||= {})[k] = t.type === 'checkbox' ? t.checked : v; A.render(); };
  A.actions.filtInp = A.actions.filt;
  A.actions.setf = (v, t) => { const [view, k] = t.dataset.k.split('.'); (A.ui.f[view] ||= {})[k] = t.dataset.v; A.render(); };
  A.F = (view, k, def) => (A.ui.f[view] && A.ui.f[view][k] != null) ? A.ui.f[view][k] : def;
  A.actions.nav = id => A.go(id);

  /* ---------- sheets ---------- */
  A.sheet = (title, body, opts = {}) => {
    const ov = document.createElement('div'); ov.className = 'ov';
    ov.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="hd"><h2>${esc(title)}</h2>${opts.head || ''}<button class="x" aria-label="關閉">✕</button></div><div class="sb">${body}</div></div>`;
    $('#layer').appendChild(ov);
    const close = () => { ov.remove(); opts.onClose && opts.onClose(); if (!$('#layer .ov')) A.hotForm = null; };
    ov.querySelector('.x').onclick = close;
    ov.addEventListener('pointerdown', e => { if (e.target === ov) ov._down = true; });
    ov.addEventListener('click', e => { if (e.target === ov && ov._down) close(); ov._down = false; });
    ov.close = close;
    return ov;
  };
  A.closeTop = () => { const l = $$('#layer .ov'); l.length && l[l.length - 1].close(); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('.lb')) $('.lb').remove(); else A.closeTop(); } });

  A.ask = (msg, ok = '確定', danger = true) => new Promise(res => {
    const ov = A.sheet('請確認', `<p>${esc(msg)}</p><div class="fbar"><button class="btn" data-r="0">取消</button><button class="btn ${danger ? 'dan' : 'pri'}" data-r="1">${esc(ok)}</button></div>`, { onClose: () => res(false) });
    ov.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const v = b.dataset.r === '1'; ov.remove(); res(v); });
  });
  A.lightbox = (id, type) => {
    const d = document.createElement('div'); d.className = 'lb';
    d.innerHTML = type === 'video' ? `<video src="${A.blob(id)}" controls autoplay playsinline></video>` : `<img src="${A.blob(id)}" alt="放大圖片">`;
    d.onclick = e => { if (e.target === d || type !== 'video') d.remove(); };
    document.body.appendChild(d);
  };
  A.actions.zoom = (id, t) => A.lightbox(id, t.dataset.type);

  /* ---------- form builder ---------- */
  const optHtml = (o, v) => o.map(x => { const [val, lab, g] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(val)}"${String(val) === String(v ?? '') ? ' selected' : ''}${g ? ` data-g="${esc(g)}"` : ''}>${esc(lab)}</option>`; }).join('');
  A.groupOpts = (blank = '（不指定）') => [['', blank], ...A.groups().map(g => [g.id, g.name])];
  A.memberOpts = (blank = '（不指定／全體）') => [['', blank], ...A.members().map(m => [m.id, m.name + '｜' + A.gName(m.groupId), m.groupId])];

  function fieldHtml(f, v, F) {
    const id = 'f_' + f.n, cls = 'fld' + (f.half ? ' half' : ''), req = f.req ? ' required' : '';
    const lab = `<span>${esc(f.l)}${f.req ? ' *' : ''}</span>`, hint = f.hint ? `<small class="hint">${esc(f.hint)}</small>` : '';
    switch (f.t) {
      case 'textarea': return `<label class="${cls}">${lab}<textarea id="${id}" name="${f.n}" placeholder="${esc(f.ph || '')}"${req}>${esc(v)}</textarea>${hint}</label>`;
      case 'select': return `<label class="${cls}">${lab}<select id="${id}" name="${f.n}"${req}>${optHtml(f.o, v)}</select>${hint}</label>`;
      case 'check': return `<label class="${cls} chk"><input type="checkbox" id="${id}" name="${f.n}"${v ? ' checked' : ''}> ${esc(f.l)}</label>`;
      case 'chips': { const vs = new Set(v || []); return `<div class="${cls}">${lab}<div class="chips" data-chips="${f.n}">${f.o.map(x => { const [val, l, g] = Array.isArray(x) ? x : [x, x]; return `<label${g ? ` data-g="${esc(g)}"` : ''}><input type="checkbox" value="${esc(val)}"${vs.has(val) ? ' checked' : ''}>${esc(l)}</label>`; }).join('') || '<span class="muted small">尚無選項</span>'}</div>${hint}</div>`; }
      case 'groups': { const vs = new Set(v || []); return `<div class="${cls}">${lab}<div class="chips" data-gchips="1">${A.groups().map(g => `<label><input type="checkbox" value="${esc(g.id)}"${vs.has(g.id) ? ' checked' : ''}>${esc(g.name)}</label>`).join('') || '<span class="muted small">尚無團體</span>'}</div>${hint || '<small class="hint">聯合演出或拼盤活動可以勾選多個團體</small>'}</div>`; }
      case 'rating': return `<div class="${cls}">${lab}<div class="stars" data-stars="${f.n}" data-v="${Number(v) || 0}">${[1, 2, 3, 4, 5].map(i => `<button type="button" class="${i <= (v || 0) ? 'on' : ''}" data-s="${i}" aria-label="${i} 星">★</button>`).join('')}</div></div>`;
      case 'media': case 'image': F.media[f.n] = (f.t === 'image' ? (v ? [{ id: v, type: 'image' }] : []) : (v || [])).slice(); return `<div class="${cls}"${f.id ? ` id="${f.id}"` : ''}>${lab}<div class="media" data-media="${f.n}" data-single="${f.t === 'image' ? 1 : ''}" data-accept="${f.accept || 'image/*'}"${f.capture ? ' data-capture="1"' : ''}></div>${hint}${A.canUpload() ? '' : '<small class="hint">此檢視目前無法上傳檔案（需登入並擁有編輯權限）。</small>'}</div>`;
      case 'color': return `<label class="${cls}">${lab}<input type="color" id="${id}" name="${f.n}" value="${esc(v || f.def || '#e2798f')}">${hint}</label>`;
      case 'html': return `<div class="${cls}">${f.l ? lab : ''}${f.html}</div>`;
      case 'range': return `<label class="${cls}">${lab}<input type="range" id="${id}" name="${f.n}" min="${f.min}" max="${f.max}" step="${f.step || 1}" value="${esc(v ?? f.min)}">${hint}</label>`;
      default: {
        const type = { datetime: 'datetime-local', number: 'number', date: 'date', time: 'time', url: 'url' }[f.t] || 'text';
        return `<label class="${cls}">${lab}<input id="${id}" name="${f.n}" type="${type}" value="${esc(Array.isArray(v) ? v.join('、') : v)}" placeholder="${esc(f.ph || '')}"${f.t === 'number' ? ' step="any" inputmode="decimal"' : ''}${f.list ? ` list="${id}_l"` : ''}${req}>${f.list ? `<datalist id="${id}_l">${f.list.map(x => `<option value="${esc(x)}">`).join('')}</datalist>` : ''}${hint}</label>`;
      }
    }
  }
  A.drawMedia = drawMedia;
  function drawMedia(box, F) {
    const n = box.dataset.media, items = F.media[n], single = !!box.dataset.single;
    box.innerHTML = items.map((m, i) => `<div class="th">${m.type === 'video' ? `<video src="${A.blob(m.id)}" muted playsinline></video>` : `<img src="${A.blob(m.id)}" alt="">`}<button type="button" data-rm="${i}" aria-label="移除">✕</button>${!single && i ? `<button type="button" class="mv" data-mv="${i}" aria-label="往前移">←</button>` : ''}</div>`).join('') +
      ((single && items.length) || !A.canUpload() ? '' : `<label class="add">${box.dataset.capture ? '拍照<br>或上傳' : '＋ 上傳'}<input type="file" accept="${box.dataset.accept}"${single ? '' : ' multiple'}></label>`);
  }
  // A.form({title, fields, values, onSave, onDelete, key})
  A.form = cfg => {
    const F = { media: {} }, v = cfg.values || {};
    const body = `<form class="f" novalidate>${cfg.top || ''}${cfg.fields.map(f => fieldHtml(f, f.t === 'groups' ? A.gIds(v) : (v[f.n] ?? f.def), F)).join('')}<div class="fbar">${cfg.onDelete ? '<button type="button" class="btn dan" data-fdel>刪除</button>' : ''}<button type="button" class="btn" data-fcancel>取消</button><button class="btn pri" type="submit">${esc(cfg.ok || '儲存')}</button></div></form>`;
    const ov = A.sheet(cfg.title, body);
    const form = ov.querySelector('form');
    $$('[data-media]', form).forEach(b => drawMedia(b, F));
    // group -> member filtering
    const gsel = form.querySelector('[name=groupId]');
    const gch = form.querySelector('[data-gchips]');
    const filt = () => { const gs = gsel ? (gsel.value ? [gsel.value] : []) : gch ? $$('input:checked', gch).map(i => i.value) : []; $$('[data-g]', form).forEach(o => { const hide = gs.length > 0 && !gs.includes(o.dataset.g); o.hidden = hide; if (o.tagName === 'OPTION' && hide && o.selected) o.parentElement.value = ''; }); };
    if (gsel) { gsel.addEventListener('change', filt); filt(); }
    if (gch) { gch.addEventListener('change', filt); filt(); }
    form.addEventListener('click', async e => {
      const s = e.target.closest('[data-s]');
      if (s) { const box = s.parentElement, val = +s.dataset.s === +box.dataset.v ? 0 : +s.dataset.s; box.dataset.v = val; $$('button', box).forEach(b => b.classList.toggle('on', +b.dataset.s <= val)); }
      const rm = e.target.closest('[data-rm]'), mv = e.target.closest('[data-mv]');
      if (rm || mv) { const box = e.target.closest('[data-media]'), arr = F.media[box.dataset.media], i = +(rm || mv).dataset[rm ? 'rm' : 'mv']; if (rm) arr.splice(i, 1); else[arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; drawMedia(box, F); }
      if (e.target.closest('[data-fcancel]')) ov.close();
      if (e.target.closest('[data-fdel]') && await A.ask('確定要刪除嗎？刪除後無法復原。', '刪除')) { await cfg.onDelete(); ov.close(); A.toast('已刪除'); }
    });
    form.addEventListener('change', async e => {
      if (e.target.type !== 'file') return;
      const box = e.target.closest('[data-media]'), files = [...e.target.files];
      box.querySelector('.add').textContent = '上傳中…';
      for (const file of files) { try { F.media[box.dataset.media].push(await A.upload(file)); } catch (err) { A.toast('上傳失敗：' + (err.message || '檔案可能過大（上限 32MB）')); } }
      drawMedia(box, F);
    });
    const read = () => {
      const out = {};
      cfg.fields.forEach(f => {
        if (f.t === 'html') return;
        if (f.t === 'groups') { out.groupIds = gch ? $$('input:checked', gch).map(i => i.value) : []; out.groupId = out.groupIds[0] || ''; }
        else if (f.t === 'chips') out[f.n] = $$(`[data-chips="${f.n}"] input:checked`, form).filter(i => !i.closest('[hidden]')).map(i => i.value);
        else if (f.t === 'rating') out[f.n] = +form.querySelector(`[data-stars="${f.n}"]`).dataset.v || 0;
        else if (f.t === 'media') out[f.n] = F.media[f.n];
        else if (f.t === 'image') out[f.n] = F.media[f.n][0]?.id || '';
        else if (f.t === 'check') out[f.n] = form.elements[f.n].checked;
        else if (f.t === 'number' || f.t === 'range') { const x = form.elements[f.n].value; out[f.n] = x === '' ? null : Number(x); }
        else if (f.t === 'tags') out[f.n] = form.elements[f.n].value.split(/[,，、#\s]+/).map(s => s.trim()).filter(Boolean);
        else out[f.n] = form.elements[f.n].value.trim();
      });
      return out;
    };
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const vals = read();
      const miss = cfg.fields.find(f => f.req && (vals[f.n] === '' || vals[f.n] == null));
      if (miss) { A.toast('請填寫「' + miss.l + '」'); form.elements[miss.n]?.focus(); return; }
      const btn = form.querySelector('[type=submit]'); btn.disabled = true;
      try { const r = await cfg.onSave(vals, form, F); if (r !== false) { ov.close(); } } catch (err) { console.error(err); } finally { btn.disabled = false; }
    });
    form._F = F;
    if (cfg.key) A.hotForm = { key: cfg.key, id: cfg.id || '', read };
    cfg.after && cfg.after(form, ov, F);
    return ov;
  };

  /* ---------- shared widgets ---------- */
  A.av = (m, cls = '') => m ? `<span class="av ${cls}" style="--mc:${esc(m.color || A.gColor(m.groupId))}" title="${esc(m.name)}">${m.avatar ? `<img src="${A.blob(m.avatar)}" alt="">` : esc(A.initials(m.name))}</span>` : '';
  A.bars = (rows, fmt = v => A.money(v)) => {
    const max = Math.max(1, ...rows.map(r => r.v));
    return rows.length ? `<div class="bars">${rows.map(r => `<div class="bar"><span>${esc(r.l)}</span><div class="tr"><div class="fl" style="width:${(r.v / max * 100).toFixed(1)}%;--c:${esc(r.c || 'var(--ac)')}"></div></div><span class="v">${fmt(r.v)}</span></div>`).join('')}</div>` : '<p class="muted small">尚無資料</p>';
  };
  A.empty = (msg, act, label) => `<div class="empty">${esc(msg)}${act ? `<br><button class="btn pri" data-act="${act}">${esc(label)}</button>` : ''}</div>`;
  A.seg = (view, k, opts, cur) => `<div class="seg" role="tablist">${opts.map(([v, l]) => `<button role="tab" data-act="setf" data-k="${view}.${k}" data-v="${esc(v)}" class="${String(cur) === String(v) ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>`;
  A.actions.setf = (id, t) => { const [view, k] = t.dataset.k.split('.'); (A.ui.f[view] ||= {})[k] = t.dataset.v; A.render(); };

  // month calendar: items = {'YYYY-MM-DD': html}
  A.calendar = (ym, cells, act, cls = '') => {
    const [y, m] = ym.split('-').map(Number), first = new Date(y, m - 1, 1), start = new Date(first); start.setDate(1 - first.getDay());
    let h = `<div class="cal${cls ? ' ' + cls : ''}">` + '日一二三四五六'.split('').map(d => `<div class="dw">${d}</div>`).join('');
    const today = A.today();
    for (let i = 0; i < 42; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i); const ds = A.dstr(d);
      if (i >= 35 && d.getMonth() !== m - 1) break;
      h += `<div class="d${d.getMonth() !== m - 1 ? ' o' : ''}${ds === today ? ' today' : ''}" data-act="${act}" data-id="${ds}"><b>${d.getDate()}</b>${cells[ds] || ''}</div>`;
    }
    return h + '</div>';
  };
  A.monthNav = (view, ym) => `<div class="row"><button class="btn sm" data-act="mnav" data-id="${view}" data-v="-1" aria-label="上個月">‹</button><b class="mid">${ym.replace('-', ' / ')}</b><button class="btn sm" data-act="mnav" data-id="${view}" data-v="1" aria-label="下個月">›</button></div>`;
  A.actions.mnav = (view, t) => { const f = (A.ui.f[view] ||= {}); const [y, m] = (f.month || A.ym(A.today())).split('-').map(Number); const d = new Date(y, m - 1 + Number(t.dataset.v), 1); f.month = d.getFullYear() + '-' + A.pad(d.getMonth() + 1); A.render(); };

  /* ---------- group picker & group/member editors ---------- */
  A.actions.pickGroup = () => {
    const gs = A.groups(), cur = A.cur();
    const ov = A.sheet('切換追星空間', `<div class="list">
      <div class="li" data-g="all"><span class="av" style="--mc:#b9a7b3">全</span><div class="t"><b>全部團體</b><span class="muted small">統整所有資料與儲值總額</span></div>${cur === 'all' ? '<span class="pill">目前</span>' : ''}</div>
      ${gs.map(g => `<div class="li" data-g="${esc(g.id)}"><span class="av" style="--mc:${esc(g.color)}">${g.cover ? `<img src="${A.blob(g.cover)}" alt="">` : esc(A.initials(g.name))}</span><div class="t"><b>${esc(g.name)}${g.fav ? ' ♡' : ''}</b><span class="muted small">${esc(g.type || '')}・${A.members(g.id).length} 位成員</span></div>${cur === g.id ? '<span class="pill">目前</span>' : ''}</div>`).join('')}
    </div><div class="fbar"><button class="btn" data-act="nav" data-id="groups">管理團體</button><button class="btn pri" data-act="editGroup">＋ 新增團體</button></div>`);
    ov.addEventListener('click', e => { const li = e.target.closest('[data-g]'); if (li) { A.setSettings({ currentGroup: li.dataset.g }); ov.close(); } if (e.target.closest('[data-act]')) ov.close(); });
  };
  A.editors.group = A.actions.editGroup = (id, prefill) => {
    const g = (typeof id === 'string' && A.get(id)) || {};
    A.form({
      title: g.id ? '編輯團體' : '新增追星對象', key: 'group', id: g.id, values: { color: '#e2798f', type: '偶像團體', ...g, ...(prefill || {}) },
      fields: [
        { n: 'name', l: '名稱', req: true, ph: '團體、歌手或演員名稱' },
        { n: 'type', l: '類型', t: 'select', o: A.GROUP_TYPES, half: true },
        { n: 'color', l: '代表色', t: 'color', half: true },
        { n: 'debut', l: '出道日／紀念日', t: 'date', half: true, hint: '會自動出現在活動月曆' },
        { n: 'fandom', l: '粉絲名稱', half: true },
        { n: 'fav', l: '設為團推（整團都推）', t: 'check' },
        { n: 'cover', l: '團體封面', t: 'image' },
        { n: 'bg', l: '專屬背景圖片', t: 'image', hint: '切換到此團體時套用' },
        { n: 'note', l: '備註', t: 'textarea' }
      ],
      onSave: async v => { const r = await A.save({ ...g, ...v, kind: 'group' }); if (!g.id) { A.setSettings({ currentGroup: r.id }); A.toast('已建立，接著新增成員吧'); } else A.toast('已儲存'); },
      onDelete: g.id ? async () => { for (const m of A.members(g.id)) await A.del(m.id); await A.del(g.id); if (A.cur() === g.id) A.setSettings({ currentGroup: 'all' }); } : null
    });
  };
  A.editors.member = A.actions.editMember = (id, prefill) => {
    const m = (typeof id === 'string' && A.get(id)) || {};
    const gid = m.groupId || (prefill && prefill.groupId) || (A.cur() !== 'all' ? A.cur() : A.groups()[0]?.id);
    if (!A.groups().length) { A.toast('請先新增團體'); return A.editors.group(); }
    A.form({
      title: m.id ? '編輯成員' : '新增成員', key: 'member', id: m.id, values: { groupId: gid, color: A.gColor(gid), ...m, ...(prefill || {}) },
      fields: [
        { n: 'name', l: '名稱', req: true },
        { n: 'groupId', l: '所屬團體', t: 'select', o: A.groupOpts().slice(1), req: true, half: true },
        { n: 'role', l: '推的程度', t: 'select', o: [['', '一般'], ['bias', '本命'], ['sub', '副推']], half: true },
        { n: 'color', l: '應援色', t: 'color', half: true },
        { n: 'birthday', l: '生日（公開資訊）', t: 'date', half: true },
        { n: 'position', l: '擔當／角色', half: true },
        { n: 'avatar', l: '頭像', t: 'image' },
        { n: 'note', l: '備註', t: 'textarea' }
      ],
      onSave: async v => { await A.save({ ...m, ...v, kind: 'member' }); A.toast('已儲存'); },
      onDelete: m.id ? () => A.del(m.id) : null
    });
  };
  A.bias = gid => A.members(gid).find(m => m.role === 'bias');
})(App);
