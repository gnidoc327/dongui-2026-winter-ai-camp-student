// 불꽃, 연기, 불길. 여러 대가 함께 타도 그리는 횟수는 그대로다: 알갱이, 불길, 바닥 빛, 그을음을 저마다 한 번에 그린다.
import * as THREE from 'three';
import { calm, canvasTexture, clamp, mix, rng, smooth } from './kit.js';

const rnd = (a, b) => a + Math.random() * (b - a);
// 색에 짙기를 미리 곱해 내놓는다. 가리는 정도가 0이면 빛을 더하고, 1이면 뒤를 가린다.
// 화면 색으로 바꾼 다음에 곱해야 한다. 먼저 곱하면 옅은 가장자리가 하얗게 뜬다
const NOISE = `float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }`;
const BLEND = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
export const SPARK = { blue: [.9, 1.7, 3.4], hot: [3.2, 1.5, .35] };

/** 튀는 불꽃과 연기. 쓸 것이 없으면 아예 그리지 않는다. */
export class Dust {
  constructor(scene, n = 900) {
    this.n = n; this.next = 0; this.left = 0; this.all = Array.from({ length: n }, () => ({ age: 1, life: 0 }));
    const g = this.g = new THREE.BufferGeometry(), size = { position: 3, tint: 3, look: 4 };      // look: 크기, 짙기, 가리는 정도, 무늬를 고르는 수
    for (const name in size) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(n * size[name]), size[name]).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.ShaderMaterial({
      ...BLEND, uniforms: { tall: { value: 450 } },
      vertexShader: 'attribute vec3 tint; attribute vec4 look; uniform float tall; varying vec3 vTint; varying vec4 vLook; void main(){ vTint = tint; vLook = look; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = look.x * tall * projectionMatrix[1][1] / max(.1, -p.z); }',
      fragmentShader: `varying vec3 vTint; varying vec4 vLook; ${NOISE}
        void main(){
          vec2 q = gl_PointCoord - .5; float d = length(q) * 2., a = 1. - smoothstep(0., 1., d);
          if (vLook.z > .5) { float n = noise(q * 4.5 + vLook.w * 31.) * .62 + noise(q * 10. + vLook.w * 17.) * .38; a = smoothstep(1., .3, d + (n - .5) * 1.2) * (1. - smoothstep(.75, 1., d)) * (.35 + n); }      // 연기는 뭉게뭉게
          a *= vLook.y; if (a <= .003) discard; gl_FragColor = vec4(linearToOutputTexel(vec4(vTint, 1.)).rgb * a, a * vLook.z);
        }`,
    });
    const o = this.points = new THREE.Points(g, mat), box = new THREE.Vector4(); o.frustumCulled = false; o.visible = false; o.renderOrder = 4; scene.add(o);
    o.onBeforeRender = r => { mat.uniforms.tall.value = r.getCurrentViewport(box).w / 2; };
  }

  add(p, o) { Object.assign(this.all[this.next], { x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, age: 0, fall: 0, drag: 0, solid: 0, thick: 1, ...o }); this.next = (this.next + 1) % this.n; this.left = Math.max(this.left, o.life); }

  /** 튀는 불꽃 n개와 짧은 번쩍임. */
  spark(p, color, n = 8, speed = 3) {
    const [r, g, b] = color;
    for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), v = speed * rnd(.25, 1); this.add(p, { vx: Math.cos(a) * v, vy: speed * rnd(.1, 1.1), vz: Math.sin(a) * v, life: rnd(.3, .8), size: rnd(.05, .1), to: .02, fall: 9.8, drag: .5, r, g, b }); }
    this.add(p, { life: .1, size: speed * .3, to: speed * .12, r, g, b, thick: .7 });
  }
  /** 연기 한 덩이. shade는 0 검정 ~ 1 흰색, thick은 짙기, spread는 옆으로 퍼지는 빠르기, go는 처음 밀려 나가는 방향, warm이면 흙먼지 빛. */
  smoke(p, { shade = .5, thick = .3, size = .3, to = 1.4, up = 1, life = 2.4, spread = .18, go, warm = false } = {}) {
    this.add({ x: p.x + rnd(-.12, .12), y: p.y, z: p.z + rnd(-.12, .12) }, { vx: (go?.x ?? 0) + rnd(-spread, spread), vy: (go?.y ?? 0) + up * rnd(.75, 1.25), vz: (go?.z ?? 0) + rnd(-spread, spread), life: life * rnd(.8, 1.2), size, to, drag: go ? 2.2 : .25, solid: 1, thick, r: shade, g: shade * (warm ? .84 : 1), b: shade * (warm ? .62 : 1) });
  }

  update(dt) {
    this.points.visible = this.left > 0; if (this.left <= 0) return;
    this.left -= dt;
    const { position: P, tint: T, look: L } = this.g.attributes;
    this.all.forEach((a, i) => {
      if (a.age >= a.life) { L.array[i * 4] = 0; return; }
      const u = Math.min(1, (a.age += dt) / a.life), d = Math.exp(-dt * a.drag);
      a.vx *= d; a.vz *= d; a.vy = a.vy * d - a.fall * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt;
      if (a.fall && a.y < .03) { a.y = .03; a.vy *= -.35; a.vx *= .6; a.vz *= .6; }
      P.setXYZ(i, a.x, a.y, a.z); T.setXYZ(i, a.r, a.g, a.b); L.setXYZW(i, u < 1 ? mix(a.size, a.to, a.solid ? Math.sqrt(u) : u) : 0, a.thick * (a.solid ? smooth(0, .12, u) * (1 - u) : 1 - u * u), a.solid, i * .618 % 1);
    });
    P.needsUpdate = T.needsUpdate = L.needsUpdate = true;
  }
}

