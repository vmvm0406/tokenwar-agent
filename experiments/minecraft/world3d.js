// 3D 블록 세계 (운영자 2026-12-20 '퀄리티 너무 떨어짐' → 진짜 3D로): 위키 16px 텍스처로 블록을 쌓고
// 해·그림자·안개·카메라 움직임을 넣어 그린 뒤 2D 캔버스 전체에 붙임. mobs3d.js(블록 인형)와 같은 three.js.
// window.W3D.draw(ctx, {id, build, cam:{pos,look,fov}, bg, fog:[색,가까움,멂], amb, sun:{dir,color,power}, t, update(scene, t)})
import * as THREE from './vendor/three.module.min.js';

const RW = 1080, RH = 1920;
const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true});
renderer.setSize(RW, RH, false); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const TEXN = ['rd_top', 'rd_side', 'rd_bottom', 'ds_tiles', 'ds_bricks', 'ds_polished', 'ds_chiseled', 'ds_cobbled', 'sculk', 'soulshale', 'grass_top', 'grass_side', 'dirt', 'netherrack', 'end_stone', 'chest', 'soul_lantern'];
const IMGS = {}, TEX = {};
const loadImg = n => new Promise(r => { const i = new Image(); i.onload = () => { IMGS[n] = i; r(); }; i.src = `assets/blocks/tex/${n}.png`; });

function canvasTex(c) { const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t; }
function frame0(img) { const c = document.createElement('canvas'); c.width = c.height = 16; c.getContext('2d').drawImage(img, 0, 0, 16, 16, 0, 0, 16, 16); return c; }
function recolor(img, fn) {   // 픽셀 색 바꾸기 (붉은 스컬크 등)
  const c = frame0(img), g = c.getContext('2d'), d = g.getImageData(0, 0, 16, 16);
  for (let i = 0; i < d.data.length; i += 4) { const [r, gg, b] = fn(d.data[i], d.data[i + 1], d.data[i + 2]); d.data[i] = r; d.data[i + 1] = gg; d.data[i + 2] = b; }
  g.putImageData(d, 0, 0); return c;
}
function tint(img, hex) { const [R, G, B] = [hex >> 16 & 255, hex >> 8 & 255, hex & 255]; return recolor(img, (r, g, b) => [r * R / 255, g * G / 255, b * B / 255]); }

