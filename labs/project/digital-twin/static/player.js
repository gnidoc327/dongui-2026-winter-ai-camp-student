// 보는 사람의 움직임: 걷기, 날기, 휴대폰 터치, VR 조종기.
import * as THREE from 'three';
import { clamp, mix, smooth } from './kit.js';
import { groundAt, HALL, LIMIT } from './world.js';

const EYE = 1.68, BODY = .34, UP = new THREE.Vector3(0, 1, 0);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const CORNERS = [-1, 1].flatMap(s => [[-HALL.x, 0], [HALL.x, 0], [-HALL.x, HALL.eave], [HALL.x, HALL.eave], [0, HALL.ridge]].map(([x, y]) => [x * 1.02, y, s * HALL.z * 1.02]));

export class Player {
  constructor(camera, canvas, solid, xr) {
    this.camera = camera; this.canvas = canvas; this.solid = solid; this.xr = xr;
    this.rig = new THREE.Group(); this.rig.add(camera);
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.eye = new THREE.Vector3();
    this.yaw = 0; this.pitch = 0;
    this.free = { w: 1, h: 1 }; this.orbit = { far: 75, down: .65 };      // 들어가기 전: 카드와 목록이 가리지 않는 화면의 비율, 도는 거리와 기울기
    this.touring = true; this.flying = false; this.grounded = true; this.trip = null; this.time = 0;
    this.keys = new Set(); this.stick = { x: 0, y: 0 }; this.moved = 0;      // 사람이 마지막으로 손댄 때
    this.onKey = this.onTap = this.onLock = () => {};
    this._listen();
  }

  get locked() { return document.pointerLockElement === this.canvas; }

  /** 마우스를 화면에 붙잡는다. 막힌 곳(다른 창 안에 든 화면 등)에서는 끌어서 둘러보면 된다. */
  lock() { if (navigator.webdriver) return; try { this.canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* 끌어서 보기로 충분하다 */ } }

  _listen() {
    // 글쇠 자리(code)로 읽는다. 한글 입력 상태여도 W A S D가 듣는다
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^(Space|Enter)$/.test(e.code) && e.target.closest?.('button, summary')) return;      // 단추를 누르는 것
      if (/^Arrow/.test(e.code) && e.target.closest?.('input')) return;                         // 조작판의 막대를 움직이는 것
      if (/^(Arrow|Space)/.test(e.code) && !e.target.closest?.('#side, #detail')) e.preventDefault();
      if (!e.repeat) this.onKey(e.code);
      this.keys.add(e.code);
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    document.addEventListener('pointerlockchange', () => this.onLock(this.locked));

