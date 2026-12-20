// 3D 블록 세계 장면들 (운영자 2026-12-20 '이 방향으로'): world3d.js의 W3D로 그림. scene.html의 SC에 덧붙임.
// 영혼셰일 편: yhook · ysinger · ysift · yshale, 예고 '하늘 차원' 섬.
const R3 = seed => { let n = seed; return () => (n = (n * 9301 + 49297) % 233280) / 233280; };
const L3 = (a, b, x) => a.map((v, i) => v + (b[i] - v) * x);   // 벡터 보간
const E3 = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

// ---------- 고대 도시 중심 (위키 사진 기준: 계단식 단 + 두꺼운 사각 고리 + 양옆 귀 + 안쪽 강화된 심층암) ----------
function buildCity(A) {
  const T3 = A.THREE, R = R3(7), T = () => (R() < 0.6 ? 'ds_tiles' : R() < 0.5 ? 'ds_bricks' : 'ds_cobbled');
  for (let x = -24; x <= 24; x++) for (let z = -14; z <= 22; z++) A.add(x, -1, z, R() < 0.16 ? 'sculk' : 'ds_tiles');
  for (let s = 0; s < 3; s++) for (let x = -16 + s * 2; x <= 16 - s * 2; x++) for (let z = -5 + s; z <= 6 - s * 2; z++) A.add(x, s, z, s === 2 ? 'ds_polished' : T());
  const W = 13, H = 15, iw = 9, ih0 = 3, ih1 = 10, y0 = 3;
  for (let x = -W; x <= W; x++) for (let y = 0; y < H; y++) for (let z = -2; z <= 1; z++) {
    if (Math.abs(x) <= iw && y >= ih0 && y <= ih1) continue;
    if (y === H - 1 && R() < 0.25) continue;
    A.add(x, y0 + y, z, (x + y) % 7 === 0 ? 'ds_polished' : T());
  }
  for (const sx of [-1, 1]) for (let y = 5; y <= 11; y++) for (let x = W + 1; x <= W + 3; x++) for (let z = -1; z <= 0; z++) if (!(x === W + 3 && (y === 5 || y === 11))) A.add(sx * x, y0 + y, z, T());
  for (let x = -iw; x <= iw; x++) A.add(x, y0 + ih0 - 1, 1, 'rdeep');
  for (const sx of [-1, 1]) for (let y = ih0; y <= ih1; y++) A.add(sx * iw, y0 + y, 1, 'rdeep');
  for (let z = 7; z <= 22; z++) for (let x = -2; x <= 2; x++) A.add(x, -1, z, 'ds_polished');
  const cm = new T3.MeshBasicMaterial({color: 0xffd27a}), cb = new T3.MeshLambertMaterial({color: 0xe8dcc0});
  for (let n = 0; n < 26; n++) { const x = -12 + R() * 24, z = 1.5 + R() * 4, y = (z < 3 ? 3 : z < 4 ? 2 : 1); const c = new T3.Mesh(new T3.BoxGeometry(0.18, 0.35, 0.18), cb); c.position.set(x, y + 0.17, z); const f = new T3.Mesh(new T3.BoxGeometry(0.1, 0.14, 0.1), cm); f.position.set(x, y + 0.42, z); A.extra.push(c, f); }
  // 상자 + 그 안의 영혼셰일
  const chest = A.chest(); chest.position.set(0, 2, 5.5); A.extra.push(chest);
  const soul = new T3.Mesh(new T3.BoxGeometry(0.8, 0.8, 0.8), W3D.MAT.soulshale); soul.position.set(0, 2.4, 5.5); soul.castShadow = true; A.extra.push(soul);
  const glow = new T3.PointLight(0x5ff0d8, 0, 14, 1.6); glow.position.set(0, 4, 6.5); A.extra.push(glow);
  // 포털 면 (구멍 안을 채우는 시프트 색)
  const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 64);
  gr.addColorStop(0, '#ff7a64'); gr.addColorStop(1, '#30d8c8'); g.fillStyle = gr; g.fillRect(0, 0, 4, 64);
  const pm = new T3.MeshBasicMaterial({map: new T3.CanvasTexture(c), transparent: true, opacity: 0, side: T3.DoubleSide, depthWrite: false});
  const portal = new T3.Mesh(new T3.PlaneGeometry(iw * 2 - 1, ih1 - ih0 + 1), pm); portal.position.set(0, y0 + (ih0 + ih1) / 2 + 0.5, 0.2); A.extra.push(portal);
  const plight = new T3.PointLight(0xff8a70, 0, 30, 1.2); plight.position.set(0, y0 + 7, 4); A.extra.push(plight);
  // 떠오르는 영혼 / 포털에서 나오는 스컬크 빛 알갱이
  const pg = new T3.Group(), pmat = new T3.MeshBasicMaterial({color: 0x7ff4ff});
  for (let n = 0; n < 40; n++) { const m = new T3.Mesh(new T3.BoxGeometry(0.18, 0.18, 0.18), pmat); m.userData.r = [R(), R(), R()]; pg.add(m); }
  A.extra.push(pg);
  A.ref = {chest, soul, glow, pm, plight, pg, y0, ih0, ih1, iw};
}
function cityUpdate(A, s) {   // s: {open(0~1), rise(0~1), portal(0~1), flow(0~1), t}
  const r = A.ref; r.chest.userData.lid.rotation.x = -1.6 * E3(s.open || 0);
  const k = E3(s.rise || 0); r.soul.position.set(0, 2.4 + k * 2.6, 5.5); r.soul.rotation.y = (s.t || 0) * 0.9; r.soul.visible = (s.open || 0) > 0.2;
  r.glow.intensity = 6 * k;
  r.pm.opacity = 0.75 * (s.portal || 0); r.plight.intensity = 10 * (s.portal || 0);
  r.pg.children.forEach((m, i) => { const [a, b, c] = m.userData.r, f = s.flow || 0;
    if (f > 0) { const ph = ((s.t || 0) * (0.25 + a * 0.3) + b) % 1; m.visible = true; m.position.set((a - 0.5) * 16 * (0.3 + ph), r.y0 + r.ih0 + c * 7 * (1 - ph * 0.6), 0.5 + ph * 14 * f); m.material.color.setHex(0x7ff4ff); }
    else if (k > 0) { const ph = ((s.t || 0) * (0.2 + a * 0.2) + b) % 1; m.visible = true; m.position.set((a - 0.5) * 3, 3 + ph * 6, 5.5 + (c - 0.5) * 3); }
    else m.visible = false; });
}

