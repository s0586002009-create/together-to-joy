// ═══ מיילים אוטומטיים: מה צריך לצאת היום, איך המייל נראה, ושליחה דרך תיבת האתר ═══
import {tplOf,fillT} from './texts.js';
import {mailOf,tCtx,senderName,depBits,mEsc as esc} from './mailtext.js';
import {clean,monthKey,curLabel,isoDay,autoFill,reached,usual,deposit,monthLabel,ordersDue,ordersOf,confirmOrders,weekD,showD} from './shared.js';
export const DAILY=90;
const DAY=864e5,BATCH=10;
// חיבור התיבה נשמר בטבלה site. 0 לא מחובר, 1 רק המנהל הכללי רואה ובודק, 2 פעיל לכולם
export async function mailBox(env){const r=(await env.DB.prepare("SELECT k,v FROM site WHERE k IN('mail_url','mail_key','mail_live')").all()).results,o=Object.fromEntries(r.map(x=>[x.k,x.v]));return{url:o.mail_url||'',key:o.mail_key||'',level:!o.mail_url||!o.mail_key?0:o.mail_live==='1'?2:1};}
const at=d=>Date.parse(d+'T12:00:00Z'),iso=t=>new Date(t).toISOString().slice(0,10);
const addM=(d,n)=>{const x=new Date(at(d)),k=x.getUTCDate();x.setUTCMonth(x.getUTCMonth()+n);if(x.getUTCDate()!==k)x.setUTCDate(0);return iso(x);};
// בשבת וביום טוב לא נשלח כלום. מה שלא יצא ייצא ביום שאחרי
const HOLY={Tishri:[1,2,10,15,22],Nisan:[15,21],Sivan:[6]};
export function restDay(d){const t=new Date(at(d));if(t.getUTCDay()===6)return true;const p=new Intl.DateTimeFormat('en-u-ca-hebrew',{timeZone:'UTC',day:'numeric',month:'long'}).formatToParts(t),g=k=>p.find(x=>x.type===k)?.value;return !!HOLY[g('month')]?.includes(+g('day'));}
// אותם תנאים כמו התזכורות במסך הבית של המנהל
function task(s,today){const t=s.todo,w=s.wedding;
  if(w.active&&w.date&&today>=iso(at(w.date)+7*DAY)&&today>=t.fin)return{k:'fin',due:t.fin||w.date,ev:w.name};
  if(t.couple&&today>=t.couple)return{k:'couple',due:t.couple,ev:t.coupleOf};
  const k=monthKey(s.history[0]?.label);if(!t.every||k===null)return null;
  const d=addM(t.last||`20${String(Math.floor(k/12)).padStart(2,'0')}-${String(k%12+1).padStart(2,'0')}-01`,t.every),due=t.check>d?t.check:d;
  return today>=due?{k:'check',due}:null;}
// נקודת הציון הגבוהה ביותר שעברו החודש. מה שעברו לפני החודש כבר לא חדשות
export function mileOf(s,lab){const M=s.mails,G=s.goal,sum=s.history.reduce((a,h)=>a+Object.values(h.vals).reduce((x,y)=>x+y,0),s.carry),cur=s.history.find(h=>h.label===lab),was=sum-(cur?Object.values(cur.vals).reduce((x,y)=>x+y,0):0);
  if(!M.mile||G&&sum>=G)return null;const top=G||sum+1,P=M.points.length?M.points:M.step?Array.from({length:Math.min(400,Math.floor(top/M.step))},(_,i)=>(i+1)*M.step):[];
  const L=P.filter(p=>p<top).map(p=>({at:p,k:'step'}));if(G)L.push({at:G/2,k:'half'},{at:G*.8,k:'near'});
  const x=L.filter(p=>p.at>was&&p.at<=sum).sort((a,b)=>b.at-a.at||(a.k==='step')-(b.k==='step'))[0];if(!x)return null;
  return{...x,k:x.k==='step'&&x.at===Math.min(...P)?'first':x.k,sum,goal:G};}
