// 설비 13대. 생김새는 상상이지만 움직임은 모두 들어온 값에서 나온다.
//   전력(kW)이 크면 빨리 돌고 밝아진다 / 전류는 분전반 바늘 / 탐지기가 경보를 울리면 경광등과 바닥 선이 빨개진다
import * as THREE from 'three';
import { Kit, MAT, calm, canvasTexture, clamp, mix, rng, smooth } from './kit.js';

const W = Math.PI / 2, E = -Math.PI / 2;       // 서쪽 줄은 동쪽을, 동쪽 줄은 서쪽(통로)을 본다

// w: 통로를 따라 놓인 길이, d: 깊이, h: 높이, tag: 이름표 높이
export const SPEC = {
  1: { kind: '프레스', make: press, x: -9.7, z: -8, ry: W, w: 9.6, d: 3, h: 5.4, tag: 6.4 },
  2: { kind: '천장 조명', make: lights, x: 0, z: 0, ry: 0, tag: 8.15, tagAt: [0, 20], meter: [-4.9, 25.4], near: [-3.2, 29.2, -4.4, 5.1, 12], wide: [-3.2, 29.2, -5, 5.1, 12], frail: [0, 8.55, 16] },
  3: { kind: '분쇄기', make: crusher, x: -9.4, z: 3.6, ry: W, w: 5.4, d: 2, h: 3.4, tag: 4.5 },
  4: { kind: '분쇄기', make: crusher, x: -9.4, z: 11.6, ry: W, w: 5.4, d: 2, h: 3.4, tag: 4.5 },
  5: { kind: '분전반', make: panel, x: -17.82, z: -1.4, ry: W, w: 1.9, d: .6, h: 2.4, tag: 3.15 },
  11: { kind: '분전반', make: panel, x: 17.82, z: 14.6, ry: E, w: 1.9, d: .6, h: 2.4, tag: 3.15 },
  12: { kind: '사출 성형기', make: molding, x: 9.6, z: -2, ry: E, w: 7.4, d: 1.8, h: 3.1, tag: 4 },
  13: { kind: '사출 성형기', make: molding, x: 9.6, z: 9, ry: E, w: 7.4, d: 1.8, h: 3.1, tag: 4 },
  14: { kind: '사출 성형기', make: molding, x: 9.6, z: 20, ry: E, w: 7.4, d: 1.8, h: 3.1, tag: 4 },
  15: { kind: '원료 건조기', make: dryer, x: -9.6, z: 20.6, ry: W, w: 4.6, d: 2.2, h: 4.6, tag: 6.7 },
  16: { kind: '천장 크레인', make: hoist, x: 0, z: 0, ry: 0, tag: 7.15, meter: [5.9, 28.9], near: [1.2, 25.6, 7.6, 2.9, 26.9], wide: [-2.4, 25.6, 7.6, 2.3, 26.9], spot: [7.6, 26.9] },      // spot: 무거운 짐이 놓인 자리. 정문 옆 빈 구석
  17: { kind: '사출 성형기', make: molding, x: 9.6, z: -13, ry: E, w: 7.4, d: 1.8, h: 3.1, tag: 4 },
  18: { kind: '분전반', make: panel, x: 17.82, z: -7.5, ry: E, w: 1.9, d: .6, h: 2.4, tag: 3.15 },
};

// 사람이 서는 자리와 계측기 자리. 설비를 마주 본 사람 기준으로 x는 오른쪽, z는 앞(통로 쪽).
// 건드릴 수 있는 물건(hazards.js)이 한눈에 들어오고 손이 닿게 가까이 선다. 경보 카드가 화면 위쪽을 덮으니, 조금 위를 바라봐서 설비가 화면 아래쪽에 오게 한다.
// look은 바라보는 곳 [x, 높이, 휴대폰에서 높이]. 세워 든 휴대폰은 화면이 좁아서 BACK만큼 물러서야 다 보인다
const BACK = 2.9;
const STAND = {
  프레스: { far: 9.5, look: [0, 3.6, 2.35], meter: [-3.35, 3.3] },
  분쇄기: { far: 8.4, look: [0, 3.1, 1.8], meter: [-2.75, 3.3] },
  '사출 성형기': { far: 8.6, look: [.5, 3, 1.55], meter: [2.95, 3] },
  '원료 건조기': { far: 8.6, look: [.2, 3, 2.2], meter: [-2.95, 3.1] },
};

const STEEL = 0x9aa4a8, IVORY = 0xe9ebe7, DARK = 0x3a4750, BLUE = 0x2f6da8, YEL = 0xf0b400, ORANGE = 0xdb752a;
const flat = g => { g = g.toNonIndexed(); g.computeVertexNormals(); return g; };

export class Plant {
  constructor(scene, equipment, signs, usual) {
    this.scene = scene; this.usual = usual; this.signs = signs;
    [this.lowKw, this.highKw] = usual.kw;
    this.heat = []; this.needles = []; this.towers = []; this.doors = []; this.mouths = [];
    this.lamp = 0;                                   // 천장 조명의 밝기(L-1전등의 전력)
    const k = new Kit();
    this.list = equipment.map(e => {
      const m = { ...SPEC[e.id], id: e.id, name: e.name, kw: 0, load: 0, goal: 0, fault: '', alarm: null, hand: false, row: null, props: new Set(), play: {} };      // play: 물건마다 얼마나 움직였나(0~1). hazards.js가 적는다
      const west = m.x < 0;
      m.group = new THREE.Group(); m.group.position.set(m.x, 0, m.z); m.group.rotation.y = m.ry; scene.add(m.group);
      m.base = new THREE.Matrix4().makeRotationY(m.ry).setPosition(m.x, 0, m.z);
      const world = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(m.base);
      const c = {
        k, signs, m, plant: this, name: e.name, world,
        part: (fn, parent = m.group) => { const kit = new Kit(); fn(kit); const g = kit.build(); parent.add(g); return g; },
        band: (x, y, z) => this.heat.push({ m, p: world(x, y, z), axis: m.ry }),
        tower: (x, y, z) => this.towers.push({ m, p: world(x, y, z) }),
      };
      k.at(m.x, 0, m.z, m.ry, () => { m.move = m.make(c); });
      m.tagPos = m.tagAt ? new THREE.Vector3(m.tagAt[0], m.tag, m.tagAt[1]) : new THREE.Vector3(m.x + (m.kind === '분전반' ? (west ? .9 : -.9) : 0), m.tag, m.z);
      if (m.w) {
        const pad = .12, [hx, hz] = [m.d / 2 + pad, m.w / 2 + pad], cx = m.kind === '분전반' ? m.x + (west ? .3 : -.3) : m.x;
        m.box = new THREE.Box3(new THREE.Vector3(cx - hx, 0, m.z - hz), new THREE.Vector3(cx + hx, m.h, m.z + hz));
        const s = west ? 1 : -1;
        if (m.kind === '분전반') { [m.near, m.wide] = [4.3, 6.6].map(far => [m.x + s * far, m.z, m.x, 1.5, m.z]); m.screen = { p: world(0, 1.24, .6), ry: m.ry, w: .8 }; }
        else {
          const at = STAND[m.kind], eye = far => world(-s * .6, 0, far), look = world(at.look[0], 0, 0), stand = world(at.meter[0], 0, at.meter[1]);
          [m.near, m.wide] = [[at.far, at.look[1]], [at.far + BACK, at.look[2]]].map(([far, high]) => [eye(far).x, eye(far).z, look.x, high, look.z]); m.meter = [stand.x, stand.z]; this._zone(m);
        }
      }
      Object.defineProperty(m, 'view', { get: () => innerWidth < innerHeight ? m.wide : m.near });
      if (m.meter) this._stand(k, m);
      return m;
    });
    this.byId = new Map(this.list.map(m => [m.id, m]));
    scene.add(k.build());
    this._instanced();
  }

