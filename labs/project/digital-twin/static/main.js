// 모두 잇는 곳: 데이터를 받으면 공장을 짓고, 매 순간 움직이고 그린다.
import * as THREE from 'three';
import { INDOOR, Signs, clamp, mix } from './kit.js';
import { Sky } from './sky.js';
import { buildWorld, isInside } from './world.js';
import { Plant } from './machines.js';
import { Flow, Screens } from './screens.js';
import { Player } from './player.js';
import { Hud } from './hud.js';
import { Hazards } from './hazards.js';
import { Carry } from './carry.js';
import { Inbox } from './inbox.js';
import { Sprinkler } from './sprinkler.js';

const [canvas, card, side, detail, stick] = ['#view', '#start', '#side', '#detail', '#stick'].map(s => document.querySelector(s)), touch = matchMedia('(pointer: coarse)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false;
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(64, 1, .12, 2600);

const signs = new Signs(), world = buildWorld(scene, signs), sky = new Sky(scene, renderer);
const player = new Player(camera, canvas, world.solid, renderer.xr); scene.add(player.rig);
player.bindStick(stick);

let plant, screens, flow, hazards, carry, sprinkler, factory = {}, aimed = null, hands = [], picked = null, before = null, live = false, lastTick = 0, step = 5;

// ── 단추와 글쇠가 하는 일 ───────────────────────────────────────────────
const SKY = [['now', '지금 시각'], ['day', '낮'], ['night', '밤']];
const ENTRY = new THREE.Vector3(0, 0, 27.6), INWARD = new THREE.Vector3(0, 2.7, 0);
const act = {
  enter() { hud.start(false); if (player.touring) player.go(ENTRY, INWARD); if (!touch) player.lock(); },
  help() { if (player.touring) return; const open = card.hidden; if (open) document.exitPointerLock?.(); hud.start(open); },
  fly() { if (player.touring) return; if (before) before = null; else player.setFlying(!player.flying); },      // 위에서 보던 중이면 그 자리에서 날아다닌다
  above() {
    if (player.touring) return act.enter();
    if (before) { player.go(before.pos, before.look, { fly: before.fly }); before = null; return; }
    const s = clamp(1.3 / camera.aspect, 1, 2.2);
    before = { pos: player.pos.clone(), look: player.ahead(), fly: player.flying };
    pick(null); player.go(new THREE.Vector3(27 * s, 33 * s, 41 * s), new THREE.Vector3(0, 0, 1), { fly: true });
  },
  sky() { const i = (SKY.findIndex(s => s[0] === sky.mode) + 1) % 3; sky.setMode(SKY[i][0]); hud.sky(SKY[i][1]); },
  list() { document.body.classList.toggle('list-open'); },
  close() { pick(null); shut = hud.focus; hud.show(null); },
  touch() {                         // 지금 보는 설비의 조작판을 연다. 보는 설비가 없으면 첫 설비 앞으로 간다
    if (!plant) return; document.exitPointerLock?.();      // 마우스로 조작판을 누를 수 있게 풀어 준다
    if (player.touring || !hud.focus) act.pick(hud.focus ?? plant.list[0].id); document.body.classList.remove('list-open'); hud.lead();
  },
  stay(id) { if (id) pick(id); },    // 건드린 설비에 머문다. 옆을 봐도 조작판이 바뀌지 않는다
  controls(list) { hud.touch(list); hold(list); screens.tags(); },
  prop(id, key, on) { act.stay(id); return send('control', { id, prop: key, on }).then(d => { state(d.factory); act.controls(d.controls); }).catch(e => hud.say(e.message)); },
  restart() { return send('control', { restart: true }).then(d => { state(d.factory); act.controls(d.controls); }); },      // 스프링클러가 터져 멈춘 공장을 다시 켠다
  /** 물건을 건드린다. 이미 건드려 둔 것이면 되돌린다. */
  poke(thing) { if (thing?.pick !== undefined) carry.take(thing); else if (thing) act.prop(thing.id, thing.key, !hands.find(c => c.id === thing.id)?.props.includes(thing.key)); },
  /** 던진 것이 설비에 세게 맞았다. 끼이거나, 분전반이면 단자가 헐거워지고, 천장 조명이면 깨진다. 서버가 안 받으면 false. */
  smash(id) {
    const prop = id === 2 ? 'lamp' : plant.byId.get(id).kind === '분전반' ? 'cable' : 'thrown'; act.stay(id);
    return send('control', { id, prop, on: true }).then(d => { act.controls(d.controls); return true; }).catch(e => { hud.say(e.message); return false; });
  },
  throw() { if (carry?.holding) { center(); carry.throw(player.eye, ray.ray.direction); } },
  drop() { carry?.drop(); },
  claim(key) { return send('claim', { key }); },
  work(id, what) { act.stay(id); return send('work', { id, ...what }); },      // 정상 작업이라고 알리기, 끝내기, 처음 기준으로
  inbox() { inbox.toggle(); },
  pick(id) {
    const m = plant.byId.get(id), [x, z, lx, ly, lz] = m.view; hud.start(false); document.body.classList.remove('list-open'); before = null;
    player.go(new THREE.Vector3(x, 0, z), new THREE.Vector3(lx, ly, lz)); pick(id);
  },
  async vr() {
    let session;
    try {
      session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] });
      hud.start(false); before = null; player.touring = false; player.trip = null; player.flying = false; player.pos.copy(ENTRY); player.yaw = 0; player.pitch = 0;
      await renderer.xr.setSession(session);
    } catch { session?.end().catch(() => {}); hud.say('VR을 시작하지 못했습니다. 헤드셋을 확인하고 다시 눌러 주세요.'); }
  },
};
/** 서버에 보낸다. 안 되면 까닭을 담은 Error. */
async function send(path, body) {
  let r, d;
  try { r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); d = await r.json(); }
  catch { throw new Error('서버에 닿지 않았습니다. 잠시 뒤에 다시 누르세요.'); }
  if (!r.ok) throw new Error(d.error); return d;
}
let shut = null;                    // 닫기를 누른 설비. 곁을 떠날 때까지 다시 열지 않는다
const hud = new Hud(act), inbox = new Inbox({ pick: id => act.pick(id), claim: key => act.claim(key), work: (id, what) => act.work(id, what), say: text => hud.say(text) });
function pick(id) { picked = id; shut = null; if (id) hud.show(id); }
/** 지금 건드려 둔 것들을 설비와 물건의 모습에 옮긴다. */
function hold(list) { hands = list; plant.touched(list.filter(c => !c.auto && c.props.join() !== 'halt')); hazards.touched(list); carry.touched(list); }
/** 공장 전체의 상태: 스프링클러가 터지기까지, 물이 그치기까지, 멈춰 있는지. */
function state(f) { factory = f; sprinkler.set(f); hud.factory(f); }