// ---------- 영혼셰일 한 블록 (어두운 곳, 청록 빛) ----------
function buildHero(A) {
  const T3 = A.THREE;
  for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) A.add(x, -1, z, (x * 7 + z * 3) % 5 === 0 ? 'sculk' : 'ds_tiles');
  const soul = new T3.Mesh(new T3.BoxGeometry(2, 2, 2), W3D.MAT.soulshale); soul.position.set(0, 2.2, 0); soul.castShadow = true; A.extra.push(soul);
  const gl = new T3.PointLight(0x5ff0d8, 8, 12, 1.5); gl.position.set(0, 3, 2.5); A.extra.push(gl);
  const pg = new T3.Group(), R = R3(3), pm = new T3.MeshBasicMaterial({color: 0x7ff4ff});
  for (let n = 0; n < 24; n++) { const m = new T3.Mesh(new T3.BoxGeometry(0.12, 0.12, 0.12), pm); m.userData.r = [R(), R(), R()]; pg.add(m); }
  A.extra.push(pg); A.ref = {soul, pg};
}
function heroUpdate(A, t, spin = 0.6) {
  const r = A.ref; r.soul.rotation.y = t * spin; r.soul.position.y = 2.2 + Math.sin(t * 2) * 0.12;
  r.pg.children.forEach(m => { const [a, b, c] = m.userData.r, ph = (t * (0.15 + a * 0.2) + b) % 1; m.position.set(Math.cos(c * 6.28 + t * 0.4) * (1.6 + a), ph * 5, Math.sin(c * 6.28 + t * 0.4) * (1.6 + a)); });
}