  /** 새 값이 왔을 때. */
  read(rows, alarms) {
    for (const row of rows) {
      const m = this.byId.get(row[0]);
      if (!m) continue;
      m.row = row; m.kw = row[7];
      m.goal = clamp((m.kw - this.lowKw) / (this.highKw - this.lowKw));
    }
    for (const m of this.list) {
      m.alarm = alarms.find(a => a.id === m.id) ?? null; m.fault = m.alarm?.kind ?? '';
      if (m.zone) m.zone.material = m.fault ? this.zoneBad : this.zoneOk;
    }
  }
  /** 건드려 둔 설비에 표시한다. 경보와는 따로다. 공장 전체가 멈춘 것(halt)은 건드린 것이 아니다. */
  touched(controls) {
    for (const m of this.list) { const c = controls.find(c => c.id === m.id); m.props = new Set(c?.props); m.hand = !!c && (m.props.size !== 1 || !m.props.has('halt')); }
  }

  update(dt, time, alive) {
    for (const m of this.list) {
      const on = alive && m.kw > .05 && !m.props.has('power') && !m.props.has('door') && !m.props.has('halt');      // 값이 끊기거나 전력이 없으면 멈춘다. 단추를 누르면 다음 값을 기다리지 않고 바로 선다
      m.load = mix(m.load, on ? m.goal : 0, 1 - Math.exp(-dt * 2.6));
      m.pace = mix(m.pace ?? 1, on ? 1 : 0, 1 - Math.exp(-dt * 1.6));
      m.move(dt * m.pace * (1 + .35 * (m.play.busy ?? 0)), m.load, m, time);      // 일감이 많으면 더 바삐 움직인다
    }
    for (const [list, move] of [[this.doors, slideDoor], [this.mouths, shakeMouth]]) for (const o of list) move(o, time);
    const c = new THREE.Color();
    this.heat.forEach((h, i) => this.bands.setColorAt(i, c.setRGB(mix(.06, 1.25, h.m.load), mix(.045, .3, h.m.load ** 1.6), mix(.04, .05, h.m.load))));
    this.bands.instanceColor.needsUpdate = true;
    const blink = time % .5 < .3;
    this.towers.forEach((t, i) => {
      const on = !alive ? -1 : t.m.fault ? (blink ? 2 : -1) : 0;
      [[0, .16, 1, .35], [1, 1, .62, .06], [2, 1, .13, .08]].forEach(([n, r, g, b]) => { const s = n === on ? 1.5 : .1; this.lamps3.setColorAt(i * 3 + n, c.setRGB(r * s, g * s, b * s)); });
      this.flare.geometry.attributes.color.setXYZ(i, ...(on === 2 ? [1, .12, .06] : on === 0 ? [.05, .3, .1] : [0, 0, 0]));
    });
    this.lamps3.instanceColor.needsUpdate = true; this.flare.geometry.attributes.color.needsUpdate = true;
    const mat = new THREE.Matrix4();
    this.needles.forEach((n, i) => {
      const amp = alive && n.m.row ? n.m.row[4 + n.phase] : 0;
      n.now = mix(n.now ?? 0, amp, 1 - Math.exp(-dt * 5));
      this.hands.setMatrixAt(i, mat.multiplyMatrices(n.base, new THREE.Matrix4().makeRotationZ(mix(.95, -.95, clamp(n.now / 40)))));
    });
    this.hands.instanceMatrix.needsUpdate = true;
  }

