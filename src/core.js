// ═══ כלים, סנכרון עם השרת והדגמה ═══
let state=clean({}),currentPerm='member',personalInfo={};
const $=id=>document.getElementById(id);
const LS={get(k){try{return localStorage.getItem('ttj_'+k)}catch(e){return null}},set(k,v){try{localStorage.setItem('ttj_'+k,v)}catch(e){}},del(k){try{localStorage.removeItem('ttj_'+k)}catch(e){}}};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const libs={};
function lib(n){if(window.XLSX&&n==='xlsx')return Promise.resolve();return libs[n]||=new Promise((ok,no)=>{const s=document.createElement('script');s.src='/lib/'+n+'.js';s.onload=ok;s.onerror=()=>{delete libs[n];s.remove();no(Error('lib'))};document.head.append(s)});}
function rowSum(h){return Object.values(h.vals).reduce((a,b)=>a+b,0);}
function fundTotal(){return state.history.reduce((a,h)=>a+rowSum(h),state.carry||0);}
// שלושה חודשים אחרונים. חודש נוכחי שעוד לא כולם עדכנו בו לא נספר, כדי שהתחזית לא תצנח סתם
function last3(){const c=curLabel();return state.history.filter(h=>h.label!==c||state.participants.every(p=>h.vals[p.id]>0)).slice(-3);}
let session={},fund=null,base=null,saveT=null,saving=false,preview=null;
async function api(method,path,body){
  if(session.demo)return demoApi(method,path,body);
  let r;try{r=await fetch('/api/'+path,{method,headers:body?{'content-type':'application/json'}:{},body:body?JSON.stringify(body):undefined});}catch(e){const x=Error('אין חיבור לאינטרנט.');x.offline=true;throw x;}
  const j=await r.json().catch(()=>({}));if(r.status===409){const e=Error('conflict');e.conflict=j;throw e;}
  if(!r.ok){const e=Error(j.error||'משהו השתבש, נסה שוב.');e.status=r.status;throw e;}return j;}
const fail=e=>{if(e.status===401&&!session.demo){LS.del('snap');location.reload();return;}showToast('❌ '+e.message);};
// מיזוג: מה שאני שיניתי נשאר, ומה שאחרים שינו בינתיים נכנס
function merge(b,m,t){if(eq(m,b))return t;if(eq(t,b)||eq(m,t))return m;
  if(Array.isArray(m)&&Array.isArray(t)&&Array.isArray(b)){const g=(a,i)=>a.find(x=>x.id===i),out=[];for(const x of m){const bx=g(b,x.id),tx=g(t,x.id);if(tx)out.push(merge(bx||{},x,tx));else if(!bx||!eq(bx,x))out.push(x);}for(const x of t)if(!g(m,x.id)&&!g(b,x.id))out.push(x);return out;}
  if(m&&t&&typeof m==='object'&&typeof t==='object'){const o={};for(const k of new Set([...Object.keys(t),...Object.keys(m)]))o[k]=k in m&&k in t?merge(b?.[k],m[k],t[k]):k in m?m[k]:t[k];return o;}
  return m;}
function status(t,c=''){const e=$('saveState');e.textContent=t;e.className=c;}
function saveToStorage(){if(!fund||preview||currentPerm!=='admin')return;if(eq(state,base)){if(!saving){clearTimeout(saveT);status('');}return;}clearTimeout(savedT);clearTimeout(saveT);saveT=setTimeout(push,700);}
// 'נשמר' מופיע פעם אחת, כשמפסיקים לשנות, ולא אחרי כל תיבה
let savedT;function savedSoon(){clearTimeout(savedT);savedT=setTimeout(()=>{if(fund&&eq(clean(state),base)){status('הכול נשמר ✓','ok');savedT=setTimeout(()=>status(''),1800);}},2200);}
async function push(){
  if(saving||!fund||preview)return;const sent=clean(state);if(eq(sent,base)){status('');return;}saving=true;let again=0;
  try{const r=await api('PUT','fund/'+fund.id,{data:sent,version:fund.version});fund.version=r.version;base=sent;fund.sig='';cheerOn(r.cheer);snap();if(!again)savedSoon();}
  catch(e){if(e.conflict){adopt(e.conflict.data,e.conflict.version);again=50;}else if(e.offline){status('אין חיבור, ננסה שוב','bad');again=5000;}else{status('לא נשמר','bad');fail(e);}}
  saving=false;if(again)setTimeout(push,again);else if(!eq(clean(state),base))saveToStorage();}
