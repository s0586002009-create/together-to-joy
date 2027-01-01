// ═══ להבין דוח מהגמ״ח: מטקסט, מצילום או מטבלה, אל הפקדות לפי חודש וזוג ═══
import {clean,monthKey,monthLabel,isoDay,depsOf,setDeps,txt,autoFill,curLabel} from './shared.js';
const gR=n=>Math.round(n*100)/100,gNum=s=>{const v=Number(String(s).replace(/[,\s₪]/g,''));return Number.isFinite(v)?gR(v):0;};
// תאריך ישראלי או בין-לאומי, ומחזיר 2026-06-20
export function gDate(s){let m=/(?<!\d)(\d{1,2})[./-](\d{1,2})[./-](20\d\d|\d\d)(?!\d)/.exec(s),y,o,d;if(m)[,d,o,y]=m;else if(m=/(?<!\d)(20\d\d)-(\d\d)-(\d\d)(?!\d)/.exec(s))[,y,o,d]=m;else return '';
  y=+y<100?2000+ +y:+y;const iso=`${y}-${String(+o).padStart(2,'0')}-${String(+d).padStart(2,'0')}`,t=new Date(iso+'T12:00:00Z');return +o<=12&&!isNaN(t)&&t.toISOString().slice(0,10)===iso?iso:'';}
