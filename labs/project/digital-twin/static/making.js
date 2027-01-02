// 기록은 making.json 하나다. 글은 모두 textContent 로 넣는다. 그림은 실제 공장의 3D 장면과 화면을 오려 낸 것이고, 어느 말에 붙일지는 기록의 show 가 정한다
const el = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const put = (parent, ...kids) => (parent.append(...kids), parent);
/** `이렇게` 감싼 것은 파일이나 명령의 이름이다. */
const para = (text) => { const p = el('p'); text.split('`').forEach((t, i) => t && p.append(i % 2 ? el('code', '', t) : t)); return p; };
const $ = (s) => document.querySelector(s);
const hm = (stamp) => stamp.slice(11, 16);
const ms = (stamp) => new Date(stamp.replace(' ', 'T')).getTime();
const COUNT = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'];
const SHOT = '(화면 그림)';        // 강사가 그림을 붙여 보낸 말

// 이름: [파일, 너비, 높이, 설명, 크기, 아래에 적을 말]
const PICS = {
  gate: ['gate', 1400, 497, '활짝 열린 1공장 정문. 안쪽으로 설비가 보인다'],
  control: ['ui-control', 616, 718, '조작판. 통나무 빼기, 전원 끄기, 전압 올리기 같은 단추와 전압, 부하, 역률을 바꾸는 막대가 있다', 'small'],
  card: ['ui-card', 1200, 608, 'PM-3 과전류 경보 카드. 지금 값과 평소 범위, 4.2초 만에 잡았다는 것, AI가 쓴 까닭과 할 일 세 가지가 나온다', 'mid'],
  inbox: ['ui-inbox', 776, 1120, '알림 판. 10분 리포트, 조치 확인, 이상 리포트가 시각과 함께 쌓여 있다', 'small'],
  log: ['log', 1120, 667, '통나무가 낀 프레스. 연기가 나고 둘레의 바닥 선이 빨갛게 바뀌었다'],
  box: ['box', 842, 637, '던진 상자가 낀 분쇄기. 연기가 난다', 'mid'],
  fire: ['fire', 846, 1020, '불이 난 사출 성형기. 검은 연기가 높이 솟는다', 'small'],
  snap: ['snap', 1120, 961, '줄이 끊어진 크레인. 9,000 kg 짐이 바닥에 떨어져 금이 갔다', 'mid'],
  rain: ['rain', 1900, 1413, '스프링클러가 터져 공장 전체에 물이 쏟아지고 비상등이 켜진 모습', 'wide'],
  before: ['before', 1440, 900, '바꾸기 전의 이 화면. 검은 바탕에 흰 글씨이고 오른쪽 위에 숫자를 모은 판이 있다', 'mid', '바꾸기 전의 모습'],
};
const KINDS = [['press', 545, 409, '프레스', 1], ['crusher', 560, 398, '분쇄기', 2], ['dryer', 392, 489, '원료 건조기', 1], ['molding', 560, 341, '사출 성형기', 4], ['panel', 499, 544, '분전반', 3], ['crane', 560, 314, '천장 크레인', 1], ['lamp', 293, 256, '천장 조명', 1]];
const WARN = '<svg viewBox="0 0 46 46" aria-hidden="true"><path d="M23 4 44 41H2z" fill="#f6c500" stroke="#000" stroke-width="3.6" stroke-linejoin="round"/><path d="M23 16v12.5M23 33.2v3.6" stroke="#000" stroke-width="4.4"/></svg>';
const SAFE = '<svg viewBox="0 0 46 46" aria-hidden="true"><rect x="3" y="3" width="40" height="40" fill="#14713a"/><path d="m12.5 23.5 7.5 7.5 14-15.5" fill="none" stroke="#fff" stroke-width="5"/></svg>';

