import {PRIVACY} from './privacy.js';
import {codeMail,mailBox,relay,runMails,offPage,doPage,depPage,depLink,upPage,upLink,overTpl,toneIt,applyOrders,sendReceipts,tellRaise,tellBoss,siteGet,sysMail,restDay,DAILY} from './post.js';
import {mailOf,senderName,tCtx} from './mailtext.js';
import {TPL,cleanTpl,fillT} from './texts.js';
import {APPN,clean,view,deposit,raise,autoFill,reached,curLabel,isoDay,txt,EMOJI,usual,monthKey,weekD,showD} from './shared.js';
const DAY=864e5,SEND=10;
class E extends Error{constructor(s,m){super(m);this.status=s;}}
const json=(o,s=200,h={})=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...h}});
const rnd=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>b.toString(16).padStart(2,'0')).join('');
const sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
const cookie=(r,k)=>(r.headers.get('cookie')||'').split(/;\s*/).find(c=>c.startsWith(k+'='))?.slice(k.length+1)||'';
const setC=(k,v,age)=>`${k}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
// לג'ימייל נקודות בכתובת לא משנות, אז מתעלמים מהן בהשוואה
const ukey=e=>{e=String(e||'').trim().toLowerCase();if(!/^[^\s@<>"'`&\\]{1,64}@[a-z0-9.-]+\.[a-z]{2,}$/.test(e))return'';let[a,d]=e.split('@');if(d==='googlemail.com')d='gmail.com';if(d==='gmail.com')a=a.split('+')[0].replace(/\./g,'');return a+'@'+d;};
const b64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
let keys={at:0,list:[]};
async function google(tok,nonce,env){
  const p=String(tok).split('.');if(p.length!==3)throw new E(401,'הכניסה נכשלה, נסה שוב.');
  let h,c;try{h=JSON.parse(new TextDecoder().decode(b64(p[0])));c=JSON.parse(new TextDecoder().decode(b64(p[1])));}catch{throw new E(401,'הכניסה נכשלה, נסה שוב.');}
  let k=keys.list.find(x=>x.kid===h.kid);
  if((!k&&Date.now()-keys.at>6e4)||Date.now()-keys.at>36e5){const r=await fetch(env.JWKS_URL||'https://www.googleapis.com/oauth2/v3/certs');if(r.ok)keys={at:Date.now(),list:(await r.json()).keys};k=keys.list.find(x=>x.kid===h.kid);}
  if(!k||h.alg!=='RS256')throw new E(401,'הכניסה נכשלה, נסה שוב.');
  const key=await crypto.subtle.importKey('jwk',{kty:k.kty,n:k.n,e:k.e},{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  const ok=await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,b64(p[2]),new TextEncoder().encode(p[0]+'.'+p[1]));
  const now=Date.now()/1000;
  if(!ok||c.aud!==env.GOOGLE_CLIENT_ID||!['https://accounts.google.com','accounts.google.com'].includes(c.iss)||c.exp<now-60||!nonce||c.nonce!==nonce||c.email_verified!==true)throw new E(401,'הכניסה נכשלה, נסה שוב.');
  return c;}
const empty=(name)=>clean({goal:50000,fundName:name});
async function api(req,env,url,ctx){
  const db=env.DB,q=(s,...a)=>db.prepare(s).bind(...a),M=req.method,P=url.pathname.slice(5).split('/').filter(Boolean);
  if(M!=='GET'){if(req.headers.get('origin')!==url.origin)throw new E(403,'בקשה לא מוכרת.');if(+(req.headers.get('content-length')||0)>1e6)throw new E(413,'יותר מדי נתונים.');}
  const body=M==='GET'?{}:await req.json().catch(()=>({}))||{};
  const into=async(mail,name,days)=>{const k=ukey(mail);if(!k)throw new E(401,'הכתובת לא נתמכת.');const now=Date.now(),t=rnd(32);
    await db.batch([q("INSERT INTO users(ukey,email,name,created,seen) VALUES(?,?,?,?,?) ON CONFLICT(ukey) DO UPDATE SET email=excluded.email,name=CASE WHEN excluded.name='' THEN name ELSE excluded.name END,seen=excluded.seen",k,mail.toLowerCase(),txt(name||''),now,now),q('INSERT INTO sessions VALUES(?,?,?)',await sha(t),k,now+days*DAY),q('DELETE FROM sessions WHERE expires<?',now)]);
    const h=new Headers({'content-type':'application/json'});h.append('set-cookie',setC('ttj_s',t,days*86400));h.append('set-cookie',setC('ttj_n','',0));h.append('set-cookie',setC('ttj_c','',0));return new Response('{"ok":true}',{headers:h});};
  if(P[0]==='start'&&M==='POST'){if(!env.GOOGLE_CLIENT_ID)return json({clientId:''});const n=rnd(16);return json({clientId:env.GOOGLE_CLIENT_ID,nonce:n},200,{'set-cookie':setC('ttj_n',n,600)});}
  if(P[0]==='login'&&M==='POST'){
    const c=await google(body.token,cookie(req,'ttj_n'),env);return into(c.email,c.name,30);}
  // כניסה עם קוד למייל, לאפליקציה. הקוד קשור למכשיר שביקש אותו, טוב ל-10 דקות ולחמישה ניסיונות
  if(P[0]==='code'&&M==='POST'){const now=Date.now();
    if(!P[1]){const k=ukey(body.email),e=String(body.email||'').trim().toLowerCase();if(!k)throw new E(400,'כתובת המייל לא תקינה.');await q("DELETE FROM site WHERE k LIKE 'code|%' AND json_extract(v,'$.at')<?",now-864e5).run();
      const ip=await sha('ip|'+(req.headers.get('cf-connecting-ip')||'')),c=await q("SELECT COUNT(*) d,SUM(json_extract(v,'$.u')=? AND json_extract(v,'$.at')>?) u,SUM(json_extract(v,'$.ip')=? AND json_extract(v,'$.at')>?) i FROM site WHERE k LIKE 'code|%'",k,now-36e5,ip,now-36e5).first();
      if((c.u||0)>=4||(c.i||0)>=10)throw new E(429,'נשלחו כבר כמה קודים. אפשר לנסות שוב בעוד שעה.');if(c.d>=40)throw new E(429,'נשלחו היום יותר מדי קודים. אפשר לנסות מחר.');
      const n=rnd(16),code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1e6).padStart(6,'0'),id='code|'+await sha(n);await q('INSERT INTO site(k,v) VALUES(?,?)',id,JSON.stringify({u:k,e,ip,at:now,n:0,h:await sha(n+code)})).run();
      const bad=await codeMail(env,await mailBox(env),url.origin,e,code);if(bad)throw new E(502,bad);return json({ok:true},200,{'set-cookie':setC('ttj_c',n,600)});}
    const n=cookie(req,'ttj_c'),id='code|'+await sha(n),r=n&&await q("UPDATE site SET v=json_set(v,'$.n',json_extract(v,'$.n')+1) WHERE k=? AND json_extract(v,'$.n')<5 AND json_extract(v,'$.at')>? RETURNING v",id,now-6e5).first();
    if(!r)throw new E(400,'הקוד כבר לא בתוקף. אפשר לבקש קוד חדש.');const v=JSON.parse(r.v);if(await sha(n+String(body.code||'').replace(/\D/g,''))!==v.h)throw new E(400,'הקוד לא נכון.');
    // משאירים את הרשומה כדי שהמגבלה לשעה תישמר, אבל הקוד לא יעבוד שוב
    if(!(await q("UPDATE site SET v=json_set(v,'$.n',99) WHERE k=? AND json_extract(v,'$.n')<99",id).run()).meta.changes)throw new E(400,'הקוד כבר לא בתוקף. אפשר לבקש קוד חדש.');return into(v.e,'',180);}
  const tok=cookie(req,'ttj_s'),sid=tok?await sha(tok):'';
  const u=sid&&await q('SELECT u.*,s.expires sx FROM sessions s JOIN users u ON u.ukey=s.ukey WHERE s.id=? AND s.expires>?',sid,Date.now()).first();
  if(P[0]==='logout'&&M==='POST'){if(sid)await q('DELETE FROM sessions WHERE id=?',sid).run();return json({ok:true},200,{'set-cookie':setC('ttj_s','',0)});}
  if(!u)throw new E(401,'צריך להיכנס.');
  const owner=u.ukey===ukey(env.OWNER),box=await mailBox(env),mails=box.level>(owner?0:1);
  const allow=async()=>{try{return JSON.parse(await siteGet(env,'allow')||'[]');}catch{return[];}},freeOpen=async()=>owner||await siteGet(env,'open')==='1'||(await allow()).includes(u.ukey);
  // באפליקציה הכניסה מתחדשת בכל פתיחה, עד שלוחצים יציאה
  const app=/TogetherToJoyApp/.test(req.headers.get('user-agent')||''),more={};if(P[0]==='me'&&app&&u.sx<Date.now()+179*DAY){await q('UPDATE sessions SET expires=? WHERE id=?',Date.now()+180*DAY,sid).run();more['set-cookie']=setC('ttj_s',tok,180*86400);}
  if(P[0]==='me'&&M==='GET'){const f=await q('SELECT f.id,f.name,f.status,m.manager FROM members m JOIN funds f ON f.id=m.fund WHERE m.ukey=? ORDER BY f.created',u.ukey).all();return json({email:u.email,name:u.name,owner,...(mails?{mails:true}:{}),...(await freeOpen()?{free:true}:{}),profile:JSON.parse(u.profile||'{}'),funds:f.results},200,more);}
  if(P[0]==='texts'&&M==='GET')return json(await overTpl(env));
  if(P[0]==='profile'&&M==='PUT'){const o={};for(const k of['husbandName','wifeName','familyName','phone1','phone2'])o[k]=txt(body[k],40);o.note=txt(body.note,500,true);o.emoji=EMOJI.includes(body.emoji)?body.emoji:'';await q('UPDATE users SET profile=? WHERE ukey=?',JSON.stringify(o),u.ukey).run();return json({ok:true});}
  if(P[0]==='funds'&&M==='POST'){
    const name=txt(body.name).trim();if(!name)throw new E(400,'צריך שם לקופה.');
    if(!owner&&(await q("SELECT COUNT(*) n FROM funds WHERE creator=?",u.ukey).first()).n>=3)throw new E(400,'אפשר לפתוח עד 3 קופות.');
    const id=rnd(8),now=Date.now(),st=await freeOpen()?'active':'pending';
    await db.batch([q('INSERT INTO funds(id,name,status,creator,data,created,updated) VALUES(?,?,?,?,?,?,?)',id,name,st,u.ukey,JSON.stringify(empty(name)),now,now),q('INSERT INTO members(fund,ukey,email,manager,participant,amounts,names) VALUES(?,?,?,1,NULL,1,1)',id,u.ukey,u.email)]);if(!owner&&box.level)ctx?.waitUntil(tellBoss(env,box,url.origin,{id,name,st,who:u.name||u.email,mail:u.email}).catch(e=>console.error(e)));return json({id,status:st});}
  // שולח מנה קטנה, ושומר על המכסה היומית המשותפת לכל האתר. cap: כמה הודעות מותר ביום לאותה קופה
  const post=async(L,fund,cap)=>{const day=isoDay();if(!L.length)throw new E(400,'לא נבחרה אף כתובת שאפשר לשלוח אליה.');if(restDay(day))throw new E(400,'בשבת ובחג לא נשלחים מיילים.');
    const c=await q("SELECT COUNT(*) n,SUM(fund=? AND id LIKE 'send|%') f FROM mails WHERE day=? AND ok>0",fund,day).first(),room=Math.max(0,Math.min(DAILY-c.n,cap-(c.f||0)));if(L.length>room)throw new E(400,room?`היום אפשר לשלוח עוד ${room} מיילים.`:'הגענו למספר המיילים שאפשר לשלוח היום. אפשר להמשיך מחר.');
    const ids=L.map(()=>`send|${fund}|${rnd(8)}`);await db.batch(ids.map(i=>q('INSERT INTO mails(id,fund,day,ts,ok,tries) VALUES(?,?,?,?,2,1)',i,fund,day,Date.now())));
    const bad=[];let stop=false;for(let i=0;i<L.length;i++){const r=stop?{ok:false,retry:true}:await relay(box,mailOf(L[i],url.origin));if(!r.ok){bad.push(i);if(r.stop)stop=true;if(!r.retry)ids[i]='';}}
    const free=bad.map(i=>ids[i]).filter(Boolean);if(free.length)await db.batch(free.map(i=>q('UPDATE mails SET ok=0 WHERE id=?',i)));
    if(bad.length===L.length)throw new E(502,'המייל לא נשלח. נסה שוב בעוד כמה דקות.');return{sent:L.length-bad.length,failed:bad.map(i=>L[i].to),left:room-L.length+free.length};};
  if(P[0]==='admin'){
    if(!owner)throw new E(403,'רק למנהל הכללי.');
    // חיבור תיבת המייל: האתר יוצר מפתח, מוסר אותו לסקריפט פעם אחת, ושומר אותו רק אצלו
    if(P[1]==='mail'&&M==='POST'){const set=(k,v)=>q('INSERT INTO site(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v',k,v);
      if('url'in body){const u=String(body.url).trim();if(!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]{20,200}\/exec$/.test(u)&&!(env.JWKS_URL&&u.startsWith('http://localhost:')))throw new E(400,'זאת לא הכתובת הנכונה. היא מתחילה ב-script.google.com ומסתיימת ב-exec.');
        const key=box.url===u&&box.key?box.key:rnd(32),r=await relay({url:u},{setup:key});
        if(!r.ok)throw new E(400,r.error==='taken'?'הסקריפט הזה כבר מחובר. צריך לפתוח בו פרויקט חדש, להדביק את הקוד ולפרוס שוב.':'לא הצלחתי להתחבר לתיבה. כדאי לבדוק שבפריסה נבחר "למי יש גישה: כל אחד".');
        await db.batch([set('mail_url',u),set('mail_key',key),set('mail_live','0')]);return json({mail:1,left:r.left});}
      if('live'in body){if(!box.level)throw new E(400,'קודם מחברים את התיבה.');await set('mail_live',body.live?'1':'0').run();return json({mail:body.live?2:1});}
      if(body.test){if(!box.level)throw new E(400,'קודם מחברים את התיבה.');const r=await relay(box,mailOf({kind:'remind',test:1,to:u.email,month:curLabel().split(' ')[0]},url.origin));if(!r.ok)throw new E(502,'המייל לא נשלח. נסה שוב בעוד כמה דקות.');return json({ok:true});}}
    // ההסבר על האתר, לכל כתובת. רק המנהל הכללי, ובלי הכתובת הפרטית שלו
    if(P[1]==='about'&&M==='POST'){if(!box.level)throw new E(400,'קודם מחברים את התיבה.');const own=txt(body.body,6000,true).trim(),subj=txt(body.subject,150).trim();if(!own||!subj)throw new E(400,'צריך לכתוב נושא והודעה.');
      const to=body.test?[u.email]:[...new Map((Array.isArray(body.to)?body.to:[]).slice(0,SEND).map(e=>[ukey(e),String(e).trim().toLowerCase()])).entries()].filter(x=>x[0]).map(x=>x[1]);return json(await post(to.map(e=>({kind:'about',own,subj,to:e})),'',60));}
    if(M==='GET'){const r=await q("SELECT f.id,f.name,f.status,f.created,f.updated,(SELECT COUNT(*) FROM members m WHERE m.fund=f.id) users,(SELECT COUNT(*) FROM members m JOIN users z ON z.ukey=m.ukey WHERE m.fund=f.id) came,json_array_length(f.data,'$.participants') parts,json_array_length(f.data,'$.history') months,json_extract(f.data,'$.wedding.date') wed,json_extract(f.data,'$.mails.on') mon,(SELECT MAX(last) FROM visits v WHERE v.fund=f.id) last,(SELECT m.email FROM visits v JOIN members m ON m.fund=v.fund AND m.ukey=v.ukey WHERE v.fund=f.id ORDER BY v.last DESC LIMIT 1) lastBy,(SELECT SUM(n) FROM visits v WHERE v.fund=f.id) n,(SELECT SUM(mins) FROM visits v WHERE v.fund=f.id) mins,(SELECT COUNT(DISTINCT ukey) FROM visits v WHERE v.fund=f.id AND last>"+(Date.now()-7*DAY)+") week,(SELECT COUNT(DISTINCT ukey) FROM visits v WHERE v.fund=f.id AND app=1) app,(SELECT GROUP_CONCAT(m.email,', ') FROM members m WHERE m.fund=f.id AND m.manager=1) managers FROM funds f ORDER BY f.status='pending' DESC,f.created DESC").all();return json({funds:r.results,mail:box.level,open:await siteGet(env,'open')==='1',allow:await allow()});}
    if(P[1]==='texts'&&M==='PUT'){const v=cleanTpl(body.tpl,txt);await q('INSERT INTO site(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v','tpl',JSON.stringify(v)).run();return json(v);}
    // מי יכול לפתוח קופה בלי לחכות: כולם, או כתובות שאושרו מראש
    if(P[1]==='allow'&&M==='POST'){const put=(k,v)=>q('INSERT INTO site(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v',k,v).run();if('open'in body)await put('open',body.open?'1':'0');
      else{const L=new Set(await allow());(Array.isArray(body.add)?body.add:[]).slice(0,100).map(ukey).filter(Boolean).forEach(x=>L.add(x));if(body.remove)L.delete(ukey(body.remove));if(L.size>500)throw new E(400,'יש יותר מדי כתובות.');await put('allow',JSON.stringify([...L]));}return json({open:await siteGet(env,'open')==='1',allow:await allow()});}
    if(M==='POST'){if(!['active','blocked'].includes(body.status))throw new E(400,'פעולה לא מוכרת.');const was=await q('SELECT status,name,creator FROM funds WHERE id=?',String(body.id)).first();await q('UPDATE funds SET status=? WHERE id=?',body.status,String(body.id)).run();if(was?.status==='pending'&&body.status==='active')ctx?.waitUntil(sysMail(env,box,url.origin,'ok',was,String(body.id)).catch(e=>console.error(e)));return json({ok:true});}
    if(M==='DELETE'){const i=String(body.id);await db.batch(['backups','members','mails'].map(t=>q(`DELETE FROM ${t} WHERE fund=?`,i)).concat(q('DELETE FROM funds WHERE id=?',i),q('DELETE FROM visits WHERE fund=?',i)));return json({ok:true});}}
  if(P[0]==='fund'&&P[1]){
    const id=P[1],row=await q('SELECT f.*,m.manager,m.participant,m.amounts,m.names,m.total,m.cheer,m.moff FROM members m JOIN funds f ON f.id=m.fund WHERE m.fund=? AND m.ukey=?',id,u.ukey).first();
    if(!row)throw new E(404,'הקופה לא נמצאה.');if(row.status!=='active')throw new E(403,row.status==='pending'?'הקופה ממתינה לאישור המנהל הכללי.':'הקופה חסומה. פנה למנהל הכללי.');
    const me={email:u.ukey,manager:!!row.manager,participant:row.participant,amounts:!!row.amounts,names:!!row.names,total:!!(row.manager||row.amounts||row.total)},pub=(d,v)=>json({data:view(d,me),version:v,me:{...me,email:u.email,...(mails&&d.mails.on?{mailOff:!!row.moff}:{})},cheer:reached(d)&&!row.cheer});
    // ירדו מתחת ליעד, או שהתחילו לחסוך לחתונה הבאה: החגיגה תחכה שוב לכולם
    const again=async(o,d)=>{if(reached(clean(JSON.parse(o)))&&!reached(d))await q('UPDATE members SET cheer=0 WHERE fund=?',id).run();};
    const boss=()=>{if(!me.manager)throw new E(403,'רק מנהל המשפחה יכול לעשות את זה.');};
    const save=(d,v)=>q('UPDATE funds SET data=?,name=?,version=version+1,updated=? WHERE id=? AND version=?',JSON.stringify(d),d.fundName||row.name,Date.now(),id,v);
    const keep=async()=>{const l=await q('SELECT MAX(ts) t FROM backups WHERE fund=?',id).first();if(!l.t||Date.now()-l.t>6e5)await db.batch([q('INSERT OR IGNORE INTO backups VALUES(?,?,?)',id,Date.now(),row.data),q('DELETE FROM backups WHERE fund=? AND ts NOT IN(SELECT ts FROM backups WHERE fund=? ORDER BY ts DESC LIMIT 40)',id,id)]);};
    if(!P[2]&&M==='GET')ctx?.waitUntil(seenNow(q,id,u.ukey,app).catch(e=>console.error(e)));
    if(!P[2]&&M==='GET'){const cur=clean(JSON.parse(row.data));if(autoFill(cur)){await keep();if((await save(cur,row.version).run()).meta.changes){row.data=JSON.stringify(cur);row.version++;}else{const f=await q('SELECT data,version FROM funds WHERE id=?',id).first();row.data=f.data;row.version=f.version;}}
      const same=url.searchParams.get('v');const sig=`${row.version}.${+me.manager}${+me.amounts}${+me.names}${+me.total}.${me.participant||''}`;if(same===sig)return json({same:true});const r=await pub(clean(JSON.parse(row.data)),row.version).json();return json({...r,sig});}
    if(!P[2]&&M==='PUT'){boss();if(row.version!==body.version)return json({error:'conflict',data:clean(JSON.parse(row.data)),version:row.version},409);const d=clean(body.data),pre=clean(JSON.parse(row.data));if(d.wedding.active&&!pre.wedding.active&&pre.participants.length)d.wedding.since=isoDay();else if(d.wedding.active)d.wedding.since=pre.wedding.active?pre.wedding.since:'';else d.wedding.since='';await keep();const r=await save(d,row.version).run();if(!r.meta.changes){const f=await q('SELECT data,version FROM funds WHERE id=?',id).first();return json({error:'conflict',data:clean(JSON.parse(f.data)),version:f.version},409);}await again(row.data,d);return json({ok:true,version:row.version+1,cheer:reached(d)&&!row.cheer});}
    if(P[2]==='cheer'&&M==='POST'){if(reached(clean(JSON.parse(row.data))))await q('UPDATE members SET cheer=1 WHERE fund=? AND ukey=?',id,u.ukey).run();return json({ok:true});}
    const myName=d=>{const p=d.participants.find(x=>x.id===me.participant);return[p?.husbandName,p?.familyName].filter(Boolean).join(' ')||p?.name||u.name;};
    // הודעה שהמנהל כתב, מהתיבה של האתר. רק לכתובות שרשומות בקופה, ולא למי שביקש להפסיק
    if(P[2]==='send'&&M==='POST'){boss();if(!mails)throw new E(404,'לא נמצא.');const d=clean(JSON.parse(row.data)),kind=body.kind==='update'||Object.hasOwn(TPL,String(body.kind))?body.kind:'free',text=txt(body.body,4000,true).trim(),subj=txt(body.subject,150).trim();
      if(!text||!subj)throw new E(400,'צריך לכתוב נושא והודעה.');await q('UPDATE members SET mtok=lower(hex(randomblob(16))) WHERE fund=? AND mtok IS NULL',id).run();
      const all=(await q('SELECT ukey,email,participant,moff,mtok,manager,amounts,total FROM members WHERE fund=?',id).all()).results,want=new Set((Array.isArray(body.to)?body.to:[]).slice(0,SEND).map(ukey)),to=body.test?all.filter(m=>m.ukey===u.ukey):all.filter(m=>want.has(m.ukey)&&!m.moff);
      const by=['boss','name','fund','fundsite','site','heb','long','own'].includes(body.by)?body.by:d.mails.by,from=senderName(by,myName(d),d.fundName||row.name,txt(body.byText,40).trim()||d.mails.byText),btn={remind:'לעדכון ההפקדה',invite:'כניסה לאתר'}[kind];
      const sum0=d.history.reduce((a,h)=>a+Object.values(h.vals).reduce((x,y)=>x+y,0),d.carry),k0=monthKey(curLabel()),has=d.history.find(h=>monthKey(h.label)===k0);return json(await post(await Promise.all(to.map(async m=>{const p=d.participants.find(p=>p.id===m.participant),sees=m.manager||m.amounts||m.total,c=tCtx({who:p?[p.husbandName,p.wifeName].filter(Boolean).join(' ו')||p.name:'',amt:p?(['receipt','thank1'].includes(kind)&&has?.vals[p.id])||usual(d,p.id):0,month:curLabel().split(' ')[0],fundName:d.fundName||row.name,ev:d.wedding.name,dt:d.wedding.active&&d.wedding.date?`${weekD(d.wedding.date)}, ${showD(d.wedding.date,d.dates)}`:'',sum:sees?sum0:-1,goal:sees?d.goal:0});return{kind:TPL[kind]?.g==='mkt'?'about':'note',subj:fillT(subj,c)||d.fundName||'TogetherToJoy',btn,own:fillT(text,c),to:m.email,fund:id,from,tok:body.test?'':m.mtok,test:body.test?1:0,fundName:d.fundName||row.name,who:p?[p.husbandName,p.wifeName].filter(Boolean).join(' ו')||p.name:'',...(d.mails.reply?{replyTo:u.email}:{}),...(kind==='remind'&&p&&!p.locked&&!(has?.vals[p.id]>0)&&!has?.locked?await depLink(box,url.origin,m.mtok,k0,usual(d,p.id)):{}),...(kind==='up'&&p?await upLink(box,url.origin,m.mtok):{})};})),id,40));}
    // המנהל מאשר שהוראות הקבע נכנסו, וכולם מקבלים אישור
    if(P[2]==='orders'&&M==='POST'){boss();const k=monthKey(curLabel());let r;try{r=await applyOrders(env,id,k,(Array.isArray(body.ok)?body.ok:[]).map(String),!!body.mail&&mails);}catch(e){throw new E(400,e.message);}if(body.mail&&mails&&!r.again)ctx?.waitUntil(sendReceipts(env,url.origin,id,k).catch(e=>console.error(e)));const f=await q('SELECT data,version FROM funds WHERE id=?',id).first();return pub(clean(JSON.parse(f.data)),f.version);}
    if(P[2]==='mailoff'&&M==='POST'){await q('UPDATE members SET moff=? WHERE fund=? AND ukey=?',body.off?1:0,id,u.ukey).run();return json({ok:true});}
    if(P[2]==='mailtest'&&M==='POST'){boss();if(!mails)throw new E(404,'לא נמצא.');const day=isoDay(),d=clean(JSON.parse(row.data)),n=(await q("SELECT COUNT(*) n FROM mails WHERE fund=? AND day=? AND id LIKE 'test|%'",id,day).first()).n;if(n>=5)throw new E(400,'נשלחו כבר 5 מיילי ניסיון היום. אפשר שוב מחר.');
      const kind=['remind','mile','goal','engaged','near','thanks'].includes(body.kind)?body.kind:'remind',sum=d.history.reduce((a,h)=>a+Object.values(h.vals).reduce((x,y)=>x+y,0),d.carry);const t=`test|${id}|${Date.now()}`;await q('INSERT INTO mails(id,fund,day,ts,ok,tries) VALUES(?,?,?,?,2,1)',t,id,day,Date.now()).run();
      const p=d.participants.find(x=>x.id===me.participant),r=await relay(box,mailOf(toneIt({kind,tone:d.mails.tone,amt:p?usual(d,p.id):0,test:1,fund:id,k:'step',at:d.mails.points[0]||d.mails.step||10000,sum,goal:d.goal,ev:d.wedding.name,own:d.mails.own[kind],to:u.email,who:p?[p.husbandName,p.wifeName].filter(Boolean).join(' ו')||p.name:'',fundName:d.fundName||row.name,month:curLabel().split(' ')[0],...(d.mails.reply?{replyTo:u.email}:{}),from:senderName(d.mails.by,myName(d),d.fundName||row.name,d.mails.byText)},await overTpl(env)),url.origin));
      if(!r.ok)throw new E(502,'המייל לא נשלח. נסה שוב בעוד כמה דקות.');return json({ok:true});}
    if(P[2]==='mine'&&M==='POST'){
      await keep();for(let i=0;i<6;i++){const f=await q('SELECT data,version FROM funds WHERE id=?',id).first();let d=clean(JSON.parse(f.data));
        if('amount'in body){const a=Number(body.amount);if(!Number.isFinite(a)||a<0||a>1e6)throw new E(400,'הסכום לא תקין.');try{d=deposit(d,me.participant,'id'in body?{id:String(body.id),amount:a}:a,curLabel());}catch(e){throw new E(400,e.message);}}
        if('add'in body){const a=Number(body.add);if(!Number.isFinite(a)||a<=0||a>1e6)throw new E(400,'הסכום לא תקין.');try{d=deposit(d,me.participant,{add:a},curLabel());}catch(e){throw new E(400,e.message);}}
        if('target'in body){const a=Number(body.target);if(!Number.isFinite(a)||a<0||a>1e7)throw new E(400,'הסכום לא תקין.');try{d=raise(d,me.participant,a,me.manager);}catch(e){throw new E(400,e.message);}}
        if('emoji'in body){const p=d.participants.find(x=>x.id===me.participant);if(p)p.emoji=body.emoji;d=clean(d);}
        if((await save(d,f.version).run()).meta.changes){await again(f.data,d);if('target'in body&&!me.manager&&+body.target)ctx?.waitUntil(tellRaise(env,box,url.origin,row,d,me.participant).catch(e=>console.error(e)));return pub(d,f.version+1);}}
      throw new E(503,'יש עומס, נסה שוב.');}
    if(P[2]==='members'){boss();
      const list=async()=>json({members:(await q("SELECT m.email,m.manager,m.participant,m.amounts,m.names,m.mail,m.moff,m.total,u.seen,u.name FROM members m LEFT JOIN users u ON u.ukey=m.ukey WHERE m.fund=? ORDER BY m.manager DESC,m.email",id).all()).results});
      if(M==='GET')return list();
      const k=ukey(body.email);if(!k)throw new E(400,'כתובת המייל לא תקינה.');
      const cur=await q('SELECT * FROM members WHERE fund=? AND ukey=?',id,k).first();
      const last=async()=>{if(cur?.manager&&(await q('SELECT COUNT(*) n FROM members WHERE fund=? AND manager=1',id).first()).n<2)throw new E(400,'חייב להישאר לפחות מנהל אחד בקופה.');};
      if(M==='PUT'){const ps=clean(JSON.parse(row.data)).participants;const pid=ps.some(p=>p.id===body.participant)?body.participant:null,mg=body.manager?1:0,am=body.amounts?1:0;if(!mg)await last();if(!cur&&(await q('SELECT COUNT(*) n FROM members WHERE fund=?',id).first()).n>=150)throw new E(400,'יש יותר מדי משתמשים.');
        await q('INSERT INTO members(fund,ukey,email,manager,participant,amounts,names,mail,total) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(fund,ukey) DO UPDATE SET manager=excluded.manager,participant=excluded.participant,amounts=excluded.amounts,names=excluded.names,mail=excluded.mail,total=excluded.total',id,k,String(body.email).trim().toLowerCase(),mg,pid,am,am&&body.names?1:0,'mail'in body?(body.mail?1:0):cur?.mail??1,mg||am?1:'total'in body?(body.total?1:0):cur?.total??1).run();return list();}
      if(M==='DELETE'){await last();await q('DELETE FROM members WHERE fund=? AND ukey=?',id,k).run();return list();}}
    if(P[2]==='backups'&&M==='GET'){boss();if(P[3]){const b=await q('SELECT data FROM backups WHERE fund=? AND ts=?',id,+P[3]).first();if(!b)throw new E(404,'הגיבוי לא נמצא.');return json({data:clean(JSON.parse(b.data))});}return json({backups:(await q('SELECT ts FROM backups WHERE fund=? ORDER BY ts DESC',id).all()).results});}
  }
  throw new E(404,'לא נמצא.');}