const EACH = 9;                     // 불 하나를 이루는 불길의 수
/** 불. 자리마다 하나씩이고, 불길은 카메라를 보고 선 얇은 판이다. */
export class Fires {
  constructor(scene, dust, count) {
    this.dust = dust; const r = rng(31);
    this.list = Array.from({ length: count }, (_, i) => ({ i, on: false, age: 9, power: 0, soot: 0, dirty: false, wet: false, size: 1, p: new THREE.Vector3(), wall: null, due: 0 }));
    this.tongues = Array.from({ length: EACH }, (_, k) => { const a = k * 2.4, d = .5 * Math.sqrt(k / EACH); return { x: Math.cos(a) * d, z: Math.sin(a) * d, w: mix(1.15, .7, d) * (.9 + r() * .3), h: mix(2.5, 1.3, d * 1.6) * (.85 + r() * .3), seed: r() * 40 }; });
    const g = this.g = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0);
    g.index = plane.index; for (const name of ['position', 'uv']) g.setAttribute(name, plane.attributes[name]);
    g.setAttribute('seat', new THREE.InstancedBufferAttribute(new Float32Array(count * EACH * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('look', new THREE.InstancedBufferAttribute(new Float32Array(count * EACH * 4), 4).setUsage(THREE.DynamicDrawUsage));
    g.instanceCount = count * EACH;
    this.flames = new THREE.Mesh(g, new THREE.ShaderMaterial({
      ...BLEND, side: THREE.DoubleSide, uniforms: { time: { value: 0 } },
      vertexShader: `attribute vec3 seat; attribute vec4 look; varying vec2 vUv, vLook;
        void main(){ vUv = uv; vLook = look.zw; vec3 right = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0]) + 1e-5);
          gl_Position = projectionMatrix * viewMatrix * vec4(seat + right * position.x * look.x + vec3(0., position.y * look.y, 0.), 1.); }`,
      fragmentShader: `varying vec2 vUv, vLook; uniform float time; ${NOISE}
        void main(){
          float s = vLook.x, y = vUv.y, n = noise(vec2(vUv.x * 3. + s, y * 2.4 - time * 2.7 + s)) * .62 + noise(vec2(vUv.x * 7. - s, y * 5. - time * 4.6)) * .38;
          float x = abs(vUv.x - .5 + (n - .5) * .5 * y), wide = mix(.36, .05, pow(y, .75)) * smoothstep(-.06, .1, y);
          float body = smoothstep(wide, wide * .3, x) * smoothstep(1., .5, y + (n - .45) * .8), core = smoothstep(wide * .7, 0., x) * smoothstep(.7, .05, y + (n - .5) * .4);
          vec3 c = mix(vec3(.95, .1, .01), vec3(1.25, .5, .04), smoothstep(.15, .85, body)); c = mix(c, vec3(1.5, 1.2, .5), core);
          float a = body * min(1., vLook.y * 1.4); gl_FragColor = vec4(linearToOutputTexel(vec4(c, 1.)).rgb * a, a * .86);
        }`,
    }));
    const blob = canvasTexture(128, 128, (c, w) => { const s = c.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 8; i++) s.addColorStop(i / 8, `rgba(255,255,255,${((1 - (i / 8) ** 2) ** 2.2).toFixed(3)})`); c.fillStyle = s; c.fillRect(0, 0, w, w); });
    const burnt = canvasTexture(256, 256, (c, w) => {
      for (let i = 0; i < 90; i++) { const a = r() * 6.283, d = r() ** 1.4 * 92, q = 16 + r() * 34, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, s = c.createRadialGradient(x, y, 0, x, y, q); s.addColorStop(0, `rgba(14,12,11,${.16 + r() * .16})`); s.addColorStop(1, 'rgba(14,12,11,0)'); c.fillStyle = s; c.fillRect(0, 0, w, w); }
    });
    const many = (o, n) => { const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, ...o }), n); for (let i = 0; i < n; i++) mesh.setMatrixAt(i, NONE); return mesh; };
    this.pool = many({ map: blob, opacity: .62 }, count); this.soot = many({ map: burnt }, count * 2);      // 바닥의 불빛, 바닥과 벽의 그을음
    for (const [o, order] of [[this.soot, 1], [this.pool, 2], [this.flames, 3]]) { o.frustumCulled = false; o.visible = false; o.renderOrder = order; scene.add(o); }
    this.light = new THREE.PointLight(0xff7a28, 0, 17, 1.5); scene.add(this.light);      // 하나만 두고 가장 가까운 불로 옮겨 다닌다. 켜고 끄면 셰이더를 다시 만드느라 멈칫한다
  }

  update(dt, time, eye) {
    let near = null, best = Infinity, hot = false, black = false;
    const { seat, look } = this.g.attributes;
    for (const f of this.list) {
      f.power = f.on ? Math.min(1, f.power + dt * 2.4) : f.wet ? Math.max(0, f.power - dt / 1.4) : f.power; if (f.on) f.age += dt;
      const sooty = f.dirty ? Math.min(1, f.soot + dt * (f.on ? .35 : 0)) : Math.max(0, f.soot - dt / 1.5), moved = sooty !== f.soot; f.soot = sooty; black ||= sooty > 0;
      if (moved) { this._stain(f); }
      if (!f.power && !f.lit) continue;
      f.lit = f.power > 0; hot ||= f.lit;
      // 처음 붙을 때 확 커졌다가 잦아든다. 일렁임은 여러 빠르기를 섞어 되풀이가 보이지 않게 한다
      const wave = calm.matches ? 1 : 1 + .1 * Math.sin(time * 11 + f.i * 2) + .08 * Math.sin(time * 17.3 + f.i) + .06 * Math.sin(time * 5.1 + f.i * 5), k = f.size * f.power * (1 + 1.3 * Math.exp(-f.age * 1.7));
      this.tongues.forEach((t, j) => { const n = f.i * EACH + j, h = calm.matches ? 1 : 1 + .16 * Math.sin(time * (6 + j) + t.seed); seat.setXYZ(n, f.p.x + t.x * f.size * 1.15, f.p.y - .12, f.p.z + t.z * f.size * 1.15); look.setXYZW(n, t.w * (.45 * f.size + .55 * k), t.h * k * h, t.seed, f.power); });
      M.makeRotationX(-Math.PI / 2).setPosition(f.p.x, .04, f.p.z).scale(V.setScalar(Math.max(.001, 7.5 * k))); this.pool.setMatrixAt(f.i, M); this.pool.setColorAt(f.i, C.setRGB(wave, .17 * wave, .008));
      const d = f.p.distanceTo(eye); if (d < best) { best = d; near = f; near.wave = wave * k; }
      for (f.due -= dt; f.on && f.due < 0; f.due += d < 40 ? .075 : .16) {
        // 천장 가까이에서 타면 연기가 곧 지붕에 가린다. 아래로 처지며 옆으로 퍼지게 하고, 불똥을 떨어뜨려 바닥에서도 보이게 한다
        const high = f.p.y > 6; this.dust.smoke(V.set(f.p.x, f.p.y + (high ? rnd(-.5, .6) : 1.2 * k), f.p.z), { shade: rnd(.004, .03), thick: high ? .75 : .6, size: (high ? 1.1 : .7) * f.size, to: (high ? 4.4 : 3) * f.size, up: high ? .2 : 2.2, life: high ? 4.2 : 3.2, spread: high ? 1.5 : .25 });
        if (high && Math.random() < .7) this.dust.add(f.p, { x: f.p.x + rnd(-.8, .8), z: f.p.z + rnd(-.6, .6), vx: rnd(-.5, .5), vz: rnd(-.5, .5), life: rnd(1.3, 1.9), size: .12, to: .05, fall: 5, r: 3, g: 1.1, b: .2 });
        if (d < 40 && Math.random() < .3) this.dust.add(f.p, { x: f.p.x + rnd(-.4, .4), z: f.p.z + rnd(-.4, .4), vx: rnd(-.5, .5), vy: rnd(1.6, 3.4), vz: rnd(-.5, .5), life: rnd(.7, 1.6), size: .07, to: .02, drag: .3, r: 3, g: 1.1, b: .2 });
      }
    }
    this.flames.visible = this.pool.visible = hot; this.soot.visible = black;
    if (hot) { this.flames.material.uniforms.time.value = calm.matches ? time * .25 : time; seat.needsUpdate = look.needsUpdate = this.pool.instanceMatrix.needsUpdate = this.pool.instanceColor.needsUpdate = true; }
    this.light.intensity = near ? 48 * near.wave : 0; if (near) this.light.position.set(near.p.x, near.p.y + 1.1, near.p.z);
  }

  /** 그을음. 타는 동안 번지고, 까닭을 다 고치면 사라진다. 뒤에 벽이 있으면 벽도 그을린다. */
  _stain(f) {
    const s = smooth(0, 1, f.soot);
    this.soot.setMatrixAt(f.i * 2, s ? M.makeRotationX(-Math.PI / 2).setPosition(f.p.x, .03, f.p.z).scale(V.setScalar(3.6 * f.size * s)) : NONE);
    this.soot.setMatrixAt(f.i * 2 + 1, s && f.wall ? M.copy(f.wall).scale(V.setScalar(s)) : NONE); this.soot.instanceMatrix.needsUpdate = true;
  }
}
const M = new THREE.Matrix4(), V = new THREE.Vector3(), C = new THREE.Color(), NONE = new THREE.Matrix4().makeScale(0, 0, 0);
