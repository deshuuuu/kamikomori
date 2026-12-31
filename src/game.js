import * as THREE from 'three';
import { SCENES, CAPS, HINTS, MOVES } from './script.js';
import { fresh, act, tick, stage, SLICE } from './rules.js';
import { makeLobby } from './lobby.js';
import { makeWorld, makeActor, SEATS, BOX, LEVER, TAL, FIRE } from './world.js';
import { makeWorld2 } from './world2.js';
import { makeZone2 } from './zone2.js';
import { SYM, GLY, NW, STRIP, noteStrip, glyph, canvas } from './draw.js';
import { connect, join, valid, HELP, INVITE, invite, atRoom, DEV } from './net.js';
import * as BGM from './music.js';
const $ = (i) => document.getElementById(i), PI = Math.PI, NAME = { c: '치에', e: '에비나', p: '신관', y: '젊은 신관' }, other = (r) => (r === 'c' ? 'e' : 'c');
const store = { get(k) { try { return JSON.parse(localStorage.getItem('mansion1:' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('mansion1:' + k, JSON.stringify(v)); return true; } catch { return false; /* 저장이 막힌 브라우저 */ } } };

/* ---------- 소리 ---------- */
let ac = null; const audio = () => { try { ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); BGM.start(ac); } catch { ac = null; } return ac; };
function tone(f, d, { type = 'sine', v = 0.12, to = f, at = 0 } = {}) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); }
function noise(d, { v = 0.2, f = 900, at = 0 } = {}) { if (!ac) return; const n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; l.type = 'lowpass'; l.frequency.value = f; g.gain.value = v; s.connect(l).connect(g).connect(ac.destination); s.start(ac.currentTime + at); }
const sfx = { shutter(ev) { noise(0.05, { f: 6000, v: 0.25 }); noise(0.06, { f: 4000, v: 0.2, at: 0.09 }); if (ev) { tone(880, 0.3, { at: 0.15 }); tone(1320, 0.5, { at: 0.27 }); } }, slam() { for (let i = 0; i < 3; i++) noise(0.4, { f: 260, v: 0.9, at: i * 0.42 }); }, bell(v = 0.2) { tone(620, 2.2, { v }); tone(1240, 1.6, { v: v * 0.5 }); tone(1874, 1, { v: v * 0.25 }); }, paper() { noise(0.18, { f: 3500, v: 0.14 }); }, good() { [523, 659, 784].forEach((f, i) => tone(f, 0.5, { at: i * 0.11, v: 0.09 })); }, bad() { tone(190, 0.5, { type: 'triangle', to: 90, v: 0.2 }); }, drag() { noise(0.7, { f: 320, v: 0.5 }); }, tick() { tone(700, 0.05, { v: 0.05 }); } };

/* ---------- 상태 ---------- */
let S = fresh(), me = 'c', solo = false, owner = false, net = null, code = '', playing = false, authority = true, mood = {}, lastEv = 0, seenKey = '', nAct = Date.now(), queue = [], chatN = 0, heard = {}, saveT = 0, shots = 0;
const P = { c: { x: 0, z: 1.9, ry: PI, pitch: 0, ph: 0 }, e: { x: 0, z: -1.4, ry: 0, pitch: 0, ph: 0 } }, G = { c: { x: 0, z: 1.9, ry: PI }, e: { x: 0, z: -1.4, ry: 0 } };
const reach = { c: 0, e: 0 }, WALK = { c: null, e: null }, PO = { c: 'idle', e: 'idle' };
const send = (type, x) => { // 내 행동. 상태를 맡았으면 바로, 아니면 상대에게
  if (authority) { take(me, type, x, solo); changed(); } else { queue.push([++nAct, type, x ?? null]); queue = queue.slice(-20); net.set({ q: queue }); }
};
const take = (r, type, x, alone) => (type === 'load' ? restore(x) : type === 'restart' ? !playing && restore(fresh(), true) : act(S, r, type, x, alone));
function changed() { S.v++; if (net) net.set({ S }); const n = Date.now(); if (n - saveT > 400 || S.st === 'end') { saveT = n; store.set(solo ? 'solo' : 'r' + code, S); } }
function sync() { // 온라인: 누가 상태를 맡는지, 상대의 행동과 위치
  const ps = net.peers(); if (!ps.length) { mateRole = null; return; }
  const was = authority; authority = ps[0].sameTab; const mate = ps.find((p) => !p.sameTab);
  if (!authority) { const T = ps[0].presence.S; if (valid(T, SCENES) && (T.v !== S.v || was)) { S = structuredClone(T); queue = queue.filter((q) => q[0] > S.a[me]); } }
  else if (!was) changed();
  $('mate').textContent = !mate ? (playing ? `상대와 연결이 끊겼어요. ${code} 코드로 다시 들어오면 이어져요.` : '') : ''; $('mate').hidden = !$('mate').textContent;
  mateRole = null; if (!mate) return; const m = mate.presence, r = m.role === 'c' || m.role === 'e' ? m.role : null; mateRole = r;
  if (heard.p !== mate.peer) { heard.p = mate.peer; heard.m = 0; } if (r && Array.isArray(m.m)) for (const q of m.m.slice(-6)) if (Array.isArray(q) && Number.isFinite(q[0]) && q[0] > heard.m && typeof q[1] === 'string') { heard.m = q[0]; chat(r, q[1].slice(0, 200), false); }
  if (r && r !== me) {
    if (Array.isArray(m.p) && m.p.length === 4 && m.p.every(Number.isFinite)) { const g = G[r]; [g.x, g.z, g.ry] = m.p; P[r].ph = m.p[3]; }
    if (Number.isFinite(m.k) && m.k !== heard.k) { if (heard.k !== undefined) reach[r] = performance.now(); heard.k = m.k; }
    if (authority && Array.isArray(m.q)) { let n = 0; for (const q of m.q.slice(0, 20)) if (Array.isArray(q) && Number.isFinite(q[0]) && q[0] > S.a[r] && typeof q[1] === 'string') { S.a[r] = q[0]; if (!['next', 'skip', 'load', 'restart'].includes(q[1]) || !lead()) try { take(r, q[1], q[2], false); } catch { /* 잘못된 행동은 버린다 */ } n++; } if (n) changed(); }
    mateDrag = Array.isArray(m.d) && m.d.length === 4 && m.d.every(Number.isFinite) && m.d[0] >= 0 && m.d[0] < 4 ? m.d : null;
  }
  return mate;
}

/* ---------- 화면 ---------- */
const R = new THREE.WebGLRenderer({ antialias: true }); R.setPixelRatio(Math.min(devicePixelRatio, 1.75)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; $('stage').append(R.domElement);
await Promise.race([Promise.all([document.fonts?.load('700 41px "Gowun Batang"', '바람땅불물작년').catch(() => {}), document.fonts?.load('700 40px "Gowun Dodum"', '치에에비나').catch(() => {})]), new Promise((r) => setTimeout(r, 2500))]);
await document.fonts.load('800 40px KamiTitle', '勅令').catch(() => {}); // 부적과 제목 글꼴
const tw0 = performance.now(), W1 = makeWorld(R); let W = W1, W2 = null; const A = { c: makeActor('c'), e: makeActor('e') }; W.scene.add(A.c, A.e); const cam = new THREE.PerspectiveCamera(64, 1, 0.05, 40);
const size = () => { R.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); board(); }; addEventListener('resize', size);
let capQ = [], capT = 0; const captions = (list) => { capQ = list.map((x) => x); capT = 0; };
let mateRole = null, said = []; function chat(r, t, mine) { // 지난 말은 흐려져 숨고, 입력칸을 열면 다시 다 보인다
  const L = $('log'), d = document.createElement('p'), b = document.createElement('b'); d.className = mine ? 'mine' : 'theirs'; b.textContent = NAME[r]; d.append(b, ' ' + t); L.append(d); while (L.children.length > 50) L.firstChild.remove(); L.scrollTop = 1e6; setTimeout(() => d.classList.add('old'), 14000); if (!mine) sfx.tick(); }
function talk() { // 채팅창 자리: 대기 화면에서는 방 안, 장면에서는 왼쪽 위, 게임 중에는 왼쪽 아래
  const T = $('talk'), room = !playing, on = !!net && (playing || !!mateRole); if (T.hidden === on) T.hidden = !on; if (!on) return; const home = room ? $('m-room') : document.body; if (T.parentNode !== home) { if (room) $('go').before(T); else $('toast').before(T); } const c = room ? 'room' : /^p/.test(S.st) ? 'play' : 'over'; if (T.className !== c) T.className = c; }
let toastT = 0; const toast = (t) => { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { $('toast').hidden = true; }, 4200); };
const tip = (t) => { $('tip').textContent = 'TIP: ' + t; $('tip').hidden = false; setTimeout(() => { $('tip').hidden = true; }, 9000); sfx.good(); };

