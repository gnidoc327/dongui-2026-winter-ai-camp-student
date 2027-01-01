// 공장 안에서 손으로 건드릴 수 있는 물건. 전원 단추, 전선, 통신선은 설비마다 있고, 통나무나 난로 같은 사고 거리는 설비마다 다르다.
// 여기서는 보여 주고 고르기만 한다. 누르면 main.js가 서버에 알리고, 서버가 알려 준 상태(touched)대로 그림이 바뀐다.
// 가만히 있는 것은 한 덩어리로 합치고, 움직이는 것은 같은 모양끼리 묶어 한 번에 그린다. 물건이 늘어도 그리는 횟수는 거의 늘지 않는다.
import * as THREE from 'three';
import { Kit, MAT, calm, clamp, mix, smooth } from './kit.js';
import { Dust, Fires, SPARK } from './fire.js';

const { paint: P, steel: S, rough: R, glow: G, many: MANY } = MAT;
const YEL = 0xf0b400, DARK = 0x2b3338, BLACK = 0x1a1f22, GRAY = 0x98a3a8, RED = 0xd3261a, WHITE = 0xf1f1ec, CORD = 0xf06a1e, COMM = 0x24b6e6, COPPER = 0xe0915a, WOOD = 0xa9824f;

// 물건이 놓이는 자리. 설비를 마주 본 사람 기준으로 x는 오른쪽, z는 앞(통로 쪽), 가운데 값이 있으면 높이.
// 연기와 불이 나는 곳은 설비 앞면의 낮은 자리다. 안쪽이나 위쪽이면 문과 금형과 경보 카드에 가려 보이지 않는다
//   post 조작함, joint 전선 이음매(셋째 값은 크기), can 소화기, work 일감을 쌓는 팰릿, body 까닭이 물건이 아닐 때 연기와 불이 나는 곳. 나머지는 그 설비에만 있다
const SPOT = {
  프레스: { post: [1.8, 1.95], joint: [3.12, 2.05], can: [-2.5, 3.45], work: [-.1, 2.75], body: [0, 1.7, 1.1], rack: [-2.1, 2.05] },
  분쇄기: { post: [2.45, 1.55], joint: [-1, 1.5], can: [-2.05, 3.2], work: [.8, 1.85], body: [.8, 1.75, .85], shelf: [2.12, 3.02] },
  '사출 성형기': { post: [1.45, 1.35], joint: [-2.7, 1.5], can: [2, 1.5], work: [.15, 1.75], body: [-.2, 1.5, 1.05], cabinet: [2.7, 1.25] },
  '원료 건조기': { post: [.35, 1.65], joint: [2.9, 1.4], can: [-1.25, 1.5], work: [-.47, 1.8], body: [1.5, 1.3, .8], rack: [-2.2, 1.5] },
  분전반: { can: [-1.38, 1], body: [0, .95, .74], tap: [1.12, 1.18] },
  '천장 크레인': { post: [5.3, 24.75], joint: [9.4, 24.9], can: [7.4, 29.1], work: [9.7, 28.8], body: [5.3, 1.3, 24.9] },
  '천장 조명': { post: [-3.7, 25.5], can: [-4.45, 24.5], body: [-3.7, 1.2, 25.6] },
};

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), W = new THREE.Vector3(), C = new THREE.Color();
const NONE = new THREE.Matrix4().makeScale(0, 0, 0);
/** 자리, 각도, 크기로 만든 행렬. 하나를 돌려쓴다. */
const put = (x, y, z, { rx = 0, ry = 0, rz = 0, s = 1 } = {}) => M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), Array.isArray(s) ? W.fromArray(s) : W.setScalar(s));
const rnd = (a, b) => a + Math.random() * (b - a);
/** gap초마다 한 번쯤 참. */
const every = (dt, gap) => Math.random() < dt / gap;

/** 여러 설비가 나눠 쓰는 움직이는 부품. 몇 개든 한 번에 그린다. */
class Pool {
  constructor(scene, mat, draw, shadow = false, most = 40) {
    const k = new Kit(-9); draw(k);
    const o = this.mesh = new THREE.InstancedMesh(k.geometry(mat), mat, most);
    o.count = 0; o.frustumCulled = false; o.castShadow = shadow; o.receiveShadow = !mat.isMeshBasicMaterial; scene.add(o);
  }
  /** 하나를 받아 간다. f는 기준이 되는 자리. */
  one() {
    const o = this.mesh, i = o.count++; o.setMatrixAt(i, NONE);
    return {
      to(f, x, y, z, how) { o.setMatrixAt(i, put(x, y, z, how).premultiply(f)); o.instanceMatrix.needsUpdate = true; },
      hide() { o.setMatrixAt(i, NONE); o.instanceMatrix.needsUpdate = true; },
      tint(r, g, b) { o.setColorAt(i, C.setRGB(r, g, b)); o.instanceColor.needsUpdate = true; },
    };
  }
}

export class Hazards {
  constructor(scene, plant, props) {
    this.scene = scene; this.plant = plant; this.items = []; this.fresh = true; this.lit = null; this.now = new Map();
    this.solid = [];                                 // 걷다가 부딪히는 것들. main.js가 world.solid에 넣는다
    this.k = new Kit(); this.dust = new Dust(scene); this._parts();
    for (const m of plant.list) for (const { key, name, undo } of props?.[m.id] ?? []) {
      const made = MAKE[key]?.(this, m); if (made)      // 모르는 열쇠는 건너뛴다
        this.items.push({ id: m.id, key, name, undo, m, on: false, t: 0, secs: .4, reach: 0, ...made });
    }
    // 소화기와 불은 어느 설비에나 하나씩 있다
    this.fires = new Fires(scene, this.dust, plant.list.length); this.burns = plant.list.map((m, i) => this._extinguisher(m, this.fires.list[i]));
    scene.add(this.k.build()); plant.signs.mat.map.needsUpdate = true;
    this._pointer();
    for (const p of this.items) p.show(p, 0, 0, true);
  }

  // ── 만들 때 쓰는 것 ──
  /** 설비 앞의 한 자리. 그 설비 앞에 선 사람을 바라보게 돌려놓는다. */
  spot(m, name) {
    const [x, z, s = 1] = SPOT[m.kind][name], eye = V.set(m.near[0], 0, m.near[1]).applyMatrix4(M.copy(m.base).invert()), ry = Math.atan2(eye.x - x, eye.z - z);
    return m.base.clone().multiply(put(x, 0, z, { ry, s }));
  }
  /** 가만히 있는 부분을 그린다. */
  draw(f, fn) { const keep = this.k.base; this.k.base = f; fn(this.k); this.k.base = keep; }
  /** 가운데가 (x, y, z)인 상자. 누르기 쉽게 보이는 것보다 넉넉히 준다. */
  box(f, x, y, z, w, h, d) { return new THREE.Box3(new THREE.Vector3(x - w / 2, y - h / 2, z - d / 2), new THREE.Vector3(x + w / 2, y + h / 2, z + d / 2)).applyMatrix4(f); }
  block(f, x, z, w, d, h) { const { min, max } = this.box(f, x, h / 2, z, w, h, d); this.solid.push({ x0: min.x, x1: max.x, z0: min.z, z1: max.z, y0: 0, y1: max.y }); }
  point(f, x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(f); }
  /** 하나뿐인 물건. 설비에 붙여서 설비 기준 자리로 움직인다. */
  single(m, draw, mat, shadow = true) { const k = new Kit(-9); draw(k); const o = new THREE.Mesh(k.geometry(mat), mat); o.castShadow = shadow; o.receiveShadow = true; m.group.add(o); return o; }
  tripped(m) { return !!this.now.get(m.id)?.tripped; }

