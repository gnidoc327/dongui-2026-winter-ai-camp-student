// 3D 세계 안에 걸린 화면: 설비 이름표, 계측기, 북쪽 벽의 전력 현황판, 그리고 전기가 흐르는 전선.
// VR에서는 웹 화면의 글자가 보이지 않으므로 숫자가 여기에도 있어야 한다.
import * as THREE from 'three';
import { Kit, MAT, FONT, clamp } from './kit.js';
import { HALL } from './world.js';

// 탐지기(detect.py)가 울리는 경보의 종류. of는 그래프에서 볼 것
export const KIND = {
  voltage_high: { name: '전압 상승', unit: 'V', digits: 1, of: 'voltage' },
  voltage_low: { name: '전압 강하', unit: 'V', digits: 1, of: 'voltage' },
  current_high: { name: '과전류', unit: 'A', digits: 1, of: 'current' },
  current_low: { name: '전류 부족', unit: 'A', digits: 1, of: 'current' },
  power_factor: { name: '역률 저하', unit: '%', digits: 1, of: 'power_factor' },
  stopped: { name: '멈춤', of: 'kw' },
  stuck: { name: '값이 굳음', of: 'kw' },
};
/** 숫자만 짧게. 숫자가 뜻이 없는 것은 이름으로. */
export const alarmValue = a => { const k = KIND[a.kind]; return k.unit ? `${a.value.toFixed(k.digits)}${k.unit}` : k.name; };
export const alarmText = a => KIND[a.kind].unit ? `${KIND[a.kind].name} ${alarmValue(a)}` : KIND[a.kind].name;

const INK = '#eef2f1', SOFT = '#a4b1b1', FACE = '#12191d', OK = '#22c55e', BAD = '#c9302c', BAR = '#338ced', HAND = '#f0b400', WARN = '#ff7a70', WORK = '#5aa9ff';
const TAG = 470;                    // 이름표 그림의 가로 픽셀

function screen(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const g = c.getContext('2d'); g.textBaseline = 'middle';
  const text = (s, x, y, size, { color = INK, weight = 600, align = 'left' } = {}) => { g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y); return g.measureText(s).width; };
  return { c, g, map, text };
}

export class Screens {
  constructor(scene, plant) {
    this.plant = plant;
    for (const m of plant.list) {
      m.tagScreen = screen(TAG, 104);
      m.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: m.tagScreen.map, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
      m.sprite.center.set(.5, 0); scene.add(m.sprite);
      m.meterScreen = screen(512, 384);
      const { p, ry, rx = 0, w } = m.screen, face = new THREE.Mesh(new THREE.PlaneGeometry(w, w * .75), new THREE.MeshBasicMaterial({ map: m.meterScreen.map, toneMapped: false }));
      face.position.copy(p); face.rotation.set(rx, ry, 0, 'YXZ'); scene.add(face);
      m.stale = true;
    }
    this.board = screen(1600, 560);
    const k = new Kit(); k.box(MAT.paint, 0x2a3236, 12.9, 4.7, .22, 0, 4.35, -29.72, { cut: .05 }); scene.add(k.build());
    const b = new THREE.Mesh(new THREE.PlaneGeometry(12.5, 12.5 * .35), new THREE.MeshBasicMaterial({ map: this.board.map, toneMapped: false }));
    b.position.set(0, 6.7, -29.59); scene.add(b);
  }

  /** 새 값이 왔을 때 이름표와 현황판을 다시 그린다. 계측기는 가까이 갔을 때 그린다. */
  read(ts, status) {
    this.tags(); this._board(ts, status);
  }
  tags() { for (const m of this.plant.list) { m.stale = true; if (m.row) this._tag(m); } }