function adopt(data,version){const old=base;state=clean(merge(old,clean(state),data));base=data;fund.version=version;refreshAll();}
async function pull(){if(!fund||preview||saving||saveT&&!eq(clean(state),base)||document.hidden||session.demo)return;
  try{const r=await api('GET',`fund/${fund.id}?v=${encodeURIComponent(fund.sig||'')}`);if(r.same||/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName))return;setFund(r);refreshAll();}catch(e){if(e.status===403||e.status===404)location.reload();}}
// החגיגה כשמגיעים ליעד: השרת זוכר לכל אדם אם כבר ראה
let cheered='';
function cheerOn(v){if(!v)cheered='';fund.cheer=!!v;party();}
function setFund(r){if(!r.cheer)cheered='';fund={...fund,version:r.version,me:r.me,sig:r.sig,cheer:!!r.cheer};base=clean(r.data);state=clean(r.data);currentPerm=r.me.manager?'admin':'member';snap();}
// המצב האחרון נשמר במכשיר עד היציאה, כדי שהכניסה הבאה תיפתח מיד. אחרי 60 יום בלי כניסה לא משתמשים בו
function snap(){if(session.demo||preview||!fund?.id||!session.email)return;LS.set('snap',JSON.stringify({t:Date.now(),me:session,id:fund.id,r:{version:fund.version,me:fund.me,sig:fund.cheer?'':fund.sig,data:base}}));}
function lastSnap(){try{const s=JSON.parse(LS.get('snap')||'');if(s.me.email&&s.id&&s.r.data&&s.r.me&&Date.now()-s.t<60*864e5)return s;}catch(e){}LS.del('snap');return null;}

const G='<svg width="20" height="20" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.07H2.18a11 11 0 0 0 0 9.86l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A11 11 0 0 0 2.18 7.07l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38z"/></svg>';
// בתוך האפליקציה לאנדרואיד: כניסה עם קוד למייל, והקבצים עוברים דרכה
// גרסה 1.4 מציגה את עצמה בטעות כ-4, ומזוהה לפי פעולת ההתקנה שיש רק בה
const NAT=window.TTJ,APP=(n=>n===4&&NAT?.install?5:n)(+(/TogetherToJoyApp\/(\d+)/.exec(navigator.userAgent)?.[1]||0)),b64of=b=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.split(',')[1]||'');f.readAsDataURL(b);});
function codeIn(mail=''){start=start||location.hash;screen(mail?`<h1>הקוד נשלח</h1><p class="mu">שלחנו קוד אל <bdi>${txt(mail,120)}</bdi>. לא הגיע? כדאי לבדוק גם בספאם.</p><form onsubmit="codeGo(event)">${fld('הקוד מהמייל','<input id="cN" class="in" inputmode="numeric" autocomplete="one-time-code" maxlength="8" dir="ltr">')}<button class="btn w" style="margin-top:14px">כניסה</button></form><button class="link" onclick="codeIn()">כתובת אחרת או קוד חדש</button>`:`<h1>כניסה לקופה</h1><p class="mu">כותבים את כתובת המייל שרשומה בקופה, ומקבלים אליה קוד.</p><form onsubmit="codeAsk(event)">${fld('כתובת המייל',`<input id="cE" class="in" type="email" inputmode="email" autocomplete="email" dir="ltr" value="${txt(LS.get('mail')||'',120).replace(/"/g,'&quot;')}">`)}<button class="btn w" style="margin-top:14px">שליחת קוד</button></form><button class="link" onclick="landing()">חזרה</button>`);$(mail?'cN':'cE').focus();}
async function codeAsk(ev){ev.preventDefault();const b=ev.target.querySelector('button'),m=$('cE').value.trim();if(!m)return;b.disabled=true;try{await api('POST','code',{email:m});LS.set('mail',m);codeIn(m);}catch(e){fail(e);b.disabled=false;}}
async function codeGo(ev){ev.preventDefault();const b=ev.target.querySelector('button');b.disabled=true;try{await api('POST','code/check',{code:$('cN').value});session=await api('GET','me');personalInfo=session.profile||{};choose();}catch(e){fail(e);b.disabled=false;}}
// התשובה מחלון החשבונות של הטלפון. כשאין בו Google, ממשיכים עם קוד
let gBack=null;async function fromGoogle(token,why){gBack?.();gBack=null;if(!token){if(why==='cancel'){showToast('לא נבחר חשבון. אפשר להיכנס גם עם קוד');return;}console.warn(why);codeIn();showToast('הכניסה עם Google לא זמינה כאן. אפשר להיכנס עם קוד');return;}
  try{await api('POST','login',{token});session=await api('GET','me');personalInfo=session.profile||{};start=start||SS('next');SS('next','');choose();}catch(e){fail(e);}}
