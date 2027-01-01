// 오른쪽 위의 종과 알림판. 리포트가 오면 종이 흔들리고, 안 읽은 수가 배지로 붙는다.
// 리포트의 글은 LLM이 쓴 것이다. 언제나 글자로만 넣는다(textContent). 그 안에 태그가 있어도 글자로 보인다.

const $ = s => document.querySelector(s);
export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
export const put = (e, text) => { if (e.textContent !== text) e.textContent = text; };
export const num = (x, d) => x.toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });
/** 첫 문장만. 소수점에서 끊기지 않게 '다.'나 '요.'까지로 본다. */
export const first = text => text.match(/^.+?[다요]\.(?=\s|$)/)?.[0] ?? text;
/** 경보 하나를 가리키는 이름. 서버와 리포트도 같은 모양을 쓴다. */
export const keyOf = a => `${a.id}|${a.kind}|${a.start}`;
export const SMALL = matchMedia('(max-width: 900px), (max-height: 520px)');      // style.css의 휴대폰 화면과 같은 조건

const RULE = '대응 요령', CLAIM = '조치했어요. 확인해 주세요';
const LEVEL = { '지금 바로': 'now', '오늘 안에': 'today', '지켜보기': 'watch' };
const READ = 'twin.read', CHASE = 'twin.chase';
const MOST = 120, FRESH = 600000, NEAR = 300000;     // 알림판에 두는 수. 처음 온 사람에게는 지난 10분 것만 새것이다. 5분 안에 또 난 이상은 앞의 리포트를 같이 쓴다(밀리초)
const when = iso => new Date(`${iso}+09:00`).getTime();
const minutes = r => Math.round((when(r.to) - when(r.from)) / 60000);
const long = s => s < 60 ? `${s}초` : `${Math.floor(s / 60)}분${s % 60 ? ` ${s % 60}초` : ''}`;
const store = {      // 사생활 보호 창처럼 저장이 막힌 브라우저에서는 기억하지 않을 뿐이다
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* 기억하지 않는다 */ } },
};

/** 리포트의 종류를 알리는 색 딱지. 급한 정도, 확인됨(초록), 아직(빨강), 10분(파랑). */
export function tag(r) {
  if (r.type === 'incident') return el('span', `tag ${LEVEL[r.level] ?? 'watch'}`, r.level);
  if (r.type === 'check') return el('span', `tag ${r.ok ? 'sure' : 'not'}`, r.ok ? '확인됨' : '아직');
  return el('span', 'tag ten', `${minutes(r)}분 리포트`);
}
export const waiting = left => left ? `값을 지켜보는 중, ${left}초` : 'AI가 값을 보고 판정하는 중';
/** '조치했어요' 단추. 알리고 나면 남은 초로 바뀐다. on.claim(key), on.claimed(key, left), on.say(text) */
export function claimButton(key, on) {
  const b = el('button', 'claim', CLAIM); b.type = 'button';
  b.addEventListener('click', e => {
    if (e.detail) b.blur(); b.disabled = true; b.textContent = '알리는 중';
    on.claim(key).then(d => on.claimed(key, d.left), err => { on.say(err.message); b.disabled = false; b.textContent = CLAIM; });
  });
  return b;
}

/** 정상 작업에 쓰는 단추. body는 {on: true}, {on: false}, {forget: true}. 거절되면 까닭을 단추 줄 바로 아래에 적는다. on.work(id, body) */
export function workButton(text, id, body, on) {
  const b = el('button', 'job', text); b.type = 'button';
  b.addEventListener('click', e => {
    const row = b.parentElement, old = row.nextElementSibling; if (old?.matches('.no')) old.remove();
    if (e.detail) b.blur(); b.disabled = true;
    on.work(id, body).catch(err => row.after(el('p', 'no', err.message))).finally(() => { b.disabled = false; });
  });
  return b;
}