// fund: {id,creator,updated,state}, members: שורות מהטבלה. מחזיר את מה שצריך לצאת היום, כל אחד עם מזהה שלא חוזר
export function dueMails(fund,members,now=new Date()){
  const s=clean(fund.state),M=s.mails,out=[],today=isoDay(now);if(!M.on)return out;autoFill(s,now);
  const get=members.filter(m=>m.mail&&!m.moff),lab=curLabel(now),k=monthKey(lab),h=s.history.find(x=>monthKey(x.label)===k),name=m=>{const p=s.participants.find(p=>p.id===m.participant);return p?[p.husbandName,p.wifeName].filter(Boolean).join(' ו')||p.name:'';};
  const bosses=members.filter(m=>m.manager),boss=bosses.find(m=>m.email===M.boss)||bosses.find(m=>m.ukey===fund.creator)||bosses[0];
  const bp=boss&&s.participants.find(p=>p.id===boss.participant),from=boss?[bp?.husbandName,bp?.familyName].filter(Boolean).join(' ')||bp?.name||boss.name||'':'';
  const from1=senderName(M.by,from,s.fundName,M.byText),add=(kind,m,id,o)=>s.participants.find(p=>p.id===m.participant)?.skip.includes(kind)||out.push({id:[fund.id,m.ukey,id].join('|'),kind,tone:M.tone,to:m.email,ukey:m.ukey,fund:fund.id,tok:m.mtok,who:name(m),fundName:s.fundName,ev:s.wedding.active&&s.wedding.name||'',own:M.own[kind],...(boss&&boss.ukey!==m.ukey&&kind!=='task'&&kind!=='order'?{...(M.reply?{replyTo:boss.email}:{}),from:from1}:{}),...o});
  if(M.remind&&+today.slice(8)>=s.reminderDay&&!h?.locked)for(const m of get){const p=s.participants.find(x=>x.id===m.participant);if(p&&!p.locked&&!(h?.vals[p.id]>0)&&!(p.auto&&p.autoLast<k))add('remind',m,'remind|'+k,{month:lab.split(' ')[0],dep:k,amt:usual(s,p.id)});}
  const w=s.wedding,sees=m=>m.manager||m.amounts||m.total,fresh=now-fund.updated<4*DAY,round=s.archive.length;
  const od=M.order&&ordersDue(s,now);if(od)for(const m of get)if(m.manager)add('order',m,`order|${od.k}`,{month:lab.split(' ')[0],amt:od.sum,own:'',ordK:od.k});
  const O=s.todo;if(O.ordM&&O.ord&&today<=iso(at(O.ordD||'2000-01-01')+5*DAY)){const oh=s.history.find(x=>monthKey(x.label)===O.ord);for(const m of get)if(oh?.vals[m.participant]>0)add('receipt',m,`receipt|${O.ord}`,{month:oh.label.split(' ')[0],amt:oh.vals[m.participant]});}
  const t=M.todo&&task(s,today);if(t)for(const m of get)if(m.manager)add('task',m,`task|${t.k}|${t.due}`,{ev:'',...t,own:''});
  if(reached(s)){if(M.goal&&fresh)for(const m of get)add('goal',m,`goal|${round}|${s.goal}`,{});}
  else{const x=fresh&&mileOf(s,lab);if(x)for(const m of get)if(sees(m))add('mile',m,`mile|${round}|${x.k==='half'||x.k==='near'?x.k+s.goal:x.at}`,x);}
  if(M.engaged&&w.active&&w.since&&today>=w.since&&today<=iso(at(w.since)+6*DAY))for(const m of get)add('engaged',m,`engaged|${round}|${w.name}`,{});
  if(M.near&&w.active&&w.date&&!reached(s)){const d=addM(w.date,-3);if(today>=d&&today<=iso(at(d)+10*DAY))for(const m of get)add('near',m,`near|${round}|${w.date}`,{dt:`${weekD(w.date)}, ${showD(w.date,s.dates)}`});}
  const A=s.archive[0],when=+(/^a(\d{13})$/.exec(A?.id||'')?.[1]||0);if(M.thanks&&when&&now-when<5*DAY&&+now>=when)for(const m of get)add('thanks',m,`thanks|${A.id}`,{ev:A.name,sum:sees(m)?Math.max(0,A.collected-A.carry):0});
  return out;}
// תשובה: {ok}, או {ok:false,retry} כשברור שלא נשלח. אם הקשר נקטע באמצע לא מנסים שוב, כדי לא לשלוח פעמיים
export async function relay(box,m){let r;
  try{r=await fetch(box.url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(m.setup?m:{...m,key:box.key}),signal:AbortSignal.timeout(25000)});}catch{return{ok:false,retry:false,stop:true,error:'net'};}
  let j;try{j=JSON.parse(await r.text());}catch{return{ok:false,retry:true,stop:true,error:'http '+r.status};}
  return j.ok?{ok:true,left:j.left}:{ok:false,retry:true,stop:j.error!=='to',error:String(j.error||'').slice(0,120)};}
