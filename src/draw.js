// 글자, 문양, 쪽지 그림. 캔버스에 직접 그린다
export const SYM = ['학', '솔', '달', '파도'], GLY = ['바람', '불', '물', '땅'];
export const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
export function glyph(x, k, cx, cy, s, col = '#1c1412') {
  x.save(); x.translate(cx, cy); x.scale(s, s); x.strokeStyle = x.fillStyle = col; x.lineWidth = 0.13; x.lineCap = x.lineJoin = 'round'; x.beginPath();
  if (k === 0) { for (let i = 0; i <= 60; i++) { const a = i * 0.2, r = 0.05 + i * 0.0145; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } }
  if (k === 1) { x.moveTo(0, 0.95); x.lineTo(0, -0.05); x.moveTo(0, 0.35); x.quadraticCurveTo(-0.6, 0.1, -0.62, -0.7); x.moveTo(0, 0.35); x.quadraticCurveTo(0.6, 0.1, 0.62, -0.7); x.moveTo(0, -0.05); x.lineTo(0, -0.95); }
  if (k === 2) for (const y of [-0.5, 0, 0.5]) { x.moveTo(-0.85, y); x.bezierCurveTo(-0.55, y - 0.4, -0.3, y + 0.4, 0, y); x.bezierCurveTo(0.3, y - 0.4, 0.55, y + 0.4, 0.85, y); }
  if (k === 3) x.rect(-0.72, -0.72, 1.44, 1.44);
  x.stroke(); if (k === 3) { x.beginPath(); x.arc(0, 0, 0.17, 0, 7); x.fill(); } x.restore();
}
export function symbol(x, k, cx, cy, s, col = '#23324f') {
  x.save(); x.translate(cx, cy); x.scale(s, s); x.fillStyle = x.strokeStyle = col; x.lineWidth = 0.09; x.lineCap = x.lineJoin = 'round';
  if (k === 0) { x.beginPath(); x.ellipse(-0.05, 0.05, 0.42, 0.24, -0.25, 0, 7); x.fill(); x.beginPath(); x.moveTo(0.25, -0.1); x.bezierCurveTo(0.65, -0.25, 0.2, -0.65, 0.55, -0.8); x.lineTo(0.92, -0.7); x.moveTo(-0.05, 0.25); x.lineTo(-0.02, 0.92); x.moveTo(0.12, 0.22); x.lineTo(0.2, 0.92); x.stroke(); x.beginPath(); x.moveTo(-0.35, 0); x.lineTo(-0.95, 0.25); x.lineTo(-0.4, 0.28); x.fill(); x.fillStyle = '#c8362f'; x.beginPath(); x.arc(0.55, -0.84, 0.1, 0, 7); x.fill(); }
  if (k === 1) { for (const [a, b, r] of [[0, -0.5, 0.42], [-0.42, -0.05, 0.42], [0.42, -0.05, 0.42]]) { x.beginPath(); x.ellipse(a, b, r, r * 0.55, 0, 0, 7); x.fill(); } x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(0.15, 0.5, -0.05, 0.95); x.lineWidth = 0.17; x.stroke(); }
  if (k === 2) { x.beginPath(); x.arc(0, 0, 0.78, 0.5, 5.2); x.arc(0.32, -0.12, 0.62, 4.9, 0.95, true); x.fill(); }
  if (k === 3) for (const [a, b] of [[-0.45, 0.35], [0.45, 0.35], [0, -0.25]]) for (const r of [0.44, 0.28, 0.12]) { x.beginPath(); x.arc(a, b, r, Math.PI, 0); x.stroke(); }
  x.restore();
}
// 무속 부적: 괴황지에 경면주사 붓글씨. 가운데 글자(k)만 퍼즐에 쓰고 나머지는 지어낸 부적 문양이다.
export const talisman = (k) => canvas(384, 768, (x) => {
  const W = 384, H = 768; let sd = 91 + k * 37; const rnd = (a = 0, b = 1) => { sd = (sd * 16807) % 2147483647; return a + (sd / 2147483647) * (b - a); };
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#efc650'); g.addColorStop(0.5, '#e8b83c'); g.addColorStop(1, '#d59f2f'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 700; i++) { x.strokeStyle = rnd() < 0.5 ? `rgba(120,70,10,${rnd(0.03, 0.12)})` : `rgba(255,236,160,${rnd(0.04, 0.16)})`; x.lineWidth = rnd(0.6, 2); const a = rnd(0, W), b = rnd(0, H), q = rnd(0, 6.3), l = rnd(8, 44); x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + Math.cos(q) * l * 0.5 + rnd(-6, 6), b + Math.sin(q) * l * 0.5, a + Math.cos(q) * l, b + Math.sin(q) * l); x.stroke(); }
  for (const f of [0.25, 0.5, 0.75]) { x.fillStyle = 'rgba(110,60,10,.16)'; x.fillRect(0, H * f, W, 2.5); x.fillStyle = 'rgba(255,240,180,.2)'; x.fillRect(0, H * f + 2.5, W, 2); } // 접었던 자국
  /* 붓: 점들을 부드럽게 잇고, 눌렀다 떼는 굵기로 찍는다 */
  const red = '#b5170f'; const br = (P, w = 13, end = 0.35) => { const n = P.length, L = [], at = (i) => P[Math.max(0, Math.min(n - 1, i))]; for (let i = 0; i < n - 1; i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], m = Math.max(4, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.6)); for (let j = 0; j < m; j++) { const t = j / m, f = (u) => 0.5 * (2 * b[u] + (c[u] - a[u]) * t + (2 * a[u] - 5 * b[u] + 4 * c[u] - d[u]) * t * t + (3 * b[u] - a[u] - 3 * c[u] + d[u]) * t * t * t); L.push([f(0), f(1)]); } } const ph = rnd(0, 6); L.forEach(([a, b], i) => { const t = i / L.length, r = (w / 2) * Math.min(1, 0.72 + t * 6) * (t > 1 - end * 0.6 ? Math.max(0.16, (1 - t) / (end * 0.6)) ** 0.6 : 1) * (0.93 + 0.1 * Math.sin(i * 0.05 + ph)); x.fillStyle = red; x.globalAlpha = 0.8; x.beginPath(); x.ellipse(a, b, r * 1.08, r * 0.9, -0.5, 0, 7); x.fill(); }); x.globalAlpha = 1; };
  const both = (P, w, e) => { br(P, w, e); br(P.map(([a, b]) => [W - a, b]), w, e); }, ring = (a, b, r, w = 9) => br(Array.from({ length: 11 }, (_, i) => { const q = -1.7 + (i / 10) * 6.5; return [a + Math.cos(q) * r, b + Math.sin(q) * r]; }), w, 0.1), dot = (a, b, r) => { x.fillStyle = red; x.beginPath(); x.ellipse(a, b, r, r * 1.15, 0.5, 0, 7); x.fill(); };
  const C = W / 2;
  /* 머리: 세 별을 이은 줄, 칙령, 좌우로 흘러내리는 지붕 */
  ring(C, 40, 13, 8); ring(C - 74, 58, 11, 7); ring(C + 74, 58, 11, 7); br([[C - 62, 54], [C - 16, 43]], 6, 0.1); br([[C + 16, 43], [C + 62, 54]], 6, 0.1);
  x.fillStyle = red; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 74px "KamiTitle","Shippori Mincho B1","Noto Serif JP",serif'; x.fillText('勅', C - 38, 116); x.fillText('令', C + 38, 116);
  br([[C, 152], [C, 182]], 13, 0.1); both([[C + 2, 178], [C - 90, 186], [44, 208], [30, 268], [46, 320], [30, 352]], 15); 
  /* 가운데: 네모 안에 요괴의 글자 */
  both([[C + 4, 226], [C - 78, 230], [C - 90, 246], [C - 88, 330], [C - 82, 392], [C + 4, 396]], 11, 0.05); glyph(x, k, C, 312, 60, red); glyph(x, k, C + 1.2, 312.8, 60, red);
  if (k % 2) { dot(62, 236, 8); dot(W - 62, 236, 8); both([[62, 262], [70, 290], [60, 312]], 8); } else both([[72, 226], [58, 250], [76, 268], [58, 290], [76, 310], [60, 334]], 7);
  /* 몸통: 부적마다 다르게 겹치는 고리와 매듭 */
  br([[C, 396], [C, 424]], 13, 0.1);
  if (k === 0) { br([[C, 420], [C - 74, 432], [C - 60, 462], [C + 60, 456], [C + 74, 484], [C - 60, 494], [C - 74, 520], [C + 60, 518], [C + 72, 546], [C, 560]], 13); both([[52, 390], [36, 430], [58, 466], [36, 506], [56, 548]], 10); }
  if (k === 1) { both([[C, 422], [C - 60, 430], [C - 78, 468], [C - 48, 496], [C - 22, 470], [C - 44, 454]], 12); both([[C, 508], [C - 56, 512], [C - 70, 546], [C, 556]], 12, 0.05); br([[C, 424], [C, 556]], 11, 0.1); both([[58, 386], [34, 440], [48, 500], [30, 552]], 10); }
  if (k === 2) { for (const y of [436, 478, 520]) { ring(C - 34, y, 17, 9); ring(C + 34, y, 17, 9); br([[C - 18, y], [C + 18, y]], 8, 0.1); } both([[66, 392], [44, 420], [66, 450], [44, 482], [66, 514], [46, 552]], 10); br([[C, 536], [C, 560]], 12, 0.1); }
  if (k === 3) { for (const y of [432, 466, 500, 534]) br([[C - 72 + (y % 7) * 2, y + 3], [C, y - 3], [C + 72, y]], 11, 0.2); both([[C - 72, 426], [C - 80, 480], [C - 70, 548]], 11, 0.1); br([[C, 424], [C, 560]], 11, 0.1); both([[54, 388], [32, 424], [46, 452], [30, 470]], 10); both([[40, 500], [54, 524], [34, 556]], 9); }
  /* 꼬리: 양옆으로 말리고, 가운데로 길게 삐친다 */
  both([[C, 566], [C - 58, 570], [C - 120, 600], [C - 140, 644], [C - 108, 668], [C - 78, 646], [C - 98, 624]], 13); br([[C, 556], [C - 16, 596], [C + 18, 628], [C - 14, 660], [C + 12, 690], [C, 742]], 15, 0.6);
  /* 붙인 날. 나중에 먹으로 적은 것 */
  x.fillStyle = '#1d1210'; x.font = '700 30px "Gowun Batang","Batang",serif'; x.fillText('작년 섣달', 80, 706); x.font = '700 26px "Gowun Batang","Batang",serif'; x.fillText('새로 붙임', W - 76, 706);
  for (let i = 0; i < 5; i++) { x.strokeStyle = `rgba(130,20,10,${rnd(0.08, 0.2)})`; x.lineWidth = rnd(1, 3); const b = rnd(200, 620); x.beginPath(); x.moveTo(rnd(20, 200), b); x.lineTo(rnd(200, 360), b + rnd(-20, 20)); x.stroke(); }
  const v = x.createRadialGradient(C, H / 2, H * 0.28, C, H / 2, H * 0.62); v.addColorStop(0, 'rgba(90,40,0,0)'); v.addColorStop(1, 'rgba(90,40,0,.34)'); x.fillStyle = v; x.fillRect(0, 0, W, H);
});
export const name = (t, bg) => canvas(256, 256, (x) => { x.fillStyle = bg; x.fillRect(0, 0, 256, 256); x.fillStyle = '#1f1a1c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${t.length > 2 ? 90 : 124}px "Gowun Dodum","Apple SD Gothic Neo","Malgun Gothic",sans-serif`; x.fillText(t, 128, 134); });
// 위에서 본 상 그림. 북쪽이 왼쪽으로 가도록 돌아가 있다
export const painting = () => canvas(900, 700, (x) => {
  const g = x.createRadialGradient(450, 350, 80, 450, 350, 560); g.addColorStop(0, '#e2cf9c'); g.addColorStop(1, '#a98a55'); x.fillStyle = g; x.fillRect(0, 0, 900, 700);
  x.fillStyle = '#6a4027'; x.fillRect(310, 210, 280, 280); x.fillStyle = '#7f5033'; x.fillRect(322, 222, 256, 256);
  for (const [cx, cy, k, a] of [[190, 350, 0, 0], [710, 350, 2, Math.PI], [450, 600, 1, -Math.PI / 2], [450, 100, 3, Math.PI / 2]]) {
    x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = k === 2 ? '#7fa9d4' : '#ddd8cf'; x.beginPath(); x.ellipse(-8, 0, 52, 92, 0, 0, 7); x.fill(); x.fillStyle = k === 2 ? '#d9d9de' : '#2e2724'; x.beginPath(); x.arc(8, 0, 38, 0, 7); x.fill();
    x.strokeStyle = '#efe0b8'; x.lineWidth = 4; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(-34 + i * 9, -34 + (i % 3) * 8); x.lineTo(-20 + i * 8, 36 - (i % 2) * 9); x.stroke(); } x.restore();
    const ux = Math.cos(a) * 128, uy = Math.sin(a) * 128; x.fillStyle = '#f7f4ec'; x.beginPath(); x.arc(cx + ux * 1.32, cy + uy * 1.32, 40, 0, 7); x.fill(); symbol(x, k, cx + ux * 1.32, cy + uy * 1.32, 25);
  }
});
// 쪽지: 글줄 한가운데를 지나도록 찢긴 네 조각
export const NW = 360, NH = 296, STRIP = 74;
export const tear = (k) => (u) => (k === 0 || k === 4 ? 0 : 6 * Math.sin(u * 31 + k * 2) + 4 * Math.sin(u * 67 + k * 5) + 2.5 * Math.sin(u * 131 + k));
export const noteStrip = (k) => canvas(NW + 20, STRIP + 40, (x) => {
  const p = new Path2D(), a = tear(k), b = tear(k + 1); for (let i = 0; i <= 60; i++) p.lineTo(10 + (i / 60) * NW, 20 + a(i / 60)); for (let i = 60; i >= 0; i--) p.lineTo(10 + (i / 60) * NW, 20 + STRIP + b(i / 60)); p.closePath();
  x.fillStyle = '#ecdcb0'; x.fill(p); x.save(); x.clip(p); x.fillStyle = '#d9c48e'; for (let i = 0; i < 40; i++) x.fillRect((i * 71) % NW, (i * 37) % 130, 40, 1); x.fillStyle = '#241a16'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 41px "Gowun Batang",serif';
  ['바람이 처음', '땅이 마지막', '불은 물보다 먼저'].forEach((t, i) => x.fillText(t, 10 + NW / 2, 20 + (i + 1 - k) * STRIP)); x.restore(); x.strokeStyle = '#9d8450'; x.lineWidth = 1.5; x.stroke(p);
});

// 열린 문 너머의 해 질 녘 마당
export const garden = () => canvas(620, 1050, (x) => {
  let g = x.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, '#c8606a'); g.addColorStop(0.45, '#f39a62'); g.addColorStop(1, '#ffd694'); x.fillStyle = g; x.fillRect(0, 0, 620, 660); x.fillStyle = '#fff1c9'; x.beginPath(); x.arc(400, 500, 58, 0, 7); x.fill();
  for (const [y, c, h] of [[590, '#a2596a', 70], [630, '#6f3f52', 52]]) { x.fillStyle = c; x.beginPath(); x.moveTo(0, 700); for (let i = 0; i <= 20; i++) x.lineTo(i * 31, y - h * Math.abs(Math.sin(i * 0.55 + h)) * 0.8); x.lineTo(620, 700); x.fill(); }
  x.fillStyle = '#4a2b33'; x.fillRect(0, 622, 620, 74); x.fillStyle = '#2d1b22'; for (let i = 0; i < 16; i++) x.fillRect(i * 41, 612, 30, 16); // 담장
  g = x.createLinearGradient(0, 690, 0, 1050); g.addColorStop(0, '#8d6a4a'); g.addColorStop(1, '#5b4632'); x.fillStyle = g; x.fillRect(0, 690, 620, 360);
  for (let i = 0; i < 6; i++) { const y = 720 + i * i * 9, w = 70 + i * 25; x.fillStyle = i % 2 ? '#a59683' : '#978873'; x.beginPath(); x.ellipse(310 + (i % 2 ? 26 : -22), y + 14, w, 12 + i * 4.5, 0, 0, 7); x.fill(); }
  for (let i = 0; i < 260; i++) { const y = 690 + Math.random() * 340, a = Math.random() * 620; if (Math.abs(a - 310) < 90 + (y - 690) * 0.3) continue; x.strokeStyle = ['#5e5a34', '#7b6b3a', '#46482b'][i % 3]; x.lineWidth = 3; x.beginPath(); x.moveTo(a, y); x.quadraticCurveTo(a + 4, y - 22, a + (Math.random() - 0.5) * 30, y - 34 - (y - 690) * 0.12); x.stroke(); }
  x.fillStyle = '#5f565a'; x.fillRect(98, 760, 22, 90); x.fillRect(70, 742, 78, 20); x.fillRect(82, 700, 54, 44); x.fillStyle = '#ffd27a'; x.fillRect(96, 710, 26, 26); x.fillStyle = '#4c4549'; x.beginPath(); x.moveTo(52, 702); x.lineTo(109, 662); x.lineTo(166, 702); x.fill(); // 석등
  x.strokeStyle = '#38212a'; x.lineCap = 'round'; const b = (a, c, l, d, w) => { if (l < 14) return; const e = a + Math.cos(d) * l, f = c + Math.sin(d) * l; x.lineWidth = w; x.beginPath(); x.moveTo(a, c); x.lineTo(e, f); x.stroke(); b(e, f, l * 0.77, d - 0.38, w * 0.66); b(e, f, l * 0.7, d + 0.42, w * 0.6); }; b(540, 790, 150, -1.75, 26);
});
