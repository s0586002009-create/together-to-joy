// כללים משותפים לשרת ולדפדפן: ניקוי נתונים, ומה כל משתמש רואה
export const MONTHS=['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'];
const PAL=['#059669','#d4af37','#2563eb','#7c3aed','#dc2626','#0891b2','#ea580c','#4d7c0f'];
export const EMOJI=['😊','👨‍👩‍👧','💑','🏡','⭐','🌟','❤️','🕊️'];
export function monthKey(l){const m=/^(\S+) (\d\d)$/.exec(String(l||'').trim());const i=m?MONTHS.indexOf(m[1]):-1;return i<0?null:(+m[2])*12+i;}
export function curLabel(now=new Date()){const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit'}).formatToParts(now);const g=t=>p.find(x=>x.type===t).value;return MONTHS[+g('month')-1]+' '+g('year').slice(2);}
// גרש וגרשיים עבריים במקום ' ו-", כדי ששם כמו גמ"ח לא ישבור את הדף ואי אפשר להזריק קוד
export function txt(v,n=80,nl=false){let s=String(v??'').replace(nl?/[\u0000-\u0009\u000b-\u001f\u007f]/g:/[\u0000-\u001f\u007f]/g,' ').replace(/[<>`\\]/g,'').replace(/&/g,'+').replace(/"/g,'״').replace(/'/g,'׳');return s.slice(0,n);}
const num=(v,max=1e8)=>{v=Number(v);return Number.isFinite(v)?Math.min(max,Math.max(0,Math.round(v*100)/100)):0;};
const okId=v=>/^[\w-]{1,60}$/.test(String(v))&&!['__proto__','constructor','prototype'].includes(String(v));
const date=v=>/^\d{4}-\d\d-\d\d$/.test(v||'')?v:'';
const arr=(v,n)=>Array.isArray(v)?v.slice(0,n).filter(x=>x&&typeof x==='object'):[];
function people(list){const seen=new Set();return arr(list,60).filter(p=>okId(p.id)&&!seen.has(String(p.id))&&seen.add(String(p.id))).map((p,i)=>({id:String(p.id),name:txt(p.name),husbandName:txt(p.husbandName,40),wifeName:txt(p.wifeName,40),familyName:txt(p.familyName,40),emoji:EMOJI.includes(p.emoji)?p.emoji:'',target:num(p.target),color:/^#[0-9a-f]{6}$/i.test(p.color||'')?p.color:PAL[i%PAL.length],locked:!!p.locked,fixedMonthly:num(p.fixedMonthly)}));}
function months(list,ps){const m=new Map();for(const h of arr(list,600)){const label=txt(h.label,20).trim(),k=monthKey(label);if(k===null)continue;let r=m.get(k);if(!r){r={id:'m'+k,label,vals:{},note:'',locked:false};ps.forEach(p=>r.vals[p.id]=0);m.set(k,r);}
  ps.forEach(p=>r.vals[p.id]=num(r.vals[p.id]+num(h.vals&&Object.hasOwn(h.vals,p.id)?h.vals[p.id]:0)));r.note=[r.note,txt(h.note,200)].filter(Boolean).join(' · ').slice(0,200);r.locked=r.locked||!!h.locked;}
  return [...m.entries()].sort((a,b)=>a[0]-b[0]).map(x=>x[1]);}
export function clean(s){s=s&&typeof s==='object'?s:{};const w=s.wedding||{},participants=people(s.participants);
  return{goal:num(s.goal),deadline:date(s.deadline),savingsLocation:txt(s.savingsLocation,160),fundName:txt(s.fundName),aboutText:txt(s.aboutText,3000,true),reminderDay:Math.min(28,Math.max(1,Math.round(num(s.reminderDay))||20)),
    wedding:{active:!!w.active,name:txt(w.name),date:date(w.date),target:num(w.target)},participants,history:months(s.history,participants),
    archive:arr(s.archive,50).map(a=>{const d=a.detail&&typeof a.detail==='object'?a.detail:null,dp=d?people(d.participants):[];return{id:okId(a.id)?String(a.id):'a'+num(a.ts),name:txt(a.name),date:date(a.date),collected:num(a.collected),months:num(a.months),participants:num(a.participants),archivedAt:txt(a.archivedAt,20),...(d?{detail:{participants:dp,history:months(d.history,dp)}}:{})};}),
    changelog:arr(s.changelog,80).map(c=>({id:okId(c.id)?String(c.id):'c'+num(c.ts,1e15),ts:num(c.ts,1e15),msg:txt(c.msg,240),date:txt(c.date,40)}))};}
const hash=s=>{let h=2166136261;for(const c of s){h^=c.codePointAt(0);h=Math.imul(h,16777619);}return h>>>0;};
// me: {email, manager, participant, amounts, names, total}
export function view(state,me){
  if(me.manager)return state;
  const s=structuredClone(state),mine=s.participants.find(p=>p.id===me.participant)||null;
  if(me.amounts&&me.names)return s;
  if(me.total===false&&!me.amounts){ // רק הסכום שלו: שום נתון משותף לא יוצא מהשרת
    const now=curLabel(),v=h=>mine&&h.vals[mine.id]||0;s.history=s.history.filter(h=>v(h)||h.label===now&&h.locked).map(h=>({...h,note:'',vals:mine?{[mine.id]:v(h)}:{}}));
    return{...s,participants:mine?[mine]:[],goal:mine?.target||0,wedding:{...s.wedding,target:0},changelog:[],archive:[]};}
  s.changelog=[];s.archive=s.archive.map(({detail,...a})=>me.amounts?a:{...a,participants:0});s.history.forEach(h=>h.note='');
  const others=s.participants.filter(p=>p!==mine);let groups;
  if(me.amounts){groups=others.map(p=>({p,k:hash(me.email+'|'+p.id)})).sort((a,b)=>a.k-b.k||(a.p.id<b.p.id?-1:1)).map(({p},i)=>({ids:[p.id],id:'x'+(i+1),name:'משתתף '+(i+1),target:p.target}));}
  else groups=others.length?[{ids:others.map(p=>p.id),id:'rest',name:'שאר המשפחה',target:others.reduce((a,p)=>a+p.target,0)}]:[];
  const blank=g=>({id:g.id,name:g.name,husbandName:'',wifeName:'',familyName:'',emoji:'',target:g.target,locked:false,fixedMonthly:0});
  s.participants=[...(mine?[mine]:[]),...groups.map((g,i)=>({...blank(g),color:g.id==='rest'?'#64748b':PAL.filter(c=>c!==mine?.color)[i%(PAL.length-1)]}))];
  s.history=s.history.map(h=>{const v={};if(mine)v[mine.id]=h.vals[mine.id]||0;groups.forEach(g=>v[g.id]=g.ids.reduce((a,i)=>a+(h.vals[i]||0),0));return{...h,vals:v};});
  return s;}
export function deposit(state,pid,amount,label){ // הפקדה עצמית לחודש הנוכחי
  const p=state.participants.find(x=>x.id===pid);if(!p)throw Error('עוד לא שויכת למשתתף. בקש ממנהל המשפחה לשייך אותך.');
  if(p.locked)throw Error('מנהל המשפחה נעל את העדכון שלך.');
  let h=state.history.find(x=>x.label===label);if(h?.locked)throw Error('החודש הזה נעול.');
  if(!h){h={label,vals:{},note:''};state.history.push(h);}
  const old=h.vals[pid]||0;h.vals[pid]=num(amount);
  state.changelog.unshift({ts:Date.now(),id:'c'+Date.now()+Math.random().toString(36).slice(2,6),msg:`עדכון אישי: ${p.name} | ${label} | ₪${old} ← ₪${h.vals[pid]}`,date:new Date().toLocaleString('he-IL',{timeZone:'Asia/Jerusalem'})});
  return clean(state);}