// הסגנון שהמשפחה בחרה, והשינויים של המנהל הכללי. נוסח שהמשפחה כתבה בעצמה קודם לכול
export const overTpl=async env=>{try{return JSON.parse(await siteGet(env,'tpl')||'{}');}catch{return{};}};
export function toneIt(x,over){const k=x.kind==='mile'?'mile_'+x.k:x.kind,L=tplOf(k,x.tone||'warm',over);if(!L.length)return x;const [s,b]=L[(x.ts||0)%L.length],c=tCtx(x);return{...x,subj:x.subj||fillT(s,c),own:x.own||fillT(b,c)};}
const newDo=async(env,v)=>{const t=[...crypto.getRandomValues(new Uint8Array(24))].map(b=>b.toString(16).padStart(2,'0')).join('');await env.DB.prepare('INSERT INTO site(k,v) VALUES(?,?)').bind('do|'+t,JSON.stringify({...v,till:Date.now()+30*DAY})).run();return t;};
// רץ כמה פעמים בבוקר, ובכל פעם שולח מנה קטנה
export async function runMails(env,now=new Date()){
  if(restDay(isoDay(now)))return{sent:0};const box=await mailBox(env);if(box.level!==2)return{sent:0};
  const db=env.DB,q=(s,...a)=>db.prepare(s).bind(...a),day=isoDay(now);
  await q('UPDATE members SET mtok=lower(hex(randomblob(16))) WHERE mtok IS NULL').run();
  const rows=(await q("SELECT f.id,f.creator,f.updated,f.data,m.ukey,m.email,m.manager,m.participant,m.amounts,m.total,m.mail,m.moff,m.mtok,u.name FROM funds f JOIN members m ON m.fund=f.id LEFT JOIN users u ON u.ukey=m.ukey WHERE f.status='active' AND json_extract(f.data,'$.mails.on')=1 ORDER BY f.created").all()).results;
  const F=new Map();for(const r of rows){if(!F.has(r.id))F.set(r.id,{id:r.id,creator:r.creator,updated:r.updated,state:JSON.parse(r.data),members:[]});F.get(r.id).members.push(r);}
  const due=[...F.values()].flatMap(f=>dueMails(f,f.members,now));if(!due.length)return{sent:0};
  const seen=new Map((await q('SELECT id,ok,tries,day FROM mails WHERE id IN(SELECT value FROM json_each(?))',JSON.stringify(due.map(x=>x.id))).all()).results.map(r=>[r.id,r]));
  const over=await overTpl(env);let left=DAILY-(await q('SELECT COUNT(*) n FROM mails WHERE day=? AND ok>0',day).first()).n,sent=0;
  for(const x of due){if(sent>=BATCH||left<=0)break;const p=seen.get(x.id);if(p&&(p.ok||p.tries>=3||p.day===day))continue;
    // נרשם לפני השליחה, כדי ששתי ריצות לא ישלחו אותו מייל
    const c=await q('INSERT INTO mails(id,fund,day,ts,ok,tries) VALUES(?,?,?,?,2,1) ON CONFLICT(id) DO UPDATE SET day=excluded.day,ts=excluded.ts,ok=2,tries=tries+1 WHERE ok=0',x.id,x.fund,day,+now).run();if(!c.meta.changes)continue;
    const S=env.SITE||'https://together-to-joy.chemed.workers.dev';if(x.dep)Object.assign(x,await depLink(box,S,x.tok,x.dep,x.amt));if(x.ordK)Object.assign(x,{href:`${S}/do/${await newDo(env,{id:x.fund,ord:x.ordK})}`,link2:`${S}/#/orders?f=${x.fund}`,btn2:'לכניסה לאתר'});const r=await relay(box,mailOf(toneIt(x,over),S));
    if(r.ok){sent++;left=Math.min(left-1,(r.left??99)-5);await q('UPDATE mails SET ok=1 WHERE id=?',x.id).run();}
    else{console.error('mail',r.error);if(r.retry)await q('UPDATE mails SET ok=0 WHERE id=?',x.id).run();if(r.stop)break;}}
  if(sent)await q('DELETE FROM mails WHERE ts<?',+now-400*DAY).run();
  return{sent};}
const page=b=>new Response(`<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>מיילים - TogetherToJoy</title><style>body{font:18px/1.65 Heebo,Arial,sans-serif;color:#3b2415;max-width:480px;margin:0 auto;padding:60px 24px}h1{font:700 28px/1.25 'Frank Ruhl Libre',David,serif}label.c{display:flex;gap:12px;align-items:center;padding:12px 0;border-bottom:1px solid #ead9c6}label.c span{flex:1}input[type=checkbox]{width:24px!important;height:24px;flex:none;margin:0!important;accent-color:#3b2415}input{font:inherit;font-size:24px;font-weight:700;width:100%;box-sizing:border-box;padding:12px 16px;border:2px solid #3b2415;border-radius:14px;margin-top:6px}button{font:inherit;font-weight:700;color:#3b2415;background:#e8ac7a;border:0;border-radius:14px;padding:12px 28px;min-height:52px;margin:14px 0;cursor:pointer}a{color:#8a4f20}</style></head><body>${b}<p><a href="/">לאתר</a></p></body></html>`,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}});
// הקישור מתוך המייל. פתיחה לבד לא משנה כלום, כי יש תוכנות מייל שפותחות קישורים לבדיקה
export async function offPage(req,env,tok){const m=/^[0-9a-f]{32}$/.test(tok)&&await env.DB.prepare('SELECT m.moff,f.name FROM members m JOIN funds f ON f.id=m.fund WHERE m.mtok=?').bind(tok).first();
  if(!m)return page('<h1>הקישור כבר לא פעיל</h1><p>אפשר לשנות את זה באתר, ב"הפרטים שלי".</p>');
  if(req.method==='POST'){const off=(await req.text())==='on=1'?0:1;await env.DB.prepare('UPDATE members SET moff=? WHERE mtok=?').bind(off,tok).run();m.moff=off;}
  const n=esc(m.name);return page(m.moff?`<h1>המיילים הופסקו</h1><p>לא יישלחו אליך יותר מיילים אוטומטיים מהקופה "${n}".</p><form method="post"><input type="hidden" name="on" value="1"><button>להחזיר את המיילים</button></form>`:`<h1>להפסיק את המיילים?</h1><p>לא יישלחו אליך יותר מיילים אוטומטיים מהקופה "${n}".</p><form method="post"><button>הפסקת המיילים</button></form>`);}

