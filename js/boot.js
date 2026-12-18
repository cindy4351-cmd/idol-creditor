/* 追星手帳 — boot: connect cloud storage, uploads, downloads; restore after reload */
(function (A) {
  const withTimeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
  const use = n => { try { return window.claude?.use ? Promise.resolve(window.claude.use(n)).catch(() => null) : Promise.resolve(null); } catch (e) { return Promise.resolve(null); } };

  function goLocal(msg) {
    if (A.mode !== 'loading') return;
    A.mode = 'local'; A.loadLocal(); A.render();
    A.localLoadAll().then(() => A.localBlobs.size && A.render());
    let seen = false; try { seen = localStorage.getItem('ic.localNote') === '1'; localStorage.setItem('ic.localNote', '1'); } catch (e) {}
    if (msg && !seen) A.toast('資料與照片存在這台裝置，換手機前記得到「我的 › 資料管理」備份', 6000);
  }
  function restore(hot) {
    const f = hot && hot.form;
    if (f && A.editors[f.key]) setTimeout(() => { try { A.editors[f.key](f.id || null, f.vals); } catch (e) {} }, 50);
  }

  async function start(hot) {
    hot = hot || {};
    use('assets').then(a => { A.assets = a; });
    use('downloads').then(d => { A.downloads = d; });
    use('sample').then(s => { A.sample = s; if (s && s.limits) Promise.resolve(s.limits()).then(l => { A.sampleImages = !!(l && l.images); }).catch(() => {}); A.render && A.ui.route === 'dm' && A.render(); });
    const [db, user] = await withTimeout(Promise.all([use('db'), use('user')]), 15000) || [null, null];
    let uid = null;
    try { uid = user && await withTimeout(user.id(), 8000); } catch (e) {}
    if (!db || !uid) { goLocal('未登入或無法連上雲端，資料會暫存在這個瀏覽器'); restore(hot); return; }
    A.db = db; A.uid = uid; A.col = db.collection('data/users/' + uid);
    let first = true;
    const timer = setTimeout(() => { if (first) { A.$('#view').innerHTML = '<div class="loading">雲端資料暫時連不上，正在重試…<br><small>若一直無法載入，請確認網路連線。</small></div>'; } }, 10000);
    A.col.onSnapshot(snap => {
      snap.docChanges().forEach(ch => { if (ch.type === 'removed') A.docs.delete(ch.doc.id); else A.docs.set(ch.doc.id, { ...ch.doc.data(), id: ch.doc.id }); });
      if (!snap.metadata.fromCache) clearTimeout(timer);
      if (first) { first = false; A.mode = 'cloud'; A.render(); restore(hot); A.checkReminders(); }
      else A.changed();
    }, err => {
      clearTimeout(timer);
      if (first) { first = false; goLocal('雲端資料無法使用，改為暫存在這個瀏覽器'); }
      else A.toast('與雲端的連線中斷，請重新整理頁面');
    });
  }

  // keep an open form across a republish/reload
  try { window.claude?.hot?.snapshot?.(() => ({ form: A.hotForm ? { key: A.hotForm.key, id: A.hotForm.id, vals: A.hotForm.read() } : null })); } catch (e) {}
  setInterval(() => A.mode !== 'loading' && A.checkReminders(), 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && A.mode !== 'loading') { A.checkReminders(); A.changed(); } });
  const h = window.claude?.hot;
  if (h?.ready) h.ready(start); else start(h?.data ?? {});
})(App);
// 獨立網址版（不是在 claude.ai 裡開）：可加到手機主畫面、離線開啟
(function () {
  if (/claude|anthropic/.test(location.hostname) || location.protocol !== 'https:' && location.hostname !== 'localhost') return;
  const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.appendChild(l);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
