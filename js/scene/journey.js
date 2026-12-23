/* The scroll journey: server hall, chip, pipe, machine, gel, fins, tank. One canvas, one camera. */
import * as T from '../../vendor/three-kit.min.js?v=1223';
import { studio, FOG } from './materials.js';
import { load } from './load.js';
import { hall, TRAY, END } from './hall.js';
import { machine, PARTS } from './machine.js';
import { gelStage, finStage } from './stages.js';
import { plant, chamber } from '../air-model.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => x*x*x*(x*(x*6-15)+10), mix = (a, b, t) => a+(b-a)*t, span = (s, a, b) => clamp((s-a)/(b-a));
const MX = -3.7, MZ = -32, GEL = 100, FIN = 200;
/* camera at each step: position, look-at, vertical field of view */
export const SHOTS = [
  { p: [.12, 1.55, 4.6], l: [0, 1.42, -10], f: 46 },                 // 0 hall
  { p: [0, 1.5, .4], l: [0, 1.4, -12], f: 46 },                      // 1 heat
  { p: [-.02, 2.0, -5.28], l: [.6, 1.27, -5.71], f: 38 },            // 2 chip
  { p: [-.42, 1.85, -9.4], l: [1.0, 2.75, -14.5], f: 46 },           // 3 pipe
  { p: [-.35, 2.15, -18.2], l: [.25, 1.75, -30], f: 42 },            // 4 door
  { p: [-2.9, 1.9, -23.3], l: [-.1, 1.05, MZ], f: 42 },               // 5 machine
  { p: [-3.2, 3.5, -19.6], l: [.05, 1.5, MZ], f: 46 },              // 6 apart
  { p: [-4.2, GEL+3.3, 14.2], l: [0, GEL+1.9, 0], f: 34 },           // 7 catch
  { p: [3.6, GEL+3.6, 13.4], l: [0, GEL+2.1, 0], f: 34 },            // 8 release
  { p: [6.4, FIN+2.2, 13.6], l: [0, FIN-.9, 0], f: 40 },             // 9 condense
  { p: [.5, 1.55, -26.2], l: [2.35, 1.1, MZ], f: 40 }                // 10 tank
];
const FILES = ['hall.glb', 'machine.glb', 'tray.glb', 'racks-light.webp', 'racks-heat.webp', 'shell-light.webp', 'shell-heat.webp', 'machine-ao.webp', 'machine-floor.webp', 'tray-ao.webp'];