function image([file, w, h, alt], lazy = true) {
  const i = el('img');
  Object.assign(i, { width: w, height: h, alt, decoding: 'async' }); if (lazy) i.loading = 'lazy';
  if (file === 'rain') { i.srcset = 'making.rain-s.webp 900w, making.rain.webp 1900w'; i.sizes = '(max-width: 700px) 100vw, 1000px'; }
  i.src = `making.${file}.webp`; return i;
}
/** 말에 붙는 그림. 없으면 null. */
function picture(name) {
  if (name === 'kinds') {
    const box = el('div', 'pic kinds');
    for (const [file, w, h, kind, n] of KINDS) box.append(put(el('figure'), image([`k-${file}`, w, h, '']), put(el('figcaption'), el('b', '', kind), `${n}대`)));
    return box;
  }
  const p = PICS[name]; if (!p) return null;
  const box = put(el('figure', `pic ${p[4] ?? ''}`), image(p)); if (p[5]) box.append(el('figcaption', '', p[5])); return box;
}
const facts = (rows) => rows.map(([name, value, more]) => { const dd = el('dd', '', value); if (more) dd.append(el('small', '', more)); return put(el('div'), el('dt', '', name), dd); });

// ── 얼마나 걸렸나 ──
function jobs(d) {
  const t = d.total, box = $('#jobs'), most = Math.max(...d.changes.map((c) => c.secs)), half = 1800 / most * 100, tip = $('#tip');
  $('#when > h2').append(el('span', '', `${t.said}번 말했고,`), ' ', el('span', '', `${t.text.took} 걸렸습니다`));
  const axis = el('span');
  for (let s = 0; s <= most + 60; s += 1800) { const i = el('i', '', s ? [s >= 3600 ? `${Math.floor(s / 3600)}시간` : '', s % 3600 ? '30분' : ''].filter(Boolean).join(' ') : '처음 말한 때'); i.style.left = `${s / most * 100}%`; axis.append(i); }
  box.append(put(el('li', 'axis'), axis)); axis.parentElement.setAttribute('aria-hidden', 'true');
  for (const c of d.changes) {
    const a = el('a'), rail = el('span', 'rail'), run = el('u'); a.href = `#${c.key}`; rail.setAttribute('aria-hidden', 'true'); rail.style.setProperty('--half', `${half}%`);
    run.style.width = `${c.secs / most * 100}%`; rail.append(run);
    for (const x of c.asked) {
      const f = el('i'); f.style.left = `${Math.min(c.secs, (ms(x.at) - ms(c.start)) / 1000) / most * 100}%`;
      f.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse') return;
        const text = x.parts.map((p) => p.say).join(' ').replace(/\s+/g, ' ');
        tip.replaceChildren(el('b', '', hm(x.at)), text.length > 90 ? `${text.slice(0, 88)}...` : text); tip.hidden = false;
        const r = f.getBoundingClientRect(), b = $('#when').getBoundingClientRect();
        tip.style.left = `${Math.max(8, Math.min(r.left - b.left, b.width - tip.offsetWidth - 20))}px`; tip.style.top = `${r.top - b.top - tip.offsetHeight - 10}px`;
      });
      f.addEventListener('pointerleave', () => { tip.hidden = true; });
      rail.append(f);
    }
    const took = el('span', 'took', c.text.took); took.style.left = run.style.width; rail.removeAttribute('aria-hidden'); rail.append(took);
    a.append(put(el('span', 'name'), el('b', '', c.title), el('small', '', c.text.when.replace(/ ~ .*/, '에 시작'))), rail);
    box.append(put(el('li'), a));
  }
  $('.sum dl').append(...facts([['쓴 모델', t.models.join(', ')], ['강사가 한 말', `${t.said}번`], ['읽은 토큰', t.text.read, `그중 캐시 ${t.text.cached}`], ['쓴 토큰', t.text.wrote]]));
  $('.token').textContent = d.token;
}

