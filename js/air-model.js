/* Water-from-air plant model (AW-1000 research concept, not built).
   Carried over unchanged from the simulator that was live before this redesign. Letters show where each constant comes from:
   M = measured or published, L = plant or supplier rule, G = our estimate, still to be tested. tools/test-models.mjs pins the results. */
export const C = {
  chambers: 6,        // L
  catchMin: 100,      // M  minutes catching
  releaseMin: 20,     // M  minutes releasing
  labCollect: .71,    // M  share of vapour a lab condenser caught
  bedSlow: 3,         // G  a full tray is slower than a lab film
  latent: 2712,       // M  kJ to free 1 kg of water from the gel
  sensible: .128,     // G  MJ per kg gel per cycle
  losses: .15,        // G
  captureFrac: .35,   // G  share of the air's moisture caught in one pass
  sfp: .4,            // G  W of fan per m3/h
  airApproach: 8,     // G  air-cooled condenser runs this far above the air
  towerApproach: 8,   // L
  hpCoil: 12, hpLift: 15, // L
  hpCop: 4,           // G
  phe: 100,           // L  kW the heat exchanger can pass
  tankL: 2000         // L
};
export const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
export const RH = [54,44,36,37,37,62,75,81,83,79,73,63];                               // Hyderabad monthly means, %
export const T = [22,24.5,28,30.7,32,28.5,26,24.9,25,24.5,22.5,21.8];                 // Hyderabad monthly means, C
const UP = [[0,0],[15,.23],[30,.48],[60,1]], T80 = [[15,50],[30,45],[60,30]];
const lerpTable = (t, x) => { if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const [a, b] = [t[i-1], t[i]]; return a[1] + (b[1]-a[1])*(x-a[0])/(b[0]-a[0]); } return t[t.length-1][1]; };
export const psat = t => .61094*Math.exp(17.625*t/(t+243.04));                          // kPa
export const absHumidity = (t, rh) => psat(t)*1000*(rh/100)*18.015/(8.314*(t+273.15));  // g per m3
export const wetBulb = (t, rh) => t*Math.atan(.151977*Math.sqrt(rh+8.313659))+Math.atan(t+rh)-Math.atan(rh-1.676331)+.00391838*Math.pow(rh,1.5)*Math.atan(.023101*rh)-4.686035;
export const uptake = rh => lerpTable(UP, rh);                                          // g water per g gel
export const release = t => t < 39 ? 0 : t < 40 ? .8*(t-39) : Math.min(.9, .8+.1*(t-40)/20);
const monthly = (a, m) => { const i = Math.floor(m), f = m-i; return a[((i%12)+12)%12]*(1-f)+a[(((i+1)%12)+12)%12]*f; };

export function plant({ month = 7, heat = 50, cond = 'air', gel = 50 } = {}) {
  const rh = monthly(RH, month), t = monthly(T, month), hp = cond === 'hp';
  const tGel = heat+(hp ? C.hpLift : 0)-3, r = release(tGel), q = uptake(rh), tau = lerpTable(T80, rh)/Math.log(5)*C.bedSlow;
  const F = 1-Math.exp(-C.catchMin/tau), Lend = r > 0 ? q*F/(r+(1-r)*F) : q, Lres = Lend*(1-r), freed = Lend-Lres, tVap = tGel-2;
  const wb = wetBulb(t, rh), tCoil = cond === 'air' ? t+C.airApproach : cond === 'tower' ? wb+C.towerApproach : C.hpCoil;
  const g = Math.max(0, 1-psat(tCoil)/psat(tVap)), M0 = 1-psat(5)/psat(40), collect = C.labCollect*Math.min(1.05, g/M0);
  const events = C.chambers*(1440/(C.catchMin+C.releaseMin)), freedKg = gel*freed, waterKg = freedKg*collect, litres = events*waterKg;
  const P = C.releaseMin*60, duty = (freedKg*C.latent/P + gel*C.sensible*1000/P)*(1+C.losses), qCond = waterKg*2450/P, hpElec = hp ? qCond/C.hpCop : 0;
  const heatKw = Math.max(0, duty-(hp ? qCond+hpElec : 0)), ah = absHumidity(t, rh);
  const air = (C.chambers-1)*(gel*freed/(C.catchMin/60))*1000/(ah*C.captureFrac), fanKw = air*C.sfp/1000;
  const other = cond === 'air' ? .03*qCond : cond === 'tower' ? .02*qCond : 0, elec = fanKw+other+.6+.2+hpElec;
  const towerL = cond === 'tower' ? qCond*86400/2450*1.15 : 0;
  return { rh, t, wb, ah, q, r, tau, Lend, Lres, freed, tGel, tVap, tCoil, collect, events, freedKg, waterKg, litres, duty, heatKw, qCond, hpElec, air, fanKw, elec, towerL,
    kwhHeat: heatKw*24/litres, kwhElec: elec*24/litres, overPhe: duty > C.phe, fillH: C.tankL/litres*24 };
}
/* Gel load (g water per g gel) and phase of chamber i at minute m. Chambers are staggered by one release step. */
export function chamber(s, i, m) {
  const n = C.catchMin+C.releaseMin, x = (((m+i*C.releaseMin)%n)+n)%n;
  if (x < C.catchMin) return { phase: 'catch', u: x/C.catchMin, L: s.Lres+(s.q-s.Lres)*(1-Math.exp(-x/s.tau)) };
  const o = (x-C.catchMin)/C.releaseMin, l = (1-Math.exp(-4*o))/(1-Math.exp(-4));
  return { phase: 'release', u: o, L: s.Lend-(s.Lend-s.Lres)*l };
}
export const year = o => MONTHS.map((_, month) => plant({ ...o, month }).litres);
