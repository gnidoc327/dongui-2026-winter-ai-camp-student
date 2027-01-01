// 천장의 스프링클러. 불을 오래 두면 공장 안 전체에 물이 쏟아지고, 바닥이 젖고, 벽의 비상등이 돈다.
// 물방울을 하나씩 셈하지 않는다. 셰이더가 시각만 보고 자리를 정한다. 그래서 물이 쏟아져도 컴퓨터가 할 일은 거의 없다.
import * as THREE from 'three';
import { Kit, MAT, calm, clamp, mix, rng, smooth } from './kit.js';
import { HALL } from './world.js';

const TOP = 9.11, HEAD = 8.93;                                        // 배관과 꼭지의 높이. 크레인보다 위, 지붕 뼈대보다 아래
const LINES = [-15.4, -7.6, 0, 7.6, 15.4], ROWS = 12;                  // 길게 다섯 줄, 한 줄에 꼭지 열둘
const DROPS = 100, NEAR = 1300, SPLASH = 620;                          // 꼭지마다 떨어지는 물줄기, 눈앞의 물줄기, 바닥에 튀는 물
const TURN = 2.9;                                                      // 비상등이 한 바퀴 도는 초. 보는 사람에게는 1.45초에 한 번 밝아진다
const RED = 0xb8231b, BRASS = 0xc9a24a, DARK = 0x2b3134;
// 비상등: 벽에 붙은 자리와 벽이 향한 쪽
const LAMPS = [...[-14.7, 4.9, 24.6].flatMap(z => [[-17.6, 4.55, z, 1, 0], [17.6, 4.55, z, -1, 0]]), [0, 7.3, 29.6, 0, -1], [-13.6, 5.7, -29.6, 0, 1], [13.6, 5.7, -29.6, 0, 1]];

const HX = (HALL.x - .3).toFixed(2), HZ = (HALL.z - .3).toFixed(2);
// 색에 짙기를 미리 곱해 내놓는다. 화면 색으로 바꾼 다음에 곱해야 옅은 가장자리가 뜨지 않는다(fire.js와 같다)
const BLEND = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const COMMON = `uniform float time, from, till, tall, lit, calmer; uniform vec3 eye;
  float hash(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
  bool dry(float born){ return born < from || born > till; }
  bool outdoors(vec2 p){ return abs(p.x) > ${HX} || abs(p.y) > ${HZ}; }
  vec2 around(vec2 p, float s){ return mod(p * s - eye.xz + s * .5, s) - s * .5 + eye.xz; }`;       // 보는 사람 둘레로 되풀이한다. 걸어도 물방울은 제자리에 있다
const SCREEN = `uniform float lit; vec3 screen(vec3 c){
  #ifdef TONE_MAPPING
    c = toneMapping(c);
  #endif
  return linearToOutputTexel(vec4(c, 1.)).rgb; }`;

/** 부드러운 얼룩 무늬. 웅덩이와 물안개, 물살의 결에 쓴다. */
function grain() {
  const n = 64, r = rng(404), t = new THREE.DataTexture(new Uint8Array(n * n * 4).map(() => r() * 256), n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
/** 네모 하나를 여러 자리에 찍는 도형. x는 -.5부터 .5, y는 0부터 1. */
function quads(attributes) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0);
  g.index = q.index; g.setAttribute('position', q.attributes.position);
  for (const [name, [size, list]] of Object.entries(attributes)) g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(list), size));
  return g;
}

export class Sprinkler {
  constructor(scene, world, plant) {
    Object.assign(this, { scene, plant, t: 0, on: false, until: 0, known: false, next: false, halted: false, wet: 0, mist: 0, alarm: 0, dark: 0, spin: 0 });
    this.heads = LINES.flatMap(x => Array.from({ length: ROWS }, (_, i) => [x, HEAD, mix(-27, 27, i / (ROWS - 1))]));
    this.bulbs = scene.children.filter(o => o.isPointLight && o.distance > 40); this.white = this.bulbs[0]?.color.clone();      // 천장 조명의 빛. 멈춘 동안 붉게 물들인다
    this.fog = { near: scene.fog.near, far: scene.fog.far, color: scene.fog.color.clone(), mine: null };
    this.common = { time: { value: 0 }, from: { value: 1e9 }, till: { value: -1e9 }, tall: { value: 700 }, lit: { value: 1 }, calmer: { value: 0 }, eye: { value: new THREE.Vector3() }, grain: { value: grain() } };
    this._pipes(world.roof);
    this.water = new THREE.Group(); this.water.visible = false; scene.add(this.water);
    this.drops = this._drops(); this.shells = this._shells(); this.curtain = this._curtain(); this.splash = this._splash(); this.haze = this._haze();
    this.film = this._film(); this.beams = this._beams();
  }