// ── 변경점 하나 ──
function change(c) {
  const box = el('article', 'change wrap'), talk = el('ol', 'talk');
  box.id = c.key;
  const head = put(el('header'), el('h2', '', c.title), put(el('dl', 'nums'), ...facts([['시각', c.text.when], ['걸린 시간', c.text.took], ['모델', c.models.join(', ')], ['읽은 토큰', c.text.read, `그중 캐시 ${c.text.cached}`], ['쓴 토큰', c.text.wrote]])));
  if (c.done === false) head.append(el('p', 'doing', '아직 만드는 중입니다. 숫자가 더 늘어납니다.'));
  for (const a of c.asked) a.parts.forEach((p, i) => {
    const li = el('li', i ? 'turn' : 'turn first'), say = el('p', 'say'), left = el('div'), got = el('div', 'got'), pic = picture(p.show), shown = p.say.includes(SHOT);
    li.id = `${c.key}-${a.at.slice(11).replaceAll(':', '')}-${i + 1}`;      // 같은 분에 두 번 말한 때도 있어서 초까지 넣는다
    say.append(el('span', '', p.say.replace(SHOT, '').replace(/ *\n */g, '\n').trim())); left.append(say); if (shown) left.append(el('p', 'with', '화면을 찍은 그림도 함께 보냈습니다'));
    got.append(...(p.got.length ? p.got.map(para) : [el('p', 'yet', '아직 만드는 중입니다.')]));
    put(li, el('time', '', i ? '' : hm(a.at)), left, got);
    if (pic) (p.show === 'kinds' || p.show === 'rain' ? li : got).append(pic);
    talk.append(li);
  });
  box.append(head, talk);
  const notes = [['처음에 안 됐던 것', c.fixed, WARN], ['확인한 방법', c.checked, SAFE]].filter(([, t]) => t);
  if (notes.length) box.append(put(el('div', 'notes'), ...notes.map(([name, text, svg]) => { const n = el('details', 'note'), s = el('span'); s.innerHTML = svg; n.open = !matchMedia('(max-width: 700px)').matches; return put(n, put(el('summary'), s, name), para(text)); })));      // 휴대폰에서는 접어 둔다
  if (c.people.length > 1) box.append(people(c));
  return box;
}
/** 누가 언제부터 언제까지 일했나. 검은 줄이 겹치는 만큼 함께 일한 것이다. */
function people(c) {
  const from = ms(c.start), all = ms(c.end) - from, body = el('tbody'), n = c.people.length - 1;
  const head = put(el('tr'), ...['맡은 이', '걸린 시간', '읽은 토큰', '그중 캐시', '쓴 토큰'].map((t) => { const h = el('th', '', t); h.scope = 'col'; return h; }));
  for (const p of c.people) {
    const who = put(el('th'), el('b', '', p.name)), line = el('span', 'span'), i = el('i'); who.scope = 'row';
    i.style.left = `${Math.max(0, (ms(p.start) - from) / all * 100)}%`; i.style.width = `${Math.max(1, (ms(p.end) - ms(p.start)) / all * 100)}%`;
    put(who, put(line, i), `${hm(p.start)} ~ ${hm(p.end)}`);
    body.append(put(el('tr'), who, ...[['took', '걸린 시간'], ['read', '읽은 토큰'], ['cached', '그중 캐시'], ['wrote', '쓴 토큰']].map(([k, name]) => { const td = el('td', '', p.text[k]); td.dataset.name = name; return td; })));
  }
  return put(el('details', 'who'), el('summary', '', `누가 얼마나 일했나: 본체와 작업자 ${COUNT[n] ?? n}`), put(el('table'), put(el('thead'), head), body));
}

// ── 따라다니는 차례 ──
function follow(changes) {
  const links = new Map(changes.map((c) => { const a = el('a', '', c.short); a.href = `#${c.key}`; $('#bar ol').append(put(el('li'), a)); return [c.key, a]; })), row = $('#bar ol');
  const mark = () => {
    const now = changes.filter((c) => document.getElementById(c.key).getBoundingClientRect().top < innerHeight * .45).at(-1)?.key;
    for (const [key, a] of links) {
      if ((key === now) === a.hasAttribute('aria-current')) continue;
      a.toggleAttribute('aria-current', key === now); if (key !== now) continue;
      a.setAttribute('aria-current', 'true'); row.scrollTo({ left: a.offsetLeft - row.offsetLeft - 20 });      // 좁은 화면에서는 지금 읽는 곳이 보이게 밀어 준다
    }
    if (!now) row.scrollTo({ left: 0 });
  };
  let due = 0; addEventListener('scroll', () => { due ||= requestAnimationFrame(() => { due = 0; mark(); }); }, { passive: true }); mark();
}

try {
  const r = await fetch('making.json');
  if (!r.ok) throw new Error(r.status);
  const d = await r.json();
  $('.lede').textContent = d.lede; jobs(d); $('#made').append(...d.changes.map(change)); $('#how').append(...d.how.map((t) => el('li', '', t)));
  $('#all').hidden = false; follow(d.changes);
  if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });      // 주소에 붙은 곳으로
} catch (e) { console.error(e); $('#fail').hidden = false; }