  _zone(m) {
    this.zoneOk ??= new THREE.MeshStandardMaterial({ color: YEL, roughness: .7, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    this.zoneBad ??= new THREE.MeshBasicMaterial({ color: 0xff2b1c, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    const k = new Kit(), a = m.w + 1.5, b = m.d + 1.9, t = .12;
    for (const s of [-1, 1]) { k.box(MAT.rough, 0xffffff, a, .012, t, 0, 0, s * b / 2); k.box(MAT.rough, 0xffffff, t, .012, b, s * a / 2, 0, 0); }
    m.zone = new THREE.Mesh(k.geometry(MAT.rough), this.zoneOk);
    m.zone.receiveShadow = true;
    m.group.add(m.zone);
  }

  /** 설비 옆에 선 계측기. 화면 그림은 screens.js가 그린다. */
  _stand(k, m) {
    const [x, z] = m.meter, ry = Math.atan2(m.near[0] - x, m.near[1] - z);      // 설비 앞에 선 사람을 본다
    k.at(x, 0, z, ry, () => {
      k.box(MAT.paint, DARK, .5, .04, .42, 0, 0, 0, { cut: .015 }); k.box(MAT.paint, DARK, .1, 1.1, .08, 0, .04, -.05);
      k.box(MAT.paint, YEL, .9, .7, .1, 0, 1.06, 0, { cut: .03, rx: -.16 });
    });
    m.screen = { p: new THREE.Vector3(x + Math.sin(ry) * .058, 1.418, z + Math.cos(ry) * .058), ry, rx: -.16, w: .8 };
    m.meterBox = { x0: x - .4, x1: x + .4, z0: z - .4, z1: z + .4, y0: 0, y1: 1.8 };
  }

  _instanced() {
    const s = this.scene, mat = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), basic = o => new THREE.MeshBasicMaterial({ toneMapped: false, ...o });
    this.bands = new THREE.InstancedMesh(new THREE.CylinderGeometry(.19, .19, .17, 20).rotateZ(Math.PI / 2), basic({}), this.heat.length);
    this.heat.forEach((h, i) => this.bands.setMatrixAt(i, mat.compose(h.p, q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), h.axis), one)));
    this.lamps3 = new THREE.InstancedMesh(new THREE.CylinderGeometry(.075, .075, .15, 14), basic({}), this.towers.length * 3);
    this.towers.forEach((t, i) => { for (let n = 0; n < 3; n++) this.lamps3.setMatrixAt(i * 3 + n, mat.makeTranslation(t.p.x, t.p.y + .3 + n * .165, t.p.z)); });
    const g = new THREE.BufferGeometry().setFromPoints(this.towers.map(t => new THREE.Vector3(t.p.x, t.p.y + .46, t.p.z)));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.towers.length * 3), 3));
    this.flare = new THREE.Points(g, new THREE.PointsMaterial({ map: puff(), size: 2.3, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.hands = new THREE.InstancedMesh(new THREE.BoxGeometry(.012, .13, .006).translate(0, .055, 0), basic({ color: 0xc8281e }), this.needles.length);
    // 사출 성형기의 안전문과 분쇄기의 깔때기. 대마다 따로 움직이지만 한 번에 그린다
    const door = new Kit(-9), mouth = new Kit(-9), P = MAT.many.paint;
    for (const y of [-.8, .8]) door.box(P, BLUE, 1.66, .09, .06, 0, y - .045, 0); for (const x of [-.8, .8]) door.box(P, BLUE, .08, 1.6, .06, x, -.8, 0);
    door.box(P, YEL, .09, .74, .09, -.66, -.42, .06, { cut: .02 }); for (const y of [-.3, -.06, .18]) door.box(P, 0x1e2224, .095, .1, .095, -.66, y - .02, .06);
    door.box(MAT.many.glass, 0xffffff, 1.54, 1.52, .012, 0, -.76, 0);
    mouth.geo(P, ORANGE, flat(new THREE.CylinderGeometry(1.22, .72, .85, 4, 1, true).rotateY(Math.PI / 4)), 0, -.43, 0); mouth.box(P, 0xb85e1f, 1.8, .08, .1, 0, -.02, .85, { cut: .02 }); mouth.box(P, 0xb85e1f, 1.8, .08, .1, 0, -.02, -.85, { cut: .02 });
    for (const x of [-.85, .85]) mouth.box(P, 0xb85e1f, .1, .08, 1.7, x, -.02, 0, { cut: .02 });
    const many = (kit, m, list, shadow) => { const o = new THREE.InstancedMesh(kit.geometry(m), m, list.length); o.castShadow = shadow; o.receiveShadow = true; for (const d of list) (d.meshes ??= []).push(o); return o; };
    const moving = [many(door, P, this.doors, true), many(door, MAT.many.glass, this.doors, false), many(mouth, P, this.mouths, true)];
    for (const o of [this.bands, this.lamps3, this.flare, this.hands, ...moving]) { o.frustumCulled = false; s.add(o); }
    for (const o of [this.bands, this.lamps3]) for (let i = 0; i < o.count; i++) o.setColorAt(i, new THREE.Color(0));
  }
}

const slot = new THREE.Matrix4();
const seat = (o, x, y, z) => { for (const mesh of o.meshes) { mesh.setMatrixAt(o.i, slot.makeTranslation(x, y, z).premultiply(o.m.base)); mesh.instanceMatrix.needsUpdate = true; } };
/** 안전문. 열면 왼쪽 문 앞으로 미끄러진다. */
function slideDoor(o) { const open = smooth(0, 1, o.m.play.door ?? 0); if (open !== o.at) { o.at = open; seat(o, -.94 - 1.6 * open, 1.66, .87); } }
/** 분쇄기 깔때기. 쇳덩이가 걸리면 덜덜 떤다. */
function shakeMouth(o, time) {
  const k = o.m.pace * smooth(.7, 1, o.m.play.metal ?? 0) * (calm.matches ? 0 : 1); if (!k && o.at === 0) return; o.at = k;
  seat(o, .8 + Math.sin(time * 71) * .016 * k, 3.14 + Math.sin(time * 93 + 1) * .012 * k, Math.sin(time * 83 + 2) * .016 * k);
}

const puff = () => puff.t ??= canvasTexture(64, 64, g => {
  const s = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  s.addColorStop(0, 'rgba(255,255,255,.9)'); s.addColorStop(.3, 'rgba(255,255,255,.3)'); s.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = s; g.fillRect(0, 0, 64, 64);
});

function towerPole(c, x, y, z) {
  c.k.rod(MAT.steel, 0xc5cccf, .02, .26, x, y + .1, z); c.k.rod(MAT.paint, 0x24292b, .085, .05, x, y + .22, z); c.k.rod(MAT.paint, 0x24292b, .08, .03, x, y + .73, z);
  c.tower(x, y, z);
}

// ── 아래는 설비 하나씩. 앞(통로 쪽)이 +z, 고정된 부품은 k에, 움직이는 부품은 part로 만든다 ──

/** 사출 성형기: 금형이 닫히고 열리면서 제품이 떨어진다. 전력이 크면 주기가 짧아지고 히터 띠가 달아오른다. */
function molding(c) {
  const { k, name, signs, part } = c, P = MAT.paint, S = MAT.steel;
  k.box(P, DARK, 7.2, .7, 1.45, 0, .12, 0, { cut: .04 }); k.box(P, 0x2b353c, 6.9, .36, .03, 0, .28, .735);
  for (let x = -3; x <= 3; x++) k.box(P, 0x44525c, .05, .36, .04, x, .28, .745);
  for (const x of [-3.2, -1.1, 1.1, 3.2]) for (const z of [-.5, .5]) k.rod(S, 0x8b9498, .1, .13, x, .065, z);
  // 형체부: 뒤판, 고정판, 타이바 4개, 고정 금형
  k.box(S, 0x8e989c, .36, 1.5, 1.34, -3.3, .82, 0, { cut: .04 }); k.box(S, STEEL, .36, 1.6, 1.34, -.28, .82, 0, { cut: .04 }); k.box(S, 0x75828a, .3, .78, .8, -.6, 1.2, 0, { cut: .02 });
  for (const y of [1.12, 2.1]) for (const z of [-.5, .5]) k.rod(S, 0xe2e6e8, .07, 2.8, -1.8, y, z, 'x');
  // 안전문
  // 지붕에는 금형 위로 구멍이 있다. 여기로 스패너가 떨어진다
  k.box(P, IVORY, 2.05, .2, 1.62, -2.505, 2.5, 0, { cut: .05 }); k.box(P, IVORY, .7, .2, 1.62, -.38, 2.5, 0, { cut: .05 }); for (const z of [-.66, .66]) k.box(P, IVORY, .8, .2, .3, -1.105, 2.5, z);
  for (const x of [-3.46, -.1]) for (const z of [-.76, .76]) k.box(P, IVORY, .1, 1.72, .1, x, .8, z);
  for (const y of [.82, 2.42]) k.box(P, BLUE, 1.7, .09, .06, -2.6, y, .8);
  k.box(MAT.glass, 0xffffff, 1.62, 1.52, .012, -2.6, .9, .8); k.box(P, BLUE, .07, 1.5, .05, -1.8, .9, .8);
  for (const y of [.74, 2.5]) k.box(P, DARK, 3.44, .05, .16, -1.78, y, .85);      // 문이 미끄러지는 레일
  c.plant.doors.push({ m: c.m, i: c.plant.doors.length });
  // 사출부: 덮개, 바렐, 히터 띠, 호퍼
  k.box(P, IVORY, 2.3, 1, 1.26, 2.36, .82, 0, { cut: .07 }); k.box(P, BLUE, 2.32, .15, 1.28, 2.36, .96, 0);
  k.rod(S, 0xb9c1c5, .13, 1.5, .56, 1.42, 0, 'x'); for (let i = 0; i < 5; i++) c.band(.06 + i * .25, 1.42, 0);
  k.box(S, STEEL, .4, .3, .4, 1.62, 1.82, 0); k.rod(S, 0xccd3d6, .44, .5, 1.62, 2.35, 0, 'y', { r2: .14, seg: 28 }); k.rod(S, 0xccd3d6, .44, .4, 1.62, 2.8, 0, 'y', { seg: 28 }); k.rod(P, DARK, .46, .05, 1.62, 3.02, 0, 'y', { seg: 28 });
  // 제품이 나오는 벨트와 상자
  k.box(P, DARK, .74, .1, 2, -1.3, .44, 1.5); k.box(MAT.rough, 0x262d31, .62, .02, 1.98, -1.3, .54, 1.5); for (const z of [.95, 2.3]) for (const s of [-.3, .3]) k.box(P, DARK, .06, .44, .06, -1.3 + s, 0, z);
  for (const [w, d, x, z] of [[.8, .05, 0, -.28], [.8, .05, 0, .28], [.05, .6, -.4, 0], [.05, .6, .4, 0]]) k.box(MAT.rough, BLUE, w, .38, d, -1.3 + x, 0, 2.86 + z);
  k.box(MAT.rough, 0xe9e6da, .72, .24, .5, -1.3, .02, 2.86);
  signs.text(k, name, 1.3, .5, 2.68, 1.47, .645, 0, { fg: '#24516f', weight: 900 });
  towerPole(c, 3.1, 1.82, .3);

  const platen = part(q => { q.box(S, 0xaab4b8, .34, 1.5, 1.3, 0, .84, 0, { cut: .04 }); q.box(S, 0x82909a, .3, .78, .8, .31, 1.2, 0, { cut: .02 }); q.box(P, BLUE, .2, .3, 1.32, 0, .84, 0); });
  const ram = part(q => { q.rod(S, 0xdfe4e6, .17, 1, .5, 1.6, 0, 'x'); q.box(S, 0x7b868b, .5, .16, .5, .3, 1.52, 0); });
  const item = part(q => q.box(MAT.rough, 0xe8edf0, .34, .1, .3, 0, 0, 0, { cut: .03 }));
  let t = Math.random();
  return (dt, load, m, time) => {
    t = (t + dt * mix(.08, .42, load)) % 1;
    const stuck = m.play.wrench ?? 0, bite = stuck === 1 && dt && !calm.matches ? Math.abs(Math.sin(time * 9)) ** 6 * .05 : 0;      // 스패너가 끼면 끝까지 닫지 못하고 자꾸 문다
    const open = Math.max(smooth(.56, .68, t) - smooth(.84, .97, t), smooth(0, .4, stuck)), x = mix(-1.21, -2.15, open) + smooth(.8, 1, stuck) * .36 + bite;
    item.visible = stuck < .3;
    platen.position.x = x; ram.position.x = -3.12; ram.scale.x = x - .17 + 3.12;
    const p = (t + .32) % 1;                                   // 문이 다 열린 순간(0.68)부터 센 시간
    if (p < .1) item.position.set(-1.3, mix(1.5, .56, (p / .1) ** 2), .1); else item.position.set(-1.3, p > .86 ? mix(.56, .3, (p - .86) / .14) : .56, mix(.6, 2.84, smooth(.1, .92, p)));
  };
}

/** 프레스: 위 금형이 내려와 찍는다. 옆의 바퀴와 강판 코일도 같이 돈다. */
function press(c) {
  const { k, name, signs, part } = c, P = MAT.paint, S = MAT.steel, G = 0x2f7358, D = 0x24533f;
  k.box(P, D, 3.4, 1, 2.3, 0, 0, 0, { cut: .06 }); k.box(S, STEEL, 2.5, .16, 1.75, 0, 1, 0, { cut: .02 }); k.box(S, 0x7b868b, 1.5, .26, 1, 0, 1.16, 0, { cut: .02 });
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) k.box(P, G, .55, 2.5, .6, s * 1.42, 1, t * .84, { cut: .05 });
    k.box(P, YEL, .12, 1.7, .14, s * 1.42, 1.2, 1.24); k.box(MAT.glow, 0xff5a3c, .02, 1.4, .02, s * 1.42, 1.35, 1.32);
  }
  k.box(P, G, 3.6, 1.45, 2.5, 0, 3.5, 0, { cut: .09 }); k.box(P, YEL, 3.62, .15, 2.52, 0, 3.62, 0);
  k.rod(P, 0x2d5f8f, .3, .9, .7, 5.27, -.4, 'x'); for (let i = 0; i < 6; i++) k.rod(P, 0x264f78, .325, .03, .4 + i * .12, 5.27, -.4, 'x'); k.box(P, D, 1, .06, .6, .7, 4.95, -.4);
  // 강판 코일과 강판
  k.box(P, D, 1.2, .16, 1.2, 3.65, 0, 0); k.box(P, D, .4, 1.3, .3, 3.65, .1, -.52); k.box(S, 0xd4dadc, 2.2, .014, .5, 2.35, 1.5, 0, { rz: -.06 });
  // 나가는 컨베이어
  k.box(P, D, 2.6, .12, .86, -3.1, .58, 0); k.box(MAT.rough, 0x262d31, 2.56, .02, .72, -3.1, .7, 0); for (const x of [-4.2, -2.1]) for (const s of [-.36, .36]) k.box(P, D, .07, .58, .07, x, 0, s);
  k.box(MAT.rough, BLUE, .7, .5, .9, -4.75, 0, 0, { cut: .03 }); k.box(S, 0xa9b3b7, .58, .03, .78, -4.75, .49, 0);
  signs.text(k, name, 2.3, .8, 0, 4.36, 1.26, 0, { fg: '#ffffff', weight: 900 });
  towerPole(c, -1.5, 4.95, .9);

  const slide = part(q => {
    q.box(P, YEL, 2.2, .66, 1.6, 0, .3, 0, { cut: .05 }); for (let i = -3; i <= 3; i++) q.box(P, 0x24292b, .14, .3, .02, i * .32, .46, .805, { rz: -.6 });
    q.box(S, 0x7b868b, 1.5, .3, 1, 0, 0, 0, { cut: .02 }); for (const s of [-.65, .65]) q.rod(S, 0xe2e6e8, .17, 1.5, s, 1.6, 0);
  });
  const wheel = part(q => { q.geo(P, D, new THREE.TorusGeometry(.7, .13, 10, 36), 0, 0, 0, 0, W); q.rod(S, STEEL, .16, .34, 0, 0, 0, 'x'); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; q.span(P, i ? D : YEL, .12, [0, 0, 0], [0, Math.cos(a) * .66, Math.sin(a) * .66]); } });
  wheel.position.set(2, 4.3, 0);
  const coil = part(q => { q.rod(S, 0xc3cacd, .78, .5, 0, 0, 0, 'z', { seg: 36 }); q.rod(MAT.rough, 0x24292b, .3, .52, 0, 0, 0, 'z'); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; q.span(S, 0x59646a, .05, [Math.cos(a) * .32, Math.sin(a) * .32, .24], [Math.cos(a) * .78, Math.sin(a) * .78, .24]); } });
  coil.position.set(3.65, 1.14, 0);
  const items = Array.from({ length: 4 }, () => part(q => { q.box(S, 0xcfd6d9, .34, .03, .26, 0, 0, 0); q.box(S, 0xcfd6d9, .03, .14, .26, .16, 0, 0); }));
  let t = 0, turn = 0;
  return (dt, load, m, time) => {
    // 통나무가 끼면 금형이 그 위에서 막힌다. 바퀴도 돌다 서다 한다
    const jam = m.play.log ?? 0, held = smooth(.8, 1, jam), hit = dt && !calm.matches ? .12 * Math.abs(Math.sin(time * 7.5)) ** .5 : 0;
    t += dt * mix(.12, .95, load) * (1 - held);
    slide.position.y = mix(Math.max(1.44 + .3 * (1 - Math.cos(t * 6.283)), mix(1.44, 2.04, smooth(0, .5, jam))), 1.82 + hit, held);
    wheel.rotation.x += dt * mix(1, 11, load) * (held ? .12 + .5 * Math.max(0, Math.sin(time * 15)) : 1); turn += dt * mix(.06, .47, load) * (1 - held); coil.rotation.z = -turn;
    items.forEach((g, i) => g.position.set(-1.9 - ((t * .55 + i / 4) % 1) * 2.75, .73, 0));
  };
}

