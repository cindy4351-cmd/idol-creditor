/* OSHI ARCHIVE — 首頁、TMI、成就、我的、設定、資料 */
(function (A) {
  const { esc } = A;

  /* ---------- streak & daily ---------- */
  A.logDays = () => new Set(A.all('expense').map(e => e.logDay || e.date).filter(Boolean));
  A.streak = () => { const s = A.logDays(); let n = 0; const d = new Date(); if (!s.has(A.dstr(d))) d.setDate(d.getDate() - 1); while (s.has(A.dstr(d))) { n++; d.setDate(d.getDate() - 1); } return n; };
  A.maxStreak = () => { const days = [...A.logDays()].sort(); let best = 0, run = 0, prev = null; days.forEach(s => { const d = A.parse(s); run = prev && (d - prev) / 864e5 === 1 ? run + 1 : 1; best = Math.max(best, run); prev = d; }); return best; };
  const skin = () => { const s = A.streak(); return s >= 30 ? 'holo' : s >= 7 ? 'glitter' : ''; };
  const todayDoc = () => A.get('day_' + A.today().replace(/-/g, ''));

  A.dailyReward = async () => {
    if (todayDoc() || !A.logDays().has(A.today())) return;
    const s = A.settings(), all = A.all('tmi');
    let pool = all.filter(t => !t.unlockedAt);
    if (s.tmiMode === 'group' && s.tmiGroup) pool = pool.filter(t => t.groupId === s.tmiGroup);
    if (s.tmiMode === 'bias') { const bias = new Set(A.all('member').filter(m => m.role === 'bias').map(m => m.id)); const bp = pool.filter(t => bias.has(t.memberId)); if (bp.length) pool = bp; }
    let pick = pool[Math.floor(Math.random() * pool.length)], replay = false;
    if (!pick && all.length) { pick = all[Math.floor(Math.random() * all.length)]; replay = true; }
    await A.save({ kind: 'day', date: A.today(), tmiId: pick ? pick.id : '', replay }, 'day_' + A.today().replace(/-/g, ''));
    if (pick && !pick.unlockedAt) await A.save({ ...pick, unlockedAt: new Date().toISOString() });
    A.revealTMI(pick ? pick.id : null, replay, true);
  };
  const cardBack = (t, replay) => {
    const m = A.get(t.memberId), src = A.safeUrl(t.sourceUrl);
    const st = { verified: '已查證公開資訊', historical: '已確認的歷史小知識', sample: '範例資料（虛構）' }[t.status] || '使用者整理';
    return `<div class="row small"><b>${esc(m ? m.name : A.gName(t.groupId) || 'TMI')}</b><span class="spacer"></span><span class="pill">${esc(t.type || 'TMI')}</span></div>
      <div class="tmic">${esc(t.content)}</div>
      <div class="src">來源：${src ? `<a href="${esc(src)}" target="_blank" rel="noopener">${esc(t.sourceName || src)}</a>` : esc(t.sourceName || '未附來源')}${t.publishedAt ? '<br>公開日期：' + A.fmtD(t.publishedAt) : ''}<br>資料狀態：${st}${replay ? '・今日暫無新卡，重溫已收藏的小知識' : ''}</div>`;
  };
  A.revealTMI = (id, replay, fresh) => {
    const t = id && A.get(id);
    if (!t) return A.sheet('今日 TMI', `<div class="empty">今天的儲值紀錄完成了！<br>不過 TMI 卡庫目前是空的。TMI 只收錄可查證的公開資訊，請到「TMI 圖鑑」新增附有來源的小知識，之後每天完成儲值紀錄就能抽一張。<br><button class="btn pri" data-act="nav" data-id="tmi">前往 TMI 圖鑑</button></div>`).addEventListener('click', e => e.target.closest('[data-act]') && A.closeTop());
    const ov = A.sheet(fresh ? '今日儲值紀錄獎勵' : 'TMI 卡片', `<p class="muted small" style="text-align:center">${fresh ? '點擊卡片翻面' : ''}</p><div class="flip${fresh ? '' : ' open'}" id="flip" style="--ac:${esc(A.get(t.memberId)?.color || A.gColor(t.groupId))}"><div class="in"><div class="fc">TODAY'S<br>TMI</div><div class="bk ${skin()}">${cardBack(t, replay)}</div></div></div>
      <div class="fbar" style="justify-content:center"><button class="btn" data-x="fav">${t.fav ? '取消收藏' : '♡ 加入最愛'}</button><button class="btn" data-x="share">複製分享文字</button></div>`);
    ov.querySelector('#flip').onclick = e => { if (!e.target.closest('a')) ov.querySelector('#flip').classList.add('open'); };
    ov.addEventListener('click', async e => {
      const x = e.target.closest('[data-x]'); if (!x) return;
      if (x.dataset.x === 'fav') { await A.save({ ...A.get(t.id), fav: !t.fav }); ov.close(); A.toast(t.fav ? '已取消' : '已加入最愛'); }
      else { const m = A.get(t.memberId); try { await navigator.clipboard.writeText(`【今日TMI】${m ? m.name + '：' : ''}${t.content}\n來源：${t.sourceName || ''} ${t.sourceUrl || ''}`); A.toast('已複製，可貼到社群分享'); } catch (err) { A.toast('無法複製'); } }
    });
  };

  /* ---------- home (reorderable modules) ---------- */
  const MODS = [['kitty', '債債貓'], ['todaySpend', '今日儲值'], ['monthBudget', '本月儲值額度'], ['todayAct', '今日追星活動'], ['monthPlan', '本月追星計畫'], ['concert', '下一場演唱會倒數'], ['stamp', '最新護照印章'], ['tmi', '今日 TMI'], ['dm', '今日 DM 摘要'], ['song', '本週最愛歌曲'], ['diary', '最新拼貼日記'], ['item', '最新收藏品'], ['pending', '待付款・預購'], ['upcoming', '即將到來']];
  A.HOME_MODS = MODS;
  const layout = () => { const L = A.settings().homeLayout || {}, keys = MODS.map(m => m[0]); const order = (L.order || []).filter(k => keys.includes(k)); keys.forEach(k => order.includes(k) || order.push(k)); return { order, hidden: L.hidden || [] }; };
  A.views.home = () => {
    const s = A.settings(), gid = A.cur(), g = A.get(gid), bias = gid !== 'all' ? A.bias(gid) : A.all('member').find(m => m.role === 'bias');
    if (!A.groups().length) return `<div class="sec">${A.win('WELCOME.EXE', `<div class="hero"><div><div class="y2k" style="font-size:clamp(40px,9vw,76px);line-height:.95">IDOL<br>CREDITOR</div><p style="font:400 13px var(--pix);margin:8px 0 0">NO MONEY, STILL MEOW. ♡</p><p>偶像債權管理局局長債債貓，陪你儲值、計畫、收藏與記錄追星生活。愛情可以盲目，帳目必須清楚。</p></div><div>${A.kittyFig ? A.kittyFig({ state: { lv: 0, def: A.LV_KITTY[0] }, size: 220 }) : ''}</div></div>`, { id: 'welcome' })}</div>
      <div class="grid sec">${A.win('從新增追星對象開始', `<p class="muted">團體、樂團、個人歌手或演員都可以，數量不限。每個團體都有自己的儲值、日記、收藏與活動空間。</p><button class="btn pri" data-act="editGroup">＋ 新增追星對象</button>`)}
      ${A.win('想先看看長怎樣？', `<p class="muted">載入一組虛構的範例資料（會標示「範例」），隨時可以一鍵清除。</p><button class="btn" data-act="loadSample">載入範例資料</button>`)}</div>`;
    const edit = !!(A.ui.f.home || {}).edit, { order, hidden } = layout();
    const bs = A.budgetState(), now = new Date(); now.setHours(0, 0, 0, 0); const today = A.today(), ym = A.ym(today);
    const cov = g?.cover || s.homeCover;
    let h = `<div class="sec">${A.win(g ? g.name.toUpperCase() + '.EXE' : 'IDOL_CREDITOR.EXE', `<div class="hero">${cov ? `<img src="${A.blob(cov)}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.25;border-radius:4px">` : ''}<div style="position:relative"><div style="font:400 13px var(--pix)">${s.profile.name ? esc(s.profile.name) + "'S " : 'MY '}FAN ROOM ✦</div><div class="y2k" style="font-size:clamp(34px,7vw,64px);line-height:1;margin:6px 0">${esc(g ? g.name : 'Idol Creditor')}</div>${bias ? `<div class="row small">${A.av(bias)}<span>本命 <b>${esc(bias.name)}</b></span></div>` : '<div class="small">全部團體</div>'}</div>
      <div style="position:relative;display:grid;gap:8px;justify-items:end"><div class="checker" style="width:100%;height:14px"></div><div class="row"><button class="btn pri" data-act="quickAdd">＋ 新增儲值</button><button class="btn" data-act="startMenu">所有功能</button></div><button class="link small" data-act="homeEdit">${edit ? '完成自訂' : '自訂首頁模組'}</button></div></div>`, { id: 'hero' })}</div>`;
    const rem = A.dueReminders().slice(0, 3);
    if (rem.length) h += `<div class="notice sec">${rem.map(r => `<div><b>提醒</b>　${esc(r.title)}・${A.fmtD(A.dstr(r.at))} ${A.pad(r.at.getHours())}:${A.pad(r.at.getMinutes())}（${A.cdText(r.at)}）</div>`).join('')}</div>`;
    const M = {
      kitty: () => A.kittyHome ? A.kittyHome() : ['', ''],
      todaySpend: () => { const rows = A.scoped('expense').filter(e => A.isSpent(e) && e.date === today), t = rows.reduce((x, e) => x + A.expTWD(e), 0), zero = A.scoped('expense').some(e => e.zero && e.date === today); return [`<div class="big">${A.money(t)}</div><div class="muted small">${rows.length ? rows.length + ' 筆儲值' : zero ? '今天是零儲值日 ✦' : '今天還沒有儲值紀錄'}・連續紀錄 ${A.streak()} 天</div><div class="row" style="margin-top:8px"><button class="btn pri sm" data-act="quickAdd">新增儲值</button>${rows.length || zero ? '' : '<button class="btn sm" data-act="zeroDay">今日零儲值</button>'}</div>`, 'ledger'];},
      monthBudget: () => [bs.b.m ? `<div class="big" style="color:${bs.mLeft < 0 ? 'var(--warn)' : 'inherit'}">${A.money(bs.mLeft)}</div><div class="muted small">剩餘儲值額度・本月儲值 ${A.money(bs.m)} / ${A.money(bs.b.m)}</div><div class="meter ${bs.mLeft < 0 ? 'over' : ''}" style="margin-top:8px"><i style="width:${Math.min(100, bs.m / bs.b.m * 100)}%"></i></div>` : `<div class="big">${A.money(bs.m)}</div><div class="muted small">本月儲值・尚未設定儲值預算</div><button class="link" data-act="editBudget" data-id="${esc(gid)}">設定儲值預算</button>`, 'ledger'],
      todayAct: () => { const end = new Date(now); end.setDate(end.getDate() + 1); const occ = A.occurrences(now, end), td = A.scoped('todo').filter(t => t.date === today); return [(occ.map(A.occCard).join('') + td.map(t => `<div class="li" data-act="editTodo" data-id="${esc(t.id)}"><div class="t"><b style="${t.done ? 'text-decoration:line-through' : ''}">${esc(t.title)}</b><span class="muted small">${esc(t.time || '')} 待辦</span></div></div>`).join('')) || '<p class="muted small">今天沒有排定的追星活動</p>', 'plan'];},
      monthPlan: () => { const D = A.monthData(ym), p = A.get(`plan_${ym.replace('-', '')}_${gid}`) || {}, done = D.todos.filter(t => t.done).length; return [`${p.goal ? `<p style="font-family:var(--hand);margin:0 0 6px">♡ ${esc(p.goal)}</p>` : '<p class="muted small" style="margin:0 0 6px">還沒寫本月目標</p>'}<div class="small">待辦 ${done}/${D.todos.length}・演唱會 ${D.concerts.length}・公開活動 ${D.publicEv.length}・發行 ${D.releases.length}・生日 ${D.bdays.length}</div>${D.todos.length ? `<div class="meter" style="margin-top:8px"><i style="width:${done / D.todos.length * 100}%"></i></div>` : ''}`, 'plan'];},
      concert: () => { const nc = A.scoped('event').filter(e => /演唱會/.test(e.type) && A.parse(e.start) >= now).sort((a, b) => a.start.localeCompare(b.start))[0] || A.scoped('ticket').filter(t => A.parse(t.datetime) >= now).sort((a, b) => a.datetime.localeCompare(b.datetime))[0]; return [nc ? `<div class="tap" data-act="${nc.kind === 'event' ? 'showEvent' : 'showTicket'}" data-id="${esc(nc.id)}"><div class="big">${A.cdText(A.parse(nc.start || nc.datetime))}</div><div class="small">${esc(nc.title || nc.concert)}</div><div class="muted small">${A.fmtDT(nc.start || nc.datetime)}</div></div>` : '<p class="muted small">還沒有即將到來的演唱會</p>', 'events']; },
      stamp: () => { const p = A.scoped('passport').sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0]; return [p ? `<div class="row tap" data-act="showStamp" data-id="${esc(p.id)}"><div style="width:84px">${A.stampSvg(p, 84)}</div><div><b>${esc(p.title)}</b><div class="muted small">${A.fmtD(p.date)}・${esc([p.city, A.countryName ? A.countryName(p.country) : p.country].filter(Boolean).join('・'))}</div><div class="small">共 ${A.scoped('passport').length} 枚印章</div></div></div>` : '<p class="muted small">參加活動後按「我參加了」，就會蓋上護照印章</p>', 'passport']; },
      tmi: () => { const td = todayDoc(), t = td && A.get(td.tmiId); return [t ? `<div class="mini" data-act="openTMI" data-id="${esc(t.id)}" style="aspect-ratio:auto;min-height:110px"><b>${esc(A.get(t.memberId)?.name || A.gName(t.groupId))}</b><p>${esc(t.content)}</p></div>` : td ? '<p class="muted small">今天已儲值紀錄，但 TMI 卡庫沒有卡片。到圖鑑新增附來源的小知識吧。</p>' : '<p class="muted small">完成今天第一筆儲值紀錄（或記錄零儲值日）就能翻開一張 TMI 卡片。</p>', 'tmi']; },
      dm: () => { const d = A.dmLatest && A.dmLatest(); return [A.settings().dmLock && !A.session.diaryUnlocked ? '<p class="muted small">DM 收藏已上鎖</p>' : d ? `<div class="tap" data-act="dmDay" data-id="${esc(d.id)}"><b>${esc(A.get(d.memberId)?.name || '')}</b> <span class="muted small">${A.fmtD(d.date)}${d.date === today ? '（今天）' : ''}・${d.count} 則</span><p class="small" style="margin:4px 0 0">${esc(d.summary ? (d.summary.topics || []).join('、') || d.summary.shared : '尚未產生摘要')}</p></div>` : '<p class="muted small">匯入自己訂閱的訊息後，會在這裡顯示每日摘要</p>', 'dm']; },
      song: () => { const w = A.get('wk_' + A.isoWeek().replace('-', '_')); return [w ? `<div class="tap" data-act="showWeekly" data-id="${esc(w.id)}">${A.songCardHtml(w)}</div>` : '<div class="row"><span class="disc"></span><div><b>本週還沒選歌</b><div class="muted small">週日晚上會提醒你</div></div></div><button class="btn sm" data-act="editWeekly" style="margin-top:8px">選本週最愛</button>', 'weekly']; },
      diary: () => { const d = A.scoped('diary').filter(x => !x.private || A.session.diaryUnlocked).sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0]; return [d ? `<div class="row tap" data-act="openDiary" data-id="${esc(d.id)}">${d.pages ? A.diaryThumb(d) : ''}<div><b style="font-family:var(--hand);font-size:18px">${esc(d.title || '無標題')}</b><div class="muted small">${A.fmtD(d.date)}${d.draft ? '・草稿' : ''}</div></div></div>` : '<button class="btn sm" data-act="editDiary">＋ 新拼貼日記</button>', 'diary']; },
      item: () => { const its = A.scoped('item').sort((a, b) => (b.created || '').localeCompare(a.created || '')).slice(0, 5); return [its.length ? `<div class="scroll">${its.map(i => `<div class="pc" style="width:84px" data-act="showItem" data-id="${esc(i.id)}">${i.front ? `<img src="${A.blob(i.front)}" alt="">` : `<div class="ph">${esc(i.name)}</div>`}${i.photoPending ? '<span class="need">待補照片</span>' : ''}<div class="nm">${esc(i.name)}</div></div>`).join('')}</div>` : '<p class="muted small">還沒有收藏品</p>', 'collect']; },
      pending: () => { const pend = A.scoped('expense').filter(e => ['unpaid', 'preorder'].includes(e.status)).sort((a, b) => (a.due || '9').localeCompare(b.due || '9')); return [pend.length ? `<div class="list">${pend.slice(0, 3).map(e => `<div class="li" data-act="editExpense" data-id="${esc(e.id)}"><div class="t"><b>${esc(e.title || A.catName(e.catId))}</b><span class="muted small">${A.PAY_STATUS[e.status]}${e.due ? '・期限 ' + A.fmtD(e.due) : ''}</span></div><div class="amt">${A.money(e.amount, e.currency)}</div></div>`).join('')}</div>` : '<p class="muted small">沒有待付款或預購中的儲值</p>', 'ledger']; },
      upcoming: () => { const end = new Date(now); end.setDate(end.getDate() + 60); return [`<div class="list">${A.occurrences(now, end).slice(0, 4).map(A.occCard).join('') || '<p class="muted small">60 天內沒有活動</p>'}</div>`, 'events']; }
    };
    const shown = order.filter(k => edit || !hidden.includes(k));
    h += `<div class="grid sec">${shown.map((k, i) => { let body, link; try { [body, link] = M[k](); } catch (e) { body = '<p class="muted small">暫時無法顯示</p>'; } const off = hidden.includes(k);
      const ctl = edit ? `<div class="row" style="margin-top:10px;border-top:1px dashed var(--line);padding-top:8px"><button class="btn sm" data-act="homeMove" data-id="${k}:-1"${i ? '' : ' disabled'} aria-label="往前">↑</button><button class="btn sm" data-act="homeMove" data-id="${k}:1"${i < shown.length - 1 ? '' : ' disabled'} aria-label="往後">↓</button><button class="btn sm" data-act="homeHide" data-id="${k}">${off ? '顯示' : '隱藏'}</button></div>` : '';
      return `<div style="${off ? 'opacity:.45;' : ''}${k === 'kitty' ? 'grid-column:1/-1' : ''}">${A.win(MODS.find(m => m[0] === k)[1], body + ctl, { id: 'hm_' + k, links: link && !edit ? `<a href="#${link}">更多</a>` : '' })}</div>`; }).join('')}</div>`;
    if (A.all('group').some(x => x.sample)) h += `<p class="sample">目前顯示的團體中含有虛構的範例資料，可到「我的 › 資料管理」一鍵清除。</p>`;
    return h;
  };
  A.actions.homeEdit = () => { const f = (A.ui.f.home ||= {}); f.edit = !f.edit; A.render(); };
  A.actions.homeMove = async id => { const [k, d] = id.split(':'), L = layout(), i = L.order.indexOf(k), j = i + +d; if (j < 0 || j >= L.order.length) return;[L.order[i], L.order[j]] = [L.order[j], L.order[i]]; await A.setSettings({ homeLayout: L }); };
  A.actions.homeHide = async k => { const L = layout(); L.hidden = L.hidden.includes(k) ? L.hidden.filter(x => x !== k) : [...L.hidden, k]; await A.setSettings({ homeLayout: L }); };
  A.actions.goPending = () => { (A.ui.f.ledger ||= {}).tab = 'pending'; A.go('ledger'); };
  A.actions.openTMI = id => A.revealTMI(id, todayDoc()?.replay, false);

  /* ---------- TMI library ---------- */
  A.views.tmi = () => {
    const s = A.settings(), all = A.scoped('tmi'), got = all.filter(t => t.unlockedAt), f = A.ui.f.tmi || {};
    const show = f.fav ? got.filter(t => t.fav) : got;
    return `<div class="sec"><div class="row"><h1>TMI 圖鑑</h1><span class="spacer"></span><button class="btn pri sm" data-act="editTMI">＋ 新增 TMI</button></div>
      <p class="notice small" style="margin-top:10px">TMI 只收錄可查證的公開資訊（官方訪談、節目發言、官方社群等），每張都需要附上來源與公開日期。本 App 不會自行產生藝人故事，也請勿收錄私人資訊或未經證實的傳聞。</p></div>
      <div class="grid sm sec"><div class="card"><div class="muted small">已解鎖</div><div class="big">${got.length} / ${all.length}</div></div><div class="card"><div class="muted small">連續儲值紀錄</div><div class="big">${A.streak()} 天</div><div class="muted small">7 天解鎖閃粉卡面・30 天解鎖全息卡面</div></div>
      <div class="card"><div class="muted small">抽卡模式</div><select class="btn" style="width:100%;margin-top:6px" data-chg="tmiMode" aria-label="抽卡模式"><option value="bias"${s.tmiMode === 'bias' ? ' selected' : ''}>本命優先</option><option value="all"${s.tmiMode === 'all' ? ' selected' : ''}>全團體隨機</option>${A.groups().map(g => `<option value="g:${esc(g.id)}"${s.tmiMode === 'group' && s.tmiGroup === g.id ? ' selected' : ''}>指定：${esc(g.name)}</option>`).join('')}</select></div></div>
      <div class="row">${A.seg('tmi', 'fav', [['', '全部已解鎖'], ['1', '我的最愛']], f.fav || '')}<span class="spacer"></span><label class="btn sm">匯入檔案（PDF／CSV）<input type="file" accept=".csv,text/csv,.json,application/json,.txt,.pdf,application/pdf" data-chg="importTMI" hidden></label><button class="btn sm" data-act="tmiTemplate">範本</button><button class="btn sm" data-act="tmiManage">管理卡庫（${all.length}）</button></div>
      ${all.length ? `<div class="grid sm sec" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr))">${show.map(t => `<div class="mini" data-act="openTMI" data-id="${esc(t.id)}" style="border-color:${esc(A.get(t.memberId)?.color || A.gColor(t.groupId))}"><b>${esc(A.get(t.memberId)?.name || A.gName(t.groupId))}${t.fav ? ' ♡' : ''}</b><p>${esc(t.content)}</p>${t.status === 'sample' ? '<span class="sample">範例</span>' : ''}</div>`).join('')}${f.fav ? '' : Array.from({ length: Math.min(12, all.length - got.length) }, () => '<div class="mini lock" aria-label="未解鎖">?</div>').join('')}</div>` : A.empty('卡庫還是空的。新增你從官方來源看到的小知識，之後每天完成儲值紀錄就會解鎖一張。', 'editTMI', '＋ 新增 TMI')}`;
  };
  A.actions.tmiMode = v => v.startsWith('g:') ? A.setSettings({ tmiMode: 'group', tmiGroup: v.slice(2) }) : A.setSettings({ tmiMode: v });
  A.actions.tmiManage = () => {
    const all = A.scoped('tmi');
    const ov = A.sheet('管理 TMI 卡庫', `<div class="notice small" style="margin-bottom:10px"><b>用檔案一次匯入</b><br>可以直接選 PDF（例如整理好的訪談、節目筆記），會自動切成一則一則並分類，確認後再匯入。也可以下載範本，用 Excel 或 Google 試算表填好存成 CSV（UTF-8）匯入；內容類型、團體空白時會自動判斷。每張卡都要附「來源名稱」和「公開日期」，沒有來源的列不會匯入。<div class="row" style="margin-top:8px"><button class="btn sm" data-act="tmiTemplate">下載填寫範本</button><label class="btn sm pri">選擇檔案匯入<input type="file" accept=".csv,text/csv,.json,application/json,.txt,.pdf,application/pdf" data-chg="importTMI" hidden></label><button class="btn sm" data-act="editTMI">＋ 手動新增一張</button></div></div><p class="muted small">未解鎖的卡片內容也在這裡，若想保留驚喜可以不看。</p><div class="list">${all.map(t => `<div class="li" data-act="editTMI" data-id="${esc(t.id)}"><div class="t"><b>${esc(A.get(t.memberId)?.name || A.gName(t.groupId))}・${esc(t.type || '')}</b><span class="muted small">${t.unlockedAt ? '已解鎖' : '未解鎖'}・${esc(t.sourceName || '未附來源')}</span></div></div>`).join('') || '<p class="muted">尚無卡片</p>'}</div>`);
    ov.addEventListener('click', e => e.target.closest('[data-act]') && ov.close());
  };
  /* ---------- TMI 檔案匯入（CSV／JSON） ---------- */
  const TMI_COLS = [['group', '團體'], ['member', '成員'], ['type', '內容類型'], ['content', '內容'], ['sourceName', '來源名稱'], ['publishedAt', '公開日期'], ['sourceUrl', '來源網址'], ['status', '資料狀態']];
  A.parseCSV = txt => {
    const rows = [], t = txt.replace(/^\ufeff/, ''); let row = [], f = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === ',' || c === '\t' && !t.slice(0, 200).includes(',')) { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += c;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows.filter(r => r.some(x => x.trim()));
  };
  A.actions.tmiTemplate = () => {
    const q = x => /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x;
    const ex = ['（範例）星河樂團', '（範例）阿澈', A.TMI_TYPES[1] || '喜歡的食物', '（範例）這一列是填寫示範，匯入時會自動略過，請改成你查證過的公開內容', '官方 YouTube 節目第 12 集', A.today(), 'https://www.youtube.com/', '已查證公開資訊'];
    A.saveFile('TMI匯入範本.csv', '\ufeff' + [TMI_COLS.map(c => c[1]).join(','), ex.map(q).join(',')].join('\n'), 'text/csv');
    A.toast('內容類型可填：' + A.TMI_TYPES.join('、'), 6000);
  };
  A.actions.importTMI = async (v, t) => {
    const file = t.files[0]; t.value = ''; if (!file) return;
    if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') return A.actions.importTMIPdf(file);
    let objs = [];
    try {
      const txt = await file.text();
      if (/^\s*[\[{]/.test(txt)) { const j = JSON.parse(txt); objs = Array.isArray(j) ? j : (j.tmi || j.records || []); }
      else { const rows = A.parseCSV(txt), head = (rows.shift() || []).map(h => h.trim()); objs = rows.map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()]))); }
    } catch (e) { return A.toast('讀不懂這個檔案，請用範本的欄位存成 CSV（UTF-8）或 JSON'); }
    const pick = (o, k) => { const c = TMI_COLS.find(x => x[0] === k); return String(o[k] ?? o[c[1]] ?? '').trim(); };
    const norm = d => { const m = d.replace(/[年月/.]/g, '-').replace(/日/, '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : ''; };
    const rows = [], bad = [];
    objs.forEach((o, i) => {
      if (!o || typeof o !== 'object') return;
      const r = Object.fromEntries(TMI_COLS.map(([k]) => [k, pick(o, k)])), n = i + 2;
      if (!r.content || /^（範例）/.test(r.content)) return;
      r.publishedAt = norm(r.publishedAt);
      if (!r.sourceName) return bad.push(`第 ${n} 列沒有來源名稱`);
      if (!r.publishedAt) return bad.push(`第 ${n} 列公開日期格式不對`);
      if (r.sourceUrl && !A.safeUrl(r.sourceUrl)) return bad.push(`第 ${n} 列來源網址要以 https:// 開頭`);
      if (!r.group) { const w = A.guessTMIWho ? A.guessTMIWho(r.content + ' ' + r.member, '') : {}; const g = A.get(w.groupId); if (g) { r.group = g.name; if (!r.member && w.memberId) r.member = A.get(w.memberId)?.name || ''; } }
      if (!r.group) return bad.push(`第 ${n} 列沒有團體`);
      if (!r.type && A.guessTMIType) r.type = A.guessTMIType(r.content);
      rows.push(r);
    });
    if (!rows.length) return A.toast(bad.length ? '沒有可匯入的卡片：' + bad.slice(0, 3).join('；') : '檔案中沒有可匯入的卡片');
    const newG = [...new Set(rows.map(r => r.group).filter(g => !A.groups().some(x => x.name.toLowerCase() === g.toLowerCase())))];
    if (!await A.ask(`匯入 ${rows.length} 張 TMI 卡片？${newG.length ? `\n會新增團體：${newG.join('、')}` : ''}${bad.length ? `\n另有 ${bad.length} 列資料不完整，會略過（${bad.slice(0, 2).join('；')}${bad.length > 2 ? '…' : ''}）。` : ''}\n匯入的卡片會放進卡庫，之後完成每日儲值紀錄時解鎖。`, '匯入', false)) return;
    let add = 0, dup = 0;
    for (const r of rows) {
      let g = A.groups().find(x => x.name.toLowerCase() === r.group.toLowerCase());
      if (!g) g = await A.save({ kind: 'group', name: r.group, color: '#e2798f' });
      let m = r.member ? A.members(g.id).find(x => x.name.toLowerCase() === r.member.toLowerCase()) : null;
      if (r.member && !m) m = await A.save({ kind: 'member', name: r.member, groupId: g.id, color: g.color || '#e2798f' });
      if (A.all('tmi').some(x => x.groupId === g.id && (x.memberId || '') === (m?.id || '') && (x.content || '').trim() === r.content)) { dup++; continue; }
      await A.save({ kind: 'tmi', groupId: g.id, memberId: m?.id || '', type: A.TMI_TYPES.includes(r.type) ? r.type : (r.type || A.TMI_TYPES[0]), content: r.content, sourceName: r.sourceName, publishedAt: r.publishedAt, sourceUrl: r.sourceUrl, status: /歷史/.test(r.status) ? 'historical' : 'verified', imported: file.name.slice(0, 80) });
      add++;
    }
    A.toast(`已匯入 ${add} 張${dup ? `，${dup} 張重複已略過` : ''}${bad.length ? `，${bad.length} 列不完整已略過` : ''}`, 5000);
  };
  A.editors.tmi = A.actions.editTMI = (id, prefill) => {
    if (prefill && prefill.dataset) prefill = null;
    const t = (typeof id === 'string' && A.get(id)) || {};
    A.form({
      title: t.id ? '編輯 TMI' : '新增 TMI 小知識', key: 'tmi', id: t.id, values: { status: 'verified', groupId: A.cur() !== 'all' ? A.cur() : '', type: A.TMI_TYPES[0], ...t, ...(prefill || {}) },
      top: '<p class="fld notice small">請只填寫藝人或官方公開過的內容，並附上可查證的來源。</p>',
      fields: [
        { n: 'groupId', l: '團體', t: 'select', o: A.groupOpts(), half: true }, { n: 'memberId', l: '成員', t: 'select', o: A.memberOpts(), half: true },
        { n: 'type', l: '內容類型', t: 'select', o: A.TMI_TYPES, half: true },
        { n: 'status', l: '資料狀態', t: 'select', o: [['verified', '已查證公開資訊'], ['historical', '已確認的歷史小知識']], half: true },
        { n: 'content', l: '內容', t: 'textarea', req: true },
        { n: 'sourceName', l: '來源名稱', req: true, ph: '例：官方 YouTube 節目第 12 集', half: true },
        { n: 'publishedAt', l: '公開日期', t: 'date', req: true, half: true },
        { n: 'sourceUrl', l: '來源網址', t: 'url', ph: 'https://' }
      ],
      onSave: async v => { if (v.sourceUrl && !A.safeUrl(v.sourceUrl)) { A.toast('來源網址請以 https:// 開頭'); return false; } await A.save({ ...t, ...v, kind: 'tmi' }); A.toast(t.id ? '已儲存' : '已加入卡庫，等待每日儲值紀錄解鎖'); },
      onDelete: t.id ? () => A.del(t.id) : null
    });
  };

  /* ---------- achievements ---------- */
  A.achList = () => {
    const ex = A.all('expense'), paid = ex.filter(A.isSpent), items = A.all('item').filter(i => ['已收藏', '可交換'].includes(i.status));
    const cnt = n => items.filter(i => A.catName(i.catId, 'colCats') === n).reduce((s, i) => s + (i.qty || 1), 0);
    const budget = A.budget('all'), monthOK = ym => budget.m && A.spend(e => A.ym(e.date) === ym, 'all') <= budget.m && ex.some(e => A.ym(e.date) === ym);
    const prevYM = k => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - k); return A.ym(A.dstr(d)); };
    const first = [...A.logDays()].sort()[0], ms = A.maxStreak();
    return [
      ['初', '第一筆儲值紀錄', '完成第一筆儲值紀錄', ex.length > 0, ''],
      ['7', '連續紀錄七天', '連續 7 天完成儲值紀錄或零儲值日', ms >= 7, '解鎖閃粉 TMI 卡面'],
      ['30', '連續紀錄三十天', '連續 30 天完成儲值紀錄', ms >= 30, '解鎖全息 TMI 卡面'],
      ['理', '理性追星達人', '連續 3 個完整月份不超過儲值預算', [1, 2, 3].every(k => monthOK(prevYM(k))), '解鎖極簡票根標章'],
      ['守', '本月預算守護者', '上個月儲值在儲值預算內', monthOK(prevYM(1)), ''],
      ['零', '零儲值日達人', '累積 10 個零儲值日', ex.filter(e => e.zero).length >= 10, ''],
      ['票', '第一張演唱會票根', '建立第一張虛擬票根', A.all('ticket').length > 0, '解鎖全息票根'],
      ['日', '第一篇追星日記', '寫下第一篇日記', A.all('diary').length > 0, ''],
      ['卡', '小卡收藏家', '收藏 50 張小卡', cnt('小卡') >= 50, ''],
      ['專', '專輯收藏家', '收藏 20 張專輯', cnt('專輯') >= 20, ''],
      ['知', 'TMI 知識達人', '解鎖 30 張 TMI 卡', A.all('tmi').filter(t => t.unlockedAt).length >= 30, ''],
      ['年', '追星一週年', '第一筆紀錄滿一年', first ? A.daysUntil(first) <= -365 : false, '']
    ];
  };
  A.views.achievements = () => {
    const L = A.achList(), got = L.filter(a => a[3]).length;
    return `<div class="sec"><h1>成就徽章</h1><p class="muted">已獲得 ${got} / ${L.length}。成就只看紀錄習慣與收藏回憶，不以儲值金額作為解鎖條件。</p></div>
      <div class="grid sm">${L.map(([ic, n, d, ok, rw]) => `<div class="card badge${ok ? '' : ' off'}"><div class="md">${ic}</div><b>${n}</b><span class="muted small">${d}</span>${rw ? `<span class="pill">${rw}</span>` : ''}</div>`).join('')}</div>`;
  };

  /* ---------- me ---------- */
  A.views.me = () => {
    const s = A.settings();
    const tile = (k, l, sub) => `<a class="li" href="#${k}" style="text-decoration:none"><div class="t"><b>${l}</b><span class="muted small">${sub}</span></div><span class="muted">›</span></a>`;
    return `<div class="sec row"><span class="av lg">${s.profile.avatar ? `<img src="${A.blob(s.profile.avatar)}" alt="">` : esc(A.initials(s.profile.name || '我'))}</span><div style="flex:1"><h1>${esc(s.profile.name || '我的追星典藏館')}</h1><div class="muted small">${A.mode === 'cloud' ? '資料已存到你的 claude.ai 帳號，可在其他裝置登入同步' : '目前資料只存在這個瀏覽器'}</div></div><button class="btn sm" data-act="editProfile">編輯</button></div>
      <div class="list">
        ${tile('groups', '團體與成員管理', `${A.groups().length} 個團體・${A.all('member').length} 位成員`)}
        ${tile('archive', '典藏館', '圖鑑、票根、護照、地圖、日記、音樂、DM、博物館')}
        ${tile('plan', '每月追星計畫', '月曆、清單與手帳模式')}
                                ${tile('kitty', '債債貓衣櫃', '換裝、狀態圖鑑、團體應援、預算提醒')}
        ${tile('achievements', '成就徽章', `${A.achList().filter(a => a[3]).length} 個已獲得`)}
        ${tile('report', '儲值統計與年度報告', '團體儲值排行榜、成員儲值比例')}
        ${tile('settings', '設定', '主題、匯率、密碼、收藏類別、通知')}
        ${tile('data', '資料管理', '匯出、匯入、備份、範例資料')}
      </div>`;
  };
  A.actions.editProfile = () => { const s = A.settings(); A.form({ title: '個人資料', values: s.profile, fields: [{ n: 'name', l: '暱稱' }, { n: 'birthday', l: '我的生日', t: 'date' }, { n: 'avatar', l: '頭像', t: 'image' }], onSave: v => A.setSettings({ profile: v }) }); };

  A.views.groups = () => `<div class="sec"><div class="row"><h1>團體與成員</h1><span class="spacer"></span><button class="btn pri sm" data-act="editGroup">＋ 新增團體</button></div></div>
    ${A.groups().map((g, i, arr) => `<div class="card sec" style="border-top:6px solid ${esc(g.color)}"><div class="row"><span class="av lg" style="--mc:${esc(g.color)};border-radius:16px">${g.cover ? `<img src="${A.blob(g.cover)}" alt="">` : esc(A.initials(g.name))}</span><div style="flex:1"><h2>${esc(g.name)}${g.fav ? ' <span class="pill">團推</span>' : ''}${g.sample ? ' <span class="sample">範例</span>' : ''}</h2><div class="muted small">${esc(g.type || '')}${g.fandom ? '・粉絲名 ' + esc(g.fandom) : ''}${g.debut ? '・' + A.fmtD(g.debut) + ' 出道' : ''}</div></div>
      <button class="btn sm" data-act="gMove" data-id="${esc(g.id)}:-1"${i ? '' : ' disabled'} aria-label="上移">↑</button><button class="btn sm" data-act="gMove" data-id="${esc(g.id)}:1"${i < arr.length - 1 ? '' : ' disabled'} aria-label="下移">↓</button><button class="btn sm" data-act="editGroup" data-id="${esc(g.id)}">編輯</button></div>
      <div class="row" style="margin-top:12px">${A.members(g.id).map(m => `<button class="btn sm" data-act="editMember" data-id="${esc(m.id)}" style="border-color:${esc(m.color || g.color)}">${A.av(m, 'xs')} ${esc(m.name)}${m.role === 'bias' ? '・本命' : m.role === 'sub' ? '・副推' : ''}</button>`).join('')}<button class="btn sm" data-act="addMemberTo" data-id="${esc(g.id)}">＋ 成員</button></div></div>`).join('') || A.empty('還沒有團體', 'editGroup', '＋ 新增團體')}`;
  A.actions.addMemberTo = gid => A.editors.member(null, { groupId: gid, color: A.gColor(gid) });
  A.actions.gMove = async id => { const [gid, d] = id.split(':'), gs = A.groups(), i = gs.findIndex(g => g.id === gid), j = i + +d; if (j < 0 || j >= gs.length) return;[gs[i], gs[j]] = [gs[j], gs[i]]; for (let k = 0; k < gs.length; k++) if (gs[k].order !== k) await A.save({ ...gs[k], order: k }); };

  /* ---------- settings ---------- */
  A.views.settings = () => {
    const s = A.settings();
    return `<div class="sec"><h1>設定</h1></div>
      <div class="card sec"><h2>外觀</h2><form class="f" style="margin-top:10px">
        <label class="fld half"><span>深淺色模式</span><select data-chg="setUI"><option value="auto"${s.ui === 'auto' ? ' selected' : ''}>跟隨系統</option><option value="light"${s.ui === 'light' ? ' selected' : ''}>淺色</option><option value="dark"${s.ui === 'dark' ? ' selected' : ''}>深色</option></select></label>
        <label class="fld half"><span>介面風格</span><select data-chg="setSkin">${A.SKINS.map(([k, l]) => `<option value="${k}"${(s.skin || 'holo') === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
        <label class="fld half"><span>全部團體模式的主題色</span><input type="color" value="${esc(s.accent || '#e2798f')}" data-chg="setAccent"></label>
        <div class="fld"><span>首頁封面與背景</span><div class="row"><button type="button" class="btn sm" data-act="editLook">設定首頁封面／自訂背景</button></div><small class="hint">切換到團體時，會改用該團體的代表色、封面與背景。</small></div></form></div>
      <div class="card sec"><h2>匯率</h2><p class="muted small">無法連線取得即時匯率，以下為可自行修改的參考匯率（1 單位外幣 = ? 台幣），新增儲值時會帶入；已記錄的儲值保留當時的原始幣別與匯率。</p>
        <form class="f" id="rateForm" style="margin-top:8px">${A.CURRENCIES.filter(c => c !== 'TWD').map(c => `<label class="fld half"><span>${c}</span><input type="number" step="any" name="${c}" value="${esc(s.rates[c])}"></label>`).join('')}<div class="fbar"><button class="btn pri" data-act="saveRates">儲存匯率</button></div></form></div>
      <div class="card sec"><h2>隱私</h2><p class="muted small">私人日記與 DM 收藏可用 4 位數密碼上鎖。密碼只是畫面上鎖，不是加密。</p><div class="row" style="margin-top:8px"><button class="btn" data-act="setPin">${s.pinHash ? '變更' : '設定'}日記密碼</button>${s.pinHash ? '<button class="btn dan" data-act="clearPin">移除密碼</button>' : ''}</div></div>
      <div class="card sec"><h2>通知</h2><p class="muted small">網頁版無法在背景推播。App 開啟時會跳出提醒；若要手機準時提醒，請到「活動」把活動加入手機行事曆（含提醒設定）。</p><div class="row" style="margin-top:8px"><button class="btn" data-act="askNotify">允許瀏覽器通知</button><button class="btn" data-act="followSet">追蹤與預設提醒</button></div></div>
      <div class="card sec"><div class="sechd"><h2>收藏類別</h2><button class="link" data-act="addCat" data-id="colCats">＋ 新增</button></div>${A.catListHtml('colCats')}</div>
      <div class="card sec"><div class="sechd"><h2>儲值類別</h2><button class="link" data-act="addCat" data-id="expCats">＋ 新增</button></div>${A.catListHtml('expCats')}</div>`;
  };
  A.actions.setUI = v => A.setSettings({ ui: v });
  A.actions.setSkin = v => A.setSettings({ skin: v });
  A.actions.setAccent = v => A.setSettings({ accent: v });
  A.actions.saveRates = () => { const f = document.getElementById('rateForm'), r = { ...A.settings().rates }; A.CURRENCIES.forEach(c => { if (c !== 'TWD' && f.elements[c].value) r[c] = Number(f.elements[c].value); }); A.setSettings({ rates: r }); A.toast('匯率已更新'); };
  A.actions.clearPin = async () => { if (await A.ask('移除密碼後，私人日記將不再需要解鎖。', '移除')) A.setSettings({ pinHash: '' }); };
  A.actions.editLook = () => { const s = A.settings(); A.form({ title: '首頁封面與背景', values: s, fields: [{ n: 'homeCover', l: '首頁封面（全部團體模式）', t: 'image' }, { n: 'bgImage', l: '自訂背景圖片', t: 'image' }], onSave: v => A.setSettings(v) }); };

  /* ---------- data ---------- */
  A.views.data = () => `<div class="sec"><h1>資料管理</h1><p class="muted">${A.mode === 'cloud' ? '所有資料即時存到你的 claude.ai 帳號（雲端），登入同一帳號即可跨裝置同步；照片與影片存在本 App 的檔案空間。建議定期匯出備份檔。' : '目前資料和照片都存在這台裝置的瀏覽器，不會上傳到任何伺服器，朋友之間也互相看不到。換手機或清除瀏覽器資料前，請先按「完整備份」下載備份檔，到新手機再「匯入」即可還原（含照片）。'}</p></div>
    <div class="grid"><div class="card"><h2>備份與匯出</h2><p class="muted small">完整備份為 JSON（含所有文字資料與照片檔案編號），儲值明細另可匯出 CSV 給試算表使用。</p><div class="row" style="margin-top:8px"><button class="btn pri" data-act="exportJSON">匯出完整備份</button><button class="btn" data-act="exportCSV">匯出儲值明細 CSV</button><button class="btn" data-act="exportICS">匯出活動 .ics</button></div></div>
    <div class="card"><h2>匯入</h2><p class="muted small">選擇先前匯出的備份檔。相同編號的資料會被覆蓋，其餘保留。</p><label class="btn" style="margin-top:8px">選擇備份檔<input type="file" accept="application/json,.json" data-chg="importJSON" hidden></label></div>
    <div class="card"><h2>範例資料</h2><p class="muted small">虛構的範例團體、儲值紀錄、收藏、活動與 TMI，所有內容都標示為「範例」，不代表任何真實藝人。</p><div class="row" style="margin-top:8px"><button class="btn" data-act="loadSample">載入範例資料</button><button class="btn dan" data-act="clearSample">清除範例資料</button></div></div></div>
    <p class="muted small sec">共 ${A.docs.size} 筆資料。</p>`;
  A.actions.exportJSON = async () => {
    // 本機照片（local_）一起打包成 data URL，換手機時匯入即可還原
    const blobs = {}, ids = new Set(JSON.stringify([...A.docs.values()]).match(/local_[a-z0-9]+/g) || []);
    for (const id of ids) { const u = A.localBlobs.get(id); if (!u) continue; try { const b = await (await fetch(u)).blob(); blobs[id] = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); }); } catch (e) {} }
    return A.saveFile(`IdolCreditor備份_${A.today()}.json`, JSON.stringify({ app: 'fan-ledger', version: 2, exported: new Date().toISOString(), records: [...A.docs.values()], blobs }), 'application/json');
  };
  A.actions.importJSON = async (v, t) => {
    const file = t.files[0]; if (!file) return;
    try {
      const j = JSON.parse(await file.text()), recs = (j.records || []).filter(r => r && typeof r.id === 'string' && typeof r.kind === 'string' && /^[\w.~:@+-]+$/.test(r.id));
      if (!recs.length) return A.toast('檔案中沒有可匯入的資料');
      if (!await A.ask(`匯入 ${recs.length} 筆資料？相同編號的資料會被覆蓋。`, '匯入', false)) return;
      A.toast('匯入中…');
      for (const [id, du] of Object.entries(j.blobs || {})) { if (!/^local_[a-z0-9]+$/.test(id) || !/^data:(image|video)\//.test(du)) continue; try { await A.localPut(id, A.dataUrlToBlob(du)); } catch (e) {} }
      for (const r of recs) await A.save(r, r.id); A.toast('匯入完成');
    } catch (e) { A.toast('無法讀取這個檔案'); }
    t.value = '';
  };
  A.actions.clearSample = async () => { const s = [...A.docs.values()].filter(d => d.sample); if (!s.length) return A.toast('沒有範例資料'); if (!await A.ask(`刪除 ${s.length} 筆範例資料？`, '刪除')) return; for (const d of s) await A.del(d.id); if (!A.get(A.cur())) A.setSettings({ currentGroup: 'all' }); A.toast('已清除範例資料'); };
  A.actions.loadSample = async () => {
    if (A.all('group').some(g => g.sample)) return A.toast('已經載入過範例資料');
    A.toast('正在建立範例資料…');
    const S = { sample: true }, t = new Date(), d = k => { const x = new Date(t); x.setDate(x.getDate() + k); return A.dstr(x); };
    const g = await A.save({ ...S, kind: 'group', name: '星河樂團 GALAXIA（範例）', type: '樂團', color: '#7a6cf0', debut: d(-900), fandom: '銀河', fav: true });
    const m = [];
    for (const [n, c, r, bd] of [['阿澈（範例）', '#5aa9e6', 'bias', d(40).slice(5)], ['小遙（範例）', '#f28fb3', 'sub', d(120).slice(5)], ['大熊（範例）', '#f6b94c', '', d(200).slice(5)]]) m.push(await A.save({ ...S, kind: 'member', name: n, color: c, role: r, groupId: g.id, birthday: '2000-' + bd }));
    const g2 = await A.save({ ...S, kind: 'group', name: '柚子（範例個人歌手）', type: '個人歌手', color: '#ef8a5b' });
    const cat = n => A.settings().expCats.find(c => c.name === n)?.id, ccat = n => A.settings().colCats.find(c => c.name === n)?.id;
    const ex = [[-1, 2800, 'TWD', '演唱會門票', '巡演台北場 B 區', g.id, ''], [-3, 1980, 'JPY', '小卡', '隨機小卡 5 入', g.id, m[0].id], [-6, 590, 'TWD', '專輯及音樂作品', '二輯一般版', g.id, ''], [-10, 18000, 'KRW', '官方週邊', '應援毛巾', g.id, m[1].id], [-15, 450, 'TWD', '交通費', '高鐵來回', g2.id, ''], [-34, 1200, 'TWD', '粉絲俱樂部會費', '年度會員', g.id, '']];
    for (const [k, amt, cur, c, ti, gid, mid] of ex) { const rate = A.settings().rates[cur]; await A.save({ ...S, kind: 'expense', date: d(k), logDay: d(k), amount: amt, currency: cur, rate, twd: Math.round(amt * rate), catId: cat(c), title: ti, groupId: gid, memberId: mid, status: 'paid' }); }
    await A.save({ ...S, kind: 'expense', date: d(0), amount: 1350, currency: 'TWD', rate: 1, twd: 1350, catId: cat('專輯及音樂作品'), title: '三輯預購', groupId: g.id, status: 'preorder', due: d(20) });
    for (const [n, c, mid, st, q] of [['二輯小卡 A', '小卡', m[0].id, '已收藏', 2], ['二輯小卡 B', '小卡', m[1].id, '已收藏', 1], ['二輯小卡 C', '小卡', m[2].id, '願望清單', 1], ['二輯一般版', '專輯', '', '已收藏', 1], ['應援毛巾', '演唱會週邊', m[1].id, '已收藏', 1]]) await A.save({ ...S, kind: 'item', name: n, catId: ccat(c), memberId: mid, groupId: g.id, status: st, qty: q, series: '二輯', price: 150, currency: 'TWD', date: d(-6) });
    await A.save({ ...S, kind: 'event', title: '星河樂團 巡演台中場（範例）', type: '演唱會／巡演', groupId: g.id, start: d(25) + 'T19:00', place: '範例體育館', payBy: d(5) + 'T23:59', remind: ['1440', '10080'], sourceName: '範例資料（虛構來源）', infoUpdated: A.nowLocal() });
    await A.save({ ...S, kind: 'event', title: '柚子 新單曲發行（範例）', type: '專輯／單曲發行', groupId: g2.id, start: d(9) + 'T18:00', remind: ['1440'], sourceName: '範例資料（虛構來源）', infoUpdated: A.nowLocal() });
    await A.save({ ...S, kind: 'ticket', concert: '星河樂團 巡演台北場（範例）', tour: 'GALAXY ROAD', groupId: g.id, memberIds: m.map(x => x.id), datetime: d(-1) + 'T19:30', country: '台灣', city: '台北', venue: '範例巨蛋', area: 'B2', floor: '2', row: '12', seat: '28', price: 2800, currency: 'TWD', style: 'holo', moment: '安可時全場一起唱副歌。', setlist: '開場曲\n第二首\n安可曲' });
    await A.save({ ...S, kind: 'diary', title: '第一次去巡演（範例）', date: d(-1), groupId: g.id, memberIds: [m[0].id], mood: '感動到哭', rating: 5, body: '這是一篇範例日記，可以編輯或刪除。', tags: ['範例', '巡演'], font: 'hand', frame: 'polaroid', layout: 'grid2' });
    for (const [mid, ty, c] of [[m[0].id, '喜歡的食物', '（範例）這是虛構的 TMI 內容：阿澈最喜歡的宵夜是鹽酥雞。'], [m[1].id, '成員興趣', '（範例）這是虛構的 TMI 內容：小遙的興趣是拼一千片的拼圖。'], [m[2].id, '成員之間的趣事', '（範例）這是虛構的 TMI 內容：大熊總是第一個到練團室。']]) await A.save({ ...S, kind: 'tmi', groupId: g.id, memberId: mid, type: ty, content: c, status: 'sample', sourceName: '範例資料（虛構）', publishedAt: d(-30) });
    await A.setSettings({ currentGroup: g.id });
    A.toast('範例資料已載入（皆標示「範例」）'); A.go('home');
  };
})(App);
