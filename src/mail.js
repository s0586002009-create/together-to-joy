// ═══ מייל למשפחה: ההודעה נפתחת מוכנה אצל מנהל המשפחה, ויוצאת מהכתובת שלו ═══
// כולם בעותק נסתר, ובלי שמות של מי שלא הפקיד, כדי לא לחשוף את מה שהמנהל בחר להסתיר
const MAILS={remind:'תזכורת',update:'עדכון',invite:'הזמנה'};
const site=()=>window.DEMO_ONLY?'(כאן תופיע כתובת האתר)':location.origin;
function mailText(k){const c=curLabel(),f=state.fundName||'{{NAME}}';
  if(k==='remind')return[`תזכורת: ההפקדה של ${mon(c)}`,`שלום,\n\nעוד לא עודכנה אצלכם הפקדה לחודש ${full(c)} בקופה "${f}".\nאפשר לעדכן כאן: ${site()}\n\nתודה!`];
  if(k==='invite')return[`הזמנה לקופה: ${f}`,`שלום,\n\nצורפת לקופה "${f}".\nנכנסים לאתר ולוחצים "כניסה עם Google", עם כתובת המייל הזאת:\n${site()}`];
  return[`עדכון: ${f}`,shareText(true)+`\n\n${site()}`];}
function mailTo(k){const h=state.history.find(x=>x.label===curLabel()),me=[fund.me.email,session.email];return users.filter(u=>!me.includes(u.email)&&(k==='update'||(k==='invite'?!u.seen:u.participant&&state.participants.some(p=>p.id===u.participant)&&!(h?.vals[u.participant]>0))));}
const pMail=()=>`<div class="seg" role="group" aria-label="סוג ההודעה">${Object.entries(MAILS).map(([k,v])=>`<button aria-pressed="${(arg||'remind')===k}" onclick="go('mail','${k}','replace')">${v}</button>`).join('')}</div><div id="mb"><p class="mu">טוען…</p></div>`;
async function loadMail(){try{users=(await api('GET',`fund/${fund.id}/members`)).members;}catch(e){fail(e);return;}if(!$('mb'))return;
  const k=arg||'remind',L=mailTo(k),[s,b]=mailText(k);
  if(!L.length){$('mb').innerHTML=`<p style="margin-top:24px">${{remind:'כל מי שמשויך למשתתף כבר עדכן הפקדה החודש.',invite:'כל המשתמשים כבר נכנסו לאתר.',update:'עוד אין משתמשים אחרים בקופה.'}[k]}</p>${k==='remind'?'':`<button class="link" onclick="go('users')">הוספת משתמשים</button>`}`;return;}
  $('mb').innerHTML=`${k==='update'?`<section class="sec" style="margin-top:24px"><h2>מה להכניס?</h2>${sumPick(true)}</section>`:''}<section class="sec" style="margin-top:24px"><div class="row"><h2>למי</h2>${L.length>1?'<button class="link" onclick="mailAll()">סימון או ניקוי הכול</button>':''}</div><div id="mTo" onchange="mailLinks()">${[...state.participants.map(p=>[rawName(p),L.filter(u=>u.participant===p.id)]),['כתובות בלי שיוך',L.filter(u=>!known(u))]].filter(g=>g[1].length).map(([n,U])=>`<div class="mg"><b>${n}</b>${U.map(u=>`<label class="chk"><input type="checkbox" ${getsMail(u)?'checked':''} value="${txt(u.email)}"><span style="overflow-wrap:anywhere"><bdi>${txt(u.email)}</bdi>${getsMail(u)?'':' <span class="mu sm">(מיילים כבויים)</span>'}</span></label>`).join('')}</div>`).join('')}</div><button class="link" onclick="go('users')">שינוי קבוע של מי מקבל מיילים</button></section>
  <div oninput="mailLinks()">${fld('נושא',`<input id="mSub" class="in" value="${A(s)}" maxlength="150">`)}${fld('ההודעה',`<textarea id="mBody" class="in" rows="7" maxlength="1200">${A(b)}</textarea>`)}</div>
  <div style="display:grid;gap:10px;margin-top:20px"><a id="mGo" class="btn">${I('mail')}פתיחה במייל שלי</a><a id="mWeb" class="btn soft pc2" target="_blank" rel="noopener noreferrer">פתיחה באתר Gmail</a></div>
  <div style="display:flex;gap:0 28px;flex-wrap:wrap;margin-top:8px"><button class="link ic" onclick="copy($('mBody').value)">${I('copy')}העתקת ההודעה</button><button class="link ic" onclick="copy(mailPick().join(', '))">${I('copy')}העתקת הכתובות</button></div>
  <p class="mu sm" style="margin-top:14px">ההודעה נפתחת מוכנה, ונשלחת רק כשתלחץ "שלח" במייל שלך. הנמענים לא רואים זה את הכתובת של זה.</p>`;sumWas=shareText(true);mailLinks();}
function mailAll(){const c=[...document.querySelectorAll('#mTo input')],v=!c.every(x=>x.checked);c.forEach(x=>x.checked=v);mailLinks();}
const mailPick=()=>[...document.querySelectorAll('#mTo input:checked')].map(i=>i.value);
function mailLinks(){const t=mailPick(),e=encodeURIComponent,to=t.map(e).join(','),s=e($('mSub').value),b=e($('mBody').value.replace(/\r?\n/g,'\r\n'));for(const[i,h]of[['mGo',`mailto:?bcc=${to}&subject=${s}&body=${b}`],['mWeb',`https://mail.google.com/mail/?view=cm&fs=1&bcc=${to}&su=${s}&body=${b}`]]){if(t.length)$(i).href=h;else $(i).removeAttribute('href');$(i).style.opacity=t.length?'':'.5';}}
