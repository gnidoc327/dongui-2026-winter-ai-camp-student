// 상자와 원기둥을 모아 한 덩어리로 합치는 도구.
// 부품이 수천 개여도 재질마다 그리기 한 번으로 끝나서, 내장 그래픽에서도 돌아간다.
import * as THREE from 'three';

export const FONT = '"Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", system-ui, sans-serif';

/** 씨앗이 같으면 늘 같은 순서로 나오는 난수. 새로고침해도 나무와 차가 같은 자리에 있다. */
export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** 컴퓨터에서 '움직임 줄이기'를 켠 사람에게는 떨림과 깜박임을 보이지 않는다. */
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function canvasTexture(w, h, draw, meters) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (meters) {                       // 이 그림 한 장이 실제로 몇 미터인지
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / meters[0], 1 / meters[1]);
  }
  return t;
}

// ── 재질 ────────────────────────────────────────────────────────────────
function speckle(g, w, h, n, seed, dark, light, size = 2) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() < .5 ? `rgba(0,0,0,${r() * dark})` : `rgba(255,255,255,${r() * light})`;
    const s = r() * size + .5;
    g.fillRect(r() * w, r() * h, s, s);
  }
}

const epoxy = () => canvasTexture(1024, 1024, (g, w, h) => {
  g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 9000, 3, .05, .12, 3);
  const r = rng(8);
  for (let i = 0; i < 26; i++) {      // 바퀴와 짐이 지나간 자국
    g.strokeStyle = `rgba(40,45,48,${.02 + r() * .04})`; g.lineWidth = 2 + r() * 9;
    g.beginPath(); const x = r() * w, y = r() * h;
    g.moveTo(x, y); g.bezierCurveTo(x + r() * 300 - 150, y + r() * 200, x + r() * 300 - 150, y + r() * 400, x + r() * 200 - 100, y + r() * 600); g.stroke();
  }
  g.strokeStyle = 'rgba(30,34,36,.3)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h);
}, [8, 8]);

const ribs = (px, seed) => (g, w, h) => {
  g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += px) {
    const s = g.createLinearGradient(x, 0, x + px, 0);
    s.addColorStop(0, 'rgba(0,0,0,.26)'); s.addColorStop(.09, 'rgba(255,255,255,.5)'); s.addColorStop(.18, 'rgba(0,0,0,.02)');
    s.addColorStop(.86, 'rgba(0,0,0,.05)'); s.addColorStop(1, 'rgba(0,0,0,.2)');
    g.fillStyle = s; g.fillRect(x, 0, px, h);
  }
  speckle(g, w, h, 500, seed, .05, .05, 2);
};

const asphalt = () => canvasTexture(512, 512, (g, w, h) => {
  g.fillStyle = '#d9d9d9'; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 26000, 5, .22, .3, 2);
}, [5, 5]);

const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });

export const MAT = {
  // 공장 안
  paint: std({ roughness: .46, metalness: .08 }),
  steel: std({ roughness: .3, metalness: .88 }),
  rough: std({ roughness: .92, metalness: 0 }),
  floor: std({ roughness: .36, metalness: 0, map: epoxy() }),
  glass: new THREE.MeshStandardMaterial({ color: 0xbfdbe6, transparent: true, opacity: .2, roughness: .06, metalness: .2, depthWrite: false, side: THREE.DoubleSide }),
  // 건물 껍데기와 바깥
  wall: std({ roughness: .72, metalness: .05, map: canvasTexture(256, 64, ribs(64, 1), [1.2, 1.2]) }),
  roof: std({ roughness: .5, metalness: .25, map: canvasTexture(64, 256, (g, w, h) => { g.save(); g.translate(w, 0); g.rotate(Math.PI / 2); ribs(64, 2)(g, h, w); g.restore(); }, [2, 2.4]) }),
  asphalt: std({ roughness: .95, metalness: 0, map: asphalt() }),
  out: std({ roughness: .82, metalness: .02 }),
  outSteel: std({ roughness: .4, metalness: .7 }),
  // 스스로 빛나는 것. 밝기는 색으로 준다
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
};
MAT.asphalt.polygonOffset = true; MAT.asphalt.polygonOffsetFactor = -1; MAT.asphalt.polygonOffsetUnits = -1;
// 같은 모양 여러 개를 한 번에 그리는 부품(InstancedMesh)이 쓴다. 보통 부품과 재질을 나눠 쓰면 그릴 때마다 셰이더를 바꿔 끼우느라 느려진다
const MANY = Object.fromEntries(['paint', 'steel', 'rough', 'glass', 'glow'].map(name => [name, MAT[name].clone()]));
MAT.many = MANY;
/** 공장 안 재질. 주변 반사를 바깥 하늘이 아니라 천장 등에서 받는다. */
export const INDOOR = [MAT.paint, MAT.steel, MAT.rough, MAT.floor, MAT.glass, MANY.paint, MANY.steel, MANY.rough, MANY.glass];

