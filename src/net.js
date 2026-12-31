// 웹판 통신. 방 코드로 서로를 찾은 뒤에는 두 브라우저가 직접 주고받는다(WebRTC).
// net.js와 같은 모양(connect, join, valid)이라 게임 쪽 코드는 그대로다.
import { Peer } from 'peerjs';
import { valid2 } from './rules2.js';
export const HELP = '연결하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.';
export const INVITE = '상대를 기다리는 중이에요. 초대 링크를 보내면 상대가 열자마자 이 방으로 들어와요.';
const OPT = () => ({ debug: 0, ...(globalThis.__PEER || {}), config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }] } });
export async function connect() { if (!globalThis.RTCPeerConnection) throw new Error('none'); return {}; }
export async function join(_, code, first, onLost) {
  const hostId = 'kamikomori-v2-' + code.toLowerCase(), me = Math.random().toString(36).slice(2), mine = { g: code, t: Date.now(), ...first };
  let peer = null, link = null, mate = null, stop = false, timer = 0, round = 0, dirty = false, ever = false, full = false;
  const push = () => { dirty = true; if (!timer) timer = setTimeout(() => { timer = 0; if (dirty && link?.open) { dirty = false; try { link.send({ id: me, up: Date.now() - mine.t, p: mine }); } catch { /* 다음 갱신에서 보낸다 */ } } }, 33); };
  const drop = (c) => { if (link !== c) return; link = null; mate = null; if (!stop) again(400); };
  const use = (c) => { // 상대와 선이 이어졌다
    c.on('open', () => { if (link && link !== c && link.open) { try { c.send({ full: 1 }); } catch { /* */ } setTimeout(() => c.close(), 300); return; } link = c; full = false; push(); });
    c.on('data', (d) => { if (!d || typeof d !== 'object') return; if (d.full) { full = true; return; } if (link !== c || typeof d.id !== 'string' || !d.p || typeof d.p !== 'object') return; /* 두 기기의 시계가 달라도 되게, 상대가 들어온 때는 '몇 초 전인가'로 받아 내 시계로 옮긴다 */ const t = mate?.peer === d.id ? mate.presence.t : Date.now() - (Number.isFinite(d.up) ? d.up : 0); d.p.t = t; mate = { peer: d.id, isMe: false, sameTab: false, kind: 'viewer', presence: d.p, at: Date.now() }; });
    c.on('close', () => drop(c)); c.on('error', () => drop(c));
  };
  let wait = 0; const again = (ms) => { clearTimeout(wait); wait = setTimeout(go, ms); };
  function go() { // 먼저 방 주인이 되어 보고, 이미 주인이 있으면 찾아간다. 끊기면 되풀이한다
    if (stop || link?.open) return; round++; const n = round; peer?.destroy(); const p = (peer = new Peer(hostId, OPT()));
    p.on('open', () => { ever = true; }); p.on('connection', use); p.on('disconnected', () => { if (!stop && !p.destroyed && n === round) setTimeout(() => { if (!p.destroyed && p.disconnected) p.reconnect(); }, 1500); });
    p.on('error', (e) => { if (stop || n !== round || link?.open) return; if (e.type === 'unavailable-id') { ever = true; p.destroy(); const q = (peer = new Peer(undefined, OPT())); q.on('open', () => { const c = q.connect(hostId, { reliable: true, serialization: 'json' }); use(c); setTimeout(() => { if (n === round && !link?.open && !stop) again(600 + Math.random() * 900); }, 9000); }); q.on('error', (x) => { if (n === round && !link?.open && !stop) again(x.type === 'peer-unavailable' ? 900 : 2500); }); } else again(2500); });
  }
  go(); const t0 = Date.now(); while (!ever && Date.now() - t0 < 12000) await new Promise((r) => setTimeout(r, 100)); if (!ever) { stop = true; clearTimeout(wait); peer?.destroy(); throw new Error('none'); }
  const beat = setInterval(() => { if (link?.open) { push(); if (mate && Date.now() - mate.at > 9000) { const c = link; c.close(); drop(c); } } }, 1500);
  const self = { peer: me, isMe: true, sameTab: true, kind: 'viewer', get presence() { return mine; } }, bye = () => { stop = true; clearInterval(beat); clearTimeout(wait); link?.close(); peer?.destroy(); }; addEventListener('pagehide', bye);
  return { t: mine.t, set(p) { for (const k in p) p[k] === null ? delete mine[k] : (mine[k] = p[k]); push(); }, peers() { const L = [self]; if (mate && link?.open && mate.presence.g === code && typeof mate.presence.t === 'number') L.push(mate); if (full && !mate) L.push({ ...self, sameTab: false, presence: {} }, { ...self, sameTab: false, presence: {} }); return L.sort((a, b) => (a.presence.t ?? 1e15) - (b.presence.t ?? 1e15) || (a.peer < b.peer ? -1 : 1)); }, connected: () => !!link?.open, leave: bye };
}
export const DEV = false; // 공개판은 늘 1구역부터, 둘이서만 한다
export const invite = (c) => location.origin + location.pathname + '?room=' + c.toLowerCase(), atRoom = (c) => { try { history.replaceState(null, '', c ? invite(c) : location.pathname); } catch { /* 주소는 없어도 된다 */ } };
const ST = ['lobby', 'scene', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'bad', 'end'], num = (x) => typeof x === 'number' && isFinite(x), arr = (a, n, f = num) => Array.isArray(a) && a.length === n && a.every(f);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export function valid(S, SCENES) { // 남이 보낸 상태는 모양을 확인하고 쓴다
  return !!S && typeof S === 'object' && (S.ch === 1 || S.ch === undefined || (S.ch === 2 && (S.st === 'lobby' || valid2(S.z)))) && num(S.v) && ST.includes(S.st) && (S.sc === '' || (typeof S.sc === 'string' && has(SCENES, S.sc))) && num(S.i) && S.i >= 0 && (S.st !== 'scene' || (S.sc && S.i < SCENES[S.sc].lines.length)) && typeof S.ok === 'string' && typeof S.once === 'string' && arr(S.ev, 2, (x) => num(x) || typeof x === 'string') && !!S.a && num(S.a.c) && num(S.a.e)
    && arr(S.pc, 4) && arr(S.tl, 4, (x) => [0, 1, 2, 3].includes(x)) && arr(S.pk, 4) && arr(S.cup, 4, (x) => ['s', 'c', 'e', 0, 1, 2, 3].includes(x)) && arr(S.note, 4, (p) => p && num(p.x) && num(p.y) && num(p.r)) && (S.real === 0 || S.real === 1) && ['lift', 'rest', 'gr', 'hold', 'dr', 'seq'].every((k) => num(S[k])) && !!S.hint && typeof S.hint === 'object';
}