  _parts() {
    const pool = (mat, draw, shadow, most) => new Pool(this.scene, mat, draw, shadow, most), { paint, steel, rough, glow } = MANY;
    this.caps = pool(paint, k => { k.rod(paint, 0x9b1a12, .075, .1, 0, 0, -.05, 'z'); k.rod(paint, RED, .15, .06, 0, 0, .02, 'z', { seg: 28 }); k.rod(paint, 0xe63a2c, .125, .03, 0, 0, .06, 'z', { seg: 28 }); });
    this.levers = pool(paint, k => { k.rod(paint, BLACK, .055, .12, 0, 0, 0, 'z'); k.box(paint, 0x6a767c, .05, .32, .04, 0, 0, 0); k.rod(paint, RED, .055, .2, 0, .33, .02, 'z'); });
    this.bulbs = pool(glow, k => k.rod(glow, 0xffffff, 1, 1, 0, 0, 0, 'z', { seg: 18 }));
    this.bars = pool(glow, k => k.rod(glow, 0xffffff, .017, .46, 0, 0, 0, 'x', { seg: 8 }));
    this.halves = pool(paint, k => { k.rod(paint, BLACK, .062, .3, .15, 0, 0, 'x', { r2: .115 }); k.rod(paint, YEL, .125, .06, .035, 0, 0, 'x', { seg: 24 }); k.rod(paint, 0x3b464c, .118, .05, .1, 0, 0, 'x', { seg: 24 }); });
    this.plugs = pool(paint, k => { k.box(paint, 0xffffff, .13, .17, .1, 0, -.19, 0, { cut: .02 }); k.box(paint, 0xe0b060, .07, .05, .035, 0, -.03, 0); });
    this.lines = [[[.1, .36, .1], [.34, .3, .2], [.43, .56, .16], [.27, .8, .05]], [[.1, .36, .1], [.34, .34, .2], [.46, .2, .24], [.52, .07, .3]]].map(way => pool(rough, k => k.tube(rough, COMM, .021, way)));
    this.irons = pool(steel, k => { k.rod(steel, 0x8f7a68, .29, .22, 0, 0, 0, 'z', { seg: 24 }); k.rod(steel, 0x5c5048, .1, .25, 0, 0, 0, 'z'); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; k.box(steel, 0x8f7a68, .11, .12, .22, Math.cos(a) * .32, Math.sin(a) * .32 - .06, 0, { rz: a }); } }, true);
    this.tools = pool(steel, k => {      // 스패너. 손잡이가 아래, 입이 위
      k.box(steel, 0xd8402c, .075, .4, .035, 0, -.32, 0, { cut: .01 }); k.box(steel, 0xd5dbdd, .06, .16, .03, 0, .06, 0); k.geo(steel, 0xd5dbdd, new THREE.TorusGeometry(.085, .036, 8, 20, 4.7), 0, .3, 0, 0, 0, 2.36); k.geo(steel, 0xd5dbdd, new THREE.TorusGeometry(.05, .028, 8, 18), 0, -.35, 0);
    }, true);
    this.links = pool(paint, k => { k.rod(paint, 0xf4efe0, .075, .32, 0, 0, 0); for (const y of [-.2, .2]) k.rod(paint, COPPER, .08, .1, 0, y, 0); k.box(paint, RED, .1, .1, .155, 0, -.05, 0); });
    this.bolts = pool(paint, k => { k.box(paint, COPPER, .09, .2, .03, 0, -.17, 0); k.rod(paint, 0xcfd6d9, .06, .07, 0, 0, .04, 'z', { seg: 6 }); k.box(paint, BLACK, .08, .012, .01, 0, -.006, .078); });
    this.leads = pool(rough, k => k.tube(rough, 0xe9e9e2, .02, [[-.05, .05, .5], [.1, .1, .34], [.06, .3, .2], [0, .43, .09]]));
    this.sacks = pool(rough, k => { k.box(rough, 0xf3f0e6, .54, .2, .42, 0, 0, 0, { cut: .07 }); k.box(rough, 0x2f6da8, .16, .204, .424, 0, -.002, 0, { cut: .07 }); }, true, LAYERS * 4 * this.plant.list.length);
    this.cans = pool(paint, k => {       // 소화기
      k.rod(paint, RED, .13, .46, 0, .25, 0, 'y', { seg: 24 }); k.rod(paint, RED, .05, .08, 0, .52, 0, 'y', { r2: .13 }); k.box(paint, WHITE, .16, .15, .02, 0, .2, .122); k.rod(paint, BLACK, .035, .09, 0, .59, 0); k.box(paint, BLACK, .05, .035, .2, 0, .63, .05); k.box(paint, YEL, .04, .03, .16, 0, .585, .06);
      k.tube(paint, BLACK, .018, [[.03, .6, 0], [.17, .56, .02], [.19, .36, .05], [.17, .2, .08]]); k.rod(paint, BLACK, .03, .1, .17, .17, .085, 'y', { r2: .045 });
    }, true);
  }

  /** 설비마다 하나씩 있는 소화기와, 그 설비에서 날 수 있는 불. */
  _extinguisher(m, fire) {
    const f = this.spot(m, 'can'), can = this.cans.one();
    this.draw(f, k => { k.box(P, RED, .42, .04, .36, 0, 0, 0, { cut: .012 }); k.box(P, RED, .05, 1.05, .04, -.15, .02, -.14); k.box(P, RED, .42, .24, .03, 0, 1.03, -.14, { cut: .01 }); this.plant.signs.text(k, '소화기', .38, .17, 0, 1.15, -.122, 0, { fg: '#fff', weight: 900, px: 220 }); });
    this.block(f, 0, 0, .4, .4, 1.2); can.to(f, .03, .04, 0);
    return { m, fire, can, f, home: this.point(f, .03, .04, 0), canBox: this.box(f, 0, .6, 0, .72, 1.45, .72), box: null, spray: 9, steam: 0, smoke: false, due: 0 };
  }
  /** 불과 연기가 나는 자리: 건드려 둔 물건이 있으면 거기, 없으면 설비 몸통. */
  _seat(m, keys) {
    for (const key of keys) { const p = this.items.find(p => p.id === m.id && p.key === key && p.on && p.seat); if (p) return { p: p.seat, size: p.burn ?? .9, wall: p.wall }; }
    if (m.play.near > .8) return { p: m.hook.clone().add(V.set(0, .5, 0)), size: .8 };      // 크레인이 앞에 와 있으면 갈고리에서
    return { p: this.point(m.base, ...SPOT[m.kind].body), size: { 분전반: .8, '천장 조명': .65, '천장 크레인': .8 }[m.kind] ?? 1, wall: m.kind === '분전반' ? this.wall(m.base, 0, 1.25, .585, 1.8, 2.2) : null };
  }
  wall(f, x, y, z, w, h) { return put(x, y, z, { s: [w, h, 1] }).clone().premultiply(f); }

  // ── main.js가 부르는 것 ──
  touched(controls) {
    this.now = new Map(controls.map(c => [c.id, c]));
    for (const p of this.items) { p.on = !!this.now.get(p.id)?.props?.includes(p.key); if (this.fresh) { p.t = p.on ? 1 : 0; p.old = p.on; } }
    for (const b of this.burns) {
      const c = this.now.get(b.m.id), on = !!c?.props?.includes('fire'), f = b.fire; b.smoke = !!c?.smoke;
      if (on && !f.on) {
        const { p, size, wall = null } = this._seat(b.m, ['cable', 'heaters', 'cover', 'log', 'metal', 'wrench', 'weight']); f.p.copy(p); f.size = size; f.wall = wall; f.age = this.fresh ? 9 : 0; f.wet = false; f.power = f.soot = this.fresh ? 1 : 0; f.stale = true;
        b.box = new THREE.Box3().setFromCenterAndSize(V.set(p.x, p.y + .8 * size, p.z), W.set(1.9 * size, 2.5 * size, 1.9 * size)); if (!this.fresh) for (let i = 0; i < 3; i++) this.dust.spark(p, SPARK.hot, 14, 5);
      }
      if (!on && f.on) { if (c?.props?.includes('halt')) { f.wet = true; b.steam = 3.5; } else b.spray = this.fresh ? 9 : 0; }      // 스프링클러가 껐으면 김이 나고, 사람이 껐으면 소화기가 날아가 가루를 뿜는다
      f.on = on; f.dirty = on || !!c?.props?.length || !!c?.voltage || !!c && c.load !== 1;
    }
    this.fresh = false;
  }

  /** 광선에 걸린 가장 가까운 물건. 설비 몸통 뒤에 있는 것은 고르지 않는다. */
  at(raycaster, far = 9) {
    const ray = raycaster.ray; let best = null, near = Infinity;
    const meet = (box, m, reach) => { if (!box || !ray.intersectBox(box, V)) return Infinity; const d = V.distanceTo(ray.origin); return d < Math.max(far, reach) && !this._hidden(ray, m, d) ? d : Infinity; };
    for (const p of this.items) for (const box of p.on && p.away ? [p.away, p.box] : [p.box]) { const d = meet(box, p.m, p.reach); if (d < near) { near = d; best = p; } }
    let hit = best && { id: best.id, key: best.key, label: best.on ? best.undo : best.name, distance: near };
    for (const b of this.burns) if (b.fire.on) { const d = Math.min(meet(b.box, b.m, 18), meet(b.canBox, b.m, 18)); if (d < Infinity && (d < near || hit?.id === b.m.id)) { near = d; hit = { id: b.m.id, key: 'fire', label: '소화기로 불 끄기', distance: d }; } }
    return hit;
  }
  /** 사이를 설비 몸통이 가로막고 있나. 제 설비는 뒤에서 볼 때만 막는다. */
  _hidden(ray, m, d) {
    for (const o of this.plant.list) {
      if (!o.w || (o === m && ray.direction.x * o.x > 0)) continue;
      if (ray.intersectBox(o.box, W) && W.distanceTo(ray.origin) < d - .3 && !(o === m && o.box.containsPoint(V))) return true;
    }
    return false;
  }

  light(hit) { this.lit = hit && (hit.key === 'fire' ? this.burns.find(b => b.m.id === hit.id) : this.items.find(p => p.id === hit.id && p.key === hit.key)); }

  update(dt, time, eye, alive) {
    for (const p of this.items) {
      const want = p.on ? 1 : 0, was = p.t; if (p.t !== want) p.t = clamp(p.t + Math.sign(want - p.t) * dt / p.secs);
      p.m.play[p.key] = p.t;
      if (p.on || was || p.t || p.always) { const live = alive && !p.m.props.has('halt'); p.show(p, dt, time, live && !p.m.props.has('power'), live); }
    }
    // 사람이 호이스트 앞에 서면 크레인이 그 앞으로 온다. 전기가 끊겼으면 움직이지 못한다
    const h = this.hoist ??= this.plant.list.find(m => m.hook);
    if (h && eye.y < 6 && alive && h.kw > .05 && !h.props.has('power') && !h.props.has('halt')) {
      const [hx, hz] = h.view, by = Math.hypot(eye.x - hx, eye.z - hz) < 1.9 || (eye.x > 3 && eye.x < 15 && eye.z > 24 && eye.z < 30);
      h.play.near = clamp((h.play.near ?? 0) + (by ? dt : -dt) / 3.4);
    }
    for (const b of this.burns) this._burn(b, dt, time);
    this.fires.update(dt, time, eye); this.dust.update(dt); this._point(time, eye);
  }

  _burn(b, dt, time) {
    const f = b.fire;
    if (f.on && f.stale) { f.stale = false; this.fires._stain(f); }
    if (b.smoke && !f.on) {                          // 그대로 두어 나빠지는 중이다. 설비가 멈춘 뒤에도 달아오른 자리에서는 계속 난다
      const on = this.items.filter(p => p.id === b.m.id && p.on && p.seat && TROUBLE.has(p.key)), seats = on.length ? on.flatMap(p => p.seats ?? p.seat) : [this._seat(b.m, []).p];
      for (b.due -= dt; b.due < 0; b.due += .075) for (const p of seats) this._fume(p, time);
    }
    if (b.steam > 0) { b.steam -= dt; if (every(dt, .06)) this.dust.smoke(f.p, { shade: rnd(.7, .95), thick: .4, size: .6, to: 2.8, up: 1.7, life: 2.6, spread: .4 }); }
    if (b.spray > 3) return;
    // 소화기가 불 앞으로 날아가 하얀 가루를 뿜고 제자리로 돌아간다
    b.spray += dt; const s = b.spray, out = smooth(0, .4, s) * (1 - smooth(2.1, 2.7, s)), way = W.copy(b.home).sub(f.p).setY(0), turn = Math.atan2(-way.x, -way.z), nose = new THREE.Vector3().copy(f.p).addScaledVector(way.normalize(), 1.9);
    const x = mix(b.home.x, nose.x, out), y = mix(b.home.y, clamp(f.p.y + .2, .7, 2.3), out), z = mix(b.home.z, nose.z, out);
    b.can.to(WORLD, x, y, z, { ry: turn * out, rx: .5 * out }); f.wet = s > .5;
    if (s > .4 && s < 1.9) for (let i = 0; i < 4; i++) {
      const go = new THREE.Vector3(f.p.x + rnd(-.5, .5), f.p.y + rnd(-.1, 1), f.p.z + rnd(-.5, .5)).sub(V.set(x, y + .45, z)).multiplyScalar(2.5);
      this.dust.smoke({ x, y: y + .45, z }, { shade: rnd(.8, 1), thick: .6, size: .16, to: 1.7, up: .25, life: 1.5, go });
    }
    if (s > 2.75) { b.spray = 9; b.can.to(b.f, .03, .04, 0); }
  }

  /** 나빠지는 자리의 짙은 연기와 벌건 기운. 천장 가까이는 바닥에서 잘 보이지 않으니 더 크고 짙게, 옆으로 퍼지게 한다. */
  _fume(p, time) {
    if (p.y > 6) this.dust.smoke({ x: p.x, y: p.y + rnd(-.5, .4), z: p.z }, { shade: rnd(.015, .06), thick: .85, size: 1, to: 4.6, up: .15, life: 4.4, spread: 1.3 });
    else this.dust.smoke(p, { shade: rnd(.03, .11), thick: .72, size: .5, to: 2.8, up: 1.4, life: 3.3, spread: .32 });
    this.dust.add(p, { life: .24, size: p.y > 6 ? 2.6 : 1.5, to: 1.5, r: 1, g: .2, b: .02, thick: calm.matches ? .16 : .16 + .09 * Math.sin(time * 6) });
  }

  // ── 누를 수 있다는 표시 ──
  _pointer() {
    const n = this.items.length + this.burns.length, g = new THREE.BufferGeometry(); this.spots = [...this.items, ...this.burns];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('look', new THREE.BufferAttribute(new Float32Array(n * 3), 3));      // look: 보임, 건드려 둠, 가리킴
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, toneMapped: false, uniforms: { tall: { value: 450 }, beat: { value: 0 } },
      vertexShader: `attribute vec3 look; uniform float tall, beat; varying vec3 vLook; void main(){ vLook = look; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p;
        gl_PointSize = look.x <= 0. ? 0. : clamp(.17 * tall * projectionMatrix[1][1] / max(.1, -p.z), tall * .028, tall * .046) * (1. + .09 * beat + .35 * look.z); }`,
      fragmentShader: `varying vec3 vLook; void main(){
        float d = length(gl_PointCoord - .5) * 2., ring = smoothstep(.6, .68, d) * (1. - smoothstep(.84, .92, d)), core = 1. - smoothstep(.3, .4, d), back = (1. - smoothstep(.9, 1., d)) * .5, ink = max(ring, core);
        vec3 c = mix(mix(vec3(1.), vec3(1., .66, .02), core), vec3(1., .13, .05), vLook.y); gl_FragColor = vec4(mix(vec3(.02), c, ink), max(ink, back) * vLook.x);
        #include <colorspace_fragment>
      }`,
    });
    const o = this.marks = new THREE.Points(g, mat), v = new THREE.Vector4(); o.frustumCulled = false; o.renderOrder = 6; o.onBeforeRender = r => { mat.uniforms.tall.value = r.getCurrentViewport(v).w / 2; }; this.scene.add(o);
    // 가리키는 것을 감싸는 모서리 틀
    this.frame = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffd23c, toneMapped: false, fog: false }), 48); this.frame.frustumCulled = false; this.frame.visible = false; this.scene.add(this.frame);
  }

  _point(time, eye) {
    const { position, look } = this.marks.geometry.attributes; let any = false;
    this.spots.forEach((p, i) => {
      const burning = p.can && p.fire.on, box = p.can ? p.canBox : spotOf(p), c = box.getCenter(V), d = c.distanceTo(eye), far = Math.max(13, p.reach ?? 0);
      const seen = p.can && !burning ? 0 : 1 - smooth(far - 1.5, far, d); any ||= seen > 0;
      const out = W.copy(eye).sub(c).normalize().multiplyScalar(box.out ??= Math.min(.45, box.min.distanceTo(box.max) * .28));      // 물건에 파묻히지 않게 보는 쪽으로 조금 내놓는다
      position.setXYZ(i, c.x + out.x, c.y + out.y, c.z + out.z); look.setXYZ(i, seen, burning || (p.on && !p.fine) ? 1 : 0, this.lit === p ? 1 : 0);
    });
    this.marks.visible = any; if (any) { position.needsUpdate = look.needsUpdate = true; this.marks.material.uniforms.beat.value = calm.matches ? 0 : Math.sin(time * 4); }
    const l = this.lit; this.frame.visible = !!l; if (!l) return;
    const boxes = l.can ? [l.canBox, l.box] : [spotOf(l)]; let n = 0;
    for (const { min, max } of boxes) {
      const size = [max.x - min.x, max.y - min.y, max.z - min.z], T = .022;
      for (let c = 0; c < 8; c++) for (let a = 0; a < 3; a++) {
        const long = Math.min(.2, size[a] * .3), at = [0, 1, 2].map(j => { const far = c >> j & 1, edge = far ? max.getComponent(j) : min.getComponent(j); return edge + (j === a ? (far ? -1 : 1) * long / 2 : 0); });
        this.frame.setMatrixAt(n++, put(...at, { s: [0, 1, 2].map(j => j === a ? long : T) }));
      }
    }
    this.frame.count = n; this.frame.instanceMatrix.needsUpdate = true;
  }
}
/** 물건이 지금 있는 자리의 상자. */
const spotOf = p => p.t > .5 && p.away && !p.down ? p.away : p.box;
const LAYERS = 4, WORLD = new THREE.Matrix4(), TROUBLE = new Set(['cable', 'log', 'metal', 'wrench', 'cover', 'weight', 'heaters']);

