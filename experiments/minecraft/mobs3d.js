// 3D 블록 인형 (운영자 2026-12-09 '애니메이션이 게임과 맞게'): 위키 스킨 텍스처(assets/blocks/skins)로
// 머리·몸·팔·다리를 따로 조립하고, 가죽 갑옷은 게임처럼 한 겹 부풀려 입힘. three.js로 그려서 2D 캔버스에 붙임.
// window.MOB3D.draw(ctx, {skin, cx, footY, h, yaw, walk, armL, armR, head, armor, alpha})
import * as THREE from './vendor/three.module.min.js';

const SK = {   // 스킨 종류: 팔다리 굵기(4 또는 2), 텍스처 높이(64 또는 32), 덧옷, 좀비처럼 팔을 앞으로
  steve: {thin: false, zarms: false},
  zombie: {thin: false, zarms: true},
  husk: {thin: false, zarms: true},
  drowned: {thin: false, zarms: true},
  frost: {thin: false, zarms: true, over: 'frosto'},
  skeleton: {thin: true, zarms: false},
  stray: {thin: true, zarms: false, over: 'strayo'},
};
const PX = 20;   // 렌더 캔버스에서 모델 1칸 = 20px
const RW = 1200, RH = 1100;   // 렌더 캔버스 크기 (모델 x -30~30, y -6~49)
const renderer = new THREE.WebGLRenderer({antialias: false, alpha: true, preserveDrawingBuffer: true});
renderer.setSize(RW, RH, false); renderer.setPixelRatio(1);
const scene = new THREE.Scene();
const cam = new THREE.OrthographicCamera(-RW / PX / 2, RW / PX / 2, 49, -6, -200, 200);
cam.position.set(0, 0, 100); cam.lookAt(0, 0, 0);
cam.top = 49; cam.bottom = 49 - RH / PX; cam.updateProjectionMatrix();
scene.add(new THREE.AmbientLight(0xffffff, 0.62));
const sun = new THREE.DirectionalLight(0xffffff, 0.75); sun.position.set(-0.4, 1, 0.8); scene.add(sun);

const loader = new THREE.TextureLoader(); const TEX = {};
function loadTex(name) { return new Promise(r => loader.load(`assets/blocks/skins/${name}.png`, t => { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; TEX[name] = t; r(); })); }

// 상자 하나: 크기 w,h,d (칸), 텍스처 좌표 (u,v), 부풀림 inf
function part(tex, w, h, d, u, v, inf = 0, tint = null, mirror = false) {
  const g = new THREE.BoxGeometry(w + inf * 2, h + inf * 2, d + inf * 2);
  const TW = tex.image.width, TH = tex.image.height;
  // BoxGeometry 면 순서: +x, -x, +y, -y, +z, -z  (+z = 앞, -x = 캐릭터 오른쪽)
  const R = {right: [u, v + d, d, h], front: [u + d, v + d, w, h], left: [u + d + w, v + d, d, h], back: [u + 2 * d + w, v + d, w, h], top: [u + d, v, w, d], bottom: [u + d + w, v, w, d]};
  const order = mirror ? ['right', 'left', 'top', 'bottom', 'front', 'back'] : ['left', 'right', 'top', 'bottom', 'front', 'back'];
  const uv = g.attributes.uv;
  order.forEach((f, fi) => { let [x0, y0, ww, hh] = R[f]; const flip = mirror && f !== 'top' && f !== 'bottom';
    for (let i = 0; i < 4; i++) { let fx = (i % 2) ? 1 : 0; if (flip) fx = 1 - fx; uv.setXY(fi * 4 + i, (x0 + fx * ww) / TW, 1 - (y0 + (i < 2 ? 0 : hh)) / TH); } });
  uv.needsUpdate = true;
  const mat = new THREE.MeshLambertMaterial({map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide});
  if (tint) mat.color = new THREE.Color(tint);
  return new THREE.Mesh(g, mat);
}

