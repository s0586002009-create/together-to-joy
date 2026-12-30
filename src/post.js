// ═══ מיילים אוטומטיים: מה צריך לצאת היום, איך המייל נראה, ושליחה דרך תיבת האתר ═══
import {clean,monthKey,curLabel,isoDay,autoFill,reached} from './shared.js';
const DAY=864e5,DAILY=90,BATCH=10;
// 0 כבוי ומוסתר, 1 רק המנהל הכללי רואה ובודק, 2 פעיל לכולם
export const mailLevel=env=>!env.MAIL_RELAY_URL||!env.MAIL_RELAY_KEY?0:env.MAIL_LIVE==='1'?2:env.MAIL_LIVE==='owner'?1:0;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const at=d=>Date.parse(d+'T12:00:00Z'),iso=t=>new Date(t).toISOString().slice(0,10);
const addM=(d,n)=>{const x=new Date(at(d)),k=x.getUTCDate();x.setUTCMonth(x.getUTCMonth()+n);if(x.getUTCDate()!==k)x.setUTCDate(0);return iso(x);};
// בשבת וביום טוב לא נשלח כלום. מה שלא יצא ייצא ביום שאחרי
const HOLY={Tishri:[1,2,10,15,22],Nisan:[15,21],Sivan:[6]};
export function restDay(d){const t=new Date(at(d));if(t.getUTCDay()===6)return true;const p=new Intl.DateTimeFormat('en-u-ca-hebrew',{timeZone:'UTC',day:'numeric',month:'long'}).formatToParts(t),g=k=>p.find(x=>x.type===k)?.value;return !!HOLY[g('month')]?.includes(+g('day'));}
// אותם תנאים כמו התזכורות במסך הבית של המנהל
function task(s,today){const t=s.todo,w=s.wedding;
  if(w.active&&w.date&&today>=iso(at(w.date)+7*DAY)&&today>=t.fin)return{k:'fin',due:t.fin||w.date,a:`${w.name||'החתונה'} כבר הייתה. מזל טוב!`,b:'אפשר לסגור את הקופה הזאת ולהתחיל לשמחה הבאה.'};
  if(t.couple&&today>=t.couple)return{k:'couple',due:t.couple,a:'לצרף את הזוג החדש?',b:`${t.coupleOf?'עבר זמן מאז '+t.coupleOf+'. ':''}אולי גם הם ירצו להיות שותפים.`};
  const k=monthKey(s.history[0]?.label);if(!t.every||k===null)return null;
  const d=addM(t.last||`20${String(Math.floor(k/12)).padStart(2,'0')}-${String(k%12+1).padStart(2,'0')}-01`,t.every),due=t.check>d?t.check:d;
  return today>=due?{k:'check',due,a:'כמה יש היום בגמ״ח?',b:'בדיקה קצרה, שמה שרשום באתר תואם למה שיש באמת.'}:null;}
// fund: {id,creator,updated,state}, members: שורות מהטבלה. מחזיר את מה שצריך לצאת היום, כל אחד עם מזהה שלא חוזר
export function dueMails(fund,members,now=new Date()){
  const s=clean(fund.state),M=s.mails,out=[],today=isoDay(now);if(!M.on)return out;autoFill(s,now);
  const get=members.filter(m=>m.mail&&!m.moff),lab=curLabel(now),k=monthKey(lab),h=s.history.find(x=>monthKey(x.label)===k),name=m=>s.participants.find(p=>p.id===m.participant)?.name||'';
  const bosses=members.filter(m=>m.manager),boss=bosses.find(m=>m.email===M.boss)||bosses.find(m=>m.ukey===fund.creator)||bosses[0];
  const bp=boss&&s.participants.find(p=>p.id===boss.participant),from=boss?[bp?.husbandName,bp?.familyName].filter(Boolean).join(' ')||bp?.name||boss.name||'':'';
  const add=(kind,m,id,o)=>out.push({id:[fund.id,m.ukey,id].join('|'),kind,to:m.email,ukey:m.ukey,fund:fund.id,tok:m.mtok,who:name(m),fundName:s.fundName,...(M.reply&&boss&&boss.ukey!==m.ukey&&kind!=='task'?{replyTo:boss.email,from}:{}),...o});
  if(M.remind&&+today.slice(8)>=s.reminderDay&&!h?.locked)for(const m of get){const p=s.participants.find(x=>x.id===m.participant);if(p&&!p.locked&&!(h?.vals[p.id]>0)&&!(p.auto&&p.autoLast<k))add('remind',m,'remind|'+k,{month:lab.split(' ')[0]});}
  const t=M.todo&&task(s,today);if(t)for(const m of get)if(m.manager)add('task',m,`task|${t.k}|${t.due}`,{task:t});
  if(M.goal&&reached(s)&&now-fund.updated<4*DAY)for(const m of get)add('goal',m,`goal|${s.archive.length}|${s.goal}`,{});
  return out;}