/** 리포트와 경보를 짝짓는다. 종(Inbox)과 카드(Hud)가 하나씩 갖고 같은 규칙으로 본다. */
export class Cases {
  constructor() { this.incidents = new Map(); this.checks = new Map(); this.until = new Map(); }

  put(r) {
    if (r.type === 'incident') for (const k of r.alarms) { this.incidents.set(k, r); this.checks.delete(k); this.until.delete(k); }
    if (r.type === 'check') for (const k of r.alarms) { this.checks.set(k, r); this.until.delete(k); }
  }
  /** 이 경보의 이상 리포트. 같은 설비의 같은 이상은 몇 분에 한 장만 온다. 제 것이 없으면 5분 안에 온 같은 이상의 것을 쓴다. any면 그 설비의 다른 이상 것이라도. */
  incident(key, any = false) {
    const own = this.incidents.get(key); if (own) return own;
    const [id, kind, start] = key.split('|'), mine = any ? `${id}|` : `${id}|${kind}|`, since = when(start) - NEAR; let best;
    for (const [k, r] of this.incidents) if (k.startsWith(mine) && when(r.at) > since && !(r.no < best?.no)) best = r;
    return best;
  }
  /** 이 경보에 온 가장 새 리포트. 확인은 언제나 이상 리포트보다 나중이다. */
  last(key) { return this.checks.get(key) ?? this.incident(key); }
  /** 누가 조치했다고 알렸다. 한 장에 묶인 경보는 같이 기다린다. */
  claimed(key, left) { for (const k of this.incidents.get(key)?.alarms ?? [key]) this.until.set(k, performance.now() + left * 1000); }
  /** 확인할 때까지 남은 초. 기다리는 중이 아니면 null. 답이 20초 넘게 늦으면 기다리지 않는 것으로 본다. */
  wait(key) {
    const left = (this.until.get(key) - performance.now()) / 1000;
    return left > -20 ? Math.max(0, Math.ceil(left)) : null;
  }
}

export class Inbox {
  constructor(on) {
    this.on = { ...on, claimed: (key, left) => this.claimed(key, left) };
    this.cases = new Cases(); this.notes = new Map(); this.names = new Map(); this.ringing = new Set(); this.excused = new Set(); this.read = null; this.back = null;
    [this.bell, this.badge, this.panel, this.list, this.bubble, this.heard, this.follow] = ['#bell', '#badge', '#inbox', '#notes', '#bubble', '#heard', '#chase'].map($);
    this.bell.addEventListener('click', e => { if (e.detail) this.bell.blur(); this.toggle(!e.detail); });
    this.bell.addEventListener('animationend', () => this.bell.classList.remove('ring'));
    this.panel.querySelector('.x').addEventListener('click', () => this.close());
    this.panel.addEventListener('click', e => { if (e.detail) document.activeElement.blur(); });      // 마우스로 눌렀으면 글쇠는 다시 걷는 데 쓴다
    this.panel.addEventListener('keydown', e => { if (/^(Arrow|Space|Enter|Page|Home|End)/.test(e.code)) e.stopPropagation(); });      // 알림판을 훑는 글쇠로 걷거나 뛰지 않는다
    addEventListener('keydown', e => { if (e.code === 'Escape' && this.opened) { e.stopImmediatePropagation(); this.close(); } }, true);      // Esc는 맨 위에 열린 것부터 닫는다
    this.bubble.addEventListener('click', e => this.show(this.latest, !e.detail));
    for (const [name, stay] of [['pointerenter', true], ['focus', true], ['pointerleave', false], ['blur', false]]) this.bubble.addEventListener(name, () => this._hold(stay));
    this.follow.checked = store.get(CHASE) !== '0';
    this.follow.addEventListener('change', () => store.set(CHASE, this.follow.checked ? '1' : '0'));
    addEventListener('storage', e => { if (e.key === READ && this.read !== null) { this.read = Math.max(this.read, Number(e.newValue)); this._count(); } });      // 다른 탭에서 읽었다
    document.addEventListener('note', e => this.show(e.detail.no, e.detail.keys));      // 가운데 카드에서 '자세히'를 눌렀다
    document.addEventListener('excused', e => { for (const k of e.detail) this.excused.add(k); this._feet(); });      // 정상 작업이라고 해서 꺼진 경보
    setInterval(() => this._tock(), 500);
    this.list.append(el('li', 'none', '아직 온 리포트가 없습니다. 이상이 나거나 10분이 지나면 여기에 옵니다.'));
  }

