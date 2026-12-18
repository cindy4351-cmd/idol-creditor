/* 追星手帳 — 公開活動追蹤、提醒、月曆 */
(function (A) {
  const { esc } = A;
  const DL = [['saleAt', '售票開始'], ['lotteryEnd', '抽選申請截止'], ['payBy', '付款期限'], ['pickupAt', '取票／取貨']];
  const REM = [[0, '活動開始時'], [60, '1 小時前'], [1440, '前一天'], [4320, '三天前'], [10080, '一週前']];
  A.DL = DL;

  // all dated occurrences (events, their deadlines, birthdays, anniversaries) between two Dates
  A.occurrences = (from, to, scoped = true) => {
    const out = [], inR = d => d && d >= from && d <= to;
    const evs = scoped ? A.scoped('event') : A.all('event');
    evs.forEach(ev => {
      const s = A.parse(ev.start); if (inR(s)) out.push({ key: ev.id, at: s, title: ev.title, type: ev.type, ev, main: true });
      DL.forEach(([k, l]) => { const d = A.parse(ev[k]); if (inR(d)) out.push({ key: ev.id + ':' + k, at: d, title: `${l}：${ev.title}`, type: '售票／抽選', ev, dl: l }); });
    });
    const yrs = []; for (let y = from.getFullYear(); y <= to.getFullYear(); y++) yrs.push(y);
    const annual = (date, title, gid, key) => yrs.forEach(y => { const [, m, d] = date.split('-').map(Number), at = new Date(y, m - 1, d); if (inR(at)) out.push({ key: key + ':' + y, at, title: title(y - +date.slice(0, 4)), type: '生日／紀念日', groupId: gid, auto: true }); });
    A.members(scoped ? A.cur() : 'all').forEach(m => m.birthday && annual(m.birthday, () => `${m.name} 生日`, m.groupId, 'bd' + m.id));
    A.groups().filter(g => !scoped || A.cur() === 'all' || g.id === A.cur()).forEach(g => g.debut && annual(g.debut, n => `${g.name} ${n > 0 ? '出道 ' + n + ' 週年' : '出道日'}`, g.id, 'an' + g.id));
    const fl = A.settings().follow;
    return out.filter(o => !fl || !fl.types?.length || fl.types.includes(o.type) || o.dl).sort((a, b) => a.at - b.at);
  };
  const cdText = at => { const d = A.daysUntil(A.dstr(at)); return d === 0 ? '今天' : d > 0 ? `D-${d}` : `D+${-d}`; };
  A.cdText = cdText;
  const occCard = o => {
    const ev = o.ev, gid = ev ? ev.groupId : o.groupId;
    return `<div class="li ev" style="--c:${esc(A.gColor(gid))}" ${ev ? `data-act="showEvent" data-id="${esc(ev.id)}"` : ''}><div class="t"><b>${esc(o.title)}</b><span class="muted small">${A.fmtD(A.dstr(o.at))}（${A.wk(A.dstr(o.at))}）${o.at.getHours() || o.at.getMinutes() ? ' ' + A.pad(o.at.getHours()) + ':' + A.pad(o.at.getMinutes()) : ''}・${esc(o.type || '')}${gid ? '・' + esc(A.gName(gid)) : ''}</span></div><span class="cd" style="font-size:18px">${cdText(o.at)}</span></div>`;
  };
  A.occCard = occCard;

  A.views.events = () => {
    const f = A.ui.f.events || {}, tab = f.tab || 'up', now = new Date(); now.setHours(0, 0, 0, 0);
    let h = `<div class="sec"><div class="row"><h1>活動</h1><span class="spacer"></span><button class="btn sm" data-act="followSet">追蹤設定</button><button class="btn pri sm" data-act="editEvent">＋ 新增活動</button></div></div>
      <div class="notice small sec">自動資訊追蹤尚未串接外部來源，本頁不會自動抓取或假裝取得官方即時資訊。請從官方網站、官方社群或售票平台的公開公告手動新增，並附上來源網址；系統只收錄藝人主動公開的官方活動。</div>`;
    h += A.seg('events', 'tab', [['up', '即將到來'], ['cal', '月曆'], ['tl', '時間軸'], ['past', '已結束']], tab);
    if (tab === 'cal') {
      const ym = f.month || A.ym(A.today()), [y, m] = ym.split('-').map(Number);
      const occ = A.occurrences(new Date(y, m - 2, 20), new Date(y, m, 10, 23, 59)), cells = {};
      occ.forEach(o => { const k = A.dstr(o.at); cells[k] = (cells[k] || '') + `<i style="background:${esc(A.gColor(o.ev ? o.ev.groupId : o.groupId))}33">${esc(o.title)}</i>`; });
      const sel = f.day || A.today(), dayOcc = occ.filter(o => A.dstr(o.at) === sel);
      return h + `<div class="sec card">${A.monthNav('events', ym)}<div style="margin-top:10px">${A.calendar(ym, cells, 'evDay')}</div></div>
        <div class="sechd"><h2>${A.fmtD(sel)}</h2><button class="link" data-act="editEvent" data-id="" data-day="${sel}">＋ 這天新增</button></div><div class="list">${dayOcc.map(occCard).join('') || '<p class="muted">這天沒有活動</p>'}</div>`;
    }
    if (tab === 'past') {
      const occ = A.occurrences(new Date(2000, 0, 1), new Date(now - 1)).filter(o => !o.auto).reverse();
      return h + `<div class="list sec">${occ.slice(0, 200).map(occCard).join('') || A.empty('沒有已結束的活動')}</div>`;
    }
    const end = new Date(now); end.setFullYear(end.getFullYear() + 1);
    const occ = A.occurrences(now, end);
    if (tab === 'tl') {
      const byM = {}; occ.forEach(o => (byM[A.ym(A.dstr(o.at))] ||= []).push(o));
      return h + (Object.keys(byM).length ? Object.entries(byM).map(([ym, l]) => `<div class="sec"><h2>${ym.replace('-', ' 年 ')} 月</h2><div class="tl" style="margin-top:10px">${l.map(o => `<div class="ti">${occCard(o)}</div>`).join('')}</div></div>`).join('') : A.empty('未來一年還沒有活動', 'editEvent', '＋ 新增活動'));
    }
    const next = occ.find(o => o.main) || occ[0];
    return h + (next ? `<div class="sec cover" style="--ac:${esc(A.gColor(next.ev ? next.ev.groupId : next.groupId))}"><div class="small">下一個活動</div><h2 style="font-size:24px;margin:4px 0">${esc(next.title)}</h2><div class="row"><span>${A.fmtDT(next.ev && next.main ? next.ev.start : A.dstr(next.at))}</span><span class="spacer"></span><span class="big">${cdText(next.at)}</span></div></div>` : '') +
      `<div class="list sec">${occ.slice(0, 80).map(occCard).join('') || A.empty('還沒有追蹤中的活動，從官方公告新增第一個吧', 'editEvent', '＋ 新增活動')}</div>
      <div class="row sec"><button class="btn" data-act="exportICS">加入手機行事曆（.ics，含提醒）</button><button class="btn" data-act="askNotify">開啟通知</button></div>`;
  };
  A.actions.evDay = d => { (A.ui.f.events ||= {}).day = d; A.render(); };

  A.actions.showEvent = id => {
    const ev = A.get(id); if (!ev) return;
    const mem = (ev.memberIds || []).map(A.get).filter(Boolean);
    const src = A.safeUrl(ev.sourceUrl);
    const ov = A.sheet(ev.title, `<div class="cover" style="--ac:${esc(A.gColor(ev.groupId))};min-height:140px"><div class="small">${esc(ev.type)}</div><div class="row"><b style="font-size:20px">${A.fmtDT(ev.start)}</b><span class="spacer"></span><span class="big">${cdText(A.parse(ev.start))}</span></div></div>
      <div class="sec list">${ev.place ? `<div><b>地點</b>　${esc(ev.place)}</div>` : ''}${ev.groupId ? `<div><b>團體</b>　${esc(A.gName(ev.groupId))}</div>` : ''}${mem.length ? `<div><b>成員</b>　${mem.map(m => esc(m.name)).join('、')}</div>` : ''}
      ${DL.filter(([k]) => ev[k]).map(([k, l]) => `<div><b>${l}</b>　${A.fmtDT(ev[k])}　<span class="pill">${cdText(A.parse(ev[k]))}</span></div>`).join('')}
      <div><b>提醒</b>　${(ev.remind || []).map(r => REM.find(x => x[0] === +r)?.[1] || r + ' 分鐘前').join('、') || '未設定'}${ev.customHrs ? `、${ev.customHrs} 小時前` : ''}</div>
      ${ev.note ? `<div style="white-space:pre-wrap">${esc(ev.note)}</div>` : ''}
      <div class="src">資訊來源：${src ? `<a href="${esc(src)}" target="_blank" rel="noopener">${esc(ev.sourceName || src)}</a>` : esc(ev.sourceName || '使用者手動新增（未附來源）')}<br>資訊更新時間：${A.fmtDT(ev.infoUpdated) || A.fmtDT(ev.updated?.slice(0, 16))}</div></div>
      <div class="fbar">${A.attendBtn ? A.attendBtn('ev:' + ev.id, ev.start) : ''}<button class="btn" data-act="evToTicket" data-id="${esc(ev.id)}">建立演唱會票根</button><button class="btn pri" data-act="editEvent" data-id="${esc(ev.id)}">編輯</button></div>`);
    ov.addEventListener('click', e => { if (e.target.closest('[data-act]')) ov.close(); });
  };
  A.actions.evToTicket = id => { const ev = A.get(id); A.editors.ticket(null, { concert: ev.title, groupId: ev.groupId, memberIds: ev.memberIds, datetime: ev.start, venue: ev.place }); };

  A.editors.event = A.actions.editEvent = (id, prefill, t) => {
    if (prefill && prefill.dataset) { t = prefill; prefill = null; }
    const ev = (typeof id === 'string' && A.get(id)) || {};
    const day = t?.dataset?.day;
    A.form({
      title: ev.id ? '編輯活動' : '新增公開活動', key: 'event', id: ev.id,
      values: { type: A.EVENT_TYPES[0], groupId: A.cur() !== 'all' ? A.cur() : '', remind: A.settings().remindDefault.map(String), start: day ? day + 'T19:00' : '', infoUpdated: A.nowLocal(), ...ev, ...(prefill || {}) },
      fields: [
        { n: 'title', l: '活動名稱', req: true },
        { n: 'type', l: '活動類型', t: 'select', o: A.EVENT_TYPES, half: true },
        { n: 'groupId', l: '團體', t: 'select', o: A.groupOpts(), half: true },
        { n: 'memberIds', l: '相關成員', t: 'chips', o: A.members().map(m => [m.id, m.name, m.groupId]) },
        { n: 'start', l: '開始時間', t: 'datetime', req: true, half: true },
        { n: 'end', l: '結束時間', t: 'datetime', half: true },
        { n: 'place', l: '地點／平台', ph: '場館、電視台、直播平台…' },
        ...DL.map(([k, l]) => ({ n: k, l, t: 'datetime', half: true })),
        { n: 'remind', l: '提醒時間', t: 'chips', o: REM.map(([v, l]) => [String(v), l]) },
        { n: 'customHrs', l: '自訂提醒（活動前幾小時）', t: 'number', half: true },
        { n: 'infoUpdated', l: '資訊更新時間', t: 'datetime', half: true },
        { n: 'sourceUrl', l: '原始資訊來源網址', t: 'url', ph: 'https://（官方網站、官方社群、售票平台）', hint: '每筆活動都建議附上官方來源' },
        { n: 'sourceName', l: '來源名稱', ph: '例：官方 X 帳號公告' },
        { n: 'note', l: '備註', t: 'textarea' }
      ],
      onSave: async v => {
        if (v.sourceUrl && !A.safeUrl(v.sourceUrl)) { A.toast('來源網址請以 https:// 開頭'); return false; }
        await A.save({ ...ev, ...v, kind: 'event' }); A.toast('活動已儲存');
      },
      onDelete: ev.id ? () => A.del(ev.id) : null
    });
  };
  A.actions.followSet = () => {
    const fl = A.settings().follow || {};
    A.form({ title: '追蹤設定', values: fl, top: '<p class="muted small fld">選擇想在活動頁與提醒中看到的活動類型（不選代表全部）。追蹤的人物以你新增的團體與成員為準。</p>',
      fields: [{ n: 'types', l: '追蹤的活動類型', t: 'chips', o: A.EVENT_TYPES }, { n: 'rd', l: '新活動的預設提醒', t: 'chips', o: REM.map(([v, l]) => [String(v), l]) }],
      values: { ...fl, rd: A.settings().remindDefault.map(String) },
      onSave: v => { A.setSettings({ follow: { types: v.types }, remindDefault: v.rd.map(Number) }); A.toast('已更新'); } });
  };

  /* ---------- reminders ---------- */
  A.dueReminders = () => {
    const now = new Date(), out = [];
    A.all('event').forEach(ev => {
      const offs = (ev.remind || []).map(Number).concat(ev.customHrs ? [ev.customHrs * 60] : []);
      const pts = [[ev.start, ev.title]].concat(DL.filter(([k]) => ev[k]).map(([k, l]) => [ev[k], `${l}：${ev.title}`]));
      pts.forEach(([when, title]) => { const at = A.parse(when); if (!at || at < now) return; offs.forEach(o => { if (now >= new Date(at - o * 60000)) out.push({ key: ev.id + when + o, title, at, ev }); }); });
    });
    (A.extraReminders || []).forEach(f => { try { out.push(...f(now)); } catch (e) {} });
    const seen = new Set(); return out.filter(r => !seen.has(r.title + r.at) && seen.add(r.title + r.at)).sort((a, b) => a.at - b.at);
  };
  A.checkReminders = () => {
    let shown; try { shown = JSON.parse(sessionStorage.getItem('fl.rem') || '[]'); } catch (e) { shown = []; }
    const fresh = A.dueReminders().filter(r => !shown.includes(r.key));
    if (!fresh.length) return;
    const r = fresh[0];
    A.toast(`提醒：${r.title}（${A.fmtDT(A.dstr(r.at) + 'T' + A.pad(r.at.getHours()) + ':' + A.pad(r.at.getMinutes()))}）`, 6000);
    try { if (window.Notification && Notification.permission === 'granted') fresh.forEach(x => new Notification('追星手帳提醒', { body: x.title })); } catch (e) {}
    try { sessionStorage.setItem('fl.rem', JSON.stringify(shown.concat(fresh.map(x => x.key)))); } catch (e) {}
  };
  A.actions.askNotify = async () => {
    try { if (!window.Notification) throw 0; const p = await Notification.requestPermission(); if (p !== 'granted') throw 0; A.toast('已開啟通知：頁面開啟時會跳出提醒'); }
    catch (e) { A.toast('這個檢視無法使用推播通知。建議點「加入手機行事曆」，由手機行事曆準時提醒。', 6000); }
  };
  A.actions.exportICS = () => {
    const f = d => { const x = A.parse(d); return x.getFullYear() + A.pad(x.getMonth() + 1) + A.pad(x.getDate()) + 'T' + A.pad(x.getHours()) + A.pad(x.getMinutes()) + '00'; };
    const tx = s => String(s || '').replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
    const evs = A.scoped('event'), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//fan-ledger//zh-TW', 'CALSCALE:GREGORIAN'];
    evs.forEach(ev => {
      const offs = (ev.remind || []).map(Number).concat(ev.customHrs ? [ev.customHrs * 60] : []);
      const pts = [[ev.start, ev.title, ev.end]].concat(DL.filter(([k]) => ev[k]).map(([k, l]) => [ev[k], `${l}：${ev.title}`]));
      pts.forEach(([when, title, end], i) => {
        if (!A.parse(when)) return;
        L.push('BEGIN:VEVENT', `UID:${ev.id}-${i}@fan-ledger`, `DTSTAMP:${f(A.nowLocal())}`, `DTSTART:${f(when)}`, `DTEND:${f(end && A.parse(end) ? end : new Date(A.parse(when).getTime() + 3600000))}`.replace('DTEND:' + 'Invalid', 'DTEND:'), `SUMMARY:${tx(title)}`, `LOCATION:${tx(ev.place)}`, `DESCRIPTION:${tx((ev.sourceName || '') + ' ' + (ev.sourceUrl || ''))}`);
        offs.forEach(o => L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${tx(title)}`, `TRIGGER:-PT${o}M`, 'END:VALARM'));
        L.push('END:VEVENT');
      });
    });
    L.push('END:VCALENDAR');
    if (!evs.length) return A.toast('目前沒有活動可匯出');
    A.saveFile(`追星活動_${A.today()}.ics`, L.join('\r\n'), 'text/calendar');
  };
})(App);
