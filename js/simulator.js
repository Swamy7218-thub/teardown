/* Simulator page: water-from-air model (research) and cooling-tower payback model (product). All numbers come from the two model files. */
import { plant, chamber, year, C, MONTHS } from './air-model.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], nf = n => Math.round(n).toLocaleString('en-US'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, Tower = window.AcquaModel;
const fill = i => i.style.setProperty('--v', (i.value-i.min)/(i.max-i.min)*100+'%'), INK = '#15191b', WATER = '#1f5fd0', HEAT = '#e23a1f';
const burger = $('.burger'), nav = $('#nav'); burger.addEventListener('click', () => { const o = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', o); burger.textContent = o ? 'Close' : 'Menu'; });

/* state: kept across preview updates, never sent anywhere */
const A0 = { month: 7, heat: 50, gel: 50, cond: 'air' }, S0 = { mw: 10, price: 180, cycles: 4, ret: 65, both: true }; let A = { ...A0 }, S = { ...S0 }, tab = 'air', st = plant(A);

/* tabs */
const tabs = [$('#t-air'), $('#t-tower')], show = (t, focus) => { tab = t; tabs.forEach(b => { const on = b.id === 't-'+t; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); }); $('#air').hidden = t !== 'air'; $('#tower').hidden = t !== 'tower'; };
tabs.forEach((b, i) => { b.addEventListener('click', () => { show(b.id.slice(2)); try { history.replaceState(null, '', '#'+b.id.slice(2)); } catch {} }); b.addEventListener('keydown', e => { if (/Arrow/.test(e.key)) { e.preventDefault(); show(['tower', 'air'][i], true); } }); });

/* water from air */
const MAXL = 1300;
function air() {
  st = plant(A); const l = st.litres, m = MONTHS[Math.round(A.month)], ok = l > 1;
  $('#ao-m').textContent = m; $('#a-m').setAttribute('aria-valuetext', m); $('#ao-h').textContent = A.heat+' °C'; $('#ao-g').textContent = A.gel+' kg'; $('#a-l').textContent = nf(l);
  $('#a-t').textContent = !ok ? 'At this temperature the gel holds on to its water. Below about 42 °C supply, nothing comes out.' : `Average ${m} air: ${Math.round(st.rh)}% humidity at ${st.t.toFixed(0)} °C. The condenser catches ${Math.round(st.collect*100)}% of the vapour.`;
  $('#a-e').textContent = ok ? nf(st.kwhElec*1000)+' kWh' : 'none made'; $('#a-w').textContent = ok ? nf(st.kwhHeat*1000)+' kWh' : 'none made'; $('#a-k').textContent = nf(st.heatKw)+' kW'; $('#a-a').textContent = nf(st.air/100)*1 === 0 ? '0' : nf(Math.round(st.air/100)*100)+' m³ an hour'; $('#a-r').textContent = st.tGel.toFixed(0)+' °C'; $('#a-h2o').textContent = st.ah.toFixed(1)+' g/m³';
  const w = []; if (A.cond === 'tower' && ok) w.push(st.towerL >= l ? `No net water. The cooling tower would evaporate about ${nf(st.towerL)} litres a day to make ${nf(l)}.` : `The cooling tower would evaporate about ${nf(st.towerL)} litres a day. The net gain is only ${nf(l-st.towerL)}.`);
  if (st.overPhe) w.push(`This needs ${nf(st.duty)} kW of heat. Our heat exchanger is sized for ${C.phe} kW, so treat the result as out of range.`); if (A.cond === 'hp' && ok) w.push('The heat pump makes more water from the same gel, but it runs on electricity. Compare the figure above with ordinary refrigeration, 280 to 400 kWh.');
  $('#a-x').hidden = !w.length; $('#a-x').textContent = w.join(' '); months(); heatFlow(); versus(); loadChart(0);
}
function months() { const y = year({ heat: A.heat, gel: A.gel, cond: A.cond }), top = Math.max(MAXL, ...y), H = 220, W = 640/12; $('#months').innerHTML = y.map((v, i) => { const h = v/top*H, on = i === Math.round(A.month); return `<g data-m="${i}"><rect x="${i*W}" y="0" width="${W}" height="290" fill="transparent"/><rect x="${i*W+5}" y="${250-h}" width="${W-10}" height="${Math.max(1, h)}" fill="${on ? WATER : '#a9c3ee'}"/>${on ? `<text class="n" x="${i*W+W/2}" y="${240-h}" text-anchor="middle">${nf(v)}</text>` : ''}<text x="${i*W+W/2}" y="278" text-anchor="middle" ${on ? 'class="n"' : ''}>${MONTHS[i][0]}</text></g>`; }).join('')+`<path d="M0 250.5H640" stroke="${INK}"/>`; }
$('#months').addEventListener('click', e => { const g = e.target.closest('[data-m]'); if (g) { A.month = +g.dataset.m; sync(); } });
function heatFlow() { // heat into the gel for one release, split by what it did
  const lat = st.freedKg*C.latent, got = lat*st.collect, lost = lat-got, sens = A.gel*C.sensible*1000, loss = (lat+sens)*C.losses, tot = lat+sens+loss, rows = [['Frees water we collect', got, HEAT], ['Frees vapour we miss', lost, '#f0a08f'], ['Warms the gel', sens, '#8d979b'], ['Leaks away', loss, '#c6cdcf']]; let y = 8;
  $('#heatf').innerHTML = rows.map(([n, v, c]) => { const h = Math.max(1, v/tot*270), o = `<rect x="0" y="${y}" width="250" height="${h-2}" fill="${c}"/><text x="270" y="${Math.min(y+h/2+5, 286)}"><tspan style="font-weight:560;fill:${INK}">${Math.round(v/tot*100)}%</tspan><tspan dx="12">${n}</tspan></text>`; y += Math.max(h, 34); return o; }).join(''); }
/* water held by chamber one over two full cycles, with a marker at "now" */
function loadChart(min) {
  const phone = innerWidth < 860, W = phone ? 640 : 1200, L = phone ? 84 : 60, R = W-20, T = 240, top = Math.max(.3, st.q*1.12), X = m => L+m/T*(R-L), Y = v => 210-v/top*190; let p = '';
  for (let m = 0; m <= T; m += 1) p += (m ? 'L' : 'M')+X(m).toFixed(1)+' '+Y(chamber(st, 0, m).L).toFixed(1);
  const now = min%T, c = chamber(st, 0, now), band = [100, 220].map(m => `<rect x="${X(m)}" y="0" width="${X(20)-X(0)}" height="210" fill="${HEAT}" opacity=".13"/><text x="${X(m+20)}" y="-10" text-anchor="end" style="fill:#b92a11">Release</text>`).join('');
  $('#loadc').setAttribute('viewBox', `0 -36 ${W} 290`);
  $('#loadc').innerHTML = `${band}<path d="M${L} 210.5H${R}" stroke="${INK}"/><path d="${p}" fill="none" stroke="${WATER}" stroke-width="4"/><g id="now"><circle cx="${X(now)}" cy="${Y(c.L)}" r="8" fill="${WATER}" stroke="#fff" stroke-width="3"/></g><text x="${L-12}" y="${Y(st.q)+5}" text-anchor="end">${st.q.toFixed(1)} g</text><text x="${L-12}" y="215" text-anchor="end">0</text>${[0, 1, 2, 3, 4].map(h => `<text x="${X(h*60)}" y="244" text-anchor="${h === 4 ? 'end' : h ? 'middle' : 'start'}">${h ? h+' h' : 'Start'}</text>`).join('')}`;
  loadChart.mark = m => { m %= T; const d = $('#now circle'); d.setAttribute('cx', X(m)); d.setAttribute('cy', Y(chamber(st, 0, m).L)); };
}
function versus() { const e = st.litres > 1 ? st.kwhElec*1000 : NaN, max = 650, R = [['This machine, '+MONTHS[Math.round(A.month)], 'Our model, not built. Also needs waste heat', 0, e, WATER, isFinite(e) ? nf(e)+' kWh' : 'no water'], ['Refrigeration machines', 'Published range', 280, 400, '#5c666a', '280 to 400'], ['Watergen GEN-L', 'Company datasheet', 0, 350, '#5c666a', '350 kWh'], ['AirJoule', 'Company claim, uses low-grade heat', 0, 160, '#5c666a', '160 kWh']];
  $('#vs').innerHTML = R.map(([n, d, a, b, c, t]) => `<div><span>${n}<small>${d}</small></span><i style="--a:${a/max*100}%;--w:${isFinite(b) ? Math.min(100, (b-a)/max*100) : 0}%;--c:${c}"></i><b>${t}</b></div>`).join(''); }

/* cooling tower */
const lakh = n => (n < 0 ? 'minus ' : '')+'₹'+(Math.abs(n) >= 10 ? Math.abs(n).toFixed(0) : Math.abs(n).toFixed(1))+' lakh';
function towerSim() {
  const o = { mw: S.mw, price: S.price, cycles: S.cycles, ret: S.ret/100, both: S.both }, r = Tower.run(o), p = r.payback;
  $('#o-mw').textContent = o.mw+' MW'; $('#o-pr').textContent = '₹'+o.price+' per 1,000 litres'; $('#o-cy').textContent = o.cycles.toFixed(1); $('#o-re').textContent = S.ret+'%'; $('#s-re').disabled = !o.both;
  let v, w; if (o.cycles >= 6) { v = 'Keep your money.'; w = `Your towers already run at ${o.cycles.toFixed(1)} cycles. There is little drain water left to win.`; } else if (!o.both && o.cycles >= 5) { v = 'Tower Control adds nothing here.'; w = 'You already run at 5 cycles or more, which is where it would take you.'; }
  else if (!isFinite(p) || p > 8) { v = 'Do not buy this.'; w = o.price < 115 ? `Water at ₹${o.price} is too cheap for this to pay back.` : 'The savings do not cover the cost at this size and price.'; } else if (p > 4) { v = 'Only if supply worries you.'; w = 'It pays back slowly. It could still make sense if your water gets cut off in summer.'; }
  else { v = 'Worth an audit.'; w = o.cycles <= 4.2 ? 'Our refund promise would apply here: if Control saves less than 5% in 90 days, we remove it and pay you back.' : `At ${o.cycles.toFixed(1)} cycles, Control alone may save less than 5%, so the refund promise would not apply.`; }
  $('#verdict').textContent = v; $('#why').textContent = w; $('#b0').style.width = '100%'; $('#b1').style.width = r.after/r.before*100+'%'; $('#n0').textContent = nf(r.before)+',000'; $('#n1').textContent = nf(r.after)+',000';
  $('#r-w').textContent = r.pct.toFixed(0)+'%'; $('#r-s').textContent = lakh(r.net); $('#r-p').textContent = isFinite(p) ? (p > 20 ? 'over 20 years' : p.toFixed(1)+' years') : 'never'; $$('#places button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.p === o.price));
  const end = r.net*10-r.price, lo = Math.min(-r.price, end, -1), hi = Math.max(end, r.price*.4, 1), Y = m => 20+(hi-m)/(hi-lo)*200, X = t => 60+t*56, z = Y(0), line = `M${X(0)} ${Y(-r.price)}L${X(10)} ${Y(end)}`, pb = isFinite(p) && p < 10;
  $('#cash').innerHTML = `<path d="M${X(0)} ${z}H${X(10)}" stroke="${INK}"/>${pb ? `<path d="M${X(p)} ${z}L${X(10)} ${Y(end)}V${z}Z" fill="${WATER}" opacity=".18"/>` : ''}<path d="M${X(0)} ${z}V${Y(-r.price)}L${X(pb ? p : 10)} ${pb ? z : Y(end)}${pb ? '' : 'V'+z}Z" fill="#5c666a" opacity=".18"/><path d="${line}" stroke="${INK}" stroke-width="3" fill="none"/>${pb ? `<circle cx="${X(p)}" cy="${z}" r="7" fill="${WATER}"/><text class="n" x="${X(p)}" y="${z-16}" text-anchor="${p > 7 ? 'end' : 'middle'}">Paid back</text>` : ''}<text x="${X(0)}" y="252">Start</text><text x="${X(10)}" y="252" text-anchor="end">Year 10</text><text x="50" y="${z+5}" text-anchor="end">₹0</text>`;
  $('#cashcap').textContent = r.price ? `You pay ₹${r.price.toFixed(0)} lakh at the start. After ten years you are ${end >= 0 ? 'ahead' : 'behind'} by ₹${Math.abs(end).toFixed(0)} lakh, if water stays at today’s price and nothing needs replacing.` : 'Nothing to buy at these settings.';
}
const cyc = $('#cyc'), cycles = () => { const c = +cyc.value, d = 360/(c-1), X = x => 50+(x-2)/6*570, Y = v => 210-v/360*190; let p = ''; for (let x = 2; x <= 8.001; x += .1) p += (p ? 'L' : 'M')+X(x).toFixed(1)+' '+Y(360/(x-1)).toFixed(1); $('#cycv').textContent = c.toFixed(1);
  $('#cycg').innerHTML = `<path d="M50 210H620" stroke="${INK}"/><path d="${p}" fill="none" stroke="#5c666a" stroke-width="3"/><path d="M${X(4)} ${Y(120)}V210" stroke="${INK}" stroke-dasharray="4 5"/><text x="${X(4)}" y="236" text-anchor="middle">4 today</text><text x="50" y="236">2</text><text x="620" y="236" text-anchor="end">8 cycles</text><path d="M${X(c)} ${Y(d)}V210" stroke="${WATER}" stroke-width="12"/><circle cx="${X(c)}" cy="${Y(d)}" r="9" fill="${WATER}"/>`;
  $('#cycs').textContent = `At our 10 MW example, the drain takes ${nf(d)},000 litres a day. That is ${Math.round(d/(360+d)*100)}% of the water the site buys.`; };

/* wiring */
const sync = () => { $('#a-m').value = A.month; $('#a-h').value = A.heat; $('#a-g').value = A.gel; $(`[name=cond][value=${A.cond}]`).checked = true; $('#s-mw').value = S.mw; $('#s-pr').value = S.price; $('#s-cy').value = S.cycles; $('#s-re').value = S.ret; $(S.both ? '#pk2' : '#pk1').checked = true; $$('input[type=range]').forEach(fill); air(); towerSim(); cycles(); };
for (const [id, o, k] of [['#a-m', () => A, 'month'], ['#a-h', () => A, 'heat'], ['#a-g', () => A, 'gel'], ['#s-mw', () => S, 'mw'], ['#s-pr', () => S, 'price'], ['#s-cy', () => S, 'cycles'], ['#s-re', () => S, 'ret']]) $(id).addEventListener('input', e => { o()[k] = +e.target.value; fill(e.target); id[1] === 'a' ? air() : towerSim(); });
$$('[name=cond]').forEach(r => r.addEventListener('change', () => { A.cond = r.value; air(); })); $$('[name=pk]').forEach(r => r.addEventListener('change', () => { S.both = $('#pk2').checked; towerSim(); })); $$('#places button').forEach(b => b.addEventListener('click', () => { S.price = +b.dataset.p; sync(); })); $('#a-reset').addEventListener('click', () => { A = { ...A0 }; sync(); }); $('#s-reset').addEventListener('click', () => { S = { ...S0 }; sync(); }); cyc.addEventListener('input', () => { fill(cyc); cycles(); });

/* the six chambers, sped up: one second here is about four minutes in the machine */
const cells = Array.from({ length: 6 }, () => { const d = document.createElement('div'); d.innerHTML = '<b></b><span></span><i></i>'; $('#ch').append(d); return d; });
const paint = min => cells.map((d, i) => { const c = chamber(st, i, min), rel = c.phase === 'release'; d.className = rel ? 'rel' : ''; d.children[0].textContent = rel ? 'Release' : 'Catch'; d.children[1].textContent = Math.round(rel ? C.releaseMin*(1-c.u) : C.catchMin*(1-c.u))+' min left'; d.children[2].style.setProperty('--w', Math.min(100, c.L/1.35*100)+'%'); return c; });
async function view() {
  const box = $('#view'), note = $('#load'); let min = 6, on = false, held = false, last = 0, draw = null, tick = 0;
  const loop = now => { if (!on || tab !== 'air') { on = false; return; } const dt = Math.min(.05, (now-last)/1000 || 0); last = now; if (!held) min += dt*4; if ((tick = (tick+1)%6) === 0) { paint(min); loadChart.mark?.(min); } draw?.(dt, min); requestAnimationFrame(loop); };
  const go = () => { if (!on && !calm) { on = true; last = performance.now(); requestAnimationFrame(loop); } }; paint(min); loadChart.mark(min); new IntersectionObserver(e => { e[0].isIntersecting ? go() : on = false; }).observe(box); tabs[0].addEventListener('click', go);
  if (!window.canDraw) return; note.hidden = false; note.textContent = 'Loading 3D, 0%';
  try { const T = await import('../vendor/three-kit.min.js?v=1223'), [{ machine }, { studio, FOG }, as] = await Promise.all([import('./scene/machine.js'), import('./scene/materials.js'), import('./scene/load.js').then(m => m.load(['machine.glb', 'machine-ao.webp', 'machine-floor.webp'], f => { note.textContent = 'Loading 3D, '+Math.round(f*100)+'%'; }))]);
    const cv = document.createElement('canvas'); cv.setAttribute('aria-label', 'Concept machine in 3D. Drag to turn it.'); cv.setAttribute('role', 'img'); box.prepend(cv); const small = innerWidth < 860, r = new T.WebGLRenderer({ canvas: cv, antialias: true }); r.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75)); r.toneMapping = T.NeutralToneMapping; const s = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 60); s.background = new T.Color(FOG); s.environment = studio(r); const key = new T.DirectionalLight('#fff', 1.5); key.position.set(-4, 7, 6); s.add(key); const M = machine(as); M.root.position.x = -3.7; s.add(M.root);
    const o = new T.OrbitControls(cam, cv); o.enableZoom = o.enablePan = false; o.enableDamping = !calm; o.minPolarAngle = .5; o.maxPolarAngle = 1.52; o.minAzimuthAngle = -1.1; o.maxAzimuthAngle = 1.1; o.target.set(0, 1.0, 0); cv.style.touchAction = 'pan-y'; let lvl = 0;
    /* camera views: target x, y, z, angle round, angle down, share of the usual distance */
    const V = { all: [0, 1, 0, -.3, 1.36, 1], gel: [-1.2, 1.1, .3, -.12, 1.46, .42], heat: [1.0, 1.15, .3, -.3, 1.45, .34], water: [2.2, 1.0, .2, .42, 1.4, .46], top: [0, .9, 0, -.18, .62, .95] };
    const reach = () => Math.max(7.4, 17.2/cam.aspect), U = new T.Vector3(), sp = new T.Spherical(); let aim = null, exp = 0, want = 0, near = 1;
    const look = k => { aim = V[k]; $$('#cam [data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === k)); if (calm || !on) draw(1, min); };
    const steer = dt => {
      if (Math.abs(want-exp) > .001) { exp += (want-exp)*(calm ? 1 : Math.min(1, dt*8)); M.explode(exp); }
      if (!aim) return; const q = calm ? 1 : 1-Math.exp(-dt*4.5); sp.setFromVector3(U.copy(cam.position).sub(o.target)); near += (aim[5]-near)*q; sp.theta += (aim[3]-sp.theta)*q; sp.phi += (aim[4]-sp.phi)*q; sp.radius = reach()*near*(1+.35*exp);
      o.target.lerp(U.set(aim[0], aim[1], aim[2]), q); cam.position.setFromSpherical(sp).add(o.target); if (Math.abs(sp.theta-aim[3])+Math.abs(near-aim[5]) < .002 && Math.abs(want-exp) < .002) aim = null;
    };
    const size = () => { const w = box.clientWidth, h = box.clientHeight; r.setSize(w, h, false); cam.aspect = w/h; cam.updateProjectionMatrix(); cam.position.sub(o.target).setLength(reach()*near*(1+.35*exp)).add(o.target); draw?.(0, min); }; cam.position.set(-3.4, 2.7, 11);
    draw = (dt, m) => { const cs = Array.from({ length: 6 }, (_, i) => chamber(st, i, m)), hot = st.litres > 1; cs.forEach((c, i) => M.chamberState(i, c.L, 1.35, c.phase === 'release' ? Math.min(1, c.u*5, (1-c.u)*6) : 0)); M.spin(dt, st.air/15000, hot ? .8 : 0); lvl += ((m/1440*st.litres*6%C.tankL)/C.tankL-lvl)*.05; M.level(lvl); steer(dt); o.update(); r.render(s, cam); };
    $('#cam').hidden = false; o.addEventListener('start', () => { aim = null; }); $$('#cam [data-v]').forEach(b => b.addEventListener('click', () => look(b.dataset.v)));
    $('#v-x').addEventListener('input', e => { fill(e.target); want = e.target.value/100; aim ||= V[$('#cam [aria-pressed=true]').dataset.v]; if (calm || !on) draw(1, min); });
    $('#v-p').hidden = calm; $('#v-p').addEventListener('click', e => { held = !held; e.target.setAttribute('aria-pressed', held); e.target.textContent = held ? 'Play' : 'Pause'; });
    size(); new ResizeObserver(size).observe(box); o.addEventListener('change', () => { if (calm) r.render(s, cam); }); draw(0, min); box.classList.add('live'); window.__sim3d = { draw }; } catch (e) { console.warn('3D view off:', e.message); } note.hidden = true;
}
const start = d => { if (d?.A) { A = { ...A0, ...d.A }; S = { ...S0, ...d.S }; tab = d.tab || tab; } if (location.hash === '#tower') tab = 'tower'; show(tab); sync(); view(); };
window.claude?.hot?.snapshot?.(() => ({ A, S, tab })); window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
addEventListener('hashchange', () => { if (/^#(air|tower)$/.test(location.hash)) show(location.hash.slice(1)); });