// ── 도형 ────────────────────────────────────────────────────────────────
/** 모서리를 조금 깎은 상자. 깎인 면이 빛을 받아 실제 철판처럼 보인다. */
function bevelBox(w, h, d, cut) {
  const X = w / 2, Y = h / 2, Z = d / 2, k = Math.min(cut, X * .8, Y * .8, Z * .8), out = [];
  const p = (sx, sy, sz, ax) => [sx * (ax === 0 ? X : X - k), sy * (ax === 1 ? Y : Y - k), sz * (ax === 2 ? Z : Z - k)];
  const face = (...pts) => {
    const [a, b, c] = pts, u = b.map((x, i) => x - a[i]), v = c.map((x, i) => x - a[i]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const mid = [0, 1, 2].map(i => pts.reduce((s, q) => s + q[i], 0));
    if (n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] < 0) pts.reverse();      // 볼록하니까 바깥을 보게 뒤집으면 된다
    for (let i = 1; i < pts.length - 1; i++) out.push(...pts[0], ...pts[i], ...pts[i + 1]);
  };
  for (const s of [-1, 1]) {
    face(p(s, 1, 1, 0), p(s, 1, -1, 0), p(s, -1, -1, 0), p(s, -1, 1, 0));
    face(p(1, s, 1, 1), p(1, s, -1, 1), p(-1, s, -1, 1), p(-1, s, 1, 1));
    face(p(1, 1, s, 2), p(-1, 1, s, 2), p(-1, -1, s, 2), p(1, -1, s, 2));
    for (const t of [-1, 1]) {
      face(p(s, t, 1, 0), p(s, t, 1, 1), p(s, t, -1, 1), p(s, t, -1, 0));
      face(p(s, 1, t, 0), p(s, 1, t, 2), p(s, -1, t, 2), p(s, -1, t, 0));
      face(p(1, s, t, 1), p(1, s, t, 2), p(-1, s, t, 2), p(-1, s, t, 1));
      for (const r of [-1, 1]) face(p(s, t, r, 0), p(s, t, r, 1), p(s, t, r, 2));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  g.computeVertexNormals();
  return g;
}

const m4 = new THREE.Matrix4(), n3 = new THREE.Matrix3(), va = new THREE.Vector3(), vb = new THREE.Vector3();
const quat = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YXZ'), one = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);

export class Kit {
  /** floor는 바닥 높이. 원점에 두고 만드는 부품은 낮게 주면 바닥 그늘이 지지 않는다. */
  constructor(floor = 0) { this.bins = new Map(); this.base = new THREE.Matrix4(); this.floor = floor; }

  /** fn 안에서 넣는 것의 기준 자리를 (x, y, z)로 옮기고 ry만큼 돌린다. */
  at(x, y, z, ry, fn) {
    const keep = this.base;
    this.base = keep.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z));
    fn(this);
    this.base = keep;
    return this;
  }

  _add(mat, color, geo, local) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    m4.multiplyMatrices(this.base, local); n3.getNormalMatrix(m4); col.set(color);
    const n = P.count, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), rgb = new Float32Array(n * 3), uv = mat.map ? new Float32Array(n * 2) : null;
    const shade = INDOOR.includes(mat) && mat !== MAT.floor;
    for (let i = 0; i < n; i++) {
      va.fromBufferAttribute(P, i).applyMatrix4(m4).toArray(pos, i * 3);
      vb.fromBufferAttribute(N, i).applyMatrix3(n3).normalize().toArray(nor, i * 3);
      const s = shade ? mix(.72, 1, clamp((va.y - this.floor) / 1.1)) : 1;      // 바닥에 가까울수록 어둡게: 떠 보이지 않는다
      rgb[i * 3] = col.r * s; rgb[i * 3 + 1] = col.g * s; rgb[i * 3 + 2] = col.b * s;
      if (!uv) continue;
      if (mat.userData.ownUv) { uv[i * 2] = U.getX(i); uv[i * 2 + 1] = U.getY(i); continue; }
      const ax = Math.abs(vb.x), ay = Math.abs(vb.y), az = Math.abs(vb.z);      // 미터 단위로 무늬를 입힌다
      uv[i * 2] = ax > ay && ax > az ? va.z : va.x;
      uv[i * 2 + 1] = ay >= ax && ay >= az ? va.z : va.y;
    }
    if (!this.bins.has(mat)) this.bins.set(mat, []);
    this.bins.get(mat).push({ pos, nor, rgb, uv });
    return this;
  }

  geo(mat, color, geometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    return this._add(mat, color, geometry, new THREE.Matrix4().compose(va.set(x, y, z), quat.setFromEuler(eul.set(rx, ry, rz)), one));
  }
  /** 상자. y는 밑면 높이, cut은 모서리를 깎는 크기. */
  box(mat, color, w, h, d, x, y, z, { cut = 0, rx = 0, ry = 0, rz = 0 } = {}) {
    return this.geo(mat, color, cut ? bevelBox(w, h, d, cut) : new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, rx, ry, rz);
  }
  /** 원기둥. 가운데가 (x, y, z), 길이 방향이 axis. r2를 주면 아래쪽 반지름이 달라진다. */
  rod(mat, color, r, len, x, y, z, axis = 'y', { r2 = r, seg = 20, open = false } = {}) {
    return this.geo(mat, color, new THREE.CylinderGeometry(r, r2, len, seg, 1, open), x, y, z, axis === 'z' ? Math.PI / 2 : 0, 0, axis === 'x' ? Math.PI / 2 : 0);
  }
  /** 두 점을 잇는다. round가 참이면 관, 아니면 각재. */
  span(mat, color, t, a, b, round = false) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
    quat.setFromUnitVectors(UP, B.clone().sub(A).normalize());
    const local = new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), quat, one);
    return this._add(mat, color, round ? new THREE.CylinderGeometry(t, t, len, 10) : new THREE.BoxGeometry(t, len, t), local);
  }

  /** 점들을 부드럽게 잇는 전선. */
  tube(mat, color, r, points, sides = 8) {
    const line = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    return this.geo(mat, color, new THREE.TubeGeometry(line, points.length * 6, r, sides));
  }

  geometry(mat) {
    const parts = this.bins.get(mat), n = parts.reduce((s, p) => s + p.pos.length, 0), g = new THREE.BufferGeometry();
    for (const [name, key, size] of [['position', 'pos', 3], ['normal', 'nor', 3], ['color', 'rgb', 3], ['uv', 'uv', 2]]) {
      if (!parts[0][key]) continue;
      const all = new Float32Array(n / 3 * size);
      let at = 0;
      for (const p of parts) { all.set(p[key], at); at += p[key].length; }
      g.setAttribute(name, new THREE.BufferAttribute(all, size));
    }
    return g;
  }
  /** 모은 것을 재질마다 하나로 합쳐 돌려준다. */
  build({ shadow = true } = {}) {
    const group = new THREE.Group();
    for (const mat of this.bins.keys()) {
      const mesh = new THREE.Mesh(this.geometry(mat), mat);
      mesh.castShadow = shadow && !mat.transparent && !mat.isMeshBasicMaterial && mat !== MAT.floor && mat !== MAT.asphalt;
      mesh.receiveShadow = !mat.isMeshBasicMaterial;
      group.add(mesh);
    }
    this.bins.clear();
    return group;
  }
}

