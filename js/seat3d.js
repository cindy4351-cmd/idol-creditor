/* 追星手帳 — 演唱會場館 3D 座位視角（簡易模擬） */
(function (A) {
  const { esc } = A;
  const VENUES = { hall: ['展演空間／音樂廳', 22], arena: ['室內體育館', 45], dome: ['巨蛋', 75], stadium: ['戶外體育場', 110] };
  const STAGES = { end: '主舞台', thrust: '主舞台＋延伸舞台', center: '中央舞台', round: '環形舞台' };
  const FLOORS = ['搖滾區（平面）', '1 樓看台', '2 樓看台', '3 樓看台'];
  const def = { venue: 'arena', stage: 'end', floor: 1, angle: 0, row: 10, lat: 0, view: 'fp' };
  const ROW = .85, RISE = .45, ROWS = 30, DEPTH = ROW * ROWS;
  const tier = (R, k) => ({ r0: R * .55 + (k - 1) * DEPTH * .6, y0: 3 + (k - 1) * (ROWS * RISE + 4) });
  const P = () => { const p = (A.ui.f.seat ||= { ...def }); if (p.view === 'cmp') p.view = 'fp'; return p; };
  let R3 = null; // {renderer, scene, cam, raf, ...}

  // seat position in metres (y up). θ=0 faces the stage on an end-stage layout.
  const geo = p => {
    const R = VENUES[p.venue][1], c = p.stage === 'center' || p.stage === 'round';
    const stageZ = c ? 0 : -R * .72;
    let x, y, z;
    if (+p.floor === 0) {
      if (c) { const r = 10 + p.row * 1.0, a = p.angle * Math.PI / 180; x = r * Math.sin(a); z = r * Math.cos(a); }
      else { x = p.lat / 100 * R * .45; z = stageZ + 7 + p.row * 1.0; }
      y = 1.2;
    } else {
      const k = +p.floor, a = p.angle * Math.PI / 180, t = tier(R, k), r = t.r0 + p.row * ROW;
      x = r * Math.sin(a); z = r * Math.cos(a); y = t.y0 + p.row * RISE + 1.2;
    }
    const target = { x: 0, y: 4, z: c ? 0 : stageZ };
    const dist = Math.hypot(x - target.x, y - 1.5, z - (c ? 0 : stageZ + 4));
    return { x, y, z, target, dist, R, stageZ, c };
  };
  A.seatGeo = geo;

  A.views.seat = () => {
    const p = P(), g = geo(p), c = g.c;
    const tks = A.all('ticket').sort((a, b) => (b.datetime || '').localeCompare(a.datetime || ''));
    return `<div class="sec"><div class="row"><h1>3D 座位回憶</h1><span class="spacer"></span><button class="btn sm" data-act="nav" data-id="tickets">票根收藏冊</button></div>
      <p class="muted">重現你在演唱會當下的座位視角，保存屬於自己的觀賞回憶。</p><p class="notice small" style="margin-top:10px">目前沒有已授權的官方場館模型與座位資料，以下為依你輸入的樓層、角度與排數產生的<b>簡易模擬視角</b>，不代表實際場館，也不保證與實際觀賞體驗相同。</p></div>
      <div class="stage3d" id="s3d"><span class="tag">模擬視角・${esc(VENUES[p.venue][0])}・${esc(STAGES[p.stage])}</span><span class="dist" id="s3dist">距舞台約 ${Math.round(g.dist)} 公尺</span></div>
      <div class="row" style="margin:10px 0">${A.seg('seat', 'view', [['fp', '第一人稱'], ['orbit', '全場鳥瞰']], p.view)}<span class="spacer"></span><span class="muted small">拖曳旋轉 360°，滾輪或雙指縮放</span></div>
      <div class="grid">
        <div class="card"><h3>場館與舞台</h3><form class="f" id="seatForm" style="margin-top:8px">
          <label class="fld half"><span>場館規模</span><select name="venue" data-chg="seatP">${Object.entries(VENUES).map(([k, [l]]) => `<option value="${k}"${p.venue === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
          <label class="fld half"><span>舞台配置</span><select name="stage" data-chg="seatP">${Object.entries(STAGES).map(([k, l]) => `<option value="${k}"${p.stage === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
          <label class="fld half"><span>樓層</span><select name="floor" data-chg="seatP">${FLOORS.map((l, i) => `<option value="${i}"${+p.floor === i ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
          <label class="fld half"><span>排數：<b id="v_row">${p.row}</b></span><input type="range" name="row" min="1" max="${ROWS}" value="${p.row}" data-inp="seatP"></label>
          <label class="fld"><span>${+p.floor === 0 && !c ? '左右位置' : '看台方位角'}：<b id="v_angle">${+p.floor === 0 && !c ? p.lat + '%' : p.angle + '°'}</b></span>${+p.floor === 0 && !c ? `<input type="range" name="lat" min="-100" max="100" value="${p.lat}" data-inp="seatP">` : `<input type="range" name="angle" min="${c ? -180 : -140}" max="${c ? 180 : 140}" value="${p.angle}" data-inp="seatP">`}<small class="hint">${c ? '0° 為正前方，±180° 為對面' : '0° 為正對舞台，±90° 為側面看台'}</small></label>
        </form></div>
        <div class="card"><h3>2D 座位圖</h3><p class="muted small">點擊圖上位置快速設定座位</p><svg class="seatmap" id="seatmap" viewBox="-120 -120 240 240"></svg></div>
        <div class="card"><h3>座位回憶存入票根</h3><p class="muted small">把這個視角截圖，並把座位設定同步到你的虛擬票根。</p>
          ${tks.length ? `<div class="row" style="margin-top:8px"><select id="shotTk" class="btn" style="flex:1" aria-label="選擇票根">${tks.map(t => `<option value="${esc(t.id)}"${p.ticketId === t.id ? ' selected' : ''}>${esc(t.concert)}・${A.fmtD((t.datetime || '').slice(0, 10))}</option>`).join('')}</select><button class="btn pri sm" data-act="seatShot">保存截圖</button></div>` : '<p class="muted small">尚未建立票根</p>'}</div>
      </div>`;
  };

  A.actions.seatP = (v, t) => {
    const p = P(); p[t.name] = ['venue', 'stage'].includes(t.name) ? v : Number(v);
    if (t.type === 'range') { const lab = document.getElementById('v_' + t.name); if (lab) lab.textContent = t.name === 'lat' ? v + '%' : t.name === 'angle' ? v + '°' : v; rebuildSeat(); }
    else { if (t.name === 'stage') p.angle = 0; A.render(); }
  };
  A.actions.seatFor = id => { const t = A.get(id); const p = P(); p.ticketId = id; if (t.seat3d) Object.assign(p, t.seat3d); else { const fl = parseInt(t.floor, 10), rw = parseInt(t.row, 10); if (!isNaN(fl)) p.floor = Math.max(0, Math.min(3, fl - 1)); if (!isNaN(rw)) p.row = Math.max(1, Math.min(30, rw)); } A.go('seat'); };
  A.actions.seatShot = async () => {
    if (!R3) return; const id = document.getElementById('shotTk')?.value, t = A.get(id); if (!t) return;
    if (!A.canUpload()) return A.toast('此檢視無法上傳圖片');
    R3.draw(); const du = R3.renderer.domElement.toDataURL('image/jpeg', .9);
    try { const r = await A.assets.upload(A.dataUrlToBlob(du)); const p = P(); await A.save({ ...t, seatShot: r.id, seat3d: { venue: p.venue, stage: p.stage, floor: p.floor, angle: p.angle, row: p.row, lat: p.lat } }); A.toast('已把座位視角存進「' + t.concert + '」票根'); }
    catch (e) { A.toast('截圖保存失敗'); }
  };

  function drawMap() {
    const svg = document.getElementById('seatmap'); if (!svg) return;
    const p = P(), g = geo(p), k = 100 / (tier(g.R, 3).r0 + DEPTH + 4), c = g.c;
    let h = `<circle r="${g.R * 1.15 * k}" fill="var(--card2)"/>`;
    for (let f = 3; f >= 1; f--) { const r = (tier(g.R, f).r0 + DEPTH / 2) * k; h += `<circle r="${r}" fill="none" stroke="var(--line)" stroke-opacity="${.5 + f * .15}" stroke-width="${DEPTH * k}"/>`; }
    if (c) h += p.stage === 'round' ? `<circle r="${14 * k}" fill="none" stroke="var(--ac)" stroke-width="${4 * k}"/>` : `<rect x="${-8 * k}" y="${-8 * k}" width="${16 * k}" height="${16 * k}" fill="var(--ac)"/>`;
    else { h += `<rect x="${-g.R * .3 * k}" y="${(g.stageZ - 5) * k}" width="${g.R * .6 * k}" height="${10 * k}" fill="var(--ac)"/>`; if (p.stage === 'thrust') h += `<rect x="${-2 * k}" y="${g.stageZ * k}" width="${4 * k}" height="${-g.stageZ * k}" fill="var(--ac)"/><circle r="${5 * k}" fill="var(--ac)"/>`; }
    h += `<text y="${(c ? 3 : g.stageZ + 2) * k}" text-anchor="middle" font-size="9" fill="#fff">STAGE</text><circle cx="${g.x * k}" cy="${g.z * k}" r="5" fill="#ff4d6d" stroke="#fff" stroke-width="2"/>`;
    svg.innerHTML = h;
    svg.onclick = e => {
      const r = svg.getBoundingClientRect(), mx = ((e.clientX - r.left) / r.width * 240 - 120) / k, mz = ((e.clientY - r.top) / r.height * 240 - 120) / k;
      const dist = Math.hypot(mx, mz);
      if (!c && dist < g.R * .55 && mz > g.stageZ) { p.floor = 0; p.lat = Math.max(-100, Math.min(100, Math.round(mx / (g.R * .45) * 100))); p.row = Math.max(1, Math.min(ROWS, Math.round(mz - g.stageZ - 7))); }
      else { let a = Math.round(Math.atan2(mx, mz) * 180 / Math.PI); if (!c) a = Math.max(-140, Math.min(140, a)); p.angle = a; if (+p.floor === 0 && !c) p.floor = 1; }
      A.render();
    };
  }

  /* ---------- three.js scene ---------- */
  function stripes(color) {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const x = cv.getContext('2d');
    x.fillStyle = color; x.fillRect(0, 0, 64, 64); x.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 64; i += 8) x.fillRect(0, i, 64, 3);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  function build(p) {
    const T = THREE, g = geo(p), R = g.R, scene = new T.Scene(), ac = getComputedStyle(document.documentElement).getPropertyValue('--ac').trim() || '#e2798f';
    scene.background = new T.Color('#0d0b14'); scene.fog = new T.Fog('#0d0b14', R * 2, R * 6 + 150);
    scene.add(new T.HemisphereLight('#bcb6ff', '#1a1420', .75));
    const floor = new T.Mesh(new T.CircleGeometry(tier(R, 3).r0 + DEPTH + 10, 64), new T.MeshLambertMaterial({ color: '#2a2433' })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
    // stands: sloped frustum per tier
    const full = g.c, th0 = full ? 0 : (180 + 40) * Math.PI / 180, thL = full ? Math.PI * 2 : 280 * Math.PI / 180;
    ['#4b3f63', '#5a4a72', '#6a5684'].forEach((col, i) => {
      const { r0, y0 } = tier(R, i + 1), r1 = r0 + DEPTH, h = ROWS * RISE;
      const tex = stripes(col); tex.repeat.set(60, 12);
      const m = new T.Mesh(new T.CylinderGeometry(r1, r0, h, 96, 1, true, th0, thL), new T.MeshLambertMaterial({ map: tex, side: T.DoubleSide }));
      m.position.y = y0 + h / 2; scene.add(m);
      const fh = i ? 3 : y0, rim = new T.Mesh(new T.CylinderGeometry(r0, r0, fh, 96, 1, true, th0, thL), new T.MeshLambertMaterial({ color: '#211b2b', side: T.DoubleSide })); rim.position.y = y0 - fh / 2; scene.add(rim);
    });
    // stage
    const sm = new T.MeshPhongMaterial({ color: '#1d1a24', emissive: new T.Color(ac).multiplyScalar(.25) });
    const lit = new T.MeshBasicMaterial({ color: ac });
    if (p.stage === 'round') { const s = new T.Shape(); s.absarc(0, 0, 16, 0, Math.PI * 2); const hole = new T.Path(); hole.absarc(0, 0, 11, 0, Math.PI * 2, true); s.holes.push(hole); const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: false, curveSegments: 48 }), sm); m.rotation.x = -Math.PI / 2; scene.add(m); }
    else if (p.stage === 'center') { const m = new T.Mesh(new T.BoxGeometry(18, 1.6, 18), sm); m.position.y = .8; scene.add(m); }
    else {
      const w = Math.min(60, R * .6), m = new T.Mesh(new T.BoxGeometry(w, 1.8, 12), sm); m.position.set(0, .9, g.stageZ); scene.add(m);
      const scr = new T.Mesh(new T.PlaneGeometry(w * .8, w * .3), lit); scr.position.set(0, 4 + w * .15, g.stageZ - 6); scene.add(scr);
      [-1, 1].forEach(s => { const side = new T.Mesh(new T.PlaneGeometry(w * .18, w * .28), lit); side.position.set(s * w * .62, 3 + w * .14, g.stageZ - 4); scene.add(side); });
      if (p.stage === 'thrust') { const run = new T.Mesh(new T.BoxGeometry(3.5, 1.4, -g.stageZ - 6), sm); run.position.set(0, .7, g.stageZ / 2 + 3); scene.add(run); const c = new T.Mesh(new T.CylinderGeometry(6, 6, 1.4, 40), sm); c.position.y = .7; scene.add(c); }
    }
    if (g.c) { const cube = new T.Mesh(new T.BoxGeometry(10, 6, 10), lit); cube.position.y = 22; scene.add(cube); }
    const spot = new T.PointLight(ac, 1.2, R * 3); spot.position.set(0, 25, g.c ? 0 : g.stageZ + 5); scene.add(spot);
    // seat marker + sightline
    const mk = new T.Mesh(new T.SphereGeometry(Math.max(1, R / 40), 16, 12), new T.MeshBasicMaterial({ color: '#ff4d6d' })); mk.position.set(g.x, g.y, g.z); scene.add(mk);
    const line = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(g.x, g.y, g.z), new T.Vector3(g.target.x, 2, g.c ? 0 : g.stageZ + 4)]), new T.LineDashedMaterial({ color: '#ff4d6d', dashSize: 2, gapSize: 1.4 })); line.computeLineDistances(); scene.add(line);
    return { scene, g, mk, line };
  }

  function rebuildSeat() {
    if (!R3) return;
    const p = P(), g = geo(p);
    R3.mk.position.set(g.x, g.y, g.z);
    R3.line.geometry.setFromPoints([new THREE.Vector3(g.x, g.y, g.z), new THREE.Vector3(g.target.x, 2, g.c ? 0 : g.stageZ + 4)]); R3.line.computeLineDistances();
    R3.yaw = 0; R3.pitch = 0;
    const d = document.getElementById('s3dist'); if (d) d.textContent = `距舞台約 ${Math.round(g.dist)} 公尺`;
    drawMap();
  }

  function mount() {
    const box = document.getElementById('s3d');
    if (R3) { cancelAnimationFrame(R3.raf); R3.ro.disconnect(); R3.renderer.dispose(); R3 = null; }
    drawMap();
    if (!box) return;
    if (!window.THREE) { box.insertAdjacentHTML('beforeend', '<p style="color:#fff;padding:40px;text-align:center">3D 元件載入中…</p>'); setTimeout(() => { if (A.ui.route === 'seat') A.render(); }, 1500); return; }
    const p = P(), T = THREE;
    const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(2, devicePixelRatio)); box.prepend(renderer.domElement);
    const built = build(p), cam = new T.PerspectiveCamera(60, 1.6, .1, 2000);
    R3 = { renderer, cam, ...built, yaw: 0, pitch: 0, orbitA: .7, orbitE: .6, zoom: 1, raf: 0 };
    const aimFP = (q) => { const g = geo(q); cam.position.set(g.x, g.y, g.z); const tx = g.target.x - g.x, tz = g.target.z - g.z, ty = g.target.y - g.y; const base = Math.atan2(tx, tz), bp = Math.atan2(ty, Math.hypot(tx, tz)); const yw = base + R3.yaw, pt = Math.max(-1.3, Math.min(1.3, bp + R3.pitch)); cam.lookAt(g.x + Math.sin(yw) * Math.cos(pt), g.y + Math.sin(pt), g.z + Math.cos(yw) * Math.cos(pt)); };
    R3.draw = () => {
      const w = box.clientWidth, h = box.clientHeight; renderer.setSize(w, h, false);
      const view = P().view;
      renderer.setViewport(0, 0, w, h); cam.aspect = w / h;
      if (view === 'orbit') { const r = (tier(R3.g.R, 3).r0 + DEPTH) * 2 / R3.zoom; cam.fov = 55; cam.position.set(r * Math.sin(R3.orbitA) * Math.cos(R3.orbitE), r * Math.sin(R3.orbitE) + 5, r * Math.cos(R3.orbitA) * Math.cos(R3.orbitE)); cam.lookAt(0, 5, 0); R3.mk.visible = R3.line.visible = true; }
      else { cam.fov = 60 / R3.zoom; R3.mk.visible = R3.line.visible = false; aimFP(P()); }
      cam.updateProjectionMatrix(); renderer.render(R3.scene, cam);
    };
    const loop = () => { R3.draw(); R3.raf = requestAnimationFrame(loop); };
    R3.ro = new ResizeObserver(() => R3 && R3.draw()); R3.ro.observe(box);
    // pointer controls
    const pts = new Map(); let pinch = 0;
    const el = renderer.domElement;
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); });
    el.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return; const [px, py] = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) R3.zoom = Math.max(.6, Math.min(4, R3.zoom * d / pinch)); pinch = d; return; }
      const dx = (e.clientX - px) / el.clientWidth, dy = (e.clientY - py) / el.clientHeight;
      if (P().view === 'orbit') { R3.orbitA -= dx * 4; R3.orbitE = Math.max(.05, Math.min(1.45, R3.orbitE + dy * 3)); } else { R3.yaw -= dx * 3.5; R3.pitch -= dy * 2.5; }
    });
    const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); R3.zoom = Math.max(.6, Math.min(4, R3.zoom * (e.deltaY < 0 ? 1.1 : .9))); }, { passive: false });
    loop();
  }
  A.afterRender.push(r => { if (r === 'seat') mount(); else if (R3) { cancelAnimationFrame(R3.raf); R3.ro.disconnect(); R3.renderer.dispose(); R3 = null; } });
})(App);