player.onKey = code => {
  if (code === 'KeyF') act.fly(); else if (code === 'KeyM') act.above(); else if (code === 'KeyH') act.help(); else if (code === 'KeyL') act.sky(); else if (code === 'KeyT') act.touch(); else if (code === 'KeyN') act.inbox(); else if (code === 'KeyE' && !player.touring) { if (carry?.holding) act.drop(); else act.poke(aimed); }
  else if (/^(Digit|Numpad)[0-6]$/.test(code) && !player.touring && hud.focus) hud.try(+code.at(-1));
  else if (code === 'Escape' && !player.touring && !card.hidden) hud.start(false);
  else if (code === 'Escape' && hud.focus) act.close();
  else if (code === 'Enter' && player.touring && document.activeElement === document.body) act.enter();
};
const ray = new THREE.Raycaster(), hit = new THREE.Vector3();
function machineAt(x, y, far = 60) {
  ray.setFromCamera({ x, y }, camera);
  let best = null, near = far;
  for (const m of plant?.list ?? []) if (ray.ray.intersectBox(m.box, hit)) { const d = hit.distanceTo(player.eye); if (d < near) { near = d; best = m; } }
  return best;
}
player.onTap = (x, y, how) => {
  if (player.touring || player.trip) return;
  ray.setFromCamera({ x, y }, camera);
  if (carry?.holding) { carry.throw(player.eye, ray.ray.direction); return; }      // 들고 있으면 누른 쪽으로 던진다
  const thing = plant && nearest(player.flying ? 60 : 14); if (thing) { act.poke(thing); return; }      // 물건을 바로 눌렀다
  const m = machineAt(x, y);
  if (m) pick(m.id); else if (how === 'mouse') player.lock();
};
player.onLock = on => document.body.classList.toggle('locked', on);
navigator.xr?.isSessionSupported('immersive-vr').then(ok => document.body.classList.toggle('has-vr', ok)).catch(() => {});