export const siteGet=async(env,k)=>(await env.DB.prepare('SELECT v FROM site WHERE k=?').bind(k).first())?.v||'';
const log=(env,fund)=>env.DB.prepare('INSERT INTO mails(id,fund,day,ts,ok,tries) VALUES(?,?,?,?,1,1)').bind('sys|'+crypto.randomUUID(),fund,isoDay(),Date.now()).run();
const left=async env=>DAILY+5-(await env.DB.prepare('SELECT COUNT(*) n FROM mails WHERE day=? AND ok>0').bind(isoDay()).first()).n;
// הקופה אושרה: הודעה למי שפתח אותה
export async function sysMail(env,box,site,kind,f,id){if(!box.level||restDay(isoDay())||await left(env)<1)return;const u=await env.DB.prepare('SELECT email,name FROM users WHERE ukey=?').bind(f.creator).first();if(!u)return;
  const r=await relay(box,mailOf({kind:'note',subj:'הקופה שלכם אושרה! 🎉',own:`הקופה "${f.name}" פתוחה, ואפשר להתחיל.`,to:u.email,fund:id,who:u.name,btn:'כניסה לקופה'},site));if(r.ok)await log(env,id);}
// הודעה למנהל הכללי על קופה חדשה. כשצריך אישור, הכפתור במייל פותח דף עם לחיצה אחת
export async function tellBoss(env,box,site,f){if(await left(env)<1)return;const o=env.OWNER,pend=f.st==='pending',t=[...crypto.getRandomValues(new Uint8Array(24))].map(b=>b.toString(16).padStart(2,'0')).join('');
  if(pend)await env.DB.batch([env.DB.prepare("DELETE FROM site WHERE k LIKE 'do|%' AND json_extract(v,'$.till')<?").bind(Date.now()),env.DB.prepare('INSERT INTO site(k,v) VALUES(?,?)').bind('do|'+t,JSON.stringify({id:f.id,till:Date.now()+30*DAY}))]);
  const r=await relay(box,mailOf({kind:'note',subj:pend?`בקשה לפתוח קופה: ${f.name}`:`נפתחה קופה: ${f.name}`,own:`${f.who} (${f.mail}) ${pend?'מבקשים לפתוח':'פתחו'} את הקופה "${f.name}".`,to:o,btn:pend?'לאישור בלחיצה':'לניהול הכללי',href:pend?`${site}/do/${t}`:`${site}/#/owner`},site));if(r.ok)await log(env,f.id);}