// ── 물건 하나씩. show는 움직이거나 건드려 둔 동안만 불린다(always는 늘). p.t는 0 제자리 ~ 1 건드려 둔 자리, run은 전기가 들어와 있나 ──
const MAKE = {
  power: (h, m) => m.kind === '분전반' ? breaker(h, m) : post(h, m),
  cable: (h, m) => m.kind === '분전반' ? terminal(h, m) : joint(h, m),
  meter, log, metal, wrench, door, fuse, cover, weight, lamp, heaters, busy,
};

/** 조작함: 빨간 단추, 표시등, 옆에 달린 차단기 손잡이. */
function post(h, m) {
  const f = h.spot(m, 'post');
  h.draw(f, k => {
    k.box(P, DARK, .56, .05, .46, 0, 0, 0, { cut: .015 }); k.box(P, DARK, .15, .95, .11, 0, .04, -.03);
    k.box(P, YEL, .72, .84, .2, 0, .93, 0, { cut: .04 }); k.box(P, BLACK, .62, .6, .02, 0, 1.13, .1); k.rod(P, YEL, .21, .03, 0, 1.36, .12, 'z', { seg: 32 }); k.box(P, BLACK, .12, .26, .16, .4, 1.23, 0, { cut: .02 });
    h.plant.signs.text(k, m.kind === '천장 조명' ? '전등 스위치' : '전원', .58, .15, 0, 1.03, .112, 0, { weight: 900, px: 220 });
  });
  h.block(f, 0, 0, .74, .46, 1.8);
  return { box: h.box(f, .08, 1.36, .1, 1.1, 1, .5), reach: m.w ? 0 : 24, ...switches(h, m, f, [0, 1.36, .15], [.49, 1.36, .03, 1], [[-.2, 1.63, .115], [.2, 1.63, .115]], -1) };
}
/** 분전반의 큰 차단기. 단추 대신 손잡이를 내린다. */
function breaker(h, m) {
  const f = m.base;
  h.draw(f, k => { k.box(P, BLACK, .6, .74, .1, -.54, .16, .58, { cut: .02 }); k.box(P, GRAY, .3, .3, .02, -.54, .36, .635); h.plant.signs.text(k, '차단기', .4, .13, -.54, .245, .642, 0, { fg: '#fff', weight: 900, px: 220 }); });
  return { box: h.box(f, -.56, .56, .72, .8, .92, .5), ...switches(h, m, f, null, [-.54, .5, .68, 1.05], [[-.74, .82, .635], [-.34, .82, .635]], 1) };
}
/** 단추와 손잡이와 표시등이 함께 움직인다. 눌러 끄면 단추가 들어가고 등이 꺼진다. 차단기가 떨어지면 단추는 그대로고 손잡이가 처지며 빨간 등이 깜박인다. */
function switches(h, m, f, button, [x, y, z, s], lamps, way) {
  const cap = button && h.caps.one(), lever = h.levers.one(), bulb = lamps.map(at => { const b = h.bulbs.one(); b.to(f, ...at, { s: [.055, .055, .05] }); return b; }); let drop = 0, seen = '';
  return {
    secs: .15, always: true,
    show(p, dt, time, run, alive) {
      const fell = p.on && h.tripped(m), blink = calm.matches || time % .7 < .42; drop = clamp(drop + dt * (fell ? 3.5 : -4));
      const key = [p.t, drop, p.on, alive, fell && blink].join(); if (key === seen) return; seen = key;
      if (cap) cap.to(f, button[0], button[1], button[2] + .06 - .085 * p.t * (1 - drop));
      lever.to(f, x, y, z, { s, rz: way * (cap ? 2.6 * smooth(0, 1, drop) : mix(1.57 * p.t, 2.7, smooth(0, 1, drop))) });
      bulb[0].tint(...(p.on || !alive ? [.03, .09, .04] : [.2, 1.5, .45])); bulb[1].tint(...(fell ? (blink ? [2.4, .2, .1] : [.2, .03, .02]) : p.on ? [1.2, .15, .08] : [.13, .03, .02]));
    },
  };
}