/* ---------- 겹쳐 뜨는 창: 쪽지, 그림, 글자판 ---------- */
$('toast').before($('veil')); // 창은 처음 화면에서도 뜬다
let open = null, drag = null, mateDrag = null, bs = 1; const BW = 900, BH = 520, strips = [0, 1, 2, 3].map(noteStrip);
strips.forEach((c, i) => { c.className = 'strip'; c.dataset.i = i; c.tabIndex = 0; c.setAttribute('role', 'button'); c.setAttribute('aria-label', `찢어진 쪽지 ${i + 1}. 누르면 돌아가요`); $('board').append(c); });
function board() { const w = Math.min(innerWidth - 24, 900, (innerHeight - 170) * (BW / BH)); bs = w / BW; $('board').style.width = w + 'px'; $('board').style.height = (w * BH) / BW + 'px'; if (open === 'note') place(); }
function place() { S.note.forEach((n, i) => { const c = strips[i], p = drag?.i === i ? drag : mateDrag?.[0] === i ? { x: mateDrag[1], y: mateDrag[2], r: mateDrag[3] } : n; c.style.transform = `translate(${(p.x - 10) * bs}px,${(p.y - 20) * bs}px) rotate(${p.r * 90}deg)`; c.style.width = (NW + 20) * bs + 'px'; c.style.height = (STRIP + 40) * bs + 'px'; c.classList.toggle('held', drag?.i === i || mateDrag?.[0] === i); }); $('noteMsg').textContent = S.nd ? '바람이 처음, 땅이 마지막. 불은 물보다 먼저.' : '끌어서 옮기고, 눌러서 돌리세요. 찢어진 글자가 이어지면 붙어요.'; }
strips.forEach((c, i) => {
  c.onpointerdown = (e) => { if (S.nd) return; e.preventDefault(); c.setPointerCapture(e.pointerId); const n = S.note[i]; drag = { i, x: n.x, y: n.y, r: n.r, sx: e.clientX, sy: e.clientY, ox: n.x, oy: n.y, mv: 0 }; };
  c.onpointermove = (e) => { if (drag?.i !== i) return; const dx = (e.clientX - drag.sx) / bs, dy = (e.clientY - drag.sy) / bs; drag.mv = Math.max(drag.mv, Math.hypot(dx, dy)); if (drag.mv > 6) { drag.x = Math.max(-60, Math.min(BW - NW + 60, drag.ox + dx)); drag.y = Math.max(-10, Math.min(BH - STRIP + 10, drag.oy + dy)); net?.set({ d: [i, Math.round(drag.x), Math.round(drag.y), drag.r] }); } place(); };
  c.onpointerup = c.onpointercancel = () => { if (drag?.i !== i) return; const d = drag; drag = null; if (d.mv <= 6) { d.r = (d.r + 1) % 4; d.x = d.ox; d.y = d.oy; } net?.set({ d: null }); Object.assign(S.note[i], { x: Math.round(d.x), y: Math.round(d.y), r: d.r }); send('piece', { i, x: Math.round(d.x), y: Math.round(d.y), r: d.r }); sfx.paper(); place(); };
  c.onkeydown = (e) => { const m = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key], n = S.note[i]; if ((!m && e.key !== 'Enter' && e.key !== ' ') || S.nd) return; e.preventDefault(); e.stopPropagation(); send('piece', { i, x: n.x + (m ? m[0] : 0), y: n.y + (m ? m[1] : 0), r: m ? n.r : n.r + 1 }); place(); };
});
$('art').append(W.art); W.art.setAttribute('role', 'img'); W.art.setAttribute('aria-label', '위에서 내려다본 그림. 상 둘레에 얼굴이 긁힌 네 사람. 왼쪽 학 잔, 오른쪽 달 잔, 아래 솔 잔, 위 파도 잔');
GLY.map((g, k) => ({ g, k })).sort((a, b) => [2, 0, 3, 1].indexOf(a.k) - [2, 0, 3, 1].indexOf(b.k)).forEach(({ g, k }) => { const f = document.createElement('figure'), c = canvas(150, 150, (x) => glyph(x, k, 75, 75, 50)), t = document.createElement('figcaption'); t.textContent = g; f.append(c, t); $('glyphs').append(f); });
function show(id) { if (id !== 'save') sure = ''; const was = open; open = id; if (id) unlock(); else if (was) setTimeout(lock, 0); for (const k of ['note', 'pic', 'gly', 'read', 'book', 'save']) $('w-' + k).hidden = k !== id; $('veil').hidden = !id; if (id === 'note') board(); if (id) keys.clear(); if (id) $('w-' + id).querySelector('.x')?.focus({ preventScroll: true }); }
document.querySelectorAll('.x').forEach((b) => { b.onclick = () => show(null); }); $('veil').onclick = (e) => { if (e.target === $('veil')) show(null); };
const read = (t, s, pic) => { $('readI').replaceChildren(...(pic ? [pic] : [])); $('readT').textContent = t; $('readS').textContent = s || ''; show('read'); };

/* ---------- 조사할 수 있는 것들 ---------- */
const SEAT = ['안쪽 방 쪽 자리', '해 뜨는 쪽 자리', '정원 쪽 자리', '해 지는 쪽 자리'];
function items() {
  if ((S.ch === 2 && !!S.z)) return Z2.items();
  const L = [], add = (x, y, z, l, f, rg = 1.9) => l && L.push({ x, y, z, l, f, rg }), c = me === 'c', T = [W.table.position.x, W.table.position.z], q = S.st;
  if (q === 'p1') {
    if (S.pc[0] < 2) add(-2.3, 0.1, 1.05, '방석을 들춘다', () => { sfx.paper(); send('cushion'); });
    if (S.pc[1] < 2) add(-3.95, 0.25, -0.55, c ? '구멍에 손을 넣는다' : '구멍을 들여다본다', () => { sfx.paper(); send('hole'); if (!c) toast('안쪽에 종이가 있다. 구멍이 좁아 손이 들어가지 않는다.'); });
    if (!S.cab) add(2.85, 0.4, -2.05, c ? '장식장을 민다' : '꼬리로 장식장을 민다', () => { if (c) return toast('넘어진 장식장이다. 무거워서 꿈쩍도 하지 않는다. 뒤에 뭔가 끼어 있다.'); sfx.drag(); send('cab'); });
    if (S.pc[2] === 1) add(3.05, 0.05, -2.35, '쪽지를 줍는다', () => { sfx.paper(); send('cabpiece'); }, 2.1);
    if (S.pc[3] < 2) { if (c) add(-2.95, 0.6, -1.95, S.grab ? '손을 뺀다' : S.lift > 0 ? '밑에 손을 넣는다' : '이불장을 민다', () => { if (S.grab) return send('release'); if (S.lift <= 0) toast('밑에 종이가 보이지만, 이불장이 너무 무겁다.'); send('lift'); }); else add(-2.95, 0.6, -1.95, S.lift > 0 ? null : S.rest > 0 ? `쉬는 중 (${Math.ceil(S.rest)}초)` : '꼬리로 이불장을 든다', () => { if (S.rest <= 0) { sfx.drag(); send('lift'); } }); }
    if (S.pc.every((x) => x === 2)) add(T[0], 0.4, T[1], S.nd ? '쪽지를 다시 읽는다' : '쪽지를 맞춘다', () => show('note'), 2);
    if (c && P.c.ph) TAL.forEach((x, i) => { if (!S.pk[i]) add(x, i % 2 ? 1.28 : 1.42, -2.92, '부적을 뗀다', () => send('peel', i), 1.6); });
    else add(0, 1.2, -2.95, c ? '장지문을 살핀다' : '장지문을 살핀다', () => toast(c ? '밀어도 열리지 않는다. 휴대폰으로 비춰 보면 뭔가 보일지도 모른다.' : '부적의 기운이 느껴진다. 손을 대면 델 것 같다.'), 1.7);
  }
  if (q === 'p2') {
    add(0, 1.45, -6.1, '그림을 살핀다', () => { send('paint'); $('picMsg').textContent = c ? '얼굴이 전부 긁혀 있다. 어느 쪽이 북쪽인지는 적혀 있지 않다.' : '오래전 이 상에 둘러앉던 날들이 떠오른다. 나는 늘 남쪽, 정원이 가장 잘 보이는 자리에서 달 잔을 썼다.'; show('pic'); }, 2.6);
    if (!S.tb) add(T[0], 0.4, T[1], c ? '상을 민다' : '꼬리로 상을 바로 세운다', () => { if (c) return toast('바닥에 네모난 홈이 있다. 상을 거기 맞춰야 할 것 같은데, 무거워서 밀리지 않는다.'); sfx.drag(); send('table'); }, 2);
    const mine = S.cup.indexOf(me); S.cup.forEach((w, k) => { if (w === 's' && mine < 0) add(-0.55 + k * 0.37, 0.8, -5.95, `${SYM[k]} 잔을 든다`, () => { sfx.tick(); send('cup', k); }, 1.7); });
    if (S.tb) SEATS.forEach(([a, b], k) => { const at = S.cup.indexOf(k); if (mine >= 0 && at < 0) add(a * 0.45, 0.4, b * 0.45, `${SEAT[k]}에 놓는다`, () => { sfx.tick(); send('seat', k); }, 1.8); if (mine < 0 && at >= 0) add(a * 0.45, 0.4, b * 0.45, `${SYM[at]} 잔을 집는다`, () => { sfx.tick(); send('seat', k); }, 1.8); });
  }
  if ((q === 'p3' || q === 'p4') && !S.e2) add(0, 0.42, 0.42, c ? '달 잔을 본다' : '달 잔을 다시 살핀다', () => (c ? toast('달이 그려진 잔이다. 이것만 유난히 많이 닳아 있다.') : send('memory')), 1.6);
  if (q === 'p3') {
    BOX.forEach(([x, z], k) => add(x, 0.4, z + 0.15, c ? (S.hc && k === S.real ? '손을 뗀다' : '상자의 홈에 손을 댄다') : '상자의 글을 읽는다', () => { if (c) { if (S.hc && k === S.real) return send('release'); hold = { x: P.c.x, z: P.c.z }; return send('box', k); } send('read', k); read(k === S.real ? '초록을 지닌 자가 봉인을 연다' : '손대는 자의 목숨을 거둔다', '요괴 글자로 적혀 있다. 치에에게는 보이지 않는다.'); }, 1.5));
    add(LEVER[0], 0.5, LEVER[1], c ? '돌림추를 민다' : S.he ? '꼬리를 뗀다' : '꼬리로 돌림추를 누른다', () => { if (c) return toast('쇠로 된 추다. 두 손으로 밀어도 움직이지 않는다.'); if (S.he) return send('release'); hold = { x: P.e.x, z: P.e.z }; sfx.drag(); send('lever'); });
  }
  if (q === 'p4') {
    FIRE.forEach((x, k) => add(x, 0.3, 2.45, `${SYM[k]} 화로를 살핀다`, () => { if (c) return toast('재만 남은 화로다. 겉으로는 다 똑같아 보인다.'); if (!heat) return toast('꺼진 화로다. 열 감지를 켜면 뭔가 보일 것 같다.'); send('warm'); toast(`${SYM[k]} 화로: ` + ['손이 델 만큼 뜨겁다.', '꽤 뜨겁다.', '미지근하다.', '거의 식었다.'][k]); }, 1.7));
    add(3.62, 1.05, 1.55, '쪽지를 읽는다', () => { send('note2'); read('불을 끈 차례를 거꾸로 되짚어라', '부적의 쪽지와 같은 글씨체다.'); }, 1.6);
    [0, 1, 2, 3].forEach((k) => { if (S.dr <= k) add(3.42, 0.72 - Math.floor(k / 2) * 0.42, 1.7 + (k % 2 ? 1 : -1) * 0.31, `${SYM[k]} 서랍을 연다`, () => { sfx.tick(); send('drawer', k); }, 1.6); });
  }
  return L;
}