  /** '이상이 나면 그 설비로 가기' 스위치. */
  get chase() { return this.follow.checked; }
  get opened() { return !this.panel.hidden; }

  // -- 받기 --
  hello(reports, machines) {
    this.names = new Map(machines.map(m => [m.id, m.name]));
    const missed = reports.filter(r => !this.notes.has(r.no)); for (const r of missed) this._add(r);
    if (this.read !== null) { if (missed.length) { this._count(); this._ring(); } return; }      // 끊겼다 다시 이어졌다. 그동안 온 것만 알린다
    const last = reports.at(-1)?.no ?? 0, saved = Number(store.get(READ) ?? NaN);
    this.read = saved <= last ? saved : reports.reduce((no, r) => Date.now() - when(r.at) > FRESH ? r.no : no, 0);      // 처음 왔거나, 리포트가 1번부터 다시 쌓였다
    this._count();
  }

  add(r) {
    if (this.notes.has(r.no)) return;
    this._add(r); this.latest = r.no; this.heard.textContent = `새 리포트. ${r.title}`; this._ring();
    if (this.opened) { this._seen(); return; }
    this._count(); this.more = this.bubble.hidden ? 0 : this.more + 1;      // 한꺼번에 여러 장이 와도 말풍선은 하나다
    const line = el('span'); line.append(tag(r), this.more ? `${r.title} 외 ${this.more}장` : r.title); this.bubble.replaceChildren(line, el('kbd', '', 'N')); this.bubble.hidden = false; this._hold(false);
  }

  /** 지금 울리는 경보. 울리는 동안에만 조치했다고 알릴 수 있다. */
  tick(alarms) {
    const now = alarms.map(keyOf), same = now.length === this.ringing.size && now.every(k => this.ringing.has(k));
    if (!same) { this.ringing = new Set(now); this._feet(); }
  }
  claimed(key, left) { this.cases.claimed(key, left); this._feet(); }

  // -- 열고 닫기 --
  toggle(keys = true) { if (this.opened) this.close(); else this.show(null, keys); }

  /** 알림판을 연다. no를 주면 그 리포트만 펼친다. keys: 글쇠로 열었으면 알림판 안으로 옮겨 간다. */
  show(no = null, keys = false) {
    if (document.body.classList.contains('intro')) return;      // 들어가기 전에는 종이 보이지 않는다
    this.panel.hidden = false; this.bell.setAttribute('aria-expanded', 'true'); this._hide(); document.exitPointerLock?.();
    this._seen();
    const n = this.notes.get(no); if (n) for (const o of this.notes.values()) o.box.open = o === n;
    this.list.scrollTop = n ? n.li.offsetTop - this.list.offsetTop : 0;
    if (keys) { this.back = document.activeElement; ((n?.box ?? this.list).querySelector('summary') ?? this.panel.querySelector('.x')).focus({ preventScroll: true }); }
  }
  close() {
    const inside = this.panel.contains(document.activeElement);
    this.panel.hidden = true; this.bell.setAttribute('aria-expanded', 'false');
    for (const n of this.notes.values()) n.li.classList.remove('new');
    if (inside) { document.activeElement.blur(); this.back?.focus(); } this.back = null;
  }

