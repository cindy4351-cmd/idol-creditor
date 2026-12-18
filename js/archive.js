/* OSHI ARCHIVE — 典藏頁 + 虛擬博物館 */
(function (A) {
  const { esc } = A;
  const vis = d => !d.private || A.session.diaryUnlocked;

  A.views.archive = () => {
    const n = k => A.scoped(k).length;
    const T = [
      ['collect', '週邊收藏圖鑑', `${n('item')} 件・待補照片 ${A.scoped('item').filter(i => i.photoPending).length}`, '#ff9bd2'],
      ['tickets', '票根冊', `${n('ticket')} 張虛擬票根`, '#bfe3ff'],
      ['passport', '追星護照', `${n('passport')} 枚印章`, '#c9b6ff'],
      ['worldmap', '追星世界地圖', `${new Set(A.scoped('passport').map(p => p.country).filter(Boolean)).size} 個國家／地區`, '#b8f2d0'],
      ['diary', '紙娃娃拼貼日記', `${A.scoped('diary').filter(vis).length} 篇`, '#ffe14d'],
      ['music', '音樂作品圖鑑', `${n('song')} 首作品`, '#ffc4e6'],
      ['weekly', '每週最愛歌曲冊', `${A.all('weekly').filter(w => A.cur() === 'all' || (w.groupId || A.get(w.songId)?.groupId) === A.cur()).length} 週`, '#a8d8ff'],
      ['tmi', 'TMI 圖鑑', `已解鎖 ${A.scoped('tmi').filter(t => t.unlockedAt).length} 張`, '#ffd1a8'],
      ['dm', 'DM 訊息收藏', A.settings().dmLock && !A.session.diaryUnlocked ? '已上鎖' : `${A.all('dmmsg').filter(m => A.cur() === 'all' || m.groupId === A.cur()).length} 則`, '#e0c8ff'],
      ['museum', '虛擬博物館', `${A.all('hall').length} 個自訂展廳`, '#2a1f3d'],
      ['seat', '3D 座位回憶', '重溫當天的視角', '#d9ffe0'],
      ['achievements', '成就徽章', `${A.achList().filter(a => a[3]).length} 個已獲得`, '#fff7c9']];
    return `<div class="sec">${A.win('ARCHIVE.EXE', `<div class="y2k" style="font-size:clamp(32px,7vw,54px)">MY ARCHIVE</div><p class="small" style="margin:4px 0 0">${esc(A.cur() === 'all' ? '全部團體' : A.gName(A.cur()))}的所有收藏、紀念與回憶</p><div class="checker" style="height:12px;margin-top:10px"></div>`, { id: 'archHero' })}</div>
      <div class="grid sm sec">${T.map(([k, l, sub, c]) => `<a class="card tap" href="#${k}" style="text-decoration:none;border-top:8px solid ${c}"><b style="font-size:17px">${l}</b><div class="muted small" style="margin-top:4px">${esc(sub)}</div></a>`).join('')}</div>`;
  };

  /* ---------- virtual museum ---------- */
  const REF = {
    item: { l: '收藏品', all: () => A.scoped('item'), img: i => i.front, name: i => i.name, sub: i => A.get(i.memberId)?.name || A.gName(i.groupId), act: 'showItem' },
    ticket: { l: '票根', all: () => A.scoped('ticket'), img: t => t.photo || t.seatShot || '', name: t => t.concert, sub: t => A.fmtD((t.datetime || '').slice(0, 10)), act: 'showTicket' },
    passport: { l: '護照印章', all: () => A.scoped('passport'), svg: p => A.stampSvg(p, 150), name: p => p.title, sub: p => A.fmtD(p.date), act: 'showStamp' },
    diary: { l: '拼貼日記', all: () => A.scoped('diary').filter(vis), svg: d => d.pages ? A.diaryThumb(d) : '', img: d => d.cover || (d.media || []).find(m => m.type === 'image')?.id, name: d => d.title, sub: d => A.fmtD(d.date), act: 'openDiary' },
    weekly: { l: '最愛歌曲', all: () => A.all('weekly').filter(w => A.cur() === 'all' || (w.groupId || A.get(w.songId)?.groupId) === A.cur()), img: w => w.cover || A.get(w.songId)?.cover, name: w => A.songTitle(w), sub: w => w.week, act: 'showWeekly' },
    tmi: { l: 'TMI', all: () => A.scoped('tmi').filter(t => t.unlockedAt), txt: t => t.content, name: t => A.get(t.memberId)?.name || A.gName(t.groupId), sub: t => t.sourceName || '', act: 'openTMI' }
  };
  const frame = (type, r) => { const R = REF[type]; if (!r || !R) return ''; const im = R.img && R.img(r), sv = R.svg && R.svg(r);
    return `<button class="exhibit" data-act="${R.act}" data-id="${esc(r.id)}"><div class="fr2">${sv ? `<div style="transform:scale(1.4)">${sv}</div>` : im ? `<img src="${A.blob(im)}" alt="" loading="lazy">` : R.txt ? `<p style="font-family:var(--hand);font-size:13px;padding:6px">${esc(R.txt(r).slice(0, 80))}</p>` : `<b style="padding:8px">${esc(R.name(r))}</b>`}</div><div class="plq"><b>${esc(R.name(r) || '')}</b><br>${esc(R.sub(r) || '')}${r.sample ? '・範例' : ''}</div></button>`; };
  const hallHtml = (title, intro, list, extra = '', id = '') => `<div class="hall sec"${id ? ` data-hall="${esc(id)}"` : ''}><div class="row"><h2 style="margin:0">${esc(title)}</h2><span class="spacer"></span>${extra}</div>${intro ? `<p style="color:#d9ccff;font-size:13px;margin:6px 0 0">${esc(intro)}</p>` : ''}<div class="wallx">${list || '<p style="color:#b9a9e6">展廳還沒有展品</p>'}</div></div>`;

  A.views.museum = () => {
    const f = A.ui.f.museum || {}, halls = A.all('hall').filter(h => A.cur() === 'all' || !h.groupId || h.groupId === A.cur()).sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.created || '').localeCompare(b.created || ''));
    let h = `<div class="sec row"><h1>虛擬博物館</h1><span class="spacer"></span><button class="btn pri sm" data-act="editHall">＋ 策劃新展廳</button></div><p class="muted small">左右滑動參觀；點展品可看詳細內容。常設展會依你的典藏自動更新，也可以自己策展。</p>`;
    h += A.seg('museum', 'tab', [['mine', '我的策展'], ['auto', '常設展']], f.tab || (halls.length ? 'mine' : 'auto'));
    if ((f.tab || (halls.length ? 'mine' : 'auto')) === 'mine') {
      if (!halls.length) return h + A.empty('還沒有自己策劃的展廳。挑選最珍貴的收藏、票根、印章與日記，布置成一個主題展吧。', 'editHall', '＋ 策劃新展廳');
      return h + halls.map(x => hallHtml(x.name, x.intro, (x.refs || []).map(r => frame(r.t, A.get(r.id))).join(''), `<button class="btn sm" data-act="hallAdd" data-id="${esc(x.id)}">＋ 展品</button><button class="btn sm" data-act="editHall" data-id="${esc(x.id)}">編輯</button>`, x.id)).join('');
    }
    return h + Object.entries(REF).map(([t, R]) => { const rows = R.all().sort((a, b) => (b.created || '').localeCompare(a.created || '')).slice(0, 30); return rows.length ? hallHtml(R.l + '展廳', '', rows.map(r => frame(t, r)).join('')) : ''; }).join('') || A.empty('典藏館還是空的，先新增收藏、票根或日記吧');
  };
  A.editors.hall = A.actions.editHall = id => {
    const x = (typeof id === 'string' && A.get(id)) || {};
    A.form({ title: x.id ? '編輯展廳' : '策劃新展廳', key: 'hall', id: x.id, values: { groupId: A.cur() !== 'all' ? A.cur() : '', ...x, keep: (x.refs || []).map(r => r.t + ':' + r.id) },
      fields: [{ n: 'name', l: '展廳名稱', req: true, ph: '例：2026 巡演回憶展' }, { n: 'groupId', l: '團體', t: 'select', o: A.groupOpts('（不限）'), half: true }, { n: 'order', l: '排序（數字小的在前）', t: 'number', half: true }, { n: 'intro', l: '策展說明', t: 'textarea' },
        ...(x.refs && x.refs.length ? [{ n: 'keep', l: '展品（取消勾選即可撤下）', t: 'chips', o: x.refs.map(r => [r.t + ':' + r.id, (REF[r.t]?.l || '') + '・' + (A.get(r.id) ? REF[r.t].name(A.get(r.id)) : '已刪除')]) }] : [])],
      onSave: async v => { const keep = v.keep; delete v.keep; const refs = x.refs ? (Array.isArray(keep) ? x.refs.filter(r => keep.includes(r.t + ':' + r.id)) : x.refs) : []; const r = await A.save({ ...x, ...v, order: +v.order || 0, refs, kind: 'hall' }); A.ui.f.museum = { tab: 'mine' }; if (!x.id) setTimeout(() => A.actions.hallAdd(r.id), 300); },
      onDelete: x.id ? () => A.del(x.id) : null });
  };
  A.actions.hallAdd = id => {
    const x = A.get(id); if (!x) return; const have = new Set((x.refs || []).map(r => r.t + ':' + r.id)); let tab = 'item';
    const ov = A.sheet(`加入展品・${x.name}`, `<div class="seg" id="haTabs">${Object.entries(REF).map(([t, R]) => `<button data-t="${t}" class="${t === tab ? 'on' : ''}">${R.l}</button>`).join('')}</div><div id="haList" class="list" style="margin-top:10px"></div><div class="fbar"><button class="btn pri" data-x="ok">完成</button></div>`);
    const draw = () => { const R = REF[tab], rows = R.all(); ov.querySelector('#haList').innerHTML = rows.map(r => `<label class="li"><input type="checkbox" data-k="${tab}:${esc(r.id)}"${have.has(tab + ':' + r.id) ? ' checked' : ''}><div class="t"><b>${esc(R.name(r) || '')}</b><span class="muted small">${esc(R.sub(r) || '')}</span></div></label>`).join('') || `<p class="muted">還沒有${R.l}</p>`; ov.querySelectorAll('#haTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab)); };
    draw();
    ov.addEventListener('change', e => { const k = e.target.dataset.k; if (k) e.target.checked ? have.add(k) : have.delete(k); });
    ov.addEventListener('click', async e => { const b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; draw(); } if (e.target.closest('[data-x=ok]')) { const old = (x.refs || []).filter(r => have.has(r.t + ':' + r.id)), add = [...have].filter(k => !old.some(r => r.t + ':' + r.id === k)).map(k => { const i = k.indexOf(':'); return { t: k.slice(0, i), id: k.slice(i + 1) }; }); await A.save({ ...A.get(id), refs: [...old, ...add] }); ov.close(); A.toast('展廳已更新'); } });
  };
})(App);