// הקישור "כן, הפקדנו": חתום לכתובת ולחודש אחד, ולכן קישור אחר מהמייל לא פותח אותו
const sign=async(box,t,k)=>{const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(box.key),{name:'HMAC',hash:'SHA-256'},false,['sign']);return[...new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(`dep|${t}|${k}`)))].slice(0,12).map(b=>b.toString(16).padStart(2,'0')).join('');};
// הכפתור הראשי נושא את הסכום ונרשם לבד כשהדף נפתח. הקיצור השני פותח תיבה ריקה לסכום אחר
export async function depLink(box,site,tok,k,amt){const u=`${site}/dep/${tok}-${k}-${await sign(box,tok,k)}`;return{...depBits(amt),href:amt>0?`${u}?a=${amt}`:u,link2:`${u}?o=1`};}
export async function depPage(req,env,path,Q=new URLSearchParams()){const P=(h,b='')=>page(`<h1>${h}</h1>${b}`),m=/^([0-9a-f]{32})-(\d{1,4})-([0-9a-f]{24})$/.exec(path),old=()=>P('הקישור כבר לא פעיל','<p>אפשר לעדכן את ההפקדה באתר.</p>');if(!m)return old();
  const fix=id=>`<p><a href="/#/home?f=${id}">הסכום לא נכון? לתיקון באתר</a></p>`,k=+m[2],box=await mailBox(env),now=monthKey(curLabel());if(!box.key||m[3]!==await sign(box,m[1],k)||k>now||k<now-1)return old();const q=(s,...a)=>env.DB.prepare(s).bind(...a);
  for(let i=0;i<5;i++){const r=await q("SELECT f.id,f.data,f.version,m.participant FROM members m JOIN funds f ON f.id=m.fund WHERE m.mtok=? AND f.status='active'",m[1]).first();if(!r)return old();const s=clean(JSON.parse(r.data)),lab=s.history.find(h=>monthKey(h.label)===k)?.label||monthLabel(k),p=s.participants.find(x=>x.id===r.participant);if(!p)return old();
    const have=s.history.find(h=>h.label===lab)?.vals[p.id]||0,mon=lab.split(' ')[0],n=v=>v.toLocaleString('en-US')+' ₪';if(have>0)return P('כבר רשום, תודה! 💛',`<p>ההפקדה שלכם ל${mon}: ${n(have)}.</p>${fix(r.id)}`);
    const one=+Q.get('a')>0&&+Q.get('a')<=1e6?+Q.get('a'):0;
    // נרשם לבד רק כשמישהו באמת פתח את הדף. סורק של תיבת מייל שרק מושך את הקישור לא רושם כלום
    if(req.method!=='POST')return P(`הפקדתם ב${mon}?`,`<form method="post" id="f"><label>הסכום בשקלים<br><input name="a" type="number" inputmode="decimal" min="1" max="1000000" step="any" required value="${Q.get('o')?'':one||usual(s,p.id)||''}" ${Q.get('o')?'autofocus':''}></label><br><button>כן, הפקדנו</button></form>${one?"<script>(()=>{const f=document.getElementById('f'),b=f.querySelector('button');let d=0;const go=()=>{if(d||document.visibilityState!=='visible')return;d=1;b.textContent='רושמים…';f.submit();};go();document.addEventListener('visibilitychange',go);})()</script>":''}`);
    const a=Number(new URLSearchParams((await req.text()).slice(0,200)).get('a'));if(!(a>0&&a<=1e6))return P('הסכום לא תקין','<p>אפשר לחזור ולנסות שוב.</p>');
    let d;try{d=deposit(s,p.id,{add:a},lab);}catch(e){return P('אי אפשר לעדכן מכאן',`<p>${esc(e.message)}</p>`);}
    await q('INSERT OR IGNORE INTO backups VALUES(?,?,?)',r.id,Date.now(),r.data).run();if((await q('UPDATE funds SET data=?,version=version+1,updated=? WHERE id=? AND version=?',JSON.stringify(d),Date.now(),r.id,r.version).run()).meta.changes)return P('ההפקדה נרשמה, תודה! 💛',`<p>${n(a)} ל${mon}.</p>${fix(r.id)}`);}
  return P('יש עומס','<p>אפשר לנסות שוב בעוד רגע.</p>');}
// זוג ביקש להעלות את היעד: מייל למנהל עם אישור בלחיצה. פעם ביום לכל זוג
export async function tellRaise(env,box,site,f,d,pid){const x=d.asks.find(a=>a.p===pid),p=d.participants.find(a=>a.id===pid);if(!x||!p||p.target>=x.to||box.level!==2||!d.mails.on||!d.mails.todo||restDay(isoDay())||await left(env)<1)return;const day=isoDay(),id=`ask|${f.id}|${pid}|${day}`,q=(s,...a)=>env.DB.prepare(s).bind(...a);
  if(!(await q('INSERT OR IGNORE INTO mails(id,fund,day,ts,ok,tries) VALUES(?,?,?,?,1,1)',id,f.id,day,Date.now()).run()).meta.changes)return;const L=(await q('SELECT email,ukey FROM members WHERE fund=? AND manager=1 AND moff=0 AND mail=1',f.id).all()).results,b=L.find(m=>m.email===d.mails.boss)||L.find(m=>m.ukey===f.creator)||L[0];if(!b)return;
  const t=[...crypto.getRandomValues(new Uint8Array(24))].map(b=>b.toString(16).padStart(2,'0')).join(''),name=[p.husbandName,p.wifeName].filter(Boolean).join(' ו')||p.name;await q('INSERT INTO site(k,v) VALUES(?,?)','do|'+t,JSON.stringify({id:f.id,p:pid,to:x.to,till:Date.now()+30*DAY})).run();
  await relay(box,mailOf({kind:'note',subj:'בקשה להעלות יעד',own:`${name} מבקשים להעלות את היעד שלהם מ-${x.from.toLocaleString('en-US')} ₪ ל-${x.to.toLocaleString('en-US')} ₪.`,to:b.email,fundName:d.fundName,btn:'לאישור בלחיצה',href:`${site}/do/${t}`,link2:`${site}/#/home?f=${f.id}`,btn2:'לכניסה לאתר'},site));}