// ── 데이터 받기 ─────────────────────────────────────────────────────────
function connect() {
  const es = new EventSource('stream');
  es.addEventListener('hello', e => {
    const d = JSON.parse(e.data); step = d.step;
    if (!plant) {
      plant = new Plant(scene, d.equipment, signs, d.usual); screens = new Screens(scene, plant); flow = new Flow(scene, plant); hazards = new Hazards(scene, plant, d.props); world.solid.push(...hazards.solid ?? []); carry = new Carry(scene, plant, world, { hit: id => act.smash(id) }); sprinkler = new Sprinkler(scene, world, plant);
      signs.mat.map.needsUpdate = true;       // 설비 이름까지 그린 글자판을 다시 올린다
      judgeAfter(3000);
      for (const m of plant.list) { if (m.w) world.solid.push({ x0: m.box.min.x, x1: m.box.max.x, z0: m.box.min.z, z1: m.box.max.z, y0: 0, y1: m.h }); if (m.meterBox) world.solid.push(m.meterBox); }
      world.solid.push({ x0: 16.7, x1: 18, z0: -29.1, z1: -24.5, y0: 0, y1: 2.7 });
    }
    loud(d); hud.hello(d, plant.list); state(d.factory); inbox.hello(d.reports, plant.list); for (const r of d.reports) hud.report(r, true);
    const last = d.history.at(-1); if (last) got({ ...last, alarms: d.alarms, controls: d.controls }, d.status); else live = true;
    document.body.classList.add('ready');
  });
  es.addEventListener('tick', e => { const t = loud(JSON.parse(e.data)); state(t.factory); hud.tick(t); got(t, t.status); });
  es.addEventListener('control', e => { const d = JSON.parse(e.data); if (plant) { state(d.factory); act.controls(d.controls); } });
  es.addEventListener('report', e => { const r = JSON.parse(e.data); hud.report(r); inbox.add(r); });
  es.addEventListener('work', e => { const d = loud(JSON.parse(e.data)); if (!plant) return; state(d.factory); plant.read([], d.alarms); inbox.tick(d.alarms); hud.work(d); });
  es.addEventListener('claim', e => { const { key, left } = JSON.parse(e.data); hud.claimed(key, left); inbox.claimed(key, left); });
  es.onerror = () => {
    live = false; if (!plant) document.querySelector('#loading').textContent = '데이터 서버를 기다리는 중입니다';
    if (es.readyState === EventSource.CLOSED) setTimeout(connect, 3000);      // 끊기면 스스로 다시 잇는다
  };
}
/** 딱 한 번 튀고 마는 값은 울리지 않고 '최근 경보'에만 남긴다. 두 번 이어지면 울린다.
    사람이 건드렸거나 일부러 일으킨 것은 몇 초 만에 잡았는지 보여 주려고 첫 값부터 울린다. */
function loud(d) { const on = a => a.run >= 2 || a.by; d.alarms = d.alarms.filter(on); if (d.over) d.over = d.over.filter(on); return d; }
function got(t, status) {
  plant.read(t.rows, t.alarms); hold(t.controls); screens.read(t.ts, status); inbox.tick(t.alarms);
  live = true; lastTick = performance.now(); chase(t.alarms);
}
/** 이상한 값이 두 번 이어지면 그 설비 앞으로 간다. 한 번 튄 것으로는 가지 않는다.
    사람이 움직이거나 무언가를 하는 중이면, 손을 뗀 지 4초가 될 때까지 기다린다. */
const gone = new Set(), keyOf = a => `${a.id}|${a.kind}|${a.start}`;
function chase(alarms) {
  const fires = hands.filter(c => c.props.includes('fire')).map(c => ({ id: c.id, kind: 'fire', start: '' }));       // 불은 값을 기다리지 않고 바로 간다
  for (const k of gone) if (k.endsWith('|fire|') && !fires.some(f => keyOf(f) === k)) gone.delete(k);
  const now = [...fires, ...alarms.filter(a => a.run >= 2)].filter(a => !gone.has(keyOf(a))); if (!now.length || player.touring || player.trip || !card.hidden || renderer.xr.isPresenting) return;
  if (factory.halted) { for (const a of now) gone.add(keyOf(a)); return; }      // 공장 전체가 멈추면 13대가 함께 울린다. 보던 자리에 머문다
  if (inbox.chase && !now.some(a => a.id === hud.focus)) { if (performance.now() - player.moved < 4000 || hud.holding || carry.holding) return; act.pick(now[0].id); }
  for (const a of now) gone.add(keyOf(a));      // 여러 대가 함께 울리면 첫 설비로만 간다
}
connect();