/* ---------- 조작 ---------- */
const cv = R.domElement; const keys = new Set(); let look = null, stick = null, cur = null, heat = false, hold = null; const typing = () => document.activeElement?.tagName === 'INPUT' && document.activeElement.type !== 'range';
/* 시점 감도: 첫 화면, Esc를 눌렀을 때의 안내, [ ] 키로 바꾼다. 기기에 저장한다 */
let sens = 1; const setSens = (v, save = true) => { sens = Math.round(Math.max(0.2, Math.min(3, Number(v) || 1)) * 10) / 10; for (const l of document.querySelectorAll('.sens')) { l.children[0].value = sens; l.children[1].textContent = sens.toFixed(1); } if (save) store.set('sens', sens); }; setSens(store.get('sens') ?? 1, false); for (const l of document.querySelectorAll('.sens')) { l.children[0].oninput = (e) => setSens(e.target.value); l.children[0].onchange = (e) => e.target.blur(); }
const free = () => playing && /^p[1-8]$/.test(S.st) && !open, touch = matchMedia('(pointer:coarse)').matches; document.body.classList.toggle('touch', touch);
const doAct = () => { audio(); if (free() && cur) { reach[me] = performance.now(); net?.set({ k: Date.now() }); cur.f(); } }, phone = (on) => { if (me !== 'c' || !S.sealed) return; P.c.ph = on ? 1 : 0; sfx.tick(); turn = null;
  if (on && S.st === 'p7') turn = { ry: PI, pitch: -0.06 };
  if (on && S.st === 'p1') { const p = P.c, v = new THREE.Vector3(0, 1.35, -2.92).project(cam); if (v.z > 1 || Math.abs(v.x) > 0.55 || Math.abs(v.y) > 0.6) turn = { ry: Math.atan2(0 - p.x, -2.92 - p.z), pitch: Math.atan2(1.35 - A.c.userData.eye, Math.hypot(p.x, p.z + 2.92)) }; if (!S.once.includes('|seen|')) send('seen'); } }; // 카메라를 들면 부적 쪽으로 시선이 따라간다