async function raisePage(req,env,tok,j){const q=(s,...a)=>env.DB.prepare(s).bind(...a),done=()=>page('<h1>הבקשה כבר טופלה</h1><p>אפשר לראות את היעדים באתר.</p>');
  for(let i=0;i<5;i++){const r=await q("SELECT data,version FROM funds WHERE id=? AND status='active'",j.id).first();if(!r)return done();const s=clean(JSON.parse(r.data)),x=s.asks.find(a=>a.p===j.p&&a.to===j.to),p=s.participants.find(a=>a.id===j.p);if(!x||!p||p.target>=x.to)return done();const name=esc([p.husbandName,p.wifeName].filter(Boolean).join(' ו')||p.name),n=x.to.toLocaleString('en-US')+' ₪';
    if(req.method!=='POST')return page(`<h1>לאשר את היעד החדש?</h1><p>${name}: ${n}</p><form method="post"><button>אישור</button></form>`);
    p.target=x.to;s.changelog.unshift({id:'c'+Date.now()+'ok',ts:Date.now(),msg:`אושר מהמייל: היעד של ${p.name} ${x.to}`,date:new Date().toLocaleString('he-IL',{timeZone:'Asia/Jerusalem'})});
    if((await q('UPDATE funds SET data=?,version=version+1,updated=? WHERE id=? AND version=?',JSON.stringify(clean(s)),Date.now(),j.id,r.version).run()).meta.changes){await q('DELETE FROM site WHERE k=?','do|'+tok).run();return page(`<h1>היעד אושר</h1><p>${name}: ${n}</p>`);}}return done();}
// פתיחת הקישור לא עושה כלום, כי יש תוכנות מייל שפותחות קישורים לבד. רק הלחיצה בדף
// אישור הוראות הקבע. שולח מיד את האישורים הראשונים, ומה שלא הספיק ייצא בבוקר הבא
export async function sendReceipts(env,site,id,k){const box=await mailBox(env);if(!box.level||restDay(isoDay()))return 0;const q=(s,...a)=>env.DB.prepare(s).bind(...a),f=await q('SELECT id,creator,updated,data FROM funds WHERE id=?',id).first();if(!f)return 0;
  await q('UPDATE members SET mtok=lower(hex(randomblob(16))) WHERE fund=? AND mtok IS NULL',id).run();const L=(await q('SELECT m.ukey,m.email,m.manager,m.participant,m.amounts,m.total,m.mail,m.moff,m.mtok,u.name FROM members m LEFT JOIN users u ON u.ukey=m.ukey WHERE m.fund=?',id).all()).results,s=JSON.parse(f.data);s.mails={...s.mails,on:true};
  const due=dueMails({id:f.id,creator:f.creator,updated:f.updated,state:s},L).filter(x=>x.kind==='receipt').slice(0,Math.max(0,Math.min(12,await left(env)))),over=await overTpl(env);let n=0;
  for(const x of due){const c=await q('INSERT OR IGNORE INTO mails(id,fund,day,ts,ok,tries) VALUES(?,?,?,?,2,1)',x.id,x.fund,isoDay(),Date.now()).run();if(!c.meta.changes)continue;const r=await relay(box,mailOf(toneIt(x,over),site));if(r.ok){n++;await q('UPDATE mails SET ok=1 WHERE id=?',x.id).run();}else{if(r.retry)await q('UPDATE mails SET ok=0 WHERE id=?',x.id).run();if(r.stop)break;}}return n;}
export async function applyOrders(env,id,k,ok,mail){const q=(s,...a)=>env.DB.prepare(s).bind(...a);for(let i=0;i<6;i++){const r=await q("SELECT data,version FROM funds WHERE id=? AND status='active'",id).first();if(!r)throw Error('הקופה לא נמצאה.');const s=clean(JSON.parse(r.data));if(s.todo.ord===k)return{s,again:true};const d=confirmOrders(s,k,ok,mail);
  await q('INSERT OR IGNORE INTO backups VALUES(?,?,?)',id,Date.now(),r.data).run();if((await q('UPDATE funds SET data=?,version=version+1,updated=? WHERE id=? AND version=?',JSON.stringify(d),Date.now(),id,r.version).run()).meta.changes)return{s:d};}throw Error('יש עומס, נסה שוב.');}