/** 굵은 전선의 이음매. 건드리면 벌어지고 파란 불꽃이 튄다. */
function joint(h, m) {
  const f = h.spot(m, 'joint'), a = h.halves.one(), b = h.halves.one(), seat = h.point(f, 0, .74, 0);
  h.draw(f, k => {
    k.box(P, GRAY, .36, .24, .32, -.76, 0, 0, { cut: .03 }); k.box(P, YEL, .37, .05, .33, -.76, .13, 0); for (const s of [-.36, .36]) { k.box(P, YEL, .06, .62, .06, s, 0, 0); k.box(P, YEL, .06, .05, .34, s, 0, 0); k.box(P, YEL, .07, .05, .24, s, .6, 0); }
    k.tube(R, CORD, .056, [[-.76, .2, 0], [-.74, .52, 0], [-.52, .73, 0], [-.14, .74, 0]]); k.tube(R, CORD, .056, [[.14, .74, 0], [.52, .73, 0], [.76, .42, -.03], [.84, .07, -.16], [.74, .06, -.7], [.5, .06, -1.35]]);
    for (const [y, z] of [[.03, 0], [-.02, .03], [-.02, -.03]]) k.rod(S, COPPER, .013, .32, 0, .74 + y, z, 'x', { seg: 6 });
  });
  h.block(f, 0, 0, 1.9, .34, .85);
  return {
    secs: .16, box: h.box(f, 0, .72, 0, 1.3, .72, .7), reach: m.w ? 0 : 24, seat, burn: 1, wall: m.kind === '사출 성형기' ? h.wall(m.base, -2.6, 1.35, .93, 1.9, 2) : null,
    show(p, dt, time, run) {
      a.to(f, .15 * p.t, .74 - .05 * p.t, 0, { rz: -.24 * p.t }); b.to(f, -.15 * p.t, .74 - .05 * p.t, 0, { ry: Math.PI, rz: -.24 * p.t });
      if (p.t === 1 && run && every(dt, .3)) h.dust.spark(seat, SPARK.blue, 9, 2.8);
    },
  };
}
/** 분전반의 단자. R상 나사를 풀면 들뜬 채 불꽃이 튄다. */
function terminal(h, m) {
  const f = m.base, X = [.36, .56, .76], bolt = h.bolts.one(), seat = h.point(f, X[0], .56, .74);
  h.draw(f, k => {
    k.box(P, BLACK, .68, .74, .06, .56, .16, .57, { cut: .02 });
    X.forEach((x, i) => { k.box(S, COPPER, .08, .16, .03, x, .62, .615); k.tube(R, [0xb0261c, 0xe9e9e2, 0x2a5fa8][i], .036, [[x, .42, .63], [x, .3, .66], [x, .12, .62], [x, .02, .5]]); if (i) { k.box(P, COPPER, .09, .2, .03, x, .39, .635); k.rod(P, 0xcfd6d9, .06, .07, x, .56, .675, 'z', { seg: 6 }); } });
    h.plant.signs.text(k, 'R   S   T', .6, .1, .56, .835, .604, 0, { fg: '#fff', weight: 900, px: 220 });
  });
  return {
    secs: .2, box: h.box(f, .58, .54, .72, .8, .9, .5), seat, burn: .85, wall: h.wall(f, .45, 1.1, .585, 1.7, 2),
    show(p, dt, time, run) { bolt.to(f, X[0] - .02 * p.t, .56 - .03 * p.t, .635 + .1 * p.t, { rz: .5 * p.t, rx: -.35 * p.t }); if (p.t === 1 && run && every(dt, .3)) h.dust.spark(seat, SPARK.blue, 8, 2.2); },
  };
}

