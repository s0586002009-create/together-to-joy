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
export const MTEXT={
  remind:x=>[`תזכורת קטנה: ההפקדה של ${x.month} 😊`,[`עוד לא ראינו את ההפקדה שלכם לחודש ${x.month}.`,'כבר הפקדתם? רק תעדכנו באתר וזהו.','ואם עוד לא, עכשיו זה זמן טוב.'],'לעדכון ההפקדה',x.who?`שלום ${x.who},`:'שלום,'],
  task:x=>TASKS[x.k](x),
  mile:x=>[...MILE[x.k](x),'לראות איך מתקדמים'],
  goal:()=>['הגענו ליעד! 🎉',['מזל טוב! הקופה מלאה.','תודה לכולם. מפקידים יחד, שמחים יחד.'],'כניסה לקופה'],
  engaged:x=>['מזל טוב! 🎉',[`יש אירוסין במשפחה, ומעכשיו חוסכים ל${x.ev||'חתונה'}.`,'שתהיה שעה טובה ומוצלחת!'],'כניסה לקופה'],
  near:x=>['החתונה מתקרבת! 💛',[`עוד 3 חודשים ל${x.ev||'חתונה'}, בעזרת השם.`,'מי שיכול להוסיף קצת בחודשים האלה, זה הזמן.'],'לראות איך מתקדמים'],
  thanks:x=>['תודה לכולם! 💛',[x.sum?`יחד הפקדנו ${mNis(x.sum)} ל${x.ev||'חתונה'}.`:`יחד הפקדנו ל${x.ev||'חתונה'}.`,'שנזכה תמיד לשמוח יחד.'],'כניסה לקופה']};
export function mailOf(x,site){const [subject,lines0,btn,title]=MTEXT[x.kind](x),lines=(x.own?String(x.own).split('\n'):lines0).filter(l=>l.trim()),off=x.tok?`${site}/off/${x.tok}`:'',ans=x.replyTo?'רוצים לשאול משהו? פשוט תשיבו למייל הזה.':'';
  const link=`${site}/${x.fund?`#/${MGO[x.kind==='task'?x.k:x.kind]||'home'}?f=${x.fund}`:''}`,f="font-family:Arial,'Segoe UI',sans-serif;color:#3b2415;text-align:right;";
  return{to:x.to,subject,name:x.replyTo&&x.from?`${x.from}, דרך TogetherToJoy`:'TogetherToJoy',...(x.replyTo?{replyTo:x.replyTo}:{}),
    text:[title||subject,'',...lines,'',`${btn}: ${link}`,...(ans?['',ans]:[]),...(off?['',`להפסקת המיילים: ${off}`]:[])].join('\n'),
    html:`<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="UTF-8"></head><body style="margin:0;background:#f8eee2"><table role="presentation" dir="rtl" width="100%" cellpadding="0" cellspacing="0" style="background:#f8eee2"><tr><td align="center" style="padding:24px 12px"><table role="presentation" dir="rtl" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff"><tr><td style="background:#3b2415;padding:16px 28px"><table role="presentation" dir="rtl" cellpadding="0" cellspacing="0"><tr><td style="padding-left:12px"><img src="${site}/icon-192.png" width="52" height="52" alt="" style="display:block;border:0"></td><td style="${f}color:#fdf6ec;font-size:20px;font-weight:bold"><span dir="ltr">TogetherToJoy</span><div style="font-size:14px;font-weight:normal;color:#e8ac7a">שמחות בלב שמח</div></td></tr></table></td></tr><tr><td style="padding:28px;${f}font-size:17px;line-height:1.6"><div style="font-size:23px;font-weight:bold;line-height:1.35;margin-bottom:12px">${mEsc(title||subject)}</div>${lines.map(l=>`<div style="margin-bottom:8px">${mEsc(l)}</div>`).join('')}<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:20px"><tr><td style="background:#e8ac7a;border-radius:12px"><a href="${link}" style="display:inline-block;padding:13px 28px;${f}font-size:17px;font-weight:bold;text-decoration:none">${btn}</a></td></tr></table></td></tr><tr><td style="padding:16px 28px 22px;border-top:1px solid #ead9c6;${f}font-size:14px;line-height:1.6;color:#7a6250">${x.fundName?`<div>${mEsc(x.fundName)}</div>`:''}${ans?`<div>${ans}</div>`:''}${off?`<a href="${off}" style="color:#7a6250">להפסקת המיילים מהקופה הזאת</a>`:x.test?'זה מייל ניסיון.':''}</td></tr></table></td></tr></table></body></html>`};}