function hasPixels(tex, x, y, w, h) { const c = document.createElement('canvas'); c.width = tex.image.width; c.height = tex.image.height; const g = c.getContext('2d'); g.drawImage(tex.image, 0, 0); const d = g.getImageData(x, y, w, h).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) return true; return false; }
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
function build(skin, armor) {
  const s = SK[skin], tex = TEX[skin], tall = tex.image.height === 64, aw = s.thin ? 2 : 4;
  const ownL = tall && hasPixels(tex, 32, 48, 16, 16);   // 왼팔·왼다리 칸이 비어 있으면(좀비·허스크) 오른쪽을 뒤집어 씀 (운영자 2026-12-09 '좀비 팔 한쪽 없어졌어')
  const root = new THREE.Group(), P = {};
  const add = (name, piv, mesh, off) => { const gp = new THREE.Group(); gp.position.set(...piv); mesh.position.set(...off); gp.add(mesh); root.add(gp); P[name] = gp; return gp; };
  add('head', [0, 24, 0], part(tex, 8, 8, 8, 0, 0), [0, 4, 0]);
  add('body', [0, 12, 0], part(tex, 8, 12, 4, 16, 16), [0, 6, 0]);
  add('armR', [-6 + (s.thin ? 1 : 0) * 0, 22, 0], part(tex, aw, 12, aw, 40, 16), [-(aw / 2) + (s.thin ? 1 : 0), -4, 0]);
  add('armL', [6, 22, 0], ownL ? part(tex, aw, 12, aw, 32, 48) : part(tex, aw, 12, aw, 40, 16, 0, null, true), [(aw / 2) - (s.thin ? 1 : 0), -4, 0]);
  add('legR', [-2, 12, 0], part(tex, aw, 12, aw, 0, 16), [0, -6, 0]);
  add('legL', [2, 12, 0], ownL ? part(tex, aw, 12, aw, 16, 48) : part(tex, aw, 12, aw, 0, 16, 0, null, true), [0, -6, 0]);
  if (tall) {   // 덧옷 층 (모자·겉옷)
    P.head.add(at(part(tex, 8, 8, 8, 32, 0, 0.5), 0, 4, 0));
    P.body.add(at(part(tex, 8, 12, 4, 16, 32, 0.25), 0, 6, 0));
    P.armR.add(at(part(tex, 4, 12, 4, 40, 32, 0.25), -2, -4, 0));
    if (ownL) P.armL.add(at(part(tex, 4, 12, 4, 48, 48, 0.25), 2, -4, 0));
    P.legR.add(at(part(tex, 4, 12, 4, 0, 32, 0.25), 0, -6, 0));
    if (ownL) P.legL.add(at(part(tex, 4, 12, 4, 0, 48, 0.25), 0, -6, 0));
  }
  if (s.over) {   // 스트레이·프로스트바이트 겉옷 (따로 된 텍스처)
    const o = TEX[s.over], ot = o.image.height === 64, ow = s.thin ? 4 : 4;
    P.head.add(at(part(o, 8, 8, 8, 0, 0, 0.6), 0, 4, 0));
    P.body.add(at(part(o, 8, 12, 4, 16, 16, 0.3), 0, 6, 0));
    P.armR.add(at(part(o, ow, 12, ow, 40, 16, 0.3), -(aw / 2) + (s.thin ? 1 : 0), -4, 0));
    P.armL.add(at(ot ? part(o, ow, 12, ow, 32, 48, 0.3) : part(o, ow, 12, ow, 40, 16, 0.3, null, true), (aw / 2) - (s.thin ? 1 : 0), -4, 0));
    P.legR.add(at(part(o, ow, 12, ow, 0, 16, 0.3), 0, -6, 0));
    P.legL.add(at(ot ? part(o, ow, 12, ow, 16, 48, 0.3) : part(o, ow, 12, ow, 0, 16, 0.3, null, true), 0, -6, 0));
  }
  if (armor) {   // 가죽 갑옷 (게임 기본 가죽색 #A06540으로 물들임). 1층: 투구·조끼·팔·장화, 2층: 바지
    const L1 = TEX.leather1, L2 = TEX.leather2, c = 0xa06540, has = k => armor === 'full' || armor.includes(k);
    if (has('helmet')) P.head.add(at(part(L1, 8, 8, 8, 0, 0, 1, c), 0, 4, 0));
    if (has('chest')) {
      P.body.add(at(part(L1, 8, 12, 4, 16, 16, 1, c), 0, 6, 0));
      P.armR.add(at(part(L1, 4, 12, 4, 40, 16, 1, c), -2 + (s.thin ? 1 : 0), -4, 0));
      P.armL.add(at(part(L1, 4, 12, 4, 40, 16, 1, c, true), 2 - (s.thin ? 1 : 0), -4, 0));
    }
    if (has('legs')) {
      P.body.add(at(part(L2, 8, 12, 4, 16, 16, 0.5, c), 0, 6, 0));
      P.legR.add(at(part(L2, 4, 12, 4, 0, 16, 0.5, c), 0, -6, 0));
      P.legL.add(at(part(L2, 4, 12, 4, 0, 16, 0.5, c, true), 0, -6, 0));
    }
    if (has('boots')) {
      P.legR.add(at(part(L1, 4, 12, 4, 0, 16, 1, c), 0, -6, 0));
      P.legL.add(at(part(L1, 4, 12, 4, 0, 16, 1, c, true), 0, -6, 0));
    }
  }
  return {root, P, zarms: s.zarms};
}

const cache = {};
function get(skin, armor) { const k = skin + '|' + (armor || ''); if (!cache[k]) cache[k] = build(skin, armor); return cache[k]; }

window.MOB3D = {
  ready: Promise.all(['steve', 'zombie', 'husk', 'drowned', 'frost', 'frosto', 'skeleton', 'stray', 'strayo', 'leather1', 'leather2'].map(loadTex)),
  // o: skin, cx, footY, h(화면에서 키, 32칸), yaw(라디안, 0=정면), walk(걷기 위상), armL/armR(앞으로 든 각, 라디안, 없으면 기본), head(고개), armor, alpha
  draw(ctx2, o) {
    const m = get(o.skin, o.armor); scene.add(m.root);
    m.root.rotation.set(0.12, o.yaw ?? -0.55, 0);
    const sw = o.walk !== undefined ? Math.sin(o.walk) * 0.7 : 0;
    const base = m.zarms ? -Math.PI / 2 : 0;
    m.P.armR.rotation.set(o.armR ?? (base + sw), 0, m.zarms ? 0 : 0.06);
    m.P.armL.rotation.set(o.armL ?? (base - sw), 0, m.zarms ? 0 : -0.06);
    m.P.legR.rotation.set(-sw, 0, 0); m.P.legL.rotation.set(sw, 0, 0);
    m.P.head.rotation.set(0, o.head ?? 0, 0);
    renderer.render(scene, cam); scene.remove(m.root);
    const sc = o.h / (32 * PX), dw = RW * sc, dh = RH * sc, foot = 49 * PX;   // 발 = 모델 y 0 = 캔버스 위에서 49칸
    ctx2.save(); ctx2.globalAlpha = o.alpha ?? 1; ctx2.imageSmoothingEnabled = true;
    ctx2.drawImage(renderer.domElement, o.cx - dw / 2, o.footY - foot * sc, dw, dh); ctx2.restore();
  },
};
window.MOB3D.ready.then(() => window.__mob3dDone && window.__mob3dDone());