/** 계측기 통신선. 뽑으면 바닥으로 늘어진다. */
function meter(h, m) {
  const f = m.meter ? put(m.meter[0], 0, m.meter[1], { ry: m.screen.ry }).clone() : m.base.clone().multiply(put(-.17, -.13, .56)), plug = h.plugs.one(), [on, off] = h.lines.map(l => l.one());
  h.draw(f, k => { k.box(P, BLACK, .24, .2, .16, .02, .26, .07, { cut: .02 }); k.box(G, COMM, .05, .05, .01, -.04, .35, .155); k.box(P, BLACK, .2, .09, .14, .27, 1.0, .04, { cut: .015 }); });
  plug.tint(.12, .62, .95);
  return {
    secs: .3, box: h.box(f, .3, .66, .12, .72, .92, .6), reach: m.w ? 0 : 24,
    show(p) {
      const t = smooth(0, 1, p.t); plug.to(f, mix(.27, .56, t), mix(1.02, .1, t * t), mix(.04, .36, t), { rz: 1.45 * t, ry: -.5 * t });
      (p.t < .15 ? on : off).to(f, 0, 0, 0); (p.t < .15 ? off : on).hide();
    },
  };
}

/** 프레스: 받침대의 통나무가 금형 사이로 날아가 낀다. */
function log(h, m) {
  const f = m.base, [x, z] = SPOT[m.kind].rack, seat = h.point(f, 0, 1.7, 1.05);
  h.draw(f, k => { for (const s of [-.55, .55]) { for (const d of [-1, 1]) k.span(R, WOOD, .09, [x + s, 0, z + d * .34], [x + s, .84, z - d * .32]); k.span(R, WOOD, .06, [x + s, .2, z - .26], [x + s, .2, z + .26]); } k.span(R, WOOD, .06, [x - .6, .42, z], [x + .6, .42, z]); });
  h.block(f, x, z, 1.6, .7, 1.05);
  const wood = h.single(m, k => {
    k.rod(R, 0x74502f, .21, 1.7, 0, 0, 0, 'x', { seg: 14 }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .2; k.box(R, i % 2 ? 0x5a3c22 : 0x86603a, 1.5 - i % 3 * .22, .022, .05, (i % 3 - 1) * .08, Math.sin(a) * .205 - .011, Math.cos(a) * .205, { rx: Math.PI / 2 - a }); }
    [[.185, 0xe3bf8a], [.145, 0xc79a5f], [.125, 0xe3bf8a], [.085, 0xc79a5f], [.065, 0xe3bf8a], [.025, 0xa87a45]].forEach(([r, c], i) => k.rod(R, c, r, 1.702 + i * .004, 0, 0, 0, 'x', { seg: 18 })); k.span(R, 0x74502f, .08, [.35, .12, .05], [.45, .34, .16], true);
  }, R);
  return {
    secs: .75, box: h.box(f, x, .83, z, 1.95, .72, .75), away: h.box(f, 0, 1.68, .45, 2, .8, .9), seat,
    show(p, dt, time, run) {
      const t = p.t, shake = t === 1 && run && !calm.matches ? 1 : 0;
      wood.position.set(mix(x, 0, smooth(0, .62, t)), mix(.82, 1.63, smooth(0, .85, t)) + Math.sin(Math.PI * t) * .7 + Math.sin(time * 47) * .007 * shake, mix(z, .4, smooth(.42, 1, t)) + Math.sin(time * 39) * .008 * shake); wood.rotation.set(5.6 * t, -.12 * t, .035 * t);
      if (t === 1 && run) { if (every(dt, .42)) h.dust.spark(seat, SPARK.hot, 6, 2.4); if (every(dt, .3)) h.dust.smoke(seat, { shade: .3, thick: .26, to: 1.1 }); }
    },
  };
}

