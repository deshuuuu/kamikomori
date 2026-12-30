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
export const talisman = (k) => canvas(256, 512, (x) => {
  x.fillStyle = '#f0e2b6'; x.fillRect(0, 0, 256, 512); for (let i = 0; i < 240; i++) { x.fillStyle = `rgba(120,80,30,${Math.random() * 0.07})`; x.fillRect(Math.random() * 256, Math.random() * 512, 30, 2); }
  x.strokeStyle = '#b3241d'; x.lineWidth = 9; x.strokeRect(14, 14, 228, 484); x.lineWidth = 3; x.strokeRect(27, 27, 202, 458);
  x.fillStyle = '#b3241d'; x.beginPath(); x.arc(128, 78, 32, 0, 7); x.fill(); x.fillStyle = '#f0e2b6'; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3; x.beginPath(); x.moveTo(128, 78); x.lineTo(128 + Math.cos(a - 0.35) * 27, 78 + Math.sin(a - 0.35) * 27); x.lineTo(128 + Math.cos(a + 0.35) * 27, 78 + Math.sin(a + 0.35) * 27); x.fill(); }
  glyph(x, k, 128, 245, 80); x.fillStyle = '#7a1713'; x.textAlign = 'center'; x.font = '700 27px "Gowun Batang",serif'; x.fillText('작년 섣달', 128, 408); x.font = '22px "Gowun Batang",serif'; x.fillText('새로 붙임', 128, 446);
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
