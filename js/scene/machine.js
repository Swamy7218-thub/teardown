/* AW-1000 concept: loads the Blender model, names its parts, takes it apart and shows what each chamber is doing. */
import * as T from '../../vendor/three-kit.min.js?v=1223';
import { flowing, RED, BLUE } from './materials.js';

/* where each part goes when the machine opens: x, y, z in metres */
const AWAY = { intake: [-1.55, 0, 0], roof: [0, 1.15, 0], cond: [.75, .95, 0], hx: [.55, 0, 1.35], treat: [.95, 0, 1.35], ctrl: [1.4, 0, 1.35], tank: [2.0, 0, 0], hot: [0, 1.75, .5], water: [1.2, .2, .9], skid: [0, 0, 0] };
for (let i = 1; i <= 6; i++) { const x = (i-3.5)*.22; AWAY['ch'+i] = [x, 0, 0]; AWAY['gel'+i] = [x, 0, 1.0]; AWAY['door'+i] = [x, 0, 1.75]; }
export const PARTS = [['intake', 'Air intake', 'Louvres and a dust filter'], ['gel3', 'Gel trays', 'Eight in each chamber'], ['roof', 'Exhaust fans', 'Pull room air through the gel'], ['hx', 'Heat exchanger', 'Takes heat, never the server water'], ['cond', 'Condenser', 'Vapour turns to liquid here'], ['treat', 'Treatment', 'Filters and UV light'], ['tank', 'Water tank', '2,000 litres']];
const DRY = new T.Color('#d8dfe2'), WET = new T.Color('#6f9fe6'), COLD = new T.Color('#aeb5b8'), HOT = new T.Color(RED);

export function machine(assets) {
  const root = new T.Group(), src = assets.machine.clone(true); root.add(src);
  const G = {}, home = {}, gel = [], tubes = [], rotors = [], glass = []; let hotMat, waterMat;
  src.traverse(o => { if (/^(skid|intake|ch\d|gel\d|door\d|roof|cond|hx|treat|ctrl|tank|hot|water)$/.test(o.name) && !o.isMesh) { G[o.name] = o; home[o.name] = o.position.clone(); } if (/^rotor/.test(o.name)) rotors.push(o); });
  const seen = new Map(), own = m => { if (!seen.has(m)) { const c = m.clone(); c.aoMap = assets.machineAo; c.aoMapIntensity = 1.15; seen.set(m, c); } return seen.get(m); };
  for (const k in G) G[k].traverse(o => { if (!o.isMesh) return; const n = o.material.name, i = +(/\d/.exec(k) || [0])[0];
    if (/^gel/.test(k)) { gel[i-1] = o.material = own(o.material).clone(); o.material.roughness = .22; }
    else if (/^ch/.test(k) && n === 'heat') { tubes[i-1] = o.material = own(o.material).clone(); o.material.color.copy(COLD); }
    else if (/^door/.test(k)) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .13; o.material.depthWrite = false; o.material.roughness = .03; o.material.metalness = .1; o.renderOrder = 3; glass.push(o.material); }
    else o.material = own(o.material); });
  const lights = Array.from({ length: 6 }, (_, i) => { const m = new T.MeshBasicMaterial({ color: '#8d9598' }), o = new T.Mesh(new T.BoxGeometry(.3, .012, .004), m); o.position.set(.74+.6*(i+.5), 1.958, .683); G['ch'+(i+1)] && (G['ch'+(i+1)].add(o), o.position.sub(home['ch'+(i+1)])); return m; });
  // soft floor contact, baked
  const floor = new T.Mesh(new T.PlaneGeometry(10.5, 5), new T.MeshBasicMaterial({ color: '#1b2124', alphaMap: assets.machineFloor, transparent: true, depthWrite: false, toneMapped: false, opacity: .8 })); floor.rotation.x = -Math.PI/2; floor.position.set(3.75, .002, 0); floor.renderOrder = -1; root.add(floor);
  // water level in the sight glass
  const lvl = new T.Mesh(new T.CylinderGeometry(.0125, .0125, 1.3, 12), new T.MeshStandardMaterial({ color: BLUE, roughness: .2 })); lvl.geometry.translate(0, .65, 0); lvl.position.set(6.7, .45, .636); lvl.scale.y = .001; if (G.tank) { G.tank.add(lvl); lvl.position.sub(home.tank); }
  src.traverse(o => { if (o.isMesh && o.parent === G.tank && o.material.name === 'water') { o.material = o.material.clone(); o.material.color.set('#e9eef0'); } });

  let ex = 0;
  const api = {
    root, parts: G, home, gel, tubes,
    explode(v) { if (v === ex) return; ex = v; for (const k in G) { const a = AWAY[k] || [0, 0, 0]; G[k].position.set(home[k].x+a[0]*v, home[k].y+a[1]*v, home[k].z+a[2]*v); } floor.material.opacity = .8*(1-.55*v); },
    chamberState(i, load, max, heat) { gel[i].color.copy(DRY).lerp(WET, Math.min(1, load/max)); tubes[i].color.copy(COLD).lerp(HOT, heat); lights[i].color.set(heat > .05 ? RED : BLUE); },
    level(v) { lvl.scale.y = Math.max(.001, v); }, doors(o) { glass.forEach(m => m.opacity = .13*o); },
    spin(dt, chamberFans, condFans) { rotors.forEach((r, i) => r.rotation.y += dt*(i < 3 ? chamberFans : condFans)*9); },
    anchor(k, out) { out.setFromObject(G[k]); return out; }
  };
  for (let i = 0; i < 6; i++) api.chamberState(i, .3+.1*i, 1, 0);
  return api;
}
