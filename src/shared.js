// כללים משותפים לשרת ולדפדפן: ניקוי נתונים, ומה כל משתמש רואה
export const MONTHS=['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'];
const PAL=['#059669','#d4af37','#2563eb','#7c3aed','#dc2626','#0891b2','#ea580c','#4d7c0f'];
export const EMOJI=['😊','👨‍👩‍👧','💑','🏡','⭐','🌟','❤️','🕊️'];
export function monthKey(l){const m=/^(\S+) (\d\d)$/.exec(String(l||'').trim());const i=m?MONTHS.indexOf(m[1]):-1;return i<0?null:(+m[2])*12+i;}
export const monthLabel=k=>MONTHS[k%12]+' '+String(Math.floor(k/12)).padStart(2,'0');
export const isoDay=(now=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
// ═══ תאריך עברי ═══
const HEBF=new Intl.DateTimeFormat('he-u-ca-hebrew',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'});
const gema=n=>{let s='';for(const[v,c]of[[400,'ת'],[300,'ש'],[200,'ר'],[100,'ק'],[90,'צ'],[80,'פ'],[70,'ע'],[60,'ס'],[50,'נ'],[40,'מ'],[30,'ל'],[20,'כ'],[10,'י'],[9,'ט'],[8,'ח'],[7,'ז'],[6,'ו'],[5,'ה'],[4,'ד'],[3,'ג'],[2,'ב'],[1,'א']])while(n>=v&&!(n===15||n===16)){s+=c;n-=v;}if(n===15)s+='טו';if(n===16)s+='טז';return s.length>1?s.slice(0,-1)+'״'+s.slice(-1):s+'׳';};
export function hebP(iso){const p=HEBF.formatToParts(new Date(iso+'T12:00:00Z')),g=t=>p.find(x=>x.type===t)?.value||'';return{d:+g('day'),m:g('month').replace(/'/g,'׳'),y:+g('year')};}
export const hebY=y=>gema(y%1000);
export const hebD=(iso,year=true)=>{const h=hebP(iso);return `${gema(h.d)} ב${h.m}${year?' '+hebY(h.y):''}`;};
export const gregD=(iso,year=true)=>new Date(iso+'T12:00:00Z').toLocaleDateString('he-IL',{timeZone:'UTC',day:'numeric',month:'long',...(year?{year:'numeric'}:{})});
export const weekD=iso=>{const n=new Date(iso+'T12:00:00Z').getUTCDay();return n===6?'שבת':'יום '+['ראשון','שני','שלישי','רביעי','חמישי','שישי'][n];};
// mode: greg, heb, או שניהם
export const showD=(iso,mode,year=true)=>mode==='greg'?gregD(iso,year):mode==='heb'?hebD(iso,year):`${gregD(iso,year)}, ${hebD(iso,year)}`;
// חודש לועזי נפרס על שני חודשים עבריים: טבת-שבט תשפ״ז
export function hebM(label){const k=monthKey(label);if(k===null)return'';const y=2000+Math.floor(k/12),m=k%12,i=d=>new Date(Date.UTC(y,m,d)).toISOString().slice(0,10),a=hebP(i(1)),b=hebP(new Date(Date.UTC(y,m+1,0)).toISOString().slice(0,10));return a.m===b.m?`${a.m} ${hebY(a.y)}`:a.y===b.y?`${a.m}-${b.m} ${hebY(a.y)}`:`${a.m} ${hebY(a.y)}-${b.m} ${hebY(b.y)}`;}
export function curLabel(now=new Date()){const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit'}).formatToParts(now);const g=t=>p.find(x=>x.type===t).value;return MONTHS[+g('month')-1]+' '+g('year').slice(2);}
// גרש וגרשיים עבריים במקום ' ו-", כדי ששם כמו גמ"ח לא ישבור את הדף ואי אפשר להזריק קוד
export function txt(v,n=80,nl=false){let s=String(v??'').replace(nl?/[\u0000-\u0009\u000b-\u001f\u007f]/g:/[\u0000-\u001f\u007f]/g,' ').replace(/[<>`\\]/g,'').replace(/&/g,'+').replace(/"/g,'״').replace(/'/g,'׳');return s.slice(0,n);}
const num=(v,max=1e8)=>{v=Number(v);return Number.isFinite(v)?Math.min(max,Math.max(0,Math.round(v*100)/100)):0;};
const okId=v=>/^[\w-]{1,60}$/.test(String(v))&&!['__proto__','constructor','prototype'].includes(String(v));
const date=v=>/^\d{4}-\d\d-\d\d$/.test(v||'')?v:'';
const arr=(v,n)=>Array.isArray(v)?v.slice(0,n).filter(x=>x&&typeof x==='object'):[];
export const MKIND=['remind','mile','goal','engaged','near','thanks'];
function people(list){const seen=new Set();return arr(list,60).filter(p=>okId(p.id)&&!seen.has(String(p.id))&&seen.add(String(p.id))).map((p,i)=>({id:String(p.id),name:txt(p.name),husbandName:txt(p.husbandName,40),wifeName:txt(p.wifeName,40),familyName:txt(p.familyName,40),phone:txt(p.phone,24).replace(/[^\d+*# -]/g,''),phone2:txt(p.phone2,24).replace(/[^\d+*# -]/g,''),wm:(Array.isArray(p.wm)?p.wm:[]).map(x=>txt(x,120)).filter(x=>x.includes('@')).slice(0,8),emoji:EMOJI.includes(p.emoji)?p.emoji:'',target:num(p.target),color:/^#[0-9a-f]{6}$/i.test(p.color||'')?p.color:PAL[i%PAL.length],locked:!!p.locked,fixedMonthly:num(p.fixedMonthly),auto:!!p.auto&&num(p.fixedMonthly)>0,autoDay:Math.min(28,Math.max(1,Math.round(num(p.autoDay))||10)),autoLast:Math.round(num(p.autoLast,1e4)),see:['solo','own','anon','names'].includes(p.see)?p.see:'',skip:MKIND.filter(k=>Array.isArray(p.skip)&&p.skip.includes(k)),mute:p.mute==='x'?'x':date(p.mute)}));}
// המיילים של הזוג מושהים: בלי תאריך, או עד יום מסוים. הבחירות שלהם נשמרות
export const quiet=(p,day=isoDay())=>!!p?.mute&&(p.mute==='x'||p.mute>day);
// מי זה מי בדוח של הגמ״ח, כדי שבפעם הבאה הכול יתמלא לבד
const gemMap=(g,ps)=>Object.fromEntries(Object.entries(g&&typeof g==='object'&&!Array.isArray(g)?g:{}).slice(0,40).map(([k,l])=>[txt(k,60),arr(l,8).filter(x=>ps.some(p=>p.id===String(x.p))).map(x=>({p:String(x.p),a:num(x.a)}))]).filter(([k,l])=>k&&!['__proto__','constructor','prototype'].includes(k)&&l.length));
// כמה הפקדות באותו חודש: לכל אחת סכום ותאריך, והסכום של החודש הוא תמיד החיבור שלהן
const deps=l=>{const seen=new Set();return arr(l,40).filter(x=>okId(x.id)&&num(x.a)>0&&!seen.has(String(x.id))&&seen.add(String(x.id))).map(x=>({id:String(x.id),a:num(x.a),d:date(x.d),s:!!x.s}));};
export const depsOf=(h,id)=>h?.items&&Object.hasOwn(h.items,id)?h.items[id]:h?.vals?.[id]>0?[{id:'v0',a:h.vals[id],d:'',s:false}]:[];
export const setDeps=(h,id,l)=>{h.items={...h.items,[id]:l};h.vals={...h.vals,[id]:num(l.reduce((a,x)=>a+x.a,0))};};
function months(list,ps){const m=new Map();for(const h of arr(list,600)){const label=txt(h.label,20).trim(),k=monthKey(label);if(k===null)continue;let r=m.get(k);if(!r){r={id:'m'+k,label,vals:{},items:{},note:'',locked:false};ps.forEach(p=>r.vals[p.id]=0);m.set(k,r);}
  const own=(o,id)=>o&&typeof o==='object'&&Object.hasOwn(o,id);
  ps.forEach(({id})=>{const v=own(h.vals,id)?num(h.vals[id]):0,has=own(h.items,id)&&Array.isArray(h.items[id]);
    if(!has&&!own(r.items,id)){r.vals[id]=num(r.vals[id]+v);return;}
    const l=deps([...depsOf(r,id),...(has?deps(h.items[id]):v?[{id:'v'+r.vals[id],a:v}]:[])]);setDeps(r,id,l);});
  r.note=[r.note,txt(h.note,200)].filter(Boolean).join(' · ').slice(0,200);r.locked=r.locked||!!h.locked;}
  return [...m.entries()].sort((a,b)=>a[0]-b[0]).map(x=>x[1]);}
// תזכורות למנהל: מתי לסיים, מתי לצרף את הזוג החדש, ומתי לבדוק מול הגמ״ח
const todo=t=>{t=t&&typeof t==='object'?t:{};const e=Number(t.every??3);return{fin:date(t.fin),couple:date(t.couple),coupleOf:txt(t.coupleOf),check:date(t.check),bonus:date(t.bonus),ord:Math.round(num(t.ord,1e4)),ordD:date(t.ordD),ordM:!!t.ordM,start:!!t.start,every:[0,1,3,6,12].includes(e)?e:3,last:date(t.last),lastA:num(t.lastA),lastT:num(t.lastT)};};
// מיילים אוטומטיים: כבוי עד שמנהל המשפחה מדליק
const mails=m=>{m=m&&typeof m==='object'?m:{};return{on:!!m.on,remind:m.remind!==false,todo:m.todo!==false,goal:m.goal!==false,mile:m.mile!==false,engaged:m.engaged!==false,near:m.near!==false,thanks:m.thanks!==false,order:m.order!==false,tone:['formal','fun'].includes(m.tone)?m.tone:'warm',reply:m.reply!==false,by:['boss','name','fund','fundsite','site','long','own'].includes(m.by)?m.by:'heb',byText:txt(m.byText,40).trim(),boss:txt(m.boss,120),
  step:[0,5000,10000,20000].includes(m.step)?m.step:10000,points:Array.isArray(m.points)?[...new Set(m.points.map(x=>num(x)).filter(x=>x>0))].sort((a,b)=>a-b).slice(0,30):[],own:Object.fromEntries(MKIND.map(k=>[k,txt(m.own?.[k],400,true).trim()]))};};
export function clean(s){s=s&&typeof s==='object'?s:{};const w=s.wedding||{},participants=people(s.participants);
  return{goal:num(s.goal),deadline:date(s.deadline),savingsLocation:txt(s.savingsLocation,160),fundName:txt(s.fundName),aboutText:txt(s.aboutText,3000,true),reminderDay:Math.min(28,Math.max(1,Math.round(num(s.reminderDay))||20)),
    wedding:{active:!!w.active,soon:!w.active&&!!w.soon,name:txt(w.name),...(txt(w.groom)||txt(w.bride)?{groom:txt(w.groom,40),bride:txt(w.bride,40)}:{}),date:date(w.date),since:date(w.since),target:num(w.target)},participants,history:months(s.history,participants),
    archive:arr(s.archive,50).map(a=>{const d=a.detail&&typeof a.detail==='object'?a.detail:null,dp=d?people(d.participants):[];return{id:okId(a.id)?String(a.id):'a'+num(a.ts),name:txt(a.name),date:date(a.date),collected:num(a.collected),months:num(a.months),participants:num(a.participants),left:num(a.left),carry:num(a.carry),mine:num(a.mine),archivedAt:txt(a.archivedAt,20),...(d?{detail:{participants:dp,history:months(d.history,dp)}}:{})};}),
    carry:num(s.carry),carryOf:txt(s.carryOf),todo:todo(s.todo),mails:mails(s.mails),gem:gemMap(s.gem,participants),bonus:num(s.bonus),dates:['greg','heb'].includes(s.dates)?s.dates:'both',
    asks:arr(s.asks,60).filter((x,i,l)=>participants.some(p=>p.id===String(x.p))&&num(x.to)>num(x.from)&&l.findIndex(y=>y.p===x.p)===i).map(x=>({id:'t'+x.p,p:String(x.p),from:num(x.from),to:num(x.to)})),
    changelog:arr(s.changelog,80).map(c=>({id:okId(c.id)?String(c.id):'c'+num(c.ts,1e15),ts:num(c.ts,1e15),msg:txt(c.msg,240),date:txt(c.date,40)}))};}
const hash=s=>{let h=2166136261;for(const c of s){h^=c.codePointAt(0);h=Math.imul(h,16777619);}return h>>>0;};
// me: {email, manager, participant, amounts, names, total}
export function view(state,me){
  if(me.manager)return state;
  const s=structuredClone(state),mine=s.participants.find(p=>p.id===me.participant)||null;
  // הזוג שביקש להעלות את היעד רואה כבר את היעד החדש, ולידו שהוא ממתין לאישור. אחרים לא רואים את הבקשה
  s.asks=s.asks.filter(x=>mine&&x.p===mine.id&&mine.target<x.to);if(s.asks[0])mine.target=s.asks[0].to;delete s.todo;delete s.mails;delete s.gem;s.participants.forEach(p=>{delete p.see;delete p.mute;if(p!==mine){delete p.skip;delete p.phone;delete p.phone2;delete p.wm;}});s.archive.forEach(a=>a.detail?.participants?.forEach(p=>{delete p.phone;delete p.phone2;delete p.wm;}));
  s.archive.forEach(a=>a.mine=mine?(a.detail?.history||[]).reduce((t,h)=>t+(h.vals[mine.id]||0),0):0);if(me.amounts&&me.names)return s;
  const mineItems=h=>mine&&h.items&&Object.hasOwn(h.items,mine.id)?{[mine.id]:h.items[mine.id]}:{};
  if(me.total===false&&!me.amounts){ // רק הסכום שלו: שום נתון משותף לא יוצא מהשרת
    const now=curLabel(),v=h=>mine&&h.vals[mine.id]||0;s.history=s.history.filter(h=>v(h)||h.label===now&&h.locked).map(h=>({...h,note:'',vals:mine?{[mine.id]:v(h)}:{},items:mineItems(h)}));
    return{...s,bonus:0,participants:mine?[mine]:[],goal:mine?.target||0,wedding:{...s.wedding,target:0},changelog:[],carry:0,carryOf:'',archive:s.archive.filter(a=>a.mine>0).map(({detail,...a})=>({...a,collected:0,participants:0,left:0,carry:0}))};}
  s.changelog=[];s.archive=s.archive.map(({detail,...a})=>me.amounts?a:{...a,participants:0});s.history.forEach(h=>h.note='');
  const others=s.participants.filter(p=>p!==mine);let groups;
  if(me.amounts){groups=others.map(p=>({p,k:hash(me.email+'|'+p.id)})).sort((a,b)=>a.k-b.k||(a.p.id<b.p.id?-1:1)).map(({p},i)=>({ids:[p.id],id:'x'+(i+1),name:'משתתף '+(i+1),target:p.target}));}
  else groups=others.length?[{ids:others.map(p=>p.id),id:'rest',name:'שאר המשפחה',target:others.reduce((a,p)=>a+p.target,0)}]:[];
  const blank=g=>({id:g.id,name:g.name,husbandName:'',wifeName:'',familyName:'',emoji:'',target:g.target,locked:false,fixedMonthly:0});
  s.participants=[...(mine?[mine]:[]),...groups.map((g,i)=>({...blank(g),color:g.id==='rest'?'#64748b':PAL.filter(c=>c!==mine?.color)[i%(PAL.length-1)]}))];
  s.history=s.history.map(h=>{const v={};if(mine)v[mine.id]=h.vals[mine.id]||0;groups.forEach(g=>v[g.id]=g.ids.reduce((a,i)=>a+(h.vals[i]||0),0));return{...h,vals:v,items:mineItems(h)};});
  return s;}
// הוראות קבע שנרשמו לבד החודש ועוד לא אושר שהכסף נכנס. מוצע יום אחרי האחרונה שבהן
export const ordersOf=(s,k)=>{const h=s.history.find(h=>monthKey(h.label)===k);return h&&!h.locked?s.participants.map(p=>({p,l:depsOf(h,p.id).filter(x=>x.s)})).filter(x=>x.l.length).map(x=>({p:x.p,a:num(x.l.reduce((a,y)=>a+y.a,0))})):[];};
export function ordersDue(s,now=new Date()){const k=monthKey(curLabel(now));if(s.todo.ord===k)return null;const L=ordersOf(s,k);if(!L.length)return null;const wait=s.participants.some(p=>p.auto&&p.fixedMonthly>0&&p.autoLast<k);return !wait&&+isoDay(now).slice(8)>=Math.min(28,Math.max(...L.map(x=>x.p.autoDay))+1)?{k,L,sum:num(L.reduce((a,x)=>a+x.a,0))}:null;}
// ok: מי שההוראה שלו נכנסה. מי שלא, ההפקדה שנרשמה לבד נמחקת
export function confirmOrders(s,k,ok,mail,now=new Date()){const h=s.history.find(h=>monthKey(h.label)===k);if(!h||h.locked)throw Error('החודש הזה כבר לא פתוח.');const bad=[];for(const{p}of ordersOf(s,k))if(!ok.includes(p.id)){setDeps(h,p.id,depsOf(h,p.id).filter(x=>!x.s));bad.push(p.name);}
  Object.assign(s.todo,{ord:k,ordD:isoDay(now),ordM:!!mail});s.changelog.unshift(newLog('c'+Date.now()+Math.random().toString(36).slice(2,6),Date.now(),`הוראות הקבע של ${h.label} אושרו${bad.length?', בלי: '+bad.join(', '):''}`));return clean(s);}
// הסכום הרגיל של הזוג: הוראת הקבע או הסכום הקבוע, ואם אין, ההפקדה האחרונה
export const usual=(s,pid)=>s.participants.find(p=>p.id===pid)?.fixedMonthly||[...s.history].reverse().find(h=>h.vals[pid]>0)?.vals[pid]||0;
// הגיעו ליעד המשפחתי
export const reached=s=>s.goal>0&&s.history.reduce((a,h)=>a+Object.values(h.vals).reduce((x,y)=>x+y,0),s.carry)>=s.goal;
const newLog=(id,ts,msg)=>({ts,id,msg,date:new Date(ts).toLocaleString('he-IL',{timeZone:'Asia/Jerusalem'})});
// הפקדה עצמית לחודש הנוכחי. op: {add:סכום} עוד הפקדה, {id,amount} תיקון (0 מוחק), או מספר שמחליף הכול
export function deposit(state,pid,op,label){
  const p=state.participants.find(x=>x.id===pid);if(!p)throw Error('עוד לא שויכת למשתתף. בקש ממנהל המשפחה לשייך אותך.');
  if(p.locked)throw Error('מנהל המשפחה נעל את העדכון שלך.');
  let h=state.history.find(x=>x.label===label);if(h?.locked)throw Error('החודש הזה נעול.');
  if(!h){h={label,vals:{},items:{},note:''};state.history.push(h);}
  const old=h.vals[pid]||0,l=depsOf(h,pid),mk=a=>({id:'d'+Date.now()+Math.random().toString(36).slice(2,6),a:num(a),d:isoDay(),s:false});let n;
  if(typeof op==='number')n=op>0?[mk(op)]:[];
  else if('add'in op){if(l.length>=40)throw Error('יש יותר מדי הפקדות בחודש הזה.');n=[...l,mk(op.add)];}
  else{if(!l.some(x=>x.id===op.id))throw Error('ההפקדה הזאת כבר לא קיימת.');n=l.map(x=>x.id===op.id?{...x,a:num(op.amount)}:x).filter(x=>x.a>0);}
  setDeps(h,pid,n);state.changelog.unshift(newLog('c'+Date.now()+Math.random().toString(36).slice(2,6),Date.now(),`עדכון אישי: ${p.name} | ${label} | ₪${old} ← ₪${h.vals[pid]}`));
  return clean(state);}
// משתתף מבקש להעלות את היעד שלו, והמנהל מאשר או דוחה. 0 מבטל את הבקשה. אצל מנהל זה חל מיד, ונשאר רק לשאול על היעד של כולם
export function raise(state,pid,v,boss){const p=state.participants.find(x=>x.id===pid),n=num(v);
  if(!p)throw Error('עוד לא שויכת למשתתף. בקש ממנהל המשפחה לשייך אותך.');if(p.locked)throw Error('מנהל המשפחה נעל את העדכון שלך.');
  const was=state.asks.find(x=>x.p===pid),rest=state.asks.filter(x=>x!==was);
  if(!n){if(was&&p.target<was.to)state.asks=rest;return clean(state);}
  if(!(n>p.target))throw Error('הסכום צריך להיות גבוה מהיעד של היום.');
  const from=was&&was.to===p.target?was.from:p.target;
  state.changelog.unshift(newLog('c'+Date.now()+Math.random().toString(36).slice(2,6),Date.now(),`${boss?'היעד':'בקשה להעלות את היעד'} של ${p.name}: ₪${p.target} ← ₪${n}`));
  if(boss)p.target=n;state.asks=[...rest,{p:pid,from,to:n}];return clean(state);}
// הוראות קבע: כל חודש, מהיום שנקבע, הסכום הקבוע נרשם פעם אחת. אם המנהל מחק אותו, הוא לא חוזר
export function autoFill(state,now=new Date()){const iso=isoDay(now),k=monthKey(curLabel(now)),day=+iso.slice(8);let changed=false;
  for(const p of state.participants){if(!p.auto||!(p.fixedMonthly>0))continue;
    for(let m=Math.max((p.autoLast||k-1)+1,k-12);m<=k;m++){if(m===k&&day<p.autoDay)break;
      const label=monthLabel(m);let h=state.history.find(x=>monthKey(x.label)===m);const l=depsOf(h,p.id);
      if(!h?.locked&&!l.some(x=>x.a===p.fixedMonthly)){if(!h){h={id:'m'+m,label,vals:Object.fromEntries(state.participants.map(x=>[x.id,0])),items:{},note:'',locked:false};state.history.push(h);state.history.sort((a,b)=>monthKey(a.label)-monthKey(b.label));}
        const d=`20${String(Math.floor(m/12)).padStart(2,'0')}-${String(m%12+1).padStart(2,'0')}-${String(p.autoDay).padStart(2,'0')}`;setDeps(h,p.id,[...l,{id:'auto'+m,a:p.fixedMonthly,d,s:true}]);
        state.changelog.unshift(newLog(`auto-${p.id}-${m}`,Date.parse(d+'T09:00:00Z'),`הוראת קבע: ${p.name} | ${label} | ₪${p.fixedMonthly}`));}
      p.autoLast=m;changed=true;}}
  return changed;}
// גרסת האפליקציה שבאתר. נלקח לבד מקובץ הבנייה של האפליקציה (build.py)
export const APPV=5,APPN='1.4';
