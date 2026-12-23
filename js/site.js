/* AcquaHT home page. Plain JavaScript, no build step. Everything reads without it; this adds the 3D, the chamber and the live numbers. */
import { plant, absHumidity, uptake, release, psat, MONTHS, T as TEMP, RH } from './air-model.js';
import { sankey } from './flow.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, small = matchMedia('(max-width:860px)').matches, nf = n => Math.round(n).toLocaleString('en-US'), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const fill = i => i.style.setProperty('--v', (i.value-i.min)/(i.max-i.min)*100+'%');
$$('input[type=range]').forEach(i => { fill(i); i.addEventListener('input', () => fill(i)); });

/* header */
const burger = $('.burger'), nav = $('#nav'), setNav = o => { nav.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); burger.textContent = o ? 'Close' : 'Menu'; };
burger.addEventListener('click', () => setNav(!nav.classList.contains('open'))); nav.addEventListener('click', e => e.target.closest('a') && setNav(false)); addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setNav(false); burger.focus(); } });

/* journey */
const trip = $('.trip'), steps = $$('.steps>li');
if (calm || !window.canDraw) trip.classList.add('still'); else {
  const load = $('#load'); let J, starting = false, on = false;
  const plan = () => { const mid = innerHeight*(small ? .78 : .5), y = steps.map((li, i) => { const r = (i ? li.firstElementChild.nextElementSibling : li).getBoundingClientRect(); return i ? r.top+r.height/2-mid : r.top; }); // 0 when a step's label is centred
    let s = 0; if (y[0] >= 0) s = 0; else if (y[y.length-1] <= 0) s = y.length-1; else for (let i = 0; i < y.length-1; i++) if (y[i+1] > 0) { s = i+clamp(-y[i]/(y[i+1]-y[i])); break; } J?.set(s); return s; };
  const start = async () => { if (starting) return; starting = true; load.hidden = false; load.textContent = 'Loading 3D, 0%';
    try { const m = await import('./scene/journey.js'); J = await m.journey($('#trip'), { small, veil: $('#veil'), tags: $('#tags'), card: () => small ? 0 : steps[1].children[1].getBoundingClientRect().right, onBytes: f => { load.textContent = 'Loading 3D, '+Math.round(f*100)+'%'; } }); J.jump(plan()); trip.classList.add('live'); load.hidden = true; if (on) J.play(); window.__journey = J; }
    catch (e) { console.warn('3D view off:', e.message); load.hidden = true; trip.classList.add('still'); } };
  addEventListener('scroll', () => { if (on) plan(); }, { passive: true }); addEventListener('resize', plan);
  new IntersectionObserver(e => { on = e[0].isIntersecting; if (J) on ? (plan(), J.play()) : J.stop(); }).observe(trip);
  document.addEventListener('visibilitychange', () => { if (J) document.hidden || !on ? J.stop() : J.play(); });
  const soon = () => (window.requestIdleCallback || (f => setTimeout(f, 300)))(start, { timeout: 1500 }); document.readyState === 'complete' ? soon() : addEventListener('load', soon); }

$('#litres').innerHTML = '<i></i>'.repeat(210);

