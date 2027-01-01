// ═══ החופה הארוגה: שני חוטים, יריעה שנארגת לפי הסכום ═══
const Weave=(()=>{
const C='#fdf6ec',P='{{DOT}}',S=P,W=P,V=P,G='{{COLOR}}';
const sin=Math.sin,PI=Math.PI,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=t=>1-(1-t)**3;
let still=matchMedia('(prefers-reduced-motion: reduce)').matches,ptr={x:-999,y:-999,k:0};
const line=(c,p,w,col)=>{if(p.length<2)return;c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.lineWidth=w;c.strokeStyle=col;c.lineCap=c.lineJoin='round';c.stroke();};
// צמה משני חוטים לאורך קו: פעם אחד למעלה ופעם השני
function braid(c,pts,o){const{a,per,w,A,B,bg,from=0,to=1}=o;let L=[0];for(let i=1;i<pts.length;i++)L.push(L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));const T=L.at(-1),n=Math.max(2,Math.round(T/per)),st=[[],[]];let k=0;const N=Math.max(60,Math.round(T/2));
  for(let i=0;i<=N;i++){const s=T*i/N;while(k<L.length-2&&L[k+1]<s)k++;const f=(s-L[k])/(L[k+1]-L[k]||1),x=pts[k][0]+(pts[k+1][0]-pts[k][0])*f,y=pts[k][1]+(pts[k+1][1]-pts[k][1])*f;const q=pts[Math.max(0,k-2)],r=pts[Math.min(pts.length-1,k+3)],d=Math.hypot(r[0]-q[0],r[1]-q[1])||1,nx=-(r[1]-q[1])/d,ny=(r[0]-q[0])/d,h=a*sin(PI*n*i/N);st[0].push([x+nx*h,y+ny*h]);st[1].push([x-nx*h,y-ny*h]);}
  const i0=Math.round(N*from),i1=Math.round(N*to),cut=(s,x,y)=>s.slice(Math.max(i0,x),Math.min(i1,y)+1);
  line(c,cut(st[1],0,N),w,B);line(c,cut(st[0],0,N),w*1.9,bg);line(c,cut(st[1],0,N),w,B);
  for(let m=0;m<=n;m++){const s=m%2?st[1]:st[0],col=m%2?B:A,x=Math.round(N*(m-.5)/n),y=Math.round(N*(m+.5)/n),g=cut(s,x+2,y-2);if(g.length>1){c.lineCap='butt';c.beginPath();g.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.lineWidth=w*1.75;c.strokeStyle=bg;c.stroke();}
    const s2=m%2?st[0]:st[1];}
  // שכבה עליונה, מקטע אחר מקטע
  for(let m=0;m<=n;m++){const x=Math.round(N*(m-.5)/n),y=Math.round(N*(m+.5)/n),u=m%2?st[0]:st[1],o2=m%2?st[1]:st[0];line(c,cut(u,x,y),w,m%2?A:B);const g=cut(o2,x+Math.round(N/n*.16),y-Math.round(N/n*.16));if(g.length>1){c.lineCap='butt';c.beginPath();g.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.lineWidth=w*1.8;c.strokeStyle=bg;c.stroke();}line(c,cut(o2,x,y),w,m%2?B:A);}
}
// החופה: יריעה ארוגה, צמה שמקיפה אותה ויורדת לעמודים, וגדילים
function hupa(c,g,o){const{cx,w,top,h,t=0,k=1,cloth=1,mini=0}=g,bg=G,x0=cx-w/2,sag=h*.17+sin(t*.9)*h*.008,D=h*.24;
  const pr=(u,v)=>{const s=1-.3*v;return[cx+(u-.5)*w*s,top+D*(1-v)+sag*4*u*(1-u)*(1-.25*v)+sin(t*1.100+u*5+v*3)*h*.005];};
  const foot=top+h,bw=Math.max(2,w*.017);
  // עמודים אחוריים
  if(!mini)for(const u of[0,1]){const q=pr(u,1),p=[];for(let i=0;i<=30;i++)p.push([q[0],q[1]+(foot-h*.13-q[1])*i/30]);c.globalAlpha=.5*k;braid(c,p,{a:w*.012,per:w*.07,w:bw*.62,A:P,B:C,bg});c.globalAlpha=1;}
  // אריגה
  const nu=mini?0:g.nu||20,nv=g.nv||8;
  if(!mini)for(let j=0;j<nv;j++){const p=[];for(let i=0;i<=30;i++)p.push(pr(i/30,(j+.5)/nv));c.globalAlpha=.55*k;line(c,p,Math.max(1,bw*.22),C);}
  if(!mini)for(let j=nv-1;j>=0;j--)for(let i=0;i<nu;i++){const d=Math.min(i,nu-1-i)+.35*(j%2),a=ease(cl((cloth*(nu/2+1.400)-d)/1.200));if(a<=0)continue;const over=(i+j)%2,gu=over?.02:.12,gv=over?.14:.02,E=(du,dv)=>pr((i+du)/nu,(j+dv)/nv),q4=[E(gu,gv),E(1-gu,gv),E(1-gu,1-gv),E(gu,1-gv)],fly=(1-a)*h*.12;
    c.globalAlpha=a;c.beginPath();q4.forEach((z,n)=>n?c.lineTo(z[0],z[1]-fly):c.moveTo(z[0],z[1]-fly));c.closePath();c.fillStyle=over?C:[S,V,W,P][(i<nu/2?i:nu-1-i)%4];c.fill();}
  c.globalAlpha=1;
  // גדילים
  if(!mini){const nf=27;for(let i=1;i<nf;i++){const u=i/nf,q=pr(u,0),L=h*.075*(1+.25*sin(i*2.300)),sw=sin(t*1.600+i*.7)*w*.007;const fa=cl((cloth-.86)*9-i/nf);if(!fa)continue;c.globalAlpha=fa;c.beginPath();c.moveTo(q[0],q[1]);c.quadraticCurveTo(q[0],q[1]+L*.6,q[0]+sw,q[1]+L);c.lineWidth=bw*.5;c.strokeStyle=[P,C,S,C,V,C,W,C][i%8];c.lineCap='round';c.stroke();}c.globalAlpha=1;}
  // המסגרת השזורה
  const p=[],r=w*.03,yl=pr(0,0)[1];for(let i=0;i<=40;i++)p.push([x0,foot-(foot-yl-r)*i/40]);for(let i=0;i<=60;i++){const u=i/60;const q=pr(u,0);p.push([q[0]+(i<2?r*.3:i>58?-r*.3:0),q[1]]);}for(let i=0;i<=40;i++)p.push([x0+w,yl+r+(foot-yl-r)*i/40]);
  braid(c,p,{a:w*(mini?.05:.021),per:w*(mini?.21:.079),w:bw*(mini?3.200:1),A:C,B:P,bg,to:k});
  return{l:[x0,foot],r:[x0+w,foot],bw};}
function field(c,W0,H0,cx,cy,rx,ry,t,k){const n=Math.round(H0/17);for(let i=-4;i<n+4;i++){const y0=(i+.5)*H0/n,dy=y0-cy,p=[];for(let x=-10;x<=W0+10;x+=9){const f=Math.exp(-(((x-cx)/rx)**2)),s=dy<0?-1:1;let y=cy+s*Math.sqrt(dy*dy*(1-.45*f)+ry*ry*f)+sin(x*.006+i*.33+t*.5)*7;const d=Math.hypot(x-ptr.x,y-ptr.y);if(d<120)y+=(y<ptr.y?-1:1)*(1-d/120)**2*26*ptr.k;p.push([x,y]);}c.globalAlpha=k*(.16+.22*Math.exp(-((dy/(ry*1.500))**2)));line(c,p,1,P);}c.globalAlpha=1;}
function tails(c,f,W0,H0,t,k,low){const cv=(a,b,x,y,col,w)=>{const p=[];for(let i=0;i<=60*k;i++){const s=i/60;p.push([a+(x-a)*s,b+(y-b)*(s*s*(3-2*s))+sin(s*7+t)*7*s]);}line(c,p,w,col);};
  cv(f.l[0],f.l[1],-20,H0*low,C,f.bw*1.050);cv(f.l[0],f.l[1],-20,H0*(low+.05),P,f.bw*1.050);cv(f.r[0],f.r[1],W0+20,H0*(low-.02),P,f.bw*1.050);cv(f.r[0],f.r[1],W0+20,H0*(low+.06),C,f.bw*1.050);}
function fit(v){const r=v.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);if(v.width!==Math.round(r.width*d)||v.height!==Math.round(r.height*d)){v.width=Math.round(r.width*d);v.height=Math.round(r.height*d);}const c=v.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,r.width,r.height);return[c,r.width,r.height,r];}
const place=(w,h)=>w>=900?{cx:w*.265,w:Math.min(w*.36,h*.56),top:h*.2,h:h*.56}:{cx:w/2,w:Math.min(w*.7,h*.4),top:h*.125,h:Math.min(w*.72,h*.4)};
let t0=0,frozen=1.2,run=0,shown=0,born=0;
// המחשבון: כל ריבוע ביריעה הוא הפקדה אחת, של זוג אחד בחודש אחד
const V3=()=>{const v=k=>+document.querySelector(`.calc [name=${k}]`).value;return{n:v('n'),m:v('m'),t:v('t')};};
function dream(){const v=$('wvC');if(!v)return;const r=v.getBoundingClientRect();if(r.top>innerHeight*.75&&!born)return;const first=!born;if(first)born=now();const{n,t}=V3();
  const f=()=>{if(!v.isConnected)return;const e=still?1:ease(cl((now()-born)/1800)),[c,w,h]=fit(v),q=V3();hupa(c,{cx:w/2,w:Math.min(w-40,h*1.15),top:4,h:h-8,t:1.2,k:1,cloth:e,nu:q.t,nv:q.n});if(e<1&&first)requestAnimationFrame(f);};f();}