/** 분쇄기: 벨트가 조각을 올려 넣고, 둥근 창 안에서 칼날이 돈다. */
function crusher(c) {
  const { k, name, signs, part, m } = c, P = MAT.paint, S = MAT.steel, O = ORANGE;
  for (const x of [-.85, .85]) for (const z of [-.7, .7]) { k.box(P, DARK, .14, 1.15, .14, x + .8, 0, z); k.box(S, 0x8b9498, .28, .03, .28, x + .8, 0, z); }
  k.box(P, DARK, 2.1, .14, 1.7, .8, 1.15, 0, { cut: .02 });
  k.box(P, O, 1.5, 1, 1.25, .8, 1.29, 0, { cut: .07 });
  k.geo(S, 0xb9c1c5, new THREE.TorusGeometry(.42, .06, 10, 36), .8, 1.79, .7); k.rod(MAT.rough, 0x101415, .4, .04, .8, 1.79, .615, 'z', { seg: 32 }); k.rod(MAT.glass, 0xffffff, .4, .01, .8, 1.79, .75, 'z', { seg: 32 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; k.rod(S, 0x6d767a, .025, .05, .8 + Math.cos(a) * .42, 1.79 + Math.sin(a) * .42, .76, 'z', { seg: 8 }); }
  // 네모 깔때기
  c.plant.mouths.push({ m, i: c.plant.mouths.length }); k.box(MAT.rough, 0x22282b, 1.56, .02, 1.56, .8, 3.12, 0);
  { const r = rng(m.id); for (let i = 0; i < 46; i++) k.box(MAT.rough, [0xdfe6ea, 0x7fb3d9, 0xe9ebe7][r() * 3 | 0], .08 + r() * .14, .06, .08 + r() * .12, .8 + (r() - .5) * 1.4, 3.1 + r() * .06, (r() - .5) * 1.4, { ry: r() * 3, rz: r() * .5 }); }
  // 모터와 벨트 덮개
  k.rod(P, 0x2d5f8f, .27, .8, 2.05, 1.6, -.1, 'z'); for (let i = 0; i < 6; i++) k.rod(P, 0x264f78, .29, .025, 2.05, 1.6, -.36 + i * .1, 'z'); k.box(P, DARK, .5, .05, .6, 2.05, 1.29, -.1); k.box(P, YEL, 1.9, .62, .16, 1.4, 1.42, -.72, { cut: .05 });
  // 나오는 곳과 자루
  k.box(P, O, .74, .5, .74, .8, .68, 0); k.box(MAT.rough, 0xf0efe8, 1.06, .66, 1.06, .8, .02, 0, { cut: .12 }); for (const s of [-.42, .42]) k.box(MAT.rough, BLUE, .07, .67, 1.08, .8 + s, .02, 0);
  // 올려 주는 벨트
  const A = new THREE.Vector3(-2.55, .5, 0), B = new THREE.Vector3(.1, 3.5, 0), len = A.distanceTo(B), tilt = Math.atan2(B.y - A.y, B.x - A.x), mid = A.clone().add(B).multiplyScalar(.5);
  k.box(P, DARK, len, .14, .7, mid.x, mid.y - .17, 0, { rz: tilt }); k.box(MAT.rough, 0x2a3236, len, .02, .56, mid.x, mid.y - .02, 0, { rz: tilt });
  for (const s of [-.33, .33]) { k.box(P, YEL, len, .12, .04, mid.x - Math.sin(tilt) * .03, mid.y - .03, s, { rz: tilt }); k.span(P, DARK, .08, [-1.7, 0, s], [-1.7, 1.3, s]); k.span(P, DARK, .08, [-.75, 0, s], [-.75, 2.3, s]); }
  k.box(P, YEL, .8, .5, .9, -2.6, 0, 0, { cut: .03 }); k.box(MAT.rough, 0x7fb3d9, .68, .03, .78, -2.6, .5, 0);
  k.box(P, IVORY, 1.9, .36, .03, .8, .8, .86); signs.text(k, name, 1.7, .32, .8, .98, .88, 0, { fg: '#24516f', weight: 900, px: 130 });
  towerPole(c, 1.45, 2.29, .5);

  const rotor = part(q => { q.rod(S, STEEL, .11, .12, 0, 0, 0, 'z'); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; q.span(S, i % 2 ? 0xe2e6e8 : 0xa9b3b7, .07, [0, 0, 0], [Math.cos(a) * .36, Math.sin(a) * .36, 0]); } });
  rotor.position.set(.8, 1.79, .69);
  const bits = new THREE.InstancedMesh(new THREE.BoxGeometry(.2, .1, .16), new THREE.MeshStandardMaterial({ roughness: .8 }), 11), mat = new THREE.Matrix4(), e = new THREE.Euler(), p = new THREE.Vector3(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < 11; i++) bits.setColorAt(i, new THREE.Color([0xdfe6ea, 0x7fb3d9, 0xe9ebe7, 0x4d86b5][i % 4]));
  bits.castShadow = true; bits.frustumCulled = false; m.group.add(bits);
  let t = 0;
  return (dt, load, m, time) => {
    const jam = smooth(.7, 1, m.play.metal ?? 0);                  // 쇳덩이를 물면 칼날이 돌다 막히다 한다
    rotor.rotation.z -= dt * mix(2, 26, load) * (1 - jam * (calm.matches ? 1 : .55 + .5 * Math.sin(time * 23))); t += dt * mix(.05, .3, load) * (1 - jam);
    for (let i = 0; i < 11; i++) {
      const u = (t + i / 11) % 1, f = clamp((u - .92) / .08);
      p.lerpVectors(A, B, Math.min(1, u / .92)); p.y += .1 - f * f * .4; p.x += f * .35; p.z = Math.sin(i * 7.3) * .18;
      bits.setMatrixAt(i, mat.compose(p, q.setFromEuler(e.set(0, i * 2.1, tilt * (1 - f) + f * 2)), one));
    }
    bits.instanceMatrix.needsUpdate = true;
  };
}