// ── 그리기 ──────────────────────────────────────────────────────────────
let last = performance.now(), time = 0, slow = 0, inside = 0, count = 0, sized = '';
const LOW = .55, high = () => Math.min(devicePixelRatio, touch ? 1.6 : 1.75);
// AI가 화면을 찍으려고 여는 브라우저는 그래픽카드가 없는 서버에서 돈다. 그때는 1초에 한 장만 그려야 단추가 바로 눌린다
const robot = navigator.webdriver; let drawn = 0;
// 느린 컴퓨터에서는 해상도를 낮춰 움직임을 부드럽게 한다
const quality = { scale: robot ? LOW : 1, auto: !robot, from: Infinity, times: [], changed: 0, raised: false, wait: 4000 };
/** 공장을 짓거나 탭에 돌아온 직후는 원래 느리다. 그동안은 재지 않고, 그 뒤 처음부터 새로 잰다. */
function judgeAfter(ms) { quality.from = performance.now() + ms; quality.times = []; }
document.addEventListener('visibilitychange', () => { if (!document.hidden && quality.from < Infinity) judgeAfter(1000); });
/** 1초 동안 한 장씩 걸린 시간의 가운데 값으로 정한다. 잠깐 멈칫한 것에는 흔들리지 않는다. */
function judge(now, raw) {
  const q = quality; if (!q.auto || now < q.from || renderer.xr.isPresenting) return;
  q.times.push(raw); if (now - q.from < 1000 || q.times.length < 3) return;
  const ms = q.times.sort((a, b) => a - b)[q.times.length >> 1], was = q.scale;
  if (ms > 26) {
    const tried = q.raised && now - q.changed < 4000;                                   // 방금 올려 본 것이 무리였으면 되돌리고, 다음에는 더 기다린다
    q.scale = Math.max(LOW, was - (tried ? .1 : .15)); q.wait = tried ? Math.min(q.wait * 2, 64000) : 4000;
  } else if (ms < 20.5 && now - q.changed > q.wait) {                                   // 60Hz 화면은 아무리 빨라도 16.7ms다
    q.scale = Math.min(1, was + .1); if (q.raised) q.wait = 4000;
  }
  if (q.scale !== was) { q.raised = q.scale > was; q.changed = now; }
  judgeAfter(q.scale === was ? 0 : 300);
}
function resize() {
  const key = `${innerWidth}x${innerHeight}x${(high() * quality.scale).toFixed(3)}`; if (key === sized || renderer.xr.isPresenting) return;
  sized = key; renderer.setPixelRatio(high() * quality.scale); renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 78 : 64; camera.updateProjectionMatrix();
}

/** 목록, 카드, 설명판이 가리지 않는 빈자리 한가운데를 보게 화면을 밀어 놓는다. */
const shift = { x: 0, y: 0 }, box = e => e.getBoundingClientRect();
function aim(dt) {
  if (renderer.xr.isPresenting) { shift.x = shift.y = 0; return; }
  const W = innerWidth, H = innerHeight; let l = 0, r = W, t = 0, b = H;
  if (player.touring) {
    const c = box(card); l = box(side).right; if (c.left < W * .4) b = c.top; else r = c.left;
    player.free = { w: (r - l) / W, h: b / H };
  } else if (W < H && box(detail).width > W * .6) { t = box(detail).bottom; b = box(stick).top || H; }      // 세워 든 휴대폰: 설명판 아래로 설비가 보이게
  const x = (W - l - r) / 2, y = (H - t - b) / 2, k = count < 3 ? 1 : 1 - Math.exp(-dt * 3.5);
  shift.x = mix(shift.x, x, k); shift.y = mix(shift.y, y, k);
  if (Math.hypot(shift.x, shift.y) > .5) camera.setViewOffset(W, H, shift.x, shift.y, W, H);
  else if (camera.view?.enabled) camera.clearViewOffset();
}

