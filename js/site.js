/* AcquaHT Labs site behaviour. Plain JavaScript, no build step. */
{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches, small=matchMedia('(max-width:700px)').matches;
const saver=!!(navigator.connection&&navigator.connection.saveData), weak=(navigator.deviceMemory||8)<=2;
const nf=n=>Math.round(n).toLocaleString('en-US'), clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

/* ---- header ---- */
const top=$('.top'), burger=$('.burger'), nav=$('#nav');
const onScroll=()=>top.classList.toggle('on',scrollY>innerHeight*.7||(small&&scrollY>40)); addEventListener('scroll',onScroll,{passive:true}); onScroll();
const setNav=o=>{nav.classList.toggle('open',o);top.classList.toggle('open',o);burger.setAttribute('aria-expanded',o);burger.textContent=o?'Close':'Menu'};
burger.addEventListener('click',()=>setNav(!nav.classList.contains('open')));
nav.addEventListener('click',e=>{if(e.target.closest('a'))setNav(false)}); addEventListener('keydown',e=>{if(e.key==='Escape')setNav(false)});

/* ---- hero vapour video: desktop only, never for reduced motion or data saver ---- */
const hv=$('.hero-v');
if(!calm&&!small&&!saver&&!weak){hv.src=hv.dataset.src;hv.play().catch(()=>{});new IntersectionObserver(e=>e[0].isIntersecting?hv.play().catch(()=>{}):hv.pause()).observe(hv)}

/* ---- register: six meter drums ---- */
function register(el,v){
  const d=String(Math.round(v)).padStart(6,'0');
  if(el.children.length!==d.length){el.innerHTML=[...d].map(()=>'<i><span>'+[0,1,2,3,4,5,6,7,8,9].map(n=>'<b>'+n+'</b>').join('')+'</span></i>').join('');el.setAttribute('role','img')}
  el.setAttribute('aria-label',nf(v)+' litres');
  [...d].forEach((c,i)=>{el.children[i].firstChild.style.transform='translateY(-'+c*10+'%)'});
}

/* ---- film: frames scrubbed by scroll ---- */
const film=$('.film'), cv=$('#film'), steps=$$('.steps li'), N=72;
const src=i=>(small?'film-sm/f':'film/f')+String(i).padStart(3,'0')+'.webp';
if(calm||saver||weak){
  film.classList.add('still');
  steps.forEach(li=>{const im=new Image();im.loading='lazy';im.alt='';im.width=1440;im.height=810;im.src='film/f'+String(Math.round(li.dataset.t*(N-1))).padStart(3,'0')+'.webp';li.prepend(im)});
}else{
  const ctx=cv.getContext('2d'), fr=new Array(N); let cur=0, want=0, drawn=-1, active=false, started=false;
  const size=()=>{const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.5);cv.width=r.width*d;cv.height=r.height*d;drawn=-1};
  const near=i=>{for(let k=0;k<N;k++){if(fr[i-k])return i-k;if(fr[i+k])return i+k}return -1};
  const draw=()=>{const i=near(Math.round(cur));if(i<0||i===drawn)return;drawn=i;const m=fr[i],s=Math.max(cv.width/m.naturalWidth,cv.height/m.naturalHeight),w=m.naturalWidth*s,h=m.naturalHeight*s;
    const fx=small?[.32,.5,.5,.5,.5][clamp(Math.round(cur/(N-1)*4),0,4)]:.5; ctx.drawImage(m,(cv.width-w)*fx,(cv.height-h)*.5,w,h)};
  const load=i=>new Promise(r=>{if(fr[i])return r();const m=new Image();m.decoding='async';m.onload=()=>{fr[i]=m;if(active)draw();r()};m.onerror=r;m.src=src(i)});
  const start=async()=>{if(started)return;started=true;await load(0);size();draw();const order=[];for(const st of[12,6,3,1])for(let i=0;i<N;i+=st)if(!order.includes(i))order.push(i);let k=0;const lane=async()=>{while(k<order.length)await load(order[k++])};await Promise.all([lane(),lane(),lane(),lane(),lane(),lane()])};
  const hud=$('#hudreg'), lab=$('#hudlab'); let step=-1; register(hud,0);
  const plan=()=>{ // map scroll to film time through the steps' own positions
    const y=scrollY+innerHeight*(small?.76:.62), pts=steps.map(li=>{const c=li.firstElementChild,r=c.getBoundingClientRect();return[r.top+scrollY+r.height/2,+li.dataset.t]});
    let t; if(y<=pts[0][0])t=pts[0][1]*clamp((y-(pts[0][0]-innerHeight))/innerHeight,0,1); else if(y>=pts[pts.length-1][0])t=1; else for(let i=0;i<pts.length-1;i++)if(y<pts[i+1][0]){const u=(y-pts[i][0])/(pts[i+1][0]-pts[i][0]);t=pts[i][1]+(pts[i+1][1]-pts[i][1])*u;break}
    want=t*(N-1); let s=0; pts.forEach((p,i)=>{if(y>p[0]-innerHeight*.42)s=i}); if(s!==step){step=s;const d=steps[s].dataset;register(hud,+d.v);lab.textContent=d.l}
  };
  const tick=()=>{if(!active)return;plan();cur+=(want-cur)*.16;if(Math.abs(want-cur)<.02)cur=want;draw();requestAnimationFrame(tick)};
  new IntersectionObserver(e=>{const on=e[0].isIntersecting;if(on)start();if(on&&!active){active=true;tick()}else active=on},{rootMargin:'60% 0px'}).observe(film);
  addEventListener('resize',()=>{size();draw()}); window.__film={ready:()=>fr.filter(Boolean).length,go:()=>{plan();cur=want;drawn=-1;draw()}};
}