// כל כפתור נפתח בדיוק במקום שלו באתר, ובקופה הנכונה
const GO={fin:'finish',couple:'people',check:'where'};
const KIND={
  remind:x=>({subject:`תזכורת: ההפקדה של ${x.month}`,title:x.who?`שלום ${x.who},`:'שלום,',lines:[`עוד לא נרשמה ההפקדה שלכם לחודש ${x.month} בקופה "${x.fundName}".`,'כבר הפקדתם? נשאר רק לעדכן באתר.'],btn:'עדכון ההפקדה'}),
  task:x=>({subject:x.task.a,title:x.task.a,lines:[x.task.b],btn:'כניסה לקופה'}),
  goal:x=>({subject:'הגענו ליעד. מזל טוב!',title:'הגענו ליעד. מזל טוב!',lines:[`הקופה "${x.fundName}" הגיעה ליעד.`,'מפקידים יחד, שמחים יחד.'],btn:'כניסה לקופה'})};
export function mailOf(x,site){const c=KIND[x.kind](x),link=`${site}/${x.fund?`#/${GO[x.task?.k]||'home'}?f=${x.fund}`:''}`,off=x.tok?`${site}/off/${x.tok}`:'',ans=x.replyTo?'לשאלות, אפשר פשוט להשיב למייל הזה.':'';
  const f="font-family:Arial,'Segoe UI',sans-serif;color:#3b2415;text-align:right;";
  return{to:x.to,subject:c.subject,name:x.replyTo&&x.from?`${x.from}, דרך TogetherToJoy`:'TogetherToJoy',...(x.replyTo?{replyTo:x.replyTo}:{}),
    text:[c.title,'',...c.lines,'',`${c.btn}: ${link}`,...(ans?['',ans]:[]),...(off?['',`להפסקת המיילים: ${off}`]:[])].join('\n'),
    html:`<!DOCTYPE html><html lang="he" dir="rtl"><body style="margin:0;background:#f8eee2"><table role="presentation" dir="rtl" width="100%" cellpadding="0" cellspacing="0" style="background:#f8eee2"><tr><td align="center" style="padding:24px 12px"><table role="presentation" dir="rtl" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff"><tr><td style="background:#3b2415;padding:18px 28px;${f}color:#fdf6ec;font-size:20px;font-weight:bold"><span dir="ltr">TogetherToJoy</span><div style="font-size:14px;font-weight:normal;color:#e8ac7a">שמחות בלב שמח</div></td></tr><tr><td style="padding:28px;${f}font-size:17px;line-height:1.6"><div style="font-size:21px;font-weight:bold;line-height:1.35;margin-bottom:12px">${esc(c.title)}</div>${c.lines.map(l=>`<div style="margin-bottom:8px">${esc(l)}</div>`).join('')}<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:20px"><tr><td style="background:#e8ac7a;border-radius:12px"><a href="${link}" style="display:inline-block;padding:13px 28px;${f}font-size:17px;font-weight:bold;text-decoration:none">${esc(c.btn)}</a></td></tr></table></td></tr><tr><td style="padding:16px 28px 22px;border-top:1px solid #ead9c6;${f}font-size:14px;line-height:1.6;color:#7a6250">${ans?`<div>${ans}</div>`:''}${off?`<a href="${off}" style="color:#7a6250">להפסקת המיילים מהקופה הזאת</a>`:'זה מייל ניסיון.'}</td></tr></table></td></tr></table></body></html>`};}
// תשובה: {ok}, או {ok:false,retry} כשברור שלא נשלח. אם הקשר נקטע באמצע לא מנסים שוב, כדי לא לשלוח פעמיים
export async function relay(env,m){let r;
  try{r=await fetch(env.MAIL_RELAY_URL,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...m,key:env.MAIL_RELAY_KEY}),signal:AbortSignal.timeout(25000)});}catch{return{ok:false,retry:false,stop:true,error:'net'};}
  let j;try{j=JSON.parse(await r.text());}catch{return{ok:false,retry:true,stop:true,error:'http '+r.status};}
  return j.ok?{ok:true,left:j.left}:{ok:false,retry:true,stop:j.error!=='to',error:String(j.error||'').slice(0,120)};}