  update(eye) {
    let budget = 2;                     // 한 화면에 두 개까지만 그려서 멈칫거리지 않게
    // 이름표는 지붕이 열린 채 위에서 볼 때, 안에 있을 때, 정문 앞에서 볼 때만 보인다. 옆에서는 벽을 뚫고 나온다
    const above = eye.y > 11 && Math.hypot(eye.x, eye.z) < 105, near = Math.abs(eye.x) < HALL.x && eye.z > -HALL.z && eye.z < HALL.z + 30;
    for (const m of this.plant.list) {
      const d = m.tagPos.distanceTo(eye), s = clamp(d * .04, .5, 4.6);
      m.sprite.visible = above || near; m.sprite.material.depthTest = !above;
      m.sprite.position.copy(m.tagPos); m.sprite.scale.set(s * TAG / 104, s, 1);
      if (m.stale && m.row && budget && m.screen.p.distanceToSquared(eye) < 500) { this._meter(m); m.stale = false; budget--; }
    }
  }

  _tag(m) {
    const { g, map, text } = m.tagScreen, bad = m.alarm;
    g.clearRect(0, 0, TAG, 104);
    const say = bad ? alarmValue(bad) : `${m.kw.toFixed(2)}`;
    g.font = `800 46px ${FONT}`; const nw = Math.min(g.measureText(m.name).width, 190);
    g.font = `700 46px ${FONT}`; const vw = g.measureText(say).width + (bad ? 0 : 58), w = nw + vw + 92, x = (TAG - w) / 2;
    g.fillStyle = bad ? BAD : 'rgba(18,25,29,.9)'; g.beginPath(); g.roundRect(x, 8, w, 84, 20); g.fill();
    if (m.work || m.hand) { g.strokeStyle = m.work ? WORK : HAND; g.lineWidth = 7; g.stroke(); }          // 파란 테두리: 정상 작업 중, 노란 테두리: 사람이 건드려 둔 설비
    g.fillStyle = bad ? '#fff' : m.work ? WORK : OK; g.beginPath(); g.arc(x + 28, 50, 9, 0, 7); g.fill();
    g.font = `800 46px ${FONT}`; g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(m.name, x + 48, 53, 190);
    text(say, x + 48 + nw + 20, 53, 46, { weight: 700, color: bad ? '#fff' : '#ffd766' });
    if (!bad) text('kW', x + w - 60, 57, 28, { color: SOFT });
    map.needsUpdate = true;
  }

  _meter(m) {
    const { g, map, text } = m.meterScreen, r = m.row, bad = m.alarm, u = m.range ?? this.plant.usual, out = (x, [lo, hi]) => x < lo || x > hi;      // range: 정상 작업으로 배워 넓어진 범위(hud.js가 적어 둔다)
    g.fillStyle = FACE; g.fillRect(0, 0, 512, 384);
    text(m.name, 24, 38, 36, { weight: 800 }); text(m.kind, 488, 40, 22, { color: SOFT, align: 'right' });
    const w = text(m.kw.toFixed(2), 24, 110, 78, { weight: 800, color: '#ffd766' }); text('kW', 34 + w, 124, 32, { color: SOFT });
    text(`역률 ${r[8].toFixed(1)}%`, 488, 92, 26, { align: 'right', weight: 700 }); text(`무효 ${r[9].toFixed(2)} kVAr`, 488, 128, 22, { align: 'right', color: SOFT });
    g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(24, 164, 464, 2);
    ['R', 'S', 'T'].forEach((n, i) => { const y = 194 + i * 40; text(n, 24, y, 26, { color: SOFT, weight: 800 }); text(`${r[1 + i].toFixed(1)} V`, 250, y, 30, { align: 'right', weight: 700, color: out(r[1 + i], u.voltage) ? WARN : INK }); text(`${r[4 + i].toFixed(1)} A`, 488, y, 30, { align: 'right', weight: 700, color: out(r[4 + i], u.current) ? WARN : INK }); });
    g.fillStyle = bad ? BAD : '#1d2a2e'; g.fillRect(0, 316, 512, 68);
    if (bad) text(alarmText(bad), 24, 351, 32, { weight: 800, color: '#fff' });
    else { text('누적', 24, 351, 24, { color: SOFT }); text(`${r[10].toLocaleString('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kWh`, 488, 351, 32, { align: 'right', weight: 700 }); }
    map.needsUpdate = true;
  }

