/* Two close-ups that the machine itself is too small to show: the gel bed, and the cold fins. */
import * as T from '../../vendor/three-kit.min.js?v=1223';
import { RED, FOG } from './materials.js';
const rnd = s => () => (s = (s*16807)%2147483647)/2147483647, D = new T.Object3D(), V = new T.Vector3();
const ease = x => x*x*(3-2*x), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/* Gel bed. load 0..1 is how full the gel is, heat 0..1 warms the tubes. Scale: 1 unit is about 1 cm. */
export function gelStage(small) {
  const g = new T.Group(), R = rnd(77), W = 15, DZ = 7, sp = small ? .78 : .62, pos = [];
  for (const [y, layers, s] of [[0, 2, 1], [4.3, 1, 1]]) for (let l = 0; l < layers; l++) for (let x = -W/2; x < W/2; x += sp) for (let z = -DZ/2; z < DZ/2; z += sp*.87) { const row = Math.round((z+DZ/2)/(sp*.87)); pos.push([x+(row%2)*sp/2+(R()-.5)*.16, y+l*sp*.7+(R()-.5)*.1, z+(R()-.5)*.14, .8+R()*.4]); }
  const beads = new T.InstancedMesh(new T.SphereGeometry(1, small ? 10 : 14, small ? 8 : 10), new T.MeshStandardMaterial({ roughness: .1, metalness: 0, color: '#ffffff' }), pos.length), c = new T.Color(), dry = new T.Color('#e3e7e6'), wet = new T.Color('#3f7fe0');
  beads.instanceMatrix.setUsage(T.DynamicDrawUsage); g.add(beads);
  const alu = new T.MeshStandardMaterial({ color: '#cdd3d5', metalness: 1, roughness: .32 }), tubeM = new T.MeshStandardMaterial({ color: '#b4babc', roughness: .35 });
  for (const y of [-.42, 3.88]) { const p = new T.Mesh(new T.BoxGeometry(W+.6, .1, DZ+.4), alu); p.position.y = y; g.add(p); const lip = new T.Mesh(new T.BoxGeometry(W+.6, .8, .08), alu); lip.position.set(0, y+.32, DZ/2+.24); g.add(lip); }
  const tubes = [-5.2, -1.7, 1.8, 5.3]; for (const x of tubes) { const t = new T.Mesh(new T.CylinderGeometry(.34, .34, 12, 20), tubeM); t.position.set(x, 2, -.4); g.add(t); }
  // moisture: each dot stands for a share of the water in the air
  const N = small ? 150 : 300, dots = new T.InstancedMesh(new T.SphereGeometry(.075, 8, 6), new T.MeshBasicMaterial({ color: '#2f6fe0', toneMapped: false }), N), P = Array.from({ length: N }, () => ({ x: R(), y: R(), z: R()*DZ-DZ/2, s: .7+R()*.6, land: R(), k: Math.floor(R()*pos.length) }));
  dots.instanceMatrix.setUsage(T.DynamicDrawUsage); dots.frustumCulled = false; g.add(dots);
  let last = -1;
  const set = (load, heat, mode, t) => {
    if (Math.abs(load-last) > .004) { last = load; pos.forEach((p, i) => { const d = clamp(load*1.35-.35*(((p[0]+W/2)/W))), r = .27*p[3]*(.84+.36*Math.cbrt(d)); D.position.set(p[0], p[1], p[2]); D.scale.setScalar(r); D.rotation.set(0, 0, 0); D.updateMatrix(); beads.setMatrixAt(i, D.matrix); beads.setColorAt(i, c.copy(dry).lerp(wet, d*.8)); }); beads.instanceMatrix.needsUpdate = true; beads.instanceColor.needsUpdate = true; }
    tubeM.color.set('#b4babc').lerp(c.set(RED), heat);
    const catching = 1-mode; // 0 = air passing and gel filling, 1 = heated gel letting go
    P.forEach((p, i) => { const u = (p.x+t*(.05+.02*p.s))%1; let x, y, s = 1;
      if (mode < .5) { x = W/2+3-u*(W+6); const at = .35+p.land*.9, near = clamp((u-at)/.10); const y0 = 1.2+p.y*2.4; y = y0+(.75-y0)*ease(near)*(p.land < .62 ? 1 : 0); if (p.land < .62 && u > at+.1) s = 0; y += Math.sin(u*14+p.y*9)*.09; }
      else { const b = pos[p.k], w = (p.x+t*.16*p.s)%1; x = b[0]-w*w*9; y = (b[1] > 3 ? 4.6 : .9)+ease(clamp(w*1.6))*(1.0+1.6*p.y); s = (w < .05 ? w*20 : 1)*heat*(p.land < .25+.75*clamp(load*1.5) ? 1 : 0); p.zz = b[2]; }
      D.position.set(x, y, mode < .5 ? p.z : p.zz); D.scale.setScalar(p.s*s*(mode < .5 ? 1.15 : 1.3)); D.updateMatrix(); dots.setMatrixAt(i, D.matrix); }); dots.instanceMatrix.needsUpdate = true;
  };
  set(.05, 0, 0, 0); return { group: g, set };
}