/** 원료 건조기: 열풍기 팬이 돌고, 전력이 클수록 창이 달아오르고 김이 많이 난다. */
function dryer(c) {
  const { k, name, signs, part, m } = c, P = MAT.paint, S = MAT.steel, X = -.75, C = 0xd3d9db;
  for (const a of [.785, 2.356, 3.927, 5.498]) k.span(P, DARK, .12, [X + Math.cos(a) * 1.02, 0, Math.sin(a) * 1.02], [X + Math.cos(a) * .9, 2.05, Math.sin(a) * .9]);
  k.rod(S, C, .98, 2.1, X, 2.95, 0, 'y', { seg: 40 }); k.rod(S, 0xbfc7ca, .98, .95, X, 1.43, 0, 'y', { r2: .18, seg: 40 }); k.rod(S, 0xbfc7ca, .24, .34, X, 4.17, 0, 'y', { r2: .98, seg: 40 });
  for (const y of [1.95, 2.95, 3.95]) k.rod(S, 0x8f999d, 1.01, .06, X, y, 0, 'y', { seg: 40 });
  k.rod(S, STEEL, .12, .5, X, .75, 0); k.box(P, YEL, .3, .2, .3, X, .62, 0, { cut: .02 }); k.box(MAT.rough, BLUE, .7, .42, .7, X, 0, 0, { cut: .03 });
  k.box(P, DARK, .3, 1.5, .06, X, 2.2, .965); const hot = new THREE.Mesh(new THREE.PlaneGeometry(.18, 1.36), new THREE.MeshBasicMaterial({ toneMapped: false })); hot.position.set(X, 2.95, 1.0); m.group.add(hot);
  for (const z of [-.16, .16]) k.span(P, YEL, .025, [X - 1.12, 0, z], [X - 1.12, 4.3, z], true); for (let y = .3; y < 4.3; y += .32) k.span(P, YEL, .016, [X - 1.12, y, -.16], [X - 1.12, y, .16], true);
  // 열풍기와 덕트
  k.box(P, IVORY, 1.4, 1.62, 1.25, 1.5, .1, 0, { cut: .06 }); k.box(P, 0xcf5f2a, 1.42, .13, 1.27, 1.5, 1.24, 0);
  k.geo(S, STEEL, new THREE.TorusGeometry(.42, .045, 8, 32), 1.5, .72, .64); k.rod(MAT.rough, 0x15191b, .41, .02, 1.5, .72, .626, 'z', { seg: 32 });
  k.span(S, C, .17, [1.5, 1.7, 0], [1.5, 2.45, 0], true); k.geo(S, C, new THREE.SphereGeometry(.17, 16, 12), 1.5, 2.45, 0); k.span(S, C, .17, [1.5, 2.45, 0], [.15, 2.45, 0], true);
  k.span(S, C, .14, [X, 4.3, 0], [X, 5.5, 0], true); k.rod(S, 0x8f999d, .02, .22, X, 5.78, 0, 'y', { r2: .3 });
  signs.text(k, name, 1.3, .3, 1.5, 1.53, .642, 0, { fg: '#24516f', weight: 900, px: 130 });
  towerPole(c, 2.05, 1.72, .3);

  const fan = part(q => { q.rod(S, STEEL, .08, .05, 0, 0, 0, 'z'); for (let i = 0; i < 5; i++) q.geo(S, i ? 0xb9c1c5 : 0xe6eaec, new THREE.BoxGeometry(.13, .33, .015).translate(0, .21, 0), 0, 0, 0, 0, .5, i / 5 * 6.283); });
  fan.position.set(1.5, .72, .65);
  const n = 14, g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)), steam = new THREE.Points(g, new THREE.PointsMaterial({ map: puff(), size: 1.1, color: 0xdfe6ea, transparent: true, opacity: .2, depthWrite: false }));
  steam.frustumCulled = false; m.group.add(steam);
  let t = 0;
  let heat = 0, was = 0;
  return (dt, load, m, time) => {
    fan.rotation.z -= dt * mix(2, 24, load); t += dt * mix(.12, .5, load); steam.material.opacity = mix(.02, .3, load);
    heat = clamp(heat + (time - was) * (m.play.cover > .9 && m.pace > .1 ? .04 : -.2)); was = time;      // 바람이 막히면 열이 빠지지 못해 창이 하얗게 달아오른다
    const glow = Math.max(load, heat); hot.material.color.setRGB(mix(.12, 1.3, glow) + heat * .8, mix(.05, .42, glow) + heat * .5, mix(.03, .06, glow) + heat * .16);
    for (let i = 0; i < n; i++) { const u = (t + i / n) % 1; g.attributes.position.setXYZ(i, X + Math.sin(i * 5 + u * 3) * u * .45, 5.8 + u * 2.4, Math.cos(i * 3 + u * 2) * u * .4); }
    g.attributes.position.needsUpdate = true;
  };
}