/* ---- cycles ---- */
const cyc=$('#cyc'), cycles=()=>{const c=+cyc.value,d=360/(c-1),f=360+d;$('#cycv').textContent=c.toFixed(1);$('#cycb').style.width=d/360*100+'%';$('#cycm').style.left=120/360*100+'%';
  $('#cycs').innerHTML='The drain takes <b>'+nf(d)+',000 litres</b> a day, '+Math.round(d/f*100)+'% of the water this site buys. The black line marks today’s 120,000.'};
cyc.addEventListener('input',cycles); cycles();

/* ---- water flow diagram, to scale ---- */
const SK=[{in:480,ev:360,dr:120,re:0,t:'The site buys 480. Evaporation takes 360, and 120 goes to the drain.'},{in:450,ev:360,dr:90,re:0,t:'Better control lets the water get a little saltier before each flush. The drain falls to 90, and the site buys 450.'},{in:387,ev:360,dr:27,re:50,t:'The plant cleans 50 of the 77 that drain and sends it back. While it runs, the site buys 387 and only 27 leaves.'}];
const sk=$('#sankey'); let sv={...SK[0]}, raf=0;
if(small) sk.setAttribute('viewBox','0 0 760 470');
function flow(v){
  const [x0,x1,x2,turn]=small?[175,330,500,430]:[250,560,900,740];
  const s=.62,y=40,H=v.in*s,e=v.ev*s,b=(v.in-v.ev+v.re)*s,rh=v.re*s,out=v.dr*s,ty=y+e, by=y+e+58, m=(a,b)=>(a+b)/2;
  const band=(xa,ya,xb,yb,h,h2,c)=>'<path fill="'+c+'" d="M'+xa+' '+ya+'C'+m(xa,xb)+' '+ya+' '+m(xa,xb)+' '+yb+' '+xb+' '+yb+'V'+(yb+h2)+'C'+m(xa,xb)+' '+(yb+h2)+' '+m(xa,xb)+' '+(ya+h)+' '+xa+' '+(ya+h)+'Z"/>';
  let g=band(x0,y,x1,y,H,H,'#7f9296')+band(x1,y,x2,y,e,e,'#c3cecf')+band(x1,ty,x2,by,b-rh>0?b-rh:0,out,'#c92c19');
  if(rh>.5){const q=ty+b-rh+rh/2; g+='<path fill="none" stroke="#0b7f8c" stroke-width="'+rh+'" d="M'+x1+' '+q+'H'+turn+'Q'+(turn+50)+' '+q+' '+(turn+50)+' '+(q+56)+'T'+turn+' '+(q+112)+'H'+x0+'" stroke-linejoin="round"/><path fill="#0b7f8c" d="M'+(x0-26)+' '+(q+112)+'l27 -'+(rh/2+9)+'v'+(rh+18)+'z"/><text x="'+m(x0,turn)+'" y="'+(q+120)+'" style="fill:#fff" text-anchor="middle">'+Math.round(v.re)+(small?' sent back':' cleaned and sent back')+'</text>'}
  const T=(x,yy,n,l,a,c)=>'<text class="n" x="'+x+'" y="'+yy+'" text-anchor="'+a+'" style="fill:'+c+'">'+Math.round(n)+'</text><text x="'+x+'" y="'+(yy+32)+'" text-anchor="'+a+'">'+l+'</text>';
  g+=T(x0-22,y+H/2+4,v.in,'bought','end','#12181a')+T(x2+22,y+e/2+4,v.ev,'evaporates','start','#12181a')+T(x2+22,by+out/2+10,v.dr,v.re>1?'leaves the site':'to the drain','start','#c92c19');
  $$('path,text',sk).forEach(n=>n.remove()); sk.insertAdjacentHTML('beforeend',g);
}
function goFlow(i){const a={...sv},b=SK[i],t0=performance.now();cancelAnimationFrame(raf);$$('.seg button').forEach((q,k)=>q.setAttribute('aria-pressed',k===i));$('#flowtxt').textContent=b.t;
  const f=n=>{const u=calm?1:clamp((n-t0)/800,0,1),e=u*u*(3-2*u);['in','ev','dr','re'].forEach(k=>sv[k]=a[k]+(b[k]-a[k])*e);flow(sv);if(u<1)raf=requestAnimationFrame(f)};f(performance.now())}