/** 분쇄기: 선반의 쇳덩이가 투입구로 굴러떨어진다. */
function metal(h, m) {
  const f = m.base, [x, y] = SPOT[m.kind].shelf, iron = h.irons.one(), top = h.point(f, .8, 3.3, .2), seat = h.point(f, .8, 1.79, .85);
  h.draw(f, k => { k.box(P, DARK, .82, .06, .7, x, y, 0, { cut: .012 }); for (const z of [-.3, .3]) k.span(P, DARK, .06, [1.52, 2.3, z], [x + .3, y, z]); k.box(P, YEL, .84, .09, .03, x, y, .35); k.box(P, YEL, .03, .14, .7, x + .4, y + .04, 0); });
  return {
    secs: .8, box: h.box(f, x, 3.45, 0, .98, .98, .9), away: h.box(f, .8, 3.35, 0, 1.4, .9, 1.4), reach: 11, seat,
    show(p, dt, time, run) {
      const t = p.t, k = t === 1 && run && !calm.matches ? 1 : 0;
      iron.to(f, mix(x, .82, smooth(0, .7, t)) + Math.sin(time * 71) * .03 * k, mix(y + .45, 3.36, smooth(.55, 1, t)) + .5 * Math.sin(Math.PI * smooth(0, .9, t)) + Math.abs(Math.sin(time * 26)) * .05 * k, Math.sin(time * 57) * .025 * k, { rz: -4.4 * t, rx: .5 * t });
      if (t === 1 && run) { if (every(dt, .16)) h.dust.spark(top, SPARK.hot, 8, 3.4); if (every(dt, .3)) h.dust.spark(seat, SPARK.hot, 5, 2); if (every(dt, .35)) h.dust.smoke(top, { shade: .28, thick: .26 }); }
    },
  };
}

/** 사출 성형기: 지붕 공구통의 스패너가 구멍으로 떨어져 금형 사이에 낀다. */
function wrench(h, m) {
  const f = m.base, x = -.42, tool = h.tools.one(), seat = h.point(f, -1.03, 1.6, 1.05), bite = h.point(f, -1.03, 1.68, .3);
  h.draw(f, k => { k.rod(P, RED, .15, .26, x, 2.82, .5, 'y', { r2: .13 }); k.rod(P, WHITE, .152, .06, x, 2.86, .5); });
  return {
    secs: .7, box: h.box(f, x, 3.05, .5, .62, .86, .6), away: h.box(f, -1.0, 1.62, .3, .85, .8, 1.1), seat,
    show(p, dt, time, run) {
      const t = p.t, k = t === 1 && run && !calm.matches ? 1 : 0, fall = clamp((t - .42) / .58) ** 2, over = smooth(0, .42, t);
      tool.to(f, mix(x, -1.04, over), mix(3.02 + .42 * Math.sin(Math.PI * Math.min(.5, t / .84)), 1.62, fall) + Math.sin(time * 53) * .006 * k, mix(.5, .22, over), { rz: 1.62 * over - .08 * fall, rx: Math.sin(time * 9) * .05 * k });
      if (t === 1 && run) { if (every(dt, .35)) h.dust.spark(bite, SPARK.hot, 8, 2.6); if (every(dt, .35)) h.dust.smoke(seat, { shade: .3, thick: .26, to: 1 }); }
    },
  };
}
/** 사출 성형기의 안전문. 문은 machines.js가 움직이고, 여기서는 손잡이와 표시등만 맡는다. */
function door(h, m) {
  const f = m.base, lamp = h.bulbs.one(); lamp.to(f, -.3, 2.6, .82, { s: [.06, .06, .05] });
  return { secs: .7, box: h.box(f, -1.6, 1.6, .98, .52, 1.15, .42), away: h.box(f, -3.2, 1.6, .98, .52, 1.15, .42), show(p) { lamp.tint(...(p.on ? [2.2, .22, .1] : [.2, 1.4, .45])); } };
}
/** 사출 성형기의 콘덴서함. 퓨즈 하나를 뽑으면 함 위에 놓인다. */
function fuse(h, m) {
  const f = h.spot(m, 'cabinet'), X = [-.28, 0, .28], link = h.links.one(), lamp = h.bulbs.one(), seat = h.point(f, X[0], .56, .3);
  h.draw(f, k => {
    k.box(P, 0xaab5b9, 1, 1.02, .4, 0, .02, 0, { cut: .03 }); k.box(P, BLACK, .88, .66, .02, 0, .2, .195); h.plant.signs.text(k, '콘덴서함', .6, .13, -.1, .945, .212, 0, { weight: 900, px: 220 });
    X.forEach((x, i) => { for (const y of [.27, .69]) k.box(S, COPPER, .13, .07, .08, x, y, .23); if (i) { k.rod(P, 0xf4efe0, .075, .32, x, .53, .27); for (const y of [.33, .73]) k.rod(P, COPPER, .08, .1, x, y, .27); } });
  });
  h.block(f, 0, 0, 1, .4, 1.05); lamp.to(f, .37, .945, .205, { s: [.045, .045, .04] }); let was = 0;
  return {
    secs: .45, box: h.box(f, 0, .62, .1, 1.12, 1.16, .6),
    show(p) {
      const t = smooth(0, 1, p.t); link.to(f, mix(X[0], -.12, t), mix(.53, 1.12, t) + .1 * Math.sin(Math.PI * t), mix(.27, .04, t) + .3 * Math.sin(Math.PI * t), { rz: 1.571 * t });
      lamp.tint(...(p.on ? [2.2, .22, .1] : [.2, 1.4, .45])); if (p.t > 0 && !was && p.on) h.dust.spark(seat, SPARK.blue, 8, 2); was = p.t;
    },
  };
}