/** 분전반: 바늘 세 개가 R, S, T 전류를 가리킨다. 벽에 붙어 있고 앞이 +z. */
function panel(c) {
  const { k, name, signs, m, plant } = c, P = MAT.paint;
  k.box(P, 0x59656b, 1.9, .12, .56, 0, 0, .29); k.box(P, 0xe2e4de, 1.86, 2.28, .52, 0, .12, .29, { cut: .03 });
  k.box(P, 0x9aa4a8, .015, 2.1, .01, 0, .2, .552); for (const s of [-1, 1]) k.box(P, 0x2b3236, .05, .26, .05, s * .84, .55, .57, { cut: .01 });
  for (let i = 0; i < 3; i++) {
    const x = -.5 + i * .5;
    k.box(P, 0x24292b, .4, .4, .03, x, 1.72, .555, { cut: .012 });
    signs.plate(k, .34, .34, x, 1.92, .575, 0, (g, w, h) => {
      g.fillStyle = '#f6f6f1'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#1b2023'; g.lineWidth = w * .012; g.textAlign = 'center';
      for (let j = 0; j <= 8; j++) { const a = mix(-.95, .95, j / 8), r0 = h * .52, r1 = h * (j % 2 ? .58 : .62); g.beginPath(); g.moveTo(w / 2 + Math.sin(a) * r0, h * .8 - Math.cos(a) * r0); g.lineTo(w / 2 + Math.sin(a) * r1, h * .8 - Math.cos(a) * r1); g.stroke(); if (!(j % 4)) { g.font = `600 ${h * .1}px sans-serif`; g.fillText(j * 5, w / 2 + Math.sin(a) * h * .7, h * .84 - Math.cos(a) * h * .7); } }
      g.font = `800 ${h * .15}px sans-serif`; g.fillText('RST'[i] + ' A', w / 2, h * .96);
    }, { px: 420 });
    plant.needles.push({ m, phase: i, base: m.base.clone().multiply(new THREE.Matrix4().makeTranslation(x, 1.817, .585)) });
  }
  signs.plate(k, .34, .3, .62, .98, .556, 0, (g, w, h) => { g.fillStyle = '#f6c31c'; g.beginPath(); g.moveTo(w / 2, 2); g.lineTo(w - 2, h - 2); g.lineTo(2, h - 2); g.fill(); g.fillStyle = '#16191b'; g.beginPath(); g.moveTo(w * .56, h * .3); g.lineTo(w * .38, h * .64); g.lineTo(w * .49, h * .64); g.lineTo(w * .42, h * .9); g.lineTo(w * .63, h * .53); g.lineTo(w * .51, h * .53); g.fill(); }, { px: 300 });
  signs.text(k, name, 1.3, .22, 0, 2.255, .556, 0, { fg: '#24516f', weight: 900, px: 170 });
  for (let i = 0; i < 4; i++) k.rod(MAT.steel, 0xaab2b6, .045, 3.9, -.48 + i * .32, 4.35, .2);
  towerPole(c, .8, 2.4, .3);
  return () => {};
}

