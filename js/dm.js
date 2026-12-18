/* OSHI ARCHIVE — DM 翻譯與每日摘要（僅處理使用者自行匯入、合法取得的內容） */
(function (A) {
  const { esc } = A;
  const dayId = (date, mid) => 'dmd_' + date.replace(/-/g, '') + '_' + (mid || 'none');
  const locked = () => A.settings().dmLock && !A.session.diaryUnlocked;
  const msgs = () => A.all('dmmsg').filter(m => A.cur() === 'all' || m.groupId === A.cur());
  const mName = id => A.get(id)?.name || '未指定成員';
  const LANG = { ko: '韓文', ja: '日文', en: '英文', zh: '中文' };
  const AI_RULES = '規則：只根據提供的訊息內容；不得新增原文沒有的資訊；不得推測藝人的心理狀態、私人生活或未提到的事；不確定時明確標示。保留表情符號、語氣與暱稱。';

  /* ---------- AI helpers (sample capability; absent → manual) ---------- */
  const ai = () => A.sample || null;
  const aiErr = e => { const c = e && e.code; if (c === 'not_granted') { A.sample = null; A.toast('未取得 Claude 使用權限，已改為手動翻譯模式', 5000); A.render(); } else if (c === 'rate_limited') A.toast('目前使用量已達上限，請稍後再試', 5000); else A.toast('處理失敗：' + ((e && e.message) || '請稍後再試'), 5000); };
  async function translate(list) {
    const S = ai(); if (!S || !list.length) return false;
    const out = await S.json(`你是追星粉絲的翻譯助手。把下列訊息翻成自然的繁體中文（台灣用語）。${AI_RULES}
對每則訊息回傳：i（編號）、lang（ko/ja/en/zh/其他語言代碼）、tr（譯文；若原文已是繁體中文就照抄）、notes（敬語、流行語、文化用語或暱稱的簡短說明，沒有就空字串）、ambiguous（若有多種可能譯法或不確定，簡述原因；否則空字串）。
只回傳 JSON 陣列，格式：[{"i":0,"lang":"ko","tr":"…","notes":"","ambiguous":""}]
訊息：
${JSON.stringify(list.map((m, i) => ({ i, text: m.orig })))}`, { modelTier: 'default' });
    if (!Array.isArray(out)) throw { message: '翻譯結果格式不正確' };
    for (const r of out) { const m = list[+r.i]; if (!m) continue; await A.save({ ...m, lang: String(r.lang || '').slice(0, 8), tr: String(r.tr || ''), notes: String(r.notes || ''), amb: String(r.ambiguous || ''), trBy: 'Claude', trAt: new Date().toISOString() }); }
    return true;
  }
  async function summarize(date, mid) {
    const S = ai(), list = A.all('dmmsg').filter(m => m.date === date && (m.memberId || 'none') === (mid || 'none')).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
    if (!list.length) return;
    const id = dayId(date, mid), old = A.get(id) || {}, base = { ...old, kind: 'dmday', date, memberId: mid || '', groupId: list[0].groupId || '', count: list.length, favCount: list.filter(m => m.fav).length };
    if (!S) { await A.save({ ...base, stale: true }, id); return; }
    const r = await S.json(`以下是使用者自行匯入的一位藝人在 ${date} 的訊息（已依時間排序，可能是外文）。請用繁體中文做「每日摘要」。${AI_RULES}
回傳 JSON 物件（沒有的項目給空陣列或空字串）：
{"topics":["主要話題"],"shared":"分享的日常（只寫訊息中明確提到的）","work":["提到的公開工作或活動資訊"],"music":["提到的音樂、歌曲、專輯"],"events":["提到的公開活動或行程（只限已公開的）"],"fun":["有趣或值得收藏的內容"],"tone":"整體語氣（依文字表面描述，不推測心理）","dates":["提到的重要日期，格式：日期＋事項"]}
訊息：
${JSON.stringify(list.map(m => ({ time: m.time || '', text: m.orig, tr: m.tr || '' })))}`, { modelTier: 'default' });
    const arr = v => Array.isArray(v) ? v.map(String).slice(0, 12) : [];
    await A.save({ ...base, stale: false, summary: { topics: arr(r.topics), shared: String(r.shared || ''), work: arr(r.work), music: arr(r.music), events: arr(r.events), fun: arr(r.fun), tone: String(r.tone || ''), dates: arr(r.dates) }, sumBy: 'Claude', sumAt: new Date().toISOString(), sumFrom: list.length }, id);
  }
  const busy = async (label, fn) => { A.toast(label, 60000); try { await fn(); A.toast('完成'); } catch (e) { aiErr(e); } A.render(); };

  /* ---------- import ---------- */
  const parse = (txt, mode) => {
    const chunks = mode === 'para' ? txt.split(/\n\s*\n/) : txt.split('\n');
    return chunks.map(s => s.trim()).filter(Boolean).map(s => { const m = s.match(/^\[?(\d{1,2}:\d{2})(?::\d{2})?\]?\s*[-–:：]?\s*([\s\S]*)$/); return m ? { time: m[1].padStart(5, '0'), orig: m[2].trim() } : { time: '', orig: s }; }).filter(x => x.orig);
  };
  A.actions.dmImport = () => {
    const can = !!ai(), img = can && A.sampleImages !== false;
    const ov = A.sheet('匯入 DM 訊息', `<form class="f">
      <p class="muted small">只匯入你自己訂閱、合法取得的訊息。內容只存在你的帳號裡，不會公開或分享。本 App 沒有串接任何訊息平台，不會自動抓取訊息。</p>
      <label class="fld half"><span>團體</span><select id="dmG">${A.groupOpts().map(([v, l]) => `<option value="${esc(v)}"${v === (A.cur() !== 'all' ? A.cur() : '') ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
      <label class="fld half"><span>成員</span><select id="dmM"><option value="">（未指定）</option>${A.members().map(m => `<option value="${esc(m.id)}" data-g="${esc(m.groupId)}">${esc(m.name)}</option>`).join('')}</select></label>
      <label class="fld half"><span>訊息日期</span><input type="date" id="dmD" value="${A.today()}"></label>
      <label class="fld half"><span>分段方式</span><select id="dmS"><option value="line">每行一則</option><option value="para">空行分隔一則</option></select></label>
      <div class="fld"><span>匯入方式</span><div class="row"><label class="btn sm">截圖辨識${img ? '' : '（需要 Claude）'}<input type="file" accept="image/*" multiple hidden id="dmImg"${img ? '' : ' disabled'}></label><label class="btn sm">匯入文字檔（.txt / .csv / .json）<input type="file" accept=".txt,.csv,.json,text/plain,application/json" hidden id="dmFile"></label></div></div>
      <label class="fld"><span>訊息內容（可直接貼上；行首可加時間，例如「21:05 안녕」）</span><textarea id="dmT" rows="8" placeholder="貼上訊息…"></textarea></label>
      <label class="chk"><input type="checkbox" id="dmPaid" checked> 付費會員內容（只有我看得到）</label>
      ${can ? '<label class="chk"><input type="checkbox" id="dmAuto" checked> 儲存後自動翻譯並產生每日摘要（使用你的 Claude 用量）</label>' : '<p class="muted small">這個檢視沒有 Claude 可用，訊息會先保存原文，譯文可以手動填寫。</p>'}
      <div id="dmPrev" class="muted small"></div>
      <div class="fbar"><button type="button" class="btn" data-x="cancel">取消</button><button class="btn pri" type="submit">儲存訊息</button></div></form>`);
    const $o = s => ov.querySelector(s), T = $o('#dmT');
    const filt = () => { const g = $o('#dmG').value; ov.querySelectorAll('#dmM option[data-g]').forEach(o => o.hidden = !!g && o.dataset.g !== g); };
    $o('#dmG').addEventListener('change', filt); filt();
    const prev = () => { const n = parse(T.value, $o('#dmS').value).length; $o('#dmPrev').textContent = n ? `將匯入 ${n} 則訊息` : ''; };
    T.addEventListener('input', prev); $o('#dmS').addEventListener('change', prev);
    ov.querySelector('[data-x=cancel]').onclick = () => ov.close();
    $o('#dmFile').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; let t = await f.text(); if (/\.json$/i.test(f.name)) { try { const j = JSON.parse(t); const arr = Array.isArray(j) ? j : j.messages || []; t = arr.map(m => typeof m === 'string' ? m : `${m.time ? m.time + ' ' : ''}${m.text || m.message || m.content || ''}`).join('\n'); $o('#dmS').value = 'line'; } catch (x) { A.toast('JSON 格式無法讀取，已以純文字匯入'); } } else if (/\.csv$/i.test(f.name)) { t = t.split('\n').map(l => l.split(',').slice(-2).join(' ')).join('\n'); } T.value = (T.value ? T.value + '\n' : '') + t.trim(); prev(); });
    $o('#dmImg').addEventListener('change', async e => {
      const files = [...e.target.files]; if (!files.length) return; const S = ai(); if (!S) return;
      $o('#dmPrev').textContent = `正在辨識 ${files.length} 張截圖…`;
      try {
        const r = await S.json(`這些是聊天訊息截圖（使用者自己合法取得）。請逐字抄錄藝人發出的訊息文字，不要翻譯、不要補字、不要摘要。忽略介面按鈕、使用者自己的回覆與系統文字。看不清楚的字用「[無法辨識]」。依截圖與時間順序回傳 JSON 陣列：[{"time":"HH:MM 或空字串","text":"原文"}]`, { images: files, modelTier: 'default' });
        const lines = (Array.isArray(r) ? r : []).map(m => `${m.time ? m.time + ' ' : ''}${String(m.text || '').replace(/\n/g, ' ')}`).filter(s => s.trim());
        T.value = (T.value ? T.value + '\n' : '') + lines.join('\n'); $o('#dmS').value = 'line'; prev();
        A.toast(`辨識出 ${lines.length} 則，請檢查內容後再儲存`, 4000);
      } catch (err) { $o('#dmPrev').textContent = ''; aiErr(err); }
    });
    ov.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault(); const list = parse(T.value, $o('#dmS').value); if (!list.length) return A.toast('請先貼上或匯入訊息');
      const date = $o('#dmD').value || A.today(), memberId = $o('#dmM').value, groupId = $o('#dmG').value || A.get(memberId)?.groupId || '', paid = $o('#dmPaid').checked, auto = $o('#dmAuto')?.checked;
      const imp = A.rid('imp'), saved = [];
      for (const [i, m] of list.entries()) saved.push(await A.save({ kind: 'dmmsg', date, memberId, groupId, time: m.time, orig: m.orig, paid, importId: imp, seq: i }));
      ov.close(); A.ui.f.dm = { ...(A.ui.f.dm || {}), mode: 'day' };
      if (auto && ai()) busy(`已存 ${saved.length} 則，正在翻譯與整理摘要…`, async () => { await translate(saved); await summarize(date, memberId); });
      else { await summarize(date, memberId); A.toast(`已匯入 ${saved.length} 則訊息`); A.render(); }
    });
  };

  /* ---------- views ---------- */
  const bubble = (m, show) => `<div class="bubble${m.fav ? ' fav' : ''}" style="margin-bottom:8px"><div class="row small muted"><b>${esc(mName(m.memberId))}</b><span>${esc(m.time || '')}</span>${m.lang ? `<span class="pill">${esc(LANG[m.lang] || m.lang)}</span>` : ''}${m.paid ? '<span class="pill">付費</span>' : ''}<span class="spacer"></span><button class="link" data-act="dmFav" data-id="${esc(m.id)}" aria-label="收藏">${m.fav ? '★' : '☆'}</button><button class="link" data-act="dmEdit" data-id="${esc(m.id)}">編輯</button></div>
    ${show !== 'tr' || !m.tr ? `<div class="orig">${esc(m.orig)}</div>` : ''}${show !== 'orig' && m.tr ? `<div class="tr"${show === 'tr' ? ' style="border:0;margin:0;padding:0"' : ''}>${esc(m.tr)}</div>` : show !== 'orig' ? '<div class="nt">尚未翻譯</div>' : ''}
    ${show !== 'orig' && m.notes ? `<div class="nt">註：${esc(m.notes)}</div>` : ''}${show !== 'orig' && m.amb ? `<div class="nt" style="color:#c2187a">⚠ 譯法可能不只一種：${esc(m.amb)}</div>` : ''}</div>`;
  const sumHtml = d => { const s = d.summary; if (!s) return `<p class="muted small">${d.stale ? '尚未產生摘要。' : ''}${ai() ? '按「產生摘要」由 Claude 依匯入內容整理。' : '這個檢視沒有 Claude，可手動寫下摘要。'}</p>`;
    const L = (t, a) => a && a.length ? `<p><b>${t}</b>　${a.map(esc).join('、')}</p>` : '';
    return `${L('話題', s.topics)}${s.shared ? `<p><b>分享的日常</b>　${esc(s.shared)}</p>` : ''}${L('公開工作資訊', s.work)}${L('音樂', s.music)}${L('提到的活動', s.events)}${L('有趣內容', s.fun)}${s.tone ? `<p><b>語氣</b>　${esc(s.tone)}</p>` : ''}${L('重要日期', s.dates)}
      <p class="muted small">依實際匯入的 ${d.sumFrom || d.count} 則訊息整理${d.sumBy === 'Claude' ? '（Claude 產生）' : d.sumBy === 'me' ? '（手動）' : ''}${d.count !== d.sumFrom && d.sumFrom ? `；之後又匯入了 ${d.count - d.sumFrom} 則，可重新產生` : ''}。</p>`; };

  A.views.dm = () => {
    const f = A.ui.f.dm || {}, mode = f.mode || 'day', show = f.show || 'both';
    let h = `<div class="sec row"><h1>DM 翻譯與每日摘要</h1><span class="spacer"></span><button class="btn sm" data-act="dmLockToggle">${A.settings().dmLock ? '已啟用私人鎖' : '設定私人鎖'}</button><button class="btn pri sm" data-act="dmImport">＋ 匯入訊息</button></div>`;
    h += `<div class="card sec small">本 App 沒有串接任何訊息平台，<b>不會自動取得訊息</b>；只有在你匯入、或按「更新摘要」時才會整理。只匯入你自己合法取得的內容，付費內容僅供本人查看，請勿公開散布。${ai() ? '翻譯與摘要由 Claude 處理，會使用你的 Claude 用量。' : '目前沒有 Claude 可用：可保存原文並手動填寫譯文與摘要。'}</div>`;
    if (locked()) return h + `<div class="card lockscr" style="text-align:center"><p>DM 收藏已上鎖</p><button class="btn pri" data-act="unlockDiary">輸入密碼解鎖</button></div>`;
    h += A.seg('dm', 'mode', [['day', '每日摘要'], ['cal', '月曆'], ['all', '全部訊息'], ['fav', '收藏']], mode);
    h += `<div class="filters"><select data-chg="filt" data-k="dm.member" aria-label="成員"><option value="">全部成員</option>${A.members(A.cur()).map(m => `<option value="${esc(m.id)}"${f.member === m.id ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}</select><select data-chg="filt" data-k="dm.show" aria-label="顯示"><option value="both"${show === 'both' ? ' selected' : ''}>原文＋翻譯</option><option value="tr"${show === 'tr' ? ' selected' : ''}>只看翻譯</option><option value="orig"${show === 'orig' ? ' selected' : ''}>只看原文</option></select>${mode === 'all' || mode === 'fav' ? `<input id="dmQ" type="search" placeholder="搜尋原文、翻譯" value="${esc(f.q || '')}" data-inp="filtInp" data-k="dm.q" aria-label="搜尋訊息">` : ''}</div>`;
    const all = msgs().filter(m => !f.member || m.memberId === f.member);
    if (!all.length) return h + A.empty('還沒有匯入任何訊息', 'dmImport', '＋ 匯入訊息');
    const days = A.all('dmday').filter(d => (A.cur() === 'all' || d.groupId === A.cur()) && (!f.member || d.memberId === f.member)).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (a.memberId || '').localeCompare(b.memberId || ''));
    const dcard = d => `<div class="card tap sec" data-act="dmDay" data-id="${esc(d.id)}"><div class="row"><b>${A.fmtD(d.date)}</b><span class="pill" style="background:${esc(A.get(d.memberId)?.color || '')}33">${esc(mName(d.memberId))}</span><span class="muted small">${d.count} 則${d.favCount ? `・收藏 ${d.favCount}` : ''}</span></div><div class="small" style="margin-top:6px">${d.summary ? esc((d.summary.topics || []).join('、') || d.summary.shared || '') : '<span class="muted">尚未產生摘要</span>'}</div></div>`;
    if (mode === 'day') { const pending = days.filter(d => d.stale || (d.sumFrom && d.sumFrom !== d.count)); return h + (pending.length && ai() ? `<div class="row sec"><span class="small">${pending.length} 天的摘要需要更新</span><button class="btn sm" data-act="dmRefreshAll">更新摘要</button></div>` : '') + (days.map(dcard).join('') || A.empty('沒有每日摘要')); }
    if (mode === 'cal') { const ym = f.month || A.ym(A.today()), cells = {}; days.filter(d => A.ym(d.date) === ym).forEach(d => { cells[d.date] = (cells[d.date] || '') + `<i style="--c:${esc(A.get(d.memberId)?.color || '#ff5fae')}">${esc(mName(d.memberId))} ${d.count}</i>`; }); const sel = f.day; return h + `<div class="card sec">${A.monthNav('dm', ym)}<div style="margin-top:10px">${A.calendar(ym, cells, 'dmCalDay')}</div></div>${sel ? days.filter(d => d.date === sel).map(dcard).join('') || `<p class="muted">${A.fmtD(sel)} 沒有訊息</p>` : ''}`; }
    const q = (f.q || '').toLowerCase(); const rows = all.filter(m => (mode !== 'fav' || m.fav) && (!q || (m.orig + ' ' + (m.tr || '')).toLowerCase().includes(q))).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
    let last = ''; return h + `<div class="sec">${rows.slice(0, 300).map(m => { const hd = m.date !== last ? `<h3 style="margin:14px 0 6px">${A.fmtD(m.date)}</h3>` : ''; last = m.date; return hd + bubble(m, show); }).join('') || A.empty(mode === 'fav' ? '還沒有收藏的訊息' : '沒有符合的訊息')}${rows.length > 300 ? '<p class="muted small">只顯示最新 300 則，請用搜尋縮小範圍</p>' : ''}</div>`;
  };
  A.actions.dmCalDay = d => { (A.ui.f.dm ||= {}).day = d; A.render(); };
  A.actions.dmDay = id => {
    if (locked()) return A.actions.unlockDiary();
    const d = A.get(id); if (!d) return; const show = (A.ui.f.dm || {}).show || 'both';
    const list = A.all('dmmsg').filter(m => m.date === d.date && (m.memberId || '') === (d.memberId || '')).sort((a, b) => (a.time || '').localeCompare(b.time || '') || (a.seq || 0) - (b.seq || 0));
    const untr = list.filter(m => !m.tr).length;
    const ov = A.sheet(`${A.fmtD(d.date)}・${mName(d.memberId)}`, `${A.win('每日摘要', sumHtml(d), { id: 'dmsum' })}
      <div class="row sec">${ai() ? `<button class="btn sm" data-x="sum">${d.summary ? '重新產生摘要' : '產生摘要'}</button>${untr ? `<button class="btn sm" data-x="tr">翻譯 ${untr} 則未翻譯訊息</button>` : ''}` : ''}<button class="btn sm" data-x="manual">手動編輯摘要</button><button class="btn sm" data-x="diary">加入拼貼日記</button><button class="btn sm dan" data-x="del">刪除這天的訊息</button></div>
      <h3>訊息（${list.length}）</h3>${list.map(m => bubble(m, show)).join('')}`);
    ov.querySelector('.sheet').classList.add('wide');
    ov.addEventListener('click', async e => {
      const x = e.target.closest('[data-x]')?.dataset.x; if (e.target.closest('[data-act]')) { ov.close(); return; } if (!x) return;
      if (x === 'sum') { ov.close(); busy('正在整理摘要…', () => summarize(d.date, d.memberId)); }
      if (x === 'tr') { ov.close(); busy('正在翻譯…', async () => { await translate(list.filter(m => !m.tr)); }); }
      if (x === 'diary') { ov.close(); A.newCollageFrom({ title: `${mName(d.memberId)} 的 DM ${A.fmtD(d.date)}`, date: d.date, groupId: d.groupId, add: [{ type: 'dm', ref: d.id }] }); }
      if (x === 'manual') { ov.close(); manual(d); }
      if (x === 'del') { if (!await A.ask(`刪除 ${A.fmtD(d.date)} ${mName(d.memberId)} 的 ${list.length} 則訊息與摘要？`, '刪除')) return; for (const m of list) await A.del(m.id); await A.del(d.id); ov.close(); A.toast('已刪除'); }
    });
  };
  const manual = d => { const s = d.summary || {}, j = a => (a || []).join('、'), sp = v => (v || '').split(/[、,，\n]/).map(x => x.trim()).filter(Boolean);
    A.form({ title: '手動編輯每日摘要', values: { topics: j(s.topics), shared: s.shared, work: j(s.work), music: j(s.music), events: j(s.events), fun: j(s.fun), tone: s.tone, dates: j(s.dates) }, top: '<p class="muted small">請只寫訊息中實際出現的內容。多個項目用頓號分隔。</p>',
      fields: [{ n: 'topics', l: '話題' }, { n: 'shared', l: '分享的日常', t: 'textarea' }, { n: 'work', l: '公開工作資訊' }, { n: 'music', l: '音樂' }, { n: 'events', l: '提到的活動' }, { n: 'fun', l: '有趣內容' }, { n: 'tone', l: '語氣' }, { n: 'dates', l: '重要日期' }],
      onSave: async v => { await A.save({ ...A.get(d.id), stale: false, sumBy: 'me', sumAt: new Date().toISOString(), sumFrom: d.count, summary: { topics: sp(v.topics), shared: v.shared || '', work: sp(v.work), music: sp(v.music), events: sp(v.events), fun: sp(v.fun), tone: v.tone || '', dates: sp(v.dates) } }); A.toast('摘要已儲存'); } }); };
  A.actions.dmRefreshAll = () => { const days = A.all('dmday').filter(d => d.stale || (d.sumFrom && d.sumFrom !== d.count)); busy(`正在更新 ${days.length} 天的摘要…`, async () => { for (const d of days.slice(0, 10)) { const un = A.all('dmmsg').filter(m => m.date === d.date && (m.memberId || '') === (d.memberId || '') && !m.tr); if (un.length) await translate(un); await summarize(d.date, d.memberId); } }); };
  A.actions.dmFav = async id => { const m = A.get(id); if (!m) return; await A.save({ ...m, fav: !m.fav }); const d = A.get(dayId(m.date, m.memberId)); if (d) await A.save({ ...d, favCount: A.all('dmmsg').filter(x => x.date === m.date && (x.memberId || '') === (m.memberId || '') && x.fav).length }); };
  A.editors.dmmsg = A.actions.dmEdit = id => { const m = A.get(id); if (!m) return;
    A.form({ title: '編輯訊息', values: m, fields: [{ n: 'date', l: '日期', t: 'date', half: true }, { n: 'time', l: '時間', t: 'time', half: true }, { n: 'memberId', l: '成員', t: 'select', o: [['', '（未指定）'], ...A.members().map(x => [x.id, x.name])], half: true }, { n: 'lang', l: '語言', t: 'select', o: [['', '—'], ...Object.entries(LANG)], half: true }, { n: 'orig', l: '原文', t: 'textarea', req: true }, { n: 'tr', l: '繁體中文翻譯', t: 'textarea' }, { n: 'notes', l: '用語註解', t: 'textarea' }, { n: 'amb', l: '翻譯不確定之處', t: 'textarea' }, { n: 'fav', l: '收藏', t: 'check' }, { n: 'paid', l: '付費會員內容', t: 'check' }],
      onSave: async v => { const changed = v.date !== m.date || (v.memberId || '') !== (m.memberId || ''); await A.save({ ...m, ...v, trBy: v.tr !== m.tr ? 'me' : m.trBy, groupId: A.get(v.memberId)?.groupId || m.groupId }); if (changed) { await summarize(m.date, m.memberId).catch(() => {}); await summarize(v.date, v.memberId).catch(() => {}); } },
      onDelete: async () => { await A.del(id); const left = A.all('dmmsg').filter(x => x.date === m.date && (x.memberId || '') === (m.memberId || '')); const d = A.get(dayId(m.date, m.memberId)); if (d) left.length ? await A.save({ ...d, count: left.length }) : await A.del(d.id); } }); };
  A.actions.dmLockToggle = async () => { const on = !A.settings().dmLock; if (on && !A.settings().pinHash) { A.toast('先設定一組密碼'); return A.actions.setPin(); } await A.setSettings({ dmLock: on }); if (on) A.session.diaryUnlocked = false; A.toast(on ? 'DM 收藏已上鎖（和私人日記共用密碼）' : '已取消 DM 私人鎖'); A.render(); };
  // "update when the app opens": summaries whose message count changed are marked for refresh, never fetched from anywhere
  A.dmLatest = () => A.all('dmday').filter(d => !locked() && (A.cur() === 'all' || d.groupId === A.cur())).sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
})(App);
