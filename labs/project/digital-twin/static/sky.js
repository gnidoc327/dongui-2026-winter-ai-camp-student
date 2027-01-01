// 하늘과 빛. 지금 시각의 해 높이를 계산해 낮, 노을, 밤을 만든다.
import * as THREE from 'three';
import { clamp, mix, smooth, INDOOR } from './kit.js';

const RAD = Math.PI / 180;
const PLACE = { lat: 35.15, lon: 129.03 };       // 부산. 해 뜨고 지는 시각을 정하는 데만 쓴다

/** 그 순간 해가 있는 방향. 북쪽이 -z, 동쪽이 +x. */
function sunAt(ms) {
  const d = new Date(ms), day = (ms - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5 + 1;
  const tilt = -23.44 * RAD * Math.cos(2 * Math.PI / 365 * (day + 10));
  const b = 2 * Math.PI / 365 * (day - 81), eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const hour = (ms % 864e5) / 36e5 + PLACE.lon / 15 + eot / 60;
  const H = (hour - 12) * 15 * RAD, lat = PLACE.lat * RAD;
  const alt = Math.asin(Math.sin(lat) * Math.sin(tilt) + Math.cos(lat) * Math.cos(tilt) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(lat) - Math.tan(tilt) * Math.cos(lat));      // 남쪽에서 서쪽으로
  return { alt: alt / RAD, dir: new THREE.Vector3(-Math.sin(az) * Math.cos(alt), Math.sin(alt), Math.cos(az) * Math.cos(alt)) };
}

// 해 높이(도)에 따른 색과 세기. 사이는 섞는다. hemi와 env는 그늘까지 고루 닿는 빛이라, 해가 낮을수록 올려야 어두워도 알아볼 수 있다
const KEYS = [
  { at: -14, top: 0x0b1424, low: 0x273349, sun: 0x000000, power: 0, hemi: .8, env: .8, ground: 0x1b2230 },
  { at: -4, top: 0x22355c, low: 0x7a6880, sun: 0xff7038, power: 0, hemi: 1.35, env: .8, ground: 0x35323c },
  { at: 1, top: 0x3a619c, low: 0xf0a878, sun: 0xff8a45, power: 1.1, hemi: 1.6, env: .7, ground: 0x5f5148 },
  { at: 9, top: 0x3c74b8, low: 0xf0d2a8, sun: 0xffc890, power: 2.8, hemi: 1.5, env: .55, ground: 0x7a6c58 },
  { at: 26, top: 0x2c6cbc, low: 0xc2d9ea, sun: 0xfff1dc, power: 3.6, hemi: 1.25, env: .45, ground: 0x8a7f68 },
].map(k => ({ ...k, top: new THREE.Color(k.top), low: new THREE.Color(k.low), sun: new THREE.Color(k.sun), ground: new THREE.Color(k.ground) }));

const MOON = new THREE.Vector3(-.5, .62, .6).normalize(), MOONLIGHT = new THREE.Color(0x9ab4f0);

const skyMaterial = () => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: {
    uTop: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uSunColor: { value: new THREE.Color() },
    uSun: { value: new THREE.Vector3() }, uMoon: { value: MOON }, uNight: { value: 0 }, uTime: { value: 0 },
  },
  vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    varying vec3 vDir;
    uniform vec3 uTop, uLow, uSunColor, uSun, uMoon; uniform float uNight, uTime;
    float hash(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
      return mix(mix(hash(vec3(i,1.)), hash(vec3(i+vec2(1,0),1.)), f.x), mix(hash(vec3(i+vec2(0,1),1.)), hash(vec3(i+vec2(1,1),1.)), f.x), f.y); }
    float fbm(vec2 p){ float s = 0., a = .5; for(int i=0;i<4;i++){ s += a*noise(p); p = p*2.03 + 7.1; a *= .5; } return s; }
    void main(){
      vec3 d = normalize(vDir);
      float h = max(d.y, 0.);
      vec3 c = mix(uLow, uTop, pow(h, .5));
      float s = max(dot(d, uSun), 0.);
      c += uSunColor * (pow(s, 6.) * .16 + pow(s, 60.) * .4 + smoothstep(.9994, .9997, s) * 14.);
      vec3 q = d * 170., cell = floor(q);
      float star = step(.9965, hash(cell)) * smoothstep(.42, .05, length(fract(q) - .5));
      c += vec3(.9, .95, 1.) * star * uNight * smoothstep(.02, .3, d.y) * 1.3;
      float m = max(dot(d, uMoon), 0.);
      c += vec3(.85, .9, 1.) * (smoothstep(.99955, .9997, m) * 1.6 + pow(m, 90.) * .1) * uNight;
      if (d.y > .015) {
        vec2 p = d.xz / (d.y + .16) * 1.25 + vec2(uTime * .006, uTime * .002);
        float k = smoothstep(.5, .82, fbm(p)) * smoothstep(.015, .2, d.y);
        vec3 lit = mix(uLow * 1.05 + .06, vec3(1.) * (.25 + .85 * (1. - uNight)), .55) + uSunColor * pow(s, 5.) * .5;
        c = mix(c, lit * mix(1., .16, uNight), k * .62);
      }
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});