// ---------- 차원 넷 (받침 위 블록) ----------
function buildDims(A) {
  const T3 = A.THREE;
  for (let x = -9; x <= 9; x++) for (let z = -4; z <= 4; z++) A.add(x, -1, z, 'ds_polished');
  const ks = ['grass', 'netherrack', 'end_stone', 'siftground'], ms = [];
  ks.forEach((k, i) => { const x = -3.9 + i * 2.6, z = 0; { const pm = new T3.Mesh(new T3.BoxGeometry(1, 1, 1), W3D.MAT.ds_chiseled); pm.position.set(x + 0.5, 0.5, z + 0.5); A.extra.push(pm); } const m = new T3.Mesh(new T3.BoxGeometry(1.8, 1.8, 1.8), W3D.MAT[k]); m.position.set(x + 0.5, 2.4, z + 0.5); m.castShadow = true; A.extra.push(m); ms.push(m); });
  const gl = new T3.PointLight(0xffc0b8, 0, 8, 1.4); gl.position.set(5, 3.5, 2.5); A.extra.push(gl);
  A.ref = {ms, gl};
}

// ---------- 시프트 (공개 영상·Dungeons II 그림 참고: 연어색 땅, 산호색 긴 풀, 청록 하늘, 연어색 탑, 연회색 바위, 청록·흰 나무, 떠다니는 영혼) ----------
function buildSift(A) {
  const T3 = A.THREE, R = R3(11), M = W3D.MAT;
  const h = (x, z) => Math.round(Math.sin(x * 0.22) * 0.8 + Math.cos(z * 0.2) * 0.8 + Math.sin((x + z) * 0.12));
  for (let x = -26; x <= 26; x++) for (let z = -26; z <= 26; z++) { const y = h(x, z); for (let yy = y - 1; yy <= y; yy++) A.add(x, yy, z, 'siftground'); }
  const tower = (cx, cz, w, ht) => { const y0 = h(cx, cz); for (let y = 1; y <= ht; y++) { const ww = y >= ht - 1 ? w + 1 : w - (y > ht * 0.4 && y < ht * 0.8 ? 1 : 0); for (let x = -ww; x <= ww; x++) for (let z = -ww; z <= ww; z++) if (Math.abs(x) + Math.abs(z) <= ww * 1.5) A.add(cx + x, y0 + y, cz + z, 'siftground'); } };
  [[-16, -14, 2, 13], [12, -18, 2, 16], [20, 4, 1, 10], [-22, 6, 2, 11]].forEach(a => tower(...a));
  const spire = (cx, cz, n) => { for (let i = 0; i < n; i++) { const x = cx + Math.floor((R() - 0.5) * 6), z = cz + Math.floor((R() - 0.5) * 4), ht = 2 + Math.floor(R() * 5), y0 = h(x, z); for (let y = 1; y <= ht; y++) A.add(x, y0 + y, z, 'siftrock'); } };
  spire(2, -20, 14); spire(-8, -22, 8);
  const tree = (cx, cz, leaf) => { const y0 = h(cx, cz), th = 4 + Math.floor(R() * 2); for (let y = 1; y <= th; y++) A.add(cx, y0 + y, cz, 'siftrock');
    for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) for (let y = 0; y < 2; y++) if (Math.abs(x) + Math.abs(z) < 4 - y) A.add(cx + x, y0 + th + y, cz + z, leaf); };
  tree(-9, -6, 'siftleaf'); tree(8, -9, 'siftleafw'); tree(-13, 5, 'siftleafw'); tree(14, -2, 'siftleaf');
  const gg = new T3.PlaneGeometry(1, 1);
  for (let n = 0; n < 420; n++) { const x = Math.floor(-22 + R() * 44), z = Math.floor(-22 + R() * 44); if (Math.hypot(x, z) > 24 || Math.hypot(x, z) < 3) continue; const s = 1.3 + R() * 1.4;
    for (const r of [Math.PI / 4, -Math.PI / 4]) { const m = new T3.Mesh(gg, M.siftgrass); m.scale.set(s, s, s); m.rotation.y = r; m.position.set(x + 0.5, h(x, z) + 0.5 + s / 2 - 0.02, z + 0.5); A.extra.push(m); } }
  const sg = new T3.Group(), sm = new T3.MeshBasicMaterial({color: 0xe8fffc, transparent: true, opacity: 0.85});
  for (let n = 0; n < 50; n++) { const m = new T3.Mesh(new T3.BoxGeometry(0.22, 0.22, 0.22), sm); m.userData.r = [R(), R(), R()]; sg.add(m); }
  A.extra.push(sg); A.ref = {sg};
}
function siftUpdate(A, t) { A.ref.sg.children.forEach(m => { const [a, b, c] = m.userData.r, ph = (t * (0.08 + a * 0.1) + b) % 1; m.position.set((a - 0.5) * 30 + Math.sin(t + c * 6) * 0.8, 2 + ph * 10, (c - 0.5) * 30); m.rotation.y = t + a; }); }

