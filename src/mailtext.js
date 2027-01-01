// ═══ נוסח המיילים. משותף לשרת ולתצוגה המקדימה אצל המנהל ═══
export const mEsc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const mNis=n=>Math.round(n).toLocaleString('en-US')+' ₪';
// כל כפתור נפתח בדיוק במקום שלו באתר, ובקופה הנכונה
const MGO={fin:'finish',couple:'people',check:'where',mile:'stats',near:'stats'};
const TASKS={
  fin:x=>['מזל טוב! 🎉',[`${x.ev||'החתונה'} כבר מאחורינו.`,'אפשר לסגור את הקופה הזאת, ולהתחיל לחסוך לשמחה הבאה.'],'לשמחה הבאה'],
  couple:x=>['לצרף את הזוג החדש? 💑',[x.ev?`עבר קצת זמן מאז ${x.ev}.`:'','אולי גם הם ישמחו להיות שותפים.'],'להוספת הזוג'],
  check:()=>['כמה יש היום בגמ״ח?',['בדיקה של דקה, לראות שמה שרשום באתר תואם למה שיש באמת.'],'לבדיקה']};
const MILE={
  first:x=>[`הגענו ל-${mNis(x.at)}! 🎉`,['התחלה יפה! כל הפקדה קטנה מצטברת, ורואים את זה.']],
  step:x=>[`הגענו ל-${mNis(x.at)}! 👏`,[x.ev?`עוד צעד בדרך ל${x.ev}. איזה יופי.`:'עוד צעד בדרך לחתונה הבאה. איזה יופי.']],
  half:x=>['חצי הדרך מאחורינו! 💪',[`כבר ${mNis(x.sum)} מתוך ${mNis(x.goal)}.`,'כל הכבוד לכולם.']],
  near:x=>['עוד קצת והגענו! 😊',[`נשארו רק ${mNis(x.goal-x.sum)}${x.ev?` ל${x.ev}`:''}.`]]};
