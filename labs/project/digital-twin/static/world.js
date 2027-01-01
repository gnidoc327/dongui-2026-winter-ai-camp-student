// 공장 건물, 마당, 바깥 풍경. 데이터에는 이런 정보가 없어서 배치와 생김새는 모두 상상으로 만들었다.
// 1칸 = 1미터. 동쪽이 +x, 남쪽(정문)이 +z.
import * as THREE from 'three';
import { Kit, MAT, canvasTexture, clamp, mix, rng, smooth, FONT } from './kit.js';

export const HALL = { x: 18, z: 30, eave: 9.4, ridge: 12.2 };
const GATE = { half: 4.6, h: 6.2 };
const DECK = { x0: -7, x1: 7, z0: -29.7, z1: -25.2, y: 3 };           // 북쪽 끝 전망대
const STAIR = { x0: 7, x1: 13, z0: -28.6, z1: -26.6 };
export const LIMIT = { x: 236, z0: -236, z1: 117 };                   // 걸어갈 수 있는 끝
const SEA = -2.2;

// ── 땅의 높이 ───────────────────────────────────────────────────────────
const lattice = (() => { const r = rng(77), t = Array.from({ length: 4096 }, r); return (i, j) => t[((i & 63) << 6) | (j & 63)]; })();
function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
  return mix(mix(lattice(i, j), lattice(i + 1, j), s), mix(lattice(i, j + 1), lattice(i + 1, j + 1), s), t);
}
const hills = (x, z) => noise(x * .014, z * .014) * .64 + noise(x * .037 + 9, z * .037) * .28 + noise(x * .08, z * .08 + 5) * .08;

/** 공장 터는 평평하고, 멀어지면 언덕이 된다. 도로를 따라서는 골짜기, 남쪽은 바다. */
function shape(x, z) {
  const d = Math.hypot(Math.max(0, Math.abs(x) - 104), Math.max(0, -z - 72, z - 100));
  const rise = smooth(0, 190, d) * smooth(8, 60, Math.abs(z - 77)) * (1 - smooth(60, 116, z));
  return rise * (14 + 62 * hills(x, z)) - smooth(106, 140, z) * 6;
}

// 땅을 이루는 격자. 가까운 곳은 촘촘하고 멀수록 성기다. 끝은 안개에 묻힌다
const NX = 160, NZ = 120;
const GX = Array.from({ length: NX + 1 }, (_, i) => { const u = i / NX * 2 - 1; return 900 * (.42 * u + .58 * u ** 3); });
const GZ = Array.from({ length: NZ + 1 }, (_, i) => { const u = 1 - i / NZ; return 190 - 1090 * (.45 * u + .55 * u ** 3); });
const GY = new Float32Array((NX + 1) * (NZ + 1)).map((_, i) => shape(GX[i % (NX + 1)], GZ[Math.floor(i / (NX + 1))]));
/** 작은 것부터 늘어선 line에서 v가 든 칸 번호. */
function slot(line, v) {
  let a = 0, b = line.length - 1;
  while (b - a > 1) { const m = (a + b) >> 1; if (line[m] <= v) a = m; else b = m; }
  return a;
}
/** 그 자리의 땅 높이. 눈에 보이는 바로 그 삼각형에서 읽으므로 사람도 나무도 뜨거나 파묻히지 않는다. */
export function terrain(x, z) {
  const i = slot(GX, x), j = slot(GZ, z), u = clamp((x - GX[i]) / (GX[i + 1] - GX[i])), v = clamp((z - GZ[j]) / (GZ[j + 1] - GZ[j]));
  const at = (p, q) => GY[(j + q) * (NX + 1) + i + p], b = at(0, 1), d = at(1, 0);
  return u + v <= 1 ? at(0, 0) + (d - at(0, 0)) * u + (b - at(0, 0)) * v : at(1, 1) + (b - at(1, 1)) * (1 - u) + (d - at(1, 1)) * (1 - v);
}

/** 발이 닿는 높이. 전망대 아래와 위를 구별하려고 지금 높이 y를 받는다. */
export function groundAt(x, z, y = 0) {
  if (z > DECK.z0 && z < DECK.z1 && x > DECK.x0 && x < DECK.x1 && y > DECK.y - .6) return DECK.y;
  if (z > STAIR.z0 && z < STAIR.z1 && x >= STAIR.x0 && x < STAIR.x1) {
    const s = DECK.y * (STAIR.x1 - x) / (STAIR.x1 - STAIR.x0);
    if (y > s - .7) return s;
  }
  return terrain(x, z);
}

export const isInside = p => Math.abs(p.x) < HALL.x && Math.abs(p.z) < HALL.z && p.y < HALL.eave + 1;