async function signIn(b){if(window.DEMO_ONLY){roles();return;}if(APP===1){codeIn();return;}if(b.disabled)return;const t=b.querySelector('span'),was=t.innerHTML,back=()=>{b.disabled=false;t.innerHTML=was;};b.disabled=true;t.textContent='פותח את Google…';b.parentNode.querySelector('.gerr')?.remove();addEventListener('pageshow',back,{once:true});try{const r=await api('POST','start',{});if(!r.clientId)throw Error('הכניסה עם Google עוד לא הופעלה באתר.');
  SS('next',location.hash);if(APP>2&&NAT?.google){gBack=back;setTimeout(back,60000);NAT.google(r.clientId,r.nonce);return;}location.href='https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({client_id:r.clientId,redirect_uri:location.origin+'/',response_type:'id_token',scope:'openid email profile',nonce:r.nonce,prompt:'select_account',...(APP?{state:'app'}:{})});if(APP)setTimeout(back,1500);}catch(e){back();b.insertAdjacentHTML('afterend',`<p class="err gerr" role="alert">${txt(e.message,200)}</p>`);}}
let demo;
function newDemo(){const P=[['ישראל','ישראלה','ישראלי',20000,'#059669',700],['שמעון','רבקה','כהן',20000,'#d4af37',700],['יעקב','לאה','לוי',12000,'#2563eb',350],['משה','שרה','ברגר',12000,'#7c3aed',350]],now=monthKey(curLabel()),history=[];
  for(let i=16;i>=1;i--){const k=now-i,v={};P.forEach((p,j)=>v['d'+(j+1)]=p[5]+(i<5?100:0));if(i===9)v.d2=1400;if(i===13)v.d4=0;if(i===12)v.d4=700;history.push({label:MONTHS[k%12]+' '+Math.floor(k/12),vals:v,note:{16:'פתיחת הקופה',12:'השלמה מהחודש הקודם',9:'תוספת חד פעמית'}[i]||'',locked:i>12});}
  const td=isoDay(),d1=td.slice(0,8)+'01';history.push({label:curLabel(),vals:{d2:800,d3:450},items:{d2:[{id:'auto'+now,a:800,d:d1,s:true}],d3:[{id:'x1',a:300,d:d1},{id:'x2',a:150,d:td}]},note:''});const ahead=(n,d)=>{const k=now+n;return `20${Math.floor(k/12)}-${String(k%12+1).padStart(2,'0')}-${d}`;};
  demo={v:1,data:clean({goal:60000,deadline:ahead(10,'28'),fundName:'קופת משפחת ישראלי',savingsLocation:'גמ״ח לדוגמה',wedding:{active:true,name:'חתונת בנצי',date:ahead(11,'15'),target:60000},participants:P.map((p,i)=>({id:'d'+(i+1),husbandName:p[0],wifeName:p[1],familyName:p[2],name:`${p[0]} ו${p[1]} ${p[2]}`,target:p[3],color:p[4],...(i===1?{fixedMonthly:800,auto:true,autoDay:1,autoLast:now}:{fixedMonthly:0})})),history,archive:[{id:'a1',name:'חתונת יעל',date:'2024-06-10',collected:43200,months:24,participants:3,archivedAt:'12.6.2024'},{id:'a0',name:'חתונת רחלי',date:'2022-05-18',collected:21600,months:18,participants:2,archivedAt:'20.5.2022'}],todo:{every:3,last:td,lastA:0,lastT:0},changelog:[{id:'c1',ts:1,msg:full(curLabel())+' | יעקב ולאה לוי: 0 ← 450',date:'אתמול'}]}),backups:[],
    users:[{email:'manager@example.com',manager:1,participant:'d1',amounts:1,names:1,seen:Date.now()},{email:'rivka@example.com',manager:0,participant:'d2',amounts:1,names:1,mail:1,seen:Date.now()-864e5},{email:'shimon@example.com',manager:0,participant:'d2',amounts:1,names:1,mail:0,seen:null},{email:'yaakov@example.com',manager:0,participant:'d3',amounts:1,names:0,seen:null},{email:'moshe@example.com',manager:0,participant:'d4',amounts:0,names:0,seen:null}],
    funds:[{id:'demo',name:'קופת משפחת ישראלי',status:'active',users:4,came:3,parts:4,months:17,wed:'x',mon:1,last:Date.now()-36e5,lastBy:'rivka@example.com',n:46,mins:190,week:3,app:2,managers:'manager@example.com',created:Date.now()-5e10},{id:'f2',name:'קופת משפחת לדוגמה',status:'pending',users:1,managers:'new@example.com',created:Date.now()-864e5}]};
  saveDemo();}
const saveDemo=()=>LS.set('demo',JSON.stringify(demo));
function loadDemo(){if(demo)return;try{const d=JSON.parse(LS.get('demo')||'null');if(d?.users?.length&&d.data)demo={...d,data:clean(d.data)};}catch(e){}if(!demo)newDemo();}
function startDemo(email='manager@example.com'){loadDemo();const u=demo.users.find(x=>x.email===email);if(!u){roles();return;}u.seen=Date.now();demo.me=email;saveDemo();SS('demo',email);const p=demo.data.participants.find(x=>x.id===u.participant);session={demo:1,name:p?rawName(p):email,email,owner:email==='manager@example.com',profile:{},funds:[]};enter('demo');}
async function demoApi(...a){const r=await demoDo(...a);if(a[0]!=='GET')saveDemo();return r;}
async function demoDo(M,p,b){const c=x=>structuredClone(x),D=demo,U=D.users.find(u=>u.email===D.me)||{},me={email:D.me,manager:!!U.manager,participant:U.participant,amounts:!!U.amounts,names:!!U.names,total:!!U.manager||!!U.amounts||U.total!==false},F=()=>({data:view(c(D.data),me),version:D.v,me,sig:''+D.v,cheer:reached(D.data)&&!U.cheer}),again=()=>{if(!reached(D.data))D.users.forEach(u=>u.cheer=0);};p=p.split('?')[0].split('/');if(p[0]==='admin'?!session.owner:p[0]==='fund'&&!me.manager&&(p[2]?!['mine','cheer'].includes(p[2]):M!=='GET'))throw Error('רק למנהל.');
  if(p[0]==='admin'){if(p[1]==='texts'){D.tpl=cleanTpl(b.tpl,txt);return c(D.tpl);}if(p[1]==='about')return{sent:b.test?1:b.to.length,failed:[],left:80};const f=D.funds.find(x=>x.id===b?.id);if(M==='POST'&&f)f.status=b.status;if(M==='DELETE')D.funds=D.funds.filter(x=>x!==f);if(p[1]==='allow'){D.allow??=[];if('open'in b)D.open=b.open;if(b.add)D.allow.push(...b.add);if(b.remove)D.allow=D.allow.filter(x=>x!==b.remove);}return{funds:c(D.funds),open:!!D.open,allow:c(D.allow||[])};}
  if(p[0]==='texts')return c(D.tpl||{});
  if(p[0]==='me')return c(session);if(p[0]!=='fund')return{};
  if(!p[2]){if(M==='PUT'){D.backups.unshift({ts:Date.now(),data:c(D.data)});D.backups.length=Math.min(20,D.backups.length);D.data=clean(b.data);D.v++;again();return{version:D.v,cheer:reached(D.data)&&!U.cheer};}if(autoFill(D.data)){D.v++;saveDemo();}return F();}
  if(p[2]==='cheer'){U.cheer=1;return{};}
  if(p[2]==='mine'){if('target'in b)D.data=raise(c(D.data),me.participant,b.target,me.manager);else if('add'in b||'amount'in b)D.data=deposit(c(D.data),me.participant,'add'in b?{add:b.add}:'id'in b?b:b.amount,curLabel());else{D.data.participants.find(x=>x.id===me.participant).emoji=b.emoji;D.data=clean(D.data);}D.v++;again();return F();}
  if(p[2]==='members'){const i=D.users.findIndex(u=>u.email===b?.email);if(M==='PUT'){if(!/^\S+@\S+\.\S+$/.test(b.email))throw Error('כתובת המייל לא תקינה.');if(i>=0&&D.users[i].manager&&!b.manager&&D.users.filter(u=>u.manager).length<2)throw Error('חייב להישאר לפחות מנהל אחד בקופה.');const u={mail:1,...b,names:b.amounts&&b.names,total:!!(b.manager||b.amounts)||b.total!==false};i<0?D.users.push(u):D.users[i]=u;}if(M==='DELETE'){if(D.users[i].manager&&D.users.filter(u=>u.manager).length<2)throw Error('חייב להישאר לפחות מנהל אחד בקופה.');D.users.splice(i,1);}return{members:c(D.users)};}
  if(p[2]==='orders'){D.data=confirmOrders(c(D.data),monthKey(curLabel()),b.ok,b.mail);D.v++;return F();}
  if(p[2]==='send')return{sent:b.test?1:b.to.length,failed:[],left:80};
  if(p[2]==='backups')return p[3]?{data:c(D.backups.find(x=>x.ts==p[3]).data)}:{backups:c(D.backups)};}
