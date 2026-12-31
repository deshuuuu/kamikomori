// 게임 규칙. 화면과 통신을 모르는 순수한 상태 기계라서 혼자/온라인이 같은 규칙을 쓴다
import { SCENES } from './script.js';
import { fresh2, act2, tick2, stage2 } from './rules2.js';
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const fresh = () => ({
  v: 1, id: Math.floor(Math.random() * 1e9), ld: 0, ch: 1, z: null, st: 'lobby', sc: '', i: 0, ok: '', back: '', ev: [0, ''], a: { c: 0, e: 0 },
  sealed: 0, pc: [0, 1, 0, 1], cab: 0, lift: 0, rest: 0, grab: 0, gr: 0, // pc: 0 가려짐 1 드러남 2 주움. 방석, 구멍, 장식장, 이불장
  note: shuffle([0, 1, 2, 3]).map((k, n) => ({ x: 130 + (n % 2) * 340, y: 90 + Math.floor(n / 2) * 200, r: [1, 2, 3, 2][k] })), nd: 0,
  tl: shuffle([0, 1, 2, 3]), pk: [0, 0, 0, 0], seq: 0, tip1: 0, e1: 0, e2: 0, // 글자: 바람 불 물 땅
  inn: 0, tb: 0, cup: ['s', 's', 's', 's'], cd: 0, // 잔: 학 솔 달 파도 / 자리: 0 북 1 동 2 남 3 서
  real: Math.random() < 0.5 ? 0 : 1, hc: 0, he: 0, hold: 0, n2: 0, dr: 0, key: 0, once: '', hint: {},
});
const say = (S, k) => { S.ev = [S.ev[0] + 1, k]; };
const first = (S, k) => { if (S.once.includes(`|${k}|`)) return false; S.once += `|${k}|`; say(S, k); return true; };
const play = (S, sc, back = '') => { S.back = back; S.sc = sc; S.st = 'scene'; S.i = 0; S.ok = ''; S.hc = S.he = S.grab = S.hold = 0; };
const kit2 = { say, first, play };
export const stage = (S) => (S.ch === 2 ? stage2(S) : S.st === 'p1' ? (S.nd ? 'peel' : S.pc.every((x) => x === 2) ? 'join' : 'find') : { p2: 'cups', p3: 'seal', p4: 'fire' }[S.st]);
const took = (S, k) => { S.pc[k] = 2; const n = S.pc.filter((x) => x === 2).length; if (n === 4) say(S, 'all4'); else if (!first(S, 'piece1')) say(S, 'piece'); };
export const SLICE = 74; // 쪽지 한 조각의 간격
export function noteDone(N) { return N.every((p, k) => p.r === 0 && Math.abs(p.x - N[0].x) < 2 && Math.abs(p.y - N[0].y - k * SLICE) < 2); }