  _board(ts, status) {
    const { g, map, text } = this.board, list = this.plant.list, total = list.reduce((s, m) => s + m.kw, 0);
    g.fillStyle = FACE; g.fillRect(0, 0, 1600, 560);
    text('전력 현황판', 40, 58, 44, { weight: 800 }); text(ts.slice(11, 19), 40, 112, 34, { color: SOFT, weight: 700 });
    text(`${list.length}대 합계`, 40, 196, 30, { color: SOFT }); const w = text(total.toFixed(1), 40, 262, 96, { weight: 800, color: '#ffd766' }); text('kW', 52 + w, 280, 40, { color: SOFT });
    text('오늘 기록', 40, 372, 30, { color: SOFT }); text(`${status.kwh_today.toFixed(1)} kWh`, 40, 416, 44, { weight: 800 });
    text('오늘 경보', 40, 478, 30, { color: SOFT }); text(`${status.alarms_today}번`, 40, 520, 44, { weight: 800 });
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(396, 30, 2, 500);
    list.forEach((m, i) => {
      const col = i < 7 ? 0 : 1, x = 430 + col * 590, y = 58 + (i % 7) * 74, bad = m.alarm;
      if (bad) { g.fillStyle = BAD; g.beginPath(); g.roundRect(x - 14, y - 33, 566, 66, 12); g.fill(); }
      text(m.name, x, y, 36, { weight: 800 });
      if (bad) { text(alarmText(bad), x + 540, y, 36, { align: 'right', weight: 800 }); return; }
      if (m.work) text('작업 중', x + 212, y, 32, { color: WORK, weight: 800 });
      else {
        g.fillStyle = 'rgba(51,140,237,.22)'; g.beginPath(); g.roundRect(x + 212, y - 7, 200, 14, 7); g.fill();
        g.fillStyle = BAR; g.beginPath(); g.roundRect(x + 212, y - 7, Math.max(14, 200 * clamp(m.kw / 6)), 14, 7); g.fill();
      }
      text(m.kw.toFixed(2), x + 502, y, 38, { align: 'right', weight: 700 }); text('kW', x + 510, y + 3, 22, { color: SOFT });
    });
    map.needsUpdate = true;
  }
}