/* one chamber, seen from the side: canvas drawing in real proportions of moisture */
{
  const cv = $('#lab'), c = cv.getContext('2d'), I = { rh: $('#l-rh'), t: $('#l-t'), h: $('#l-h') }; let mode = 0, load = .35, W, H, on = false, last = 0, heat = 0; const N = 260, P = Array.from({ length: N }, (_, i) => ({ x: Math.random(), y: Math.random(), k: Math.random(), hit: Math.random(), v: .8+Math.random()*.5 }));
  const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = W*d; cv.height = H*d; c.setTransform(d, 0, 0, d, 0, 0); draw(0); };
  const S = () => { const rh = +I.rh.value, t = +I.t.value, h = +I.h.value; return { rh, t, h, ah: absHumidity(t, rh), q: uptake(rh), r: release(h-3) }; };
  const text = () => { const s = S(); $('#o-rh').textContent = s.rh+'%'; $('#o-t').textContent = s.t+' °C'; $('#o-h').textContent = s.h+' °C'; $('#r-ah').textContent = s.ah.toFixed(1)+' g/m³'; $('#r-q').textContent = s.q.toFixed(2)+' g per g'; $('#r-r').textContent = s.r ? Math.round(s.r*100)+'%' : 'nothing';
    $('#labt').textContent = !mode ? (s.rh < 35 ? 'Dry air. The gel still works, but it fills slowly and holds little.' : s.rh >= 60 ? 'Damp air. The gel can hold about its own weight in water.' : 'Middling air. The gel fills part of the way.') : (s.r === 0 ? 'Too cool. Below about 42 °C supply, the gel keeps its water.' : 'The dampers are shut. Warm water runs through the tubes and vapour leaves for the condenser.'); };
  const lines = (a, w = 1.5, col = '#15191b') => { c.beginPath(); a.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
  const blend = (a, b, t) => 'rgb('+a.map((v, i) => Math.round(v+(b[i]-v)*clamp(t))).join()+')';
  function draw(dt) {
    if (!W) return; const s = S(), full = s.q; const goal = mode ? load*(1-s.r) : full; if (!mode) load += (full-load)*(1-Math.exp(-dt*.28)); else if (s.r) load += (Math.max(full*(1-s.r), 0)-load)*(1-Math.exp(-dt*.55)); heat += ((mode ? clamp((s.h-25)/45) : 0)-heat)*(1-Math.exp(-dt*3));
    c.clearRect(0, 0, W, H); const m = Math.min(W, H*1.6), L = W*.17, R = W*.83, T = H*.16, B = H*.86, n = 5, gap = (B-T)/n, th = gap*.24, u = Math.max(1, m/620);
    const by = i => T+gap*(i+.72);
    for (let i = 0; i < n; i++) { const y = by(i), hgt = th*(.55+.45*Math.min(1.2, load)); c.fillStyle = blend([214, 220, 222], [88, 142, 226], load); const x0 = L+W*.03, x1 = R-W*.03; c.beginPath(); const bumps = Math.floor((x1-x0)/(9*u)), rr = (x1-x0)/bumps/2; for (let b = 0; b < bumps; b++) c.arc(x0+rr*(2*b+1), y-hgt+rr, rr, Math.PI, 0); c.lineTo(x1, y); c.lineTo(x0, y); c.closePath(); c.fill(); lines([[x0-4*u, y-6*u], [x0-4*u, y+1.5*u], [x1+4*u, y+1.5*u], [x1+4*u, y-6*u]], 2*u); }
    for (let k = 0; k < 4; k++) { const x = L+(R-L)*(.2+.2*k); c.lineWidth = 7*u; c.strokeStyle = blend([174, 182, 186], [226, 58, 31], heat*1.4); c.beginPath(); c.moveTo(x, T-H*.05); c.lineTo(x, B-H*.02); c.stroke(); }
    lines([[L, T-H*.05], [R, T-H*.05]], 3*u); lines([[L, B], [R, B]], 3*u);
    // dampers: open while catching, shut while releasing. The vapour door at the top right does the opposite.
    for (const x of [L, R]) for (let i = 0; i < 6; i++) { const y = T-H*.05+(B-T+H*.05)*(i+.5)/6, a = mode ? Math.PI/2 : .25, d = (B-T+H*.05)/12; lines([[x-Math.cos(a)*d, y-Math.sin(a)*d], [x+Math.cos(a)*d, y+Math.sin(a)*d]], 3*u); }
    const vx = R-W*.13, vw = W*.09, vy = T-H*.05; c.fillStyle = getComputedStyle(document.body).backgroundColor; lines([[vx, vy], [vx, H*.02]], 3*u); lines([[vx+vw, vy], [vx+vw, H*.02]], 3*u); c.clearRect(vx+2*u, vy-3*u, vw-4*u, 6*u); if (!mode) lines([[vx, vy], [vx+vw, vy]], 3*u); else lines([[vx, vy], [vx+vw*.15, vy+vw*.8]], 3*u);
    const count = mode ? Math.round(N*.8*clamp(load/1.0*1.4)*(s.r ? 1 : 0)) : Math.round(clamp(s.ah/34)*N); c.fillStyle = '#1f5fd0'; const wants = clamp((full-load)/full*1.5);
    P.forEach((p, i) => { p.x += dt*(mode ? .30 : .115)*p.v; if (p.x > 1) { p.x -= 1; p.y = Math.random(); p.hit = Math.random(); p.k = Math.random(); } if (i >= count) return; let x, y, a = 1; const lane = Math.floor(p.y*n), fy = p.y*n-lane;
      if (!mode) { x = p.x*W; const top = lane ? by(lane-1)+3*u : T-H*.03, bot = by(lane)-th*1.1; y = top+(bot-top)*(.12+.76*fy); const at = .24+p.k*.5; if (p.hit < .35+.3*wants && wants > .05) { const f = clamp((p.x-at)/.07); y += (by(lane)-th*.7-y)*f*f; if (p.x > at+.07) a = 0; } if (x < L || x > R) { const mid = T-H*.05+(B-T+H*.05)*p.y; y = mid; } }
      else { const sx = L+W*.05+p.k*(R-L-W*.1), sy = by(lane)-th, ex = vx+vw*(.2+.6*p.hit); const f = p.x; if (f < .55) { const g = f/.55; x = sx+(R-W*.015-sx)*g*g*(3-2*g); y = sy-gap*.25*Math.sin(g*Math.PI*.5); a = clamp(f*12); } else { const g = (f-.55)/.45; x = R-W*.015+(ex-R+W*.015)*clamp(g*2.2); y = (sy-gap*.25)+(H*.0-sy+gap*.25)*g; } a *= clamp(heat*2); }
      if (a <= 0) return; c.globalAlpha = a; c.beginPath(); c.arc(x, y, 2.6*u, 0, 7); c.fill(); }); c.globalAlpha = 1;
    c.fillStyle = '#464f53'; c.font = '500 '+Math.max(14, 15*u)+'px "Mona Sans",sans-serif'; c.textBaseline = 'middle'; const ly = H*.95; c.textAlign = 'left'; c.fillText(mode ? 'Dampers shut' : 'Damp air in', W*.02, ly); c.textAlign = 'right'; c.fillText(mode ? 'Vapour leaves at the top' : 'Drier air out', W*.98, ly); }
  const loop = now => { if (!on) return; const dt = Math.min(.05, (now-last)/1000 || 0); last = now; draw(dt); requestAnimationFrame(loop); };
  const set = m => { mode = m; $('#l-c').setAttribute('aria-pressed', !m); $('#l-r').setAttribute('aria-pressed', !!m); if (m && load < .15) load = S().q*.9; text(); if (calm) settle(); };
  const settle = () => { P.forEach(p => { p.x = Math.random(); }); for (let i = 0; i < 160; i++) { const s = S(); load += ((mode ? s.q*(1-s.r) : s.q)-load)*.03; } heat = mode ? clamp((S().h-25)/45) : 0; draw(0); };
  $('#l-c').addEventListener('click', () => set(0)); $('#l-r').addEventListener('click', () => set(1)); Object.values(I).forEach(i => i.addEventListener('input', () => { text(); if (calm) settle(); }));
  new ResizeObserver(size).observe(cv); if (!calm) new IntersectionObserver(e => { on = e[0].isIntersecting; if (on) { last = performance.now(); requestAnimationFrame(loop); } }).observe(cv); text(); if (calm) settle(); window.__lab = { set, step: (n, dt = .033) => { for (let i = 0; i < n; i++) draw(dt); } };
}