  /** 서버가 알려 준 공장의 형편. next는 터질 때까지, water는 그칠 때까지 남은 초. 같은 것이 여러 번 와도 된다. */
  set({ next, water, halted } = {}) {
    const u = this.common, now = performance.now() / 1000, late = !this.known;      // 처음 받은 것이면 도중에 들어온 사람이다
    this.known = true; this.next = next != null; this.halted = !!halted;
    if (water > 0) {
      this.until = now + water;
      if (!this.on) { this.on = true; u.from.value = late ? -99 : this.t; u.till.value = 1e9; if (late) this.wet = this.mist = 1; }
    } else if (this.on) this._stop();
    if (late && halted) { this.dark = this.alarm = 1; this.wet ||= .6; }
  }
  _stop() { this.on = false; this.common.till.value = this.t; }

  update(dt, time, eye) {
    const u = this.common, still = calm.matches;
    if (this.on && performance.now() / 1000 > this.until) this._stop();
    this.t += dt * (still ? .4 : 1);
    const go = (key, want, up, down) => { this[key] = want > this[key] ? Math.min(want, this[key] + dt / up) : Math.max(want, this[key] - dt / down); };
    go('wet', this.on ? 1 : 0, 4, 60); go('mist', this.on ? 1 : 0, 5, 10); go('dark', this.halted ? 1 : 0, 1.4, 2.5); go('alarm', this.halted ? 1 : this.next ? .75 : 0, 1.2, 1.6);
    const falling = this.on || this.t - u.till.value < 1.7;
    this.water.visible = falling; this.film.visible = this.wet > 0; this.beams.visible = this.alarm > 0;
    const within = Math.abs(eye.x) < HALL.x + 1 && Math.abs(eye.z) < HALL.z + 1, inside = within && eye.y < HEAD;
    this._air(inside ? smooth(0, 1, this.mist) : 0);
    this.haze.visible = !inside && this.mist > 0;
    if (!this.wet && !this.alarm && !this.reddened) return;                // 평소에는 여기서 끝난다

    // 빛의 세기: 낮이면 하늘 빛, 밤이면 천장 등. 물도 그만큼 밝다
    const c = this.fog.color, day = clamp((c.r + c.g + c.b) / 3 * 1.5), lamp = this.plant.lamp * (1 - this.dark);
    u.time.value = this.t; u.eye.value.copy(eye); u.lit.value = .2 + .62 * day + .3 * lamp; u.calmer.value = still ? 1 : 0;
    this.drops.geometry.instanceCount = still ? Math.floor(this.all * .4) : this.all;
    this.splash.visible = this.curtain.visible = inside;
    Object.entries({ wet: smooth(0, 1, this.wet), rain: falling ? smooth(0, 1, this.mist) : 0, day, lamp, red: this.alarm }).forEach(([k, v]) => { this.film.material.uniforms[k].value = v; });
    this.haze.material.uniforms.thick.value = smooth(0, 1, this.mist);
    this.spin += still ? 0 : dt * 2 * Math.PI / TURN;
    this.beams.material.uniforms.spin.value = this.spin; this.beams.material.uniforms.power.value = this.alarm;
    this._redden();
  }

  /** 천장 조명의 빛을 붉게 물들이고, 비상등을 따라 천천히 세졌다 약해지게 한다. 등을 새로 달지 않아서 평소에 느려지지 않는다. */
  _redden() {
    const k = this.alarm * (this.halted ? 1 : .55);
    this.bulbs.forEach((l, i) => {
      const wave = .62 + .38 * Math.sin(this.spin + i * Math.PI / 2);
      l.color.copy(this.white).lerp(ALERT, k * .9); if (k) l.intensity = mix(l.intensity, 64 * wave, k * .85);
    });
    this.reddened = k > 0;
  }

