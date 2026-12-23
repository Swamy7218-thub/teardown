/* Water flow diagram for the 10 MW example, drawn to scale. Same numbers as the investor model. */
import './tower-model.js';
export const tower = window.AcquaModel;
const SK = [{ in: 480, ev: 360, dr: 120, re: 0, t: 'The site buys 480. Evaporation takes 360, and 120 goes to the drain.' }, { in: 450, ev: 360, dr: 90, re: 0, t: 'Better control lets the water get a little saltier before each flush. The drain falls to 90, and the site buys 450.' }, { in: 387, ev: 360, dr: 27, re: 50, t: 'The plant cleans 50 of the 77 that drain and sends it back. While it runs, the site buys 387 and only 27 leaves.' }];
export function sankey(sk, buttons, txt, { calm, small }) {
  let sv = { ...SK[0] }, raf = 0; if (small) sk.setAttribute('viewBox', '0 0 760 470'); const INK = '#15191b', IN = '#1f5fd0', EV = '#c9dbf6', DR = '#5c666a';
  const flow = v => {
    const [x0, x1, x2, turn] = small ? [175, 330, 500, 430] : [250, 560, 900, 740], s = .62, y = 40, H = v.in*s, e = v.ev*s, b = (v.in-v.ev+v.re)*s, rh = v.re*s, out = v.dr*s, ty = y+e, by = y+e+58, m = (a, b) => (a+b)/2;
    const band = (xa, ya, xb, yb, h, h2, c) => `<path fill="${c}" d="M${xa} ${ya}C${m(xa, xb)} ${ya} ${m(xa, xb)} ${yb} ${xb} ${yb}V${yb+h2}C${m(xa, xb)} ${yb+h2} ${m(xa, xb)} ${ya+h} ${xa} ${ya+h}Z"/>`;
    let g = band(x0, y, x1, y, H, H, IN)+band(x1, y, x2, y, e, e, EV)+band(x1, ty, x2, by, Math.max(0, b-rh), out, DR);
    if (rh > .5) { const q = ty+b-rh+rh/2; g += `<path fill="none" stroke="${IN}" stroke-width="${rh}" d="M${x1} ${q}H${turn}Q${turn+50} ${q} ${turn+50} ${q+56}T${turn} ${q+112}H${x0}" stroke-linejoin="round"/><path fill="${IN}" d="M${x0-26} ${q+112}l27 -${rh/2+9}v${rh+18}z"/><text x="${m(x0, turn)}" y="${q+120}" style="fill:#fff" text-anchor="middle">${Math.round(v.re)}${small ? ' sent back' : ' cleaned and sent back'}</text>`; }
    const T = (x, yy, n, l, a) => `<text class="n" x="${x}" y="${yy}" text-anchor="${a}">${Math.round(n)}</text><text x="${x}" y="${yy+32}" text-anchor="${a}">${l}</text>`;
    g += T(x0-22, y+H/2+4, v.in, 'bought', 'end')+T(x2+22, y+e/2+4, v.ev, 'evaporates', 'start')+T(x2+22, by+out/2+10, v.dr, v.re > 1 ? 'leaves the site' : 'to the drain', 'start'); sk.querySelectorAll('path,text').forEach(n => n.remove()); sk.insertAdjacentHTML('beforeend', g); };
  const go = i => { const a = { ...sv }, b = SK[i], t0 = performance.now(); cancelAnimationFrame(raf); buttons.forEach((q, k) => q.setAttribute('aria-pressed', k === i)); txt.textContent = b.t; const f = n => { const u = calm ? 1 : Math.min(1, Math.max(0, (n-t0)/800)), e = u*u*(3-2*u); for (const k of ['in', 'ev', 'dr', 're']) sv[k] = a[k]+(b[k]-a[k])*e; flow(sv); if (u < 1) raf = requestAnimationFrame(f); }; f(performance.now()); };
  buttons.forEach((b, i) => b.addEventListener('click', () => go(i))); go(0);
}