const MAT = {};   // 블록 종류 → 6면 재질 [+x, -x, +y(위), -y(아래), +z, -z]
function mat(c, o = {}) { return new THREE.MeshLambertMaterial(Object.assign({map: canvasTex(c)}, o)); }
function defineBlocks() {
  const F = n => frame0(IMGS[n]);
  const six = (side, top = side, bottom = top, o) => { const s = mat(side, o), t = mat(top, o), b = mat(bottom, o); return [s, s, t, b, s, s]; };
  MAT.ds_tiles = six(F('ds_tiles')); MAT.ds_bricks = six(F('ds_bricks')); MAT.ds_polished = six(F('ds_polished'));
  MAT.ds_chiseled = six(F('ds_chiseled')); MAT.ds_cobbled = six(F('ds_cobbled'));
  MAT.rdeep = six(F('rd_side'), F('rd_top'), F('rd_bottom'));
  MAT.sculk = six(F('sculk'), F('sculk'), F('sculk'), {emissive: 0x0a3a40, emissiveIntensity: 0.25});
  const red = (r, g, b) => [Math.min(255, Math.max(g, b) * 1.35 + 20), r * 0.55 + g * 0.1, r * 0.5];
  MAT.redsculk = six(recolor(IMGS.sculk, red), recolor(IMGS.sculk, red), recolor(IMGS.sculk, red), {emissive: 0x3a0a08, emissiveIntensity: 0.35});
  // 시프트 (Minecraft LIVE 2026-09 공개 영상·Dungeons II 그림 참고): 연어색 땅, 산호색 긴 풀, 연회색 바위, 청록·흰 잎
  let sd = 31; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const paint = (base, spots, alpha) => { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d');
    if (!alpha) { g.fillStyle = base; g.fillRect(0, 0, 16, 16); }
    spots(g); return c; };
  const clumps = (cols, n) => g => { for (let i = 0; i < n; i++) { const x = rnd() * 16 | 0, y = rnd() * 16 | 0; g.fillStyle = cols[rnd() * cols.length | 0]; g.fillRect(x, y, 1 + (rnd() < 0.5), 1 + (rnd() < 0.35)); } };
  const gTop = paint('#e8847c', clumps(['#d4686a', '#f29a90', '#c85c60', '#f6aea2'], 70));
  const gSide = paint('#d9726e', clumps(['#c05a5e', '#e8847c', '#b24f56', '#e99088'], 70));
  MAT.siftground = six(gSide, gTop, gSide);
  MAT.siftrock = six(paint('#c9d3d6', clumps(['#aebcc0', '#dfe6e8', '#9fadb2'], 60)));
  MAT.siftleaf = six(paint('#8fded6', clumps(['#6cc8c0', '#bdeee8', '#e8fbf8', '#5ab5ae'], 80)));
  MAT.siftleafw = six(paint('#e4f2f0', clumps(['#c4e2de', '#ffffff', '#a9d8d2'], 60)));
  const grass = paint('', g => { const H = [6, 11, 14, 9, 7, 12, 15, 13, 8, 10, 14, 11, 6, 9, 13, 7];   // 불꽃처럼 들쭉날쭉한 산호색 풀 덤불
    H.forEach((hh, x) => { for (let y = 16 - hh; y < 16; y++) { if (x % 4 === 3 && y < 16 - hh + 3) continue; const k = (y - (16 - hh)) / hh; g.fillStyle = k < 0.25 ? '#ffb8ac' : (x + y) % 5 === 0 ? '#cf5a62' : k < 0.6 ? '#f2918a' : '#e2706e'; g.fillRect(x, y, 1, 1); } }); }, true);
  MAT.siftgrass = new THREE.MeshBasicMaterial({map: canvasTex(grass), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide});
  MAT.soulshale = six(F('soulshale'), F('soulshale'), F('soulshale'), {emissive: 0x0b3a34, emissiveIntensity: 0.3});
  MAT.grass = six(F('grass_side'), tint(IMGS.grass_top, 0x79c05a), F('dirt'));
  MAT.dirt = six(F('dirt')); MAT.netherrack = six(F('netherrack')); MAT.end_stone = six(F('end_stone'));
  // 하늘 차원 편: 참나무·흑요석·꽁꽁 언 얼음 (게임 색을 따라 16px로 그림)
  const bark = paint('#6b5130', g => { for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) if ((x * 7 + (y >> 1) * 3) % 5 === 0 || rnd() < 0.18) { g.fillStyle = rnd() < 0.5 ? '#4f3b22' : '#7d6038'; g.fillRect(x, y, 1, 1); } });
  const ring = paint('#b8945f', g => { g.strokeStyle = '#97764a'; for (const r of [2, 4.5, 7]) { g.strokeRect(8 - r, 8 - r, r * 2, r * 2); } g.strokeStyle = '#6b5130'; g.strokeRect(0.5, 0.5, 15, 15); });
  MAT.oak_log = six(bark, ring, ring);
  MAT.oak_leaves = six(paint('#4f8a2e', clumps(['#3d7024', '#6aa63c', '#2f5a1c', '#7fbf4a'], 120)));
  MAT.obsidian = six(paint('#15101f', clumps(['#241a36', '#0b0812', '#3a2a55', '#1c1428'], 90)));
  MAT.packed_ice = six(paint('#8fb4f5', clumps(['#a8c6ff', '#7ca5f4', '#bcd4ff', '#85adf8'], 90)));
}

// 상자 (엔티티 텍스처 64×64 그대로: 아래통 14×10×14, 뚜껑 14×5×14, 자물쇠 2×4×1)
function uvBox(tex, w, h, d, u, v) {
  const g = new THREE.BoxGeometry(w, h, d), TW = 64, TH = 64, a = g.attributes.uv;
  const R = {right: [u, v + d, d, h], front: [u + d, v + d, w, h], left: [u + d + w, v + d, d, h], back: [u + 2 * d + w, v + d, w, h], top: [u + d, v, w, d], bottom: [u + d + w, v, w, d]};
  ['left', 'right', 'top', 'bottom', 'front', 'back'].forEach((f, fi) => { const [x0, y0, ww, hh] = R[f]; for (let i = 0; i < 4; i++) a.setXY(fi * 4 + i, (x0 + (i % 2) * ww) / TW, 1 - (y0 + (i < 2 ? 0 : hh)) / TH); });
  a.needsUpdate = true; return new THREE.Mesh(g, new THREE.MeshLambertMaterial({map: tex}));
}
function makeChest() {   // 원점 = 상자 바닥 가운데, 1칸 = 16
  const tex = canvasTex(IMGS.chest), root = new THREE.Group(), s = 1 / 16;
  const base = uvBox(tex, 14, 10, 14, 0, 19); base.position.set(0, 5, 0);
  const lid = new THREE.Group(); lid.position.set(0, 10, -7);
  const top = uvBox(tex, 14, 5, 14, 0, 0); top.position.set(0, 2.5, 7); lid.add(top);
  const lock = uvBox(tex, 2, 4, 1, 0, 0); lock.position.set(0, 0, 14.5); lid.add(lock);
  root.add(base, lid); root.scale.setScalar(s); root.userData.lid = lid;
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return root;
}