    const look = (dx, dy, k) => { if (this.trip || this.touring) return; if (dx || dy) this.moved = performance.now(); this.yaw -= dx * k; this.pitch = clamp(this.pitch - dy * k, -1.5, 1.5); };
    addEventListener('mousemove', e => { if (this.locked) look(e.movementX, e.movementY, .0021); });
    let drag = null;
    this.canvas.addEventListener('pointerdown', e => {
      if (this.locked) { this.onTap(0, 0, 'lock'); return; }
      if (drag) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, at: performance.now() };
      this.canvas.setPointerCapture(e.pointerId);
    });
    this.canvas.addEventListener('pointermove', e => {
      if (e.pointerId !== drag?.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.far += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
      look(dx, dy, e.pointerType === 'touch' ? .0052 : .0034);
    });
    const drop = e => {
      if (e.pointerId !== drag?.id) return;
      const tap = drag.far < 8 && performance.now() - drag.at < 400; drag = null;
      if (tap && e.type === 'pointerup') this.onTap(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, e.pointerType);
    };
    this.canvas.addEventListener('pointerup', drop); this.canvas.addEventListener('pointercancel', drop);
    this.canvas.addEventListener('contextmenu', e => e.preventDefault());
  }

  /** 휴대폰의 둥근 조종판. */
  bindStick(el) {
    const knob = el.firstElementChild; let id = null;
    const move = e => {
      if (e.pointerId !== id) return;
      const r = el.getBoundingClientRect(), R = r.width / 2, x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R, l = Math.max(1, Math.hypot(x, y));
      this.stick = { x: x / l, y: y / l }; knob.style.transform = `translate(${x / l * R * .55}px, ${y / l * R * .55}px)`;
    };
    const end = e => { if (e.pointerId !== id) return; id = null; this.stick = { x: 0, y: 0 }; knob.style.transform = ''; };
    el.addEventListener('pointerdown', e => { id = e.pointerId; el.setPointerCapture(id); move(e); });
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }

  /** 지금 바라보는 쪽으로 10미터 앞. */
  ahead() { const c = Math.cos(this.pitch) * 10; return new THREE.Vector3(this.pos.x - Math.sin(this.yaw) * c, this.pos.y + EYE + Math.sin(this.pitch) * 10, this.pos.z - Math.cos(this.yaw) * c); }

  /** to(발 위치)로 부드럽게 옮겨 look을 바라본다. */
  go(to, look, { fly = false } = {}) {
    const d = look.clone().sub(to); d.y -= EYE;
    const yaw = Math.atan2(-d.x, -d.z), turn = Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)), far = this.pos.distanceTo(to);
    this.trip = { from: this.pos.clone(), to: to.clone(), yaw: this.yaw, turn, pitch: this.pitch, tilt: Math.atan2(d.y, Math.hypot(d.x, d.z)), t: 0, secs: calm.matches ? 0 : clamp(far / 24, .7, 2.2), lift: far > 5 && to.y < 9 && this.pos.y < 9 ? clamp(far * .2, 1.5, 4.6) : 0, fly };
    this.vel.set(0, 0, 0); this.touring = false;
  }

  setFlying(on) { this.flying = on; if (on && this.grounded) this.vel.y = 5; this.grounded = false; }

  update(dt) {
    this.time += dt;
    const inXr = this.xr.isPresenting;
    if (this.trip) this._travel(dt);
    else if (this.touring && !inXr) this._tour();
    else { const n = Math.ceil(dt / .025); for (let i = 0; i < n; i++) this._walk(dt / n, inXr); }
    this.rig.position.copy(this.pos);
    if (inXr) this.rig.rotation.y = this.yaw;
    else { this.rig.rotation.y = 0; this.camera.position.set(0, EYE, 0); this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); }
    this.rig.updateMatrixWorld(true);
    this.camera.getWorldPosition(this.eye);
  }

  /** 들어가기 전: 공장을 천천히 돌며 내려다본다. 어느 쪽에서 보든 빈자리에 공장이 다 들어오게 거리와 기울기를 맞춘다. */
  _tour() {
    const a = .62 + (calm.matches ? 0 : this.time * .035), sin = Math.sin(a), cos = Math.cos(a), t = Math.tan(this.camera.fov * Math.PI / 360) * .95, o = this.orbit;
    for (let i = 0; i < 6; i++) {
      const r = o.far * .8, h = o.far * .6, cp = Math.cos(o.down), sp = Math.sin(o.down); let w = 0, up = -9, low = -9;
      for (const [x, y, z] of CORNERS) {
        const f = r - x * sin - z * cos, deep = f * cp - (y - h) * sp, v = ((y - h) * cp + f * sp) / deep;
        w = Math.max(w, Math.abs(x * cos - z * sin) / deep); up = Math.max(up, v); low = Math.max(low, -v);
      }
      o.far = clamp(o.far * Math.max(w / (t * this.camera.aspect * this.free.w), (up + low) / 2 / (t * this.free.h)), 45, 170); o.down += (low - up) / 2;
    }
    this.pos.set(sin * o.far * .8, o.far * .6 - EYE, cos * o.far * .8); this.yaw = a; this.pitch = -o.down;
  }

  _travel(dt) {
    const p = this.trip; p.t = p.secs ? Math.min(1, p.t + dt / p.secs) : 1;
    const s = smooth(0, 1, p.t);
    this.pos.lerpVectors(p.from, p.to, s); this.pos.y += Math.sin(Math.PI * s) * p.lift;
    this.yaw = p.yaw + p.turn * s; this.pitch = mix(p.pitch, p.tilt, s);
    if (p.t >= 1) { this.trip = null; this.flying = p.fly; this.grounded = !p.fly; }
  }

  _walk(dt, inXr) {
    const k = this.keys, on = (...c) => c.some(x => k.has(x)) ? 1 : 0;
    let fwd = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown') - this.stick.y, side = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft') + this.stick.x, rise = on('Space') - on('KeyC', 'KeyQ'), head = this.yaw, tilt = this.pitch;
    if (inXr) {
      const d = this.camera.getWorldDirection(new THREE.Vector3()); head = Math.atan2(-d.x, -d.z); tilt = 0;
      for (const src of this.xr.getSession().inputSources) {
        const a = src.gamepad?.axes; if (!a) continue;
        const x = a[2] ?? a[0] ?? 0, y = a[3] ?? a[1] ?? 0;
        if (src.handedness === 'right') {
          if (Math.abs(x) > .7 && !this.turned) { this.yaw -= Math.sign(x) * Math.PI / 6; this.turned = true; } else if (Math.abs(x) < .3) this.turned = false;
          if (Math.abs(y) > .6) { this.flying = true; rise = -y; }
        } else { side += Math.abs(x) > .12 ? x : 0; fwd -= Math.abs(y) > .12 ? y : 0; }
      }
    }
    if (fwd || side || rise) this.moved = performance.now();
    const run = on('ShiftLeft', 'ShiftRight') || Math.hypot(this.stick.x, this.stick.y) > .97, speed = this.flying ? (run ? 32 : 13) : (run ? 9 : 4.3), len = Math.max(1, Math.hypot(fwd, side));
    const want = new THREE.Vector3(side / len, 0, 0);
    if (this.flying && !inXr) want.addScaledVector(new THREE.Vector3(0, Math.sin(tilt), -Math.cos(tilt)), fwd / len); else want.z = -fwd / len;
    want.applyAxisAngle(UP, head).multiplyScalar(speed);
    const ease = 1 - Math.exp(-dt * (this.flying ? 5 : 11));
    this.vel.x = mix(this.vel.x, want.x, ease); this.vel.z = mix(this.vel.z, want.z, ease);
    if (this.flying) this.vel.y = mix(this.vel.y, want.y + rise * speed * .7, ease);
    else { if (this.grounded && k.has('Space')) { this.vel.y = 5.2; this.grounded = false; } this.vel.y = Math.max(-30, this.vel.y - 16 * dt); }
    const p = this.pos, was = p.y;
    p.addScaledVector(this.vel, dt);
    p.x = clamp(p.x, -LIMIT.x, LIMIT.x); p.z = clamp(p.z, LIMIT.z0, LIMIT.z1); p.y = Math.min(p.y, 150);
    if (!this.flying) this._bump();
    const g = groundAt(p.x, p.z, Math.max(was, p.y));
    if (inXr && this.flying && p.y <= g) this.flying = false;      // VR에서는 바닥에 닿으면 다시 걷는다
    if (p.y <= g || (this.grounded && this.vel.y <= 0 && p.y - g < .45)) { p.y = g; if (this.vel.y < 0) this.vel.y = 0; this.grounded = !this.flying; } else this.grounded = false;
  }

  /** 벽과 설비에 부딪히면 가장 가까운 면으로 밀려난다. */
  _bump() {
    const p = this.pos, lo = p.y + .35, hi = p.y + 1.7;
    for (const b of this.solid) {
      if (lo > b.y1 || hi < b.y0 || p.x <= b.x0 - BODY || p.x >= b.x1 + BODY || p.z <= b.z0 - BODY || p.z >= b.z1 + BODY) continue;
      const out = [p.x - b.x0 + BODY, b.x1 + BODY - p.x, p.z - b.z0 + BODY, b.z1 + BODY - p.z], i = out.indexOf(Math.min(...out));
      if (i === 0) p.x = b.x0 - BODY; else if (i === 1) p.x = b.x1 + BODY; else if (i === 2) p.z = b.z0 - BODY; else p.z = b.z1 + BODY;
    }
  }
}