  /** 물안개. 공장 안에 있을 때만 멀리 있는 것이 뿌예진다. */
  _air(k) {
    const f = this.scene.fog, b = this.fog;
    if (!b.mine || !f.color.equals(b.mine)) b.color.copy(f.color);      // 하늘이 새로 정한 색이다
    if (!k) { if (b.mine) { f.color.copy(b.color); f.near = b.near; f.far = b.far; b.mine = null; } return; }
    f.near = mix(b.near, 5, Math.sqrt(k)); f.far = mix(b.far, 88, Math.sqrt(k));
    f.color.copy(b.color).lerp(MIST.setRGB(.5, .57, .62).multiplyScalar(this.common.lit.value), k); b.mine = (b.mine ?? new THREE.Color()).copy(f.color);
  }

  // ── 늘 보이는 것 ──────────────────────────────────────────────────────
  _pipes(roof) {
    const P = MAT.paint, k = new Kit(8), first = -28.6;
    for (const x of LINES) {
      k.rod(P, RED, .04, 57, x, TOP, .1, 'z', { seg: 8 }); k.rod(P, RED, .085, .12, x, TOP, first, 'z', { seg: 10 });
      for (const z of [-20, -10, 10, 20]) k.box(P, 0x8a99a0, .12, .1, .03, x, TOP + .02, z);      // 지붕 뼈대에 매단 고리
    }
    for (const [x, y, z] of this.heads) { k.rod(P, BRASS, .024, .13, x, y + .1, z, 'y', { seg: 6 }); k.rod(P, BRASS, .08, .014, x, y, z, 'y', { seg: 10 }); }
    k.rod(P, RED, .065, 33, -1.1, TOP, first, 'x', { seg: 10 });
    roof.add(k.build({ shadow: false }));                                  // 지붕을 걷고 위에서 볼 때는 지붕 뼈대와 함께 사라진다

    const w = new Kit(), x = -17.55;                                       // 바닥에서 올라오는 굵은 관과 밸브, 비상등
    w.rod(P, RED, .07, TOP, x, TOP / 2, first, 'y', { seg: 12 });
    for (const y of [.12, .92, 1.5, 5.2]) w.rod(P, RED, .12, .06, x, y, first, 'y', { seg: 14 });
    w.rod(P, RED, .13, .5, x, 1.2, first, 'y', { seg: 16 }); w.rod(P, DARK, .02, .26, x + .2, 1.2, first, 'x', { seg: 8 });
    w.geo(P, 0xf0b400, new THREE.TorusGeometry(.15, .018, 8, 22), x + .34, 1.2, first, 0, Math.PI / 2); for (const a of [0, 1, 2]) w.box(P, 0xf0b400, .02, .3, .02, x + .34, 1.05, first, { rx: 0 });
    w.rod(P, 0xe8ebe8, .07, .03, x + .08, 1.72, first, 'x', { seg: 16 }); w.rod(P, DARK, .08, .02, x + .06, 1.72, first, 'x', { seg: 16 });
    for (const [lx, ly, lz, nx, nz] of LAMPS) {
      w.box(P, DARK, nx ? .24 : .16, .05, nz ? .24 : .16, lx - nx * .06, ly - .13, lz - nz * .06);
      w.rod(P, 0xd0281e, .085, .16, lx, ly, lz, 'y', { r2: .1, seg: 16 }); w.rod(P, DARK, .11, .04, lx, ly - .1, lz, 'y', { seg: 16 });
    }
    this.scene.add(w.build({ shadow: false }));
  }

