# המסכים החדשים: דף לכל זוג, כתיבה עם תצוגה, הסבר על האתר, ומילוי לפי הגמ״ח (גם מצילום)
import json,sys
from playwright.sync_api import sync_playwright
C=json.load(open('test/ctx.json'));O='http://localhost:8799';n=f=0
def ok(c,m):
    global n,f;n+=1
    if not c:f+=1;print('FAIL',m)
with sync_playwright() as p:
    b=p.chromium.launch();er=[]
    r=b.new_page(viewport={'width':524,'height':700});r.goto('file:///home/claude/ttj2/test/report.html');r.screenshot(path='test/report.png',full_page=True)
    for name,k in(('ph',dict(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)),('pc',dict(viewport={'width':1280,'height':860}))):
        x=b.new_context(locale='he-IL',**k);g=x.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:er.append(str(e)[:250]));g.on('console',lambda m:m.type=='error' and er.append('C '+m.text[:250]))
        W=lambda t=450:g.wait_for_timeout(t);E=g.evaluate;wide=lambda:E("document.documentElement.scrollWidth<=innerWidth+1")
        g.goto(O);W(500);E("startDemo()");W();ok('שמחות בלב שמח' in g.inner_text('.head .logo'),'tagline in logo');g.screenshot(path=f'test/n_{name}_home.png')
        E("session.mails=true;go('people')");W();ok('מנהל' in g.inner_text('.fam') and wide(),'family list');g.screenshot(path=f'test/n_{name}_people.png',full_page=True)
        g.click('.fam button >> nth=2');W();ok(E('location.hash')=='#/person/d3','couple address');g.screenshot(path=f'test/n_{name}_person.png',full_page=True);ok(wide() and 'לוי' in g.inner_text('#ttl'),'person page')
        g.click('details[data-s=sees] > summary');W(150);g.check('#see-names-d3');W();ok(E("users.find(u=>u.participant==='d3').names"),'permission from the person page')
        g.click('text=הזוג הבא');W();ok('ברגר' in g.inner_text('#ttl') and g.locator('details[data-s=sees]').get_attribute('open') is not None,'next couple, same section')
        g.reload();W(700);ok('ברגר' in g.inner_text('#ttl'),'refresh stays on the couple');E("session.mails=true;render()");W();g.fill('.addm .in','new1@example.com');g.click('.addm .btn');W();ok('ההזמנה נשלחה' in g.inner_text('#toast'),'added with invitation');g.check('[name=inv][value="0"]');g.fill('.addm .in','new2@example.com');g.click('.addm .btn');W();ok('ההזמנה' not in g.inner_text('#toast') and E("users.length")==7,'added quietly')
        g.click('text=איך ההזמנה תיראה');W();ok('צורפת לקופה' in g.frame_locator('.mprev iframe').locator('body').inner_text(),'invitation preview');g.click('.mprev .btn')
        g.click('main >> text=שליחת הודעה');W(700);ok('ברגר' in g.inner_text('main .lead') and g.locator('#mTo input').count()==3,'message to one couple')
        E("go('mail','remind~d4')");W(700);g.fill('#mBody','מילים שלי');W(400);fr=g.frame_locator('#mPrev').locator('body');ok('מילים שלי' in fr.inner_text() and 'משה' in fr.inner_text(),'live preview');ok(g.inner_text('#mFrom')=='מאת: TogetherToJoy - שמחות בלב שמח','default sender');g.select_option('#mBy','heb');W(400);ok(g.inner_text('#mFrom')=='מאת: שמחות בלב שמח','hebrew sender');ok(g.locator('#mBy option').count()==6,'six sender names');g.screenshot(path=f'test/n_{name}_mail.png',full_page=True);ok(wide(),'mail width')
        g.locator('#mPrev').scroll_into_view_if_needed();W(300);g.screenshot(path=f'test/n_{name}_prev.png');g.click('#mSend');W(200);yes=g.locator('[role=alertdialog] .btn >> nth=1');yes.click();W();ok('נשלחו 3' in g.inner_text('#toast'),'sent '+g.inner_text('#toast'))
        g.select_option('#mKind','about');W(700);ok('פתוח בנטפרי' in g.input_value('#mBody') and 'אז בניתי אותו' not in g.input_value('#mBody'),'about for the family');g.select_option('#mKind','free');W(700);g.click('#mSend');W(200);ok('צריך לכתוב' in g.inner_text('#toast'),'empty is stopped')
        E("go('tell')");W(700);ok('פתוח בנטפרי' in g.input_value('#tBody'),'netfree line');g.fill('#tBody',g.input_value('#tBody').replace('לרוגע של ההורים','ניסוח אחר'));W(400);ok('ניסוח אחר' in g.frame_locator('#tPrev').locator('body').inner_text(),'about preview');g.reload();W(700);ok('ניסוח אחר' in g.input_value('#tBody'),'edit is remembered');g.screenshot(path=f'test/n_{name}_tell.png',full_page=True);ok(wide(),'tell width')
        g.fill('#tTo','a@b.co, c@d.co');g.click('#tSend');W(200);yes.click();W();ok('נשלחו 2' in g.inner_text('#toast'),'about sent')
        # גמ״ח מתוך צילום
        E("localStorage.removeItem('ttj_demo');demo=null;startDemo()");W();E("change('x',()=>{state.history=[];state.carry=0})");W(900);E("go('gem')");W(200);g.set_input_files('#gF','test/report.png')
        g.wait_for_selector('#gRows',timeout=90000);t=g.inner_text('main');g.screenshot(path=f'test/n_{name}_gem.png',full_page=True)
        ok(E("gem.rows.map(r=>r.d.slice(5,7)+r.a+r.who).join()")=='06600לוי יעקב,06900כהן שמעון,07600לוי יעקב,07900כהן שמעון,08900כהן שמעון,09900כהן שמעון,09600לוי יעקב','screenshot read '+E("JSON.stringify(gem.rows)"))
        ok('3 חודשים של 1,500' in t and 'ממרץ 2026' in t and 'באוגוסט 2026 לא מופיעה' in t and 'הכול תואם' in t and wide(),'understood: '+t[:700])
        ok(E("JSON.stringify(gem.to)")=='{"לוי יעקב":[{"p":"d3","a":0}],"כהן שמעון":[{"p":"d2","a":0}]}','matched names')
        i=E("gem.R.P.findIndex(p=>p.who==='כהן שמעון')");g.locator('.gmap').nth(i).locator('text=לחלק').click();W(200);g.select_option(f'#g-{i}-1','d4');g.fill(f'#ga-{i}-1','300');g.press(f'#ga-{i}-1','Tab');W(200)
        g.click('#gGo');W(900);ok(E("state.history.filter(h=>monthKey(h.label)<=monthKey('ספטמבר 26')).reduce((a,h)=>a+rowSum(h),0)")==9900 and E("state.history[0].vals.d4")==300 and E("state.history[0].vals.d2")==600,'filled');ok(E("state.participants.map(p=>p.fixedMonthly).join()")=='0,600,600,300' and E('page')=='months','standing orders');g.screenshot(path=f'test/n_{name}_filled.png',full_page=True)
        E("go('gem')");g.fill('#gT','20/09/2026, 700.0 ₪ - הפקדה בהו"ק שולם ע\'\'י - לוי יעקב\nיתרת הפקדותיך 99 ₪');g.click('text=קריאת הטקסט');W(200);ok('באתר 600' in g.inner_text('main').replace('\u00a0',' ') and 'בגמ״ח 700' in g.inner_text('main').replace('\u00a0',' '),'difference shown')
        x.close()
    print(er[:6]);print(f'new {n-f}/{n}')