$$('.seg button').forEach((b,i)=>b.addEventListener('click',()=>goFlow(i))); goFlow(0);

/* ---- simulator ---- */
const F={mw:$('#s-mw'),pr:$('#s-pr'),cy:$('#s-cy'),re:$('#s-re')};
const lakh=x=>(x<0?'−':'')+'₹'+(Math.abs(x)>=100?(Math.abs(x)/100).toFixed(2)+' crore':Math.abs(x).toFixed(1)+' lakh');
/* money in minus money out, year by year for ten years */
function cash(r){
  const W=520,H=190,L=8,R=512,T=16,B=150,a=-r.price,z=a+10*r.net,hi=Math.max(z,0,r.price*.35),lo=Math.min(a,z),y=v=>T+(hi-v)/(hi-lo||1)*(B-T),x=t=>L+t/10*(R-L),y0=y(0);
  const pb=isFinite(r.payback)&&r.payback<10?r.payback:null, end=pb===null?10:pb;
  let g='<line x1="'+L+'" x2="'+R+'" y1="'+y0+'" y2="'+y0+'" stroke="#7f9296"/><path fill="#e8604c" opacity=".28" d="M'+x(0)+' '+y0+'V'+y(a)+'L'+x(end)+' '+(pb===null?y(z):y0)+'V'+y0+'Z"/><line x1="'+x(0)+'" y1="'+y(a)+'" x2="'+x(end)+'" y2="'+(pb===null?y(z):y0)+'" stroke="#ee6a55" stroke-width="4" stroke-linecap="round"/>';
  if(pb!==null)g+='<path fill="#6fd0d6" opacity=".22" d="M'+x(pb)+' '+y0+'L'+R+' '+y(z)+'V'+y0+'Z"/><line x1="'+x(pb)+'" y1="'+y0+'" x2="'+R+'" y2="'+y(z)+'" stroke="#6fd0d6" stroke-width="4" stroke-linecap="round"/><circle cx="'+x(pb)+'" cy="'+y0+'" r="7" fill="#fff"/>';
  g+='<text x="'+L+'" y="182">You pay</text><text x="'+x(5)+'" y="182" text-anchor="middle">Year 5</text><text x="'+R+'" y="182" text-anchor="end">Year 10</text>';
  const sv=$('#cash');sv.innerHTML=g;sv.setAttribute('aria-label',r.price?'You pay '+lakh(r.price)+' at the start. After ten years you are at '+lakh(z)+'.':'Nothing to buy.');
  $('#cashcap').textContent=r.price?'You pay '+lakh(r.price)+' at the start. After ten years you are '+(z>=0?lakh(z)+' ahead':lakh(-z)+' behind')+', if water stays at today’s price and nothing needs replacing.':'There is nothing to buy here.';
}
function sim(){
  const o={mw:+F.mw.value,price:+F.pr.value,cycles:+F.cy.value,ret:+F.re.value/100,both:$('#pk2').checked}, r=AcquaModel.run(o);
  $('#o-mw').textContent=o.mw+' MW';$('#o-pr').textContent='₹'+o.price+' per 1,000 L';$('#o-cy').textContent=o.cycles.toFixed(1);$('#o-re').textContent=Math.round(o.ret*100)+'%';
  register($('#simreg'),r.after*1000);$('#before').textContent=nf(r.before*1000);$('#b0').style.width='100%';$('#b1').style.width=r.after/r.before*100+'%';
  $('#r-w').textContent=r.pct.toFixed(0)+'%';$('#r-s').textContent=lakh(r.net);$('#r-p').textContent=isFinite(r.payback)?(r.payback>20?'over 20 years':r.payback.toFixed(1)+' years'):'never';
  cash(r);
  let v,w; const p=r.payback;
  if(o.cycles>=6){v='Keep your money.';w='Your towers already run at '+o.cycles.toFixed(1)+' cycles. There is little drain water left to win.'}
  else if(!o.both&&o.cycles>=5){v='Tower Control adds nothing here.';w='You already run at 5 cycles or more, which is where it would take you.'}
  else if(!isFinite(p)||p>8){v='Do not buy this.';w=o.price<115?'Water at ₹'+o.price+' is too cheap for this to pay back.':'The savings do not cover the cost at this size and price.'}
  else if(p>4){v='Only if supply worries you.';w='It pays back slowly. It could still make sense if your water gets cut off in summer.'}
  else {v='Worth an audit.';w=(o.cycles<=4.2?'Our refund promise would apply here: if Control saves less than 5% in 90 days, we remove it and pay you back.':'At '+o.cycles.toFixed(1)+' cycles, Control alone may save less than 5%, so the refund promise would not apply.')}
  $('#verdict').textContent=v;$('#why').textContent=w; $$('.chips button').forEach(b=>b.classList.toggle('on',+b.dataset.p===o.price));
}
Object.values(F).forEach(i=>i.addEventListener('input',sim));$$('[name=pk]').forEach(i=>i.addEventListener('change',sim));
$$('.chips button').forEach(b=>b.addEventListener('click',()=>{F.pr.value=b.dataset.p;sim()}));
$('#simreset').addEventListener('click',()=>{F.mw.value=10;F.pr.value=180;F.cy.value=4;F.re.value=65;$('#pk2').checked=true;sim()}); sim();

/* ---- heat slider ---- */
$('#cmpr').addEventListener('input',e=>$('#cmp').style.setProperty('--x',e.target.value+'%'));

/* ---- 3D recovery plant: loads only when it comes near the screen ---- */
const viewer=$('#viewer');
if(!saver&&!weak) new IntersectionObserver((e,ob)=>{if(!e[0].isIntersecting)return;ob.disconnect();
  import(new URL('js/skid3d.js',document.baseURI)).then(m=>m.start(viewer,{calm,small})).catch(err=>console.log('3D view off:',err.message))},{rootMargin:'70% 0px'}).observe(viewer);
}