/** 원료 건조기: 걸려 있던 비닐이 열풍기 바람구멍에 달라붙어 펄럭인다. */
function cover(h, m) {
  const f = m.base, [x, z] = SPOT[m.kind].rack, home = [x, .98, z + .04], end = [1.5, .72, .74], seat = h.point(f, 1.5, .9, .85), N = 12;
  h.draw(f, k => { for (const s of [-.62, .62]) { k.rod(S, 0xb9c1c5, .025, 1.55, x + s, .78, z); k.box(P, DARK, .08, .04, .5, x + s, 0, z); } k.rod(S, 0xb9c1c5, .025, 1.3, x, 1.54, z, 'x'); });
  h.block(f, x, z, 1.3, .4, 1.5);
  const g = new THREE.PlaneGeometry(1.08, 1.1, N, N), at = g.attributes.position, flat = at.array.slice();
  const sheet = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x86c8ff, transparent: true, opacity: .7, roughness: .22, metalness: .1, side: THREE.DoubleSide, depthWrite: false })); sheet.castShadow = true; m.group.add(sheet); h.sheet = sheet;
  return {
    secs: .9, box: h.box(f, x, .98, z, 1.35, 1.3, .6), away: h.box(f, 1.5, .74, .78, 1.3, 1.3, .6), seat, burn: 1.1, wall: h.wall(f, 1.5, 1, .66, 1.5, 1.9),
    show(p, dt, time, run) {
      const t = smooth(0, 1, p.t), blow = calm.matches ? 0 : run ? 1 : .12;
      sheet.position.set(mix(home[0], end[0], t), mix(home[1], end[1], t) + Math.sin(Math.PI * t) * 1.1, mix(home[2], end[2], t) + Math.sin(Math.PI * t) * .9); sheet.rotation.set(Math.sin(Math.PI * t) * -1.1, Math.sin(Math.PI * t) * 2, Math.sin(Math.PI * t) * .8);
      for (let i = 0; i < at.count; i++) {      // 걸려 있을 때는 주름지고, 붙으면 가운데는 빨려 들고 가장자리만 펄럭인다
        const u = flat[i * 3], v = flat[i * 3 + 1], r = Math.hypot(u, v), hang = Math.sin(u * 13) * .035 * (.55 - v), flap = smooth(.36, .75, r) * (.09 + .1 * Math.sin(time * 23 + u * 7 + v * 9) * blow) - .06 * (1 - smooth(0, .4, r)) + Math.sin(Math.atan2(v, u) * 9) * .018 * smooth(.1, .5, r);
        at.array[i * 3 + 2] = mix(hang, flap, t);
      }
      at.needsUpdate = true; g.computeVertexNormals();
      if (p.t === 1 && run && every(dt, .5)) h.dust.smoke(seat, { shade: .42, thick: .2, size: .3, to: 1 });
    },
  };
}

/** 천장 크레인: 바닥의 아주 큰 쇳덩이를 매단다. 차단기가 떨어지는 순간 줄이 끊어져 짐이 바닥에 떨어진다. 크레인과 줄은 machines.js가 움직인다. */
function weight(h, m) {
  const [x, z] = m.spot, FALL = .6, seat = new THREE.Vector3(x, 1.3, z), roof = new THREE.Vector3(x, 8.3, z), k = new Kit(), B = 0x59646b, crack = new Kit(-9); let cut = 0, lean = 0;
  h.draw(m.base, q => { for (const s of [-1, 1]) { q.box(P, YEL, 1.9, .014, .09, x, 0, z + s * .85); q.box(P, YEL, .09, .014, 1.7, x + s * .9, 0, z); } });
  k.box(P, B, 1.5, 1.05, 1.3, 0, .06, 0, { cut: .08 }); k.box(P, YEL, 1.52, .16, 1.32, 0, .16, 0); for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) k.box(P, BLACK, .11, .17, .01, i * .2, .155, s * .662, { rz: -.55 });
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.span(P, 0x2c3337, .05, [a * .6, 1.08, b * .5], [a * .03, 1.7, b * .03], true); k.geo(P, 0xc5cccf, new THREE.TorusGeometry(.12, .035, 8, 20), 0, 1.76, 0);
  for (const s of [-1, 1]) h.plant.signs.text(k, '9,000 kg', 1.2, .4, 0, .74, s * .656, s > 0 ? 0 : Math.PI, { fg: '#ffd23c', weight: 900, px: 220 });
  const o = k.build(); h.scene.add(o); o.position.set(x, 0, z); h.block(m.base, x, z, 1.5, 1.3, 1.2);
  for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283 + i % 3 * .16, far = 1.15 + i * 7 % 5 * .24, turn = a + (i % 2 ? .3 : -.26); crack.span(R, 0x23282b, .034, [x + Math.cos(a) * .4, .004, z + Math.sin(a) * .4], [x + Math.cos(a) * far, .004, z + Math.sin(a) * far]); crack.span(R, 0x23282b, .022, [x + Math.cos(a) * far, .004, z + Math.sin(a) * far], [x + Math.cos(turn) * far * 1.42, .004, z + Math.sin(turn) * far * 1.42]); }
  const cracks = new THREE.Mesh(crack.geometry(R), R); cracks.visible = false; h.scene.add(cracks);      // 떨어진 자리의 갈라진 바닥
  /** 쿵. 흙먼지가 둥글게 퍼진다. */
  const thump = () => {
    for (let i = 0; i < 64; i++) { const a = i * 2.4, v = rnd(2.4, 6.4); h.dust.smoke({ x: x + Math.cos(a) * .8, y: .2, z: z + Math.sin(a) * .8 }, { shade: rnd(.3, .52), thick: .85, size: .6, to: rnd(2, 3.4), up: .5, life: 3, warm: true, go: { x: Math.cos(a) * v, y: rnd(.2, 2.4), z: Math.sin(a) * v } }); }
    for (const s of [-.7, .7]) h.dust.spark(new THREE.Vector3(x + s, .15, z + .6), SPARK.hot, 22, 5);
  };
  return {
    secs: 2.6, box: h.box(m.base, x, .85, z, 1.8, 1.9, 1.6), away: h.box(m.base, x, 2.7, z, 1.9, 2.4, 1.7), reach: 24, seat, burn: 1.35,
    show(p, dt, time, run) {
      const fell = p.on && h.tripped(m), was = cut;
      if (fell) { cut = cut ? cut + dt : p.old ? 9 : .001; if (was < .001 && !p.old) h.dust.spark(new THREE.Vector3(m.hook.x, 6.6, m.hook.z), SPARK.hot, 26, 4); if (was < FALL && cut >= FALL && !p.old) thump(); }
      else if (cut) { cut = 0; p.t = p.on ? 0 : Math.min(p.t, .5); }            // 짐을 내려놓으면 줄도 처음으로. 짐을 둔 채 전원만 켜면 다시 들어 올린다
      p.old = false; p.down = cut > 0; m.play.snap = cut; m.play.weight = p.t; lean = cut ? smooth(FALL - .02, FALL + .14, cut) : Math.max(0, lean - dt * 2.5); cracks.visible = lean > 0;
      const held = p.t > .5, k = p.t === 1 && run && !cut && !calm.matches ? 1 : 0, bounce = cut > FALL ? Math.abs(Math.sin((cut - FALL) * 9)) * .2 * Math.exp((FALL - cut) * 5) : 0;
      o.position.set(held ? m.hook.x : x, (held ? Math.max(0, m.hook.y - 1.78) : 0) + bounce - .02 * lean, held ? m.hook.z : z); o.rotation.set(Math.sin(time * 2.1) * .018 * k - .05 * lean, Math.sin(time * 1.3) * .05 * k + .2 * lean, Math.sin(time * 1.7) * .018 * k + .1 * lean);
      // 연기는 짐에서 난다. 천장의 감아올리는 기계에서만 나면 바닥에 선 사람에게는 보이지 않는다
      seat.set(m.hook.x, held ? Math.max(1.3, m.hook.y - .1) : 1.3, m.hook.z); roof.set(m.hook.x, 8.3, m.hook.z); p.seats = every(dt, .3) ? [seat, roof] : [seat];
      if (p.t === 1 && run && !cut) { if (every(dt, .3)) h.dust.spark(new THREE.Vector3(m.hook.x + rnd(-.3, .3), m.hook.y + .4, m.hook.z), SPARK.hot, 12, 2.8); if (every(dt, .22)) h.dust.smoke(seat, { shade: .2, thick: .4, size: .4, to: 1.8 }); }
    },
  };
}