  // -- 종, 배지, 말풍선 --
  /** 다 읽은 것으로. 새것 표시는 알림판을 닫을 때까지 남겨 둔다. */
  _seen() {
    for (const [no, n] of this.notes) if (no > this.read) n.li.classList.add('new');
    this.read = Math.max(this.read, ...this.notes.keys()); store.set(READ, this.read); this._count();
  }
  _count() {
    const n = [...this.notes.keys()].filter(no => no > this.read).length;
    this.badge.hidden = !n; this.badge.textContent = n > 99 ? '99+' : n; this.bell.classList.toggle('waiting', n > 0);
    this.bell.setAttribute('aria-label', n ? `알림, 안 읽은 것 ${n}개` : '알림');
  }
  _ring() { const c = this.bell.classList; c.remove('ring'); void this.bell.offsetWidth; c.add('ring'); }
  /** 말풍선은 7초 뒤 사라진다. 마우스를 올려 두면 기다린다. */
  _hold(stay) { clearTimeout(this.timer); if (!stay) this.timer = setTimeout(() => this._hide(), 7000); }
  _hide() { clearTimeout(this.timer); this.bubble.hidden = true; }

  // -- 리포트 한 장 --
  _add(r) {
    if (!this.notes.size) this.list.replaceChildren();
    this.cases.put(r);
    const li = el('li', `note ${r.type}`), box = el('details'), top = el('summary'), head = el('span', 'head'), tags = el('span', 'tags'), body = el('div', 'body'), foot = el('div', 'foot');
    head.append(tags, el('span', 'what', { incident: '이상 리포트', check: '조치 확인', period: '' }[r.type]), el('time', '', this._time(r.at)));
    top.append(head, el('b', '', r.title), el('span', 'sub', first(r.problem ?? r.result ?? r.summary)));
    body.append(...{ incident: () => this._incident(r), check: () => this._check(r), period: () => this._period(r) }[r.type](), foot, this._by(r));
    box.append(top, body); li.append(box); this.list.prepend(li); this.notes.set(r.no, { r, li, box, tags, foot, sure: false });
    if (this.notes.size > MOST) { const old = Math.min(...this.notes.keys()); this.notes.get(old).li.remove(); this.notes.delete(old); }
    this._feet();
  }