/** 호이스트: 천장 레일을 따라 자루를 옮긴다. 전력이 크면 빨리 움직인다. */
function hoist(c) {
  const { name, signs, part, m, plant } = c, P = MAT.paint, S = MAT.steel;
  const bridge = part(q => {
    for (const s of [-1, 1]) { q.box(P, YEL, 32.2, .62, .34, 0, 7.72, s * .72, { cut: .03 }); q.box(P, DARK, .7, .36, 2.7, s * 16.4, 7.52, 0, { cut: .04 }); q.box(S, 0xb9c0c3, 32, .06, .08, 0, 8.34, s * .72); for (const z of [-1, 1]) q.rod(S, 0x8b9498, .16, .12, s * 16.4, 7.6, z, 'x'); }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) q.box(P, 0x1e2224, .2, .64, .36, s * (15.4 - i * .46), 7.71, .72 * s, { rz: .5 });
    for (const s of [-1, 1]) signs.text(q, name, 2.4, .46, -11, 8.03, s * .9, s > 0 ? 0 : Math.PI, { fg: '#1e2224', weight: 900 });
  });
  const trolley = part(q => { q.box(P, 0x2d5f8f, 1.5, .34, 1.9, 0, 8.4, 0, { cut: .05 }); q.rod(S, STEEL, .26, 1, 0, 8.55, 0, 'z'); q.rod(P, 0x24292b, .2, .5, .55, 8.82, .4, 'z'); q.box(P, IVORY, .5, .34, .5, -.4, 8.74, -.5, { cut: .03 }); }, bridge);
  const cable = part(q => { for (const s of [-.12, .12]) q.rod(S, 0x4a5358, .018, 1, s, -.5, 0, 'y', { seg: 6 }); }, trolley); cable.position.y = 8.4;
  const load = part(q => { q.box(P, YEL, .42, .4, .24, 0, -.2, 0, { cut: .05 }); q.geo(S, 0xc5cccf, new THREE.TorusGeometry(.13, .035, 8, 20, 4.6), 0, -.32, 0, 0, 0, 2.4); }, trolley);
  const bag = part(q => {
    for (const [x, z] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]) q.span(MAT.rough, BLUE, .045, [0, -.42, 0], [x, -1, z]);
    q.box(MAT.rough, 0xf0efe8, 1.12, 1.05, 1.12, 0, -2.02, 0, { cut: .14 }); for (const s of [-.38, .38]) q.box(MAT.rough, BLUE, .07, 1.06, 1.14, s, -2.02, 0);
    signs.text(q, '원료', .62, .34, 0, -1.48, .572, 0, { fg: '#24516f' }); signs.text(q, '원료', .62, .34, 0, -1.48, -.572, Math.PI, { fg: '#24516f' });
  }, load);
  const stub = part(q => { for (const s of [-1, 1]) q.tube(MAT.rough, 0x3a4348, .02, [[s * .12, .18, 0], [s * .16, .5, .04], [s * .34, .66, -.06], [s * .42, .5, -.16]], 5); }, load);      // 고리에 남은 끊어진 줄
  m.box = new THREE.Box3(); m.live = new THREE.Vector3(); m.hook = new THREE.Vector3();
  plant.crane = bridge;
  let t = 1.2, sway = 0;
  return (dt, power, m, time) => {
    // 무거운 짐을 매달 때: 짐 위로 가서 줄을 내리고, 들어 올리다가 힘에 부쳐 떤다
    const p = m.play.weight ?? 0, cut = m.play.snap ?? 0, go = smooth(0, .42, p), up = smooth(.56, 1, p), strain = p === 1 && dt && !cut && !calm.matches ? 1 : 0;
    const v = mix(.03, .2, power) * (p ? 0 : 1); t += dt * v;
    // 여느 때는 공장을 길게 오가다가, 사람이 호이스트 앞에 서면 그 앞으로 와서 일한다. 그래야 고르자마자 화면 한가운데에 보인다
    const here = smooth(0, 1, m.play.near ?? 0), [sx, sz] = m.spot;
    bridge.position.z = mix(mix(-4 + 13.5 * Math.sin(t), sz - .4 + .9 * Math.sin(t * 1.7), here), sz, go); trolley.position.x = mix(mix(5.2 * Math.sin(t * 1.63 + 1), sx - .2 + 1.2 * Math.sin(t * 2.3 + 1), here), sx, go);
    trolley.position.y = -.05 * up + Math.sin(time * 61) * .008 * strain; cable.position.x = Math.sin(time * 77) * .022 * strain;
    const y = mix(mix(mix(6.35, 5, here) + .45 * Math.sin(t * 2.1), 2.2, go), 3.95, up) + Math.sin(time * 5.3) * .035 * strain;
    // cut은 줄이 끊어진 뒤 지난 초. 짐과 고리가 함께 떨어지고, 위에 남은 줄은 채찍처럼 흔들린다
    const low = cut ? Math.max(2.2, y - 4.9 * cut * cut) : y, whip = cut && !calm.matches ? Math.exp(-cut * .28) : 0;
    load.position.y = low - .4 * smooth(.6, .8, cut); cable.scale.y = cut ? 1.9 : 8.4 - y; cable.rotation.set(Math.cos(cut * 4.1) * .4 * whip, 0, Math.sin(cut * 5.3) * .7 * whip); stub.visible = cut > 0;
    sway = mix(sway, Math.cos(t) * v * .35, 1 - Math.exp(-dt * 2)); load.rotation.x = sway + Math.sin(time * 2.1) * .02 * strain; load.rotation.z = 1.25 * smooth(.58, .85, cut);
    bag.scale.setScalar(Math.max(.001, 1 - smooth(.12, .36, p))); m.hook.set(trolley.position.x, low - .45, bridge.position.z);
    m.live.set(trolley.position.x, y - 1, bridge.position.z);
    m.tagPos.set(trolley.position.x, Math.min(m.tag, y + 1.1), bridge.position.z + 1.05);
    m.box.setFromCenterAndSize(new THREE.Vector3(m.live.x, y - .2, m.live.z), new THREE.Vector3(2, 4.6, 2));
  };
}