// ---------- 셰일 단면 (진흙 층) + 화석 / 영혼셰일 ----------
function buildShale(A) {   // 셰일: 얇은 돌판이 차곡차곡 쌓인 덩어리. 윗판을 열면 안쪽 면에 화석 → 싱어 얼굴
  const T3 = A.THREE;
  for (let x = -5; x <= 5; x++) for (let z = -4; z <= 3; z++) A.add(x, -1, z, 'ds_polished');
  const cols = [0x55585f, 0x45484f, 0x5d6067, 0x4b4e55, 0x585b62, 0x42454c], TH = 0.24, SW = 3.4, SD = 2.4;
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const tex = (c, rx, ry) => { const cv = document.createElement('canvas'); cv.width = cv.height = 16; const g = cv.getContext('2d');
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = 0.84 + rnd() * 0.3 - (y % 5 === 0 ? 0.08 : 0); g.fillStyle = `rgb(${((c >> 16) & 255) * v | 0},${((c >> 8) & 255) * v | 0},${(c & 255) * v | 0})`; g.fillRect(x, y, 1, 1); }
    const t = new T3.CanvasTexture(cv); t.magFilter = t.minFilter = T3.NearestFilter; t.colorSpace = T3.SRGBColorSpace; t.wrapS = t.wrapT = T3.RepeatWrapping; t.repeat.set(rx, ry); return new T3.MeshLambertMaterial({map: t}); };
  const plates = cols.map((c, i) => { const m = new T3.Mesh(new T3.BoxGeometry(SW - (i % 2) * 0.08, TH, SD - (i % 3) * 0.05), [tex(c, SD / 1.2, TH), tex(c, SD / 1.2, TH), tex(c, SW / 1.2, SD / 1.2), tex(c, SW / 1.2, SD / 1.2), tex(c, SW / 1.2, TH), tex(c, SW / 1.2, TH)]); m.castShadow = m.receiveShadow = true; m.userData.y = TH / 2 + i * TH; A.extra.push(m); return m; });
  const lid = new T3.Group(); lid.position.set(0, 4 * TH, -SD / 2); A.extra.push(lid);   // 위 두 판은 뒤쪽 모서리를 축으로 열림
  plates.slice(4).forEach((m, j) => { A.extra.splice(A.extra.indexOf(m), 1); m.userData.ly = TH / 2 + j * TH; lid.add(m); });
  const top = 4 * TH + 0.005, bone = new T3.MeshLambertMaterial({color: 0xd9ccb0}), fg = new T3.Group();
  const F = ['......bb..........', '.b...bbbb.........', '.bb.b.b.b.b.b.b.bb', '.bbbbbbbbbbbbbbbbb', '.bb.b.b.b.b.b.b.bb', '.b...bbbb.........', '......bb..........'];
  F.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== 'b') return; const m = new T3.Mesh(new T3.BoxGeometry(0.15, 0.03, 0.15), bone); m.position.set(-1.3 + c * 0.15, top, -0.45 + r * 0.15); fg.add(m); }));
  A.extra.push(fg);
  const fm = W3D.MAT.soulshale[4].clone(); fm.transparent = true;
  const face = new T3.Mesh(new T3.PlaneGeometry(1.7, 1.7), fm); face.rotation.x = -Math.PI / 2; face.position.set(0, top + 0.01, 0); A.extra.push(face);
  const gl = new T3.PointLight(0x5ff0d8, 0, 6, 1.5); gl.position.set(0, top + 1.4, 0.6); A.extra.push(gl);
  A.ref = {plates, lid, fg, face, gl, TH};
}