// ── 글자 ────────────────────────────────────────────────────────────────
/** 표지판과 바닥 글자를 그림 한 장에 모아 그린다. */
export class Signs {
  constructor(size = 2048) {
    const c = document.createElement('canvas');
    c.width = c.height = this.size = size;
    this.g = c.getContext('2d');
    this.x = this.y = this.row = 0; this.drawn = new Map();
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, map, transparent: true, alphaTest: .02, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.mat.userData.ownUv = true;
  }
  /** 가로 w미터, 세로 h미터 판. draw(g, 가로픽셀, 세로픽셀)로 그린다. flat이면 바닥에 눕힌다. key가 같으면 전에 그린 것을 다시 쓴다. */
  plate(kit, w, h, x, y, z, ry, draw, { px = 90, flat = false, key } = {}) {
    const W = Math.round(w * px), H = Math.round(h * px), S = this.size;
    let at = key && this.drawn.get(key);
    if (!at) {
      if (this.x + W > S) { this.x = 0; this.y += this.row + 6; this.row = 0; }
      if (this.y + H > S) throw new Error('글자 그림판이 모자랍니다');
      const g = this.g; at = [this.x, this.y]; this.drawn.set(key, at);
      g.save(); g.translate(...at); g.beginPath(); g.rect(0, 0, W, H); g.clip(); draw(g, W, H); g.restore();
      this.x += W + 6; this.row = Math.max(this.row, H);
    }
    const plane = new THREE.PlaneGeometry(w, h), uv = plane.attributes.uv;
    for (let i = 0; i < 4; i++) uv.setXY(i, (at[0] + uv.getX(i) * W) / S, 1 - (at[1] + (1 - uv.getY(i)) * H) / S);
    kit.geo(this.mat, 0xffffff, plane, x, y, z, flat ? -Math.PI / 2 : 0, ry);
  }
  text(kit, text, w, h, x, y, z, ry, { bg, fg = '#1b2226', weight = 800, fill = .72, ...o } = {}) {
    this.plate(kit, w, h, x, y, z, ry, (g, W, H) => {
      if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); }
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      let s = H * fill;
      g.font = `${weight} ${s}px ${FONT}`;
      s *= Math.min(1, W * .92 / g.measureText(text).width);
      g.font = `${weight} ${s}px ${FONT}`;
      g.fillText(text, W / 2, H / 2 + s * .05);
    }, { key: [text, w, h, bg, fg, weight, fill, o.px].join('|'), ...o });
  }
}