  // ── 물 ────────────────────────────────────────────────────────────────
  _add(geometry, material, order, into = this.scene) {
    const o = new THREE.Mesh(geometry, material); o.frustumCulled = false; o.renderOrder = order; into.add(o); return o;
  }
  /** 물줄기. 꼭지에서 우산처럼 퍼져 떨어지는 것과, 보는 사람 둘레에 내리는 것을 한 번에 그린다. */
  _drops() {
    const r = rng(77), seat = [], dice = [], put = (x, y, z) => { seat.push(x, y, z); dice.push(r(), r(), r(), r()); };
    // 40%만 그려도 고르게 보이도록 꼭지를 돌아가며 섞어 넣는다
    for (let i = 0; i < DROPS; i++) { for (const h of this.heads) put(...h); for (let j = 0; j < NEAR / DROPS; j++) put(r(), -1, r()); }
    this.all = seat.length / 3;
    const o = this._add(quads({ seat: [3, seat], dice: [4, dice] }), new THREE.ShaderMaterial({
      ...BLEND, uniforms: this.common,
      vertexShader: `attribute vec3 seat; attribute vec4 dice; varying vec3 vLook; ${COMMON}
        void main(){
          vec3 p, v; float born;
          if (seat.y > 0.) {
            float n = time / 1.3 + dice.z, t = fract(n) * 1.3, a = dice.x * 6.2832 + floor(n) * 2.4, s = mix(.4, 3.4, sqrt(dice.y)); born = time - t;
            v = vec3(cos(a) * s, -.5 - 9.8 * t, sin(a) * s); p = seat + vec3(v.x * t, -.5 * t - 4.9 * t * t, v.z * t);
          } else {
            float fast = mix(7.5, 10.5, dice.y), u = mod(time * fast + dice.z * ${HEAD}, ${HEAD}); born = time - u / fast;
            vec2 w = around(seat.xz, 12.); p = vec3(w.x, ${HEAD} - u, w.y); v = vec3(.5 * sin(dice.x * 6.3), -fast, .5 * cos(dice.x * 6.3));
          }
          vec3 see = p - cameraPosition; float far = length(see), pixel = 2. * far / (projectionMatrix[1][1] * tall), wide = .017 * mix(.6, 1.5, dice.w), w = max(wide, pixel * 1.4);
          vec3 along = normalize(v), side = normalize(cross(along, see));
          vLook = vec3(position.xy, .8 * sqrt(wide / w) * smoothstep(.3, 1.6, far)); vLook.x = vLook.x * 2. + floor(dice.w * 9.) * 10.;
          p += side * w * position.x - along * length(v) * mix(.035, .05, dice.w) * position.y;
          gl_Position = dry(born) || outdoors(p.xz) || p.y < 0. ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(p, 1.);
        }`,
      fragmentShader: `varying vec3 vLook; ${SCREEN}
        void main(){
          float n = floor(vLook.x / 10. + .5), x = vLook.x - n * 10., a = (1. - x * x) * smoothstep(0., .15, vLook.y) * smoothstep(1., .5, vLook.y) * vLook.z;
          vec3 c = mix(vec3(.3, .42, .52), vec3(1., 1.06, 1.1), step(3.5, n)) * lit; gl_FragColor = vec4(screen(c) * a, a);      // 밝은 벽 앞에서는 어두운 줄기가, 어두운 기계 앞에서는 밝은 줄기가 보인다
        }`,
    }), 7, this.water);
    const box = new THREE.Vector4(); o.onBeforeRender = g => { this.common.tall.value = g.getCurrentViewport(box).w; };
    return o;
  }

