import http from 'http';import {spawn,execSync} from 'child_process';import fs from 'fs';
const O='http://localhost:8799',CID='test-client',kp=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']),bad=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const jwk={...await crypto.subtle.exportKey('jwk',kp.publicKey),kid:'k1'};http.createServer((q,r)=>r.end(JSON.stringify({keys:[jwk]}))).listen(8798);
const u=x=>Buffer.from(typeof x==='string'?x:JSON.stringify(x)).toString('base64url');
export async function tok(email,nonce,o={},key=kp){const b=u({alg:'RS256',kid:'k1'})+'.'+u({iss:'https://accounts.google.com',aud:CID,email,email_verified:true,name:email.split('@')[0],nonce,exp:Date.now()/1000+3600,...o});return b+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key.privateKey,Buffer.from(b))).toString('base64url');}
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
 const g=(await call(mg,'GET','fund/'+id)).j;const data={...g.data,goal:50000,participants:['p1','p2','p3','p4'].map((i,k)=>({id:i,name:'סודי'+k+'"><img src=x onerror=alert(1)>',target:1000*k,color:'#059669',husbandName:'',wifeName:'',familyName:''})),history:[{label:'מרץ 26',vals:{p1:100,p2:200,p3:300,p4:400},note:'סודי0 שילם'},{label:'ינואר 26',vals:{p1:1,p2:2,p3:3,p4:4}},{label:'מרץ 26',vals:{p1:50}}],changelog:[{id:'c1',msg:'סודי0',ts:1}],archive:[{id:'a',name:'ח',detail:{participants:[{id:'p1',name:'סודי0'}],history:[]}}]};
 let r=await call(mg,'PUT','fund/'+id,{data,version:g.version});ok(r.s===200,'put');let d=(await call(mg,'GET','fund/'+id)).j;ok(!/[<>]|"><|onerror=alert\(1\)>/.test(JSON.stringify(d.data.participants).replace(/[{}\[\]",:]/g,'')),'xss clean');ok(d.data.history.length===2&&d.data.history[0].label==='ינואר 26'&&d.data.history[1].vals.p1===150,'sort+merge months');
 ok((await call(mg,'PUT','fund/'+id,{data,version:1})).s===409,'conflict');
 const add=(e,p,am,nm,m=false)=>call(mg,'PUT',`fund/${id}/members`,{email:e,participant:p,amounts:am,names:nm,manager:m});
 await add('a@gmail.com','p1',true,true);await add('b@gmail.com','p2',true,false);await add('x@gmail.com','p3',false,true);await add('z@gmail.com',null,true,false);
 const va=(await call(a,'GET','fund/'+id)).j,vb=(await call(b,'GET','fund/'+id)).j,vx=(await call(x,'GET','fund/'+id)).j;
 ok(JSON.stringify(va.data).includes('סודי2'),'names view');
 const sb=JSON.stringify(vb);ok(!/סודי[023]/.test(sb)&&sb.includes('סודי1')&&!/"p[134]"/.test(sb),'anon view hides names and ids '+sb.slice(0,300));
 const sum=v=>v.data.history.reduce((q,h)=>q+Object.values(h.vals).reduce((c,e)=>c+e,0),0);ok(sum(va)===sum(vb)&&sum(vb)===sum(vx)&&sum(vx)===1060,'totals same');
 ok(vx.data.participants.length===2&&vx.data.participants[1].id==='rest'&&!/סודי[013]/.test(JSON.stringify(vx)),'own only view');
 ok((await call(a,'PUT','fund/'+id,{data,version:va.version})).s===403,'member put');ok((await call(a,'GET',`fund/${id}/members`)).s===403&&(await call(a,'GET',`fund/${id}/backups`)).s===403,'member lists');ok((await call(a,'PUT',`fund/${id}/members`,{email:'a@gmail.com',manager:true})).s===403,'escalate');
 ok((await call(b,'POST',`fund/${id}/mine`,{amount:-5})).s===400,'neg');
 const rs=await Promise.all([[a,611],[b,622],[x,633]].map(([c,v])=>call(c,'POST',`fund/${id}/mine`,{amount:v,participant:'p4'})));ok(rs.every(q=>q.s===200),'parallel');d=(await call(mg,'GET','fund/'+id)).j;const h=d.data.history.at(-1);ok(h.vals.p1===611&&h.vals.p2===622&&h.vals.p3===633&&h.vals.p4===0,'parallel deposits '+JSON.stringify(h));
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