export function buildWorld(scene, signs) {
  const solid = [], block = (x0, x1, z0, z1, y1 = 30, y0 = -9) => { const b = { x0, x1, z0, z1, y0, y1 }; solid.push(b); return b; };
  const loose = [];      // 손으로 들 수 있는 상자와 드럼통. 여기서는 자리만 적고, 그리고 움직이는 것은 carry.js가 한다
  const r = rng(2026);

  const winIn = new THREE.MeshStandardMaterial({ color: 0x9fb8c6, roughness: .2, emissive: 0xcfe4f2, emissiveIntensity: 1 });
  const winOut = new THREE.MeshStandardMaterial({ color: 0x5f7f93, roughness: .12, metalness: .5, emissive: 0xffdca0, emissiveIntensity: 0 });
  const skylight = new THREE.MeshStandardMaterial({ color: 0xdfe9ee, roughness: .5, emissive: 0xe4f0f8, emissiveIntensity: .6, side: THREE.DoubleSide });
  const lit = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

  const M = MAT.mark ??= Object.assign(MAT.rough.clone(), { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });      // 바닥 표시
  // 바깥 물건의 칠. 공장 천장 등이 아니라 하늘을 비춰서, 밤에 저 혼자 밝아 보이지 않는다
  const P = MAT.coat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .1 });
  /** 합쳐서 내놓는다. 바닥 표시와 창은 그림자를 만들지 않는다. */
  const put = (kit, into = scene) => { const g = kit.build(); for (const c of g.children) if ([M, winIn, winOut, skylight].includes(c.material)) c.castShadow = false; into.add(g); };

  // ── 공장 껍데기 ───────────────────────────────────────────────────────
  const { x: HX, z: HZ, eave: E, ridge: R } = HALL, IVORY = 0xdfe1da, BAND = 0x4f7387, T = .3;
  const shell = new Kit(), k = shell, o = shell;      // 껍데기, 안 살림(k), 바깥(o)을 한데 모아 재질마다 한 번에 그린다
  shell.box(MAT.floor, 0xa7adaa, HX * 2 - .2, .3, HZ * 2 - .2, 0, -.3, 0);
  for (const s of [-1, 1]) {
    const x = s * HX;
    shell.box(MAT.wall, BAND, T + .06, 1.2, HZ * 2 + T, x, 0, 0);
    shell.box(MAT.wall, IVORY, T, 4.2, HZ * 2 + T, x, 1.2, 0);
    shell.box(MAT.wall, IVORY, T, E - 7.9, HZ * 2 + T, x, 7.9, 0);
    shell.box(MAT.outSteel, 0x8d979b, T + .1, .12, HZ * 2, x, 5.36, 0); shell.box(MAT.outSteel, 0x8d979b, T + .1, .12, HZ * 2, x, 7.84, 0);
    for (let z = -HZ; z <= HZ; z += 2) shell.box(MAT.outSteel, 0x8d979b, T + .08, 2.5, z % 10 ? .08 : .4, x, 5.4, z);
    block(x - .5, x + .5, -HZ - .3, HZ + .3);
    // 남쪽 벽: 가운데가 정문
    const w = HX - GATE.half, c = s * (GATE.half + w / 2);
    shell.box(MAT.wall, BAND, w, 1.2, T + .06, c, 0, HZ); shell.box(MAT.wall, IVORY, w, E - 1.2, T, c, 1.2, HZ);
    block(Math.min(c - w / 2, c + w / 2), Math.max(c - w / 2, c + w / 2), HZ - .5, HZ + .5);
    shell.box(MAT.paint, 0xf0b400, .34, GATE.h, .62, s * (GATE.half + .02), 0, HZ, { cut: .03 });
    for (let y = .3; y < GATE.h - .4; y += .9) shell.box(MAT.paint, 0x1e2224, .36, .45, .64, s * (GATE.half + .02), y, HZ);
  }
  shell.box(MAT.wall, IVORY, GATE.half * 2, E - GATE.h, T, 0, GATE.h, HZ);
  shell.box(MAT.paint, 0x7c878c, GATE.half * 2 + .6, .85, .8, 0, GATE.h - .1, HZ - .5, { cut: .06 });       // 말아 올린 셔터
  shell.box(MAT.wall, BAND, HX * 2, 1.2, T + .06, 0, 0, -HZ); shell.box(MAT.wall, IVORY, HX * 2, E - 1.2, T, 0, 1.2, -HZ);
  block(-HX, HX, -HZ - .5, -HZ + .5); block(-GATE.half, GATE.half, HZ - .5, HZ + .5, 30, GATE.h);      // 북쪽 벽, 정문 위의 벽
  for (const s of [-1, 1]) {        // 박공
    const tri = new THREE.Shape([new THREE.Vector2(-HX - .15, E), new THREE.Vector2(HX + .15, E), new THREE.Vector2(0, R)]);
    shell.geo(MAT.wall, IVORY, new THREE.ExtrudeGeometry(tri, { depth: T, bevelEnabled: false }), 0, 0, s * HZ - T / 2);
  }
  // 기둥과 크레인 레일
  for (let z = -HZ + .5; z <= HZ; z += (HZ * 2 - 1) / 6) for (const s of [-1, 1]) {
    const x = s * 17.45;
    shell.box(MAT.paint, 0x9aa9b0, .1, E, .36, x - .18, 0, z); shell.box(MAT.paint, 0x9aa9b0, .1, E, .36, x + .18, 0, z); shell.box(MAT.paint, 0x8a99a0, .34, E, .06, x, 0, z);
    shell.box(MAT.paint, 0xf0b400, .5, 1.1, .4, x, 0, z, { cut: .03 });
    shell.box(MAT.paint, 0x8a99a0, .9, .3, .26, s * 16.7, 6.62, z);
  }
  for (const s of [-1, 1]) {
    shell.box(MAT.paint, 0x6f7f87, .34, .5, HZ * 2 - 1, s * 16.4, 6.92, 0, { cut: .03 }); shell.box(MAT.steel, 0xb9c0c3, .1, .1, HZ * 2 - 1, s * 16.4, 7.42, 0);
  }
  shell.rod(MAT.steel, 0xc5cccf, .36, 50, -12.7, 8.55, 0, 'z', { seg: 24 });       // 환기 덕트
  for (let z = -24; z <= 24; z += 4) shell.rod(MAT.steel, 0xa9b1b5, .39, .09, -12.7, 8.55, z, 'z', { seg: 24 });
  for (const s of [-1, 1]) for (const [m, side] of [[winOut, 1], [winIn, -1]]) shell.geo(m, 0xffffff, new THREE.PlaneGeometry(HZ * 2, 2.5), s * (HX + side * .06), 6.65, 0, 0, s * side * Math.PI / 2);

  // 지붕. 위에서 내려다볼 때는 통째로 숨긴다
  const roofKit = new Kit(), a = Math.atan((R - E) / HX), L = 19.3, roof = new THREE.Group();
  const cuts = [[-30.9, -19.2], [-16.8, -1.2], [1.2, 16.8], [19.2, 30.9]];
  for (const s of [-1, 1]) {
    const cx = s * L / 2 * Math.cos(a), cy = R + .12 - L / 2 * Math.sin(a);
    for (const [z0, z1] of cuts) roofKit.box(MAT.roof, 0x3f78ad, L, .14, z1 - z0, cx, cy - .07, (z0 + z1) / 2, { rz: -s * a });
    for (const z of [-18, 0, 18]) for (const [mat, from, to] of [[skylight, 0, 18], [MAT.roof, 18, L]]) {      // 채광창은 벽까지만. 처마는 지붕재로 막는다
      const m = (from + to) / 2; roofKit.box(mat, 0x3f78ad, to - from, .06, 2.4, s * m * Math.cos(a), R + .09 - m * Math.sin(a), z, { rz: -s * a });
    }
    for (let i = 1; i < 6; i++) roofKit.box(MAT.paint, 0x8a99a0, .12, .2, 60, s * i * 3, R - i * 3 * Math.tan(a) - .32, 0);
    roofKit.box(MAT.outSteel, 0x5c6a72, .26, .22, 61.8, s * (HX + .95), E - .12, 0);
  }
  roofKit.box(MAT.roof, 0x356a9b, 1.1, .12, 61.8, 0, R + .12, 0);
  for (let z = -20; z <= 20; z += 10) {       // 트러스
    const C = 0x9aa9b0, top = x => R - .42 - Math.abs(x) * Math.tan(a), low = 9.25;
    roofKit.span(MAT.paint, C, .16, [-17.3, low, z], [17.3, low, z]);
    for (const s of [-1, 1]) {
      roofKit.span(MAT.paint, C, .16, [0, top(0), z], [s * 17.3, top(17.3), z]);
      for (let i = 0; i < 5; i++) { const x0 = s * i * 3.4, x1 = s * (i + 1) * 3.4; roofKit.span(MAT.paint, C, .08, [x0, i % 2 ? top(x0) : low, z], [x1, i % 2 ? low : top(x1), z]); roofKit.span(MAT.paint, C, .07, [x1, low, z], [x1, top(x1), z]); }
    }
    roofKit.span(MAT.paint, C, .08, [0, low, z], [0, top(0), z]);
  }
  put(roofKit, roof);
  scene.add(roof);

  // ── 공장 안 살림 ──────────────────────────────────────────────────────
  const YEL = 0xf0b400;
  k.box(M, 0x4f9273, 6.4, .02, 54.2, 0, -.014, 2.7);                    // 통로
  for (const s of [-1, 1]) k.box(M, YEL, .13, .02, 54.2, s * 3.27, -.012, 2.7);
  k.box(M, YEL, 6.67, .02, .13, 0, -.012, -24.4);
  for (let x = -2.8; x <= 2.9; x += .8) k.box(M, 0xeef0ec, .42, .02, 1.7, x, -.010, 27.4);

  // 전망대
  const { x0, x1, z0, z1, y: DY } = DECK, dw = x1 - x0, dd = z1 - z0;
  k.box(MAT.paint, 0x59676e, dw, .22, dd, 0, DY - .22, (z0 + z1) / 2, { cut: .02 });
  k.box(MAT.rough, 0x7f8a8f, dw - .1, .012, dd - .1, 0, DY, (z0 + z1) / 2);
  for (const x of [-6.7, 0, 6.7]) for (const z of [z0 + .4, z1 - .3]) k.box(MAT.paint, 0x59676e, .2, DY - .2, .2, x, 0, z);
  const rail = (ax, az, bx, bz, ya = DY, yb = DY) => {
    for (const h of [.55, 1.08]) k.span(MAT.paint, YEL, .03, [ax, ya + h, az], [bx, yb + h, bz], true);
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 1.6));
    for (let i = 0; i <= n; i++) { const t = i / n, y = mix(ya, yb, t); k.span(MAT.paint, YEL, .032, [mix(ax, bx, t), y, mix(az, bz, t)], [mix(ax, bx, t), y + 1.08, mix(az, bz, t)], true); }
  };
  rail(x0, z1 - .08, x1, z1 - .08); rail(x0 + .06, z0 + .3, x0 + .06, z1 - .08); rail(x1 - .06, STAIR.z1 + .05, x1 - .06, z1 - .08);
  rail(STAIR.x0, STAIR.z1, STAIR.x1, STAIR.z1, DY, 0); rail(STAIR.x0, STAIR.z0, STAIR.x1, STAIR.z0, DY, 0);
  for (let i = 0; i < 15; i++) k.box(MAT.paint, i % 2 ? 0x6a787f : 0x74838a, .46, .06, 1.96, STAIR.x0 + .2 + i * .4, DY - .06 - (i + .5) * .2, (STAIR.z0 + STAIR.z1) / 2);
  for (const z of [STAIR.z0 + .05, STAIR.z1 - .05]) k.span(MAT.paint, 0x4b585f, .16, [STAIR.x0, DY - .22, z], [STAIR.x1, -.08, z]);
  block(x0, x1, z0, z1, DY - .02, DY - .22);      // 전망대 바닥판. 아래에서 던진 것이 뚫고 올라오지 않게
  block(x0, x1, z1 - .2, z1, DY + 1.1, DY); block(x0, x0 + .2, z0, z1, DY + 1.1, DY); block(x1 - .2, x1, STAIR.z1, z1, DY + 1.1, DY);
  block(STAIR.x0, STAIR.x1, STAIR.z1 - .05, STAIR.z1 + .05, DY + 1); block(7, 9, STAIR.z0, STAIR.z1, 1.8); block(9, 11, STAIR.z0, STAIR.z1, .85);
  for (const x of [-3.6, 3.6]) k.at(x, DY, -26.2, 0, () => {              // 관제 책상
    k.box(MAT.paint, 0xd4d8d6, 2.4, .05, .8, 0, .7, 0, { cut: .015 }); for (const s of [-1, 1]) k.box(MAT.paint, 0x4b585f, .06, .7, .7, s * 1.1, 0, 0);
    for (const s of [-.6, .6]) { k.box(MAT.paint, 0x20272b, .95, .56, .05, s, .92, .1, { cut: .015 }); k.box(MAT.glow, 0x24455c, .87, .48, .01, s, .96, .07); k.box(MAT.paint, 0x20272b, .08, .2, .08, s, .74, .12); for (let i = 0; i < 9; i++) k.box(MAT.glow, 0x6fc0f0, .05, .06 + r() * .3, .01, s - .34 + i * .085, 1, .06); }
  });
  block(-4.9, -2.3, -26.7, -25.7, DY + 1.4, DY); block(2.3, 4.9, -26.7, -25.7, DY + 1.4, DY);

  // 선반, 원료 포대, 상자
  const crate = (x, y, z, w, h, d, color, ry = 0) => loose.push({ kind: 'crate', color, w, h, d, x, y, z, ry });
  const pallet = (x, y, z) => { for (let i = -2; i <= 2; i++) k.box(MAT.rough, 0xb08d5c, 1.2, .025, .17, x, y + .11, z + i * .24); for (const s of [-.5, 0, .5]) k.box(MAT.rough, 0x97784c, .1, .11, 1.12, x + s, y, z); };
  const CARTON = [0xb98f5e, 0xc49a68, 0xa9814f], BLUE = 0x2e6fb0;
  for (const z of [-22.6, -17.4]) {
    for (let bay = 0; bay < 2; bay++) for (let lv = 0; lv < 3; lv++) {
      const x = -15.6 + bay * 2.8, y = .02 + lv * 1.75;
      if (lv) for (const s of [-.5, .5]) k.box(MAT.paint, 0xe07a24, 2.7, .11, .06, x, y - .12, z + s);
      for (const s of [-.65, .65]) { pallet(x + s, y, z); const h = .6 + r() * .65; if (r() < .9) crate(x + s, y + .14, z, 1.02 + r() * .1, h, .95, r() < .3 ? BLUE : CARTON[r() * 3 | 0]); }
    }
    for (let i = 0; i < 3; i++) for (const s of [-.55, .55]) k.box(MAT.paint, 0x2d5f8f, .09, 5.1, .09, -17 + i * 2.8, 0, z + s);
    block(-17.1, -11.3, z - .7, z + .7, 5.2);
  }
  const bags = (x, z, n) => { pallet(x, 0, z); for (let i = 0; i < n; i++) for (const [a2, b] of [[-.28, -.28], [.28, -.28], [-.28, .28], [.28, .28]]) k.box(MAT.rough, i % 2 ? 0xe9e6da : 0xf2f0e7, .54, .16, .54, x + a2, .14 + i * .155, z + b, { cut: .06, ry: (r() - .5) * .16 }); block(x - .6, x + .6, z - .6, z + .6, 2); };
  bags(-15.7, 25.2, 7); bags(-14.2, 25.5, 5); bags(-15.6, 16.6, 6); bags(-15.4, 8.6, 4);
  for (const [x, z] of [[-15.9, -13], [-15, -13.5], [-15.5, -12.1]]) loose.push({ kind: 'drum', color: 0x2c6ba0, w: .62, h: .885, d: .62, x, y: 0, z, ry: 0 });
  for (const z of [22.5, 18, 11.4, 6.6, .6, -4.6, -10.6, -15.4]) {
    const n = 2 + (r() * 3 | 0);
    pallet(15.2, 0, z); for (let i = 0; i < n; i++) for (const s of [-.3, .3]) crate(15.2 + s, .14 + i * .34, z, .56, .32, .78, i % 2 ? 0x2a67a5 : BLUE);
    block(14.6, 15.8, z - .57, z + .57, .137);
  }
  for (const [x, z] of [[-17, 10], [-17, -10], [17, 20.2], [17, -19.4]]) {      // 소화기
    k.rod(MAT.paint, 0xc8281e, .09, .46, x, .27, z); k.rod(MAT.rough, 0x1c1f21, .03, .1, x, .54, z);
    signs.text(k, '소화기', .7, .26, x + (x < 0 ? -.62 : .62), 1.85, z, x < 0 ? Math.PI / 2 : -Math.PI / 2, { bg: '#c8281e', fg: '#fff' });
  }
  signs.plate(k, 5.4, 1.1, -11.5, 6.6, HZ - .17, Math.PI, safetySign);

  // ── 바깥: 땅, 바다, 산 ────────────────────────────────────────────────
  const land = new THREE.PlaneGeometry(1, 1, NX, NZ).rotateX(-Math.PI / 2);
  {
    const P = land.attributes.position, C = new Float32Array(P.count * 3), c = new THREE.Color(), dry = new THREE.Color(0xa89a68), pine = new THREE.Color(0x4c5a37), bare = new THREE.Color(0x7d6f4e), sand = new THREE.Color(0xd8c9a2);
    for (let i = 0; i < P.count; i++) {
      const x = GX[i % (NX + 1)], z = GZ[Math.floor(i / (NX + 1))], y = GY[i], n = noise(x * .09, z * .09);
      P.setXYZ(i, x, y - .1, z);
      c.copy(dry).lerp(bare, n * .5).lerp(pine, smooth(3, 22, y) * (.55 + .45 * n)).lerp(sand, smooth(102, 112, z)).multiplyScalar(.86 + noise(x * .3, z * .3) * .26).toArray(C, i * 3);
    }
    land.setAttribute('color', new THREE.BufferAttribute(C, 3)); land.computeVertexNormals();
  }
  const landMesh = new THREE.Mesh(land, MAT.out); landMesh.receiveShadow = true; scene.add(landMesh);

  const ripple = waterNormals(), sea = new THREE.Mesh(new THREE.PlaneGeometry(3000, 1500), new THREE.MeshStandardMaterial({ color: 0x2c6275, roughness: .16, metalness: .25, normalMap: ripple, normalScale: new THREE.Vector2(.6, .6) }));
  // 같은 물결 그림을 크기와 각도를 달리해 세 번 겹치고, 잔물결부터 멀수록 옅게 한다. 한 번만 깔면 하늘에서 볼 때 바둑판처럼 보인다
  sea.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `
    vec2 w = vNormalMapUv; float away = length(vViewPosition);
    vec2 n1 = texture2D(normalMap, mat2(.89, .46, -.46, .89) * w).xy * 2. - 1.;
    vec2 n2 = texture2D(normalMap, mat2(.75, -.66, .66, .75) * w * .37 + .3).xy * 2. - 1.;
    vec2 n3 = texture2D(normalMap, mat2(.34, .94, -.94, .34) * w * .071 + .6).xy * 2. - 1.;
    float gust = .45 + 1.1 * smoothstep(-.35, .35, n3.y);
    vec2 slope = (n1 / (1. + away * .035) + n2 * .75 / (1. + away * .012) + n3 * .3 / (1. + away * .004)) * gust;
    normal = normalize(tbn * vec3(slope * normalScale, 1.));`); };
  ripple.repeat.set(3000 / 26, 1500 / 26); sea.rotation.x = -Math.PI / 2; sea.position.set(0, SEA, 108 + 750); scene.add(sea);

  const far = { pos: [], col: [] }, tint = new THREE.Color();      // 먼 산과 섬
  for (const [radius, base, tall, color, seed] of [[600, 40, 74, 0x56664c, 1.7], [860, 74, 130, 0x5d6f78, 5.2]]) {
    const n = 200; tint.set(color);
    const top = i => { const t = i / n * Math.PI * 2, s = Math.cos(t), f = smooth(-.05, .45, -s) + smooth(.62, .7, noise(i * .11 + seed, 3)) * .16; return [Math.sin(t) * radius, f * (base + tall * (noise(i * .13 + seed, 1) * .7 + noise(i * .4, seed) * .3)) - 4, s * radius]; };
    for (let i = 0; i < n; i++) { const p = top(i), q = top(i + 1), a0 = [p[0] * .86, -8, p[2] * .86], b0 = [q[0] * .86, -8, q[2] * .86]; far.pos.push(...a0, ...p, ...b0, ...b0, ...p, ...q); for (let j = 0; j < 6; j++) far.col.push(tint.r, tint.g, tint.b); }
  }
  const ridges = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(far.pos, 3)).setAttribute('color', new THREE.Float32BufferAttribute(far.col, 3)); ridges.computeVertexNormals();
  scene.add(new THREE.Mesh(ridges, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })));

  // ── 바깥: 마당과 건물 ─────────────────────────────────────────────────
  const GRAY = 0x7e8280, pave = (xa, xb, za, zb, y = 0, c = GRAY) => o.box(MAT.asphalt, c, xb - xa, .06, zb - za, (xa + xb) / 2, y - .07, (za + zb) / 2);
  pave(-62, 62, 30, 66); pave(18, 31, -46, 30); pave(-37, -18, -46, 30); pave(-18, 18, -46, -30); pave(-9, 9, 66, 72);
  pave(-890, 890, 72, 82, 0, 0x626567); o.box(MAT.out, 0xb5b3aa, 1780, .1, 1.6, 0, -.03, 82.8);
  for (const s of [-1, 1]) o.box(MAT.out, 0xb5b3aa, 881, .1, 1.6, s * 449.5, -.03, 71.2);      // 보도. 정문 앞은 비운다
  for (let x = -494; x < 500; x += 9) o.box(M, 0xe8b93a, 3.6, .02, .16, x, -.005, 77);
  for (const z of [72.5, 81.5]) o.box(M, 0xdadcd8, 1780, .02, .13, 0, -.005, z);
  for (let x = 18; x <= 58; x += 2.7) o.box(M, 0xdadcd8, .1, .02, 5, x, -.005, 62.6);
  for (const s of [-1, 1]) o.box(M, 0xdadcd8, .14, .02, 34, s * 5, -.005, 49);

  const lamps = [], building = (x, z, w, d, h, floors, wallC, roofC, name) => {
    o.box(MAT.wall, wallC, w, h, d, x, 0, z); o.box(MAT.out, roofC, w + .8, .4, d + .8, x, h, z); o.box(MAT.out, 0x59646a, w + .1, .5, d + .1, x, 0, z);
    const fh = h / floors;
    for (let f = 0; f < floors; f++) for (const [len, off, ax] of [[w, d / 2, 'x'], [d, w / 2, 'z']]) for (let i = 0, n = Math.floor(len / 2.6); i < n; i++) for (const s of [-1, 1]) {
      const u = (i + .5) * len / n - len / 2;
      if (name && ax === 'x' && s > 0 && floors > 1 && f === floors - 1 && Math.abs(u) < 3.6) continue;      // 간판 자리
      const wx = ax === 'x' ? x + u : x + s * (off + .02), wz = ax === 'x' ? z + s * (off + .02) : z + u, ry = ax === 'x' ? 0 : Math.PI / 2;
      o.box(MAT.outSteel, 0x35505f, 1.7, fh * .46, .08, wx, f * fh + fh * .32, wz, { ry });
      if (r() < .5) lamps.push([wx + (ax === 'x' ? 0 : s * .06), f * fh + fh * .32, wz + (ax === 'x' ? s * .06 : 0), 1.6, fh * .42, ry]);
    }
    block(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
    if (name) {      // 정면의 문과 처마
      const [dw, dh] = floors > 1 ? [2.8, 2.5] : [5.2, 4.8];
      o.box(MAT.outSteel, floors > 1 ? 0x24404f : 0x8d979b, dw, dh, .12, x, 0, z + d / 2 + .05); o.box(MAT.out, roofC, dw + 1, .16, 1.5, x, dh + .12, z + d / 2 + .7);
    }
    if (name) signs.text(o, name, Math.min(w * .4, 6), 1.3, x, h - .95, z + d / 2 + .17, 0, { fg: '#24516f' });
  };
  building(-48, 45, 22, 13, 11, 3, 0xe4e2da, 0x8a9296, '사무동');
  building(70, 12, 26, 46, 9, 1, 0xd3d8d6, 0x3f78ad, '2공장');
  building(-66, -20, 24, 34, 8, 1, 0xdcd9ce, 0xa1503f, '창고');
  building(12.5, 68.2, 4, 3, 3, 1, 0xe9e7df, 0x4f7387, '');
  o.box(P, 0xc8281e, 6.8, .13, .13, 5.6, .95, 69.4); for (let x = 2.6; x < 9; x += 1.4) o.box(P, 0xf2f2ee, .7, .14, .14, x, .945, 69.4); o.box(P, YEL, .4, 1.15, .4, 9.2, 0, 69.4, { cut: .04 });

  for (let i = 0; i < 3; i++) {       // 원료 사일로
    const z = 13 + i * 5.2, x = -22.2;
    o.rod(MAT.outSteel, 0xc9d0d2, 1.9, 7.4, x, 6.1, z, 'y', { seg: 28 }); o.rod(MAT.outSteel, 0xb3bbbe, 1.9, 1.9, x, 1.45, z, 'y', { r2: .3, seg: 28 }); o.rod(MAT.outSteel, 0xb3bbbe, .25, .9, x, 10.2, z, 'y', { r2: 1.9, seg: 28 });
    for (const y of [3.4, 5.2, 7, 8.8]) o.rod(MAT.outSteel, 0x98a2a6, 1.94, .08, x, y, z, 'y', { seg: 28 });
    for (const [a1, b1] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) o.box(MAT.outSteel, 0x7d888d, .16, 2.7, .16, x + a1 * 1.35, 0, z + b1 * 1.35);
    o.span(MAT.outSteel, 0x9ba5a9, .12, [x, .55, z], [x + 2.4, 1.6, z], true); o.span(MAT.outSteel, 0x9ba5a9, .12, [x + 2.4, 1.6, z], [x + 4.4, 5, z], true);
    block(x - 2, x + 2, z - 2, z + 2);
  }

  // 수전설비: 바깥 전기가 들어오는 곳
  o.box(MAT.out, 0x9b9a92, 14, .12, 17, 39, -.06, -26);
  for (const z of [-30, -22]) {
    o.box(P, 0x7f9187, 3, 2.5, 2.2, 39, .3, z, { cut: .08 }); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) o.box(P, 0x71837a, .07, 1.9, .5, 37.9 + i * .37, .6, z + s * 1.36);
    o.rod(P, 0x7f9187, .42, 2.4, 39, 3.6, z - .5, 'x'); for (const x of [38, 39, 40]) { for (let i = 0; i < 5; i++) o.rod(P, 0x6b3a26, .15 - i * .008, .1, x, 2.95 + i * .19, z + .5); o.rod(MAT.outSteel, 0xc9d0d2, .035, .5, x, 4, z + .5); }
    block(37.3, 40.7, z - 1.7, z + 1.7);
  }
  for (const x of [34, 44]) { for (const z of [-32.5, -19.5]) o.box(MAT.outSteel, 0xa8b0b3, .24, 7.4, .24, x, 0, z); o.box(MAT.outSteel, 0xa8b0b3, .24, .24, 13.2, x, 7.2, -26); }
  for (const z of [-30, -26, -22]) { o.span(MAT.out, 0x2a2e30, .035, [44, 7.2, z], [34, 7.2, z], true); o.span(MAT.out, 0x2a2e30, .035, [39, 7.2, z], [39, 4.2, z < -26 ? -29.5 : -21.5], true); }
  o.span(MAT.outSteel, 0x8d979b, .13, [34, 7.2, -26], [31, 6.6, -26.8], true); o.span(MAT.outSteel, 0x8d979b, .13, [31, 6.6, -26.8], [HX, 6.6, -26.8], true); o.box(MAT.outSteel, 0x8d979b, .18, 6.6, .18, 31, 0, -26.8);
  const fence = (xa, za, xb, zb, h = 2) => {
    const len = Math.hypot(xb - xa, zb - za), n = Math.round(len / 3);
    for (let i = 0; i <= n; i++) o.box(MAT.outSteel, 0x5d7f6a, .07, h, .07, mix(xa, xb, i / n), terrain(mix(xa, xb, i / n), mix(za, zb, i / n)), mix(za, zb, i / n));
    for (const y of [.25, h * .5, h - .08]) o.span(MAT.outSteel, 0x5d7f6a, .04, [xa, y, za], [xb, y, zb]);
    const t = .15; block(Math.min(xa, xb) - t, Math.max(xa, xb) + t, Math.min(za, zb) - t, Math.max(za, zb) + t, h);
  };
  fence(32, -34.5, 46, -34.5); fence(46, -34.5, 46, -17.5); fence(46, -17.5, 32, -17.5); fence(32, -34.5, 32, -17.5);
  signs.plate(o, 2.2, 1.1, 31.9, 1.3, -26, -Math.PI / 2, (g, w, h) => { g.fillStyle = '#f6c31c'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1f21'; g.font = `800 ${h * .34}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('위험 고압전기', w / 2, h * .34); g.font = `600 ${h * .2}px ${FONT}`; g.fillText('수전설비 · 들어가지 마시오', w / 2, h * .74); });
  for (const s of [-1, 1]) { fence(s * 92, -62, s * 92, 68); fence(s < 0 ? -9.4 : 14.7, 68, s * 92, 68); }      // 동쪽 울타리는 경비실에서 시작한다
  fence(-92, -62, 92, -62);

  signs.text(o, '1공장', 7, 2, 0, 8.05, HZ + .18, 0, { fg: '#123f63', weight: 900 });
  signs.plate(o, 6.4, 1.3, -11.3, 7.1, HZ + .18, 0, safetySign);
  signs.text(o, '정문', 1.5, .6, 12.5, 2.62, 69.73, 0, { fg: '#24516f' });

  // 송전탑과 전선
  const towers = [[58, -44], [96, -92], [146, -150], [206, -222], [280, -300]], arms = [[-3.4, .82], [3.4, .82], [-2.6, .95], [2.6, .95]], H = 30;
  const wire = [], tip = (t, [dx, hy]) => [t[0] + dx * .78, terrain(...t) + H * hy, t[1] + dx * .62];
  for (const t of towers) {
    const y = terrain(...t), S = 0x8f999d, leg = (sx, sz, f) => [t[0] + sx * mix(2.6, .42, f), y + H * f, t[1] + sz * mix(2.6, .42, f)];
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { o.span(MAT.outSteel, S, .2, leg(sx, sz, 0), leg(sx, sz, 1)); const nx = -sz, nz = sx; for (let i = 0; i < 6; i++) o.span(MAT.outSteel, S, .09, leg(sx, sz, i / 6), leg(nx, nz, (i + 1) / 6)); }
    for (const f of [.82, .95]) o.span(MAT.outSteel, S, .22, tip(t, [f > .9 ? -2.8 : -3.6, f]), tip(t, [f > .9 ? 2.8 : 3.6, f]));
    block(t[0] - 2.6, t[0] + 2.6, t[1] - 2.6, t[1] + 2.6, y + 8);
  }
  const sag = (p, q, drop) => { let last = p; for (let i = 1; i <= 14; i++) { const t = i / 14, now = [mix(p[0], q[0], t), mix(p[1], q[1], t) - Math.sin(Math.PI * t) * drop, mix(p[2], q[2], t)]; wire.push(...last, ...now); last = now; } };
  for (const arm of arms) for (let i = 0; i + 1 < towers.length; i++) sag(tip(towers[i], arm), tip(towers[i + 1], arm), 5);
  arms.slice(0, 3).forEach((arm, i) => sag(tip(towers[0], arm), [44, 7.3, -30 + i * 4], 1.6));
  const wires = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)), new THREE.LineBasicMaterial({ color: 0x2b3033 }));
  scene.add(wires);

  // 세워 둔 차와 트럭
  const PAINTS = [0xf1f2f0, 0xf1f2f0, 0x1d2022, 0x8f9699, 0xc4c9cb, 0x26415f, 0x7a1f1c, 0x5c6468];
  for (let i = 0; i < 15; i++) if (r() < .72) { const x = 19.4 + i * 2.7, c = PAINTS[r() * PAINTS.length | 0]; o.at(x, 0, 62.4 + (r() - .5) * .5, r() < .5 ? Math.PI / 2 : -Math.PI / 2, () => car(o, c)); block(x - 1, x + 1, 60.2, 64.6, 1.6); }
  o.at(-14, 0, 44, .5, () => truck(o)); block(-17.2, -10.8, 40.8, 47.2, 3.4);

  // 가로등
  const poles = [];
  for (let x = -225; x <= 225; x += 30) poles.push([x, 70.6, 0]);
  for (const [x, z, ry] of [[-30, 58, Math.PI], [30, 58, Math.PI], [-41, 33, 0], [30, 33, 0], [30.4, 2, -Math.PI / 2], [-36.4, 2, Math.PI / 2], [30.4, -38, -Math.PI / 2], [-36.4, -38, Math.PI / 2]]) poles.push([x, z, ry]);      // 마당 쪽을 비춘다
  for (const [x, z, ry] of poles) {
    const y = terrain(x, z);
    o.at(x, y, z, ry, () => { o.rod(MAT.outSteel, 0x6b767b, .07, 7, 0, 3.5, 0, 'y', { r2: .11, seg: 8 }); o.span(MAT.outSteel, 0x6b767b, .06, [0, 6.95, 0], [0, 7.25, 1.9], true); o.box(MAT.outSteel, 0x4c565a, .3, .1, .8, 0, 7.2, 2.1); });
    block(x - .15, x + .15, z - .15, z + .15, 7);
  }
  const spots = [[-11.3, 8.15], [-2.2, 9.5], [2.2, 9.5]];                      // 간판을 비추는 벽등
  for (const [x, y] of spots) { o.span(MAT.outSteel, 0x5c6a72, .05, [x, y, HZ + .1], [x, y + .18, HZ + .85], true); o.box(MAT.outSteel, 0x4c565a, .34, .12, .3, x, y + .08, HZ + .9); }
  put(shell);

  // ── 나무 ──────────────────────────────────────────────────────────────
  const pine = far => {      // 멀리 있는 나무는 보이지 않는 밑면을 뺀다
    const t = new Kit(), o2 = { open: far, seg: far ? 6 : 8 };
    t.rod(MAT.out, 0x5b4632, .12, 1.7, 0, .85, 0, 'y', { r2: .2, seg: far ? 4 : 6, open: true });
    for (const [rad, h, y, c] of [[1.75, 2.3, 2.1, 0x36573a], [1.4, 2.1, 3.3, 0x3d6239], [1, 1.9, 4.5, 0x466d41], [.55, 1.4, 5.5, 0x50794c]]) t.rod(MAT.out, c, 0, h, 0, y, 0, 'y', { r2: rad, ...o2 });
    return t.geometry(MAT.out);
  };
  const grove = { near: [], far: [] };
  for (let x = -88; x <= 88; x += 5.5) { if (Math.abs(x) > 14) grove.near.push([x + r() * 2, 66.7 + r() * .5, .62 + r() * .3]); grove.near.push([x + r() * 3, -58 + r() * 3, .9 + r() * .6]); }
  for (let z = -54; z <= 62; z += 5.5) for (const s of [-1, 1]) grove.near.push([s * (87.5 + r() * 2), z + r() * 3, .8 + r() * .6]);
  for (let i = 0; i < 3400 && grove.far.length < 1100; i++) {
    const x = (r() - .5) * 640, z = -300 + r() * 400, y = terrain(x, z);
    if (y > 2 && r() < .25 + hills(x, z)) grove.far.push([x, z, 1 + r() * 1.3]);
    else if (Math.abs(x) > 98 && z < 64 && r() < .3) grove.far.push([x, z, .8 + r()]);
  }
  const tm = new THREE.Matrix4(), tq = new THREE.Quaternion(), ts = new THREE.Vector3(), tp = new THREE.Vector3(), tc = new THREE.Color();
  for (const [name, list] of Object.entries(grove)) {
    const trees = new THREE.InstancedMesh(pine(name === 'far'), MAT.out, list.length);
    list.forEach(([x, z, s], i) => {
      trees.setMatrixAt(i, tm.compose(tp.set(x, terrain(x, z) - .15, z), tq.setFromAxisAngle(ts.set(0, 1, 0), r() * 6.28), ts.set(s, s * (.85 + r() * .35), s)));
      trees.setColorAt(i, tc.setHSL(.1 + r() * .06, .12, .82 + r() * .18));
      if (name === 'near') block(x - .25, x + .25, z - .25, z + .25, 5);
    });
    trees.castShadow = name === 'near'; trees.receiveShadow = true; scene.add(trees);
  }

  // ── 밤에만 켜지는 것 ──────────────────────────────────────────────────
  const nk = new Kit();
  for (const [x, y, z, w, h, ry] of lamps) nk.box(lit, [0xffe0a8, 0xffd48e, 0xf2ecd8][r() * 3 | 0], w, h, .01, x, y, z, { ry });
  const heads = poles.map(([x, z, ry]) => new THREE.Vector3(x + Math.sin(ry) * 2.1, terrain(x, z) + 7.15, z + Math.cos(ry) * 2.1));
  for (const [x, y] of spots) heads.push(new THREE.Vector3(x, y + .05, HZ + 1));
  const glow = new THREE.Points(new THREE.BufferGeometry().setFromPoints(heads), new THREE.PointsMaterial({ map: halo(), color: 0xffd9a0, size: 3.4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  // 땅과 벽에 떨어지는 불빛. 진짜 조명을 늘리지 않고 밝은 그림을 얹는다
  const poolMat = new THREE.MeshBasicMaterial({ map: pool(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  poolMat.userData.ownUv = true;
  const half = (w, h) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setY(i, uv.getY(i) * .5); return g; };      // 위쪽 가장자리가 가장 밝다
  for (const [x, z, ry] of poles) nk.geo(poolMat, 0xffc987, new THREE.PlaneGeometry(26, 26), x + Math.sin(ry) * 2.1, terrain(x, z) + .1, z + Math.cos(ry) * 2.1, -Math.PI / 2);
  for (const [x, y] of spots) nk.geo(poolMat, 0xffd9a8, new THREE.PlaneGeometry(9, 3.8), x, y - 1.2, HZ + .22);
  nk.geo(poolMat, 0xfff0da, half(26, 15), 0, .11, HZ + .2 + 7.5, -Math.PI / 2);      // 열린 정문으로 새어 나온 빛
  const night = nk.build({ shadow: false }); scene.add(night);
  night.add(glow);

  // ── 움직이는 것: 도로의 차, 공장 안 지게차 ────────────────────────────
  const ck = new Kit(), N = 9, EDGE = 500; car(ck, 0xffffff, P); ck.box(P, 0x08090a, 4.2, .01, 1.7, 0, .03, 0);      // 차 밑의 어두운 자리로 그림자를 대신한다
  const cars = new THREE.InstancedMesh(ck.geometry(P), P, N); cars.frustumCulled = false; cars.receiveShadow = true; scene.add(cars);
  const traffic = Array.from({ length: N }, (_, i) => ({ x: (r() - .5) * 2 * EDGE, east: i % 2 === 0, v: 11 + r() * 6, c: PAINTS[r() * PAINTS.length | 0] }));
  traffic.forEach((t, i) => cars.setColorAt(i, tc.set(t.c)));
  const beams = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)), new THREE.PointsMaterial({ map: halo(), color: 0xfff2d8, size: 1.7, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  beams.frustumCulled = false; night.add(beams);

  const fk = new Kit(); forklift(fk);
  const lift = fk.build(); scene.add(lift);
  const loop = [[2, 22], [2, -21.5], [-2, -21.5], [-2, 22]], liftBox = block(0, 0, 0, 0, 2.2, 0);
  let leg = 0, along = 12, turn = Math.PI;

  return {
    solid, loose, roof, landMesh,
    /** night: 0 낮 ~ 1 밤, lamp: 공장 조명의 밝기 0~1 */
    light(nightness, day, lamp) {
      winOut.emissiveIntensity = nightness * (.25 + lamp * 1.1); winIn.emissiveIntensity = day * 1.15; winIn.color.setHex(day > .3 ? 0x9fb8c6 : 0x141d2a);
      skylight.emissiveIntensity = day * .95; skylight.color.setHex(day > .3 ? 0xdfe9ee : 0x27313c);
      lit.opacity = nightness; night.visible = nightness > .02; glow.material.opacity = nightness; poolMat.opacity = nightness * .5; beams.material.opacity = nightness;
    },
    update(dt, time, who) {
      ripple.offset.set(time * .012, time * .02);
      traffic.forEach((t, i) => {
        t.x += (t.east ? 1 : -1) * t.v * dt; if (Math.abs(t.x) > EDGE) t.x = -Math.sign(t.x) * EDGE;
        const z = t.east ? 79.6 : 74.4;
        tm.makeRotationY(t.east ? 0 : Math.PI).setPosition(t.x, -.02, z);
        cars.setMatrixAt(i, tm);
        for (const s of [0, 1]) beams.geometry.attributes.position.setXYZ(i * 2 + s, t.x + (t.east ? 2.35 : -2.35), .68, z + (s ? .6 : -.6));
      });
      cars.instanceMatrix.needsUpdate = true;
      beams.geometry.attributes.position.needsUpdate = true;

      const p = loop[leg], q = loop[(leg + 1) % 4], len = Math.hypot(q[0] - p[0], q[1] - p[1]), want = Math.atan2(q[0] - p[0], q[1] - p[1]);
      const x = mix(p[0], q[0], along / len), z = mix(p[1], q[1], along / len);
      const off = Math.atan2(Math.sin(want - turn), Math.cos(want - turn)), ahead = (who.x - x) * Math.sin(turn) + (who.z - z) * Math.cos(turn), side = Math.abs((who.x - x) * Math.cos(turn) - (who.z - z) * Math.sin(turn));
      const wait = who.y < 2 && ahead > 0 && ahead < 4.5 && side < 1.4;      // 앞에 사람이 있으면 선다
      if (Math.abs(off) > .03) turn += clamp(off, -1.6 * dt, 1.6 * dt);
      else if (!wait) { along += 2.1 * dt; if (along >= len) { along = 0; leg = (leg + 1) % 4; } }
      lift.position.set(x, 0, z); lift.rotation.y = turn;
      Object.assign(liftBox, { x0: x - .8, x1: x + .8, z0: z - .8, z1: z + .8 });
    },
  };
}

// ── 작은 부품들 ─────────────────────────────────────────────────────────
function safetySign(g, w, h) {
  g.fillStyle = '#e4e8e2'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#0a6236'; const s = h * .26, x = h * .62, y = h / 2; g.fillRect(x - s / 2, y - s * 1.35, s, s * 2.7); g.fillRect(x - s * 1.35, y - s / 2, s * 2.7, s);
  g.font = `900 ${h * .62}px ${FONT}`; g.textBaseline = 'middle'; g.fillText('안전제일', h * 1.32, h * .54, w - h * 1.6);
}

function halo() {
  return halo.t ??= canvasTexture(64, 64, (g) => {
    const s = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    s.addColorStop(0, 'rgba(255,255,255,1)'); s.addColorStop(.18, 'rgba(255,255,255,.55)'); s.addColorStop(.5, 'rgba(255,255,255,.13)'); s.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = s; g.fillRect(0, 0, 64, 64);
  });
}

/** 땅에 떨어진 불빛: 가운데가 밝고 가장자리로 부드럽게 사라진다. */
function pool() {
  return canvasTexture(64, 64, (g) => {
    const s = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (let i = 0; i <= 8; i++) { const t = i / 8; s.addColorStop(t, `rgba(255,255,255,${((1 - t * t) ** 2.4).toFixed(3)})`); }
    g.fillStyle = s; g.fillRect(0, 0, 64, 64);
  });
}

/** 물결의 기울기 그림. 파도 여러 개를 겹치되 가장자리가 이어지게 한다. */
function waterNormals() {
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d'), img = g.createImageData(n, n), r = rng(4), waves = Array.from({ length: 16 }, () => [Math.round((r() - .5) * 14), Math.round((r() - .5) * 14), r() * 6.28, .4 + r()]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let dx = 0, dy = 0;
    for (const [a, b, p, s] of waves) { const k = Math.cos((a * x + b * y) / n * 6.2832 + p) * s * .05; dx += k * a; dy += k * b; }
    const l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
    img.data[i] = (-dx / l * .5 + .5) * 255; img.data[i + 1] = (-dy / l * .5 + .5) * 255; img.data[i + 2] = (1 / l * .5 + .5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

/** 앞이 +x를 보는 승용차. one을 주면 그 재질 하나로만 만든다. */
function car(k, color, one) {
  const body = one ?? MAT.coat, trim = one ?? MAT.outSteel, dull = one ?? MAT.out;
  k.box(body, color, 4.4, .56, 1.78, 0, .3, 0, { cut: .16 });
  k.box(body, color, 2.3, .5, 1.56, -.25, .84, 0, { cut: .22 });
  k.box(trim, 0x1d2a33, 2.36, .3, 1.4, -.25, .93, 0, { cut: .14 }); k.box(trim, 0x1d2a33, 1.9, .3, 1.6, -.25, .93, 0, { cut: .1 });
  for (const x of [-1.38, 1.38]) for (const z of [-.82, .82]) { k.rod(dull, 0x17191a, .33, .22, x, .33, z, 'z', { seg: 14 }); k.rod(trim, 0xb7bdc0, .19, .24, x, .33, z, 'z', { seg: 10 }); }
  for (const z of [-.6, .6]) { k.box(trim, 0xf2f2ea, .06, .14, .34, 2.17, .56, z); k.box(dull, 0xa3201a, .06, .14, .34, -2.17, .56, z); }
}

function truck(k) {
  k.box(MAT.out, 0x24282a, 7.6, .28, 1, 0, .62, 0);
  k.box(MAT.coat, 0x2d6db0, 1.7, 1.75, 2.1, 3, .62, 0, { cut: .14 }); k.box(MAT.outSteel, 0x1d2a33, .1, .75, 1.8, 3.82, 1.45, 0); for (const s of [-1, 1]) k.box(MAT.outSteel, 0x1d2a33, .9, .62, .06, 3.1, 1.5, s * 1.04);
  k.box(MAT.wall, 0xeef0ec, 5.4, 2.35, 2.3, -.85, .92, 0); k.box(MAT.outSteel, 0x9aa3a7, 5.5, .1, 2.36, -.85, .88, 0);
  for (const x of [2.8, -1.7, -2.8]) for (const z of [-.95, .95]) { k.rod(MAT.out, 0x17191a, .46, .3, x, .46, z, 'z', { seg: 16 }); k.rod(MAT.outSteel, 0xb7bdc0, .24, .32, x, .46, z, 'z', { seg: 10 }); }
}

/** 앞이 +z를 보는 지게차. */
function forklift(k) {
  const Y = 0xee9a1a, D = 0x24292b;
  k.box(MAT.paint, Y, 1.08, .62, 1.6, 0, .28, -.25, { cut: .1 }); k.box(MAT.paint, D, 1.06, .74, .42, 0, .3, -.98, { cut: .12 });
  k.box(MAT.rough, D, .56, .12, .5, 0, .9, -.35, { cut: .04 }); k.box(MAT.rough, D, .56, .5, .12, 0, .98, -.62, { cut: .04 });
  k.span(MAT.paint, D, .05, [0, .9, .42], [0, 1.32, .2], true); k.rod(MAT.rough, D, .17, .03, 0, 1.33, .2);
  for (const s of [-1, 1]) {
    k.span(MAT.paint, D, .05, [s * .48, .9, .45], [s * .44, 2.05, .2]); k.span(MAT.paint, D, .05, [s * .48, .9, -.95], [s * .44, 2.05, -.75]);
    k.box(MAT.paint, 0x6d767a, .09, 2.1, .12, s * .34, .1, .68); k.box(MAT.paint, 0x8d969a, .11, .05, 1.1, s * .25, .3, 1.28);
    for (const z of [.4, -.85]) k.rod(MAT.rough, 0x17191a, .27, .2, s * .5, .27, z, 'x', { seg: 14 });
  }
  k.box(MAT.paint, D, .98, .05, 1.1, 0, 2.05, -.28); k.box(MAT.paint, D, .8, .4, .06, 0, .36, .76);
  k.box(MAT.rough, 0xb08d5c, 1.15, .1, 1.05, 0, .35, 1.35); k.box(MAT.rough, 0xc49a68, .95, .72, .88, 0, .45, 1.35, { cut: .02 });
}