const SEC={'x-content-type-options':'nosniff','x-frame-options':'DENY','referrer-policy':'same-origin','strict-transport-security':'max-age=31536000','content-security-policy':"default-src 'self';script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval';worker-src 'self';style-src 'self' 'unsafe-inline';img-src 'self' data:;font-src 'self' data:;connect-src 'self';frame-ancestors 'none';base-uri 'none';form-action 'self'",'x-robots-tag':'noindex'};
// כניסות וזמן שימוש, רק למסך של המנהל הכללי. כניסה חדשה נספרת אחרי חצי שעה בלי פעילות
async function seenNow(q,fund,uk,app){const now=Date.now();await q('INSERT INTO visits(fund,ukey,day,n,mins,last,app) VALUES(?1,?2,?3,(SELECT CASE WHEN MAX(last)>?4-1800000 THEN 0 ELSE 1 END FROM visits WHERE fund=?1 AND ukey=?2),0,?4,?5) ON CONFLICT(fund,ukey,day) DO UPDATE SET n=n+(?4-last>1800000),mins=mins+CASE WHEN ?4-last<180000 THEN CAST(ROUND((?4-last)/60000.0) AS INTEGER) ELSE 0 END,last=?4,app=MAX(app,?5) WHERE ?4-last>=55000',fund,uk,isoDay(),now,app?1:0).run();}
export default{async fetch(req,env,ctx){const url=new URL(req.url);let r;
  try{r=url.pathname.startsWith('/api/')?await api(req,env,url,ctx):url.pathname==='/privacy'?new Response(PRIVACY,{headers:{'content-type':'text/html; charset=utf-8'}}):url.pathname==='/app/TogetherToJoy.apk'&&/TogetherToJoyApp/.test(req.headers.get('user-agent')||'')&&!url.searchParams.has('f')?new Response(null,{status:302,headers:{location:'/'}}):url.pathname.startsWith('/up/')?await upPage(req,env,url,url.pathname.slice(4)):url.pathname.startsWith('/dep/')?await depPage(req,env,url.pathname.slice(5),url.searchParams):url.pathname.startsWith('/do/')?await doPage(req,env,url,url.pathname.slice(4),ctx):url.pathname.startsWith('/off/')?await offPage(req,env,url.pathname.slice(5)):await env.ASSETS.fetch(req);}
  catch(e){if(!e.status)console.error(e);r=json({error:e.status?e.message:'משהו השתבש, נסה שוב.'},e.status||500);}
  r=new Response(r.body,r);for(const k in SEC)r.headers.set(k,SEC[k]);
  // גופנים וספריות לא משתנים: נשמרים בטלפון, ולא נבדקים מחדש בכל כניסה
  if(url.pathname.startsWith('/fonts/')&&r.status===200)r.headers.set('cache-control','public, max-age=31536000, immutable');
  // תמיד הגרסה האחרונה: בלי עותק שמור, ועם מספר הגרסה בשם הקובץ
  if(url.pathname==='/app/TogetherToJoy.apk'){r.headers.set('cache-control','no-store');if(!/html/.test(r.headers.get('content-type')||''))r.headers.set('content-disposition',`attachment; filename="TogetherToJoy-${APPN}.apk"`);}
  return r;},
  async scheduled(ev,env){await runMails(env,new Date(ev.scheduledTime));}};