/** L-1전등: 천장 등 21개. 전력이 공장 안의 밝기가 된다. */
function lights(c) {
  const { k, m, plant } = c, at = [];
  for (const x of [-10, 0, 10]) for (let z = -24; z <= 24; z += 8) at.push([x, z]);
  for (const [x, z] of at) { k.rod(MAT.steel, 0x8f999d, .02, .3, x, 9.12, z); k.rod(MAT.paint, 0x3c464b, .16, .2, x, 8.92, z); k.rod(MAT.steel, 0xb9c1c5, .18, .3, x, 8.68, z, 'y', { r2: .46, seg: 28, open: true }); }
  const lens = new THREE.InstancedMesh(new THREE.CylinderGeometry(.42, .42, .05, 24), new THREE.MeshBasicMaterial({ toneMapped: false }), at.length), mat = new THREE.Matrix4(), weak = at.findIndex(([x, z]) => x === m.frail[0] && z === m.frail[2]);
  at.forEach(([x, z], i) => lens.setMatrixAt(i, mat.makeTranslation(x, 8.55, z)));
  const halo = new THREE.Points(new THREE.BufferGeometry().setFromPoints(at.map(([x, z]) => new THREE.Vector3(x, 8.45, z))), new THREE.PointsMaterial({ map: puff(), size: 2.6, color: 0xfff0d2, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  const own = new THREE.BufferAttribute(new Float32Array(at.length * 3).fill(1), 3), tint = new THREE.Color(1, 1, 1); halo.geometry.setAttribute('color', own);
  for (let i = 0; i < at.length; i++) lens.setColorAt(i, tint);
  plant.scene.add(lens, halo);
  const bulbs = [[-7.5, 13], [7.5, 13], [-7.5, -11], [7.5, -11]].map(([x, z]) => { const l = new THREE.PointLight(0xffedd2, 0, 42, 1.7); l.position.set(x, 7.4, z); plant.scene.add(l); return l; });
  m.box = new THREE.Box3(new THREE.Vector3(-1.4, 7.6, 18.6), new THREE.Vector3(1.4, 9.2, 21.4));
  let shown = 1;
  return (dt, load, m, time) => {
    plant.lamp = load; const b = mix(.12, 1, load);
    // 깨진 전등은 꺼져 있다가 가끔 번쩍인다
    const one = (m.play.lamp ?? 0) < .5 ? 1 : dt && !calm.matches && Math.sin(time * 31) * Math.sin(time * 13.7 + 1) > .62 ? .8 : .01;
    if (one !== shown) { shown = one; lens.setColorAt(weak, tint.setScalar(one)); lens.instanceColor.needsUpdate = true; own.setXYZ(weak, one, one, one); own.needsUpdate = true; }
    lens.material.color.setRGB(1.5 * b, 1.38 * b, 1.18 * b); halo.material.opacity = .5 * b;
    for (const l of bulbs) l.intensity = 95 * b;
  };
}