  /** 오늘 것은 시각만, 지난 것은 날짜도. */
  _time(at) {
    const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }), t = at.slice(11, 16);
    return at.startsWith(today) ? t : `${+at.slice(5, 7)}/${+at.slice(8, 10)} ${t}`;
  }
  _part(title, ...nodes) { return [el('h3', '', title), ...nodes]; }
  _items(list, kind = 'ul') { const u = el(kind); u.append(...list.map(t => el('li', '', t))); return u; }
  _line(name, text) { const p = el('p', 'line'); p.append(el('b', '', name), text); return p; }
  _facts(r) { const d = el('details', 'facts'); d.append(el('summary', '', '본 값'), this._items(r.facts)); return d; }
  _by(r) {
    const who = r.by === RULE ? 'AI가 답하지 못해 대응 요령을 그대로 옮겼습니다.' : `${/gemini/i.test(r.by) ? 'Gemini' : r.by}가 값과 대응 요령만 보고 썼습니다.`;
    return el('p', 'by', `${who} 실제 조치는 담당자가 정합니다.`);
  }

  _incident(r) {
    return [...this._part('무엇이 문제인가', el('p', '', r.problem)), ...this._part('의심되는 까닭', this._items(r.causes)),
      ...this._part('지금 할 일', this._items(r.actions, 'ol')), this._line('그냥 두면', r.risk), this._facts(r)];
  }
  _check(r) {
    return [...this._part(r.claimed ? '조치했다고 알린 뒤의 값' : '경보가 풀린 뒤의 값', el('p', '', r.result)),
      ...this._part(r.ok ? '남은 일' : '다시 할 일', this._items(r.actions, r.ok ? 'ul' : 'ol')), this._line('지켜볼 것', r.watch), this._facts(r)];
  }
  _period(r) {
    const n = r.numbers, dl = el('dl', 'nums'), out = [el('p', 'range', `${r.from.slice(11, 16)}부터 ${r.to.slice(11, 16)}까지`), dl, el('p', '', r.summary)];
    for (const [name, value, unit, more] of [
      ['쓴 전력량', num(n.kwh, 2), 'kWh', n.diff === null ? '' : n.diff ? `앞보다 ${n.diff > 0 ? '+' : ''}${n.diff}%` : '앞과 비슷'], ['평균', num(n.mean, 1), 'kW', n.filled < minutes(r) ? `값 ${n.filled}분 치` : ''],
      ['가장 높은 때', num(n.peak, 1), 'kW', n.peak_at], ['경보', num(n.alarms.reduce((s, a) => s + a.times, 0), 0), '번', '']]) {
      const cell = el('div'), dd = el('dd'); dd.append(el('b', '', value), ` ${unit}`); if (more) dd.append(el('small', '', more)); cell.append(el('dt', '', name), dd); dl.append(cell);
    }
    if (r.points.length) out.push(...this._part('눈에 띈 것', this._items(r.points)));
    if (n.alarms.length) {
      const row = (kind, cells) => { const tr = el('tr'); tr.append(...cells.map(x => el(kind, '', x))); return tr; }, table = el('table'), top = el('thead'), rows = el('tbody');
      top.append(row('th', ['설비', '이상', '처음', '이어진 시간'])); rows.append(...n.alarms.map(a => row('td', [a.name, a.kind, a.at, `${a.secs > 5 ? long(a.secs) : '한 번 튐'}${a.times > 1 ? `, ${a.times}번` : ''}`])));
      table.append(top, rows); out.push(...this._part('울린 경보', table));
    }
    if (r.actions.length) out.push(...this._part('할 일', this._items(r.actions, 'ol')));
    return [...out, this._line('다음에 볼 것', r.next)];
  }

  /** 단추와 확인됨 표시. 경보가 풀리거나, 누가 조치했다고 알리거나, 확인이 오면 달라진다. */
  _feet() { for (const n of this.notes.values()) this._foot(n); }
  _foot(n) {
    const { r } = n, key = r.alarms?.find(k => this.ringing.has(k)) ?? (r.type === 'incident' ? [...this.ringing].find(k => this.cases.incident(k) === r) : undefined), ask = !!key && !r.ok && this.cases.last(key) === r, wait = ask ? this.cases.wait(key) : null;
    n.sure ||= r.type === 'incident' && r.alarms.every(k => this.cases.checks.get(k)?.ok && this.cases.incidents.get(k) === r);
    const job = r.type === 'incident' && r.alarms.some(k => this.excused.has(k)), sig = `${n.sure} ${job} ${ask && key} ${wait !== null}`; if (sig === n.sig) return; n.sig = sig;
    n.tags.replaceChildren(tag(r), ...(n.sure ? [el('span', 'tag sure', '확인됨')] : []), ...(job ? [el('span', 'tag job', '정상 작업')] : []));
    if (n.foot.nextElementSibling.matches('.no')) n.foot.nextElementSibling.remove();
    n.foot.replaceChildren(...(r.ids ?? []).slice(0, 5).map(id => {
      const b = el('button', 'go', r.ids.length > 1 ? this.names.get(id) : '이 설비로 가기'); b.type = 'button';
      b.addEventListener('click', () => { if (SMALL.matches) this.close(); this.on.pick(id); }); return b;
    }));
    if (ask && wait === null) { n.foot.append(claimButton(key, this.on)); if (r.ids.length === 1 && this.on.work) n.foot.append(workButton('정상 작업이에요', r.ids[0], { on: true }, this.on)); }
    if (wait !== null) { const w = el('span', 'wait', waiting(wait)); w.dataset.key = key; n.foot.append(w); }
  }
  /** 남은 초를 줄인다. 답이 너무 늦으면 단추를 되돌린다. */
  _tock() {
    for (const w of this.list.querySelectorAll('.wait')) { const left = this.cases.wait(w.dataset.key); if (left === null) this._feet(); else put(w, waiting(left)); }
  }
}