// השם שמופיע כשולח, לפי מה שהמנהל בחר
export const senderName=(by,who,fund,own)=>({name:who,fund,own,fundsite:fund&&`${fund}, דרך TogetherToJoy`,heb:'שמחות בלב שמח',site:'TogetherToJoy',long:'TogetherToJoy - שמחות בלב שמח',boss:who&&`${who}, דרך TogetherToJoy`}[by])||'שמחות בלב שמח';
// ההסבר על האתר, כטקסט אחד שאפשר לערוך: הפסקה הראשונה היא הכותרת, ושורות אחרי "מה יש באתר:" הן הרשימה
export const aboutText=mine=>`חיסכון משפחתי, לרוגע של ההורים
${mine==='heard'?'שמענו על פתרון יפה, שעוזר למשפחות להגיע לחתונות ברוגע, ובנינו סביבו אתר פשוט.\n':mine?'אחרי מודל ההפקדות שהיה אצלנו במשפחה, רציתי שיהיה אתר שיעזור לעשות את זה בצורה קלה יותר. אז בניתי אותו.\n':''}האחים הנשואים מפקידים יחד, ועוזרים להורים בהוצאות החתונות.

מה יש באתר:
👀 מסך הבית: כמה נצבר, כמה חסר, וכמה הפקדתם החודש.
✍️ רישום קל כל חודש: אפשר להעתיק מהחודש הקודם, והוראת קבע נרשמת לבד.
📈 איך אנחנו מתקדמים: התקדמות ליעד, תחזית מתי מגיעים, גרף חודשי והשוואה בין החתונות.
🎯 יעד אישי לכל זוג: כל זוג יכול להעלות את היעד שלו, באישור המנהל.
🔒 פרטיות: מנהל המשפחה קובע מה כל זוג רואה: רק את הסכום שלו, גם את הסכום הכללי, או כמה הפקיד כל אחד.
💌 מיילים אוטומטיים: תזכורת חודשית, עדכון כשמגיעים ליעד, ומזל טוב כשיש אירוסין. כל אחד יכול להפסיק לעצמו.
📱 אפליקציה לטלפון: לאנדרואיד מורידים ישר מהאתר, ובאייפון מוסיפים למסך הבית.
💍 ממשיכים לשמחה הבאה: אחרי החתונה עוברים לשמחה הבאה עם הכסף שנשאר, והחתונות הקודמות נשמרות.

הכסף עצמו לא עובר דרך האתר. הדרך הקלה ביותר היא הוראת קבע לגמ״ח: קובעים פעם אחת, והסכום מצטבר לבד.
הכניסה עם חשבון Google. מהחשבון מגיעים לאתר רק השם וכתובת המייל.
האתר פתוח בנטפרי.`;
const APKP='/app/TogetherToJoy.apk';
export function aboutOf(x,site){const F="font-family:Arial,'Segoe UI',sans-serif;color:#3b2415;text-align:right;",T='role="presentation" dir="rtl" cellpadding="0" cellspacing="0"',B=String(x.own||'').split(/\n\s*\n/).map(b=>b.split('\n').map(l=>l.trim()).filter(Boolean)).filter(b=>b.length),off=x.tok?`${site}/off/${x.tok}`:'';
  const btn=(t,u='')=>`<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:20px"><tr><td style="background:#e8ac7a;border-radius:12px"><a href="${site}${u}" style="display:inline-block;padding:13px 28px;${F}font-size:17px;font-weight:bold;text-decoration:none">${t}</a></td></tr></table>`,par=l=>l.map(t=>`<div style="margin-bottom:8px">${mEsc(t)}</div>`).join('');
  const[h,...first]=B[0]||[''],li=B.findIndex((b,i)=>i&&b.length>1&&/:$/.test(b[0])),pre=B.slice(1,li<0?undefined:li).flat(),isL=b=>b.length>1&&/:$/.test(b[0]),lists=li<0?[]:B.slice(li).filter(isL),end=li<0?[]:B.slice(li).filter(b=>!isL(b)).flat(),
    app=/אפליקציה/.test(h);// כשהכותרת על האפליקציה, הכפתור מוריד אותה
  const row=l=>{const m=/^(\p{Extended_Pictographic}[\p{Extended_Pictographic}\u200d\ufe0f]*)?\s*(?:([^:]{1,60}):\s*)?(.*)$/u.exec(l);return `<tr><td valign="top" width="34" style="padding:10px 0 10px 12px;font-size:22px;line-height:1.3">${m[1]||''}</td><td style="padding:10px 0;${F}font-size:16px;line-height:1.55">${m[2]?`<b>${mEsc(m[2])}</b><br>`:''}${mEsc(m[3])}</td></tr>`;};
  return{to:x.to,subject:x.subj||'TogetherToJoy - אתר להפקדות המשפחתיות לחתונות',name:x.from||'שמחות בלב שמח',...(x.replyTo?{replyTo:x.replyTo}:{}),text:`${x.own}\n\n${app?`הורדה לאנדרואיד: ${site}${APKP}\nלאתר`:'להציץ באתר'}: ${site}${off?`\n\nלהפסקת המיילים: ${off}`:''}`,
    html:`<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;background:#f8eee2"><table ${T} width="100%" style="background:#f8eee2"><tr><td align="center" style="padding:24px 12px"><table ${T} width="100%" style="max-width:560px;background:#ffffff"><tr><td style="background:#3b2415;padding:22px 28px"><table ${T}><tr><td style="padding-left:14px"><img src="${site}/icon-192.png" width="64" height="64" alt="" style="display:block;border:0"></td><td style="${F}color:#fdf6ec;font-size:25px;font-weight:bold"><span dir="ltr">TogetherToJoy</span><div style="font-size:16px;font-weight:normal;color:#e8ac7a">שמחות בלב שמח</div></td></tr></table></td></tr><tr><td style="padding:28px 28px 22px;${F}font-size:17px;line-height:1.6"><div style="font-size:25px;font-weight:bold;line-height:1.35;margin-bottom:12px">${mEsc(h)}</div>${par([...first,...pre])}${app?btn('הורדה לאנדרואיד',APKP):`${btn('להציץ באתר')}<div style="font-size:14px;color:#7a6250;margin-top:8px">אפשר להציץ עם נתוני הדגמה, בלי להירשם.</div>`}</td></tr><tr><td style="background:#f8eee2;padding:18px 0"><img src="${site}/shots/mail.jpg?v=bb35e5c1" width="560" alt="צילומי מסך מהאתר" style="display:block;width:100%;height:auto;border:0"></td></tr>${lists.map(list=>`<tr><td style="padding:24px 28px 8px;${F}font-size:20px;font-weight:bold">${mEsc(list[0].replace(/:$/,''))}</td></tr><tr><td style="padding:0 28px 18px"><table ${T} width="100%">${list.slice(1).map(row).join('')}</table></td></tr>`).join('')}${end.length||off?`<tr><td style="padding:20px 28px 26px;background:#fdf6ec;border-top:1px solid #ead9c6;${F}font-size:16px;line-height:1.6">${par(end)}${end.length?btn('לכניסה לאתר'):''}${off?`<div style="font-size:14px;margin-top:16px"><a href="${off}" style="color:#7a6250">להפסקת המיילים מהקופה הזאת</a></div>`:''}</td></tr>`:''}</table></td></tr></table></body></html>`};}
