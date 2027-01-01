import http from 'http';import {spawn,execSync} from 'child_process';import fs from 'fs';
const O='http://localhost:8799',CID='test-client',kp=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']),bad=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const jwk={...await crypto.subtle.exportKey('jwk',kp.publicKey),kid:'k1'};http.createServer((q,r)=>r.end(JSON.stringify({keys:[jwk]}))).listen(8798);
const u=x=>Buffer.from(typeof x==='string'?x:JSON.stringify(x)).toString('base64url');
export async function tok(email,nonce,o={},key=kp){const b=u({alg:'RS256',kid:'k1'})+'.'+u({iss:'https://accounts.google.com',aud:CID,email,email_verified:true,name:email.split('@')[0],nonce,exp:Date.now()/1000+3600,...o});return b+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key.privateKey,Buffer.from(b))).toString('base64url');}
// תיבת אתר מדומה
let box=[],mode='ok',skey='';http.createServer((q,r)=>{let b='';q.on('data',d=>b+=d);q.on('end',()=>{const m=JSON.parse(b);if(m.setup){if(skey&&skey!==m.setup){r.end('{"ok":false,"error":"taken"}');return;}skey=m.setup;r.end('{"ok":true,"left":100}');return;}if(m.key!==skey){r.end('{"ok":false,"error":"key"}');return;}if(mode==='html'){r.end('<html>');return;}if(mode==='cut'){box.push(m);r.destroy();return;}if(mode==='bad'){r.end('{"ok":false,"error":"to"}');return;}box.push(m);r.end(JSON.stringify({ok:true,left:mode==='low'?5:80}));});}).listen(8797);
let n=0,f=0;const ok=(c,m)=>{n++;if(!c){f++;console.log('FAIL',m)}};
fs.rmSync('.wrangler',{recursive:true,force:true});execSync('npx wrangler d1 execute together-to-joy --local --file src/schema.sql',{stdio:'ignore'});
const w=spawn('npx',['wrangler','dev','--local','--port','8799','--var','OWNER:owner.test@gmail.com','--var','GOOGLE_CLIENT_ID:'+CID,'--var','JWKS_URL:http://localhost:8798'],{detached:true});let log='';w.stderr.on('data',d=>log+=d);w.stdout.on('data',d=>log+=d);
for(let i=0;i<60;i++){try{await fetch(O);break}catch{await new Promise(r=>setTimeout(r,500))}}
const call=async(c,m,p,b,h={})=>{const r=await fetch(O+'/api/'+p,{method:m,headers:{origin:O,'content-type':'application/json',cookie:c||'',...h},body:b?JSON.stringify(b):undefined});return{s:r.status,j:await r.json(),c:r.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ')}};
const login=async(e,o,k)=>{const s=await call('','POST','start',{});return call(s.c,'POST','login',{token:await tok(e,s.j.nonce,o,k)})};
try{
 ok((await call('','GET','me')).s===401,'anon');
 for(const[o,k,t]of[[{aud:'x'},,'aud'],[{exp:1},,'exp'],[{nonce:'z'},,'nonce'],[{email_verified:false},,'verified'],[{iss:'evil'},,'iss'],[{},bad,'sig']])ok((await login('a@gmail.com',o,k)).s===401,'reject '+t);
 const own=(await login('owner.test@gmail.com')).c,mg=(await login('Boss.One@gmail.com')).c,a=(await login('a@gmail.com')).c,b=(await login('b@gmail.com')).c,x=(await login('x@gmail.com')).c;
 ok((await call(own,'GET','me')).j.owner&&!(await call(mg,'GET','me')).j.owner,'owner');
 const id=(await call(mg,'POST','funds',{name:'כהן'})).j.id;ok((await call(mg,'GET','fund/'+id)).s===403,'pending');ok((await call(mg,'GET','admin')).s===403,'admin denied');ok((await call(mg,'POST','admin',{id,status:'active'})).s===403,'self approve');
 ok((await call(own,'GET','admin')).j.funds[0].managers==='boss.one@gmail.com','admin list');await call(own,'POST','admin',{id,status:'active'});
 ok((await call(own,'GET','fund/'+id)).s===404,'owner does not see fund');ok((await call(x,'GET','fund/'+id)).s===404,'stranger');
 const g=(await call(mg,'GET','fund/'+id)).j;const data={...g.data,goal:50000,participants:['p1','p2','p3','p4'].map((i,k)=>({id:i,name:'סודי'+k+'"><img src=x onerror=alert(1)>',target:1000*k,color:'#059669',husbandName:'',wifeName:'',familyName:''})),history:[{label:'מרץ 26',vals:{p1:100,p2:200,p3:300,p4:400},note:'סודי0 שילם'},{label:'ינואר 26',vals:{p1:1,p2:2,p3:3,p4:4}},{label:'מרץ 26',vals:{p1:50}}],changelog:[{id:'c1',msg:'סודי0',ts:1}],archive:[{id:'a',name:'ח',participants:4,detail:{participants:[{id:'p1',name:'סודי0'}],history:[]}}]};
 let r=await call(mg,'PUT','fund/'+id,{data,version:g.version});ok(r.s===200,'put');let d=(await call(mg,'GET','fund/'+id)).j;ok(!/[<>]|"><|onerror=alert\(1\)>/.test(JSON.stringify(d.data.participants).replace(/[{}\[\]",:]/g,'')),'xss clean');ok(d.data.history.length===2&&d.data.history[0].label==='ינואר 26'&&d.data.history[1].vals.p1===150,'sort+merge months');
 ok((await call(mg,'PUT','fund/'+id,{data,version:1})).s===409,'conflict');
 const add=(e,p,am,nm,m=false)=>call(mg,'PUT',`fund/${id}/members`,{email:e,participant:p,amounts:am,names:nm,manager:m});
 await add('a@gmail.com','p1',true,true);await add('b@gmail.com','p2',true,false);await add('x@gmail.com','p3',false,true);await add('z@gmail.com',null,true,false);
 {const ml=async(e,b)=>(await call(mg,'PUT',`fund/${id}/members`,{email:e,...b})).j.members.find(m=>m.email===e);let z=await ml('z@gmail.com',{amounts:true});ok(z.mail===1,'mail on by default');z=await ml('z@gmail.com',{amounts:true,mail:false});ok(z.mail===0,'mail off');z=await ml('z@gmail.com',{participant:'p1',amounts:true,names:true});ok(z.mail===0&&z.participant==='p1','two mails, one couple');await ml('z@gmail.com',{amounts:true,mail:true});}
 const va=(await call(a,'GET','fund/'+id)).j,vb=(await call(b,'GET','fund/'+id)).j,vx=(await call(x,'GET','fund/'+id)).j;
 ok(JSON.stringify(va.data).includes('סודי2'),'names view');
 const sb=JSON.stringify(vb);ok(!/סודי[023]/.test(sb)&&sb.includes('סודי1')&&!/"p[134]"/.test(sb),'anon view hides names and ids '+sb.slice(0,300));
 const sum=v=>v.data.history.reduce((q,h)=>q+Object.values(h.vals).reduce((c,e)=>c+e,0),0);ok(sum(va)===sum(vb)&&sum(vb)===sum(vx)&&sum(vx)===1060,'totals same');
 ok(vx.data.participants.length===2&&vx.data.participants[1].id==='rest'&&!/סודי[013]/.test(JSON.stringify(vx)),'own only view');
 {await call(mg,'PUT',`fund/${id}/members`,{email:'x@gmail.com',participant:'p3',total:false});let q=(await call(x,'GET','fund/'+id)).j,z=JSON.stringify(q.data);ok(q.me.total===false&&sum(q)===303&&q.data.participants.length===1&&q.data.goal===2000&&!q.data.archive.length&&!/50000|סודי[013]/.test(z),'solo view leaks nothing '+z.slice(0,200));let m=(await call(mg,'PUT',`fund/${id}/members`,{email:'x@gmail.com',participant:'p3',amounts:true,total:false})).j.members.find(e=>e.email==='x@gmail.com');ok(m.total===1,'amounts imply total');await call(mg,'PUT',`fund/${id}/members`,{email:'x@gmail.com',participant:'p3',total:true});}
 ok(vx.data.archive[0].participants===0&&vb.data.archive[0].participants===4,'own view does not reveal how many');
 ok((await call(a,'PUT','fund/'+id,{data,version:va.version})).s===403,'member put');ok((await call(a,'GET',`fund/${id}/members`)).s===403&&(await call(a,'GET',`fund/${id}/backups`)).s===403,'member lists');ok((await call(a,'PUT',`fund/${id}/members`,{email:'a@gmail.com',manager:true})).s===403,'escalate');
 ok((await call(b,'POST',`fund/${id}/mine`,{amount:-5})).s===400,'neg');
 const rs=await Promise.all([[a,611],[b,622],[x,633]].map(([c,v])=>call(c,'POST',`fund/${id}/mine`,{amount:v,participant:'p4'})));ok(rs.every(q=>q.s===200),'parallel');d=(await call(mg,'GET','fund/'+id)).j;const h=d.data.history.at(-1);ok(h.vals.p1===611&&h.vals.p2===622&&h.vals.p3===633&&h.vals.p4===0,'parallel deposits '+JSON.stringify(h));
 {let q=(await call(b,'POST',`fund/${id}/mine`,{add:78})).j,H=q.data.history.at(-1),L=H.items.p2;ok(H.vals.p2===700&&L.length===2&&L.reduce((s,z)=>s+z.a,0)===700,'two deposits in a month '+JSON.stringify(H));ok(!JSON.stringify(H.items).includes('611')&&Object.keys(H.items).join()==='p2','others deposits rows hidden');
  ok((await call(b,'POST',`fund/${id}/mine`,{id:'nope',amount:1})).s===400&&(await call(b,'POST',`fund/${id}/mine`,{add:0})).s===400&&(await call(b,'POST',`fund/${id}/mine`,{add:-4})).s===400,'bad deposits');
  q=(await call(b,'POST',`fund/${id}/mine`,{id:L[1].id,amount:0})).j;ok(q.data.history.at(-1).vals.p2===622&&q.data.history.at(-1).items.p2.length===1,'delete one');
  let m=(await call(mg,'GET','fund/'+id)).j;const s0=m.data.history.at(-1).vals.p4;m.data.participants[3]={...m.data.participants[3],fixedMonthly:250,auto:true,autoDay:1,autoLast:0};ok((await call(mg,'PUT','fund/'+id,{data:m.data,version:m.version})).s===200,'auto on');const [g1,g2]=await Promise.all([call(a,'GET','fund/'+id),call(mg,'GET','fund/'+id)]);m=(await call(mg,'GET','fund/'+id)).j;const hh=m.data.history.at(-1);ok(hh.vals.p4===s0+250&&hh.items.p4.filter(z=>z.s).length===1,'standing order recorded once '+JSON.stringify(hh));
  hh.items.p4=[];await call(mg,'PUT','fund/'+id,{data:m.data,version:m.version});d=(await call(mg,'GET','fund/'+id)).j;ok(d.data.history.at(-1).vals.p4===0,'deleted standing order stays deleted');}
 {const G=async c=>(await call(c,'GET','fund/'+id)).j,set=async g=>{const m=await G(mg);m.data.goal=g;return(await call(mg,'PUT','fund/'+id,{data:m.data,version:m.version})).j;};
  await call(mg,'PUT',`fund/${id}/members`,{email:'x@gmail.com',participant:'p3',amounts:false,names:false,total:false});
  ok((await G(b)).cheer===false,'no cheer below goal');ok((await set(100)).cheer===true,'manager told on save');ok((await G(b)).cheer&&(await G(x)).cheer,'everyone gets it');
  const xs=JSON.stringify(await G(x));ok(!/"goal":100[,}]/.test(xs),'own-only view does not get the goal');
  await call(b,'POST',`fund/${id}/cheer`,{});ok(!(await G(b)).cheer&&(await G(x)).cheer&&(await G(mg)).cheer,'once per person');
  await set(50000);ok(!(await G(b)).cheer,'gone when below');await call(b,'POST',`fund/${id}/cheer`,{});await set(100);ok((await G(b)).cheer,'new goal, new cheer');await set(50000);
  ok((await call(own,'POST',`fund/${id}/cheer`,{})).s===404,'stranger cheer');await call(mg,'PUT',`fund/${id}/members`,{email:'x@gmail.com',participant:'p3',amounts:false,names:true,total:true});d=await G(mg);}
 {const G=async c=>(await call(c,'GET','fund/'+id)).j,T=(c,v)=>call(c,'POST',`fund/${id}/mine`,{target:v}),P=(r,i)=>r.data.participants.find(p=>p.id===i)?.target,put=async f=>{const m=await G(mg);f(m.data);return call(mg,'PUT','fund/'+id,{data:m.data,version:m.version});},m0=await G(mg),g0=m0.data.goal,t0=P(m0,'p2');
  ok((await T(b,t0)).s===400&&(await T(b,1)).s===400&&(await T(b,-5)).s===400&&(await T(b,'x')).s===400,'cannot lower own target');
  ok((await T(b,t0+500)).s===200&&(await T(b,t0+900)).s===200,'ask to raise');let m=await G(mg);ok(m.data.asks.length===1&&m.data.asks[0].from===t0&&m.data.asks[0].to===t0+900&&P(m,'p2')===t0&&m.data.goal===g0,'waits for manager '+JSON.stringify(m.data.asks));
  const vb=await G(b);ok(P(vb,'p2')===t0+900&&vb.data.asks.length===1,'asker sees new target, pending');ok(!(await G(a)).data.asks.length&&P(await G(a),'p2')===t0,'others do not see it');
  ok((await T(b,0)).s===200&&!(await G(mg)).data.asks.length&&P(await G(b),'p2')===t0,'asker cancels');
  await T(b,t0+900);await put(s=>{s.asks=[];});ok(P(await G(b),'p2')===t0&&!(await G(b)).data.asks.length,'manager rejects');
  await T(b,t0+900);await put(s=>{s.asks=[];s.participants.find(p=>p.id==='p2').target=t0+900;});ok(P(await G(b),'p2')===t0+900&&!(await G(b)).data.asks.length,'manager approves');
  ok(!('todo'in(await G(b)).data)&&!('todo'in(await G(a)).data)&&!('todo'in(await G(x)).data)&&'todo'in(await G(mg)).data,'reminders only for manager');
  // כסף שנשאר, והיסטוריה לפי הרשאות
  await put(s=>{s.carry=7777;s.carryOf='חתונה א';s.archive=[{id:'w1',name:'חתונה א',collected:9999,left:7777,participants:4,months:3,detail:{participants:[{id:'p1',name:'סודי0'},{id:'p3',name:'סודי2'}],history:[{label:'מאי 25',vals:{p1:9000,p3:321}}]}}];});
  await call(mg,'PUT',`fund/${id}/members`,{email:'x@gmail.com',participant:'p3',amounts:false,names:false,total:false});let vx=await G(x),js=JSON.stringify(vx);ok(vx.data.archive.length===1&&vx.data.archive[0].mine===321&&!/7777|9999|9000|סודי0/.test(js),'own-only history '+js.slice(0,300));
  await call(mg,'PUT',`fund/${id}/members`,{email:'x@gmail.com',participant:'p3',amounts:false,names:false,total:true});vx=await G(x);js=JSON.stringify(vx.data.archive);ok(vx.data.archive[0].collected===9999&&vx.data.archive[0].mine===321&&!/9000|סודי/.test(js)&&vx.data.carry===7777,'total history');
  const vb2=await G(b);ok(!/סודי0/.test(JSON.stringify(vb2.data.archive))&&vb2.data.archive[0].mine===0,'anonymous history');ok((await G(a)).data.archive[0].detail.history.length===1,'names history');
  await put(s=>{const total=s.history.reduce((q,h)=>q+Object.values(h.vals).reduce((c,e)=>c+e,0),0);s.goal=total+7000;});ok((await G(mg)).cheer,'leftover counts toward the goal');await put(s=>{s.goal=g0;s.carry=0;s.archive=[];});d=await G(mg);}
 {const cron=async d=>{box=[];const r=await fetch(`${O}/cdn-cgi/handler/scheduled?time=${Date.parse(d)}`);return[r.status,box];},put=async g=>{const m=(await call(mg,'GET','fund/'+id)).j;g(m.data);return call(mg,'PUT','fund/'+id,{data:m.data,version:m.version});},A='2031-07-22T07:00:00Z'; // יום שלישי, 22 ביולי
  const keepM=structuredClone((await call(mg,'GET','fund/'+id)).j.data);const U={url:'http://localhost:8797/exec'};
  ok((await call(mg,'POST','admin/mail',U)).s===403&&(await call(own,'POST','admin/mail',{url:'https://evil.com/exec'})).s===400&&(await call(own,'POST','admin/mail',{live:true})).s===400,'mailbox only by owner');ok((await call(own,'GET','admin')).j.mail===0,'not connected');
  ok((await call(own,'POST','admin/mail',U)).j.mail===1&&skey.length===64,'site pairs itself with the mailbox');ok((await call(own,'GET','me')).j.mails===true&&!('mails'in(await call(mg,'GET','me')).j),'only owner sees before opening');ok(!JSON.stringify((await call(own,'GET','admin')).j).includes(skey),'key never leaves the server');
  box=[];ok((await call(own,'POST','admin/mail',{test:true})).s===200&&box[0].to==='owner.test@gmail.com','owner test mail');ok((await call(own,'POST','admin/mail',{live:true})).j.mail===2&&(await call(mg,'GET','me')).j.mails===true,'opened to all');
  let r=await cron(A);ok(r[0]===200&&!r[1].length,'mails off by default '+r[0]);
  await call(mg,'PUT',`fund/${id}/members`,{email:'c@gmail.com',participant:'p3',amounts:false,names:false,total:false});
  await put(s=>{s.mails={on:true};s.reminderDay=20;s.goal=9e6;s.todo={every:0,couple:'2031-07-21',coupleOf:'חתונת בנצי'};s.participants.forEach(p=>p.locked=false);});
  const vb=(await call(b,'GET','fund/'+id)).j;ok(!('mails'in vb.data)&&vb.me.mailOff===false,'mail settings only for manager');
  ok((await cron('2031-07-19T07:00:00Z'))[1].length===0,'shabbat');ok((await cron('2031-07-18T07:00:00Z'))[1].every(m=>!m.subject.startsWith('תזכורת')),'before the day');
  r=await cron(A);const T=r[1].map(m=>m.to).sort(),L=(await call(mg,'GET',`fund/${id}/members`)).j.members,W=L.filter(m=>m.participant&&m.mail).map(m=>m.email).sort(),rm=r[1].filter(m=>m.subject.startsWith('תזכורת'));
  ok(rm.length===W.length&&rm.map(m=>m.to).sort().join()===W.join(),'monthly reminder to all who did not deposit '+T+' / '+W);ok(r[1].some(m=>m.to==='boss.one@gmail.com'&&m.subject.startsWith('לצרף את הזוג החדש?')&&!m.replyTo),'manager reminder');
  const mc=rm.find(m=>m.to==='c@gmail.com');ok(mc.replyTo==='boss.one@gmail.com'&&mc.name==='TogetherToJoy - שמחות בלב שמח'&&mc.key===skey,'reply goes to the family manager '+mc.replyTo+' '+mc.name);
  ok(r[1].every(m=>!/₪|\d{3,}/.test(m.text.replace(/https?:\S+/g,''))&&!/<img src=x/.test(m.html)),'no sums, no injection');ok(!r[1].some(m=>r[1].some(o=>o.to!==m.to&&(m.text+m.html).includes(o.to))),'no addresses of others');
  ok(mc.html.includes(`/#/home?f=${id}"`)&&r[1].find(m=>m.subject.startsWith('לצרף את הזוג החדש?')).html.includes(`/#/people?f=${id}"`),'buttons open the exact page');
  await put(s=>{s.mails.by='site';s.reminderDay=20;});{const q=(await cron('2031-06-24T07:00:00Z'))[1].find(m=>m.to==='c@gmail.com');ok(q&&q.name==='TogetherToJoy'&&q.replyTo==='boss.one@gmail.com','site name as sender, reply still to manager');}await put(s=>{s.mails.by='boss';});
  ok(!(await cron(A))[1].length&&!(await cron('2031-07-23T07:00:00Z'))[1].length,'sent once a month');
  const off=/\/off\/([0-9a-f]{32})/.exec(mc.text)[1];await fetch(`${O}/off/${off}`);ok((await call(mg,'GET',`fund/${id}/members`)).j.members.find(m=>m.email==='c@gmail.com').moff===0,'opening the link changes nothing');
  ok((await (await fetch(`${O}/off/${off}`,{method:'POST'})).text()).includes('המיילים הופסקו'),'stop from the mail');ok((await fetch(`${O}/off/zz`)).status===200,'bad link');
  r=await cron('2031-08-20T07:00:00Z');ok(r[1].length>0&&!r[1].some(m=>m.to==='c@gmail.com'),'stopped stays stopped');
  await call(mg,'PUT',`fund/${id}/members`,{email:'c@gmail.com',participant:'p3',mail:true});ok((await call(mg,'GET',`fund/${id}/members`)).j.members.find(m=>m.email==='c@gmail.com').moff===1,'manager cannot undo a stop');
  await call(b,'POST',`fund/${id}/mailoff`,{off:true});ok((await call(b,'GET','fund/'+id)).j.me.mailOff===true,'own switch');await call(b,'POST',`fund/${id}/mailoff`,{off:false});
  mode='html';r=await cron('2031-09-22T07:00:00Z');mode='ok';ok(!r[1].length,'broken relay');const r1=(await cron('2031-09-22T07:10:00Z'))[1],r2=(await cron('2031-09-23T07:00:00Z'))[1];ok(r1.length===W.length-2&&r2.length===1&&!r1.some(m=>m.to===r2[0].to),'failed one retried next day '+r1.length+'/'+r2.length);
  mode='cut';r=await cron('2031-10-21T07:00:00Z');mode='ok';ok(r[1].length===1&&!(await cron('2031-10-22T07:00:00Z'))[1].some(m=>m.to===r[1][0].to&&m.subject===r[1][0].subject),'unclear result is not sent twice');
  mode='low';r=await cron('2031-11-20T07:00:00Z');mode='ok';ok(r[1].length===1&&(await cron('2031-11-21T07:00:00Z'))[1].length>0,'stops near the quota, rest next day');
  await put(s=>{s.mails.remind=false;s.todo={every:0};s.goal=1;});r=await cron(new Date().toISOString());const rest=r[1].length;ok(rest>1&&r[1].every(m=>m.subject.startsWith('הגענו ליעד'))&&!(await cron(new Date().toISOString()))[1].length,'goal mail once '+rest);
  // נקודות ציון ושמחות
  {const y=new Date(),lab=(await call(mg,'GET','fund/'+id)).j.data,cl=['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'][+new Intl.DateTimeFormat('en',{timeZone:'Asia/Jerusalem',month:'numeric'}).format(y)-1]+' '+String(y.getFullYear()).slice(2);let hr=new Date();while([5,6].includes(hr.getUTCDay()))hr=new Date(+hr+864e5);const go=()=>cron(hr.toISOString());
   const set=(old,cur,goal,x={})=>put(s=>{s.carry=0;s.archive=[];s.goal=goal;s.wedding={active:true,name:'חתונת בנצי',date:''};s.history=[{label:'ינואר 20',vals:{p1:old}},{label:cl,vals:{p1:cur}}];Object.assign(s.mails,{remind:false,mile:true,goal:true,engaged:false,near:true,thanks:true,step:10000,points:[],own:{},...x});});
   await call(mg,'PUT',`fund/${id}/members`,{email:'x@gmail.com',participant:'p3',amounts:false,names:false,total:false});
   await set(8000,3000,100000);r=await go();ok(r[1].length>1&&r[1].every(m=>m.subject.startsWith('הגענו ל-10,000 ₪'))&&!r[1].some(m=>m.to==='x@gmail.com'),'milestone only to those who see the total '+r[1].map(m=>m.subject));ok(!(await go())[1].length,'milestone once');
   await set(21000,500,100000);ok(!(await go())[1].length,'passed long ago is not news');await set(18000,3000,100000);r=await go();ok(r[1][0]?.subject.startsWith('הגענו ל-20,000 ₪! 👏')&&r[1][0].text.includes('לחתונת בנצי'),'next milestone');
   await set(45000,6000,100000);ok((await go())[1][0]?.subject.startsWith('חצי הדרך'),'half');await set(75000,7000,100000);r=await go();ok(r[1][0]?.subject.startsWith('עוד קצת')&&r[1][0].text.includes('18,000 ₪'),'near');
   await set(20000,6000,100000,{points:[25000],own:{mile:'איזה יופי של משפחה<b>\nתודה'}});r=await go();ok(r[1][0]?.subject.startsWith('הגענו ל-25,000 ₪')&&r[1][0].text.includes('איזה יופי של משפחה')&&!r[1][0].html.includes('משפחה<b>'),'own points and wording');
   await set(1000,0,1e6);await put(s=>{s.wedding={active:false,soon:true,name:'חתונת בנצי'};});await put(s=>{s.mails.engaged=true;s.wedding={active:true,name:'חתונת בנצי',date:''};});r=await go();ok(r[1].length>2&&r[1].every(m=>m.text.includes('יש אירוסין במשפחה')),'engaged '+r[1].length);ok(!(await go())[1].length,'engaged once');
   const D=new Date(+hr+90*864e5).toISOString().slice(0,10);await put(s=>{s.wedding.date=D;});r=await go();ok(r[1].length>2&&r[1].every(m=>m.subject.startsWith('החתונה מתקרבת')),'three months before '+r[1].length);
   await put(s=>{s.wedding={active:false};s.archive=[{id:'a'+(Date.now()-1000),name:'חתונת בנצי',collected:60000,carry:0,left:0,months:2,participants:3}];});r=await go();const xm=r[1].find(m=>m.to==='x@gmail.com');ok(r[1].length>2&&r[1].some(m=>m.text.includes('60,000 ₪'))&&xm&&!xm.text.includes('60,000'),'thanks, sum by permission');
   await call(mg,'DELETE',`fund/${id}/members`,{email:'x@gmail.com'});await call(mg,'PUT',`fund/${id}/members`,{email:'x@gmail.com',participant:'p3',amounts:false,names:false,total:true});}
  await put(s=>{s.mails.on=false;});ok(!(await cron('2031-12-23T07:00:00Z'))[1].length,'switched off');
  box=[];ok((await call(b,'POST',`fund/${id}/mailtest`,{})).s===403&&(await call(mg,'POST',`fund/${id}/mailtest`,{})).s===200&&box.length===1&&box[0].to==='boss.one@gmail.com','test mail to self');
  {const S=(c,o)=>call(c,'POST',`fund/${id}/send`,{kind:'free',subject:'שלום "לכם"',body:'שורה א\n<b>שורה ב',...o});
   box=[];ok((await S(b,{to:['a@gmail.com']})).s===403,'only a manager writes');ok((await S(mg,{to:['stranger@gmail.com']})).s===400&&!box.length,'no mail to strangers');ok((await S(mg,{to:['a@gmail.com'],body:' '})).s===400,'empty message');
   const M0=(await call(mg,'GET',`fund/${id}/members`)).j.members,off=M0.find(m=>m.moff),on=M0.filter(m=>!m.moff&&!m.manager)[0];let z=await S(mg,{to:[on.email,off.email],by:'name'});ok(z.j.sent===1&&box.length===1&&box[0].to===on.email,'stopped address is skipped '+JSON.stringify(z.j));
   ok(!box[0].html.includes('<b>שורה')&&box[0].html.includes('שורה ב')&&box[0].html.includes('/off/')&&!box[0].name.includes('TogetherToJoy')&&box[0].replyTo==='boss.one@gmail.com','safe text, person name, off link '+box[0].name);
   box=[];await S(mg,{to:[on.email],by:'fund'});await S(mg,{to:[on.email],by:'heb'});await S(mg,{to:[on.email],by:'both'});ok(box[0].name===(await call(mg,'GET','fund/'+id)).j.data.fundName&&box[1].name==='שמחות בלב שמח'&&box[2].name==='TogetherToJoy - שמחות בלב שמח','sender names '+box.map(m=>m.name));
   box=[];await S(mg,{test:true,kind:'about',to:[on.email]});ok(box.length===1&&box[0].to==='boss.one@gmail.com','test goes to me only');
   box=[];ok((await call(mg,'POST','admin/about',{to:['q@q.com'],subject:'a',body:'b'})).s===403,'about is for the owner');const w=await call(own,'POST','admin/about',{to:['Friend@Example.com','bad','friend@example.com'],subject:'נושא',body:'כותרת\nפתיח\n\nמה יש:\n🎯 יעד: לכל זוג\n\nסוף'});
   ok(w.j.sent===1&&box[0].to==='friend@example.com'&&!box[0].replyTo&&!JSON.stringify(box).includes('owner.test')&&box[0].html.includes('<b>יעד</b>'),'about to anyone, without my address');
   mode='html';ok((await S(mg,{to:[on.email]})).s===502,'failed send is reported');mode='ok';
   await put(s=>{s.participants[0].skip=['goal','zzz'];s.gem={'כהן':[{p:s.participants[0].id,a:5},{p:'nope',a:1}]};});const g=(await call(mg,'GET','fund/'+id)).j.data,v=(await call(b,'GET','fund/'+id)).j.data;ok(g.participants[0].skip.join()==='goal'&&g.gem['כהן'].length===1&&!('gem'in v),'per couple mail choice and report map');}
  for(let i=0;i<4;i++)await call(mg,'POST',`fund/${id}/mailtest`,{});ok((await call(mg,'POST',`fund/${id}/mailtest`,{})).s===400,'test mail limit');
  await call(mg,'DELETE',`fund/${id}/members`,{email:'c@gmail.com'});await put(s=>{Object.assign(s,keepM);});}
 d=(await call(mg,'GET','fund/'+id)).j;
 d.data.history.at(-1).locked=true;await call(mg,'PUT','fund/'+id,{data:d.data,version:d.version});ok((await call(a,'POST',`fund/${id}/mine`,{amount:5})).s===400,'locked');
 ok((await call(mg,'PUT',`fund/${id}/members`,{email:'bossone@gmail.com',manager:false})).s===400,'last manager');ok((await call(mg,'DELETE',`fund/${id}/members`,{email:'boss.one@gmail.com'})).s===400,'last manager del');
 ok((await call(a,'POST',`fund/${id}/mine`,{amount:5},{origin:'https://evil.com'})).s===403,'origin');
 ok((await call(mg,'GET',`fund/${id}/backups`)).j.backups.length>0,'backup');
 await call(mg,'DELETE',`fund/${id}/members`,{email:'x@gmail.com'});ok((await call(x,'GET','fund/'+id)).s===404,'removed');
 await call(own,'POST','admin',{id,status:'blocked'});ok((await call(a,'GET','fund/'+id)).s===403,'blocked');await call(own,'POST','admin',{id,status:'active'});
 await call(a,'POST','logout',{});ok((await call(a,'GET','me')).s===401,'logout');
 fs.writeFileSync('test/ctx.json',JSON.stringify({id,mg,b,own,x:(await login('new@gmail.com')).c}));
}catch(e){f++;console.log(e,log.slice(-1500))}
console.log(n-f+'/'+n);if(process.argv[2]!=='keep'){process.kill(-w.pid);process.exit()}
