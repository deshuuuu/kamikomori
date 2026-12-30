// 첫 화면. 달빛이 든 장지문 너머로 커다란 뱀의 그림자가 지나간다.
import { canvas, talisman } from './draw.js';
const PI = Math.PI;
export function makeLobby(host) {
  const cv = document.createElement('canvas'), x = cv.getContext('2d'), sh = document.createElement('canvas'), s = sh.getContext('2d'), sb = document.createElement('canvas'), z = sb.getContext('2d'); cv.id = 'lobby'; cv.setAttribute('aria-hidden', 'true'); host.prepend(cv);
  const calm = matchMedia('(prefers-reduced-motion: reduce)'); let W = 0, H = 0, back = null, front = null, cx = 0, cy = 0, R = 0, last = -1;
  const tal = [0, 1, 2, 3].map((i) => talisman(i));
  function size() {
    const d = Math.min(devicePixelRatio || 1, 1.5); W = Math.round(innerWidth * d); H = Math.round(innerHeight * d); if (!W || !H) return; cv.width = W; cv.height = H; sh.width = Math.ceil(W / 5); sh.height = Math.ceil(H / 5); sb.width = sh.width; sb.height = sh.height; const tallScreen = H > W; R = Math.min(W * (tallScreen ? 0.42 : 0.3), H * 0.4); cx = W * (tallScreen ? 0.62 : 0.69); cy = H * (tallScreen ? 0.29 : 0.47); let seed = 7; const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
    back = canvas(W, H, (g) => { // 종이와 달
      g.fillStyle = '#0c1020'; g.fillRect(0, 0, W, H); let l = g.createRadialGradient(cx, cy, R * 0.2, cx, cy, Math.max(W, H) * 0.85); l.addColorStop(0, '#93a5bd'); l.addColorStop(0.3, '#566a8c'); l.addColorStop(0.62, '#26304c'); l.addColorStop(1, '#0c1020'); g.fillStyle = l; g.fillRect(0, 0, W, H);
      l = g.createRadialGradient(cx, cy, 0, cx, cy, R); l.addColorStop(0, '#f6f0dd'); l.addColorStop(0.86, '#e6e2d3'); l.addColorStop(0.95, '#c3cbd3cc'); l.addColorStop(1, '#c3cbd300'); g.fillStyle = l; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
      for (let i = 0; i < 900; i++) { g.strokeStyle = rnd(0, 1) < 0.5 ? `rgba(255,255,255,${rnd(0.01, 0.05)})` : `rgba(10,14,34,${rnd(0.02, 0.07)})`; g.lineWidth = rnd(0.5, 1.8) * d; const a = rnd(0, W), b = rnd(0, H), q = rnd(0, PI), k = rnd(12, 60) * d; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + Math.cos(q) * k * 0.5 + rnd(-8, 8), b + Math.sin(q) * k * 0.5, a + Math.cos(q) * k, b + Math.sin(q) * k); g.stroke(); }
    });
    front = canvas(W, H, (g) => { // 문살과 부적
      const c = R * 0.5, bar = Math.max(3, R * 0.022), post = R * 0.085; g.fillStyle = '#0a0b16'; g.shadowColor = 'rgba(5,6,16,.55)'; g.shadowBlur = bar * 2.2; g.shadowOffsetY = bar * 0.7;
      for (let a = cx % c; a < W + c; a += c) if (Math.abs(a - cx) > 2) g.fillRect(a - bar / 2, 0, bar, H); for (let b = (cy + c / 2) % c - c; b < H + c; b += c) g.fillRect(0, b - bar / 2, W, bar); for (const a of [cx - c * 4, cx, cx + c * 4]) g.fillRect(a - post / 2, 0, post, H); g.fillStyle = '#242238'; g.shadowColor = 'transparent'; for (const a of [cx - c * 4, cx, cx + c * 4]) g.fillRect(a - post / 2, 0, Math.max(1, d), H);
      const h = R * 0.68, w = h / 2; [[-0.02, -0.74, -0.05, 2], [0.03, 0, 0.035, 3], [-0.03, 0.76, -0.03, 0]].slice(0, H > W ? 2 : 3).forEach(([a, b, r, k]) => { g.save(); g.translate(cx + a * R, cy + b * R); g.rotate(r); g.shadowColor = 'rgba(5,6,16,.7)'; g.shadowBlur = R * 0.05; g.shadowOffsetY = R * 0.02; g.drawImage(tal[k], -w / 2, -h / 2, w, h); g.shadowColor = 'transparent'; g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(24,30,66,.3)'; g.fillRect(-w / 2, -h / 2, w, h); g.restore(); });
      const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(8,9,20,.55)'); v.addColorStop(0.25, 'rgba(8,9,20,0)'); v.addColorStop(0.7, 'rgba(8,9,20,0)'); v.addColorStop(1, 'rgba(8,9,20,.7)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    }); last = -1;
  }
  addEventListener('resize', size); size();
  const at = (u) => [(cx + R * (1.12 * Math.sin(u) + 0.42 * Math.sin(u * 0.47 + 1.1))) / 5, (cy + R * (0.86 * Math.sin(u * 1.31 + 0.8) + 0.22 * Math.sin(u * 0.61))) / 5];
  return { draw(t) {
    if (!back || cv.offsetParent === null && !host.offsetWidth) return; if (t - last < (calm.matches ? 1e9 : 0.03) && last >= 0) return; last = t; const q = calm.matches ? 8 : t * 0.16 + 5;
    s.clearRect(0, 0, sh.width, sh.height); s.fillStyle = '#0b0e20'; const N = 260, L = 7.2, big = (R / 5) * 0.2; let hx = 0, hy = 0, ha = 0;
    for (let i = 0; i <= N; i++) { const k = i / N, [a, b] = at(q - L * (1 - k)), r = big * Math.min(1, (k / 0.5) ** 0.8) * (k > 0.86 ? 1 - ((k - 0.86) / 0.14) * 0.42 : 1) + 0.4; s.beginPath(); s.arc(a, b, r, 0, 7); s.fill(); if (i === N) { ha = Math.atan2(b - hy, a - hx); } hx = a; hy = b; }
    s.save(); s.translate(hx, hy); s.rotate(ha); s.beginPath(); s.moveTo(-big * 0.6, -big * 0.56); s.bezierCurveTo(big * 0.2, -big * 1.15, big * 1.3, -big * 0.7, big * 1.75, -big * 0.14); s.quadraticCurveTo(big * 1.85, 0, big * 1.75, big * 0.14); s.bezierCurveTo(big * 1.3, big * 0.7, big * 0.2, big * 1.15, -big * 0.6, big * 0.56); s.fill(); const f = Math.max(0, Math.sin(t * 1.1)) ** 14; if (f > 0.05) { s.strokeStyle = '#0b0e20'; s.lineWidth = 0.9; s.beginPath(); s.moveTo(big * 1.7, 0); s.lineTo(big * (1.7 + 0.7 * f), 0); s.lineTo(big * (1.7 + 1.0 * f), -big * 0.16); s.moveTo(big * (1.7 + 0.7 * f), 0); s.lineTo(big * (1.7 + 1.0 * f), big * 0.16); s.stroke(); } s.restore();
    z.clearRect(0, 0, sb.width, sb.height); z.filter = 'blur(1.4px)'; z.drawImage(sh, 0, 0); x.drawImage(back, 0, 0); x.imageSmoothingQuality = 'high'; x.globalAlpha = 0.28; x.drawImage(sb, R * 0.05, R * 0.04, W, H); x.globalAlpha = 0.74; x.drawImage(sb, 0, 0, W, H); x.globalAlpha = 1; x.drawImage(front, 0, 0);
  } };
}