let turn = null, locked = false, noLock = false, lockTry = 0, raw = true; // raw: 커서를 거치지 않은 마우스 값. 안 되는 기기에서는 보통 방식으로 돌아간다
/* 브라우저가 커서를 가운데로 되돌릴 때 엉뚱하게 큰 값이 한 번 섞인다. 흐름에서 혼자 튀는 값은 버리고, 다음 값도 같은 쪽으로 크면 진짜 빠른 움직임으로 본다 */
const flow = { avg: 0, at: 0, x: 0, y: 0, held: false, from: 0 }, steady = (x, y, now) => { const m = Math.hypot(x, y), f = flow; if (now - f.from < 80) return false; if (now - f.at > 500) { f.avg = 0; f.held = false; } f.at = now; const same = f.held && x * f.x + y * f.y > 0 && m > 0.4 * Math.hypot(f.x, f.y); if (m > 70 && m > 5 * (f.avg + 5) && !same) { f.held = true; f.x = x; f.y = y; return false; } f.held = false; f.avg = f.avg * 0.7 + m * 0.3; return true; };
const lock = () => { if (touch || locked || noLock || !free()) return; const bad = () => { if (++lockTry > 2 && !lock.ok) noLock = true; }; try { const r = cv.requestPointerLock(raw ? { unadjustedMovement: true } : undefined); r?.catch?.((e) => { if (raw && e?.name === 'NotSupportedError') { raw = false; try { cv.requestPointerLock()?.catch?.(bad); } catch { bad(); } } else bad(); }); } catch { noLock = true; } }, unlock = () => { if (document.pointerLockElement) document.exitPointerLock(); };
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === cv; if (locked) { lock.ok = true; flow.from = performance.now(); flow.avg = 0; flow.held = false; } }); document.addEventListener('pointerlockerror', () => { if (++lockTry > 2 && !lock.ok) noLock = true; });
document.addEventListener('mousemove', (e) => { if (!locked || !free() || !steady(e.movementX, e.movementY, performance.now())) return; const p = P[me], mx = Math.max(-250, Math.min(250, e.movementX)), my = Math.max(-250, Math.min(250, e.movementY)), s = 0.0023 * sens * (P.c.ph && me === 'c' ? 0.7 : 1); if (Math.abs(mx) + Math.abs(my) > 3) turn = null; p.ry -= mx * s; p.pitch = Math.max(-1.35, Math.min(1.25, p.pitch - my * s)); });
document.addEventListener('mousedown', (e) => { if (!locked || !free()) return; if (e.button === 0) P.c.ph && me === 'c' && !cur ? shoot() : doAct(); if (e.button === 2) phone(!P.c.ph); }); addEventListener('contextmenu', (e) => { if (playing) e.preventDefault(); });
function swap() { if (!solo || !free()) return; if (P.c.ph && !((S.ch === 2 && !!S.z) && S.z.pin)) P.c.ph = 0; me = other(me); heat = false; hold = null; keys.clear(); toast(`지금은 ${NAME[me]}`); }
// 방장은 방을 만든 사람이다. 나가 있는 동안만 남은 사람이 대신한다. (authority는 진행 상태를 계산하는 쪽일 뿐 방장과 무관하다)
const lead = () => { const m = !solo && net?.peers().find((p) => !p.sameTab); if (!m) return true; const h = m.presence.h === 1; return h !== owner ? owner : authority; };
function next() { audio(); if (S.st === 'scene' && lead()) { sfx.tick(); send('next', S.sc + S.i); lock(); } }
function shoot() { if (!P.c.ph || !free()) return; if ((S.ch === 2 && !!S.z)) { const [n, t] = Z2.shoot(cam); shots++; sfx.shutter(n); $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on'); if (n) send('shot3'); else toast(t); return; } const f = cam.getWorldDirection(new THREE.Vector3()); let ev = false; if (S.st === 'p1') TAL.forEach((x, i) => { if (S.pk[i]) return; const d = new THREE.Vector3(x, i % 2 ? 1.28 : 1.42, -2.92).sub(cam.position), l = d.length(); if (l < 1.5 && d.normalize().dot(f) > 0.955) ev = true; }); shots++; const n = ev && !S.e1; sfx.shutter(n); $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on'); if (n) send('shot'); else toast(ev ? '이미 찍어 둔 부적이다.' : S.st === 'p1' ? '찰칵. 더 가까이서 찍으면 글자가 보일 것 같다.' : '찰칵.'); }
addEventListener('keydown', (e) => {
  if (typing()) { if (e.key === 'Escape') document.activeElement.blur(); return; } if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (!$('talk').hidden && !e.repeat && (e.code === 'KeyT' || (e.code === 'Enter' && free()))) { e.preventDefault(); keys.clear(); $('say').focus({ preventScroll: true }); $('log').scrollTop = 1e6; return; }
  const k = e.code; if (open) { if (open === 'book' && /^(Digit|Numpad)[123]$/.test(k)) { document.querySelector(`#w-book [data-g="${k.slice(-1) - 1}"]`).click(); return; } if (k === 'Escape' || (k === 'KeyE' && open !== 'note')) { show(null); e.preventDefault(); } return; }
  if (S.st === 'scene' && playing) { if ((k === 'Space' || k === 'Enter' || k === 'KeyE') && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { next(); e.preventDefault(); } return; } if (!free()) return;
  if (/^(Key[WASD]|Arrow|Shift)/.test(k)) { keys.add(k); e.preventDefault(); } if (e.repeat) return;
  if (k === 'BracketLeft' || k === 'BracketRight') { setSens(sens + (k === 'BracketLeft' ? -0.1 : 0.1)); toast(`시점 감도 ${sens.toFixed(1)}`); } if (k === 'KeyE') doAct(); if (k === 'KeyF') phone(!P.c.ph); if (k === 'Space') { e.preventDefault(); shoot(); } if (k === 'KeyQ') swap(); if (k === 'KeyG' && me === 'e' && !(S.ch === 2 && S.z)) show('gly'); if (k === 'KeyC' && (S.ch === 2 && !!S.z)) Z2.toggleDuck(); if (k === 'KeyV' && (S.ch === 2 && !!S.z)) Z2.toggleSmall(); if (k === 'KeyR') $('b-hint').click(); if (k === 'KeyB' && me === 'e') $('b-third').click(); if (k === 'KeyM') $('b-bgm').click(); if (k === 'KeyP' && keeper()) { e.preventDefault(); saves(); } if (k === 'KeyH' && me === 'e' && (S.st === 'p4' || (S.ch === 2 && !!S.z))) heat = !heat;
});
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
cv.onclick = () => { if (!look && performance.now() - downT < 400) lock(); }; let downT = 0; cv.onpointerdown = (e) => { audio(); downT = performance.now(); if (typing()) document.activeElement.blur(); if (!free() || locked) return; if (e.pointerType === 'mouse' && !noLock) return; cv.setPointerCapture(e.pointerId); look = { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0 }; };
cv.onpointermove = (e) => { if (look?.id !== e.pointerId) return; const s = sens * (e.pointerType === 'touch' ? 0.0062 : 0.0046), dx = e.clientX - look.x, dy = e.clientY - look.y, p = P[me]; look.x = e.clientX; look.y = e.clientY; look.m += Math.abs(dx) + Math.abs(dy); turn = null; p.ry -= dx * s; p.pitch = Math.max(-1.25, Math.min(1.1, p.pitch - dy * s)); };
cv.onpointerup = (e) => { if (look?.id === e.pointerId) { if (look.m < 6) { aim((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); doAct(); } look = null; } }; cv.onpointercancel = () => { look = null; };
const st = $('stick'), knob = st.firstElementChild; st.onpointerdown = (e) => { st.setPointerCapture(e.pointerId); stick = { x: 0, y: 0 }; mv(e); }; const mv = (e) => { if (!stick) return; const b = st.getBoundingClientRect(); let x = (e.clientX - b.x - b.width / 2) / (b.width / 2), y = (e.clientY - b.y - b.height / 2) / (b.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick = { x, y }; knob.style.transform = `translate(${x * 34}px,${y * 34}px)`; }; st.onpointermove = mv; st.onpointerup = st.onpointercancel = () => { stick = null; knob.style.transform = ''; };
$('b-act').onclick = doAct; $('b-phone').onclick = () => phone(!P.c.ph); $('b-shot').onclick = shoot; $('b-swap').onclick = swap; $('b-gly').onclick = () => show('gly'); $('b-duck').onclick = () => Z2.toggleDuck(); $('b-small').onclick = () => Z2.toggleSmall(); document.querySelectorAll('#w-book [data-g]').forEach((b) => { b.onclick = () => { const p = pickBook; show(null); if (p) { sfx.tick(); send('book', { s: p[0], b: p[1], g: +b.dataset.g }); } }; }); $('b-heat').onclick = () => { heat = !heat; }; $('next').onclick = next; $('skip').onclick = () => { audio(); if (lead()) send('skip', S.sc); lock(); }; $('scene').onclick = (e) => { if (!e.target.closest('button')) next(); }; $('b-bgm').onclick = () => { audio(); const v = !BGM.playing().on; BGM.toggle(v); store.set('bgm', v); $('b-bgm').setAttribute('aria-pressed', !v); }; $('retry').onclick = () => { audio(); send('retry'); }; $('again').onclick = () => { send('again'); leave(); };
$('b-hint').onclick = () => { const k = stage(S), n = S.hint[k] || 0; if (n < 3) send('hint'); const m = Math.min(3, n + 1); read(`힌트 ${m}/3`, HINTS[k].slice(0, m).join('\n\n')); };
$('chat').onsubmit = (e) => { e.preventDefault(); const t = $('say').value.trim(); if (!t || !net) return; $('say').value = ''; if (playing) $('say').blur(); said = [...said, [Math.max(Date.now(), (said.at(-1)?.[0] || 0) + 1), t.slice(0, 200)]].slice(-6); net.set({ m: said }); chat(me, t, true); };
document.querySelectorAll('#hud button').forEach((b) => b.addEventListener('pointerup', () => b.blur()));

let aimAt = null; const aim = (x, y) => { aimAt = new THREE.Vector2(x, y); pick(); aimAt = null; };
function pick() { // 화면 한가운데(또는 누른 곳)에서 가장 가까운 것
  cur = null; if (!free()) return; const p = P[me], c = aimAt || { x: 0, y: 0 }, v = new THREE.Vector3(); let best = aimAt ? 0.4 : 0.62;
  for (const it of items()) { if (Math.hypot(it.x - p.x, it.z - p.z) > it.rg) continue; v.set(it.x, it.y, it.z).project(cam); if (v.z > 1) continue; const d = Math.hypot((v.x - c.x) * Math.min(1.4, cam.aspect), v.y - c.y); if (d < best) { best = d; cur = it; } }
}

/* ---------- 컷신 카메라 ---------- */
const POS = { c1: { c: [0, 2.7, PI], e: [0, -1.4, 0] }, mem: { c: [-1.25, 1.35, 1.75], e: [0, 0.98, PI] }, bad: { c: [0, 0, 0], e: [2.3, 1.9, -2.2] }, c3: { c: [-0.55, -0.75, PI / 2], e: [0.95, -0.75, -PI / 2] }, end: { c: [1.75, -0.75, PI / 2], e: [1.9, 0.35, PI / 2 + 0.3] } };
let pickBook = null; const Z2 = makeZone2({ get S() { return S; }, get me() { return me; }, get solo() { return solo; }, get heat() { return heat; }, get third() { return back(); }, get W() { return W; }, get authority() { return authority; }, P, G, A, sfx, noise, toast, read, send, tip, phone, stage: () => stage(S), book(s, b) { pickBook = [s, b]; show('book'); } }); Object.assign(POS, Z2.POS);
function zone() { const two = playing && (S.ch === 2 && !!S.z); const w = two ? (W2 ||= (() => { const n = makeWorld2(R); Z2.attach(n); return n; })()) : W1; if (w !== W) { W = w; W.scene.add(A.c, A.e); } }
const at = new THREE.Vector3(), cp = new THREE.Vector3(); let shotKey = '';
function sceneCam(key, t) {
  const C = A.c.position, E = A.e.position, f = (a, d, sd, h) => { const r = a.rotation.y; return [a.position.x + Math.sin(r) * d + Math.cos(r) * sd, h, a.position.z + Math.cos(r) * d - Math.sin(r) * sd]; }, hd = (a) => a.userData.H * 0.925;
  const K = ((S.ch === 2 && !!S.z) && Z2.cam(key, f, hd)) || { door: [[1.15, 1.0, -2.5], [0, 1.15, 2.9]], over: [[C.x + 0.55, 1.72, C.z + 1.0], [E.x, 1.1, E.z]], eb: [f(A.e, 1.4, 0.34, 1.68), [E.x, hd(A.e) - 0.4, E.z]], eb2: [f(A.e, 0.95, -0.16, 1.6), [E.x, hd(A.e) - 0.2, E.z]], ch: [f(A.c, 1.35, -0.36, 1.44), [C.x, hd(A.c) - 0.38, C.z]], side: [[(C.x + E.x) / 2 + (S.sc === 'c1' ? 3.3 : 0.4), 1.45, (C.z + E.z) / 2 + (S.sc === 'c1' ? 0 : 2.6)], [(C.x + E.x) / 2, 0.82, (C.z + E.z) / 2]], top: [[0, 2.62, -0.25], [0, 0, -0.45]], memory: [[2.35, 2.05, 2.5], [0, 0.55, 0]], table: [[1.35, 1.15, 1.5], [0, 0.42, 0]], seal: [[BOX[S.real][0] + 0.45, 1.5, BOX[S.real][1] + 1.35], [BOX[S.real][0], 0.35, BOX[S.real][1]]], heat: [[E.x, 1.72, E.z], [C.x, 1.25, C.z]], study: [[0.1, 1.7, 0.75], [3.9, 1.15, -0.4]] }[key] || [[3, 1.5, 0], [0, 1, 0]];
  cp.set(...K[0]); at.set(...K[1]); cam.position.copy(cp).x += Math.sin(t * 0.35) * 0.025; cam.lookAt(at); const w = K[2] || { top: 84, eb2: 44, eb: 50, ch: 50, study: 58 }[key] || 60, fv = cam.aspect < 0.8 ? w * 1.22 : w; if (cam.fov !== fv) { cam.fov = fv; cam.updateProjectionMatrix(); }
}
function fx(k) { mood.mood = k === 'memory' ? 'memory' : k ? (['red', 'now'].includes(k) ? '' : mood.mood) : mood.mood; mood.red = k === 'slam' || k === 'red'; if (k === 'cold') mood.cold = 1; if (k === 'slam') { sfx.slam(); mood.cold = 1; } if (k === 'snap3') { for (let i = 0; i < 3; i++) setTimeout(() => { sfx.shutter(); W.flash.intensity = 60; }, i * 520); } if (k === 'bell') { sfx.bell(0.4); mood.dim = 0; } if (k === 'burn') sfx.bad(); if (k === 'green') { sfx.good(); mood.pin = 1; A.e.userData.glow.intensity = 5; } if (k === 'study') sfx.paper(); if (k === 'enter' || k === 'start') noise(0.3, { f: 300, v: 0.3 }); $('black').hidden = k !== 'black'; if ((S.ch === 2 && !!S.z)) Z2.fx(k); }

/* ---------- 에비나의 3인칭 ---------- 꼬리까지 보이게 뒤쪽 위에서 본다. 벽에 닿으면 당겨 온다 */
let third = false, camD = 0; const back = () => third && me === 'e' && playing && !(S.ch === 2 && !!S.z && S.z.in);
const behind = (eye) => { const p = P.e, two = S.ch === 2 && !!S.z, sm = two && S.z.sm, far = sm ? 0.9 : 2.5, dx = Math.sin(p.ry), dz = Math.cos(p.ry); let d = 0.25; for (let q = 0.35; q <= far; q += 0.07) { if (!W.free(S, p.x - dx * q, p.z - dz * q) && !W.free(S, p.x - dx * (q + 0.5), p.z - dz * (q + 0.5))) break; d = q; }
  camD += (d - camD) * 0.18; const top = two && p.z < -4.9 && p.z > -14 ? 2.04 : 2.45, y = Math.min(top, eye + (sm ? 0.3 : 0.55) + Math.max(0, -p.pitch) * camD * 0.7), look = sm ? 0.05 : 0.75; cam.position.set(p.x - dx * camD, y, p.z - dz * camD); cam.lookAt(p.x + dx * 0.9, look + p.pitch * 2.2, p.z + dz * 0.9); };

/* ---------- 반복 ---------- */
let lineT = 0, stepW = 0, T0 = performance.now(), sendT = 0, tickT = 0, bellT = 0, prev = { c: [0, 0], e: [0, 0] }, key = '';
function follow() { // 상태가 바뀐 순간에 한 번씩 할 일
  const k = S.st + S.sc + S.i; if (k !== key) { if ((solo || net) && (/^p/.test(S.st) || (S.st === 'end' && S.ch === 1))) autosave();
    const was = key; key = k; lineT = 0; if (S.st === 'scene') { const l = SCENES[S.sc].lines[S.i]; if (S.i === 0) { $('tip').hidden = $('toast').hidden = true; mood = S.sealed ? { cold: 0 } : {}; show(null); P.c.ph = 0; heat = false; for (const r of ['c', 'e']) { const q = POS[S.sc][r]; WALK[r] = null; Object.assign(P[r], { x: q[0], z: q[1], ry: q[2], pitch: 0, y: 0 }); Object.assign(G[r], { x: q[0], z: q[1], ry: q[2] }); } } $('who').textContent = l.who ? NAME[l.who] : ''; $('who').hidden = !l.who; $('dlg').className = l.who ? 'd-' + l.who : 'd-n'; $('line').textContent = l.t; unlock(); { const mv = MOVES[S.sc] || {}, seq = was === 'scene' + S.sc + (S.i - 1); for (let i = seq ? S.i : 0; i <= S.i; i++) { const m = mv[i]; if (!m) continue; for (const r of ['c', 'e']) { if (m[r]) PO[r] = m[r]; const g = m.go?.[r]; if (g) { if (i === S.i) WALK[r] = g; else { WALK[r] = null; Object.assign(P[r], { x: g[0], z: g[1], ry: g[2] }); } } } } } fx(l.fx); captions([]); }
    else { if (S.st === 'bad') { const two = (S.ch === 2 && !!S.z); $('badT').textContent = two ? '길을 전하지 못했다' : '경고를 전하지 못했다'; $('badS').textContent = two ? '배드엔딩: 열린 문' : '배드엔딩: 닿지 않은 경고'; $('retry').textContent = two ? '복도 입구에서 다시 시도' : '봉인함 앞에서 다시 시도'; } $('black').hidden = true; mood = {}; if ((S.ch === 2 && !!S.z) && /^p/.test(S.st) && was) { keys.clear(); if (was.startsWith('scene') || was.startsWith('bad')) Z2.enter(was); } A.e.userData.glow.intensity = 0; if (was.startsWith('scene')) { keys.clear(); if (S.st === 'p3' || S.st === 'p1') for (const r of ['c', 'e']) Object.assign(G[r], { x: P[r].x, z: P[r].z, ry: P[r].ry }); } if (S.st === 'p3' && was === 'p20') tip('익숙한 물건은 다시 한번 살펴보세요.'); if (S.st === 'end') { const two = (S.ch === 2 && !!S.z), a = two ? S.z.e3 : S.e1, b = two ? S.z.e4 : S.e2, n = a + b; $('endT').textContent = `${(S.ch === 2 && !!S.z) ? 2 : 1}구역 끝`; $('endS').textContent = two ? (DEV ? '다음은 물이 지키는 문이에요. 아직 만드는 중이에요.' : '데모는 여기까지예요. 다음은 물이 지키는 문이에요. 플레이해 줘서 고마워요.') : '다음은 서재예요.'; $('nextch').hidden = two; $('ev').textContent = `찾은 증거 ${n}/2`; $('evs').replaceChildren(...(two ? [[a, '기록: 볼펜으로 쓴 작년 장부'], [b, '기억: 붓통 안에서 들은 이야기']] : [[a, '기록: 작년 날짜가 적힌 부적'], [b, '기억: 신관들과 차를 마시던 밤']]).map(([o, t]) => { const li = document.createElement('li'); li.textContent = o ? t : '아직 찾지 못한 증거'; li.className = o ? 'got' : ''; return li; })); } }
  }
  if (S.ev[0] !== lastEv) { lastEv = S.ev[0]; const e = S.ev[1]; if (CAPS[e]) captions(CAPS[e]); if (['note', 'open', 'boxes', 'ev1', 'all4', 'bookok', 'shelf', 'ev3'].includes(e)) sfx.good(); if (['hot', 'cupbad', 'drawbad', 'bookbad', 'bookdust', 'booknone', 'slbad', 'late', 'fall', 'fall2'].includes(e)) sfx.bad(); if (e === 'peel' || e === '') sfx.paper(); if (e === 'note') setTimeout(() => open === 'note' && place(), 50); }
  if (S.tip1 && seenKey !== 'tip1' && S.st === 'p1') { seenKey = 'tip1'; if (S.seq === 0 && !S.e1) tip('신관들의 물건을 사진으로 남겨 보세요.'); }
}
function hud() {
  const two = (S.ch === 2 && !!S.z), f = playing && /^p[1-8]$/.test(S.st), c = me === 'c', b = (id, on) => { if ($(id).hidden === on) $(id).hidden = !on; };
  b('menu', !playing); b('hud', f); b('scene', playing && S.st === 'scene'); b('bad', playing && S.st === 'bad'); b('end', playing && S.st === 'end');
  if (S.st === 'scene') { const w = !lead(); $('next').disabled = w; $('next').textContent = w ? '방장이 넘기는 중' : '다음'; $('skip').hidden = w; }
  if (!f) return; b('b-act', !!cur && !open); if (cur && $('b-act').lastChild.textContent !== cur.l) $('b-act').lastChild.textContent = cur.l; b('b-phone', c && !!S.sealed); $('b-phone').setAttribute('aria-pressed', !!P.c.ph); b('b-gly', !c && !two); b('b-heat', !c && (S.st === 'p4' || two)); b('b-duck', two && !c && S.st === 'p7'); b('b-small', two && !c && S.st === 'p8' && !S.z.in); $('b-duck').setAttribute('aria-pressed', two && Z2.duck); $('b-small').setAttribute('aria-pressed', two && !!S.z.sm); b('inset', two && Z2.inset); $('b-heat').setAttribute('aria-pressed', heat); b('b-swap', solo); b('b-third', !c && !(two && S.z.in)); $('b-third').setAttribute('aria-pressed', third); b('b-save', keeper()); b('phone', c && !!P.c.ph && !open); b('dot', !open && !touch); b('resume', !touch && !locked && !noLock && !open && !typing()); b('help', !touch);
  $('role').textContent = NAME[me]; $('goal').textContent = two ? Z2.goal() : { find: `흩어진 쪽지를 찾기 (${S.pc.filter((x) => x === 2).length}/4)`, join: '상 위에서 쪽지를 맞추기', peel: `부적을 순서대로 떼기 (${S.seq}/4)`, cups: '찻잔을 원래 자리에 놓기', seal: '진짜 봉인함을 열기', fire: `서랍을 순서대로 열기 (${S.dr}/4)` }[stage(S)] || '';
  const g = two ? Z2.gauge() : S.lift > 0 && !c ? ['남은 힘', S.lift / 10] : S.grab && c ? ['손을 뻗는 중', S.gr / 2.4] : S.hold > 0 ? ['함께 버티기', S.hold / 3] : null; b('gauge', !!g); if (g) { $('gauge').firstElementChild.textContent = g[0]; $('gauge').lastElementChild.style.setProperty('--v', g[1]); }
}
/* 꼬리가 감는 자리. 가구가 움직이면 따라간다 */
const pt = (x, y, z) => new THREE.Vector3(x, y, z); let push = null, was = null, farT = -9;
function grip() {
  if ((S.ch === 2 && !!S.z)) return Z2.grip();
  if (!/^p/.test(S.st)) return null; const e = P.e, U = (o, L) => L.map(([x, y, z]) => pt(o.position.x + x, y + o.position.y, o.position.z + z));
  if (S.lift > 0) { const y = W.futon.position.y, h = Math.max(0.07, y - 0.02), X = W.futon.position.x; return [[0.62, 0.09, 1.0], [0.5, 0.1, 0.72], [0.45, h, 0.42], [0.25, h, 0.16], [-0.12, h, 0.1], [-0.42, h, 0.28], [-0.5, h + 0.02, 0.56], [-0.47, y + 0.3, 0.6], [-0.3, y + 0.46, 0.575], [-0.1, y + 0.45, 0.56], [0.03, y + 0.36, 0.555]].map(([x, b, z]) => pt(X + x, b, W.futon.position.z + z)); }
  if (S.he) { const L = [], q = W.knob.rotation.x, a0 = Math.atan2(e.x - LEVER[0], e.z - LEVER[1]) + 0.5; for (let i = 0; i <= 16; i++) { const a = a0 + (i / 16) * PI * 3.7, r = i < 1 ? 0.3 : 0.092 - i * 0.0022; L.push(pt(Math.sin(a) * r, i < 1 ? 0.12 : 0.02 + i * 0.026, Math.cos(a) * r).applyAxisAngle(pt(1, 0, 0), q).add(pt(LEVER[0], 0.17, LEVER[1]))); } return L; }
  if (push?.k === 'cab') return U(W.cab, [[-1.0, 0.1, 0.8], [-0.82, 0.17, 0.35], [-0.79, 0.24, -0.1], [-0.68, 0.28, -0.46], [-0.3, 0.29, -0.58], [0.1, 0.3, -0.53], [0.32, 0.36, -0.48]]);
  if (push?.k === 'tb') { const L = [[0.98, 0.1, -0.5], [0.76, 0.22, -0.15], [0.68, 0.29, 0.25], [0.6, 0.31, 0.56], [0.25, 0.31, 0.66], [-0.15, 0.32, 0.64], [-0.36, 0.38, 0.6]], T = W.table.position; return U(W.table, e.x - T.x > e.z - T.z ? L : L.map(([x, y, z]) => [z, y, x])); }
  return null;
}
const LOB = makeLobby($('menu'));
function frame(now) {
  const dt = Math.min(0.05, (now - T0) / 1000), real = Math.min(1, (now - T0) / 1000), t = now / 1000; T0 = now;
  if (net) sync(); if (playing && authority && real > 0) { if (tick(S, real, solo)) { tickT += real; if (tickT > 0.12 || !/^p/.test(S.st)) { tickT = 0; changed(); } } }
  if (playing && (S.ld || 0) !== ldSeen) { show(null); keys.clear(); hold = was = push = turn = null; heat = false; P.c.ph = 0; captions([]); begin(); } // 방장이 게임 도중에 불러왔다
  if (playing && (solo || net) && now - autoT > 5000) { autoT = now; if (/^p/.test(S.st)) autosave(); }
  zone(); if (playing) follow(); if (playing) { if (was) for (const k of ['cab', 'tb']) if (S[k] && !was[k]) push = { k, t }; was = { cab: S.cab, tb: S.tb }; } else was = null; if (push && t - push.t > 1.9) push = null; const scene = S.st === 'scene' || S.st === 'bad' || S.st === 'end';
  if (free()) { // 걷기
    const p = P[me]; let f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0), s = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0); if (stick) { f = -stick.y; s = stick.x; } const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
    if (l > 0.08) { const v = (keys.has('ShiftLeft') ? 3 : 2) * (P.c.ph && me === 'c' ? 0.55 : 1) * ((S.ch === 2 && !!S.z) ? Z2.speed(p) : 1) * dt, dx = (Math.sin(p.ry) * f - Math.cos(p.ry) * s) * v, dz = (Math.cos(p.ry) * f + Math.sin(p.ry) * s) * v, was = W.free(S, p.x, p.z), F = W.futon?.position, far = (x, z) => me === 'e' && S.lift > 0 && Math.hypot(x - F.x, z - F.z) > Math.max(2.2, Math.hypot(p.x - F.x, p.z - F.z)); if (far(p.x + dx, p.z + dz)) { if (t - farT > 4) { farT = t; toast('꼬리가 이불장을 받치고 있어서 더 멀어질 수 없다.'); } } else { if (W.free(S, p.x + dx, p.z) || !was) p.x = Math.max(W.B?.[0] ?? -3.8, Math.min(W.B?.[1] ?? 3.8, p.x + dx)); if (W.free(S, p.x, p.z + dz) || !was) p.z = Math.max(W.B?.[2] ?? -6, Math.min(W.B?.[3] ?? 2.8, p.z + dz)); } if ((S.ch === 2 && !!S.z)) Z2.limit(p); }
    else if ((S.ch === 2 && !!S.z)) { if (!(me === 'e' && S.z.in) && !(me === 'c' && S.z.up > 0) && !W.free(S, p.x, p.z)) Z2.unstick(p, dt); }
    else if (!W.free(S, p.x, p.z)) { const d = Math.hypot(p.x, p.z + 0.2) || 1; p.x -= (p.x / d) * dt * 1.5; p.z -= ((p.z + 0.2) / d) * dt * 1.5; if (d < 0.9) p.z += dt * 3; }
    if (hold) { if ((me === 'c' ? S.hc : S.he) || S.grab) { if (Math.hypot(p.x - hold.x, p.z - hold.z) > 0.25) { send('release'); hold = null; } } } if (S.grab && me === 'c' && !hold) hold = { x: p.x, z: p.z };
    if ((S.ch === 2 && !!S.z)) Z2.frame(dt);
    if (me === 'c' && S.st === 'p3') { const [bx, bz] = BOX[1 - S.real]; if (Math.hypot(p.x - bx, p.z - bz) < 1.15 && t - bellT > 2.6) { bellT = t; sfx.bell(0.07); } }
  }
  lineT += dt; if (S.st === 'scene') for (const r of ['c', 'e']) { const g = WALK[r]; if (!g) continue; const p = P[r], dx = g[0] - p.x, dz = g[1] - p.z, d = Math.hypot(dx, dz), v = Math.min(d, 1.15 * dt), face = d > 0.12 ? Math.atan2(dx, dz) : g[2]; if (d > 0.003) { p.x += (dx / d) * v; p.z += (dz / d) * v; } p.ry += Math.atan2(Math.sin(face - p.ry), Math.cos(face - p.ry)) * Math.min(1, dt * 6); }
  if (turn && free()) { const p = P.c, k = Math.min(1, dt * 9), a = Math.atan2(Math.sin(turn.ry - p.ry), Math.cos(turn.ry - p.ry)); p.ry += a * k; p.pitch += (turn.pitch - p.pitch) * k; if (Math.abs(a) < 0.02 && Math.abs(turn.pitch - p.pitch) < 0.02) turn = null; }
  { const l = S.st === 'scene' ? S.i : 0; BGM.setMood(playing && (S.ch === 2 && !!S.z) ? Z2.bgm() : !playing || S.st === 'end' ? 'dusk' : S.st === 'bad' ? '' : S.st === 'scene' ? (S.sc === 'c1' ? (l < 14 ? 'dusk' : l < 22 ? '' : 'tense') : S.sc === 'mem' ? (l < 3 ? 'memory' : l === 3 ? '' : 'dusk') : S.sc === 'bad' ? '' : S.sc === 'end' ? 'tense' : 'dusk') : S.st === 'p4' ? 'fire' : 'search'); }
  if (free()) { const w = Math.floor(A[me].userData.w / PI); if (w !== stepW) { stepW = w; noise(0.09, { f: 420, v: 0.1 }); } }
  for (const r of ['c', 'e']) { // 두 마네킹
    const p = P[r]; if (net && r !== me && !scene) { const g = G[r], k = Math.min(1, dt * 11); p.x += (g.x - p.x) * k; p.z += (g.z - p.z) * k; p.ry += Math.atan2(Math.sin(g.ry - p.ry), Math.cos(g.ry - p.ry)) * k; }
    if (playing && (S.ch === 2 && !!S.z)) Z2.place(r, p, dt); else p.y = 0; const a = A[r], sp = Math.hypot(p.x - prev[r][0], p.z - prev[r][1]) / Math.max(dt, 0.001); prev[r] = [p.x, p.z]; a.position.set(p.x, p.y, p.z); a.rotation.y = p.ry; const u = a.userData; const live = S.st === 'scene', pose = live ? (r === 'e' && S.sc === 'mem' && S.i === 3 && lineT > 1.6 ? 'drop' : PO[r]) : playing && (S.ch === 2 && !!S.z) ? Z2.pose(r) : S.st === 'bad' ? 'stern' : S.st === 'end' ? (r === 'c' ? 'alert' : 'guard') : r === 'c' ? (S.grab ? 'kneel' : S.hc ? 'reach' : p.ph ? 'snap' : 'idle') : S.lift > 0 || S.he || push ? 'lift' : playing ? 'idle' : 'fan'; u.update(dt, t, { pose, speed: sp < 6 ? sp : 0, talk: live ? SCENES[S.sc].lines[S.i].who === r && lineT < 1 + SCENES[S.sc].lines[S.i].t.length * 0.075 : !$('cap').hidden && $('capW').textContent === NAME[r], pitch: live ? 0 : p.pitch, grip: r === 'e' ? grip() : null, strain: (S.ch === 2 && !!S.z) ? Z2.strain() : S.lift > 0 ? 0.6 + (1 - S.lift / 10) * 1.6 : 0.5, reach: now - reach[r] < 380 }); if (u.tail) u.tail.visible = !!S.sealed && mood.mood !== 'memory';
    a.visible = scene ? !(r === 'e' && S.sc === 'c1' && S.i < 4) && !(r === 'c' && ((S.sc === 'c1' && S.i < 1) || S.sc === 'bad' || S.st === 'bad' || mood.mood === 'memory')) && !(r === 'e' && SCENES[S.sc]?.lines[S.i]?.cam === 'heat') : r !== me || back(); if (!playing) a.visible = true; if (playing && (S.ch === 2 && !!S.z)) Z2.vis(r, a, scene, dt, t); if (r === 'e' && !(playing && (S.ch === 2 && !!S.z) && S.z.sm)) { const own = playing && !scene && me === 'e' && !back(), on = own && u.grip > 0.02; u.only(own); if (on) a.visible = true; }
  }
  const isHeat = heat && me === 'e' && !scene || (S.st === 'scene' && SCENES[S.sc].lines[S.i].cam === 'heat'); A.c.userData.glow.color.set(isHeat ? '#ff8a3a' : '#55ff7a'); A.c.userData.glow.intensity = isHeat ? 7 : 0;
  const so = { ...mood, heat: isHeat, actor: A, grip: A.e.userData.grip, wait: push && t - push.t < 0.5 ? push.k : '', fp: scene || !playing || back() ? null : me, dim: S.st === 'bad' ? 0 : mood.dim }; W.sync(S, t, dt, W.two ? Z2.opts(so) : so); W.ceil.visible = !(S.st === 'scene' && SCENES[S.sc].lines[S.i].cam === 'top');
  if (!playing) LOB.draw(t);
  else if (S.st === 'scene') sceneCam(SCENES[S.sc].lines[S.i].cam, t); else if (scene) sceneCam((S.ch === 2 && !!S.z) ? Z2.endCam() : S.st === 'bad' ? 'table' : 'study', t);
  else { const p = P[me], u = A[me].userData; const fv = (cam.aspect < 0.8 ? 74 : 66) - (p.ph && me === 'c' ? 12 : 0); if (Math.abs(cam.fov - fv) > 0.05) { cam.fov += (fv - cam.fov) * Math.min(1, dt * 12); cam.updateProjectionMatrix(); } cam.position.set(p.x, (S.ch === 2 && !!S.z) ? Z2.eyeY(p, u, dt) : u.eye + 0.02 * Math.abs(Math.cos(u.w)), p.z); cam.rotation.set(p.pitch, p.ry + PI, 0, 'YXZ'); if (back()) behind(cam.position.y); else camD = 0.3; }
  cam.updateMatrixWorld(); pick(); if (W.two) Z2.mark(cur);
  if (net && now - sendT > 60) { sendT = now; const p = P[me], v = [+p.x.toFixed(2), +p.z.toFixed(2), +p.ry.toFixed(2), p.ph], k = v.join(); if (k !== sync.k) { sync.k = k; net.set({ p: v }); } }
  if ((P.c.ph && me === 'c' && free()) || (playing && (S.ch === 2 && !!S.z) && Z2.lens())) cam.layers.enable(1); else cam.layers.disable(1); if (playing || !frame.n) { R.render(W.scene, cam); frame.n = (frame.n || 0) + 1; if ((S.ch === 2 && !!S.z) && Z2.inset) { const b = $('inset').getBoundingClientRect(); if (b.width) Z2.drawInset(R, W, A, b.x, b.y, b.width, b.height); } }
  capT -= dt; if (capT <= 0) { const n = capQ.shift(); if (n) { $('capW').textContent = NAME[n[0]]; $('capT').textContent = n[1]; $('cap').hidden = false; capT = 1.6 + n[1].length * 0.085; } else if (!$('cap').hidden) $('cap').hidden = true; }
  if (open === 'note') { if (!drag) place(); else if (mateDrag) place(); } hud(); talk();
}

/* ---------- 저장과 불러오기 ----------
   직접 저장은 방장만 한다. 자동 저장은 두 사람 브라우저에 다 남아서 누가 방을 만들어도 이어 할 수 있다. 0 자동, 1 지난 판의 자동, 2~4 직접 저장 */
let pending = null, ldSeen = 0, autoT = 0; const keeper = () => solo || (!!net && owner);
const slots = () => { const L = store.get('saves'); return [0, 1, 2, 3, 4].map((i) => (Array.isArray(L) && L[i] && Number.isFinite(L[i].at) && valid(L[i].S, SCENES) && (/^p[1-8]$/.test(L[i].S.st) || L[i].S.st === 'end') ? L[i] : null)); };
const PLACE = { find: '흩어진 쪽지 찾기', join: '쪽지 맞추기', peel: '부적 떼기', cups: '찻잔 놓기', seal: '봉인함 열기', fire: '서랍 열기', shelf: '온기가 남은 책장', scroll: '족자와 종이', thread: '보이지 않는 실', hands: '두 번째 봉인', gap: '책장 뒤의 틈' };
const where = (s) => `${s.ch === 2 ? '2구역 서재' : '1구역 응접실'}, ${s.st === 'end' ? '구역 끝' : PLACE[stage(s)] || ''}`;
function pack() { const s = structuredClone(S); Object.assign(s, { hc: 0, he: 0, hold: 0, grab: 0, gr: 0, lift: 0, rest: 0 }); if (s.z) Object.assign(s.z, { up: 0, rest: 0, hc: 0, he: 0, hold: 0, win: 0, pin: 0, in: 0, lv: 0, sec: s.z.sec >= 5 ? 5 : 0 }); return s; }
function put(i) { const L = slots(); L[i] = { at: Date.now(), S: pack() }; return store.set('saves', L); }
function autosave() { autoT = performance.now(); const L = slots(); if (L[0] && L[0].S.id !== S.id) { L[1] = L[0]; store.set('saves', L); } put(0); }
function restore(x, start) { if (!start && (!valid(x, SCENES) || !/^(p[1-8]|end)$/.test(x.st))) return; const { a, v, ev, ld } = S; S = Object.assign(structuredClone(x), { a, v, ev: [ev[0] + 1, ''], ld: (ld || 0) + 1 }); }
const picked = () => { $('picked').textContent = pending ? `불러온 저장: ${where(pending)}` : ''; $('picked').hidden = !pending; $('make').textContent = pending ? '같이 하기: 이어서 방 만들기' : '같이 하기: 방 만들기'; };
let sure = ''; function saves(msg = '') { // 목록 창. 덮어쓰기와 불러오기는 한 번 더 눌러야 된다
  const live = playing && keeper(), room = !playing && !!net, L = slots(), names = ['자동 저장', '지난 판의 자동 저장', '저장 1', '저장 2', '저장 3']; $('saveMsg').textContent = msg || (live ? '이 브라우저에 저장돼요. 불러오면 상대도 같은 곳으로 가요.' : room ? '고르면 상대도 같은 곳에서 시작해요.' : '이어서 할 저장을 고르세요.');
  $('slots').replaceChildren(...L.map((o, i) => { if (i < 2 && !o) return null; const li = document.createElement('li'), d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'), r = document.createElement('div'); r.className = 'row'; b.textContent = names[i]; s.textContent = o ? `${where(o.S)}. ${new Date(o.at).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : '비어 있음'; d.append(b, s);
    const btn = (id, t, ask, f) => { const e = document.createElement('button'); e.dataset.s = id; e.textContent = sure === id ? ask : t; if (sure === id) e.className = 'main'; e.onclick = () => { if (ask && sure !== id) { sure = id; saves(); } else { sure = ''; f(); } $('slots').querySelector(`[data-s="${id}"]`)?.focus({ preventScroll: true }); }; r.append(e); };
    if (live && i > 1) btn('s' + i, '저장', o ? '덮어쓸까요?' : '', () => saves(put(i) ? `${names[i]}에 저장했어요.` : '이 브라우저에서는 저장이 막혀 있어요.'));
    if (o) btn('l' + i, '불러오기', live ? '지금 불러올까요?' : '', () => { show(null); if (live) { send('load', o.S); toast('저장한 곳에서 다시 시작한다.'); } else if (room) send('load', o.S); else { pending = o.S; picked(); if (!DEV) $('make').click(); } }); li.append(d, r); return li; }).filter(Boolean));
  if (open !== 'save') show('save');
}
$('b-third').onclick = () => { third = !third; store.set('third', third); sfx.tick(); }; $('b-save').onclick = () => saves(); $('loadr').onclick = () => { sure = ''; saves(); }; $('anew').onclick = () => send('restart'); $('loadm').onclick = () => { sure = ''; saves(); };

/* ---------- 시작 화면 ---------- */
let lobby = null; const status = (t) => { $('stat').textContent = t; };
const roleBtns = () => { for (const b of $('roles').children) { const i = b.dataset.r === me, y = !!net && b.dataset.r === mateRole, t = i && y ? '나, 상대' : i ? '나' : y ? '상대' : ''; b.setAttribute('aria-pressed', i); b.classList.toggle('mate', y); if (b.lastElementChild.textContent !== t) b.lastElementChild.textContent = t; } };
$('roles').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; me = b.dataset.r; roleBtns(); net?.set({ role: me }); };
function begin() { playing = true; ldSeen = S.ld || 0; lastEv = S.ev[0]; seenKey = S.tip1 ? 'tip1' : ''; key = ''; if (!code) atRoom(''); if ((S.ch === 2 && !!S.z) && /^p/.test(S.st)) { Z2.spawn(); G.c = Object.assign(G.c, { x: P.c.x, z: P.c.z, ry: P.c.ry }); Object.assign(G.e, { x: P.e.x, z: P.e.z, ry: P.e.ry }); } else if (/^p/.test(S.st)) { const far = S.st === 'p2' ? 1.4 : 0; Object.assign(P.c, { x: -1.2, z: 1.7 - far * 0.2, ry: PI }); Object.assign(P.e, { x: 1.9, z: 1.75, ry: PI }); Object.assign(G.c, P.c); Object.assign(G.e, P.e); } $('stage').focus?.(); }
function leave() { unlock(); if (playing && (solo || net) && /^p/.test(S.st)) autosave(); pending = null; playing = false; mateRole = null; heard = {}; said = []; $('log').replaceChildren(); net?.leave(); net = null; code = ''; atRoom(''); authority = true; queue = []; S = fresh(); clearInterval(lobby); $('mate').hidden = $('toast').hidden = true; roleBtns(); screen('main'); show(null); captions([]); }
$('solo').onclick = () => { audio(); solo = true; me = 'c'; const o = pending || store.get('solo'); pending = null; S = valid(o, SCENES) && o.st !== 'end' && o.st !== 'lobby' ? o : fresh(); if (S.st === 'lobby') { act(S, 'c', 'chapter', chap, true); act(S, 'c', 'start', null, true); } begin(); };
let chap = DEV && store.get('chap') === 2 ? 2 : 1; const chapters = () => { const n = net ? (S.ch || 1) : chap, can = !net || (lead() && S.st === 'lobby'); document.querySelectorAll('[data-ch]').forEach((b) => { b.setAttribute('aria-pressed', +b.dataset.ch === n); b.disabled = !can; }); }; document.querySelectorAll('[data-ch]').forEach((b) => { b.onclick = () => { chap = +b.dataset.ch; store.set('chap', chap); if (net) send('chapter', chap); chapters(); }; }); $('nextch').onclick = () => { audio(); send('ch2'); };
$('fresh').onclick = () => { store.set('solo', null); $('solo').click(); };
const screen = (n) => { document.querySelectorAll('.dev').forEach((d) => { d.hidden = !DEV; }); $('loadm').hidden = !slots().some(Boolean); picked(); $('m-main').hidden = n !== 'main'; $('m-room').hidden = n !== 'room'; const o = store.get('solo'), h = valid(o, SCENES) && o.st !== 'end' && o.st !== 'lobby'; $('solo').textContent = h ? '혼자 시험하기: 이어서' : '혼자 시험하기'; $('fresh').hidden = !h; };
async function room(c) {
  audio(); code = c; solo = false; screen('room'); $('loadr').hidden = $('anew').hidden = $('from').hidden = true; $('code').textContent = c; $('go').disabled = true; status('방에 연결하는 중...'); owner = store.get('own') === c;
  try { const r = await connect(), held = owner && pending, o = held || store.get('r' + c); pending = null; S = valid(o, SCENES) && (o.st !== 'end' || held) ? o : fresh(); authority = true; S.ch ||= 1; if (S.st === 'lobby' && owner) S.ch = chap; net = await join(r, c, { role: me, h: owner ? 1 : 0, S }, () => { status('연결이 끊겼어요. 새로고침해 주세요.'); $('mate').textContent = '연결이 끊겼어요. 새로고침하고 같은 코드로 들어오면 이어져요.'; $('mate').hidden = false; }); if (code !== c) return; atRoom(c); }
  catch { status(HELP); return; }
  let was = 0; clearInterval(lobby); lobby = setInterval(() => { if (playing || !net) return clearInterval(lobby); const m = sync(), r = m?.presence.role; chapters(); roleBtns(); const n = net.peers().length; if (m && !was && r === me && !authority) { me = other(me); roleBtns(); net.set({ role: me }); } was = !!m; const kept = S.st !== 'lobby'; $('loadr').hidden = !owner || !slots().some(Boolean); $('loadr').textContent = kept ? '다른 저장 고르기' : '저장한 게임 불러오기'; $('anew').hidden = !owner || !kept; $('from').hidden = !kept; $('from').textContent = kept ? `이어서 할 곳: ${where(S)}` : ''; const ok = m && r === other(me); $('go').disabled = !ok; $('go').textContent = S.st === 'lobby' ? '시작하기' : '이어서 하기'; status(n > 2 ? '이 방에는 이미 두 명이 있어요. 새 방을 만들어 주세요.' : !m ? INVITE : ok ? `상대가 ${NAME[r]}로 들어왔어요. 이야기는 ${lead() ? '방장인 내가' : '방장이'} 넘겨요.` : '둘이 같은 역할을 골랐어요. 한 명은 바꿔 주세요.'); if (m && ok && (S.st !== 'lobby' && m.presence.go)) begin(); }, 200);
}
$('go').onclick = () => { audio(); net.set({ go: 1 }); if (S.st === 'lobby') send('start'); else if (authority) changed(); begin(); };
$('make').onclick = () => { const c = Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ'[Math.floor(Math.random() * 23)]).join(''); store.set('own', c); room(c); };
$('enter').onsubmit = (e) => { e.preventDefault(); const c = $('in').value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length !== 4) return void ($('inMsg').textContent = '코드는 영문 네 글자예요.'); $('inMsg').textContent = ''; room(c); };
$('back').onclick = leave; $('quit').onclick = leave; 
/* 초대 링크로 열면 코드를 치지 않아도 바로 그 방으로 간다 */
const linked = () => { const h = (new URLSearchParams(location.search).get('room') || location.hash.slice(1)).toUpperCase(); return /^[A-Z]{4}$/.test(h) ? h : ''; };
const follow2 = () => { const h = linked(); if (h && h !== code) { if (net || playing) leave(); $('in').value = h; room(h); } }; addEventListener('hashchange', follow2); addEventListener('popstate', follow2);
$('copy').hidden = !invite; $('copy').onclick = async () => { const u = invite(code), b = $('copy'); try { await navigator.clipboard.writeText(u); b.textContent = '복사했어요. 상대에게 보내 주세요'; } catch { $('link').textContent = u; $('link').hidden = false; b.textContent = '아래 주소를 길게 눌러 복사하세요'; } setTimeout(() => { b.textContent = '초대 링크 복사'; }, 3500); };
third = store.get('third') === true; if (store.get('bgm') === false) { BGM.toggle(false); $('b-bgm').setAttribute('aria-pressed', true); } roleBtns(); chapters(); screen('main'); size(); $('load').remove(); R.setAnimationLoop(frame); window.__g = { build: performance.now() - tw0, BGM, PO, get locked() { return locked; }, get S() { return S; }, P, send, items, get me() { return me; }, setMe(r) { me = r; }, get W() { return W; }, A, Z2, shoot, captions, info: () => R.info.render };
window.ready = true; follow2();