const now=()=>performance.now();
function draw(){const a=$('wvA'),b=$('wvB');if(!a){run=0;return false;}
  const el=(now()-t0)/1000,t=still?frozen:el,k=still?1:ease(cl(el/2.2));if(!still)frozen=t;ptr.k*=.96;const r=a.getBoundingClientRect();
  if(r.bottom>0){const[c,w,h]=fit(a),g=place(w,h);field(c,w,h,g.cx,g.top+g.h*.52,g.w*.72,g.h*.66,t,1);const f=hupa(c,{...g,t,k,cloth:still?1:ease(cl((el-.6)/2.6))});tails(c,f,w,h,t,still?1:cl((el-1.2)/1.4),w>=900?.86:(g.top+g.h)/h+.02);}
  const s=b.closest('.story').getBoundingClientRect();
  if(s.top<innerHeight&&s.bottom>0){const p=cl(-s.top/(s.height-innerHeight)*1.3),[c,w,h]=fit(b),g=place(w,h);g.top=w>=900?h*.2:h*.09;field(c,w,h,g.cx,g.top+g.h*.52,g.w*.72,g.h*.66,t,1);const f=hupa(c,{...g,t,k:1,cloth:p});tails(c,f,w,h,t,1,w>=900?.86:.58);const m=Math.round(p*V3().t);$('wvM').textContent=m;$('wvN').textContent=nis(m*V3().n*V3().m);}
  return true;}