// הערכים שנכנסים לנוסחים. מי שלא רואה את הסכום הכללי מקבל את הנוסח בלי השורות האלה
export const tCtx=x=>({זוג:x.who||'משפחה יקרה',סכום:x.amt>0?mNis(x.amt):'',חודש:x.month||'',קופה:x.fundName||'',חתונה:x.ev||'החתונה הבאה',נצבר:x.sum>0?mNis(x.sum):'',יעד:x.goal>0?mNis(x.goal):'',נשאר:x.goal>0&&x.sum>=0?mNis(Math.max(0,x.goal-x.sum)):'',נקודה:x.at>0?mNis(x.at):'',תאריך:x.dt||'',אתר:'together-to-joy.chemed.workers.dev'});
// כפתור של תזכורת: כל זוג עם הסכום שלו
export const depBtn=a=>a>0?`כן, הפקדנו ${mNis(a)}`:'כן, הפקדנו';
// מה יש בתזכורת: שורה, כפתור עם הסכום שלהם, וקיצור לסכום אחר
export const depBits=a=>a>0?{hint:'כבר הפקדתם? לחיצה אחת כאן, וזה מתעדכן לבד:',btn:depBtn(a),btn2:'הפקדתם סכום אחר? לעדכון כאן'}:{btn:depBtn(a)};
export const MTEXT={
  // הודעה שהמנהל כתב
  note:x=>[x.subj||x.fundName||'TogetherToJoy',[],x.btn||'כניסה לקופה',x.who?`שלום ${x.who},`:'שלום,'],
  remind:x=>[`תזכורת קטנה: ההפקדה של ${x.month} 😊`,[`עוד לא ראינו את ההפקדה שלכם לחודש ${x.month}.`,'כבר הפקדתם? רק תעדכנו באתר וזהו.','ואם עוד לא, עכשיו זה זמן טוב.'],'לעדכון ההפקדה',x.who?`שלום ${x.who},`:'שלום,'],
  task:x=>TASKS[x.k](x),
  receipt:x=>['ההפקדה שלכם נרשמה 💛',[`קיבלנו ורשמנו: ${mNis(x.amt)} לחודש ${x.month}.`,'תודה רבה, ושנזכה לשמוח יחד.'],'כניסה לקופה',x.who?`שלום ${x.who},`:'שלום,'],
  order:x=>[`הוראות הקבע של ${x.month} נכנסו?`,[`לפי הרישום: ${mNis(x.amt)}.`,'לחיצה אחת מאשרת בקופה, ושולחת לכולם אישור במייל.'],'לאישור בלחיצה'],
  mile:x=>[...MILE[x.k](x),'לראות איך מתקדמים'],
  goal:()=>['הגענו ליעד! 🎉',['מזל טוב! הקופה מלאה.','תודה לכולם. מפקידים יחד, שמחים יחד.'],'כניסה לקופה'],
  engaged:x=>['מזל טוב! 🎉',[`יש אירוסין במשפחה, ומעכשיו חוסכים ל${x.ev||'חתונה'}.`,'שתהיה שעה טובה ומוצלחת!'],'כניסה לקופה'],
  near:x=>['החתונה מתקרבת! 💛',[`עוד 3 חודשים ל${x.ev||'חתונה'}, בעזרת השם.`,...(x.dt?[x.dt]:[]),'מי שיכול להוסיף קצת בחודשים האלה, זה הזמן.'],'לראות איך מתקדמים'],
  thanks:x=>['תודה לכולם! 💛',[x.sum?`יחד הפקדנו ${mNis(x.sum)} ל${x.ev||'חתונה'}.`:`יחד הפקדנו ל${x.ev||'חתונה'}.`,'שנזכה תמיד לשמוח יחד.'],'כניסה לקופה']};