const gKey=iso=>(+iso.slice(2,4))*12+ +iso.slice(5,7)-1;
const NODATE=/(?<!\d)(\d{1,2})[./-](\d{1,2})[./-](20\d\d|\d\d)(?!\d)|(?<!\d)20\d\d-\d\d-\d\d(?!\d)/g;
const gBare=s=>s.replace(/[\u200e\u200f\u202a-\u202e]/g,'').replace(/[׳’‘`]/g,"'").replace(/[״“”]/g,'"').replace(/["']{2,}/g,'"').replace(/\s+/g,' ').trim();
// שורות של טקסט, כמו שהן מופיעות במסך של הגמ״ח. מה שלא הפקדה (חיוב, הלוואה, ערבות) לא נכנס
export function gemText(t){const out={rows:[],bal:0,asof:'',lost:0};let all=0,file=0;
  for(const raw of String(t||'').split(/\r?\n/).slice(0,4000)){const l=gBare(raw);if(!l)continue;const d=gDate(l),n=l.replace(NODATE,' ').match(/\d[\d,]*(?:\.\d+)?/g)||[];
    if(/עודכן/.test(l)&&d){out.asof=d;continue;}
    if(/ית?רת/.test(l)){if(/הפקד/.test(l)&&n.length){const v=gNum(n.sort((a,b)=>gNum(b)-gNum(a))[0]);/כל /.test(l)?all=v:file||=v;}continue;}
    if(!/הפקד/.test(l)||/חוי+ב|הלוואה|הלואה|ערבו|משיכ|בוטל|חזר/.test(l))continue;
    const a=/(\d[\d,]*(?:\.\d+)?)\s*(?:₪|ש"ח|שח)/.exec(l.replace(NODATE,' '))||/(?:₪)\s*(\d[\d,]*(?:\.\d+)?)/.exec(l.replace(NODATE,' ')),v=a?gNum(a[1]):n.length===1?gNum(n[0]):0;
    if(!d||!v){out.lost++;continue;}
    const w=/(?:ע"?'?י|על ידי)\s*[-:–]*\s*(.+)$/.exec(l)||/[-–]\s*([^-–]+)$/.exec(l);out.rows.push({d,a:v,who:gName(w?w[1]:'')});}
  out.bal=file||all;return out;}
const gName=s=>{s=txt(gBare(String(s??'')).replace(/[^\u0590-\u05ffA-Za-z"' .]/g,' ').replace(/\s+/g,' ').trim(),60);return /הפקד|הו"?״?ק/.test(s)?'':s;};
// טבלה מקובץ: מזהים לבד איזו עמודה היא התאריך, הסכום והשם
export function gemTable(T){const out={rows:[],bal:0,asof:'',lost:0};T=(T||[]).slice(0,5000).map(r=>(r||[]).map(c=>c instanceof Date?new Date(+c+432e5).toISOString().slice(0,10):c));
  const find=(r,re,no)=>r.findIndex(c=>typeof c==='string'&&re.test(gBare(c))&&!(no&&no.test(gBare(c)))&&gBare(c).length<30);let H=-1,D,S,W,K;
  for(let i=0;i<Math.min(40,T.length);i++){const r=T[i];D=find(r,/תאריך|date/i);S=find(r,/זכות|הפקד|סכום|amount|credit/i,/תאריך|סוג|date/i);if(D>=0&&S>=0){const z=find(r,/זכות|הפקדה|credit/i,/תאריך|סוג|date/i);if(z>=0)S=z;W=find(r,/שם|מפקיד|שולם|משלם|לקוח|name/i);K=find(r,/סוג|פעולה|פרטים|תיאור|הערה|type|desc/i);H=i;break;}}
  if(H<0)return gemText(T.map(r=>r.join(' ')).join('\n'));
  for(const r of T.slice(H+1)){const d=gDate(String(r[D]??'')),a=typeof r[S]==='number'?gR(r[S]):gNum(r[S]),k=K>=0?gBare(String(r[K]??'')):'';if(!d||!(a>0)){if(d||a>0&&String(r[D]??'').trim())out.lost++;continue;}if(/חוי+ב|משיכ|הלו+אה|עמלה|בוטל|חזר/.test(k))continue;
    const w=W>=0?r[W]:/(?:ע"?'?י)\s*[-:–]*\s*(.+)$/.exec(k)?.[1];out.rows.push({d,a,who:gName(w)});}
  const x=gemText(T.slice(0,H).map(r=>r.join(' ')).join('\n'));out.bal=x.bal;out.asof=x.asof;return out;}
const gTop=l=>{const m=new Map();l.forEach(x=>m.set(x,(m.get(x)||0)+1));return[...m].sort((a,b)=>b[1]-a[1])[0]?.[0];};
const gFlat=s=>s.replace(/[ךםןףץ]/g,c=>'כמנפצ'['ךםןףץ'.indexOf(c)]).replace(/[^\u0590-\u05ffa-z]/gi,'').toLowerCase();
const gNear=(a,b)=>{a=gFlat(a);b=gFlat(b);if(a===b)return true;if(Math.min(a.length,b.length)<5||Math.abs(a.length-b.length)>1)return false;let i=0,j=0,e=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue;}if(++e>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++;}}return e+(a.length-i)+(b.length-j)<=1;};
// מי מפקיד, כמה ומתי, מה חסר, ומאיפה הגיע הסכום שנצבר לפני הדוח
export function gemRead({rows,bal,asof}){const P=[];rows=rows.filter(r=>r.d&&r.a>0);
  for(const r of rows){let p=P.find(p=>gNear(p.who,r.who));if(!p)P.push(p={who:r.who,rows:[]});p.rows.push(r);}
  const ks=rows.map(r=>gKey(r.d)),lo=Math.min(...ks),hi=Math.max(...ks);
  for(const p of P){p.who=gTop(p.rows.map(r=>r.who))||'';p.a=gTop(p.rows.map(r=>r.a));p.day=+gTop(p.rows.map(r=>r.d.slice(8)));p.sum=gR(p.rows.reduce((a,r)=>a+r.a,0));const s=new Set(p.rows.map(r=>gKey(r.d)));p.fixed=p.rows.filter(r=>r.a===p.a).length>=2;p.miss=[];if(p.fixed)for(let k=lo;k<=hi;k++)if(!s.has(k))p.miss.push(k);}
  const sum=gR(rows.reduce((a,r)=>a+r.a,0)),rest=bal?gR(bal-sum):0,mon=gR(P.filter(p=>p.fixed).reduce((a,p)=>a+p.a,0)),n=mon&&rest>0?rest/mon:0,whole=Number.isInteger(gR(n))&&gR(n)<=240;
  return{P,sum,bal:bal||0,asof:asof||'',rest,mon,lo,hi,before:rest>0&&whole?gR(n):0,from:rest>0&&whole?lo-gR(n):null};}
// ניחוש ראשון של מי זה בקופה: שם משפחה, ואם יש כמה כאלה גם השם הפרטי
export function gemGuess(who,ps,map={}){const m=map[who];if(m&&m.every(x=>ps.some(p=>p.id===x.p)))return m;const W=who.split(' ').map(gFlat).filter(Boolean),has=v=>v&&v.split(' ').every(x=>W.some(w=>gNear(w,x)||w===gFlat(x)));
  let L=ps.filter(p=>has(p.familyName));if(L.length>1)L=L.filter(p=>has(p.husbandName)||has(p.wifeName));return L.length===1?[{p:L[0].id,a:0}]:null;}
// to: לכל מפקיד רשימה של {p,a}. הראשון מקבל את מה שנשאר אחרי החלק של האחרים
const gShare=(a,to)=>{const o=to.slice(1).reduce((s,x)=>s+(x.a||0),0);return o>a?[{p:to[0].p,a}]:[{p:to[0].p,a:gR(a-o)},...to.slice(1).map(x=>({p:x.p,a:x.a||0}))].filter(x=>x.a>0);};
export function gemPlan(state,R,{to,early,fix,auto}){const s=clean(structuredClone(state)),want=new Map(),put=(k,p,x)=>{const i=k+'|'+p;want.has(i)?want.get(i).push(x):want.set(i,[x]);};let N=0;
  const lay=(P,d,a,pre)=>gShare(a,to[P.who]).forEach(x=>put(gKey(d),x.p,{id:'g'+d.replace(/-/g,'')+(N++),a:x.a,d,s:P.fixed&&a===P.a,pre}));
  const P=R.P.filter(p=>to[p.who]?.length);
  for(const p of P)for(const r of p.rows)lay(p,r.d,r.a,false);
  if(early==='months'&&R.before)for(let k=R.from;k<R.lo;k++)for(const p of P.filter(p=>p.fixed)){const y=2000+Math.floor(k/12),m=k%12,D=Math.min(p.day,new Date(Date.UTC(y,m+1,0)).getUTCDate());lay(p,`${y}-${String(m+1).padStart(2,'0')}-${String(D).padStart(2,'0')}`,p.a,true);}
  const out={add:0,same:0,diff:[],lock:0,months:new Set()},H=k=>{let h=s.history.find(h=>monthKey(h.label)===k);if(!h){h={id:'m'+k,label:monthLabel(k),vals:Object.fromEntries(s.participants.map(p=>[p.id,0])),items:{},note:'',locked:false};s.history.push(h);}return h;},all=h=>Object.values(h.vals).reduce((a,b)=>a+b,0);
  const had=s.carry+s.history.filter(h=>monthKey(h.label)<R.lo).reduce((a,h)=>a+all(h),0);
  // מה שרשום באתר ולא נמצא בדוח, בחודשים שהדוח מכסה
  const used=new Set(P.flatMap(p=>to[p.who].map(x=>x.p)));for(let k=R.lo;k<=R.hi;k++)for(const p of used)if(!want.has(k+'|'+p)){const h=s.history.find(h=>monthKey(h.label)===k);if(h?.vals[p]>0)want.set(k+'|'+p,[]);}
  for(const[i,l]of [...want].sort((a,b)=>parseInt(a[0])-parseInt(b[0]))){const[k,p]=[+i.slice(0,i.indexOf('|')),i.slice(i.indexOf('|')+1)],h=H(k),v=h.vals[p]||0,w=gR(l.reduce((a,x)=>a+x.a,0));
    if(v===w){if(w)out.same++;continue;}if(h.locked){out.lock++;continue;}
    if(v){if(!l[0]?.pre)out.diff.push({k,p,was:v,now:w});if(!fix||l[0]?.pre)continue;}else out.add++;
    setDeps(h,p,l.map(({pre,...x})=>x));out.months.add(k);}
  s.history=s.history.filter(h=>all(h)>0||h.note||h.locked||h.label===curLabel());
  if(early==='carry'&&R.rest>0){const m=gR(R.rest-had);if(m>0)s.carry=gR(s.carry+m);}
  if(auto){for(const p of P)if(p.fixed)gShare(p.a,to[p.who]).forEach(x=>{const q=s.participants.find(q=>q.id===x.p),l=Math.max(...p.rows.map(r=>gKey(r.d)));Object.assign(q,{fixedMonthly:x.a,auto:true,autoDay:Math.min(28,p.day),autoLast:Math.max(l,R.hi)});});}
  s.gem={...s.gem,...Object.fromEntries(P.map(p=>[p.who,to[p.who]]))};
  const c=clean(s);if(R.bal){const D=R.asof||gEnd(R);out.site=gR(c.carry+c.history.reduce((a,h)=>a+c.participants.reduce((b,p)=>b+depsOf(h,p.id).filter(x=>x.d?x.d<=D:monthKey(h.label)<=gKey(D)).reduce((z,x)=>z+x.a,0),0),0));c.todo={...c.todo,last:D,lastA:R.bal,lastT:out.site,check:''};}
  if(auto)autoFill(c);out.state=clean(c);out.months=out.months.size;out.total=gR(out.state.carry+out.state.history.reduce((a,h)=>a+all(h),0));return out;}
const gEnd=R=>R.P.flatMap(p=>p.rows.map(r=>r.d)).sort().at(-1)||isoDay();