/* A drop bends light, so it shows the room upside down: dark at the top, bright at the foot, one sharp glint. */
const waterDrop = () => new T.ShaderMaterial({ transparent: true, toneMapped: false,
  vertexShader: 'varying vec3 n;void main(){vec4 p=vec4(position,1.);n=normalize(normalMatrix*mat3(instanceMatrix)*(normal/vec3(.36,1.,1.)));gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*p;}',
  fragmentShader: 'varying vec3 n;void main(){vec3 m=normalize(n);float f=1.-abs(m.z);vec3 c=mix(vec3(.90,.95,.99),vec3(.20,.42,.80),smoothstep(-.75,.75,m.y));c=mix(c,vec3(.10,.27,.62),pow(f,3.)*.7);c+=smoothstep(.93,.97,dot(m,normalize(vec3(-.42,.62,.66))));gl_FragColor=vec4(c,.94);}' });

/* Cold fins. wet 0..1 grows the drops; past a size they slide down and fall into the pan. */
export function finStage(small) {
  const g = new T.Group(), R = rnd(1234), F = 9, gap = 1.15, H = 9, DZ = 6;
  const alu = new T.MeshStandardMaterial({ color: '#dfe4e6', metalness: .9, roughness: .3, side: T.DoubleSide }), cu = new T.MeshStandardMaterial({ color: '#cfd4d6', metalness: 1, roughness: .2 });
  const fin = new T.BoxGeometry(.06, H, DZ); for (let i = 0; i < F; i++) { const m = new T.Mesh(fin, alu); m.position.x = (i-(F-1)/2)*gap; g.add(m); }
  for (const y of [-2.7, .3, 3.3]) { const c = new T.Mesh(new T.CylinderGeometry(.4, .4, F*gap+3, 24), cu); c.rotation.z = Math.PI/2; c.position.set(0, y, 1.1); g.add(c); }
  const N = small ? 420 : 900, drops = new T.InstancedMesh(new T.SphereGeometry(1, 14, 10), waterDrop(), N); drops.frustumCulled = false; drops.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const P = Array.from({ length: N }, () => ({ f: Math.floor(R()*F), side: R() < .5 ? -1 : 1, y: (R()-.5)*(H-.6), z: (Math.pow(R(), .7)-.5)*(DZ-.3), s: .05+Math.pow(R(), 2.6)*.2, d: R() })); g.add(drops);
  const pan = new T.Mesh(new T.BoxGeometry(F*gap+2, .12, DZ+1.4), alu); pan.position.y = -H/2-1.1; g.add(pan);
  const water = new T.Mesh(new T.BoxGeometry(F*gap+1.8, 1, DZ+1.2), new T.MeshStandardMaterial({ color: '#2f6fe0', roughness: .04, metalness: .1, transparent: true, opacity: .86 })); g.add(water);
  const M = small ? 90 : 180, vap = new T.InstancedMesh(new T.SphereGeometry(.06, 8, 6), new T.MeshBasicMaterial({ color: '#2f6fe0', toneMapped: false }), M); vap.frustumCulled = false; g.add(vap); const Q = Array.from({ length: M }, () => [R(), R(), R(), R()]);
  const set = (wet, t) => {
    P.forEach((p, i) => { const grow = clamp(wet*1.5-p.d*.5), big = p.s > .135; let y = p.y, s = p.s*Math.cbrt(grow); let stretch = 1;
      if (big && grow > .5) { const c = (t*.16*(1+p.d)+p.d)%1; if (c > .45) { const f = (c-.45)/.55; y = p.y-f*f*(H*.5+p.y+1); stretch = 1.35; } s *= c < .12 ? c/.12 : 1; }
      D.position.set((p.f-(F-1)/2)*gap+p.side*(.03+s*.34), y, p.z); D.scale.set(s*.6, s*stretch, s); D.updateMatrix(); drops.setMatrixAt(i, D.matrix); }); drops.instanceMatrix.needsUpdate = true;
    Q.forEach((q, i) => { const u = (q[0]+t*.07*(1+q[1]))%1, x = (Math.floor(q[2]*(F-1))-(F-2)/2)*gap+(q[3]-.5)*.5; D.position.set(x, (q[1]-.5)*H*.9+Math.sin(u*9+q[3]*7)*.12, DZ/2+4.5-u*7.5); D.scale.setScalar(u > .62 ? Math.max(0, 1-(u-.62)/.2) : 1); D.updateMatrix(); vap.setMatrixAt(i, D.matrix); }); vap.instanceMatrix.needsUpdate = true;
    const h = .04+wet*.75; water.scale.y = h; water.position.y = -H/2-1.04+h/2;
  };
  set(0, 0); return { group: g, set };
}