/* comparison */
{
  const D = (a, c = '#15191b', w = 3, f = 'none') => `<path d="${a}" fill="${f}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, tx = (x, y, s, an = 'middle') => `<text x="${x}" y="${y}" text-anchor="${an}" font-size="19" fill="#464f53">${s}</text>`, B = '#1f5fd0', R = '#e23a1f', drop = (x, y, r = 7) => `<path d="M${x} ${y-r*1.5}c${r*.4} ${r*.8} ${r} ${r*1.2} ${r} ${r*2}a${r} ${r} 0 1 1 ${-2*r} 0c0 ${-r*.8} ${r*.6} ${-r*1.2} ${r} ${-r*2}Z" fill="${B}"/>`, dots = (x0, x1, y0, y1, n, s) => { let o = '', r = s; for (let i = 0; i < n; i++) { r = r*16807%2147483647; const a = r/2147483647; r = r*16807%2147483647; o += `<circle cx="${(x0+(x1-x0)*a).toFixed(1)}" cy="${(y0+(y1-y0)*r/2147483647).toFixed(1)}" r="4" fill="${B}"/>`; } return o; };
  $('#svg-a').innerHTML = dots(20, 170, 40, 130, 22, 11)+D('M20 24H540M20 146H540')+D('M220 34v102M244 34v102M268 34v102M292 34v102M316 34v102', B, 5)+dots(370, 530, 40, 130, 9, 5)+drop(232, 158)+drop(268, 170)+drop(304, 158)+D('M340 162h54v30h-54zM340 177H328V146', '#15191b', 3)+tx(404, 184, 'Compressor', 'start')+tx(20, 184, 'All the air is chilled', 'start');
  $('#svg-b').innerHTML = dots(14, 96, 40, 130, 14, 11)+D('M14 24H110M14 146H110')+`<path d="M118 118h110a10 10 0 0 0 0-60H118a10 10 0 0 0 0 60Z" fill="${B}" opacity=".28"/>`+D('M118 30h112v110H118z')+D('M140 146v30M172 146v30M204 146v30', R, 7)+dots(250, 330, 62, 104, 9, 3)+D('M230 50H346M230 116H346')+D('M356 34v98M378 34v98M400 34v98M422 34v98M444 34v98', '#9aa4a8', 5)+drop(372, 156)+drop(400, 168)+drop(428, 156)+tx(120, 22, 'Gel', 'start')+tx(224, 182, 'Waste heat', 'start')+tx(462, 88, 'Outside air', 'start')+tx(462, 110, 'cools it', 'start');
  const i = $('#c-m'), upd = () => { const m = +i.value, p = plant({ month: m }), e = p.kwhElec*1000, h = p.kwhHeat*1000, X = 640; $('#o-m').textContent = MONTHS[m]; i.setAttribute('aria-valuetext', MONTHS[m]); $('#b-a').style.cssText = `left:${280/X*100}%;width:${120/X*100}%`; $('#b-b').style.width = e/X*100+'%'; $('#b-c').style.width = h/X*10+'%'; $('#n-b').textContent = Math.round(e/10)*10+' kWh'; $('#n-c').textContent = nf(h/100)*1 ? nf(Math.round(h/100)*100)+' kWh' : ''; const w = MONTHS[m];
    $('#cmpt').textContent = e < 270 ? `In ${w}, the gel machine needs less electricity than refrigeration. It also needs a lot of heat, which is why it only makes sense next to something that wastes heat.` : e <= 400 ? `In ${w}, there is no clear winner on electricity. The gel machine still needs free heat on top.` : `In ${w}, the gel machine loses. Dry, hot air makes the condenser too warm, and the fans run for little water. Fixing this is the main job of our research.`; };
  i.addEventListener('input', upd); upd();
}

sankey($('#sankey'), $$('#change .seg button'), $('#flowtxt'), { calm, small: matchMedia('(max-width:700px)').matches });

/* Tower Recovery model: loads only when it comes near the screen */
if (window.canDraw) new IntersectionObserver((e, ob) => { if (!e[0].isIntersecting) return; ob.disconnect(); import('./skid3d.js?v=1223').then(m => m.start($('#viewer'), { calm, small })).catch(x => console.warn('3D view off:', x.message)); }, { rootMargin: '60% 0px' }).observe($('#viewer'));

/* plan */
{
  const loop = (on) => { const n = ['Servers', 'Heat', 'Cooling water', 'Drain water', 'Water from air']; const w = 640, col = ['#15191b', '#e23a1f', '#1f5fd0', '#1f5fd0', '#1f5fd0']; let s = `<path d="M60 70H580" stroke="#c6cdcf" stroke-width="3"/>`; n.forEach((t, i) => { const x = 60+i*130, a = on.includes(i); s += `<circle cx="${x}" cy="70" r="26" fill="${a ? col[i] : '#fff'}" stroke="${a ? col[i] : '#9aa4a8'}" stroke-width="3"/><text x="${x}" y="126" text-anchor="middle" font-size="17" fill="${a ? '#15191b' : '#5c666a'}">${t.split(' ')[0]}</text><text x="${x}" y="150" text-anchor="middle" font-size="17" fill="${a ? '#15191b' : '#5c666a'}">${t.split(' ').slice(1).join(' ')}</text>`; }); return `<svg viewBox="0 0 640 164" role="img" aria-label="Covers: ${on.map(i => n[i]).join(', ')}">${s}</svg>`; };
  const D = [['2027', 'One data centre', 'Tower Control first, on one site. We show the saving on the customer’s own meter.', 'Moves on after five paid audits and 5% less water over 90 days.', [2, 3], 'none'],
    ['2028', 'Other cooling towers', 'Drug plants, hospitals, malls and office parks run the same towers. Tower Recovery cleans the drain water and sends it back.', 'Moves on when three sites return 65% of their drain water.', [2, 3], 'none'],
    ['After the bench', 'Heat that cleans salty water', 'For sites that may not discharge any water at all. Waste heat pushes vapour through a membrane and leaves the salt behind.', 'Moves on when the 45 °C bench passes, by 8 March 2027, and a paid pilot follows.', [1, 2, 3], 'none'],
    ['One day', 'Water from air', 'This is where we started, and we have not let it go. Our best design would make water at about ₹3,500 for 1,000 litres. A Hyderabad tanker charges ₹170 to ₹400.', 'Moves on when the cost falls about ninefold, or a site has no other source.', [1, 4], 'model'],
    ['The long aim', 'One system for heat and water', 'Every loop in a data centre reports to one place: heat out, water in, water lost, water made. The software decides which machine runs, hour by hour. We think of it as the operating system for the plant room.', 'This is an ambition. No part of it is built, and it depends on every step above.', [0, 1, 2, 3, 4], 'none']];
  const box = $('.stops'), out = $('#stop'); box.innerHTML = D.map((d, i) => `<button type="button" role="tab" id="st${i}" aria-controls="stop"><span>${d[0]}</span>${d[1]}</button>`).join(''); const bs = $$('button', box);
  const go = (k, f) => { bs.forEach((b, i) => { b.setAttribute('aria-selected', i === k); b.tabIndex = i === k ? 0 : -1; }); const d = D[k]; out.setAttribute('aria-labelledby', 'st'+k); out.innerHTML = loop(d[4])+`<h3>${d[1]}</h3><p>${d[2]}</p><p class="gate"><b>${k === 4 ? 'Status' : 'Gate'}</b>${d[3]}</p><p><span class="ev ${d[5]}">${d[5] === 'model' ? 'Our model' : 'Not tested yet'}</span></p>`; if (f) bs[k].focus(); };
  bs.forEach((b, i) => { b.addEventListener('click', () => go(i)); b.addEventListener('keydown', e => { const n = { ArrowDown: i+1, ArrowRight: i+1, ArrowUp: i-1, ArrowLeft: i-1, Home: 0, End: bs.length-1 }[e.key]; if (n !== undefined) { e.preventDefault(); go((n+bs.length)%bs.length, true); } }); }); go(0);
}

/* contact: writes an email in the visitor's own mail app */
{
  const W = { site: ['Start with the meter', 'A tower audit takes four weeks. We read the meters, sample the water and tell you what the drain costs. You keep the report, even if the answer is that you should not buy from us.', 'Site and city', 'Tower audit'], lab: ['Tell us what we have wrong', 'We need people who know gels, membranes, condensers or cooling towers. We can share our model, our assumptions and the parts we are least sure of.', 'Your field', 'Research partnership'], inv: ['Three gates, not one cheque', 'We are raising a $750,000 pre-seed in three gates. It funds the cooling-tower products and the membrane bench. It does not fund water from air. Ask for the deck.', 'Fund or role', 'Investor deck'] }; let w = 'site';
  const F = $('#form'), set = k => { w = k; $$('#who button').forEach(b => b.setAttribute('aria-pressed', b.dataset.w === k)); $('#who-h').textContent = W[k][0]; $('#who-p').textContent = W[k][1]; $('#f-xl').textContent = W[k][2]; };
  $$('#who button').forEach(b => b.addEventListener('click', () => set(b.dataset.w))); set('site');
  const body = () => { const v = n => F.elements[n].value.trim(); return `${v('message')}\n\n${v('name')}${v('org') ? '\n'+v('org') : ''}${v('extra') ? '\n'+W[w][2]+': '+v('extra') : ''}`; }, msg = t => { $('#sent').textContent = t; };
  const ok = () => { for (const n of ['name', 'message']) { const f = F.elements[n], bad = !f.value.trim(); f.setAttribute('aria-invalid', bad); if (bad) { msg(n === 'name' ? 'Please add your name.' : 'Please write a short message.'); f.focus(); return false; } } return true; };
  F.addEventListener('submit', e => { e.preventDefault(); if (!ok()) return; const u = 'mailto:swamynathan.jerra@acquahtlabs.in?subject='+encodeURIComponent(W[w][3])+'&body='+encodeURIComponent(body()); msg('Your mail app should open with the draft. If it does not, copy the text and send it to swamynathan.jerra@acquahtlabs.in.'); location.href = u; });
  $('#copy').addEventListener('click', async () => { if (!ok()) return; try { await navigator.clipboard.writeText(body()); msg('Copied. Send it to swamynathan.jerra@acquahtlabs.in.'); } catch { msg('Your browser blocked copying. Please select the message and copy it by hand.'); } });
}