/** 천장 조명: 전등 하나가 깨져 꺼지고, 바닥에 유리가 흩어진다. 깜박임은 machines.js가 맡는다. */
function lamp(h, m) {
  const [x, y, z] = m.frail, k = new Kit(-9), seat = new THREE.Vector3(x, y - .1, z); let was = 0;
  for (let i = 0; i < 26; i++) { const a = i * 2.4, d = .16 * Math.sqrt(i) * 1.5; k.box(R, i % 3 ? 0xdfeef2 : 0xb7d4de, .06 + i % 5 * .025, .012, .05 + i % 4 * .03, x + Math.cos(a) * d, .012, z + Math.sin(a) * d, { ry: a * 3, rz: .2 }); }
  const bits = new THREE.Mesh(k.geometry(R), R); bits.visible = false; h.scene.add(bits);
  return {
    secs: .3, box: h.box(m.base, x, y + .1, z, 1.5, 1.2, 1.5), reach: 20, seat,
    show(p, dt, time, run) {
      bits.visible = p.t === 1; if (p.t > 0 && !was && p.on) { h.dust.spark(seat, SPARK.blue, 22, 3.4); h.dust.spark(seat, SPARK.hot, 18, 2.6); } was = p.t;
      if (p.t === 1 && run && every(dt, .9)) h.dust.spark(seat, SPARK.hot, 9, 1.6);
    },
  };
}

/** 분전반: 멀티탭 하나에 난로 세 대. 꽂으면 난로와 멀티탭이 벌겋게 달아오른다. */
function heaters(h, m) {
  const f = m.base, [tx, tz] = SPOT[m.kind].tap, X = [-.8, -.14, .52], seat = h.point(f, tx, .12, tz), plug = h.plugs.one(), lead = h.leads.one(), bars = [], tap = h.bulbs.one();
  h.draw(f, k => {
    X.forEach((x, i) => {
      const z = 1.32 + i % 2 * .1; k.box(P, WHITE, .58, .48, .14, x, .07, z, { cut: .03 }); k.box(P, BLACK, .5, .36, .02, x, .13, z + .065); k.box(P, DARK, .62, .06, .26, x, .01, z, { cut: .01 });
      for (let j = 0; j < 7; j++) k.box(S, 0xb9c1c5, .008, .35, .008, x - .21 + j * .07, .135, z + .1); for (let j = 0; j < 3; j++) { const b = h.bars.one(); b.to(f, x, .2 + j * .11, z + .085); bars.push(b); }
      k.tube(R, BLACK, .014, [[x + .2, .1, z - .08], [x + .3, .02, z - .3], [mix(x, tx, .6), .02, 1.02 - i * .05], [tx - .16 + i * .12, .06, tz]]);
    });
    k.box(P, WHITE, .56, .08, .17, tx, .01, tz, { cut: .015 }); for (let i = 0; i < 4; i++) k.rod(P, BLACK, .04, .01, tx - .2 + i * .13, .092, tz); k.tube(R, 0xe9e9e2, .02, [[tx + .2, .05, tz - .08], [tx + .24, .03, tz - .28], [1.2, .03, .74], [1.1, .05, .56]]);
    k.box(P, WHITE, .2, .26, .06, 1.15, .42, .06, { cut: .015 }); k.box(P, BLACK, .1, .1, .01, 1.15, .5, .092);
  });
  plug.tint(.95, .95, .92); let hot = -1;
  return {
    secs: .45, box: h.box(f, .16, .36, 1.32, 2.56, .8, .7), seat, burn: 1,
    show(p, dt, time, run) {
      const t = smooth(0, 1, p.t); plug.to(f, mix(1.12, 1.15, t), mix(.07, .56, t), mix(.56, .2, t), { rx: mix(1.5, 1.57, t), rz: mix(.4, 0, t) }); if (p.t > .7) lead.to(f, 1.15, 0, 0); else lead.hide();
      hot = clamp((hot < 0 ? 0 : hot) + dt * (p.t === 1 && run ? .9 : -.5)); const w = calm.matches ? 1 : 1 + .07 * Math.sin(time * 9);
      for (const b of bars) b.tint(mix(.05, 2.3, hot) * w, mix(.045, .62, hot * hot) * w, mix(.045, .12, hot)); tap.to(f, tx + .23, .1, tz, { rx: -Math.PI / 2, s: [.035, .035, .03] }); tap.tint(mix(.12, 2.4, hot) * w, mix(.03, .3, hot), .04);
      if (hot > .8 && run) { if (every(dt, .35)) h.dust.smoke(seat, { shade: .34, thick: .24, size: .2, to: .9 }); if (every(dt, .1)) for (const x of X) h.dust.add(h.point(f, x, .32, 1.55), { life: .3, size: 1.2, to: 1.2, r: 1, g: .22, b: .03, thick: .1 }); if (every(dt, .8)) h.dust.spark(seat, SPARK.hot, 4, 1.4); }
      p.always = hot > 0;                          // 뽑은 뒤에도 식는 동안은 그린다
    },
  };
}

/** 일감. 사고가 아니라 정상 작업이다. 평소에는 자루가 두 개뿐이고, 일을 늘리면 높이 쌓인다. */
function busy(h, m) {
  const f = h.spot(m, 'work'), sacks = Array.from({ length: LAYERS * 4 }, (_, i) => ({ one: h.sacks.one(), x: (i & 1 ? .29 : -.29) + rnd(-.02, .02), y: .14 + (i >> 2) * .195, z: (i & 2 ? -.23 : .23) + rnd(-.02, .02), ry: rnd(-.08, .08) }));
  h.draw(f, k => { for (let i = -2; i <= 2; i++) k.box(R, 0xb08d5c, 1.2, .025, .17, 0, .115, i * .22); for (const x of [-.5, 0, .5]) k.box(R, 0x97784c, .1, .115, 1.04, x, 0, 0); });
  h.block(f, 0, 0, 1.2, 1.04, .95);
  return {
    secs: 1.4, fine: true, reach: m.w ? 0 : 24, box: h.box(f, 0, .5, 0, 1.3, 1.05, 1.15),
    show(p) { sacks.forEach((s, i) => { const u = i < 2 ? 1 : clamp(p.t * (sacks.length + 3) / 4 - (i - 2) / 4); if (u) s.one.to(f, s.x, s.y + (1 - u) ** 2 * 1.1, s.z, { ry: s.ry, s: smooth(0, .3, u) }); else s.one.hide(); }); },
  };
}
