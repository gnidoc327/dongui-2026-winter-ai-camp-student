// 3D 화면 위에 얹은 정보판: 설비 목록, 고른 설비의 자세한 값과 사고 단추, 경보 카드, 불이 났을 때의 띠, 작은 지도.
import { Cases, SMALL, claimButton, el, first, keyOf, num, put, waiting, workButton } from './inbox.js';
import { KIND, alarmText, alarmValue } from './screens.js';
import { HALL } from './world.js';
import { clamp, mix } from './kit.js';

const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
const svg = (tag, attrs) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
const signed = x => `${x > 0 ? '+' : ''}${x}`;
const secs = s => s < 60 ? `${num(s, s < 10 ? 1 : 0)}초` : `${Math.floor(s / 60)}분 ${Math.round(s % 60)}초`;
const POINTS = 60;                  // 그래프에 그리는 점(5분)

// 그래프에서 고를 수 있는 것. i는 한 줄에서 읽을 칸(전압과 전류는 세 상)
const METRIC = {
  kw: { unit: 'kW', digits: 2, i: [7] },
  voltage: { unit: 'V', digits: 1, i: [1, 2, 3] },
  current: { unit: 'A', digits: 1, i: [4, 5, 6] },
  power_factor: { unit: '%', digits: 1, i: [8] },
};
// 배운 범위와 안전 한계의 열쇠: [아래쪽, 위쪽]. 역률은 아래쪽만 있다
const EDGE = { voltage: ['voltage_low', 'voltage_high'], current: ['current_low', 'current_high'], power_factor: ['power_factor'] };
const WHAT = { voltage: '전압', current: '전류', power_factor: '역률' }, OBJ = { voltage: '전압을', current: '전류를', power_factor: '역률을' };
const short = x => num(x, x % 1 ? 1 : 0), edge = (k, v) => `${short(v)}${KIND[k].unit}${k.endsWith('_high') ? '까지' : '부터'}`;      // 42.1A까지, 207V부터
const clock = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${s >= 60 ? `${Math.floor(s / 60)}분 ` : ''}${s % 60}초`; };
// 값을 직접 바꾸기: 아무것도 안 바꾼 상태와, 단추마다 바꾸는 것
const CALM = { voltage: 0, load: 1, pf: 0, stop: false, stuck: false };
const TRY = { 1: ['voltage', 30], 2: ['voltage', -30], 3: ['load', 1.6], 4: ['pf', -25], 5: ['stop', true], 6: ['stuck', true] };
const SEEN_AS = { voltage: 'voltage', load: 'current', pf: 'power_factor', stop: 'kw', stuck: 'kw' };      // 건드리면 그래프를 이것으로 바꾼다
const how = { voltage: x => `${signed(+x)}V`, load: x => `${num(+x, 2)}배`, pf: x => `${signed(+x)}%p` };
const SAID = { voltage: x => `전압 ${how.voltage(x)}`, load: x => `부하 ${how.load(x)}`, pf: x => `역률 ${how.pf(x)}`, stop: () => '멈춤', stuck: () => '센서 굳음' };
const changed = c => Object.keys(CALM).filter(k => c[k] !== CALM[k]);
const FIRE = 'fire', HALT = 'halt', STILL = ['power', 'door', 'meter', FIRE, HALT];      // STILL: 전압, 부하, 역률은 건드리지 않는 것
/** 이 설비를 따로 건드려 둔 것이 있나. 공장 전체가 멈춘 것(halt)은 세지 않는다. */
const touched = c => !!c && (c.props.some(k => k !== HALT) || changed(c.base).length > 0);
const WRITING = 40;                  // AI가 쓰는 중이라고 알리는 시간(초). 그보다 늦으면 오지 않는 것으로 본다
/** 리포트를 알림판에서 펼친다. */
const more = r => { const b = el('button', 'more', '자세히'); b.type = 'button'; b.addEventListener('click', e => { if (e.detail) b.blur(); document.dispatchEvent(new CustomEvent('note', { detail: { no: r.no, keys: !e.detail } })); }); return b; };
/** 조치를 확인한 결과 한 줄. 초록 확인됨, 빨강 아직. */
const verdict = r => { const p = el('p', `verdict ${r.ok ? 'sure' : 'not'}`); p.append(el('b', '', r.ok ? '확인됨' : '아직'), first(r.result)); return p; };

export class Hud {
  constructor(on) {
    this.on = on; this.items = new Map(); this.history = []; this.focus = null; this.live = false;
    this.alarms = []; this.log = []; this.controls = new Map(); this.metric = 'kw'; this.cards = new Map();
    this.cases = new Cases(); this.fixed = new Map(); this.doused = new Map();      // 되돌린 설비, 방금 불을 끈 설비
    this.works = new Map(); this.learned = {}; this.safe = {}; this.excused = new Set();      // 정상 작업 중인 설비, 설비마다 배운 범위, 안전 한계, 정상 작업이라고 해서 꺼진 경보
    this.mill = { next: null, water: 0, halted: false }; this.hushed = new Set(); this.restarted = 0;      // 공장 전체, 공장이 멈춰서 울린 경보, 다시 켰다고 알릴 때까지
    const once = (b, fn) => b.addEventListener('click', e => { if (e.detail) b.blur(); fn(); });
    for (const b of $$('[data-do]')) once(b, () => on[b.dataset.do]());
    for (const b of $$('[data-try]')) once(b, () => this.try(+b.dataset.try));
    for (const b of $$('[data-metric]')) once(b, () => { this.metric = b.dataset.metric; this._chart(); });
    for (const i of $$('#control input')) {
      const out = i.nextElementSibling;
      i.addEventListener('pointerdown', () => { this.holding = i; });
      i.addEventListener('input', () => { out.textContent = how[i.dataset.set](i.value); });
      i.addEventListener('change', () => { if (this.holding === i) i.blur(); this.holding = null; this._send({ ...this._now(), [i.dataset.set]: +i.value }, i.dataset.set); });
    }
    const chart = $('#chart');
    chart.addEventListener('pointermove', e => { const r = chart.getBoundingClientRect(); this._hover((e.clientX - r.left) / r.width * 296); });
    chart.addEventListener('pointerleave', () => this._hover(null));
    new ResizeObserver(([e]) => document.body.style.setProperty('--fire', `${e.contentRect.height && e.contentRect.height + 8}px`)).observe($('#fire'));      // 휴대폰에서는 띠의 높이만큼 설명판을 내린다
    this.map = $('#map'); this.mapPen = this.map.getContext('2d'); this.reach = 40;
  }

  hello(data, machines) {
    this.usual = data.usual; this.step = data.step; this.props = data.props; this.machines = machines; this.byId = new Map(machines.map(m => [m.id, m]));
    this.history = data.history.slice(-POINTS); this.log = data.log; this.alarms = data.alarms;
    for (const i of $$('#control input')) [i.min, i.max] = data.limits[i.dataset.set];
    const list = $('#list');
    if (!this.items.size) for (const m of machines) {
      const b = el('button'), row = { b, name: el('span', 'name', m.name), bar: el('i'), kw: el('span', 'kw', '-') }, track = el('span', 'bar');
      b.type = 'button'; track.append(row.bar); b.append(el('span', 'dot'), row.name, track, row.kw);
      b.addEventListener('click', e => { if (e.detail) b.blur(); this.on.pick(m.id); });
      const li = el('li'); li.append(b); list.append(li); this.items.set(m.id, row);
    }
    this.safe = data.safe; this._jobs(data);
    this.touch(data.controls); this._numbers(data.status); this._log(); this._cards([]); this._detail();
  }

  tick(t) {
    this.history.push(t); if (this.history.length > POINTS) this.history.shift();
    const fresh = t.alarms.find(a => a.id === this.focus && !this.alarms.some(b => b.no === a.no));
    this.alarms = t.alarms; this.log = t.log; if (fresh) this.metric = KIND[fresh.kind].of;
    this.touch(t.controls); for (const c of this.controls.values()) c.seen = true;      // 건드린 것이 들어간 값이 왔다
    for (const id of this.fixed.keys()) if (!this._of(id).length) this.fixed.delete(id);
    this._numbers(t.status); this._log(); this._cards(t.over); this._detail();
  }

  _of(id) { return this.alarms.filter(a => a.id === id); }

  _numbers(status) {
    this.status = status;
    const last = this.history.at(-1); if (!last) return;
    let total = 0;
    for (const r of last.rows) {
      const it = this.items.get(r[0]), a = this._of(r[0])[0]; total += r[7];
      it.kw.textContent = this._of(r[0]).some(x => x.kind === 'stopped') ? '멈춤' : num(r[7], 2); it.bar.style.width = `${clamp(r[7] / 6) * 100}%`; it.b.classList.toggle('bad', !!a);
      it.b.title = a ? alarmText(a) : this.works.has(r[0]) ? '작업 중' : '정상'; it.b.classList.toggle('work', this.works.has(r[0]));
    }
    $('#total').textContent = num(total, 1); $('#today').textContent = num(status.kwh_today, 1); $('#count').textContent = num(status.alarms_today, 0);
    $('#score').textContent = status.tries ? `${status.caught}/${status.tries}번${status.caught ? `, 보통 ${secs(status.usually)}` : ''}` : '아직 없음';
    $('#many').textContent = last.rows.length; $('#mini').textContent = `${last.rows.length}대 합계 ${num(total, 1)} kW`;
  }

  /** 이 설비에서 울리지 않는 범위. 사람이 정상 작업이라고 알려 준 만큼 넓어져 있다. */
  _range(id, of) {
    const [lo, hi] = this.usual[of], [low, high] = EDGE[of] ?? [], l = this.learned[id] ?? {};
    return [Math.min(lo, l[low] ?? lo), Math.max(hi, l[high] ?? hi)];
  }
  /** 평소에는 어떤지. 배운 것이 있으면 그것도. */
  _usual(kind, id) {
    const more = this.learned[id]?.[kind]; return this._plain(kind) + (more == null ? '' : `, 배운 범위 ${edge(kind, more)}`);
  }
  _plain(kind) {
    const [lo, hi] = this.usual[KIND[kind].of];
    return { voltage: `평소 ${lo}~${hi}V`, current: `평소 ${lo}~${hi}A`, power_factor: `평소 ${lo}% 이상` }[KIND[kind].of] ?? (kind === 'stuck' ? '평소에는 5초마다 조금씩 바뀝니다' : `평소 ${num(lo, 1)}kW 이상`);
  }
  /** 몇 초 만에 잡았는지. 사람이 건드린 것인지 저절로 난 것인지는 잡은 뒤에 정답표에서 온다. */
  _after(a) { return a.after == null ? '' : `${a.by === '자동' ? '생기고' : '건드리고'} ${secs(a.after)} 만에 잡음`; }
  /** 어떻게 난 이상인지 한마디. 실제 데이터처럼 값 자체에서 나오는 이상도 있다. */
  _mark(a) { return this._after(a) || (this.controls.has(a.id) ? '' : '저절로 나온 이상'); }

  /** 그대로 두면 어떻게 되는지. 잡기 전에 미리 알려 주지 않도록 경보가 울린 설비에만 쓴다. [글, 모양] */
  _fate(id) {
    const c = this.controls.get(id); if (!c) return this.fixed.has(id) ? [`${this.fixed.get(id)}. 값이 돌아오는지 봅니다`, 'calm'] : ['', ''];
    if (c.props.includes(FIRE)) return ['불이 나서 멈췄습니다', 'soon'];
    if (this.mill.halted && !c.tripped) return ['공장 전체가 멈춰 있습니다', ''];
    if (!c.next) return [c.tripped ? '멈췄습니다. 전원을 켜야 다시 돕니다' : '', ''];
    const left = Math.max(0, Math.ceil((c.next.end - performance.now()) / 1000));
    return [`${c.tripped ? '멈췄습니다. ' : ''}${c.smoke ? '연기가 납니다. ' : ''}${c.tripped ? '안 치우면' : '그대로 두면'} ${left ? `${left}초 뒤` : '곧'} ${c.next.what === FIRE ? '불이 납니다' : '멈춥니다'}`, left < 15 ? 'soon' : ''];      // 멈춘 뒤에도 끼인 것을 안 치우면 불이 난다
  }
  _say(e, [text, cls]) { put(e, text); if (e.className !== `fate ${cls}`) e.className = `fate ${cls}`; }

  _log() {
    const box = $('#log ol'), list = this.log.slice(-5).reverse(), fresh = this.log.filter(a => a.excused).map(keyOf).filter(k => !this.excused.has(k)); box.replaceChildren();
    if (fresh.length) { for (const k of fresh) this.excused.add(k); document.dispatchEvent(new CustomEvent('excused', { detail: fresh })); }      // 알림판의 리포트에도 표시한다
    if (!list.length) box.append(el('li', 'none', '아직 없습니다'));
    for (const a of list) {
      const li = el('li'), b = el('button', a.end ? '' : 'on'); b.type = 'button'; b.title = this._after(a);
      b.append(el('time', '', a.start.slice(11, 19)), el('b', '', this.byId.get(a.id).name), el('span', a.excused ? 'job' : '', a.excused ? '정상 작업' : alarmText(a)));
      b.addEventListener('click', e => { if (e.detail) b.blur(); this.on.pick(a.id); }); li.append(b); box.append(li);
    }
  }

  // -- 경보 카드 --
  /** 카드 한 장. 위쪽을 누르면 그 설비로 간다. 아래쪽(tell)에는 AI가 쓴 것이 들어온다. */
  _card(id, key) {
    for (const old of $$('#alarms .card')) if (old.dataset.key === key) old.remove();
    const box = el('article', 'card'), go = el('button', 'go'), top = el('span', 'top'), low = el('span', 'low');
    const c = { id, box, name: el('b'), kind: el('strong'), value: el('strong', 'value'), usual: el('span'), mark: el('em'), fate: el('span', 'fate'), tell: el('div', 'tell') };
    for (const e of [c.value, low, c.fate, c.tell]) e.setAttribute('aria-live', 'off');      // 자꾸 바뀌는 숫자와 긴 글은 낭독기가 스스로 읽지 않는다. 리포트 제목은 종이 읽어 준다
    go.type = 'button'; go.addEventListener('click', e => { if (e.detail) go.blur(); this.on.pick(id); });
    top.append(c.name, c.kind, c.value); low.append(c.usual, c.mark); go.append(top, low, c.fate); box.append(go, c.tell); box.dataset.key = key; $('#alarms').prepend(box);
    return c;
  }

  /** 카드로 띄우지 않을 경보. 공장 전체가 멈추면 13대가 한꺼번에 울리는데, 띠 하나로 알리면 충분하다. 다시 켠 뒤에는 따로 고쳐야 하는 설비만 띄운다. */
  _hush(a) { return this.mill.halted || (this.hushed.has(keyOf(a)) && !this.controls.get(a.id)?.tripped); }

  /** 울리는 경보를 화면 위쪽에 카드로. 풀리면 초록으로 바뀌었다가 사라진다. */
  _cards(over) {
    if (this.mill.halted) for (const a of this.alarms) this.hushed.add(keyOf(a));
    const show = this.alarms.filter(a => !this._hush(a)), ringing = new Set(show.map(keyOf));
    const fill = (a, kind, usual) => {
      const key = keyOf(a), c = this.cards.get(key) ?? this._card(a.id, key);
      put(c.name, this.byId.get(a.id).name); put(c.kind, kind); put(c.usual, usual); return c;
    };
    for (const a of show) {
      const k = KIND[a.kind], c = fill(a, k.name, a.calm ? `값이 돌아왔습니다. 확인하는 중 ${a.calm}/3` : this._usual(a.kind, a.id));
      put(c.value, k.unit ? alarmValue(a) : ''); put(c.mark, this._mark(a)); c.mark.className = a.after == null ? 'self' : ''; c.box.classList.toggle('calm', a.calm > 0); this.cards.set(keyOf(a), c);
    }
    for (const a of over) {
      if (this.mill.halted || (this.hushed.delete(keyOf(a)) && !this.cards.has(keyOf(a)))) continue;
      const c = fill(a, `${KIND[a.kind].name} 풀림`, `${secs((new Date(a.end) - new Date(a.start)) / 1000)} 동안 울렸습니다`), wait = c.tell.querySelector('.wait');
      put(c.value, ''); put(c.mark, ''); put(c.fate, ''); c.tell.replaceChildren(...(wait ? [wait] : [])); this.cards.delete(keyOf(a)); this._leave(c, 5000, 'ok');
    }
    for (const [key, c] of this.cards) if (!ringing.has(key)) { c.box.remove(); this.cards.delete(key); }
    this._tells();
  }
  /** 끝난 카드는 잠시 뒤 치운다. 마우스를 올려 두었거나, 조치했다고 알린 답을 기다리는 동안에는 남겨 둔다. */
  _leave(c, ms, cls) {
    c.box.className = `card done ${cls}`;
    const bye = () => { if (c.box.matches(':hover, :focus-within') || this.cases.wait(c.box.dataset.key) !== null) setTimeout(bye, 1000); else c.box.remove(); }; setTimeout(bye, ms);
  }

  // -- AI가 쓴 것 --
  /** 리포트가 왔다. old: 이 화면을 열기 전에 온 것 */
  report(r, old) { this.cases.put(r); if (r.type === 'check' && !old) this._confirm(r); this._tells(); }
  claimed(key, left) { this.cases.claimed(key, left); this._tells(); }

  /** 조치를 확인한 결과. 울리는 경보의 것이면 그 카드 안에 나온다. 이미 풀렸으면 12초 동안 따로 띄운다. */
  _confirm(r) {
    if (r.alarms.some(k => this.cards.has(k)) || (r.ok && r.ids.some(id => this._of(id).length))) return;      // 과전류는 풀렸어도 그 설비가 멈춰 있으면 초록을 띄우지 않는다
    for (const b of $$('.card.done')) if (r.alarms.includes(b.dataset.key)) b.remove();
    const c = this._card(r.ids[0], r.alarms[0]), foot = el('div', 'do'); foot.append(more(r)); put(c.name, r.title); c.tell.append(verdict(r), foot); this._leave(c, 12000, r.ok ? 'ok' : '');
  }

  /** 카드와 설명판에 보여 준다. 카드가 여러 장이면 한 장에만 자세히: 보고 있는 설비의 것, 그다음은 새로 울린 것. */
  _tells() {
    for (const a of this.alarms) { const c = this.cards.get(keyOf(a)); if (c) this._tell(c.tell, a); }
    const list = [...this.cards.values()].reverse().filter(c => !(SMALL.matches && c.id === this.focus)), told = c => c.tell.querySelector('ol, .verdict, .busy');
    const main = list.find(c => c.id === this.focus && told(c)) ?? list.find(told) ?? list[0];
    for (const c of this.cards.values()) { c.box.classList.toggle('main', c === main); c.box.classList.toggle('here', c.id === this.focus); }      // here: 휴대폰에서는 설명판과 겹쳐서 감춘다
    const mine = this._of(this.focus).filter(x => !this._hush(x)), a = mine.findLast(x => this.cases.last(keyOf(x))) ?? mine.at(-1), box = $('#tell'); box.hidden = !a;
    const twice = !!a && this.cards.get(keyOf(a)) === main; if (a) this._tell(box, a);
    box.classList.toggle('twice', twice); $('#why').classList.toggle('twice', twice && mine.length === 1);      // twice: 가운데 카드에 이미 있는 것
  }

  /** 울리는 경보 하나에 대해 지금 할 말: 쓰는 중, 까닭과 할 일, 지켜보는 중, 아직이라는 확인. 확인됨 뒤에 또 울렸으면 새 리포트를 기다린다. */
  _tell(box, a) {
    const key = keyOf(a), c = this.cases.checks.get(key), late = (a.run - 2) * this.step >= WRITING, r = c?.ok ? null : this.cases.incident(key, late), wait = this.cases.wait(key), writing = !r && a.run >= 2 && !late;
    const sig = `${key} ${r?.no} ${c?.no} ${wait !== null} ${writing}`; if (box.dataset.sig === sig) return; box.dataset.sig = sig; box.replaceChildren();
    const foot = el('div', 'do'), job = workButton('정상 작업이에요', a.id, { on: true }, { work: (id, body) => this.on.work(id, body) });
    if (!r) { foot.append(...(writing ? [el('p', 'busy', 'AI가 까닭과 할 일을 쓰는 중')] : []), job); box.append(foot); return; }
    if (!c) box.append(el('p', 'what', first(r.problem))); else if (wait === null) box.append(verdict(c));
    const ol = el('ol'); ol.append(...(c ?? r).actions.slice(0, 3).map(t => el('li', '', t))); box.append(ol);
    if (wait !== null) { const w = el('span', 'wait', waiting(wait)); w.dataset.key = key; foot.append(w); }
    else foot.append(claimButton(key, { claim: k => this.on.claim(k), claimed: (k, left) => this.claimed(k, left), say: t => this.say(t) }), job);
    foot.append(more(c ?? r)); box.append(foot);
  }

  // -- 정상 작업 --
  /** 작업이 시작되거나 끝났다. 꺼진 경보의 카드는 바로 치우고, 무엇을 배웠는지 알린다. */
  work(d) {
    this._jobs(d); this.alarms = d.alarms; this.log = d.log; this._numbers(this.status); this._log(); this._cards([]); this._detail(); this._count();
    for (const n of d.news) this._news(n);
  }
  /** 작업 중인 설비와 배운 범위. 이름표와 계측기(screens.js)도 볼 수 있게 설비에 적어 둔다. */
  _jobs({ works, learned }) {
    const at = performance.now(); this.works = new Map(works.map(w => [w.id, at + w.left * 1000])); this.learned = learned;
    for (const m of this.machines) { m.work = this.works.has(m.id); m.range = { voltage: this._range(m.id, 'voltage'), current: this._range(m.id, 'current') }; }
  }
  /** 작업에 생긴 일을 카드 자리에 잠깐 알린다. */
  _news({ id, what, limits }) {
    const keys = Object.keys(limits ?? {}), of = k => KIND[k].of, over = keys.map(k => `안전 한계 ${short(this.safe[k])}${KIND[k].unit}${k.endsWith('_high') ? '를 넘어' : ' 아래로 내려가'}`)[0] ?? '값이 굳어';
    const [title, text, cls, ms] = {
      start: ['작업 중', '작업을 지켜보며 배웁니다. 이 동안은 울리지 않습니다.', 'job', 7000],
      learned: ['작업을 배웠습니다', `${keys.map(k => `${OBJ[of(k)]} ${edge(k, limits[k])}`).join(', ')} 정상으로 배웠습니다. 다음부터는 울리지 않습니다.`, 'ok', 11000],
      end: ['작업 끝', '새로 배운 것은 없습니다. 지금 범위로 충분합니다.', 'job', 7000],
      danger: ['작업을 멈췄습니다', `${over} 배우던 것을 버렸습니다.`, '', 11000],
      forget: ['처음 기준으로', '배운 것을 지웠습니다. 처음 범위로 다시 봅니다.', 'job', 7000],
    }[what];
    const c = this._card(id, `work|${id}`); put(c.name, this.byId.get(id).name); put(c.kind, title); put(c.usual, text); c.usual.parentElement.removeAttribute('aria-live'); this._leave(c, ms, cls);
  }
  /** 설명판의 '정상 작업' 줄: 시작과 끝, 일감 늘리기, 배운 범위. */
  _job() {
    const id = this.focus, on = this.controls.get(id)?.props ?? [], fire = on.includes(FIRE) || this.mill.halted, work = this.works.has(id), task = this.props?.[id]?.find(p => p.work), l = this.learned[id] ?? {}, sig = `${id} ${work} ${task && on.includes(task.key)} ${fire} ${JSON.stringify(l)}`;
    if (sig === this.jobSig) return; this.jobSig = sig;
    const box = $('#tasks'), known = $('#known'), api = { work: (i, body) => this.on.work(i, body) }, kept = $('#work').contains(document.activeElement); $('#work').classList.toggle('on', work);
    box.nextElementSibling?.remove();      // 거절된 까닭
    box.replaceChildren(); if (task) { const yes = on.includes(task.key), b = el('button', yes ? 'on' : '', yes ? task.undo : task.name); b.type = 'button'; b.disabled = fire; b.addEventListener('click', e => { if (e.detail) b.blur(); this.on.prop(id, task.key, !yes); }); box.append(b); }
    const main = workButton(work ? '작업 끝' : '정상 작업 시작', id, { on: !work }, api); main.disabled = fire; box.append(main);
    const lines = Object.entries(EDGE).filter(([, keys]) => keys.some(k => l[k] != null)).map(([of, keys]) => `${WHAT[of]} ${this._plain(keys[0])}, 배운 범위 ${keys.filter(k => l[k] != null).map(k => edge(k, l[k])).join(' ')}`);
    known.hidden = !lines.length; known.replaceChildren(...lines.map(t => el('span', '', t)), ...(lines.length ? [workButton('처음 기준으로', id, { forget: true }, api)] : []));
    if (kept) main.focus();
  }

  /** 1초마다 줄어드는 글들. */
  _count() {
    const end = this.works.get(this.focus), left = $('#still'); put(left, end ? `${clock(end - performance.now())} 남음` : ''); put(left.previousElementSibling, end ? '작업 중' : '정상 작업');
    for (const c of this.cards.values()) this._say(c.fate, this._fate(c.id));
    this._say($('#fate'), this._of(this.focus).length ? this._fate(this.focus) : ['', '']);
    for (const w of $$('#alarms .wait, #tell .wait')) { const left = this.cases.wait(w.dataset.key); if (left === null) this._tells(); else put(w, waiting(left)); }
    const now = performance.now(), m = this.mill, sec = end => Math.max(0, Math.ceil((end - now) / 1000));
    for (const [id, end] of this.doused) if (now > end) this.doused.delete(id);
    this._fires(); const line = $('#fire .count');
    if (line && m.water > now) put(line, `물이 그칠 때까지 ${sec(m.water)}초`);
    else if (line && m.next !== null) this._say(line, [`그대로 두면 ${sec(m.next) ? `${sec(m.next)}초 뒤` : '곧'} 스프링클러가 터지고 공장 전체가 멈춥니다`, sec(m.next) < 10 ? 'count soon' : 'count']);
  }

  // -- 공장 전체 --
  /** 스프링클러와 공장 멈춤. next: 스프링클러가 터질 때까지, water: 물이 그칠 때까지 남은 초. 받은 때부터는 여기서 센다. */
  factory({ next, water, halted }) {
    const at = performance.now(), was = this.mill, keep = (old, end) => old && Math.abs(old - end) < 1500 ? old : end;
    this.mill = { next: next == null ? null : keep(was.next, at + next * 1000), water: water ? keep(was.water, at + water * 1000) : 0, halted };
    if (was.halted && !halted) this.restarted = at + 9000;
    if (was.halted !== halted) { document.body.classList.toggle('halted', halted); this._cards([]); this._detail(); }
    this._count();
  }

  // -- 불과 공장 멈춤 --
  /** 맨 위의 띠: 불이 났다 -> 스프링클러가 터졌다 -> 공장이 멈춰 있다 -> 다시 켰다. 불이 여러 대면 한 띠에 모은다. */
  _fires() {
    const now = performance.now(), { water, halted, next } = this.mill, name = id => this.byId.get(id).name, all = [...this.controls.values()];
    const hot = all.filter(c => c.props.includes(FIRE)).map(c => c.id), broken = all.filter(c => c.tripped).map(c => name(c.id)).join(', '), wet = water > now;
    const step = wet ? 'wet' : halted ? 'off' : hot.length ? 'fire' : now < this.restarted ? 'back' : '', out = halted ? [] : [...this.doused.keys()];
    const box = $('#fire'), sig = `${step}|${hot}|${out}|${broken}|${next !== null}`; if (box.dataset.sig === sig) return; box.dataset.sig = sig;
    document.body.classList.toggle('hot', hot.length > 0);      // 불이 있는 동안 다른 할 일은 접어 둔다
    const button = (cls, text, fn) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', e => { if (e.detail) b.blur(); fn(b); }); return b; };
    const row = (...list) => { const r = el('div', 'row'); r.append(...list); return r; }, band = (cls, title, ...rest) => { const b = el('div', `blaze ${cls}`); b.append(el('b', '', title), ...rest); return b; };
    const fix = broken ? [el('p', '', `${broken}: 까닭을 고치고 전원을 켜야 돕니다.`)] : [], bands = [];
    if (step === 'wet') bands.push(band('wet', '💧 스프링클러가 터졌습니다. 공장 전체를 멈췄습니다', el('p', 'count')));
    if (step === 'off') bands.push(band('off', '공장이 멈춰 있습니다', ...fix, row(button('restart', '공장 다시 켜기', b => { b.disabled = true; this.on.restart().catch(e => this.say(e.message)).finally(() => { b.disabled = false; }); }))));
    if (step === 'fire') bands.push(band('', hot.length > 1 ? `🔥 ${hot.length}대에 불이 났습니다` : `🔥 ${name(hot[0])}에 불이 났습니다`, ...(next !== null ? [el('p', 'fate count')] : []),
      ...hot.map(id => row(button('go', hot.length > 1 ? `${name(id)} 보기` : '그 설비로 가기', () => this.on.pick(id)), button('douse', '🧯 소화기로 불 끄기', () => this.on.prop(id, FIRE, false))))));
    if (step === 'back') bands.push(band('out', '공장을 다시 켰습니다. 값이 돌아오는지 봅니다.', ...fix));
    for (const id of step === 'back' ? [] : out) bands.push(band('out', `${name(id)}의 불을 껐습니다. 까닭을 고치고 전원을 켜세요.`, button('go', '그 설비로 가기', () => this.on.pick(id))));
    box.replaceChildren(...bands);
  }

  /** 화면 한가운데에 있는 물건. 그 옆에 'E 통나무 끼우기'처럼 적는다. carrying: 상자를 들고 있으면 던지는 법을 적고, 휴대폰에는 단추를 낸다. */
  grab(hit, carrying = false) {
    const g = $('#grab'), none = !carrying && !hit; if (g.hidden !== none) g.hidden = none;
    if (!none) put(g.lastElementChild, carrying ? '내려놓기' : hit.label);
    if ($('#toss').hidden === carrying) { $('#toss').hidden = !carrying; document.body.classList.toggle('carrying', carrying); }
  }

  /** 위쪽에 5초 동안 알린다. */
  say(text) {
    const t = $('#toast'); t.textContent = text; t.classList.add('on');
    clearTimeout(this.toastTimer); this.toastTimer = setTimeout(() => t.classList.remove('on'), 5000);
  }

  // -- 사고 내 보기, 값을 직접 바꾸기 --
  /** 사람이 직접 바꿔 둔 값. 물건이 일으킨 몫은 빠져 있다. */
  _now(id = this.focus) { return this.controls.get(id)?.base ?? CALM; }
  _pressed(n, c) { const [k, v] = TRY[n]; return k === 'voltage' ? c.voltage * v > 0 : k === 'load' ? c.load > 1 : k === 'pf' ? c.pf < 0 : c[k]; }

  /** 단추나 숫자 글쇠. 켜져 있으면 그것만 되돌린다. 0은 모두 원래대로. */
  try(n) {
    if (!this.focus || (n && !TRY[n])) return;
    if (!n) return this._send({ reset: true });
    if (this.controls.get(this.focus)?.props.includes(FIRE)) return this.say('불부터 꺼야 합니다. 소화기를 쓰세요.');
    if (this.mill.halted) return this.say('공장을 다시 켜야 만질 수 있습니다.');
    const c = this._now(), [k, v] = TRY[n]; this._send({ ...c, [k]: this._pressed(n, c) ? CALM[k] : v }, k);
  }

  async _send(want, what) {
    const id = this.focus; this.on.stay(id); if (what) { this.metric = SEEN_AS[what]; this._chart(); }
    let d;
    try {
      const r = await fetch('control', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ...want }) });
      d = await r.json(); if (!r.ok) throw new Error(d.error);
      this.on.controls(d.controls);
    } catch (e) { this.say(d?.error ?? '서버에 닿지 않았습니다. 잠시 뒤에 다시 누르세요.'); this._control(); }
  }

  /** 지금 건드려 둔 설비들. 다른 사람이 건드린 것, 저절로 난 것도 온다. */
  touch(controls) {
    const at = performance.now(), was = this.controls, same = (a, b) => a && Object.keys(CALM).every(k => a[k] === b[k]);
    this.controls = new Map(controls.map(c => {
      const old = was.get(c.id), { voltage, load, pf, stop, stuck } = c, end = c.next && at + c.next.left * 1000, near = old?.next?.what === c.next?.what && Math.abs(old?.next?.end - end) < 1500;
      const bare = !c.props.length, base = c.base ?? (c.props.every(k => STILL.includes(k)) ? { voltage, load, pf, stop: bare && stop, stuck: bare && stuck } : CALM);      // 사람이 직접 바꾼 몫
      return [c.id, { ...c, until: at + c.left * 1000, seen: same(old, c) && old.seen, base,
        next: c.next && { what: c.next.what, end: near ? old.next.end : end } }];      // 남은 초는 여기서 센다. 새로 받은 것과 1초쯤 어긋나는 것으로 숫자가 튀지 않게 한다
    }));
    for (const [id, old] of was) {
      const c = this.controls.get(id);
      if (!c) this.fixed.set(id, !touched(old) ? '공장을 다시 켰습니다' : old.until - at < 2000 ? '저절로 풀렸습니다' : '모두 되돌렸습니다');
      if (c?.tripped && old.props.includes(FIRE) && !c.props.includes(FIRE)) this.doused.set(id, at + 12000);
    }
    for (const id of [...this.fixed.keys()]) if (this.controls.has(id)) this.fixed.delete(id);
    for (const id of [...this.doused.keys()]) { const c = this.controls.get(id); if (!c?.tripped || c.props.includes(FIRE)) this.doused.delete(id); }
    for (const [id, it] of this.items) { const c = this.controls.get(id); it.b.classList.toggle('hand', touched(c) && !c.auto); }      // 노란 테는 사람이 건드린 것만
    this._control(); this._count();
  }

  _control() {
    const c = this._now(), here = this.controls.get(this.focus), set = changed(c);
    for (const b of $$('.tries [data-try]')) b.setAttribute('aria-pressed', !!this._pressed(+b.dataset.try, c));
    for (const i of $$('#control input')) if (i !== this.holding) { i.value = c[i.dataset.set]; i.nextElementSibling.textContent = how[i.dataset.set](c[i.dataset.set]); }
    put($('#changed'), set.map(k => SAID[k](c[k])).join(', ')); $('#direct fieldset').disabled = this.mill.halted || !!here?.props.includes(FIRE);
    $('#control .back').disabled = !touched(here);
    const some = this._things(here, set.length > 0); $('#control').classList.toggle('on', set.length > 0 || some); this._job();
  }

  /** 물건 단추들. 켜진 것은 노랗고, 다시 누르면 되돌린다. 이름이 빈 것(던져서 끼인 물건)은 켜졌을 때만 맨 앞에 나온다. 불이 났으면 불부터 끄게 나머지를 잠그고, 멈췄으면 되돌릴 차례를 보여 준다.
      공장 전체가 멈춘 동안에는 되돌리는 것만 눌린다. 켜진 것이 있으면 true. */
  _things(c, set) {
    const id = this.focus, all = (this.props?.[id] ?? []).filter(p => !p.work), list = [...all.filter(p => !p.name), ...all.filter(p => p.name)], on = (c?.props ?? []).filter(k => k === FIRE || list.some(p => p.key === k)), fire = on.includes(FIRE), down = !!c?.tripped && !fire, lock = this.mill.halted && !fire, sig = `${id} ${on} ${down} ${set} ${lock}`;
    if (sig === this.thingSig) return on.length > 0; this.thingSig = sig;
    const steps = $('#steps'), box = $('#props'), kept = steps.parentElement.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    const button = (text, key, turn, cls = '') => { const b = el('button', cls, text); b.type = 'button'; b.dataset.key = key; b.addEventListener('click', e => { if (e.detail) b.blur(); if (key === 'base') this._send({ ...CALM }); else this.on.prop(id, key, turn); }); return b; };
    const undo = key => list.find(p => p.key === key)?.undo;
    steps.replaceChildren();
    if (fire) steps.append(el('p', '', '불이 났습니다. 불부터 꺼야 나머지를 만질 수 있습니다.'), button('🧯 소화기로 불 끄기', FIRE, false, 'douse'));
    if (down) {
      const todo = [...on.filter(k => k !== 'power').map(k => [undo(k), k]), ...(set ? [['직접 바꾼 값 되돌리기', 'base']] : []), [undo('power'), 'power']], ol = el('ol');
      ol.append(...todo.map(([text, key]) => { const li = el('li'); li.append(button(text, key, false)); return li; }));
      steps.append(el('p', '', todo.length > 1 ? '설비가 멈췄습니다. 차례대로 되돌리세요.' : '까닭은 고쳤습니다. 이제 전원을 켜세요.'), ol);
    }
    if (lock) steps.append(el('p', 'lock', `${down ? '나머지는 ' : ''}공장을 다시 켜야 만질 수 있습니다.`));
    box.replaceChildren(...list.filter(p => on.includes(p.key) ? !down : p.name).map(p => { const yes = on.includes(p.key), b = button(yes ? p.undo : p.name, p.key, !yes, yes ? 'on' : ''); b.disabled = fire || (lock && !yes); return b; }));
    if (kept) ($(`#control [data-key="${kept}"]:enabled`) ?? $('#steps button') ?? $('#props button'))?.focus();      // 글쇠로 누른 사람이 자리를 잃지 않게
    return on.length > 0;
  }

  /** 사고 단추가 보이게 올리고 잠깐 밝힌다. */
  lead() { const c = $('#control'); $('#detail').scrollTop = 0; c.classList.remove('hi'); void c.offsetWidth; c.classList.add('hi'); }

  // ── 고른 설비 ─────────────────────────────────────────────────────────
  /** 자세히 볼 설비를 바꾼다. null이면 닫는다. */
  show(id) {
    if (id === this.focus) return;
    this.focus = id; this.holding = null;
    for (const [k, it] of this.items) { it.b.classList.toggle('on', k === id); it.b.setAttribute('aria-pressed', k === id); }
    const a = this._of(id)[0], hand = changed(this.controls.get(id) ?? CALM)[0]; this.metric = a ? KIND[a.kind].of : hand ? SEEN_AS[hand] : 'kw';
    $('#detail').scrollTop = 0; this._detail(); this._tells(); this._count();
  }

  _detail() {
    const box = $('#detail'), m = this.byId?.get(this.focus), last = this.history.at(-1), r = last?.rows.find(x => x[0] === this.focus);
    box.hidden = !m || !r; if (box.hidden) return;
    const put = (k, v) => { box.querySelector(`[data-v="${k}"]`).textContent = v; }, alarms = this._of(m.id);
    const mark = (k, x, [lo, hi]) => box.querySelector(`[data-v="${k}"]`).classList.toggle('bad', x < lo || x > hi);
    put('name', m.name); put('kind', m.kind); put('kw', num(r[7], 2));
    const chip = box.querySelector('.chip'), work = this.works.has(m.id); chip.textContent = alarms.length ? alarmText(alarms[0]) : work ? '작업 중' : '정상'; chip.classList.toggle('bad', !!alarms.length); chip.classList.toggle('work', work);
    const why = $('#why'); why.hidden = !alarms.length;
    why.replaceChildren(...alarms.map(a => { const p = el('p'); p.append(el('b', '', alarmText(a)), el('span', '', a.calm ? `값이 돌아왔습니다. 확인하는 중 ${a.calm}/3` : this._usual(a.kind, a.id))); const mark = this._mark(a); if (mark) p.append(el('em', a.after == null ? 'self' : '', mark)); return p; }));
    ['R', 'S', 'T'].forEach((p, i) => { put(`v${p}`, num(r[1 + i], 1)); put(`a${p}`, num(r[4 + i], 1)); mark(`v${p}`, r[1 + i], m.range.voltage); mark(`a${p}`, r[4 + i], m.range.current); });
    put('pf', num(r[8], 1)); mark('pf', r[8], this._range(m.id, 'power_factor'));
    put('kvar', num(r[9], 2)); put('kwh', num(r[10], 1));
    this._control(); this._chart(); this._table();
  }

  /** 최근 5분. 초록 띠가 실제 데이터에서 배운 평소 범위다. 정상 작업으로 배운 범위는 빗금으로 넓히고, 배우거나 작업 중이면 안전 한계를 붉은 선으로 긋는다. 전압과 전류는 세 상의 가장 낮은 값부터 높은 값까지를 세로 막대로 그린다. */
  _chart() {
    const s = $('#chart'), c = METRIC[this.metric], [lo, hi] = this.usual[this.metric], [low, high] = this._range(this.focus, this.metric), wide = low < lo || high > hi, X0 = 26, X1 = 288, Y0 = 96, Y1 = 8, many = c.i.length > 1;
    for (const b of $$('[data-metric]')) b.setAttribute('aria-pressed', b.dataset.metric === this.metric);
    const rows = this.history.map(t => ({ ts: t.ts, r: t.rows.find(q => q[0] === this.focus) })).filter(p => p.r); if (!rows.length) return;
    const pts = rows.map(({ ts, r }) => { const v = c.i.map(i => r[i]); return { ts, r, lo: Math.min(...v), hi: Math.max(...v), kind: r[11] }; });
    const limits = wide || this.works.has(this.focus) ? (EDGE[this.metric] ?? []).map(k => this.safe[k]).filter(v => v != null) : [];
    let from = this.metric === 'kw' ? 0 : Math.min(low, ...limits, ...pts.map(p => p.lo)), to = Math.max(high, ...limits, ...pts.map(p => p.hi));
    const step = [1, 2, 5, 10, 20, 50].find(n => (to - from) / n <= 4.6); from = Math.floor(from / step) * step; to = Math.ceil(to / step) * step;
    const x = i => X1 - (pts.length - 1 - i) * (X1 - X0) / (POINTS - 1), y = v => Y0 - (v - from) / (to - from) * (Y0 - Y1);
    pts.forEach((p, i) => { p.x = x(i); p.bad = this.metric === 'kw' || p.kind === 'stuck' ? !!p.kind : p.lo < low || p.hi > high; });
    const strip = (a, b, more) => svg('rect', { x: X0, width: X1 - X0, y: y(b), height: y(a) - y(b), ...more }), hatch = svg('pattern', { id: 'hatch', width: 5, height: 5, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }); hatch.append(svg('rect', { width: 2, height: 5, class: 'hatch' }));
    this.pts = pts; s.replaceChildren(hatch, strip(lo, hi, { class: 'band' })); for (const [a, b] of [[low, lo], [hi, high]]) if (b > a) s.append(strip(a, b, { fill: 'url(#hatch)', class: 'grown' }));
    for (let v = from; v <= to; v += step) { s.append(svg('line', { x1: X0, x2: X1, y1: y(v), y2: y(v), class: v === from ? 'axis' : 'grid' })); const t = svg('text', { x: X0 - 5, y: y(v) + 3.5, 'text-anchor': 'end' }); t.textContent = v; s.append(t); }
    for (const [px, anchor, label] of [[X0, 'start', '5분 전'], [(X0 + X1) / 2, 'middle', wide ? `초록: 평소, 빗금: 배운 범위 (${c.unit})` : `초록 띠: 평소 범위 (${c.unit})`], [X1, 'end', '지금']]) { const t = svg('text', { x: px, y: Y0 + 14, 'text-anchor': anchor }); t.textContent = label; s.append(t); }
    limits.forEach((v, i) => { s.append(svg('line', { x1: X0, x2: X1, y1: y(v), y2: y(v), class: 'limit' })); const at = y(v) + (i || limits.length === 1 ? -3 : 9); if (at > Y0) return; const t = svg('text', { x: X0 + 4, y: at, class: 'limit' }); t.textContent = `안전 한계 ${short(v)}${c.unit}`; s.append(t); });
    if (many) for (const p of pts) s.append(svg('line', { x1: p.x, x2: p.x, y1: y(p.lo), y2: y(p.hi) - .01, class: p.bad ? 'span out' : 'span' }));
    else {
      const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${y(p.hi).toFixed(1)}`).join('');
      s.append(svg('path', { d: line, class: 'line' }));
      for (const p of pts) if (p.bad) s.append(svg('circle', { cx: p.x, cy: y(p.hi), r: 3.4, class: 'fault' }));
      const e = pts.at(-1); if (!e.bad) s.append(svg('circle', { cx: e.x, cy: y(e.hi), r: 4, class: 'end' }));
    }
    this.cross = svg('line', { y1: Y1, y2: Y0, class: 'cross', visibility: 'hidden' }); s.append(this.cross);
  }

  _hover(px) {
    const tip = $('#tip'); if (px === null || !this.pts?.length) { tip.hidden = true; this.cross?.setAttribute('visibility', 'hidden'); return; }
    const p = this.pts.reduce((a, b) => Math.abs(b.x - px) < Math.abs(a.x - px) ? b : a), c = METRIC[this.metric];
    this.cross.setAttribute('x1', p.x); this.cross.setAttribute('x2', p.x); this.cross.setAttribute('visibility', 'visible');
    const say = c.i.length > 1 ? `${num(p.lo, c.digits)}~${num(p.hi, c.digits)} ${c.unit}` : `${num(p.hi, c.digits)} ${c.unit}`;
    tip.hidden = false; tip.replaceChildren(el('b', '', say), el('span', '', p.ts.slice(11, 19))); if (p.kind) tip.append(el('span', 'bad', KIND[p.kind].name));
    const W = tip.parentElement.clientWidth, half = tip.offsetWidth / 2; tip.style.left = `${clamp(p.x / 296 * W, half, W - half)}px`;      // 이상 이름까지 붙어도 잘리지 않게
  }

  _table() {
    const box = $('#table'); if (!box.open) { box.ontoggle = () => this._table(); return; }
    const mean = (r, i) => (r[i] + r[i + 1] + r[i + 2]) / 3;
    box.querySelector('tbody').replaceChildren(...this.pts.slice(-12).reverse().map(p => { const tr = el('tr'); if (p.kind) tr.className = 'bad'; tr.append(el('td', '', p.ts.slice(11, 19)), el('td', '', num(p.r[7], 2)), el('td', '', num(mean(p.r, 1), 1)), el('td', '', num(mean(p.r, 4), 1)), el('td', '', num(p.r[8], 1))); return tr; }));
  }

  /** 데이터가 들어오는지, 쌓이는지. 1초에 몇 번 부른다. */
  feed(live, left) {
    const f = $('#feed'); document.body.classList.toggle('lost', !live);
    const s = this.status; if (!s) return;
    if (!live) { f.textContent = '데이터가 멈췄습니다. 다시 연결하는 중입니다. 계속되면 새로고침해 주세요.'; $('#mini').textContent = '데이터가 멈췄습니다'; }      // 휴대폰에는 목록이 닫혀 있다
    else if (s.error) f.textContent = s.error;
    else f.textContent = `다음 값까지 ${left}초. ${s.file}에 ${num(s.lines, 0)}줄`;
    f.classList.toggle('bad', !live || !!s.error);
    this._left(live, left); this._count();
  }

  /** 건드린 것이 언제부터 값에 나타나고, 언제 저절로 풀리는지. */
  _left(live, wait) {
    const c = this.controls.get(this.focus), t = $('#left'), now = performance.now(); if (!touched(c)) { if (t.textContent) t.textContent = ''; return; }
    const left = Math.max(0, Math.round((c.until - now) / 1000)), said = live && !c.seen ? `${wait}초 뒤 값에 나타남` : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} 뒤 풀림`;
    if (t.textContent !== said) t.textContent = said;
  }

  hint(text) { const h = $('#hint'); if (h.textContent !== text) h.textContent = text; }
  sky(label) { $('#sky').textContent = `하늘: ${label}`; }
  toggle(name, on) { $(`[data-do="${name}"]`)?.setAttribute('aria-pressed', on); }
  start(open) { $('#toast').classList.remove('on'); $('#start').hidden = !open; document.body.classList.toggle('intro', open); $('#start .main').textContent = '계속하기'; }      // 두 번째부터는 도움말로 여는 것

  /** 작은 지도. 위쪽이 북쪽이고, 건물 밖으로 나가면 넓게 보인다. */
  drawMap(player, inside, dt, crane) {
    const c = this.map, g = this.mapPen, dpr = Math.min(2, devicePixelRatio), n = c.clientWidth; if (!n) return;
    if (c.width !== n * dpr) c.width = c.height = n * dpr;
    const k = 1 - Math.exp(-dt * 4); this.reach = mix(this.reach, inside ? 33 : 112, k);
    const s = n / 2 / this.reach, ox = inside ? 0 : clamp(player.pos.x, -70, 70), oz = inside ? 0 : clamp(player.pos.z, -60, 60); this.ox = mix(this.ox ?? ox, ox, k); this.oz = mix(this.oz ?? oz, oz, k);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, n, n); g.translate(n / 2, n / 2); g.scale(s, s); g.translate(-this.ox, -this.oz);
    const rect = (x0, x1, z0, z1, col) => { g.fillStyle = col; g.fillRect(x0, z0, x1 - x0, z1 - z0); };
    rect(-62, 62, 30, 66, '#39444a'); rect(-37, 31, -46, 30, '#39444a'); rect(-400, 400, 72, 82, '#4a565c'); rect(-400, 400, 112, 400, '#2b5366');
    for (const b of [[-59, -37, 38.5, 51.5], [57, 83, -11, 35], [-78, -54, -37, -3]]) rect(...b, '#5a686e');
    rect(-HALL.x, HALL.x, -HALL.z, HALL.z, '#d8ddda'); rect(-3.2, 3.2, -24.4, 30, '#a9cbb9');
    const dot = (x, z, col, r) => { g.fillStyle = col; g.beginPath(); g.arc(x, z, r / s, 0, 7); g.fill(); };
    for (const m of this.machines ?? []) {
      const col = m.fault ? '#d3322d' : m.id === this.focus ? '#1f6fd0' : m.hand ? '#c08a00' : '#4c5a60';
      if (m.w) { const [a, b] = [Math.max(m.d, 1.6) / 2, m.w / 2]; rect(m.x - a, m.x + a, m.z - b, m.z + b, col); } else if (m.live) { rect(-16, 16, crane.z - .5, crane.z + .5, '#e0a600'); dot(m.live.x, m.live.z, col, 3); }
    }
    g.save(); g.translate(player.pos.x, player.pos.z); g.rotate(-player.yaw); g.scale(1 / s, 1 / s);
    g.fillStyle = '#f0b400'; g.strokeStyle = '#1b2226'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -9); g.lineTo(6.5, 7); g.lineTo(0, 3.5); g.lineTo(-6.5, 7); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
}
