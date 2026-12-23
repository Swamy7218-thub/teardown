/* The data hall: one baked 1.2 m slice, repeated down the aisle, plus live pipes and one tray that slides out. */
import * as T from '../../vendor/three-kit.min.js?v=1223';
import { baked, flowing, tube, RED, BLUE } from './materials.js';

export const SLICE = 1.2, FIRST = -5, COUNT = 24, END = -(FIRST+COUNT)*SLICE; // slices run from z=+6 to z=END
export const TRAY = { x: .972, y: 1.262, z: -5.7 }, PIPE_X = 1.04, PIPE_Y = 2.95;

export function hall(assets, small) {
  const g = new T.Group(), uni = { front: { value: 9 }, therm: { value: 0 }, gain: { value: 1.12 } }, tick = [];
  const mr = baked(assets.racksLight, assets.racksHeat, uni), ms = baked(assets.shellLight, assets.shellHeat, uni);
  const find = n => { let r; assets.hall.traverse(o => { if (o.isMesh && (o.name === n || o.parent?.name === n)) r = o; }); r.updateWorldMatrix(true, false); return r; };
  const rack = find('racks'), shell = find('shell'), m = new T.Matrix4(), n = COUNT;
  const mirror = rack.geometry.clone(), ix = mirror.index.array.slice(); for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i+1]] = [ix[i+1], ix[i]]; mirror.setIndex(new T.BufferAttribute(ix, 1));
  const put = (geo, mat, sx, base) => { const im = new T.InstancedMesh(geo, mat, n); for (let k = 0; k < n; k++) im.setMatrixAt(k, m.makeScale(sx, 1, 1).setPosition(0, 0, -(FIRST+k)*SLICE).multiply(base)); im.frustumCulled = false; g.add(im); return im; };
  put(rack.geometry, mr, 1, rack.matrixWorld); put(mirror, mr, -1, rack.matrixWorld); put(shell.geometry, ms, 1, shell.matrixWorld);

  // main pipes over the aisle edge: blue in, red out, with a drop to every rack
  const z0 = -(FIRST)*SLICE+1, len = z0-END+8.2;
  const red = flowing(RED, { length: len, band: 1.1, speed: .55 }), blue = flowing(BLUE, { length: len, band: 1.1, speed: -.55 });
  const main = (x, mat, r) => { const t = new T.Mesh(new T.CylinderGeometry(r, r, len, 18, 1, true), mat); t.rotation.x = -Math.PI/2; t.position.set(x, PIPE_Y, z0-len/2); g.add(t); const uv = t.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i)); return t; };
  main(PIPE_X, red, .05); main(PIPE_X+.17, blue, .05); main(-PIPE_X, red, .05); main(-PIPE_X-.17, blue, .05);
  const drop = new T.CylinderGeometry(.014, .014, PIPE_Y-2.24, 8, 1, true), sr = new T.MeshStandardMaterial({ color: RED, roughness: .4 }), sb = new T.MeshStandardMaterial({ color: BLUE, roughness: .4 });
  for (const [x, mat, dz] of [[PIPE_X, sr, -.22], [PIPE_X+.17, sb, -.38]]) { const im = new T.InstancedMesh(drop, mat, n*4); let k = 0; for (let i = 0; i < n; i++) for (const q of [0, .6]) for (const s of [-1, 1]) im.setMatrixAt(k++, m.makeTranslation(s*x, 2.24+(PIPE_Y-2.24)/2, -(FIRST+i)*SLICE-q+dz+.0)); im.frustumCulled = false; g.add(im); }

  // the end wall, open in the middle, and the way through to the plant room
  const wm = new T.MeshBasicMaterial({ color: '#eceeee' }), W = (w, h, x, y) => { const o = new T.Mesh(new T.BoxGeometry(w, h, .3), wm); o.position.set(x, y, END-.15); g.add(o); };
  W(1.3, 4, -2.45, 2); W(1.3, 4, 2.45, 2); W(3.6, .4, 0, 3.55);

  // the tray
  const tray = assets.tray.clone(); tray.rotation.y = -Math.PI/2; tray.position.set(TRAY.x, TRAY.y, TRAY.z); g.add(tray);
  const hot = [], flow = [];
  tray.traverse(o => { if (!o.isMesh) return; o.material = o.material.clone(); o.material.aoMap = assets.trayAo; o.material.aoMap.channel = 0; if (o.material.name === 'chip') hot.push(o.material); if (/water_/.test(o.material.name)) flow.push(o.material); });
  const plates = tray.getObjectByName('plates');
  tick.push(t => { red.userData.u.t.value = t; blue.userData.u.t.value = t; });
  return { group: g, uni, tray, plates, hot, red, blue, tick: t => tick.forEach(f => f(t)) };
}