// רץ כמה פעמים בבוקר, ובכל פעם שולח מנה קטנה
export async function runMails(env,now=new Date()){
  if(mailLevel(env)!==2||restDay(isoDay(now)))return{sent:0};
  const db=env.DB,q=(s,...a)=>db.prepare(s).bind(...a),day=isoDay(now);
  await q('UPDATE members SET mtok=lower(hex(randomblob(16))) WHERE mtok IS NULL').run();
  const rows=(await q("SELECT f.id,f.creator,f.updated,f.data,m.ukey,m.email,m.manager,m.participant,m.mail,m.moff,m.mtok,u.name FROM funds f JOIN members m ON m.fund=f.id LEFT JOIN users u ON u.ukey=m.ukey WHERE f.status='active' AND json_extract(f.data,'$.mails.on')=1 ORDER BY f.created").all()).results;
  const F=new Map();for(const r of rows){if(!F.has(r.id))F.set(r.id,{id:r.id,creator:r.creator,updated:r.updated,state:JSON.parse(r.data),members:[]});F.get(r.id).members.push(r);}
  const due=[...F.values()].flatMap(f=>dueMails(f,f.members,now));if(!due.length)return{sent:0};
  const seen=new Map((await q('SELECT id,ok,tries,day FROM mails WHERE id IN(SELECT value FROM json_each(?))',JSON.stringify(due.map(x=>x.id))).all()).results.map(r=>[r.id,r]));
  let left=DAILY-(await q('SELECT COUNT(*) n FROM mails WHERE day=? AND ok>0',day).first()).n,sent=0;
  for(const x of due){if(sent>=BATCH||left<=0)break;const p=seen.get(x.id);if(p&&(p.ok||p.tries>=3||p.day===day))continue;
    // נרשם לפני השליחה, כדי ששתי ריצות לא ישלחו אותו מייל
    const c=await q('INSERT INTO mails(id,fund,day,ts,ok,tries) VALUES(?,?,?,?,2,1) ON CONFLICT(id) DO UPDATE SET day=excluded.day,ts=excluded.ts,ok=2,tries=tries+1 WHERE ok=0',x.id,x.fund,day,+now).run();if(!c.meta.changes)continue;
    const r=await relay(env,mailOf(x,env.SITE||'https://together-to-joy.chemed.workers.dev'));
    if(r.ok){sent++;left=Math.min(left-1,(r.left??99)-5);await q('UPDATE mails SET ok=1 WHERE id=?',x.id).run();}
    else{console.error('mail',r.error);if(r.retry)await q('UPDATE mails SET ok=0 WHERE id=?',x.id).run();if(r.stop)break;}}
  if(sent)await q('DELETE FROM mails WHERE ts<?',+now-400*DAY).run();
  return{sent};}
const page=b=>new Response(`<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>מיילים - TogetherToJoy</title><style>body{font:18px/1.65 Heebo,Arial,sans-serif;color:#3b2415;max-width:480px;margin:0 auto;padding:60px 24px}h1{font:700 28px/1.25 'Frank Ruhl Libre',David,serif}button{font:inherit;font-weight:700;color:#3b2415;background:#e8ac7a;border:0;border-radius:14px;padding:12px 28px;min-height:52px;margin:14px 0;cursor:pointer}a{color:#8a4f20}</style></head><body>${b}<p><a href="/">לאתר</a></p></body></html>`,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}});
// הקישור מתוך המייל. פתיחה לבד לא משנה כלום, כי יש תוכנות מייל שפותחות קישורים לבדיקה
export async function offPage(req,env,tok){const m=/^[0-9a-f]{32}$/.test(tok)&&await env.DB.prepare('SELECT m.moff,f.name FROM members m JOIN funds f ON f.id=m.fund WHERE m.mtok=?').bind(tok).first();
  if(!m)return page('<h1>הקישור כבר לא פעיל</h1><p>אפשר לשנות את זה באתר, ב"הפרטים שלי".</p>');
  if(req.method==='POST'){const off=(await req.text())==='on=1'?0:1;await env.DB.prepare('UPDATE members SET moff=? WHERE mtok=?').bind(off,tok).run();m.moff=off;}
  const n=esc(m.name);return page(m.moff?`<h1>המיילים הופסקו</h1><p>לא יישלחו אליך יותר מיילים אוטומטיים מהקופה "${n}".</p><form method="post"><input type="hidden" name="on" value="1"><button>להחזיר את המיילים</button></form>`:`<h1>להפסיק את המיילים?</h1><p>לא יישלחו אליך יותר מיילים אוטומטיים מהקופה "${n}".</p><form method="post"><button>הפסקת המיילים</button></form>`);}