// 블록 목록 → 종류별 InstancedMesh 한 묶음 (장면마다 한 번만 만들고 재사용)
const BOX = new THREE.BoxGeometry(1, 1, 1);
function buildBlocks(list) {
  const g = new THREE.Group(), by = {};
  for (const [x, y, z, k] of list) (by[k] = by[k] || []).push([x, y, z]);
  const m4 = new THREE.Matrix4();
  for (const [k, arr] of Object.entries(by)) {
    const im = new THREE.InstancedMesh(BOX, MAT[k], arr.length);
    arr.forEach(([x, y, z], i) => im.setMatrixAt(i, m4.makeTranslation(x + 0.5, y + 0.5, z + 0.5)));
    im.castShadow = true; im.receiveShadow = true; g.add(im);
  }
  return g;
}

const CACHE = {};
function getScene(id, build) {
  if (CACHE[id]) return CACHE[id];
  const scene = new THREE.Scene(), api = {THREE, scene, blocks: [], add(x, y, z, k) { this.blocks.push([x, y, z, k]); }, chest: makeChest, extra: []};
  build(api);
  scene.add(buildBlocks(api.blocks));
  api.extra.forEach(o => scene.add(o));
  const amb = new THREE.AmbientLight(0xffffff, 0.5), hemi = new THREE.HemisphereLight(0xbfd8ff, 0x202018, 0.35), sun = new THREE.DirectionalLight(0xffffff, 1.2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 30; sc.bottom = -30; sc.near = 0.5; sc.far = 120; sun.shadow.bias = -0.0008;
  scene.add(amb, hemi, sun, sun.target);
  return (CACHE[id] = {scene, amb, hemi, sun, api});
}

const cam = new THREE.PerspectiveCamera(40, RW / RH, 0.1, 400);
window.W3D = {
  THREE, MAT,
  ready: Promise.all(TEXN.map(loadImg)).then(defineBlocks),
  draw(ctx2, o) {
    const S = getScene(o.id, o.build);
    const l = o.light || {};
    S.amb.intensity = l.amb ?? 0.5; S.hemi.intensity = l.hemi ?? 0.35; S.sun.intensity = l.sun ?? 1.2;
    S.sun.color.set(l.sunColor ?? 0xffffff);
    const sd = l.dir || [12, 30, 18], lk = o.cam.look; S.sun.position.set(lk[0] + sd[0], lk[1] + sd[1], lk[2] + sd[2]); S.sun.target.position.set(...lk);
    S.scene.background = o.bg != null ? new THREE.Color(o.bg) : null;
    S.scene.fog = o.fog ? new THREE.Fog(o.fog[0], o.fog[1], o.fog[2]) : null;
    if (o.update) o.update(S.api, o.t ?? 0);
    cam.fov = o.cam.fov ?? 40; cam.position.set(...o.cam.pos); cam.lookAt(...lk); cam.updateProjectionMatrix();
    renderer.render(S.scene, cam);
    ctx2.save(); ctx2.setTransform(1, 0, 0, 1, 0, 0); ctx2.imageSmoothingEnabled = true; ctx2.drawImage(renderer.domElement, 0, 0, RW, RH); ctx2.restore();
  },
  // 3D 점 → 화면 좌표 (글자·효과를 블록 위에 붙일 때)
  project(p) { const v = new THREE.Vector3(...p).project(cam); return [(v.x + 1) / 2 * RW, (1 - v.y) / 2 * RH]; },
};
window.W3D.ready.then(() => window.__w3dDone && window.__w3dDone());
