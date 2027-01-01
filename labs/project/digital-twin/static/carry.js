// 들고 던지기. 선반의 상자와 바닥의 드럼통을 들고, 걷고, 던진다. 날아가 튀고 구르다 멈추고, 설비에 세게 맞으면 끼인다.
// 물건의 자리는 보는 사람마다 따로다. 설비에 끼인 것만 서버가 알려 줘서(props의 thrown) 모두에게 보인다.
// 멈춰 있는 것은 계산하지 않는다. 움직이는 몇 개만 1초를 120번으로 나눠, 꼭짓점이 어디에 닿았는지 보고 튕긴다.
import * as THREE from 'three';
import { INDOOR, Kit, MAT, calm, clamp, mix, smooth } from './kit.js';
import { HALL, groundAt, isInside } from './world.js';

const STEP = 1 / 120, FALL = 9.8, SPEED = [13, 20];  // 던지는 빠르기(초속 m). 멀고 높은 설비를 보고 있으면 거기 닿을 만큼 세게
const HARD = 3;                                      // 이보다 빨리 맞으면 '세게 맞았다'
const REACH = 6.5, LOW = .25;                        // 손이 닿는 거리, 던지는 손은 눈보다 이만큼 낮다(m)
const KEY = 'thrown', NAME = { crate: '상자', drum: '드럼통' };
/** 끼이는 자리. 설비를 마주 본 사람 기준으로 at은 [오른쪽, 높이, 앞], fit은 들어갈 수 있는 크기(넘으면 찌그러진다), out은 빠질 때 튀어나오는 빠르기.
    like는 machines.js가 이미 아는 사고다. 그 사고처럼 금형이 막히고 칼날이 덜컥거린다. */
const SLOT = {
  프레스: { at: [0, 1.62, .42], fit: [1.15, .39, .95], lean: [0, .1, .03], out: 4.6, like: 'log' },
  분쇄기: { at: [.8, 3.45, .05], fit: [1.1, .95, 1.1], lean: [.3, .4, .28], out: 3.9, like: 'metal' },
  '사출 성형기': { at: [-1.04, 1.58, .66], fit: [.56, .76, .92], lean: [.05, 0, .06], out: 4.6, like: 'wrench' },
  '원료 건조기': { at: [1.5, .78, .98], fit: [.92, .92, .66], lean: [.22, .3, .14], out: 4.6 },
  '천장 크레인': { at: [.2, .72, 0], fit: [.85, .85, .85], lean: [.35, .5, .4], out: 1.5 },      // 갈고리에 걸려 함께 다닌다
};
const LAMPS = [-10, 0, 10].flatMap(x => [-24, -16, -8, 0, 8, 16, 24].map(z => [x, 8.6, z]));

const V = new THREE.Vector3(), W = new THREE.Vector3(), R = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), M = new THREE.Matrix4(), S = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
const rnd = (a, b) => a + Math.random() * (b - a);
const nowhere = s => { s.y0 = s.y1 = -99; };