// ---------- 하늘 차원 섬 (노치 스크린샷의 느낌: 연보라 하늘, 떠 있는 섬, 아래로 흐르는 물, 구름) ----------
function buildSky(A) {
  const T3 = A.THREE;
  const isl = (cx, cy, cz, r) => { for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) { const d = Math.hypot(x, z); if (d > r) continue; const depth = Math.round((r - d) * 1.1) + 1; for (let y = 0; y < depth; y++) A.add(cx + x, cy - y, cz + z, y === 0 ? 'grass' : 'dirt'); } };
  isl(0, 0, 0, 6); isl(13, 4, -8, 3); isl(-12, -3, -6, 4);
  const wm = new T3.MeshLambertMaterial({color: 0x3f76e4, transparent: true, opacity: 0.8});
  const w = new T3.Mesh(new T3.BoxGeometry(0.9, 30, 0.9), wm); w.position.set(2.5, -16, 1.5); A.extra.push(w);
  const cmat = new T3.MeshLambertMaterial({color: 0xffffff, emissive: 0x666666});
  [[-8, -12, 4, 10, 6], [6, -14, -6, 12, 8], [-2, -16, 10, 8, 5], [14, -11, 6, 9, 5]].forEach(([x, y, z, w2, d]) => { const c = new T3.Mesh(new T3.BoxGeometry(w2, 1, d), cmat); c.position.set(x, y, z); A.extra.push(c); });
}

