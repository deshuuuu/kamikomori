// 2구역 규칙. S.z 안에 이 구역의 상태를 모두 둔다
const sh = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, r3 = () => Math.floor(Math.random() * 3), not = (g) => (g + 1 + Math.floor(Math.random() * 2)) % 3;
export const fresh2 = () => { const g = sh([0, 1, 2, r3()]), a = r3(), b = r3(), c = r3(), d = r3(); return {
  up: 0, rest: 0, bk: sh([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 4).map((s, i) => ({ s, b: r3(), g: g[i], ok: 0 })), // 책: 자리, 셋 중 몇 번째, 손자국(0 당김 1 밀기 2 눕힘)
  wall: sh([0, 1, 2, 3]), sd: sh([0, 1, 2, 3]), sl: ['s', 's', 's', 's'], ink: 0, pg: 0, e3: 0, e4: 0, // wall: 자리마다 걸린 재앙, sd: 종이마다 적힌 날짜
  seen: 0, pin: 0, tm: 0, g: [a, b, c, not(c), 0, d, not(d)], sec: 0, hc: 0, he: 0, win: 0, hold: 0,
  sm: 0, in: 0, lv: 0, bar: [0, 0, 0, 0], rp: sh([0, 1, 2, 3]),
}; };
/* 복도의 실: 세로 실 커튼마다 빈틈이 하나씩 있고, duck이면 가로 실도 걸려 있다. 넷째 구간은 빈틈이 좌우로 움직인다 */
export const HALF = 0.42, LANE = [-0.6, 0, 0.6], PASS = [-7.7, -9.05, -11.1, -12.45, -14.0];
const CZ = [-7.05, -8.4, -9.55, -10.55, -11.8, -12.85, -13.75];
export const curtains = (z, tm = z.tm) => CZ.map((c, i) => ({ z: c, gap: i === 4 ? 0.52 * Math.sin(tm * 0.6) : LANE[z.g[i]], duck: i === 1 || i === 6, move: i === 4 }));
// 몸과 꼬리가 실에 닿았나. 0 멀다, 1 가깝다(방울), 2 닿았다
export function touch(z, tm, e, duck, trail) { let n = 0; for (const c of curtains(z, tm)) { const d = Math.abs(e.z - c.z), off = Math.abs(e.x - c.gap), bad = off > HALF - 0.14 || (c.duck && !duck); if (d < 0.15 && bad) return 2; if (d < 0.5 && bad) n = 1; for (const p of trail) if (Math.abs(p.z - c.z) < 0.05 && Math.abs(p.x - c.gap) > HALF - 0.05) return 2; } return n; }
export const stage2 = (S) => ({ p5: 'shelf', p6: 'scroll', p7: S.z.sec >= 5 ? 'hands' : 'thread', p8: 'gap' }[S.st]);
export function act2(S, r, type, x, solo, { say, first, play }) {
  const z = S.z, c = r === 'c', e = r === 'e';
  if (type === 'page') { z.pg = Math.min(4, z.pg + 1); return; }
  if (type === 'shot3') { if (c && z.pg === 4 && !z.e3) { z.e3 = 1; say(S, 'ev3'); } return; }
  if (S.st === 'p5') {
    if (type === 'up' && e && z.up <= 0 && z.rest <= 0) { z.up = 20; return void first(S, 'up1'); }
    if (type === 'down' && z.up > 0) { z.up = 0; z.rest = 1; return; }
    if (type === 'book' && c && z.up > 0 && x) {
      const b = z.bk.find((q) => q.s === x.s); if (b?.ok) return;
      if (b && b.b === x.b && b.g === x.g) { b.ok = 1; if (z.bk.every((q) => q.ok)) { z.up = 0; S.st = 'p6'; say(S, 'shelf'); } else say(S, 'bookok'); } else if (!b || b.b !== x.b) say(S, b ? 'bookdust' : 'booknone'); else { z.up = 0; z.rest = 5; say(S, 'bookbad'); } // 책을 잘못 고르면 알려만 주고, 동작이 틀리면 내려온다
    } return;
  }
  if (S.st === 'p6') {
    const mine = z.sl.indexOf(r);
    if (type === 'scroll') return void first(S, 'scrollsee');
    if (type === 'slip' && mine < 0 && (z.sl[x] === 's' || typeof z.sl[x] === 'number')) { z.sl[x] = r; return void first(S, 'slip'); }
    if (type === 'chest' && mine >= 0) { z.sl[mine] = 's'; return; }
    if (type === 'hang' && mine >= 0 && [0, 1, 2, 3].includes(x) && !z.sl.includes(x)) {
      z.sl[mine] = x; if (z.sl.every((q) => typeof q === 'number')) { if (z.sl.every((q, k) => z.wall[q] === z.sd[k])) { z.ink = 1; play(S, 'b2'); } else { z.sl = ['s', 's', 's', 's']; say(S, 'slbad'); } }
    } return;
  }
  if (S.st === 'p7') {
    if (type === 'sign' && !z.seen) { z.seen = 1; return play(S, 'thr'); }
    if (type === 'pin' && c && z.seen) { z.pin = 1; return; }
    if (type === 'unpin' && c) { z.pin = z.hc = 0; return; }
    if (type === 'pass' && e && x > z.sec && x <= 5) { z.sec = x; if (x === 1 || x === 3 || x === 5) first(S, 'sec' + x); return; }
    if (type === 'touch' && e && z.sec < 5) { z.pin = z.hc = z.he = 0; z.sec = 0; return play(S, 'bad2'); }
    if (type === 'turn' && c && z.pin) { z.hc = 1; return; }
    if (type === 'hand' && e && z.sec >= 5) { z.he = 1; return; } return;
  }
  if (S.st === 'p8') {
    if (type === 'small' && e && !z.in) { z.sm = z.sm ? 0 : 1; return; }
    if (type === 'gap') return void first(S, 'gap');
    if (type === 'enter' && e && z.sm) { z.in = 1; z.lv = 0; return void first(S, 'gap'); }
    if (type === 'leave' && e) { z.in = 0; z.lv = 0; return; }
    if (type === 'rope' && c && [0, 1, 2, 3].includes(x)) { for (const b of x ? [z.rp[x - 1], z.rp[x]] : [z.rp[0]]) z.bar[b] ^= 1; if (z.lv > 0 && !z.bar[z.lv - 1]) { z.lv = 0; if (!first(S, 'fall')) say(S, 'fall2'); } else say(S, 'rope'); return; }
    if (type === 'climb' && e && z.in && z.lv < 4 && z.bar[z.lv]) { z.lv++; return; }
    if (type === 'ring' && e && z.lv === 4) { z.in = 0; z.sm = 0; return play(S, 'b4'); }
    if (type === 'pot' && e && z.sm && !z.e4) { z.e4 = 1; return play(S, 'mem2', 'p8'); }
  }
}
export function tick2(S, dt, solo, { say, play }) {
  const z = S.z; let ch = false;
  if (S.st === 'p5') { if (z.up > 0) { z.up = Math.max(0, z.up - dt); ch = true; if (!z.up) { z.rest = 5; say(S, 'updown'); } } else if (z.rest > 0) { z.rest = Math.max(0, z.rest - dt); ch = true; } }
  if (S.st === 'p7') { z.tm += dt; ch = true; if (z.hc && z.he) { z.win = 0; z.hold += dt; if (z.hold >= 3) { z.sm = 1; z.hold = z.pin = 0; play(S, 'b3'); } } else { z.hold = 0; if (z.hc || z.he) { z.win += dt; if (z.win > 1 && !solo) { z.hc = z.he = z.win = 0; say(S, 'late'); } } else z.win = 0; } }
  return ch;
}
const n = Number.isFinite, four = (a, f) => Array.isArray(a) && a.length === 4 && a.every(f), k4 = (x) => [0, 1, 2, 3].includes(x);
export const valid2 = (z) => !!z && typeof z === 'object' && ['up', 'rest', 'ink', 'pg', 'e3', 'e4', 'seen', 'pin', 'tm', 'sec', 'hc', 'he', 'win', 'hold', 'sm', 'in', 'lv'].every((k) => n(z[k])) && four(z.wall, k4) && four(z.sd, k4) && four(z.rp, k4) && four(z.bar, n) && four(z.sl, (x) => x === 's' || x === 'c' || x === 'e' || k4(x)) && four(z.bk, (b) => b && Number.isInteger(b.s) && b.s >= 0 && b.s < 8 && [0, 1, 2].includes(b.b) && [0, 1, 2].includes(b.g)) && Array.isArray(z.g) && z.g.length === 7 && z.g.every((x) => [0, 1, 2].includes(x)) && z.lv >= 0 && z.lv <= 4 && z.pg >= 0 && z.pg <= 4;