/** 공장 안 반사에 쓸 그림: 밝은 벽과 천장 등이 있는 방. */
function hallReflection(pmrem) {
  const s = new THREE.Scene(), flat = (hex, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), side: THREE.DoubleSide });
  s.add(new THREE.Mesh(new THREE.BoxGeometry(36, 11, 60), flat(0x8b9294, .62)));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 60), flat(0x5d6764, .5));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -5.4; s.add(floor);
  for (let i = -1; i <= 1; i++) for (let j = -3; j <= 3; j++) {
    const lamp = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), flat(0xfff4e0, 11));
    lamp.rotation.x = Math.PI / 2; lamp.position.set(i * 10, 5.2, j * 8); s.add(lamp);
  }
  for (const x of [-17.8, 17.8]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(58, 2.4), flat(0xdfeaf2, 2.2));
    w.rotation.y = Math.PI / 2; w.position.set(x, 2, 0); s.add(w);
  }
  return pmrem.fromScene(s, .03).texture;
}

export class Sky {
  constructor(scene, renderer) {
    this.scene = scene; this.renderer = renderer;
    this.mode = 'now'; this.night = 0; this.day = 1; this.time = 0; this.lastAlt = 999;
    this.mat = skyMaterial();
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1300, 32, 20), this.mat);
    this.dome.renderOrder = -10; this.dome.frustumCulled = false;
    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    const sh = this.sun.shadow;
    sh.mapSize.set(2048, 2048); sh.bias = -.0004; sh.normalBias = .04;
    Object.assign(sh.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 260 });
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
    scene.fog = new THREE.Fog(0xffffff, 110, 1000);
    scene.add(this.dome, this.sun, this.sun.target, this.hemi);
    this.pmrem = new THREE.PMREMGenerator(renderer);
    const hall = hallReflection(this.pmrem);
    for (const m of INDOOR) m.envMap = hall;
    this.capture = new THREE.Scene();
    this.capture.add(new THREE.Mesh(this.dome.geometry, this.mat));
    this.apply(true);
  }

  setMode(mode) { this.mode = mode; this.apply(true); }

  _sun() {
    if (this.mode === 'now') return sunAt(Date.now());
    if (this.mode === 'night') return { alt: -30, dir: new THREE.Vector3(0, -1, 0) };
    const now = new Date();
    return sunAt(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 4, 40));      // 한국 시각 13시 40분
  }

  /** 해 높이에 맞춰 색과 세기를 바꾼다. 거의 움직이지 않았으면 아무것도 하지 않는다. */
  apply(force = false) {
    const { alt, dir } = this._sun();
    if (!force && Math.abs(alt - this.lastAlt) < .25) return;
    this.lastAlt = alt;
    let i = KEYS.findIndex(k => k.at > alt);
    if (i < 0) i = KEYS.length - 1;
    const b = KEYS[i], a = KEYS[Math.max(0, i - 1)], t = a === b ? 0 : clamp((alt - a.at) / (b.at - a.at));
    const u = this.mat.uniforms, blend = k => a[k].clone().lerp(b[k], t);
    u.uTop.value.copy(blend('top')); u.uLow.value.copy(blend('low')); u.uSun.value.copy(dir);
    const sun = blend('sun'), power = mix(a.power, b.power, t);
    u.uSunColor.value.copy(sun);
    this.night = u.uNight.value = 1 - smooth(-9, 1, alt);
    this.day = smooth(-3, 14, alt);
    if (power > .02) { this.sun.color.copy(sun); this.sun.intensity = power; this.toward = dir.clone().setY(Math.max(dir.y, .09)).normalize(); }
    else { this.sun.color.copy(MOONLIGHT); this.sun.intensity = 1 - smooth(-12, -4, alt); this.toward = MOON; }      // 해가 0이 되는 높이에서 달도 0이라 바뀌는 순간이 튀지 않는다
    this.hemi.color.copy(blend('top')).lerp(new THREE.Color(0xffffff), .45);
    this.hemi.groundColor.copy(blend('ground'));
    this.hemi.intensity = mix(a.hemi, b.hemi, t);
    this.scene.fog.color.copy(u.uLow.value).multiplyScalar(.96);
    const old = this.scene.environment;
    this.scene.environment = this.pmrem.fromScene(this.capture, .01, 1, 1400).texture;
    this.scene.environmentIntensity = mix(a.env, b.env, t);
    old?.dispose();
  }

  update(dt, eye) {
    this.time += dt;
    this.mat.uniforms.uTime.value = this.time;
    this.dome.position.copy(eye);
    // 그림자는 보는 사람 둘레만 그리고, 높이 올라가면 공장 터가 다 들어오게 넓힌다. 한 칸씩 옮겨야 가장자리가 떨리지 않는다
    const high = eye.y > 15, half = high ? 95 : 46, pull = high ? .3 : 1, cam = this.sun.shadow.camera;
    if (cam.right !== half) { Object.assign(cam, { left: -half, right: half, top: half, bottom: -half }); cam.updateProjectionMatrix(); }
    const step = half * 2 / 2048 * 24;
    const x = Math.round(eye.x * pull / step) * step, z = Math.round(eye.z * pull / step) * step;
    this.sun.target.position.set(x, 0, z);
    this.sun.position.set(x, 0, z).addScaledVector(this.toward, 120);
  }
}