export function act(S, r, type, x, solo) {
  const play_ = /^p[1-8]$/.test(S.st);
  if (type === 'chapter' && S.st === 'lobby') { S.ch = x === 2 ? 2 : 1; return; }
  if ((type === 'start' && S.st === 'lobby' && S.ch === 2) || (type === 'ch2' && S.st === 'end' && S.ch === 1)) { S.ch = 2; S.z = fresh2(); S.sealed = 1; S.hint = {}; return play(S, 'a1'); }
  if (type === 'start' && S.st === 'lobby') return play(S, 'c1');
  if (type === 'next' && S.st === 'scene' && x === S.sc + S.i) {
    return step(S);
  }
  if (type === 'skip' && S.st === 'scene' && x === S.sc) { S.i = SCENES[S.sc].lines.length - 1; step(S); return; }
  if (type === 'retry' && S.st === 'bad') { S.st = S.ch === 2 ? 'p7' : 'p3'; S.hold = 0; return; }
  if (type === 'again' && S.st === 'end') { const a = S.a, ev = S.ev[0], v = S.v; Object.assign(S, fresh(), { a, v, ev: [ev, ''] }); return; }
  if (!play_) return;
  if (type === 'hint') { const k = stage(S); S.hint[k] = Math.min(3, (S.hint[k] || 0) + 1); return; }
  if (type === 'release') { if (r === 'c') S.hc = S.grab = 0; else { S.he = 0; } if (S.z) S.z['h' + r] = 0; return; }
  if (S.ch === 2) return act2(S, r, type, x, solo, kit2);
  if (S.st === 'p1') {
    if (type === 'cushion' && S.pc[0] < 2) return took(S, 0);
    if (type === 'hole' && S.pc[1] < 2) { if (r === 'c') return took(S, 1); return first(S, 'hole'); }
    if (type === 'cab' && !S.cab) { if (r === 'e') { S.cab = 1; S.pc[2] = 1; say(S, 'cab'); } return; }
    if (type === 'cabpiece' && S.pc[2] === 1) return took(S, 2);
    if (type === 'lift' && S.pc[3] < 2) {
      if (r === 'c') { if (S.lift > 0) { S.grab = 1; return; } return first(S, 'heavy'); }
      if (S.lift <= 0 && S.rest <= 0) { S.lift = 10; S.gr = 0; first(S, 'lift'); } return;
    }
    if (type === 'piece' && S.pc.every((p) => p === 2) && !S.nd) {
      const N = S.note, p = N[x.i]; if (!p) return; Object.assign(p, { x: x.x, y: x.y, r: ((x.r % 4) + 4) % 4 });
      if (p.r === 0) for (const d of [-1, 1]) { const q = N[x.i + d]; if (q && q.r === 0 && Math.abs(q.x - p.x) < 34 && Math.abs(q.y - d * SLICE - p.y) < 26) { p.x = q.x; p.y = q.y - d * SLICE; break; } }
      if (noteDone(N)) { S.nd = 1; say(S, 'note'); } return;
    }
    if (type === 'seen') return first(S, 'seen');
    if (type === 'shot' && !S.e1) { S.e1 = 1; say(S, 'ev1'); return; }
    if (type === 'peel' && r === 'c' && !S.pk[x]) {
      if (!S.nd) return say(S, S.pc.every((p) => p === 2) ? 'early2' : 'early'); // 쪽지를 맞추기 전에는 떼지 못한다
      if (!S.tip1) { S.tip1 = 1; return; }
      if (S.tl[x] === S.seq) { S.pk[x] = 1; S.seq++; if (S.seq === 4) { S.inn = 1; S.st = 'p2'; say(S, 'open'); } else if (S.seq === 1) say(S, 'peel'); else say(S, ''); }
      else { S.pk = [0, 0, 0, 0]; S.seq = 0; say(S, 'hot'); } return;
    }
  }
  if (S.st === 'p2') {
    if (type === 'paint') return first(S, r === 'c' ? 'paint' : 'moon');
    if (type === 'table' && r === 'e' && !S.tb) { S.tb = 1; say(S, 'table'); return; }
    if (type === 'cup' && S.cup[x] === 's' && !S.cup.includes(r)) { S.cup[x] = r; return; }
    if (type === 'seat' && S.tb) {
      const mine = S.cup.indexOf(r), there = S.cup.indexOf(x);
      if (mine >= 0 && there < 0) S.cup[mine] = x; else if (mine < 0 && there >= 0) S.cup[there] = r; else return;
      if (S.cup.every((q) => typeof q === 'number')) { if (S.cup.join() === '0,3,2,1') { S.cd = 1; S.st = 'p3'; say(S, 'boxes'); } else { S.cup = ['s', 's', 's', 's']; say(S, 'cupbad'); } } return;
    }
  }
  if (S.st === 'p3' || S.st === 'p4') { if (type === 'memory' && r === 'e' && !S.e2) { S.e2 = 1; const b = S.st; return play(S, 'mem', b); } }
  if (S.st === 'p3') {
    if (type === 'read' && r === 'e') return first(S, x === S.real ? 'green' : 'warn');
    if (type === 'box' && r === 'c') { if (x !== S.real) return play(S, 'bad'); S.hc = 1; first(S, 'count'); return; }
    if (type === 'lever' && r === 'e') { S.he = 1; return; }
  }
  if (S.st === 'p4') {
    if (type === 'note2') { S.n2 = 1; return first(S, 'note2'); }
    if (type === 'warm' && r === 'e') return first(S, 'warm');
    if (type === 'drawer') { if (x < S.dr) return; if (x === S.dr) { S.dr++; if (S.dr === 4) { S.key = 1; play(S, 'end'); } } else { S.dr = 0; say(S, 'drawbad'); } }
  }
}
function step(S) {
  S.ok = ''; const sc = SCENES[S.sc]; S.i++;
  if (S.sc === 'c1' && S.i >= 28) S.sealed = 1;
  if (S.i >= sc.lines.length) { if (S.sc === 'c1') S.sealed = 1; S.st = S.back || sc.next; S.sc = ''; S.i = 0; }
}
// 시간이 흐르는 것들. 바뀐 게 있으면 true
export function tick(S, dt, solo) {
  if (S.ch === 2) return /^p/.test(S.st) && tick2(S, dt, solo, kit2);
  let ch = false;
  if (S.st === 'p1') {
    if (S.lift > 0) {
      const b = S.lift; S.lift = Math.max(0, S.lift - dt); ch = true;
      if (S.grab) { S.gr += dt; if (S.gr >= 2.4) { S.grab = 0; S.lift = 0; took(S, 3); return true; } }
      if (b > 4 && S.lift <= 4) first(S, 'hurry');
      if (S.lift === 0) { S.rest = 5; S.grab = 0; S.gr = 0; say(S, 'drop'); }
    } else if (S.rest > 0) { S.rest = Math.max(0, S.rest - dt); ch = true; }
  }
  if (S.st === 'p3') { if (S.hc && S.he) { S.hold += dt; ch = true; if (S.hold >= 3) play(S, 'c3'); } else if (S.hold > 0) { S.hold = 0; ch = true; } }
  return ch;
}