// ---------- 장면 ----------
Object.assign(SC, {
  yhook(t, d) {
    const [k, u] = cut(t, d, 2);
    if (k === 0) {
      const z = E3(u / 2.2);
      W3D.draw(ctx, {id: 'city', build: buildCity, cam: {pos: L3([34, 26, 78], [7, 7, 17], z), look: L3([0, 9, 0], [0, 3.5, 5.5], z), fov: 40}, bg: 0x05070c, fog: [0x05070c, 50, 140],
        light: {amb: 0.75, hemi: 0.45, sun: 1.3, dir: [14, 30, 22], sunColor: 0xa8cfff}, t, update: A => cityUpdate(A, {open: (u - 1.0) / 0.4, rise: (u - 1.2) / 0.6, t})});
      bigWord(u < 1.1 ? '고대 도시' : '몹의 얼굴', u < 1.1 ? u - 0.1 : u - 1.15, u < 1.1 ? '#cfd6e0' : '#6fe0d0');
      return;
    }
    W3D.draw(ctx, {id: 'hero', build: buildHero, cam: {pos: [0, 3.2, 8.5 - E3(u / 1.5) * 1.5], look: [0, 2.2, 0], fov: 40}, bg: 0x05070c, fog: [0x05070c, 8, 26], light: {amb: 0.5, hemi: 0.3, sun: 0.8, dir: [6, 12, 10]}, t, update: A => heroUpdate(A, t)});
    bigWord('조각된 영혼셰일', u - 0.15, '#6fe0d0');
  },
  ysinger(t, d) {
    const [k, u] = cut(t, d, 2);
    if (k === 0) {   // 앞면 얼굴로 바짝 다가감
      const z = E3(u / 1.2);
      W3D.draw(ctx, {id: 'hero', build: buildHero, cam: {pos: [0, 2.2 + 0.8 * (1 - z), 10 - z * 4], look: [0, 2.2, 0], fov: 40}, bg: 0x05070c, fog: [0x05070c, 8, 26], light: {amb: 0.6, hemi: 0.3, sun: 0.8, dir: [3, 8, 10]}, t,
        update: A => { heroUpdate(A, 0); A.ref.soul.rotation.y = 0; A.ref.soul.position.y = 2.2; }});
      if (u < 0.9) text('12월 업데이트', W / 2, 300 + (window.BW_OFF || 0), 64, '#7fd4ff', 'G11B', 'center', 8);
      bigWord('싱어', u - 0.9, '#6fe0d0');
      return;
    }
    W3D.draw(ctx, {id: 'dims', build: buildDims, cam: {pos: [0.5, 6, 33], look: [0.5, -1.2, 0.5], fov: 40}, bg: 0x0b0d14, fog: [0x0b0d14, 24, 60], light: {amb: 0.85, hemi: 0.5, sun: 1.3, dir: [8, 20, 12]}, t,
      update: A => { A.ref.ms.forEach((m, i) => { const q = E3((u - i * 0.25) / 0.35); m.scale.setScalar(Math.max(0.001, q)); m.rotation.y = t * 0.8 + i; }); A.ref.gl.intensity = 6 * E3((u - 0.75) / 0.3); }});
    ['오버월드', '네더', '엔드', '시프트'].forEach((n, i) => { if (u < i * 0.25 + 0.2) return; const [x, y] = W3D.project([-3.9 + i * 2.6 + 0.5, -0.2, 1.2]); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); text(n, x, y + 50, 46, i === 3 ? '#ff9a7a' : '#e6eaf0', 'G11B', 'center', 8); ctx.restore(); });
    bigWord('네 번째 차원', u - 0.95, '#ff9a7a');
  },
  ysift(t, d) {
    const [k, u] = cut(t, d, 4);
    if (k === 0) { W3D.draw(ctx, {id: 'hero', build: buildHero, cam: {pos: [Math.sin(t * 0.3) * 6, 4, Math.cos(t * 0.3) * 6], look: [0, 2.2, 0], fov: 45}, bg: 0x05070c, fog: [0x05070c, 6, 24], light: {amb: 0.5, hemi: 0.3, sun: 0.7, dir: [6, 12, 10]}, t, update: A => heroUpdate(A, t)}); bigWord('던전스 2', u - 0.1, '#ffd27a'); return; }
    if (k === 1) {
      const a = 0.6 + u * 0.12;
      W3D.draw(ctx, {id: 'sift', build: buildSift, cam: {pos: [Math.sin(a) * 19, 6.5, Math.cos(a) * 19], look: [0, 3.5, 0], fov: 50}, bg: 0x5cd3c6, fog: [0x7fd9cc, 30, 75], light: {amb: 0.85, hemi: 0.5, sun: 0.9, dir: [10, 25, 6], sunColor: 0xfff0e8}, t, update: A => siftUpdate(A, t)});
      bigWord(u < 1.3 ? '붉은 스컬크' : '영혼', u < 1.3 ? u - 0.1 : u - 1.3, u < 1.3 ? '#ff7a6a' : '#bff4ff'); return;
    }
    const z = E3(u / 2);
    const cam = k === 2 ? {pos: L3([20, 14, 50], [10, 10, 34], z), look: [0, 9, 0], fov: 42} : {pos: L3([10, 10, 34], [26, 20, 64], z), look: [0, 8, 0], fov: 42};
    W3D.draw(ctx, {id: 'city', build: buildCity, cam, bg: 0x05070c, fog: [0x05070c, 50, 140], light: {amb: 0.7, hemi: 0.45, sun: 1.2, dir: [14, 30, 22], sunColor: 0xa8cfff}, t,
      update: A => cityUpdate(A, {open: 0, rise: 0, portal: k === 2 ? E3(u / 0.8) : 1, flow: k === 3 ? E3(u / 0.6) : 0, t})});
    bigWord(k === 2 ? '딥 다크 포털' : '스컬크의 고향', u - 0.2, k === 2 ? '#8fd0ff' : '#6fe0d0');
  },
  yshale(t, d) {
    const [rk, ru] = cut(t, d, 4);
    if (rk < 3) {
      const open = rk === 0 ? 0 : E3((rk === 1 ? ru : 2) / 0.7), q = rk === 2 ? E3(ru / 1.4) : 0;
      W3D.draw(ctx, {id: 'shale', build: buildShale, cam: {pos: rk < 2 ? L3([0.6, 5.6, 11], [0.3, 5.4, 8.6], Math.min(1, t / 4)) : L3([0.3, 5.4, 8.6], [0, 5.2, 5.0], q), look: rk < 2 ? [0, -0.35, -0.2] : L3([0, -0.35, -0.2], [0, -0.2, -0.6], q), fov: 40}, bg: 0x101318, fog: [0x101318, 14, 40], light: {amb: 0.75, hemi: 0.4, sun: 1.0, dir: [5, 12, 8]}, t,
        update: A => { const R = A.ref;
          R.plates.forEach((m, i) => { const f = E3((t - i * 0.14) / 0.3), y0 = i < 4 ? m.userData.y : m.userData.ly; m.position.y = y0 + (1 - f) * 3; m.visible = t > i * 0.14; });
          R.lid.position.y = 4 * R.TH; R.lid.rotation.x = -open * 1.25;
          R.fg.visible = open > 0.3 && rk === 1 || (rk === 2 && q < 0.5); R.fg.scale.y = 1;
          R.face.visible = rk === 2; R.face.material.opacity = q; R.gl.intensity = rk === 2 ? 4 * q + Math.sin(t * 4) * 0.5 : 0; }});
      if (rk === 0) bigWord('셰일', ru - 0.1, '#d8c8a8'); else if (rk === 1) bigWord('화석', ru - 0.3, '#d8c8a8'); else bigWord('싱어의 얼굴', ru - 0.3, '#6fe0d0');
      return;
    }
    const u = ru;
    W3D.draw(ctx, {id: 'pair', build: A => { const T3 = A.THREE; for (let x = -6; x <= 6; x++) for (let z = -3; z <= 3; z++) A.add(x, -1, z, 'ds_polished');
        const a = new T3.Mesh(new T3.BoxGeometry(1.6, 1.6, 1.6), W3D.MAT.rdeep); a.position.set(-1.9, 1.4, 0); const b = new T3.Mesh(new T3.BoxGeometry(1.6, 1.6, 1.6), W3D.MAT.soulshale); b.position.set(1.9, 1.4, 0); a.castShadow = b.castShadow = true;
        const gl = new T3.PointLight(0x5ff0d8, 6, 7, 1.5); gl.position.set(1.9, 2.5, 2); A.extra.push(a, b, gl); A.ref = {a, b}; },
      cam: {pos: [0, 5, 17], look: [0, -0.7, 0], fov: 42}, bg: 0x0b0d14, fog: [0x0b0d14, 12, 40], light: {amb: 0.6, hemi: 0.4, sun: 1.0, dir: [6, 14, 10]}, t,
      update: A => { A.ref.a.rotation.y = t * 0.5; A.ref.b.rotation.y = -t * 0.5; }});
    const p1 = W3D.project([-1.9, 0.3, 0]), p2 = W3D.project([1.9, 0.3, 0]);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); text('고대 도시', p1[0], p1[1] + 80, 50, '#cfd6e0', 'G11B', 'center', 8); text('시프트', p2[0], p2[1] + 80, 50, '#6fe0d0', 'G11B', 'center', 8);
    const qq = back((u - 0.4) / 0.3); if (qq > 0) { ctx.translate(W / 2, (p1[1] - 60) + Math.sin(u * 5) * 10); ctx.scale(qq, qq); text('?', 0, 0, 220, '#ffe45c', 'G14', 'center', 16); }
    ctx.restore();
    bigWord('어느 쪽이 먼저', u - 0.2, '#ffe45c');
  },
});
function skyScene(t) {   // 다음 편 예고 · 팔로우 장면에서 (하늘 차원)
  const a = 0.5 + t * 0.15;
  W3D.draw(ctx, {id: 'sky', build: buildSky, cam: {pos: [Math.sin(a) * 40, 10, Math.cos(a) * 40], look: [0, -4, 0], fov: 45}, bg: 0xb9b6ee, fog: [0xb9b6ee, 30, 80], light: {amb: 0.85, hemi: 0.5, sun: 1.1, dir: [10, 30, 12]}, t});
}