const nm=p=>[[p.husbandName,p.wifeName].filter(Boolean).join(' ו'),p.familyName].filter(Boolean).join(' ')||p.name,sh=v=>v.toLocaleString('en-US')+' ₪';
async function orderPage(req,env,url,tok,j,ctx){const r=await env.DB.prepare("SELECT data FROM funds WHERE id=? AND status='active'").bind(j.id).first(),s=r&&clean(JSON.parse(r.data)),L=s?ordersOf(s,j.ord):[],mon=monthLabel(j.ord).split(' ')[0];if(!s||s.todo.ord===j.ord||!L.length)return page('<h1>כבר טופל</h1><p>אפשר לראות את ההפקדות באתר.</p>');
  if(req.method!=='POST')return page(`<h1>הוראות הקבע של ${mon} נכנסו?</h1><p>מורידים סימון ממי שההוראה שלו לא עברה.</p><form method="post">${L.map(x=>`<label class="c"><input type="checkbox" name="p" value="${esc(x.p.id)}" checked> <span>${esc(nm(x.p))}</span> <b>${sh(x.a)}</b></label>`).join('')}<label class="c"><input type="checkbox" name="mail" value="1" checked> <span>לשלוח לכולם אישור במייל</span></label><button>אישור</button></form>`);
  const f=new URLSearchParams((await req.text()).slice(0,8000)),mail=!!f.get('mail');try{await applyOrders(env,j.id,j.ord,f.getAll('p'),mail);}catch(e){return page(`<h1>לא הצלחנו לאשר</h1><p>${esc(e.message)}</p>`);}
  await env.DB.prepare('DELETE FROM site WHERE k=?').bind('do|'+tok).run();if(mail){const w=sendReceipts(env,url.origin,j.id,j.ord).catch(e=>console.error(e));ctx?ctx.waitUntil(w):await w;}return page(`<h1>אושר, תודה! 💛</h1><p>הוראות הקבע של ${mon} מאושרות בקופה.${mail?' אישור נשלח לכל מי שהפקיד.':''}</p>`);}
// זוג מבקש לעדכן את הוראת הקבע מתוך המייל. המנהל מאשר, וגם זה מתוך המייל
export async function upLink(box,site,tok){return{btn:'לעדכון הסכום',href:`${site}/up/${tok}-1-${await sign(box,tok,'up')}`};}
export async function upPage(req,env,url,path){const m=/^([0-9a-f]{32})-1-([0-9a-f]{24})$/.exec(path),old=()=>page('<h1>הקישור כבר לא פעיל</h1>'),box=await mailBox(env);if(!m||!box.key||m[2]!==await sign(box,m[1],'up'))return old();const q=(s,...a)=>env.DB.prepare(s).bind(...a);
  const r=await q("SELECT f.id,f.creator,f.data,m.participant FROM members m JOIN funds f ON f.id=m.fund WHERE m.mtok=? AND f.status='active'",m[1]).first(),s=r&&clean(JSON.parse(r.data)),p=s?.participants.find(x=>x.id===r.participant);if(!p)return old();const now=usual(s,p.id);
  if(req.method!=='POST')return page(`<h1>כמה תרצו להפקיד בכל חודש?</h1>${now?`<p>היום: ${sh(now)}</p>`:''}<form method="post"><label>סכום חודשי בשקלים<input name="a" type="number" inputmode="numeric" min="1" max="1000000" required value="${now||''}"></label><button>שליחה למנהל הקופה</button></form><p>את ההוראה עצמה משנים מול הגמ״ח או הבנק.</p>`);
  const a=Math.round(Number(new URLSearchParams((await req.text()).slice(0,200)).get('a')));if(!(a>0&&a<=1e6))return page('<h1>הסכום לא תקין</h1>');if(a===p.fixedMonthly)return page('<h1>זה כבר הסכום שלכם</h1>');
  const day=isoDay();if(restDay(day)||await left(env)<1)return page('<h1>אי אפשר לשלוח עכשיו</h1><p>אפשר לנסות שוב מחר.</p>');if(!(await q('INSERT OR IGNORE INTO mails(id,fund,day,ts,ok,tries) VALUES(?,?,?,?,1,1)',`up|${r.id}|${p.id}|${day}`,r.id,day,Date.now()).run()).meta.changes)return page('<h1>כבר שלחתם בקשה היום</h1><p>המנהל יקבל אותה במייל.</p>');
  const L=(await q('SELECT email,ukey FROM members WHERE fund=? AND manager=1 AND moff=0',r.id).all()).results,b=L.find(x=>x.email===s.mails.boss)||L.find(x=>x.ukey===r.creator)||L[0];if(!b)return old();const t=await newDo(env,{id:r.id,p:p.id,fix:a});
  const z=await relay(box,mailOf({kind:'note',subj:'בקשה לעדכן הוראת קבע',own:`${nm(p)} מבקשים לעדכן את הסכום החודשי${now?' מ-'+sh(now):''} ל-${sh(a)}.`,to:b.email,fundName:s.fundName,btn:'לאישור בלחיצה',href:`${url.origin}/do/${t}`},url.origin));return page(z.ok?'<h1>הבקשה נשלחה, תודה! 💛</h1><p>מנהל הקופה יאשר, והסכום יתעדכן.</p>':'<h1>הבקשה לא נשלחה</h1><p>אפשר לנסות שוב מחר.</p>');}