function frame(now) {
  const raw = now - last, dt = Math.min(.1, raw / 1000); last = now; time += dt; count++;
  judge(now, raw); resize(); aim(dt);

  const alive = live && now - lastTick < step * 2600;
  player.update(dt);
  const eye = player.eye, indoors = isInside(eye);
  inside = mix(inside, indoors ? 1 : 0, 1 - Math.exp(-dt * 3));
  world.update(dt, time, player.pos); sky.update(dt, eye);
  world.roof.visible = !(eye.y > 11 && Math.hypot(eye.x, eye.z) < 105);
  if (plant) { plant.update(dt, time, alive); hazards.update(dt, time, eye, alive); carry.update(dt, time, eye, camera); sprinkler.update(dt, time, eye); screens.update(eye); flow.update(dt, alive); }
  const dark = sprinkler?.dark ?? 0, lamp = (plant?.lamp ?? 0) * (1 - dark), bright = mix(.3, 1, lamp);
  world.light(sky.night, sky.day, lamp);
  for (const m of INDOOR) m.envMapIntensity = mix(.62, .5, sky.day) * bright + .18 * sky.day;
  renderer.toneMappingExposure = mix(mix(1.12, .82, sky.day), mix(1.05, 1.12, sky.day) * (1 - .22 * dark), inside);

  if ((slow += dt) > .15) {
    const gap = slow; slow = 0; sky.apply();
    hud.feed(alive, clamp(Math.ceil(step - (now - lastTick) / 1000), 0, step));
    hud.drawMap(player, Math.abs(eye.x) < HALF.x && Math.abs(eye.z) < HALF.z, gap, plant?.crane?.position ?? eye);
    if (plant && !player.touring && !player.trip) follow(eye);
    aimed = plant && !player.touring && !player.trip && !player.flying && !touch && !carry.holding ? reach() : null; hazards?.light(aimed); carry?.light(aimed); hud.grab(aimed, !!carry?.holding);
    hud.toggle('fly', player.flying && !before); hud.toggle('above', !!before);
    hud.hint(player.touring ? '' : player.locked ? (hud.focus ? '숫자 1~6으로 이 설비를 건드리고 0으로 되돌립니다. T나 Esc를 누르면 마우스가 풀립니다' : '설비에 다가가면 건드릴 수 있습니다. Esc를 누르면 마우스가 풀립니다') : touch ? '' : '화면을 누르면 마우스로 둘러봅니다. 끌어서 볼 수도 있습니다');
  }
  if (count % 2 === 0) renderer.shadowMap.needsUpdate = true;
  if (robot && now - drawn < 1000) return;
  renderer.render(scene, camera); drawn = performance.now();
}
const HALF = { x: 24, z: 36 };
/** 화면 한가운데에 있는 물건. E를 누르면 건드린다. */
function reach() { center(); return nearest(9); }
/** 광선을 화면 한가운데로 쏜다. */
function center() { ray.setFromCamera({ x: -2 * shift.x / innerWidth, y: 2 * shift.y / innerHeight }, camera); }
/** 광선에 걸린 것 가운데 가까운 쪽: 건드릴 물건, 또는 들 수 있는 상자. */
function nearest(far) { const a = hazards.at(ray, far), b = carry.at(ray, far); return a && !(b && b.distance < a.distance) ? a : b; }

/** 가까이 있거나 바라보는 설비를 오른쪽에 자세히 보여 준다. */
function follow(eye) {
  if (picked) { const m = plant.byId.get(picked), c = m.box.getCenter(hit); if (Math.hypot(c.x - eye.x, c.z - eye.z) < 26 || player.flying) return; picked = null; }
  let near = machineAt(-2 * shift.x / innerWidth, 2 * shift.y / innerHeight, 16)?.id ?? null;      // 화면 한가운데에 있는 설비
  if (!near) { let best = 6.2; for (const m of plant.list) { if (!m.w) continue; const d = m.box.distanceToPoint(eye); if (d < best) { best = d; near = m.id; } } }
  if (near !== shut) { shut = null; hud.show(near); }
}

renderer.xr.addEventListener('sessionend', () => { sized = ''; camera.position.set(0, 0, 0); judgeAfter(1000); });
renderer.setAnimationLoop(frame);
window.twin = { THREE, renderer, scene, camera, player, sky, world, act, hud, inbox, quality, get hazards() { return hazards; }, get carry() { return carry; }, get aimed() { return aimed; }, get plant() { return plant; }, get sprinkler() { return sprinkler; } };      // 개발자 도구에서 만져 보기
