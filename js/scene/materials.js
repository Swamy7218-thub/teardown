/* Shared look: grey world, red for heat, blue for water. */
import * as T from '../../vendor/three-kit.min.js?v=1223';
export const FOG = '#dfe4e5', RED = '#e23a1f', BLUE = '#1f5fd0';

/* A plain white studio, rendered once and used as the light for every metal and glass part. */
export function studio(renderer) {
  const s = new T.Scene(), box = new T.BoxGeometry(1, 1, 1), basic = (c, k = 1) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide });
  const add = (m, sc, p) => { const o = new T.Mesh(box, m); o.scale.set(...sc); o.position.set(...p); s.add(o); };
  add(basic('#c9cfd1', .82), [20, 12, 20], [0, 4, 0]); add(basic('#9aa1a4', .75), [19.8, .1, 19.8], [0, -1.9, 0]);
  add(basic('#ffffff', 5.5), [3, .1, 12], [-3.4, 9.6, 0]); add(basic('#ffffff', 5.5), [3, .1, 12], [3.4, 9.6, 0]);
  add(basic('#ffffff', 2.6), [.1, 6, 7], [-9.7, 4, 3]); add(basic('#4d5356', 1), [.1, 9, 3], [9.6, 3, -4]); add(basic('#4d5356', 1), [5, 6, .1], [2, 2, 9.7]);
  const g = new T.PMREMGenerator(renderer), t = g.fromScene(s, .02).texture; g.dispose(); return t;
}

const RAMP = `vec3 heatRamp(float h){ vec3 a=vec3(.045,.10,.42), b=vec3(.30,.40,.74), c=vec3(.90,.80,.77), d=vec3(.93,.42,.27), e=vec3(.80,.10,.03);
  return h<.3?mix(a,b,h/.3):h<.52?mix(b,c,(h-.3)/.22):h<.76?mix(c,d,(h-.52)/.24):mix(d,e,(h-.76)/.24); }`;
/* Light is baked into the texture, so this material costs almost nothing to draw.
   uFront is a world z position: everything the front has passed shows its assumed temperature. */
export function baked(light, heat, uni) {
  const m = new T.MeshBasicMaterial({ map: light, toneMapped: false, fog: true });
  m.onBeforeCompile = s => {
    s.uniforms.uHeat = { value: heat }; s.uniforms.uFront = uni.front; s.uniforms.uTherm = uni.therm; s.uniforms.uGain = uni.gain;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWz;').replace('#include <fog_vertex>', `#include <fog_vertex>
      vec4 wq=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        wq=instanceMatrix*wq;
      #endif
      vWz=(modelMatrix*wq).z;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uHeat; uniform float uFront,uTherm,uGain; varying float vWz;\n'+RAMP)
      .replace('#include <map_fragment>', `#include <map_fragment>
      diffuseColor.rgb=min(diffuseColor.rgb*uGain,vec3(1.));
      if(uTherm>.001){ float h=texture2D(uHeat,vMapUv).r, l=dot(diffuseColor.rgb,vec3(.33)); float k=uTherm*smoothstep(uFront-.05,uFront+.05,vWz);
        diffuseColor.rgb=mix(diffuseColor.rgb,pow(heatRamp(clamp(h*.92+l*.16-.03,0.,1.)),vec3(1.9)),k);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),uTherm*(1.-smoothstep(0.,.10,abs(vWz-uFront)))*.9); }`);
  };
  return m;
}
/* A pipe with lighter bands that travel along it: you can see which way it flows. */
export function flowing(color, { band = .5, speed = .45, length = 1, rough = .36 } = {}) {
  const m = new T.MeshStandardMaterial({ color, roughness: rough, metalness: 0 }), u = { t: { value: 0 }, on: { value: 1 } };
  m.userData.u = u; m.defines = { USE_UV: '' };
  m.onBeforeCompile = s => {
    s.uniforms.uT = u.t; s.uniforms.uOn = u.on;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT,uOn;').replace('#include <color_fragment>', `#include <color_fragment>
      float fx=fract(vUv.x*${(length/band).toFixed(3)}-uT*${speed.toFixed(3)}); diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb,vec3(1.),.42),uOn*smoothstep(.0,.06,fx)*(1.-smoothstep(.30,.36,fx)));`);
  };
  return m;
}
export const bend = (pts, r = .16) => {        // polyline with rounded corners as one curve
  const P = pts.map(p => new T.Vector3(...p)), c = new T.CurvePath(); let from = P[0];
  for (let i = 1; i < P.length-1; i++) { const a = P[i-1].clone().sub(P[i]), b = P[i+1].clone().sub(P[i]), q = Math.min(r, a.length()*.48, b.length()*.48), s = P[i].clone().add(a.setLength(q)), e = P[i].clone().add(b.setLength(q)); c.add(new T.LineCurve3(from, s)); c.add(new T.QuadraticBezierCurve3(s, P[i], e)); from = e; }
  c.add(new T.LineCurve3(from, P[P.length-1])); return c;
};
export const tube = (pts, rad, mat, { r = .16, seg = 0, sides = 12 } = {}) => { const c = bend(pts, r), n = seg || Math.max(24, Math.round(c.getLength()*7)); return new T.Mesh(new T.TubeGeometry(c, n, rad, sides), mat); };