  /** 꼭지마다 펼쳐지는 물 우산의 윗부분. 위에서 내려다볼 때는 이것이 둥글게 보인다. */
  _shells() {
    const g = new THREE.InstancedBufferGeometry(), N = 22, K = 7, pos = [], index = [];
    for (let j = 0; j <= K; j++) for (let i = 0; i <= N; i++) pos.push(i / N, j / K, 0);
    for (let j = 0; j < K; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
    g.setIndex(index); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('seat', new THREE.InstancedBufferAttribute(new Float32Array(this.heads.flat()), 3));
    return this._add(g, new THREE.ShaderMaterial({
      ...BLEND, uniforms: this.common,
      vertexShader: `attribute vec3 seat; varying vec4 vAt; ${COMMON}
        void main(){
          float t = position.y * .92, a = position.x * 6.28318, s = hash(seat.x + seat.z * 3.1), r = .04 + 3.05 * t * (1. + .07 * sin(a * 5. + s * 40.) + .04 * sin(a * 11. + time * 2.));
          vAt = vec4(position.x, position.y, time - t, s);
          vec3 p = seat + vec3(cos(a) * r, -.3 * t - 4.9 * t * t, sin(a) * r); p.xz = clamp(p.xz, -vec2(${HX}, ${HZ}), vec2(${HX}, ${HZ}));
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
        }`,
      fragmentShader: `varying vec4 vAt; uniform sampler2D grain; uniform float time, from, till; ${SCREEN}
        void main(){
          if (vAt.z < from || vAt.z > till) discard;
          float y = vAt.y, n = texture2D(grain, vec2(vAt.x * .75 + vAt.w, y * .16 - time * .17)).r * .6 + texture2D(grain, vec2(vAt.x * 1.5 - vAt.w, y * .3 - time * .34)).g * .55;
          float a = smoothstep(.42, .95, n) * mix(.62, .0, smoothstep(.1, 1., y)) + .3 * smoothstep(.16, .0, y);
          if (a < .004) discard; gl_FragColor = vec4(screen(vec3(.86, .93, .98) * lit) * a, a);
        }`,
    }), 6, this.water);
  }

  /** 조금 떨어진 곳에 쏟아지는 물. 보는 사람을 둘러싼 원통 두 겹에 물줄기를 그린다. */
  _curtain() {
    const N = 40, pos = [], index = [];
    [6.5, 14].forEach((r, layer) => { const at = pos.length / 3; for (let i = 0; i <= N; i++) for (const y of [0, 1]) pos.push(i / N, y, r); for (let i = 0; i < N; i++) { const a = at + i * 2; index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } });
    const g = new THREE.BufferGeometry().setIndex(index).setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return this._add(g, new THREE.ShaderMaterial({
      ...BLEND, uniforms: this.common,
      vertexShader: `varying vec4 vAt; varying vec2 vXz; ${COMMON}
        void main(){ float a = position.x * 6.28318; vec3 p = vec3(eye.x + cos(a) * position.z, position.y * ${HEAD}, eye.z + sin(a) * position.z);
          vAt = vec4(position.x, p.y, position.z, 0.); vXz = p.xz; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: `varying vec4 vAt; varying vec2 vXz; uniform float time, from, till; ${SCREEN}
        float hash(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
        float line(float x, float seed){
          float id = floor(x), h = hash(id + seed), y = vAt.y * .42 + time * mix(3.2, 4.3, h) + h * 9., k = fract(y), side = abs(fract(x) - .5) * 2.;
          return smoothstep(.0, .3, k) * smoothstep(.62, .42, k) * smoothstep(.9, .1, side) * step(.42, hash(id * 1.31 + floor(y) * 7.7 + seed));
        }
        void main(){
          float fell = ${HEAD} - vAt.y, a1 = time - from, a2 = time - till;
          if (a1 < 0. || abs(vXz.x) > ${HX} || abs(vXz.y) > ${HZ} || fell > 4.9 * a1 * a1 || (a2 > 0. && fell < 4.9 * a2 * a2)) discard;
          float close = step(vAt.z, 10.), n = mix(620., 300., close), a = line(vAt.x * n, close * 31.) * mix(.3, .4, close) + line(vAt.x * n * .61 + .3, 7. + close * 13.) * .2;
          if (a < .01) discard; vec3 c = mix(vec3(.34, .46, .56), vec3(1., 1.05, 1.1), step(.5, hash(floor(vAt.x * n)))) * lit; gl_FragColor = vec4(screen(c) * a, a);
        }`,
    }), 5, this.water);
  }

  /** 바닥에 튀는 물방울. 한 자리에서 잠깐 튀고 다른 자리로 간다. */
  _splash() {
    const r = rng(5), dice = Array.from({ length: SPLASH * 4 }, r);
    return this._add(quads({ dice: [4, dice] }), new THREE.ShaderMaterial({
      ...BLEND, uniforms: this.common,
      vertexShader: `attribute vec4 dice; varying vec4 vAt; ${COMMON}
        void main(){
          float n = time / .44 + dice.z * 7., k = floor(n); vec2 w = around(vec2(hash(k * 1.7 + dice.x * 311.), hash(k * 2.3 + dice.y * 173.)), 15.);
          vec3 p = vec3(w.x, .015, w.y), side = normalize(cross(vec3(0., 1., 0.), p - cameraPosition)); float s = mix(.16, .34, dice.w);
          vAt = vec4(position.xy, fract(n), hash(k + dice.x * 57.)); p += side * position.x * s * 1.5 + vec3(0., position.y * s, 0.);
          gl_Position = dry(time - 1.3) || outdoors(w) ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(p, 1.);
        }`,
      fragmentShader: `varying vec4 vAt; ${SCREEN}
        float hash(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
        void main(){
          float u = vAt.z, a = 0.; vec2 q = vec2(vAt.x * 1.5, vAt.y);
          for (int i = 0; i < 5; i++) {                                   // 물방울 다섯이 저마다 다른 쪽, 다른 높이로 튄다
            float f = float(i), h = hash(vAt.w * 91. + f * 3.7), g = hash(vAt.w * 47. + f * 9.1); vec2 v = vec2((h - .5) * 1.4, .35 + .65 * g), c = vec2(v.x * u, 3.4 * v.y * u * (1.05 - u) + .03), d = q - c, way = normalize(vec2(v.x, 3.4 * v.y * (1.05 - 2. * u)) + .001);
            float along = dot(d, way); a += smoothstep(mix(.05, .09, h), .01, length(d - way * clamp(along, -.07, .0)));
          }
          a += smoothstep(.07, .0, abs(q.y - .02)) * smoothstep(.5 * u + .06, .0, abs(q.x)) * .55 * (1. - u); a = min(a, 1.) * (1. - u * u) * .7;
          if (a < .01) discard; gl_FragColor = vec4(screen(vec3(.92, .98, 1.02) * lit) * a, a);
        }`,
    }), 4, this.water);
  }

  /** 위에서 내려다볼 때의 물안개. 높이를 달리한 얇은 판 넉 장이다. */
  _haze() {
    const pos = [], index = []; [1, 3, 5.4, 7.8].forEach((y, i) => { for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pos.push(x * (HALL.x - .4), y, z * (HALL.z - .4)); index.push(...[0, 2, 1, 1, 2, 3].map(j => j + i * 4)); });
    return this._add(new THREE.BufferGeometry().setIndex(index).setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), new THREE.ShaderMaterial({
      ...BLEND, uniforms: { ...this.common, thick: { value: 0 } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 vP; uniform sampler2D grain; uniform float time, thick; ${SCREEN}
        void main(){
          vec2 q = vP.xz * .012 + vP.y * .37; float n = texture2D(grain, q + time * .004).r * .6 + texture2D(grain, q * 2.7 - time * .007).g * .4;
          float a = smoothstep(.2, .8, n) * .17 * thick; gl_FragColor = vec4(screen(vec3(.8, .87, .92) * lit) * a, a);
        }`,
    }), 8);
  }

  /** 젖은 바닥. 얇은 막 하나가 바닥을 어둡게 하고, 천장 등과 창이 비친다. 물이 떨어지는 동안에는 물결이 번진다. */
  _film() {
    const flat = new THREE.PlaneGeometry(HALL.x * 2 - .4, HALL.z * 2 - .4).rotateX(-Math.PI / 2).translate(0, .016, 0);
    return this._add(flat, new THREE.ShaderMaterial({
      ...BLEND, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
      uniforms: { ...this.common, wet: { value: 0 }, rain: { value: 0 }, day: { value: 1 }, lamp: { value: 1 }, red: { value: 0 } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 vP; uniform sampler2D grain; uniform float time, wet, rain, day, lamp, red; ${SCREEN}
        float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        vec2 rings(vec2 p, float seed){                                   // 떨어진 자리마다 둥글게 번지는 물결
          vec2 id = floor(p), f = fract(p) - .5; float h = hash(id + seed), n = time * 1.5 + h * 9., k = floor(n), u = n - k;
          vec2 d = f - (vec2(hash(id + k * 1.7 + seed), hash(id + k * 2.9 + seed)) - .5) * .5; float l = length(d), w = l - u * .42;
          return d / (l + .001) * sin(w * 70.) * smoothstep(.075, .0, abs(w)) * (1. - u);
        }
        void main(){
          vec2 p = vP.xz; vec3 to = cameraPosition - vP; float far = length(to); to /= far;
          float spot = texture2D(grain, p * .011).r * .55 + texture2D(grain, p * .043).g * .45, film = smoothstep(spot * .85, spot * .85 + .3, wet * 1.2);       // 고르지 않게 젖고, 얕은 곳부터 마른다
          if (film < .003) discard;
          vec2 slope = (texture2D(grain, p * .09 + time * .013).rg - .5) * .05 * (.35 + rain); float near = smoothstep(26., 6., far);
          if (rain > .01) slope += (rings(p * 1.9, 3.) + rings(p * 2.7 + .4, 11.)) * .3 * rain * near;
          vec3 up = normalize(vec3(slope.x, 1., slope.y)), r = reflect(-to, up); r.y = max(abs(r.y), .004);
          // 비친 것이 공장의 어디인지 찾는다: 천장의 등과 채광창, 옆벽의 창
          vec2 hit = p + r.xz * (${HEAD} / r.y), wall = (sign(r.xz) * vec2(${HALL.x}., ${HALL.z}.) - p) / (r.xz + sign(r.xz) * 1e-4); float t = min(wall.x, wall.y), high = r.y * t, soft = .5 + rain * 1.4 + far * .02;
          vec3 c;
          if (high > ${HEAD}) {
            vec2 g = hit - vec2(clamp(floor(hit.x / 10. + .5), -1., 1.) * 10., clamp(floor(hit.y / 8. + .5), -3., 3.) * 8.);
            c = vec3(.1, .19, .28) * lit + vec3(1.5, 1.38, 1.18) * lamp * 5. * exp(-dot(g, g) / soft);
            c += vec3(.8, .9, 1.) * day * smoothstep(1.5 + soft * .5, .7 - soft * .3, abs(hit.y - floor(hit.y / 18. + .5) * 18.));
          } else c = mix(vec3(.4, .41, .4) * lit, vec3(.75, .85, .95) * day, step(wall.x, wall.y) * smoothstep(5.2, 5.7, high) * smoothstep(8.1, 7.6, high)) * mix(.55, 1., smoothstep(.6, 1.6, high));
          c += vec3(.5, .04, .02) * red * .35;
          float mirror = (.035 + .965 * pow(1. - max(dot(up, to), 0.), 5.)) * mix(.75, .95, film), a = 1. - (1. - .42 * film) * (1. - mirror * film);
          gl_FragColor = vec4(screen(c) * mirror * film, a);
        }`,
    }), .5);
  }

  /** 비상등의 빛. 등마다 마주 보는 두 줄기가 돌고, 줄기가 보는 사람을 지날 때 등이 밝아진다. 천천히 변하고 번쩍이지 않는다. */
  _beams() {
    const seat = [], kind = []; LAMPS.forEach(([x, y, z], i) => { for (const k of [0, 1, 2]) { seat.push(x, y, z); kind.push(k, i * 1.1); } });
    return this._add(quads({ seat: [3, seat], kind: [2, kind] }), new THREE.ShaderMaterial({
      ...BLEND, toneMapped: false, uniforms: { spin: { value: 0 }, power: { value: 0 } },
      vertexShader: `attribute vec3 seat; attribute vec2 kind; uniform float spin; varying vec3 vAt; varying vec2 vXz;
        void main(){
          float a = spin + kind.y + step(.5, kind.x) * 3.14159; vec3 d = normalize(vec3(cos(a), -.1, sin(a))), see = normalize(cameraPosition - seat), p;
          if (kind.x < 1.5) { p = seat + d * position.y * 7.5 + normalize(cross(d, see)) * position.x * mix(.12, 3., position.y); vAt = vec3(position.x * 2., position.y, .3); }
          else { vec3 right = normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0])), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
            float face = pow(abs(dot(normalize(vec3(d.x, 0., d.z)), normalize(vec3(see.x, 0., see.z)))), 5.); p = seat + see * .15 + (right * position.x + up * (position.y - .5)) * 2.6; vAt = vec3(position.x * 2., position.y * 2. - 1., 1. + mix(.45, 1., face)); }
          vXz = p.xz; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
        }`,
      fragmentShader: `varying vec3 vAt; varying vec2 vXz; uniform float power;
        void main(){
          if (abs(vXz.x) > ${HALL.x}. || abs(vXz.y) > ${HALL.z}.) discard;      // 벽 밖으로 새지 않는다
          float a; if (vAt.z < .5) a = pow(max(0., 1. - abs(vAt.x)), 1.6) * pow(1. - vAt.y, 1.5) * .5; else { float d = length(vAt.xy); a = (exp(-d * d * 70.) * 1.5 + pow(max(0., 1. - d), 2.4) * .62) * (vAt.z - 1.); }
          a = min(1., a * power); if (a < .003) discard; gl_FragColor = vec4(mix(vec3(.98, .1, .05), vec3(1., .72, .6), smoothstep(.75, 1., a)) * a, a * .8);
        }`,
    }), 9);
  }
}
const ALERT = new THREE.Color(1, .07, .035), MIST = new THREE.Color();