/** 바닥에 가까울수록 어둡게. kit.js가 고정된 부품에 하는 것을, 움직이는 것은 그릴 때마다 한다. */
function shaded(mat) {
  const m = mat.clone();
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
    vColor.xyz *= mix(.72, 1., clamp((modelMatrix * instanceMatrix * vec4(position, 1.)).y / 1.1, 0., 1.));`); };
  INDOOR.push(m); return m;
}

export class Carry {
  constructor(scene, plant, world, on) {
    this.plant = plant; this.solid = world.solid; this.on = on; this.time = 0; this.left = 0; this.fresh = true;
    this.hand = null; this.moving = new Set(); this.jams = new Map(); this.away = new Set();      // 손에 든 것, 움직이는 것, 설비에 끼인 것, 제자리를 떠난 것
    this.stuckable = plant.list.filter(m => SLOT[m.kind]);
    // 끝의 몇 개는 여분이다. 남이 던져 끼인 것을 보여 줄 때 쓴다
    const spare = this.stuckable.map(m => ({ kind: 'crate', color: 0xc49a68, w: .82, h: .7, d: .82, x: 0, y: -50, z: 0, ry: 0, spare: m.id }));
    this.list = [...world.loose, ...spare].map((o, i) => this._body(o, i));
    this._draw(scene, 'crate', [[shaded(MAT.rough), (k, m) => k.box(m, 0xffffff, 1, 1, 1, 0, -.5, 0, { cut: .02 }), true]]);
    this._draw(scene, 'drum', [
      [shaded(MAT.paint), (k, m) => k.rod(m, 0xffffff, .3, .88, 0, 0, 0, 'y', { seg: 24 }), true],
      [shaded(MAT.steel), (k, m) => { for (const y of [-.42, -.14, .16, .43]) k.rod(m, 0x7f9aac, .31, .03, 0, y, 0, 'y', { seg: 24 }); }, false],
    ]);
    this.frame = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffd23c, toneMapped: false, fog: false }), 24);      // 가리키는 것을 감싸는 틀
    this.frame.frustumCulled = false; this.frame.visible = false; scene.add(this.frame);
    for (const b of this.list) this._place(b);
  }

  // ── 만들기 ──
  _body(o, i) {
    const { w, h, d } = o, x = w / 2, y = h / 2, z = d / 2, touch = [];
    if (o.kind === 'drum') for (const level of [-y, 0, y]) for (let n = 0; n < 12; n++) touch.push(new THREE.Vector3(Math.cos(n * Math.PI / 6) * x, level, Math.sin(n * Math.PI / 6) * x));
    else for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const c of [-1, 0, 1]) if (a || b || c) touch.push(new THREE.Vector3(a * x, b * y, c * z));
    // spin에 곱하면 돌리기 쉬운 정도가 된다(무게는 모두 1로 본다)
    const ease = o.kind === 'drum' ? new THREE.Vector3(12 / (3 * x * x + h * h), 2 / (x * x), 12 / (3 * x * x + h * h)) : new THREE.Vector3(12 / (h * h + d * d), 12 / (w * w + d * d), 12 / (w * w + h * h));
    const b = {
      ...o, i, touch, ease, size: new THREE.Vector3(w, h, d), heavy: clamp(w * h * d, .15, 1), state: 'rest',
      p: new THREE.Vector3(o.x, o.y + y, o.z), q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), o.ry), v: new THREE.Vector3(), spin: new THREE.Vector3(),
      fit: new THREE.Vector3(1, 1, 1), scale: 1, solid: { x0: 0, x1: 0, z0: 0, z1: 0, y0: -99, y1: -99 },
    };
    b.home = [b.p.clone(), b.q.clone()]; b.solid.b = b; this.solid.push(b.solid); this._bounds(b); if (o.spare) nowhere(b.solid);
    return b;
  }
  /** 같은 모양을 한 번에 그린다. */
  _draw(scene, kind, parts) {
    const mine = this.list.filter(b => b.kind === kind), c = new THREE.Color();
    const meshes = parts.map(([mat, make, tint]) => {
      const k = new Kit(-9); make(k, mat); const o = new THREE.InstancedMesh(k.geometry(mat), mat, mine.length);
      o.frustumCulled = false; o.castShadow = o.receiveShadow = true; for (const [n, b] of mine.entries()) o.setColorAt(n, c.set(tint ? b.color : 0xffffff)); scene.add(o); return o;
    });
    mine.forEach((b, n) => { b.n = n; b.meshes = meshes; });
  }
  _place(b) {
    S.copy(b.fit).multiplyScalar(b.scale); if (b.kind === 'crate') S.multiply(b.size); M.compose(b.p, b.q, S);
    for (const o of b.meshes) { o.setMatrixAt(b.n, M); o.instanceMatrix.needsUpdate = true; }
  }
  /** 지금 자세를 감싸는 상자. 걷는 사람과 다른 물건이 여기에 부딪힌다. */
  _bounds(b) {
    const s = b.solid; s.x0 = s.y0 = s.z0 = Infinity; s.x1 = s.y1 = s.z1 = -Infinity;
    for (const t of b.touch) { V.copy(t).applyQuaternion(b.q).add(b.p); s.x0 = Math.min(s.x0, V.x); s.x1 = Math.max(s.x1, V.x); s.y0 = Math.min(s.y0, V.y); s.y1 = Math.max(s.y1, V.y); s.z0 = Math.min(s.z0, V.z); s.z1 = Math.max(s.z1, V.z); }
  }

  // ── main.js가 부르는 것 ──
  get holding() { return !!this.hand; }

  /** 광선에 걸린 가장 가까운 것: 들 수 있는 것, 또는 설비에 끼인 것. */
  at(raycaster, far = 9) {
    const ray = raycaster.ray, inside = isInside(ray.origin); let best = null, near = Infinity;
    const meet = (b, most, own) => {
      const { x0, x1, y0, y1, z0, z1 } = b.shy ?? b.solid; box.min.set(x0, y0, z0); box.max.set(x1, y1, z1); if (b.state === 'jam') this._jamBox(b);
      if (!ray.intersectBox(box, V)) return; const d = V.distanceTo(ray.origin); if (d > most || d >= near) return;
      for (const m of this.plant.list) if (m.w && m !== own && ray.intersectBox(m.box, W) && W.distanceTo(ray.origin) < d - .3) return;      // 설비 뒤에 있다
      best = b; near = d;
    };
    if (!this.hand) for (const b of this.list) if (b.state === 'rest' && b.p.y > -40 && isInside(b.p) === inside) meet(b, Math.min(far, REACH));
    for (const j of this.jams.values()) if (j.t === 1) meet(j.b, Math.max(far, j.m.w ? 0 : 20), j.m);
    if (!best) return null;
    return best.state === 'jam' ? { id: best.jam.m.id, key: KEY, label: '끼인 물건 빼기', distance: near } : { pick: best.i, label: `${NAME[best.kind]} 들기`, distance: near };
  }
  light(hit) { this.lit = hit?.pick !== undefined ? this.list[hit.pick] : hit?.key === KEY ? this.jams.get(hit.id)?.b ?? null : null; }

  take(hit) {
    const b = this.list[hit?.pick]; if (!b || this.hand || b.state !== 'rest') return;
    this._above(b); this.moving.delete(b); nowhere(b.solid); b.shy = null; b.state = 'held'; b.t = 0; b.from = [b.p.clone(), b.q.clone()]; this.hand = b; this.away.add(b); this.sway = new THREE.Vector2(); this.walk = 0; this.seen = null;
  }
  /** 보는 쪽으로 던진다. 설비를 보고 있으면 거기에 닿게 조금 위로 던진다. */
  throw(eye, dir) {
    const b = this.hand; if (!b) return; const d = dir.clone().normalize(), [far, goal] = this._aim(eye, d), from = eye.clone().setY(eye.y - LOW), flat = Math.hypot(d.x, d.z), x = flat * far, y = d.y * far + LOW;
    const speed = far ? clamp(Math.sqrt(FALL * (y + Math.hypot(x, y))) * 1.06, ...SPEED) : SPEED[0], vv = speed * speed, k = vv * vv - FALL * (FALL * x * x + 2 * y * vv);
    // 설비를 보고 있으면 거기까지의 거리와 높이로 던질 각도를 구한다. 낮게 가는 쪽을 고른다
    if (x > 1 && k > 0) { const up = Math.atan2(vv - Math.sqrt(k), FALL * x); d.set(d.x / flat * Math.cos(up), Math.sin(up), d.z / flat * Math.cos(up)); }
    else if (!far) d.setY(d.y + .1).normalize();
    this._release(b, from, d, .7); b.v.copy(d).multiplyScalar(speed); b.tame = false; b.hit = new Set(); b.goal = goal;
    b.spin.set(rnd(-1, 1), rnd(-1.5, 1.5), rnd(-1, 1)).addScaledVector(W.set(d.z, 0, -d.x), rnd(3, 5.5));      // 앞으로 구르며 난다
  }
  drop() {
    const b = this.hand; if (!b) return; const eye = this.eye, d = this.look.clone().setY(0).normalize();
    this._release(b, V.copy(eye).setY(eye.y - .75), d, 1.15); b.v.copy(d).multiplyScalar(.6); b.spin.set(0, rnd(-.3, .3), 0); b.q.setFromAxisAngle(W.set(0, 1, 0), Math.atan2(d.x, d.z)); b.tame = true;
  }

  touched(controls) {
    const on = new Set(controls.filter(c => c.props?.includes(KEY)).map(c => c.id));
    for (const m of this.stuckable) {
      const j = this.jams.get(m.id);
      if (on.has(m.id)) { if (!j) this._guest(m); else if (j.wait) { j.wait = false; j.sure = this.time + .8; } }
      else if (j && !j.wait && this.time > j.sure) this._eject(j);      // 서버가 받기 전에 떠난 소식이 늦게 올 수 있다. 잠깐은 믿지 않는다
    }
    this.fresh = false;
  }

  update(dt, time, eye, camera) {
    this.time += dt; this.eye = this.eye?.copy(eye) ?? eye.clone(); this.look = camera.getWorldDirection(this.look ?? new THREE.Vector3());
    if (this.hand) this._hold(this.hand, dt, camera);
    if (this.moving.size) {
      this.left = Math.min(this.left + dt, .1); while (this.left >= STEP) { this.left -= STEP; for (const b of [...this.moving].sort((a, c) => a.p.y - c.p.y)) if (b.state === 'fly') this._step(b); }      // 아래 것부터. 쌓인 것이 차례로 내려앉는다
      for (const b of this.moving) { b.scale = Math.min(1, b.scale + dt * 3.2); b.fit.lerp(ONE, 1 - Math.exp(-dt * 9)); this._place(b); if (b.state === 'rest' && b.scale === 1 && b.fit.distanceTo(ONE) < .01) { b.fit.copy(ONE); this._place(b); this.moving.delete(b); } }
    }
    for (const j of this.jams.values()) this._stick(j, dt, time);
    if ((this.tidy = (this.tidy ?? 0) + dt) > 1) { this.tidy = 0; for (const b of this.away) this._lost(b); }
    this._frame();
  }

  // ── 손에 들기 ──
  /** 화면 아래 가운데에 든다. 양옆은 설명판과 목록이 있다. 큰 것은 작게 보여서 앞을 가리지 않는다. 걷거나 고개를 돌리면 조금 늦게 따라온다. */
  _hold(b, dt, camera) {
    b.t = Math.min(1, b.t + dt / .3); const tall = camera.aspect < 1, big = Math.max(b.w, b.h, b.d), size = (.23 + .12 * big) / big;
    if (this.seen) {
      const { p, d } = this.seen, turn = Math.atan2(d.x * this.look.z - d.z * this.look.x, d.x * this.look.x + d.z * this.look.z), nod = this.look.y - d.y, k = calm.matches ? 0 : 1 - Math.exp(-dt * 7);
      this.walk += Math.min(p.distanceTo(this.eye), .5) * 2.1; this.sway.x = mix(this.sway.x, clamp(-turn / Math.max(dt, .008) * .05, -.16, .16), k); this.sway.y = mix(this.sway.y, clamp(-nod / Math.max(dt, .008) * .05, -.12, .12), k);
      p.copy(this.eye); d.copy(this.look);
    } else this.seen = { p: this.eye.clone(), d: this.look.clone() };
    const step = calm.matches ? 0 : mix(.012, .03, b.heavy);
    V.set(tall ? 0 : .05, tall ? -.36 : -.55, .5).unproject(camera).sub(this.eye).normalize().multiplyScalar(1.3).add(this.eye);
    V.add(W.set(this.sway.x * b.heavy + Math.cos(this.walk) * step * .6, this.sway.y * b.heavy - Math.abs(Math.sin(this.walk)) * step, 0).applyQuaternion(camera.getWorldQuaternion(Q)));
    Q.multiply(new THREE.Quaternion().setFromEuler(E.set(.2 + this.sway.y, -.55 + this.sway.x, .04)));
    const u = smooth(0, 1, b.t); b.p.lerpVectors(b.from[0], V, u); b.q.slerpQuaternions(b.from[1], Q, u); b.scale = mix(1, size, u); this._place(b);
  }
  /** 손을 떠난다. from에서 dir 쪽으로 ahead만큼 앞에 놓되, 벽 속이나 설비 속에서 시작하지 않게 한다. */
  _release(b, from, dir, ahead) {
    this.hand = null; const half = Math.min(b.w, b.d) / 2; let far = ahead;
    ray.set(from, dir); for (const s of this.solid) { if (s.b === b || s.y1 < -50) continue; box.min.set(s.x0, s.y0, s.z0); box.max.set(s.x1, s.y1, s.z1); if (ray.intersectBox(box, W)) far = Math.min(far, W.distanceTo(from) - half); }
    b.p.copy(from).addScaledVector(dir, Math.max(-.2, far)); b.p.y = Math.max(b.p.y, groundAt(b.p.x, b.p.z, from.y) + b.h / 2 + .02); this._fly(b);
  }
  /** 보고 있는 설비와 거기까지의 거리. 없으면 0. */
  _aim(eye, dir) {
    ray.set(eye, dir); let near = 24, goal = null; const see = (at, m) => { const d = at.distanceTo(eye); if (d < near) { near = d; goal = m; } };
    for (const m of this.plant.list) if (m.box && m.id !== 2 && ray.intersectBox(m.box, W)) see(W, m);
    const lights = this.plant.byId.get(2);
    if (lights) for (const at of LAMPS) if (ray.distanceToPoint(W.set(...at)) < .8) see(W, lights);
    return [goal ? near : 0, goal];
  }

  // ── 날아가고, 튀고, 멈추기 ──
  _fly(b) { b.state = 'fly'; b.still = 0; b.age = 0; b.scale = Math.min(b.scale, 1); nowhere(b.solid); this.moving.add(b); this.away.add(b); }
  /** 받치던 것이 없어지면 위에 있던 것이 내려온다. */
  _above(b) {
    const s = b.solid; for (const o of this.list) { const t = o.solid; if (o !== b && o.state === 'rest' && Math.abs(t.y0 - s.y1) < .07 && t.x0 < s.x1 && t.x1 > s.x0 && t.z0 < s.z1 && t.z1 > s.z0) { this._above(o); this._fly(o); o.v.set(0, 0, 0); o.spin.set(0, 0, 0); o.tame = true; } }
  }

  _step(b) {
    const { p, q, v, spin } = b; b.age += STEP; v.y -= FALL * STEP; p.addScaledVector(v, STEP); spin.multiplyScalar(1 - .5 * STEP); turn(q, spin);
    if (v.y > 0 && isInside(p) && p.y > roofAt(p.x) - .5) { v.y *= -.25; p.y = roofAt(p.x) - .5; }
    if (!b.tame && this._struck(b)) return;
    // 1. 어디가 무엇에 닿았나
    const near = this._near(b), hits = [], push = [0, 0, 0, 0, 0, 0]; let low = Infinity;
    for (const t of b.touch) {
      const r = R.copy(t).applyQuaternion(q), x = p.x + r.x, y = p.y + r.y, z = p.z + r.z, g = groundAt(x, z, p.y - .4); low = Math.min(low, y);
      if (g > y) { b.goal = null; meet(2, g - y, r, null); }
      for (const s of near) {
        if (x <= s.x0 || x >= s.x1 || y <= s.y0 || y >= s.y1 || z <= s.z0 || z >= s.z1) continue;
        const deep = [x - s.x0, s.x1 - x, s.y1 - y, s.y0 > .3 && s.y0 !== groundAt(x, z, s.y0) ? y - s.y0 : 99, z - s.z0, s.z1 - z];      // 서쪽, 동쪽, 위, 아래, 북쪽, 남쪽 면까지. 바닥에 놓인 것은 아래로 못 나간다
        let f = 0, least = Infinity; for (let i = 0; i < 6; i++) { const far = deep[i] + (v.dot(FACE[i]) > .5 ? .06 : 0); if (far < least) { least = far; f = i; } }      // 가까운 면으로 내보낸다. 얇은 난간은 들어온 쪽을 고른다
        meet(f, deep[f], r, s);
      }
    }
    function meet(f, deep, r, s) { if (deep > push[f]) push[f] = deep; hits.push({ n: FACE[f], f, x: r.x, y: r.y, z: r.z, s }); }
    if (hits.length) {
      // 2. 다른 물건을 세게 치면 그것도 튕겨 나간다
      for (const { n, s } of hits) { const o = s?.b; if (o && o.state === 'rest' && -v.dot(n) > 2.2) { this._above(o); this._fly(o); o.v.copy(v).multiplyScalar(.5); o.v.y += 1; o.spin.set(rnd(-2, 2), rnd(-2, 2), rnd(-2, 2)); o.tame = true; v.multiplyScalar(.6); } }
      // 3. 닿은 곳마다 튕기는 힘과 비비는 힘을 준다
      const grip = b.kind === 'drum' ? .32 : .5;
      for (let turnNo = 0; turnNo < 4; turnNo++) for (const h of hits) {
        const r = R.set(h.x, h.y, h.z), at = V.crossVectors(spin, r).add(v), into = at.dot(h.n); if (into >= 0) continue;
        const j = -(1 + (turnNo === 0 && into < -1 ? .32 : 0)) * into / this._yield(b, r, h.n), slip = at.addScaledVector(h.n, -into), fast = slip.length();
        this._kick(b, r, h.n, j); if (fast > 1e-4) { const way = slip.divideScalar(-fast).clone(); this._kick(b, r, way, Math.min(grip * j, fast / this._yield(b, r, way))); }
      }
      push.forEach((deep, f) => { if (deep > .004) p.addScaledVector(FACE[f], (deep - .004) * .5); });      // 파묻힌 만큼 밀어낸다
      const calmer = b.age > 5 ? 6 : 0; spin.multiplyScalar(1 - ((b.kind === 'drum' ? .7 : 1.6) + calmer) * STEP); if (calmer) { v.x *= 1 - calmer * STEP; v.z *= 1 - calmer * STEP; }      // 오래 흔들리면 붙잡아 준다
    }
    // 4. 한동안 가만히 있으면 멈춘 것이다
    b.still = hits.length > 1 && v.lengthSq() < .03 && spin.lengthSq() < .12 ? b.still + STEP : 0;
    if (b.still > .25 || b.age > 14) this._rest(b);
    if (p.y < -30 || Math.abs(p.x) > 400 || Math.abs(p.z) > 400 || Number.isNaN(p.x)) this._home(b);
  }
  /** 이쪽으로 밀 때 얼마나 쉽게 밀리나. 가장자리일수록 돌아가 버려 쉽게 밀린다. */
  _yield(b, r, n) { const t = T1.crossVectors(r, n), c = T2.copy(t).applyQuaternion(Q.copy(b.q).invert()).multiply(b.ease).applyQuaternion(b.q); return 1 + c.dot(t); }
  _kick(b, r, n, j) { b.v.addScaledVector(n, j); b.spin.add(T2.crossVectors(r, n).applyQuaternion(Q.copy(b.q).invert()).multiply(b.ease).applyQuaternion(b.q).multiplyScalar(j)); }

  /** 부딪힐 수 있는 것들. */
  _near(b) {
    const reach = Math.max(b.w, b.h, b.d) * .87 + .05, { x, y, z } = b.p, out = [], far = s => x + reach < s.x0 || x - reach > s.x1 || z + reach < s.z0 || z - reach > s.z1 || y + reach < s.y0 || y - reach > s.y1;
    if (b.leaving && b.leaving.box.distanceToPoint(b.p) > 2.6) b.leaving = null;
    if (b.goal && b.age > 3) b.goal = null;
    // 보고 던진 것은 그 설비 앞의 단추나 전선에 걸리지 않고, 끼었다 빠지는 것도 그렇다. 벽과 다른 상자에는 부딪힌다
    for (const s of this.solid) if (!far(s) && s.b !== b && (s.b || !(b.leaving && s.y1 < 9) && !(b.goal && s.y1 < 2.1))) out.push(s);
    for (const o of this.moving) if (o !== b && o.state === 'fly' && o.p.y < y && o.v.lengthSq() < 4) { this._bounds(o); if (!far(o.solid)) out.push({ ...o.solid }); nowhere(o.solid); }      // 함께 내려앉는 아래 것
    const crane = this.crane ??= this.plant.list.find(m => m.kind === '천장 크레인'); if (crane?.box && !b.leaving) { const { min, max } = crane.box, s = { x0: min.x, x1: max.x, y0: min.y, y1: max.y, z0: min.z, z1: max.z }; if (!far(s)) out.push(s); }
    return out;
  }
  /** 설비에 세게 맞았나. 조금 비껴가도 맞은 것으로 친다. 끼이면 참. */
  _struck(b) {
    if (b.v.lengthSq() < HARD * HARD) return false;
    const half = Math.max(b.w, b.h, b.d) / 2;       // 모서리가 먼저 닿아 튕기기 전에 알아야 한다
    for (const m of this.plant.list) {
      if (b.hit.has(m.id)) continue;
      if (m.id === 2) { if (!LAMPS.some(([x, y, z]) => Math.hypot(b.p.x - x, b.p.y - y, b.p.z - z) < 1)) continue; }
      else if (!m.box || m.box.distanceToPoint(b.p) > half + (m.w > 3 ? .15 : .4) || (m.box.containsPoint(b.p) ? m.box.getCenter(V) : m.box.clampPoint(b.p, V)).sub(b.p).dot(b.v) <= 0) continue;
      b.hit.add(m.id); b.goal = null; const slot = SLOT[m.kind];
      if (!slot || this.jams.has(m.id)) { if (!slot) Promise.resolve(this.on.hit(m.id)).catch(() => {}); if (m.id === 2) { b.v.multiplyScalar(.45); b.v.y = -Math.abs(b.v.y); } continue; }      // 분전반과 전등에는 끼지 않는다. 이미 하나 끼어 있으면 튕긴다
      this._jam(m, b); const j = this.jams.get(m.id); j.wait = true; j.until = this.time + 4;
      Promise.resolve(this.on.hit(m.id)).catch(() => false).then(ok => { if (ok === false && this.jams.get(m.id) === j) this._eject(j); });      // 서버가 안 받았다(불이 난 설비 등)
      return true;
    }
    return false;
  }
  _rest(b) {
    b.state = 'rest'; b.leaving = null; b.v.set(0, 0, 0); b.spin.set(0, 0, 0);
    // 거의 반듯하면 아주 반듯하게 놓는다
    let up = null; for (const a of AXES) { V.copy(a).applyQuaternion(b.q); if (Math.abs(V.y) > .985) up = V.clone(); }
    this._bounds(b); const low = b.solid.y0; if (up) { b.q.premultiply(Q.setFromUnitVectors(up, W.set(0, Math.sign(up.y), 0))); this._bounds(b); b.p.y += low - b.solid.y0; this._bounds(b); }
    b.since = this.time; const s = b.solid, e = this.eye;
    if (e && e.x > s.x0 - .45 && e.x < s.x1 + .45 && e.z > s.z0 - .45 && e.z < s.z1 + .45 && s.y0 < e.y) { b.shy = { ...s }; nowhere(s); }      // 사람과 겹쳐 놓였다. 비켜설 때까지는 부딪히지 않는다
    this.moving.add(b);
  }
  /** 잃어버린 것은 처음 자리로. 멀리 나갔거나, 높은 데 얹혀 손이 안 닿는다. */
  _lost(b) {
    if (b.shy) { const s = b.shy, e = this.eye; if (!(e.x > s.x0 - .45 && e.x < s.x1 + .45 && e.z > s.z0 - .45 && e.z < s.z1 + .45)) { Object.assign(b.solid, s, { b }); b.shy = null; } }
    if (b.state !== 'rest' || this.time - b.since < 30) return;
    const deck = b.p.z < -25 && Math.abs(b.p.x) < 7.2; if (Math.abs(b.p.x) > 62 || b.p.z < -62 || b.p.z > 84 || (b.p.y - b.h / 2 > 2.7 && !deck)) this._home(b);
  }
  _home(b) { b.shy = null; b.state = 'rest'; b.scale = 1; b.fit.copy(ONE); this.moving.delete(b); this.away.delete(b); b.p.copy(b.home[0]); b.q.copy(b.home[1]); this._bounds(b); if (b.spare) nowhere(b.solid); this._place(b); }

  // ── 설비에 끼이기 ──
  _jam(m, b) {
    this.moving.delete(b); nowhere(b.solid); b.shy = null; b.state = 'jam';
    const slot = SLOT[m.kind], j = { m, b, slot, t: 0, secs: .26, wait: false, sure: 0, from: [b.p.clone(), b.q.clone(), b.scale], p: new THREE.Vector3(), q: new THREE.Quaternion(), squeeze: new THREE.Vector3() };
    // 넓은 쪽이 넓은 자리에 오게 눕혀서 끼운다. 그래도 크면 찌그러진다
    const order = [0, 1, 2].sort((a, c) => slot.fit[c] - slot.fit[a]), side = [0, 1, 2].sort((a, c) => b.size.getComponent(c) - b.size.getComponent(a)), way = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    side.forEach((s, n) => { way[s].setComponent(order[n], 1); j.squeeze.setComponent(s, Math.min(1, slot.fit[order[n]] / b.size.getComponent(s))); });
    if (V.crossVectors(way[0], way[1]).dot(way[2]) < 0) way[2].negate();
    j.q.setFromEuler(E.set(...slot.lean)).multiply(Q.setFromRotationMatrix(M.makeBasis(...way)));
    if (m.w) { j.p.set(...slot.at).applyMatrix4(m.base); j.q.premultiply(Q.setFromRotationMatrix(m.base)); }
    b.jam = j; this.jams.set(m.id, j); this.away.add(b); return j;
  }
  /** 남이 던졌다. 여분의 상자가 앞에서 날아와 끼인다. 처음 들어왔을 때 이미 끼어 있던 것은 바로 그 자리에 있다. */
  _guest(m) {
    const b = this.list.find(b => b.spare === m.id); if (b === this.hand) this.hand = null;
    if (!this.fresh) { b.p.set(...SLOT[m.kind].at); if (m.w) b.p.add(V.set(0, 1.2, 3.2)).applyMatrix4(m.base); else b.p.copy(m.hook ?? m.live).add(V.set(2.5, .5, 2)); } b.scale = 1;
    const j = this._jam(m, b); j.secs = .5; if (this.fresh) j.t = .999;
  }
  _stick(j, dt, time) {
    const { m, b, slot } = j; j.t = Math.min(1, j.t + dt / j.secs); if (j.wait && this.time > j.until) return this._eject(j);
    if (!m.w) j.p.copy(m.hook ?? m.live).add(V.set(...slot.at));      // 크레인은 움직인다
    if (slot.like && m.play) m.play[slot.like] = Math.max(m.play[slot.like] ?? 0, j.t);
    const u = smooth(0, 1, j.t), shake = j.t === 1 && (m.pace ?? 1) > .15 && !calm.matches ? 1 : 0;
    if (j.t === 1 && !shake && j.done && m.w) return; j.done = j.t === 1;
    b.p.lerpVectors(j.from[0], j.p, u).add(V.set(Math.sin(time * 51), Math.sin(time * 67 + 1) * .8, Math.sin(time * 43 + 2)).multiplyScalar(.012 * shake)); b.q.slerpQuaternions(j.from[1], j.q, u);
    if (shake) b.q.multiply(Q.setFromEuler(E.set(Math.sin(time * 37) * .02, 0, Math.sin(time * 29) * .025)));
    b.scale = mix(j.from[2], 1, u); b.fit.lerpVectors(ONE, j.squeeze, u); this._place(b);
  }
  /** 빠져서 앞바닥으로 튀어나온다. */
  _eject(j) {
    const { m, b, slot } = j; this.jams.delete(m.id); b.jam = null; if (slot.like && m.play) m.play[slot.like] = 0;
    this._fly(b); b.leaving = m; b.tame = true; if (m.w) V.set(0, 0, 1).transformDirection(m.base); else V.set(rnd(-1, 1), 0, rnd(-1, 1)).normalize();
    b.v.copy(V).multiplyScalar(slot.out); b.v.y = 1.7; b.spin.set(V.z, rnd(-.4, .4), -V.x).multiplyScalar(3);
  }
  _jamBox(b) { const s = Math.max(b.w, b.h, b.d) * .5 + .12; box.min.copy(b.p).subScalar(s); box.max.copy(b.p).addScalar(s); }

  /** 가리키는 것의 모서리마다 노란 틀을 두른다. */
  _frame() {
    const b = this.lit, on = !!b && (b.state === 'rest' || b.state === 'jam'); this.frame.visible = on; if (!on) return; let n = 0;
    if (b.state === 'jam') this._jamBox(b); else { const s = b.shy ?? b.solid; box.min.set(s.x0, s.y0, s.z0).subScalar(.02); box.max.set(s.x1, s.y1, s.z1).addScalar(.02); }
    const size = [0, 1, 2].map(i => box.max.getComponent(i) - box.min.getComponent(i));
    for (let c = 0; c < 8; c++) for (let a = 0; a < 3; a++) {
      const long = Math.min(.2, size[a] * .3), at = [0, 1, 2].map(i => { const far = c >> i & 1; return (far ? box.max : box.min).getComponent(i) + (i === a ? (far ? -1 : 1) * long / 2 : 0); });
      this.frame.setMatrixAt(n++, M.makeScale(...[0, 1, 2].map(i => i === a ? long : .022)).setPosition(...at));
    }
    this.frame.instanceMatrix.needsUpdate = true;
  }
}

const box = new THREE.Box3(), ray = new THREE.Ray(), T1 = new THREE.Vector3(), T2 = new THREE.Vector3(), AXES = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
const FACE = [[-1, 0, 0], [1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, -1], [0, 0, 1]].map(n => new THREE.Vector3(...n));
const roofAt = x => mix(HALL.ridge, HALL.eave, clamp(Math.abs(x) / HALL.x)) - .3;
function turn(q, w) { const d = new THREE.Quaternion(w.x * STEP / 2, w.y * STEP / 2, w.z * STEP / 2, 1); q.premultiply(d).normalize(); }