async function fixPage(req,env,tok,j){const q=(s,...a)=>env.DB.prepare(s).bind(...a);for(let i=0;i<5;i++){const r=await q("SELECT data,version FROM funds WHERE id=? AND status='active'",j.id).first(),s=r&&clean(JSON.parse(r.data)),p=s?.participants.find(x=>x.id===j.p);if(!p||p.fixedMonthly===j.fix)return page('<h1>הבקשה כבר טופלה</h1>');
    if(req.method!=='POST')return page(`<h1>לעדכן את הסכום החודשי?</h1><p>${esc(nm(p))}: ${sh(j.fix)}${p.fixedMonthly?' במקום '+sh(p.fixedMonthly):''}</p><form method="post"><button>אישור</button></form>`);
    p.fixedMonthly=j.fix;s.changelog.unshift({id:'c'+Date.now()+'fx',ts:Date.now(),msg:`אושר מהמייל: סכום חודשי של ${p.name} ${j.fix}`,date:new Date().toLocaleString('he-IL',{timeZone:'Asia/Jerusalem'})});if((await q('UPDATE funds SET data=?,version=version+1,updated=? WHERE id=? AND version=?',JSON.stringify(clean(s)),Date.now(),j.id,r.version).run()).meta.changes){await q('DELETE FROM site WHERE k=?','do|'+tok).run();return page(`<h1>עודכן</h1><p>${esc(nm(p))}: ${sh(j.fix)} בחודש.</p>`);}}return page('<h1>יש עומס, אפשר לנסות שוב</h1>');}
export async function doPage(req,env,url,tok,ctx){const bad=()=>page('<h1>הקישור כבר לא פעיל</h1><p>אולי הבקשה כבר טופלה. אפשר לראות את כל הקופות בניהול הכללי.</p>'),q=(s,...a)=>env.DB.prepare(s).bind(...a);
  const v=/^[0-9a-f]{48}$/.test(tok)&&await siteGet(env,'do|'+tok);let j;try{j=JSON.parse(v);}catch{}if(!j||j.till<Date.now())return bad();if(j.ord)return orderPage(req,env,url,tok,j,ctx);if(j.fix)return fixPage(req,env,tok,j);if(j.p)return raisePage(req,env,tok,j);const f=await q('SELECT name,status,creator FROM funds WHERE id=?',j.id).first();if(!f||f.status!=='pending')return bad();
  if(req.method!=='POST')return page(`<h1>לאשר את הקופה?</h1><p>"${esc(f.name)}"</p><form method="post"><button>אישור</button></form>`);
  await env.DB.batch([q("UPDATE funds SET status='active' WHERE id=? AND status='pending'",j.id),q('DELETE FROM site WHERE k=?','do|'+tok)]);await sysMail(env,await mailBox(env),url.origin,'ok',f,j.id).catch(e=>console.error(e));
  return page(`<h1>הקופה אושרה</h1><p>"${esc(f.name)}" פתוחה, והמשפחה יכולה להתחיל.</p>`);}

// קוד כניסה לאפליקציה, למי שאין לו שירותי Google בטלפון. מחזיר הודעת שגיאה, או '' כשנשלח
export async function codeMail(env,box,site,to,code){if(!box.level||box.level===1&&to!==String(env.OWNER||'').toLowerCase())return'הכניסה עם קוד עוד לא פתוחה.';if(restDay(isoDay()))return'בשבת ובחג האתר לא שולח מיילים.';if(await left(env)<1)return'הגענו למספר המיילים שאפשר לשלוח היום. אפשר לנסות מחר.';
  const r=await relay(box,mailOf({kind:'note',subj:`קוד הכניסה שלך: ${code}`,own:`קוד הכניסה לאפליקציה: ${code}\nהקוד טוב ל-10 דקות.\nלא ביקשת קוד? אפשר להתעלם מהמייל הזה.`,to,btn:'לאתר'},site));if(!r.ok)return'המייל לא נשלח. נסה שוב בעוד כמה דקות.';await log(env,'code');return'';}

// האפליקציה עצמה פתחה את קישור ההורדה: מורידים דרכה, בלי דפדפן
export const appPage=()=>page(`<h1>עדכון האפליקציה</h1><p>הגרסה החדשה נשמרת בתיקיית ההורדות. אחר כך פותחים את "קבצים" בטלפון, נכנסים להורדות, ולוחצים על TogetherToJoy.apk.</p><button id="b">הורדת הגרסה החדשה</button><script>document.getElementById('b').onclick=async e=>{const b=e.target;b.disabled=true;b.textContent='מוריד…';try{const r=await fetch('?f=1'),f=new FileReader();if(!r.ok)throw 0;f.onload=()=>{TTJ.save('TogetherToJoy.apk',f.result.split(',')[1]);b.textContent='ירד. עכשיו פותחים את הקובץ';};f.readAsDataURL(await r.blob());}catch(x){b.disabled=false;b.textContent='לא ירד. לנסות שוב';}}</script>`);