function loop(id){if(id!==run||!draw()||still)return;requestAnimationFrame(()=>loop(id));}
function start(){t0=now();born=0;run=Math.random();loop(run);label();}
const label=()=>{if($('wvS'))$('wvS').textContent=still?'הפעלת האנימציה':'עצירת האנימציה';};
function toggle(v){still=v??!still;label();run=Math.random();loop(run);}
// במסך הבית: היריעה נארגת עד האחוז שנאסף. כשנוספת הפקדה, נוספים רק הריבועים החדשים
function home(){const v=$('wvH');if(!v)return;const to=cl(v.dataset.p/100),from=shown,s=now();shown=to;
  const f=()=>{if(!v.isConnected)return;const e=still||from===to?1:ease(cl((now()-s)/1600)),[c,w,h]=fit(v),q=Math.min(w-34,h*1.8);hupa(c,{cx:w/2,w:q,top:3,h:h-6,t:1.2,k:1,cloth:from+(to-from)*e});if(e<1)requestAnimationFrame(f);};f();}
// הגיעו ליעד: היריעה נסגרת, ונושרים ריבועים וחוטים בשני הצבעים
function party(v){const s=now(),n=innerWidth>900?190:110,R=Math.random,bits=Array.from({length:n},(_,i)=>({x:R(),d:1.3+R()*2.2,v:.2+R()*.16,z:7+R()*8,a:R()*6,r:(R()-.5)*5,w:R()*6,th:i%3===0,c:i%2?C:P}));
  const f=()=>{if(!v.isConnected)return;const el=still?99:(now()-s)/1000,[c,w,h]=fit(v),q=Math.min(w*.72,h*.5,460);hupa(c,{cx:w/2,w:q,top:h*.1,h:Math.min(q*.86,h*.42),t:still?1.2:el,k:1,cloth:still?1:.45+.55*ease(cl(el/1.7))});
    if(!still)for(const b of bits){const t=el-b.d;if(t<0)continue;const y=-20+t*b.v*h;if(y>h+30)continue;c.save();c.translate(b.x*w+sin(t*1.7+b.w)*22,y);c.rotate(b.a+t*b.r);
      if(b.th){c.beginPath();c.moveTo(-b.z*1.3,0);c.bezierCurveTo(-b.z*.4,-b.z*.8,b.z*.4,b.z*.8,b.z*1.3,0);c.lineWidth=2.6;c.lineCap='round';c.strokeStyle=b.c;c.stroke();}
      else{c.scale(1,.35+.65*Math.abs(sin(t*2.6+b.w)));c.fillStyle=b.c;c.fillRect(-b.z/2,-b.z/2,b.z,b.z);}c.restore();}
    if(!still)requestAnimationFrame(f);};f();}
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',e=>toggle(e.matches));
addEventListener('scroll',()=>{if(still)draw();if(!born)dream();},{passive:true});
addEventListener('resize',()=>{if(still)draw();home();if(born)dream();});
addEventListener('pointermove',e=>{const a=$('wvA');if(!a)return;ptr.x=e.clientX;ptr.y=e.clientY-a.getBoundingClientRect().top;ptr.k=1;},{passive:true});
return{start,toggle,home,dream,party};
})();
