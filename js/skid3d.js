/* Interactive Tower Recovery concept model. Drag to turn, slider to take apart. */
import * as T from '../vendor/three-kit.min.js?v=1223';
import { load } from './scene/load.js';
const NAMES={p1:'Drain tank',p2:'Filters',p3:'Ultrafiltration',p4:'RO membranes',p5:'Controls',p6:'Clean water'};
const AWAY={p1:[-1.7,.5,0],p2:[-.85,1.05,0],p3:[-.1,1.6,0],p4:[.55,.75,0],p5:[.9,.15,1.5],p6:[1.9,.6,0],pipes:[0,3,-.2]}; // x, up, towards viewer
export async function start(box,{calm,small}){
  const r=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'}); r.setPixelRatio(Math.min(devicePixelRatio,small?1.5:2)); r.toneMapping=T.ACESFilmicToneMapping; r.toneMappingExposure=.92; r.shadowMap.enabled=true; r.shadowMap.type=T.PCFSoftShadowMap;
  const s=new T.Scene(), cam=new T.PerspectiveCamera(28,1,.1,80), pm=new T.PMREMGenerator(r); s.environment=pm.fromScene(new T.RoomEnvironment(),.03).texture; s.environmentIntensity=.85;
  const key=new T.DirectionalLight('#ffffff',2.1); key.position.set(-5,8,7); key.castShadow=true; key.shadow.mapSize.set(2048,2048); Object.assign(key.shadow.camera,{left:-8,right:8,top:6,bottom:-5}); key.shadow.radius=5; key.shadow.bias=-.0004; s.add(key);
  const floor=new T.Mesh(new T.PlaneGeometry(60,60),new T.ShadowMaterial({opacity:.2})); floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; s.add(floor);
  const g=(await load(['recovery.glb'])).recovery; s.add(g);
  g.position.set(-4.2,0,1.2); const G={}, mats={};
  g.traverse(o=>{const k=(/^(p[1-6])[ _]/.exec(o.name)||[])[1]||(o.name==='pipes'?'pipes':o.name==='frame'?'frame':0); if(k&&!G[k]&&!o.isMesh)G[k]=o; if(o.isMesh){o.castShadow=o.receiveShadow=true;if(/water/i.test(o.material.name))o.material.color.set('#1f5fd0')}});
  const home={}; for(const k in G){home[k]=G[k].position.clone(); mats[k]=[]; G[k].traverse(o=>{if(o.isMesh){o.material=o.material.clone();mats[k].push(o.material)}})}
  const lab=box.querySelector('.v-labels'), L={}; for(const k in NAMES){const e=document.createElement('span');e.textContent=NAMES[k];lab.append(e);L[k]=e}
  box.append(r.domElement); r.domElement.setAttribute('aria-label','3D concept model of the recovery plant'); r.domElement.style.touchAction='pan-y';
  const c=new T.OrbitControls(cam,r.domElement); c.enableZoom=false; c.enablePan=false; c.enableDamping=!calm; c.minPolarAngle=.9; c.maxPolarAngle=1.5; c.target.set(.15,1.25,0); r.domElement.style.touchAction='pan-y';
  let ex=0, to=0, pick=null, dirty=true, vis=true; const dist=()=>{const a=cam.aspect;return (a>1.7?13.6:a>1.2?18.5:25)*(1+.3*ex)};
  const size=()=>{const w=box.clientWidth,h=box.clientHeight;r.setSize(w,h,false);r.domElement.style.width=w+'px';r.domElement.style.height=h+'px';cam.aspect=w/h;cam.updateProjectionMatrix();dirty=true}; size(); cam.position.set(-5.2,3.9,16.0).setLength(dist());
  const v=new T.Vector3(), bx=new T.Box3();
  const draw=()=>{
    for(const k in AWAY)if(G[k]){const a=AWAY[k];G[k].position.set(home[k].x+a[0]*ex,home[k].y+a[1]*ex,home[k].z+a[2]*ex)}
    c.target.y=1.25+.75*ex; const d=dist(), off=v.copy(cam.position).sub(c.target).setLength(d); cam.position.copy(c.target).add(off); cam.lookAt(c.target);
    for(const k in mats)for(const m of mats[k]){const dim=pick&&k!==pick;m.transparent=dim;m.opacity=dim?.16:1;m.depthWrite=!dim}
    r.render(s,cam);
    const show=ex>.35||pick; for(const k in L){if(!G[k])continue;bx.setFromObject(G[k]);bx.getCenter(v);v.y=bx.max.y+.16;v.project(cam);const e=L[k];e.style.opacity=(pick?k===pick:show&&!small)?1:0;e.style.transform='translate('+((v.x*.5+.5)*box.clientWidth)+'px,'+((-v.y*.5+.5)*box.clientHeight)+'px) translate(-50%,-100%)'}
  };
  const loop=()=>{if(!vis)return;const moved=c.update();if(Math.abs(to-ex)>.001){ex+=(to-ex)*(calm?1:.12);dirty=true}if(dirty||moved){draw();dirty=false}requestAnimationFrame(loop)};
  c.addEventListener('change',()=>dirty=true); new ResizeObserver(size).observe(box); new IntersectionObserver(e=>{const w=vis;vis=e[0].isIntersecting;if(vis&&!w)loop()}).observe(box);
  const sl=document.getElementById('explode'); sl.addEventListener('input',()=>{to=sl.value/100;dirty=true});
  const bs=[...document.querySelectorAll('#parts button')]; bs.forEach(b=>{b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>{pick=pick===b.dataset.p?null:b.dataset.p;bs.forEach(x=>{const on=x.dataset.p===pick;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});dirty=true})});
  draw(); box.classList.add('live'); loop(); window.__skid={set:(e,p)=>{ex=to=e;pick=p||null;draw()},groups:Object.keys(G)};
}