/** 수전반에서 설비까지 가는 전선. 불빛이 전력에 비례한 빠르기로 흐른다. */
export class Flow {
  constructor(scene, plant) {
    const S = [16.7, 6.3, -26.8], k = new Kit(), T = 6.3;
    k.box(MAT.paint, 0xe2e4de, .8, 2.5, 4.4, 17.2, .1, -26.8, { cut: .03 }); k.box(MAT.paint, 0x59656b, .84, .1, 4.44, 17.2, 0, -26.8);
    for (let i = 0; i < 4; i++) { k.box(MAT.paint, 0x9aa4a8, .01, 2.3, .015, 16.795, .2, -28.4 + i * 1.07); k.box(MAT.glow, [0x22c55e, 0xffd766, 0x22c55e, 0x22c55e][i], .02, .06, .06, 16.79, 2.2, -28.6 + i * 1.07); }
    for (const z of [-28, -27.2, -26.4, -25.6]) k.rod(MAT.steel, 0xaab2b6, .06, 3.8, 17.1, 4.45, z);
    // 전선 트레이
    const tray = (a, b) => { for (const s of [-.28, .28]) { const f = p => [p[0] + (a[2] === b[2] ? 0 : s), p[1], p[2] + (a[2] === b[2] ? s : 0)]; k.span(MAT.steel, 0xa3adb1, .06, f(a), f(b)); } const n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / .8); for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t; k.box(MAT.steel, 0x8f999d, a[2] === b[2] ? .05 : .56, .03, a[2] === b[2] ? .56 : .05, x, a[1] - .05, z); } };
    tray([14.6, T, -26.8], [14.6, T, 25]); tray([-14.6, T, -24], [-14.6, T, 25]); tray([-14.6, 8.95, -24], [14.6, 8.95, -24]);
    for (const x of [-14.6, 14.6]) for (let z = -20; z <= 20; z += 10) k.span(MAT.steel, 0x8f999d, .035, [x, T, z], [x, 9.2, z], true);
    this.runs = plant.list.map((m, i) => {
      const o = (i % 7 - 3) * .07, west = m.x < 0, end = m.box, side = west ? -14.6 : 14.6, p = [S, [14.6 + o, T + .04, -26.8]];
      if (m.kind === '천장 조명') p.push([14.6 + o, 9.02, -24], [0, 9.02, -24], [0, 9.02, 24]);
      else if (m.kind === '천장 크레인') p.push([14.6 + o, T + .04, -19], [16.1, 7.5, -19], [16.1, 7.5, 9]);
      else {
        if (west) p.push([14.6 + o, 9.02, -24 + o], [-14.6 + o, 9.02, -24 + o], [-14.6 + o, T + .04, -24 + o]);
        const x = m.kind === '분전반' ? m.x + (west ? .2 : -.2) : m.x + (west ? -.6 : .6), z = m.z + (m.kind === '분전반' ? 0 : o * 3);
        p.push([side + o, T + .04, z], [x, T + .04, z], [x, Math.min(end.max.y, 3), z]);
      }
      const pts = p.map(a => new THREE.Vector3(...a));
      for (let j = 1; j < pts.length; j++) k.span(MAT.rough, 0x23292c, .022, pts[j - 1].toArray(), pts[j].toArray(), true);
      return { m, ...this._measure(pts), at: Math.random() * 3 };
    });
    // 바깥 수전설비에서 들어오는 전선: 13대를 합친 만큼 흐른다
    this.main = { ...this._measure([[39, 4.4, -26], [39, 7.4, -26], [34, 7.4, -26], [31, 6.8, -26.8], [18, 6.8, -26.8], [17.1, 6.3, -26.8], [17.1, 2.6, -26.8]].map(a => new THREE.Vector3(...a))), at: 0 };
    scene.add(k.build());
    this.gap = 2.6;                                 // 불빛 사이 거리(미터)
    this.count = [...this.runs, this.main].reduce((s, r) => s + Math.ceil(r.len / this.gap), 0);
    this.beads = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.062, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), this.count);
    this.beads.frustumCulled = false; scene.add(this.beads);
    this.warm = new THREE.Color(1.25, .92, .34); this.red = new THREE.Color(1.5, .16, .1); this.mat = new THREE.Matrix4(); this.p = new THREE.Vector3();
    for (let i = 0; i < this.count; i++) this.beads.setColorAt(i, this.warm);
  }

  _measure(pts) { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1])); return { pts, cum, len: cum.at(-1) }; }

  update(dt, alive) {
    let n = 0, sum = 0;
    const run = (r, speed, color) => {
      r.at = (r.at + dt * speed) % this.gap;
      let j = 1;
      for (let i = 0, c = Math.ceil(r.len / this.gap); i < c; i++, n++) {
        const s = r.at + i * this.gap;
        while (j < r.cum.length - 1 && s > r.cum[j]) j++;
        if (s > r.len) this.mat.makeScale(0, 0, 0);
        else this.mat.makeTranslation(this.p.lerpVectors(r.pts[j - 1], r.pts[j], clamp((s - r.cum[j - 1]) / (r.cum[j] - r.cum[j - 1] || 1))));
        this.beads.setMatrixAt(n, this.mat); this.beads.setColorAt(n, color);
      }
    };
    for (const r of this.runs) { sum += r.m.load; run(r, alive || r.m.load > .02 ? .5 + r.m.load * 8 : 0, r.m.fault && alive ? this.red : this.warm); }
    run(this.main, sum ? .5 + sum / 13 * 8 : 0, this.warm);
    this.beads.instanceMatrix.needsUpdate = true; this.beads.instanceColor.needsUpdate = true;
  }
}