export function mailOf(x,site){if(x.kind==='about')return aboutOf(x,site);const [subj0,lines0,btn0,title]=MTEXT[x.kind](x),btn=x.btn||btn0,lines=(x.own?String(x.own).split('\n'):lines0).filter(l=>l.trim()),off=x.tok?`${site}/off/${x.tok}`:'',subject=x.subj||subj0,ans=x.replyTo?'רוצים לשאול משהו? פשוט תשיבו למייל הזה.':'';
  const link=x.href||`${site}/${x.fund?`#/${MGO[x.kind==='task'?x.k:x.kind]||'home'}?f=${x.fund}`:''}`,f="font-family:Arial,'Segoe UI',sans-serif;color:#3b2415;text-align:right;";
  // כשהכפתור הראשי לא נכנס לאתר, תמיד יש גם קישור כניסה לקופה
  const two=x.link2&&x.btn2,into=x.href&&![x.href,two?x.link2:''].some(u=>u.includes('/#/'))?`${site}/${x.fund?`#/home?f=${x.fund}`:''}`:'',inT='לכניסה ולעדכון באתר';
  return{to:x.to,subject,name:x.from||'שמחות בלב שמח',...(x.replyTo?{replyTo:x.replyTo}:{}),
    text:[title||subject,'',...lines,'',...(x.hint?[x.hint]:[]),`${btn}: ${link}`,...(two?[`${x.btn2}: ${x.link2}`]:[]),...(into?[`${inT}: ${into}`]:[]),...(ans?['',ans]:[]),...(off?['',`להפסקת המיילים: ${off}`]:[])].join('\n'),
    html:`<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="UTF-8"></head><body style="margin:0;background:#f8eee2"><table role="presentation" dir="rtl" width="100%" cellpadding="0" cellspacing="0" style="background:#f8eee2"><tr><td align="center" style="padding:24px 12px"><table role="presentation" dir="rtl" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff"><tr><td style="background:#3b2415;padding:16px 28px"><table role="presentation" dir="rtl" cellpadding="0" cellspacing="0"><tr><td style="padding-left:12px"><img src="${site}/icon-192.png" width="52" height="52" alt="" style="display:block;border:0"></td><td style="${f}color:#fdf6ec;font-size:20px;font-weight:bold"><span dir="ltr">TogetherToJoy</span><div style="font-size:14px;font-weight:normal;color:#e8ac7a">שמחות בלב שמח</div></td></tr></table></td></tr><tr><td style="padding:28px;${f}font-size:17px;line-height:1.6"><div style="font-size:23px;font-weight:bold;line-height:1.35;margin-bottom:12px">${mEsc(title||subject)}</div>${lines.map(l=>`<div style="margin-bottom:8px">${mEsc(l)}</div>`).join('')}${x.hint?`<div style="margin-top:20px">${mEsc(x.hint)}</div>`:''}<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:${x.hint?8:20}px"><tr><td style="background:#e8ac7a;border-radius:12px"><a href="${link}" style="display:inline-block;padding:13px 28px;${f}font-size:17px;font-weight:bold;text-decoration:none">${btn}</a></td></tr></table>${[...(two?[[x.link2,x.btn2]]:[]),...(into?[[into,inT]]:[])].map(([u,t],i)=>`<div style="margin-top:${i?10:14}px;font-size:16px"><a href="${u}" style="color:#3b2415">${t}</a></div>`).join('')}</td></tr><tr><td style="padding:16px 28px 22px;border-top:1px solid #ead9c6;${f}font-size:14px;line-height:1.6;color:#7a6250">${x.fundName?`<div>${mEsc(x.fundName)}</div>`:''}${ans?`<div>${ans}</div>`:''}${off?`<a href="${off}" style="color:#7a6250">להפסקת המיילים מהקופה הזאת</a>`:x.test?'זה מייל ניסיון.':''}</td></tr></table></td></tr></table></body></html>`};}