export async function journey(canvas, { small, onBytes, veil, tags, still, card = () => 0 }) {
  const A = await load(small ? FILES.map(n => n === 'racks-light.webp' ? 'racks-light-sm.webp' : n) : FILES, onBytes); A.racksLight ||= A.racksLightSm;
  const r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.02;
  const s = new T.Scene(), cam = new T.PerspectiveCamera(46, 1, .05, 90), bg = new T.Color(FOG); s.background = bg; s.fog = new T.Fog(bg, 6, 26); s.environment = studio(r); s.environmentIntensity = 1.02;
  const key = new T.DirectionalLight('#ffffff', 1.5); key.position.set(-4, 7, 6); s.add(key);
  const H = hall(A, small), M = machine(A), Gs = gelStage(small), Fs = finStage(small); s.add(H.group, M.root, Gs.group, Fs.group);
  M.root.position.set(MX, 0, MZ); Gs.group.position.y = GEL; Fs.group.position.y = FIN;
  const ground = new T.Mesh(new T.PlaneGeometry(120, 80), new T.MeshBasicMaterial({ color: '#e6eaea' })); ground.rotation.x = -Math.PI/2; ground.position.set(0, -.012, END-40.3); ground.renderOrder = -2; s.add(ground);
  const st = plant({}), els = tags ? PARTS.map(([k, n, d]) => { const e = document.createElement('div'); e.innerHTML = '<b>'+n+'</b><span>'+d+'</span>'; tags.append(e); return [k, e]; }) : [];
  let edge = 0, W = 1, Hh = 1, dpr = 1, cur = 0, want = 0, last = 0, slow = 0, run = false, time = 0; const P = new T.Vector3(), L = new T.Vector3(), Q = new T.Vector3(), B = new T.Box3();
  const size = () => { W = canvas.clientWidth; Hh = canvas.clientHeight; edge = still ? 0 : card(); r.setPixelRatio(dpr); r.setSize(W, Hh, false); cam.aspect = W/Hh; };
  dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75);

  function pose(x) {
    const i = clamp(Math.floor(x), 0, SHOTS.length-2), f = clamp(x-i), a = SHOTS[i], b = SHOTS[i+1]; let e = ease(span(f, .1, .9)), v = 0, fov = mix(a.f, b.f, e);
    const cut = { 6: [[-1.75, 1.15, -30.2], [-1.46, 1.05, MZ], [-5.5, GEL+3.7, 17], [0, GEL+1.9, 0]], 8: [[1.5, GEL+3.4, 9.5], [-1, GEL+2.6, 0], [7.6, FIN+3, 17], [0, FIN-.6, 0]], 9: [[3.2, FIN+.4, 10.5], [0, FIN-2.6, 0], [.0, 1.9, -24.4], [2.0, 1.1, MZ]] }[i];
    if (cut) { v = 1-clamp(Math.abs(f-.5)/.13); v = ease(v); if (f < .5) { const q = ease(span(f, .1, .62)); P.fromArray(a.p).lerp(Q.fromArray(cut[0]), q); L.fromArray(a.l).lerp(Q.fromArray(cut[1]), q); fov = a.f; } else { const q = ease(span(f, .38, .92)); P.fromArray(cut[2]).lerp(Q.fromArray(b.p), q); L.fromArray(cut[3]).lerp(Q.fromArray(b.l), q); fov = b.f; } }
    else { P.fromArray(a.p).lerp(Q.fromArray(b.p), e); L.fromArray(a.l).lerp(Q.fromArray(b.l), e); }
    // narrow screens: keep the same width of the scene in view
    const ref = 1.55, asp = W/Hh; cam.fov = asp < ref ? Math.min(82, 2*Math.atan(Math.tan(fov*Math.PI/360)*Math.pow(ref/asp, mix(.72, .9, span(x, 4.2, 5)*(1-span(x, 6, 6.6)))))*180/Math.PI) : fov;
    cam.position.copy(P); cam.lookAt(L);
    const k = ease(clamp(x*1.6)); const up = Hh*(small ? .17 : .06)*(1-k); if (small) cam.setViewOffset(W, Hh, 0, Hh*.17*k+up, W, Hh); else cam.setViewOffset(W, Hh, -edge/2*k, up-24*k, W, Hh); // keep the subject clear of the text cam.updateProjectionMatrix();
    if (veil) veil.style.opacity = v;
  }
  function draw(dt = 0) {
    time += dt; const x = cur, t = time;
    pose(x);
    const inHall = x < 5.05, plantView = (x > 3.2 && x < 6.5) || x >= 9.5, gel = x >= 6.5 && x < 8.5, fin = x >= 8.5 && x < 9.5;
    H.group.visible = inHall; M.root.visible = plantView; ground.visible = plantView; Gs.group.visible = gel; Fs.group.visible = fin;
    s.fog.near = gel || fin ? 14 : mix(5, 13, span(x, 3.4, 5)); s.fog.far = gel || fin ? 30 : mix(27, 46, span(x, 3.4, 5));
    if (inHall) {
      const on = span(x, .3, .42)*(1-span(x, 1.45, 1.7)); H.uni.therm.value = on; H.uni.front.value = mix(5, -26, ease(span(x, .32, 1.0)));
      const out = ease(span(x, 1.35, 1.95))*(1-ease(span(x, 2.35, 2.9))); H.tray.position.x = TRAY.x-.76*out; H.tray.visible = out > .001;
      const lift = ease(span(x, 1.85, 2.0))*0; H.plates.position.y = lift; H.hot.forEach(m => m.color.set('#d6d9da')); H.tick(t);
    }
    if (plantView) {
      const ex = x < 8 ? ease(span(x, 5.15, 5.95))*(1-ease(span(x, 6.12, 6.36))) : 0; M.explode(ex); H.red.visible = true;
      const min = t*4.2; for (let i = 0; i < 6; i++) { const c = chamber(st, i, min); M.chamberState(i, c.L, st.Lend*1.15, c.phase === 'release' ? Math.min(1, c.u*5, (1-c.u)*6) : 0); }
      M.spin(dt, 1, .8); M.level(x < 8 ? .12 : .1+.82*ease(span(x, 9.55, 10)));
    }
    if (gel) { const mode = x < 7.5 ? 0 : 1, heat = ease(span(x, 7.45, 7.7)); const l = mode ? 1-.82*ease(span(x, 7.62, 8.3)) : .08+.9*ease(span(x, 6.7, 7.35)); Gs.set(l, heat, mode, t); }
    if (fin) Fs.set(ease(span(x, 8.55, 9.3)), t);
    r.render(s, cam);
    if (tags) { const show = clamp(1-Math.abs(x-6)*7); tags.style.opacity = show; if (show > 0) label(); }
  }
  // part names: sit above each part, and climb when two would overlap
  function label() {
    const put = els.map(([k, e]) => { M.anchor(k, B).getCenter(Q); Q.y = B.max.y+.05; Q.project(cam); return { e, x: (Q.x*.5+.5)*W, y: (-Q.y*.5+.5)*Hh-16, w: e.offsetWidth, h: e.offsetHeight }; }).sort((a, b) => b.y-a.y), done = [];
    for (const a of put) { a.x = clamp(a.x, edge+a.w/2+8, W-a.w/2-8); let y = a.y; for (let n = 0; n < 8; n++) { const hit = done.find(b => Math.abs(b.x-a.x) < (a.w+b.w)/2+6 && Math.abs((b.t+b.h/2)-(y-a.h/2)) < (a.h+b.h)/2+5); if (!hit) break; y = hit.t-6; } a.t = y-a.h; done.push(a); a.e.style.setProperty('--l', (a.y+14-y).toFixed(0)+'px'); a.e.style.transform = `translate(${a.x.toFixed(1)}px,${a.t.toFixed(1)}px) translateX(-50%)`; }
  }
  const loop = now => { if (!run) return; const dt = Math.min(.05, (now-last)/1000 || 0); last = now; slow = slow*.94+dt*.06; if (slow > .03 && dpr > 1 && time > 2) { dpr = Math.max(1, dpr-.25); slow = .016; size(); }
    cur += (want-cur)*(1-Math.exp(-dt*7)); if (Math.abs(want-cur) < .0004) cur = want; draw(dt); requestAnimationFrame(loop); };
  size(); new ResizeObserver(() => { size(); if (!run) draw(); }).observe(canvas); draw();
  return { set: v => { want = v; }, jump: v => { cur = want = v; }, play: () => { if (!run) { run = true; last = performance.now(); requestAnimationFrame(loop); } }, stop: () => { run = false; }, frame: (v, t = 3) => { cur = want = v; time = t; draw(.016); }, info: () => r.info.render, get at() { return cur; } };
}
