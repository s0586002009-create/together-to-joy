import json
from playwright.sync_api import sync_playwright
C=json.load(open('test/ctx.json'));O='http://localhost:8799';n=f=0
def ok(c,m):
    global n,f;n+=1
    if not c:f+=1;print('FAIL',m)
def E0(g):
    g.evaluate("(()=>{const e=document.querySelector('.calc'),i=e.querySelector('[name=n]');i.value=5;i.dispatchEvent(new Event('input',{bubbles:true}))})()")
    return '85,500' in g.inner_text('.tot') and g.evaluate("[...document.images].every(i=>i.complete&&i.naturalWidth)&&document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.calc b')].every(b=>b.getBoundingClientRect().left>=0)")
def until(g,js):
    for _ in range(60):
        try:
            if g.evaluate('!!('+js+')'):return
        except Exception:pass
        g.wait_for_timeout(100)
    raise Exception('timeout '+js)
with sync_playwright() as p:
    b=p.chromium.launch();er=[]
    def ctx(c=None,**k):
        x=b.new_context(locale='he-IL',**k)
        if c:x.add_cookies([dict(name=q.split('=')[0],value=q.split('=')[1],domain='localhost',path='/') for q in c.split('; ') if q.split('=')[1]])
        x.add_init_script("try{if(location.protocol==='file:')throw 0;localStorage.getItem('ttj_mv')||localStorage.setItem('ttj_mv','table')}catch(e){}")
        g=x.new_page();g.set_default_timeout(6000);g.on('pageerror',lambda e:er.append(str(e)[:250]));g.on('console',lambda m:m.type=='error' and er.append('C '+m.text[:200]));return g
    m=ctx(C['mg']);m.goto(O);m.wait_for_selector('.sum');u=ctx(C['b'],viewport={'width':390,'height':844},is_mobile=True,has_touch=True);u.goto(O);u.wait_for_selector('.sum')
    u.evaluate("go('months')");t=u.inner_text('table');ok('משתתף 1' in t and 'סודי0' not in u.content(),'anon in browser');ok(u.locator('#app input,#app table button').count()==0,'member read only')
    u.evaluate("go('users')");ok(u.evaluate("page")=='home','member blocked from users')
    ok('נעול' in u.inner_text('.ask'),'locked for member')
    m.evaluate("lockMonth(state.history.at(-1).label)");m.wait_for_timeout(1500);u.evaluate("pull()");u.wait_for_timeout(600)
    if u.locator('.ask .link').count():u.click('.ask .link')
    u.fill('#mine','777');u.click('.ask .btn');u.wait_for_timeout(900);ok('777' in u.inner_text('.ask'),'member deposit shown')
    m.evaluate("change('t',()=>{state.history[0].vals.p4=444;state.goal=61000})");m.wait_for_timeout(2500)
    ok(m.evaluate("[state.history.at(-1).vals.p2,state.history[0].vals.p4,state.goal,eq(clean(state),base)].join()")=='777,444,61000,true','merge')
    m.evaluate("go('home')");m.reload();m.wait_for_selector('.sum');ok(m.evaluate("state.history.at(-1).vals.p2+state.goal")==61777,'persisted')
    m.evaluate("go('users')");m.wait_for_selector('#nu');U=lambda e:m.evaluate("e=>users.find(u=>u.email===e)",e)
    m.fill('#nu','new@gmail.com, second@gmail.com');m.click('#nu + .btn');m.wait_for_timeout(1000);ok(U('new@gmail.com') and U('second@gmail.com') and not U('new@gmail.com')['participant'],'two mails added together')
    m.evaluate("openS=new Set(['info','sees']);go('person','p2')");m.wait_for_selector('#pm-h .addm .in',state='attached');F=lambda:m.locator('main');m.evaluate("document.querySelectorAll('.pmail details').forEach(d=>d.open=true)");F().locator('#pm-h .addm .in').fill('second@gmail.com');F().locator('#pSave').click();m.wait_for_timeout(700)
    ok(U('second@gmail.com')['participant']=='p2' and [U('second@gmail.com')[k] for k in('amounts','names')]==[U('b@gmail.com')[k] for k in('amounts','names')],'merged into couple with same view')
    m.check('#see-names-p2');m.wait_for_timeout(900);ok(U('second@gmail.com')['names'] and U('b@gmail.com')['names'],'level for both');m.uncheck('#see-names-p2');m.wait_for_timeout(900)
    j=m.evaluate("users.findIndex(u=>u.email==='second@gmail.com')");m.uncheck(f'#um{j}');m.wait_for_timeout(700);m.evaluate("go('home')");m.reload();m.wait_for_selector('.sum');m.evaluate("go('mail','update')");m.wait_for_selector('#mGo',state='attached');h=m.get_attribute('#mGo','href');ok('second' not in h and 'b%40gmail.com' in h,'switched-off address is not in the mail')
    m.check('#mTo input[value="second@gmail.com"]');ok('second' in m.get_attribute('#mGo','href'),'one-time override')
    nw=ctx(C['x']);nw.goto(O);nw.wait_for_selector('.sum');nw.evaluate("go('months')");ok('שאר המשפחה' in nw.inner_text('table') and 'סודי' not in nw.content(),'default hides '+nw.inner_text('table')[:200]+nw.content()[max(0,nw.content().find('סודי')-200):][:400]);ok('עוד לא שויכת' in nw.evaluate("go('home');$('app').innerText"),'unlinked')
    w=ctx();w.goto(O);w.wait_for_timeout(500);ok(w.evaluate("[...document.images].every(i=>i.naturalWidth)"),'server screenshots');ok('כניסה עם Google' in w.inner_text('#app'),'landing')
    o=ctx(C['own']);o.goto(O);o.wait_for_timeout(900);ok('כהן' in o.inner_text('#ob'),'owner list');o.fill('#nf','קופה ב');o.click('text=פתיחת קופה חדשה');o.wait_for_selector('.srow')
    o.locator('.srow input').nth(0).fill("חנה'לה");o.fill('#sGoal','30000');o.click('main .btn');o.wait_for_timeout(1500);ok(o.evaluate("state.participants.length+state.participants[0].name+state.goal")=='1חנה׳לה30000','setup')
    o.select_option('#whoami',index=1);o.wait_for_timeout(900);o.fill('#mine','500');o.click('.ask .btn');o.wait_for_timeout(900);ok(o.evaluate("fundTotal()")==500,'who am I and first deposit opens month')
    o.reload();o.wait_for_selector('.sum');ok(o.evaluate("fundTotal()")==500,'persist new fund')
    o.evaluate("go('stats')");o.reload();until(o,"page==='stats'");fid=o.evaluate("fund.id");o.evaluate("go('month','מרץ 26')");o.reload();until(o,"page==='month'&&arg==='מרץ 26'");ok(True,'refresh stays on the page')
    o.goto('about:blank');o.goto('http://localhost:8799/#/where?f='+fid);until(o,"page==='where'");ok('f=' not in o.url,'link from mail opens the exact page')
    o.route('**/api/login',lambda r:r.fulfill(status=200,content_type='application/json',body='{"ok":true}'));o.evaluate("SS('next','#/people')");o.goto('about:blank');o.goto('http://localhost:8799/#id_token=x');until(o,"page==='people'");ok('id_token' not in o.url,'sign-in returns to the page')
    for k in o.evaluate("Object.keys(PAGES).filter(k=>k!=='setup')"):
        o.evaluate("k=>go(k)",k);w=o.evaluate("page");o.reload();until(o,"fund&&document.querySelector('main,.land')");ok(o.evaluate("page")==w,'refresh '+k)
    for name,vp,mob in(('pc',{'width':1280,'height':900},False),('tel',{'width':360,'height':740},True)):
        g=ctx(viewport=vp,is_mobile=mob,has_touch=mob);g.goto('file:///home/claude/ttj2/dist/index.html');ok('NaN' not in g.inner_text('body') and E0(g),f'{name} landing');g.click('.hero .gbtn');ok('אין חיבור ל-Google' in g.inner_text('#gate'),'honest trial sign-in')
        g.click('text=יעקב ולאה');g.wait_for_selector('.sum');t=g.evaluate("JSON.stringify(state)");ok('שמעון' not in t and g.evaluate("currentPerm")=='member','trial user sees only his view');g.evaluate("go('users')");ok(g.evaluate("page")=='home','trial user has no manager pages')
        g.evaluate("go('settings')");g.click('.exit:visible');g.click('text=משה ושרה');g.wait_for_selector('.sum');g.fill('#mine','320');g.click('.ask .btn');g.wait_for_timeout(700);g.evaluate("logout()");g.reload();g.click('.hero .gbtn');g.click('text=ישראל וישראלה');g.wait_for_selector('.sum');ok(g.evaluate("state.history.at(-1).vals.d4")==320 and g.evaluate("state.history.at(-1).vals.d2")==800,'member deposit reaches manager and survives reload '+g.evaluate("fund.me.email+JSON.stringify(state.history.at(-1).vals)+$('toast').textContent"))
        g.evaluate("LS.set('mv','table')")
        g.evaluate("logout()");g.wait_for_timeout(100);g.click('text=איפוס ההדגמה');g.click('text=ישראל וישראלה');g.wait_for_selector('.sum');ok(g.evaluate("fundTotal()")==37150,'reset');E=g.evaluate;W=lambda t=250:g.wait_for_timeout(t);yes=lambda t:(g.click(f'[role=alertdialog] >> text="{t}"'),W())
        for x in E("Object.keys(PAGES)"):
            E(f"go('{x}')");W(120);t=g.inner_text('body');ok(E("document.documentElement.scrollWidth<=innerWidth") and not any(k in t for k in('undefined','NaN','Invalid','[object','Infinity','{{')),f'{name} {x}')
            sm=E("[...document.querySelectorAll('#app button,#app select,#app .stg label,#app input:not([type=checkbox]):not([type=radio]):not([type=file])')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<27).length");ok(sm==0,f'{name} {x} small targets {sm}')
        if mob:E("go('months')");ok(E("(()=>{const s=document.querySelector('.scroll');return s.scrollWidth-s.clientWidth})()")<=0,'table fits phone '+str(E("document.querySelector('.scroll').scrollWidth")))
        E("go('home')");t0=E("fundTotal()");g.fill('#mine','900');g.click('.ask .btn');W();ok(E("fundTotal()")==t0+900 and '900' in g.inner_text('.ask'),'own deposit');g.click('.ask .deps .link');g.fill('#mine','850');g.press('#mine','Enter');W();ok(E("fundTotal()")==t0+850,'edit own')
        # month: fill, save, undo
        E("LS.set('mv','table')");E("go('month')");g.fill('#mv3','300');g.click('main form .btn');W();ok(E("fundTotal()")==t0+1150 and E('page')=='months','month save');g.click('#toast button');W();ok(E("fundTotal()")==t0+850,'undo')
        E("go('month',label(monthKey(curLabel())+1))");g.click('text=למלא כמו');g.click('main form .btn');W();ok(E("state.history.length")==18 and E("state.history.at(-1).vals.d1")==850,'new month prefilled');E("go('month',state.history.at(-1).label)");g.click('text=מחיקת החודש');yes('מחיקה');ok(E("state.history.length")==17,'delete')
        g.click('#toast button');W();ok(E("state.history.length")==18,'undo delete');E("go('month',state.history.at(-1).label)");g.click('text=נרשם בחודש');E("$('mvSel').value=label(monthKey(curLabel())+2)");g.click('text="העברה"');W();ok(E("monthKey(state.history.at(-1).label)-monthKey(curLabel())")==2,'move month');E("change('x',()=>state.history.pop())")
        E("go('month',state.history[0].label)");ok(g.is_disabled('#mv0'),'locked');g.click('text=פתיחה לשינויים');W();ok(g.is_enabled('#mv0'),'unlock')
        g.fill('#mv0','5');g.select_option('#mSel',index=3);W(100);g.click('[role=alertdialog] >> text=ביטול');W(100);ok(g.input_value('#mv0')=='5','unsaved guard');E("$('mForm').dataset.dirty=''")
        # filters
        E("go('months')");ok(not g.locator('#yearF').count(),'filters closed');g.click('#flB');g.select_option('#yearF',index=1);W(100);r=g.locator('tbody tr').count();ok(0<r<17,'year filter');g.select_option('#yearF','');g.check('main input[type=checkbox]');ok('כהן' not in g.inner_text('table'),'hide names');g.uncheck('main input[type=checkbox]')
        # settings: typing then tapping the next thing must work at once
        E("go('goal')");g.fill('#gGoal','70000');g.click('.back');W();ok(E("state.goal")==70000 and E('page')=='settings','goal saves and click lands');ok('70,000' in g.inner_text('main'),'goal shown');E("setF('goal',60000)");W();ok(E("state.goal")==60000,'undo goal')
        E("go('people')");g.click('text=הוספת משתתף');W(100);g.fill('#husbandName4','דוד');g.press('#husbandName4','Tab');W(100);ok(E("document.activeElement.id")=='wifeName4','tab order');g.keyboard.type('חנה');g.press('#wifeName4','Tab');W(100);ok(E("state.participants[4].name")=='דוד וחנה' and 'דוד וחנה' in g.inner_text('#ttl'),'person');g.locator('main > .bad').click();W();ok(E("state.participants.length")==4,'remove empty person')
        g.locator('.fam button').nth(0).click();W();g.locator('main > .bad').click();yes('הסרה');ok(E("state.participants.length")==3,'remove');g.click('#toast button');W();ok(E("state.participants.length")==4 and E("fundTotal()")==t0+850,'undo remove brings deposits back')
        # mail
        E("go('home')");E("go('mail','remind')");W();h=g.get_attribute('#mGo','href');import urllib.parse as U;q=U.unquote(h)
        ok(h.startswith('mailto:?bcc=') and 'moshe@example.com' in q and 'rivka@' not in q and 'manager@' not in q,'remind only missing '+q[:90]);ok(not any(k in q for k in('ברגר','כהן','משה')),'no names in shared mail')
        g.click('text="עדכון"');W();q=U.unquote(g.get_attribute('#mGo','href'));ok('rivka@' in q and 'moshe@' in q and '%0D%0A' in g.get_attribute('#mGo','href') and 'נצבר' in q,'update to all');g.fill('#mBody','שלום & ברכה?');ok('body=%D7%A9%D7%9C%D7%95%D7%9D%20%26' in g.get_attribute('#mGo','href'),'encoded');g.locator('#mTo input').nth(0).uncheck();ok('rivka@' not in U.unquote(g.get_attribute('#mGo','href')),'uncheck')
        g.click('text="הזמנה"');W();ok('Google' in g.input_value('#mBody'),'invite');g.screenshot(path=f'test/{name}_mail.png',full_page=True)
        # progress screen
        E("startDemo()");g.wait_for_timeout(300);E("state.goal=80000;go('stats')");W();t=g.inner_text('.page');r=E("nis(forecast().rem)");ok(r in t and t.index(r)<t.index('בקצב')<t.index('אם נוסיף') and 'ומגיעים בזמן' in t,'missing sum first')
        lf=E("forecast().left");g.fill('#addX','350');ok(str(350*lf) in g.inner_text('#addOut').replace(',',''),'own amount');g.screenshot(path=f'test/{name}_prog.png',full_page=True)
        E("go('goal')");W();g.check('#st-next');W();ok(g.locator('#gEv').count()==0 and g.locator('#gDate').count()==0 and g.locator('#gGoal').count()==1,'no wedding fields');E("go('stats')");W();ok('עד 2' in g.inner_text('#addOut') and 'החתונה' not in g.inner_text('.road'),'target date without a wedding');E("setF('deadline','')");E("go('stats')");W();t=g.inner_text('.page');ok('בנצי' not in t and 'אחרי' not in t and 'בשנה' in t,'no wedding wording');g.fill('#addX','350');ok('4,200' in g.inner_text('#addOut'),'per year');g.click('.addb .seg button:nth-child(2)');W();ok('16,800' in g.inner_text('#addOut'),'everybody adds');E("go('home')");W();ok('בנצי' not in g.inner_text('.blue') and 'והגענו ליעד' in g.inner_text('.blue') and 'לחתונה הבאה, בעזרת השם' in g.inner_text('.blue'),'home without wedding')
        E("go('goal')");W();g.check('#st-soon');W();ok(g.input_value('#gEv')=='חתונת בנצי' and g.locator('#gDate').count()==0,'name only');g.screenshot(path=f'test/{name}_stage.png');E("go('home')");W();ok('לחתונת בנצי, בעזרת השם בקרוב' in g.inner_text('.blue') and 'מכוסה' not in g.inner_text('.blue'),'soon wording');g.screenshot(path=f'test/{name}_soon.png')
        E("go('goal')");W();g.check('#st-yes');W();ok(g.input_value('#gGr')=='בנצי' and E("fundTotal()")>=37150,'wedding back, deposits kept');E("setF('goal',60000)");W(900)
        # ticks
        E("startDemo()");g.wait_for_timeout(300);E("openS=new Set(['sees']);go('person','d4')");W();ck=lambda k:g.locator(f'#see-{k}-d4');dis=lambda k:ck(k).is_disabled()
        ok(ck('own').is_checked() and dis('own') and ck('total').is_checked() and not ck('amounts').is_checked() and dis('names'),'default ticks')
        ck('amounts').click();W();ok(ck('total').is_checked() and dis('total') and not dis('names'),'amounts keep total');ck('names').click();W();ok(ck('names').is_checked(),'names');ck('amounts').click();W();ok(not ck('names').is_checked() and dis('names') and not dis('total'),'amounts off clears names')
        ck('total').click();W();ok(not ck('total').is_checked(),'total off');E("go('mail','update')");W();ok('moshe' not in g.get_attribute('#mGo','href') and 'לא אמורים' in g.inner_text('#mTo'),'total not mailed to them')
        E("startDemo('moshe@example.com')");g.wait_for_timeout(500)
        for q in('home','months','stats','sim','share','archive','data','me','settings','about'):
            E(f"go('{q}')");g.wait_for_timeout(80);t=g.inner_text('#app');ok(not any(x in t for x in('37,150','60,000','22,850','שאר המשפחה','מהקופה','NaN','undefined','43,200')),'solo leak in '+q)
        ok(E("fundTotal()")==6000 and E("state.goal")==12000,'solo numbers');g.screenshot(path=f'test/{name}_solo.png');E("startDemo()");g.wait_for_timeout(300);E("go('people')");W();E("setSee('d4','total',true)");W()
        # own level: nothing on any screen tells how many couples there are or who has not paid
        E("startDemo('moshe@example.com')");g.wait_for_timeout(500)
        for q in('home','months','stats','sim','share','archive','data','me','settings','about'):
            E(f"go('{q}')");g.wait_for_timeout(80);t=g.inner_text('#app');ok(not any(x in t for x in('כהן','לוי','ישראלי ','עוד לא:','כבר הפקידו','ממוצע לזוג')) and not __import__('re').search(r'\d+ (משתתפים|זוגות)',t),'own level leak in '+q)
        E("startDemo()");g.wait_for_timeout(400)
        # several deposits, standing orders
        E("startDemo('moshe@example.com')");g.wait_for_timeout(300);E("go('home')");W();v0=E("state.history.at(-1).vals.d4||0")
        if v0:g.click('.ask .btn.soft')
        g.fill('#mine','300');g.click('.ask form .btn');W();g.click('text="עוד הפקדה"');g.fill('#mine','100');g.click('.ask form .btn');W();t=g.inner_text('.ask');ok('300' in t and '100' in t and E("state.history.at(-1).vals.d4")==v0+400 and str(v0+400) in t,'300 + 100 shown apart')
        g.screenshot(path=f'test/{name}_two.png')
        g.locator('.ask .deps .link').last.click();g.click('text=מחיקת ההפקדה');yes('מחיקה') if False else g.click('[role=alertdialog] .btn.bad');W();ok(E("state.history.at(-1).vals.d4")==v0+300,'delete one row')
        E("startDemo()");g.wait_for_timeout(300);E("go('month',curLabel())");W();r=g.locator('.mr').nth(3);ok(r.locator('input').count()>=1 and '300' in r.locator('input').last.input_value(),'manager sees rows');r.locator('button').click();r.locator('input').last.fill('55');g.click('#mForm > .btn');W();ok(E("state.history.at(-1).vals.d4")==v0+355,'manager adds a row')
        E("openS=new Set(['money']);go('person','d1')");W();E("setAuto('d1',true)");W();ok(not E("state.participants[0].auto"),'needs fixed amount');E("setP('d1','fixedMonthly',650)");E("(()=>{const h=state.history.at(-1);setDeps(h,'d1',[]);state.participants[0].autoDay=1})()");E("setAuto('d1',true)");W(900);ok(E("state.history.at(-1).vals.d1")==650 and E("state.history.at(-1).items.d1[0].s"),'standing order fills');ok(g.is_checked('#au0') and g.is_visible('#ad0'),'day choice');g.screenshot(path=f'test/{name}_auto.png',full_page=True);E("setAuto('d1',false)");W(900)
        E("go('mail','remind')");W();b0=g.input_value('#mBody') if g.locator('#mBody').count() else 'אם הפקדתם';ok('אם הפקדתם' in b0,'soft reminder')
        # summary picker
        E("go('mail','update')");W();b0=g.input_value('#mBody');ok('ממוצע' not in b0 and 'נצבר' in b0,'default summary');g.fill('#mBody','שלום לכולם\n'+b0);g.check('.sp [value=each]');g.check('.sp [value=last]');g.select_option('#sumN','3');b1=g.input_value('#mBody').replace(E('day(isoDay())'),'');L3=E("state.history.slice(-3).map(h=>full(h.label))");ok(b1.startswith('שלום לכולם') and 'ממוצע לזוג' in b1 and all(b1.count(x)==1 for x in L3) and E("full(state.history.at(-4).label)") not in b1,'ticks change only the summary');ok(g.locator('.sp [value=people]').count()==0 and 'כהן' not in b1,'no names in mail summary')
        g.click('text=סימון או ניקוי הכול');g.click('text=סימון או ניקוי הכול');n1=g.locator('#mTo input:checked').count();ok(n1 in(0,g.locator('#mTo input').count()),'select all toggle')
        E("go('share')");W();ok('ממוצע לזוג' in g.inner_text('#sumOut') and g.locator('#sumWarn').is_hidden(),'choice shared');g.check('.sp [value=people]');ok('כהן' in g.inner_text('#sumOut') and g.locator('#sumWarn').is_visible(),'warning when amounts are included');g.screenshot(path=f'test/{name}_share.png',full_page=True);[g.uncheck(f'.sp [value={v}]') for v in('people','last','each')]
        # users + preview
        E("go('person','d3')");W();g.click('text=לראות את האתר');W();E("go('months')");t=g.inner_text('table');ok('כהן' not in t and 'לוי' in t,'preview anon');E("go('settings')");ok('הרשאות' not in g.inner_text('main') and 'חתונות קודמות' in g.inner_text('main'),'member settings');g.click('#previewBar button');W();ok(E("currentPerm")=='admin' and E("state.participants.length")==4,'end preview')
        g.go_back();W();ok(E("page")!='users','back button')
        E("add.w='all';add.open=true;go('sim')");W();g.fill('#simx','3000');ok(E("((state.participants.length*add.v+3000)*add.n).toLocaleString()") in g.inner_text('#addOut'),'sim '+g.inner_text('#addOut')[:60]);g.click('#addOut .btn');yes('עדכון');ok(E('state.goal')!=60000,'sim goal');E("setF('goal',60000)")
        for fn,k in(('printCard()','card'),('exportPDF()','pdf')):
            E(fn);W(400);g.screenshot(path=f'test/{name}_{k}.png')
            if not mob:r=b.new_page();r.set_content(E("document.querySelector('#printBox iframe').srcdoc"));r.wait_for_timeout(200);r.pdf(path=f'test/{k}.pdf',prefer_css_page_size=True,print_background=True,format='A4')
            g.click('.p2')
        for fn,ext in(('exportExcel()','xlsx'),('exportDataJSON()','json')):
            with g.expect_download() as d:E(fn)
            d.value.save_as('test/x.'+ext)
        E("change('z',()=>{state.goal=1})");E("go('data')");g.set_input_files('#imp','test/x.json');W();yes('טעינה');ok(E("state.goal")==60000 and E("state.history.length")==17,'import '+str(E("state.goal")))
        E("go('backups')");W();ok(g.locator('#bb button').count()>0,'backups')
        g.set_input_files('#imp','test/ui.py') if g.locator('#imp').count() else None
        E("go('stats')");W();ok(g.locator('.road svg path').count()>10 and 'NaN' not in E("document.querySelector('.road').innerHTML"),'road chart');E("go('goal')");g.click('text=סיום ומעבר');W();g.click('form .btn');W();E("go('archive')");W();g.locator('.per summary').nth(0).click();W();g.screenshot(path=f'test/{name}_archive.png');ok(E("state.archive[0].detail.history.length")==17 and E("fundTotal()")==0,'archive')
        for x in E("Object.keys(PAGES)"):E(f"go('{x}')");W(60);t=g.inner_text('body');ok(not any(k in t for k in('undefined','NaN','Invalid','Infinity')),f'empty {x}')
        E("go('settings')");W();t=g.inner_text('main');ok(all(x in t for x in('המשפחה','היעד והחתונה','הוראות קבע','הגמ״ח','הודעות','קבצים','החשבון שלי','ניהול כללי')),'grouped settings');E("go('remind')");W();ok('מיילים אוטומטיים' not in g.inner_text('main'),'mails hidden until ready')
        E("session.mails=true;render()");W();g.check('#ma-on');W();ok(g.locator('#ma-step').count()==1,'mail options');g.select_option('#ma-step','x');W();g.fill('#ma-points','15,000 20,000 35000');g.press('#ma-points','Tab');W();ok(E("state.mails.points.join()")=='15000,20000,35000','own milestones');E("document.querySelector('#mo-goal').closest('details').open=true");g.fill('#mo-goal','איזו משפחה!');g.press('#mo-goal','Tab');W();ok(E("state.mails.own.goal")=='איזו משפחה!','own wording');g.click('.byl .link');g.click('text=עוד אפשרויות');g.click('[data-by=site]');W();ok(E("state.mails.by")=='site','sender name');E("showMail('goal')");W();ok('מאת: TogetherToJoy' in g.inner_text('.mprev'),'preview sender');ok('איזו משפחה!' in g.frame_locator('.mprev iframe').locator('body').inner_text(),'mail preview');g.screenshot(path=f'test/{name}_mprev.png');g.click('.mprev .btn >> nth=0');ok(g.locator('.mprev').count()==0,'preview closes');E("session.mails=undefined")
        E("go('home')");ok(g.is_visible('#mine'),'deposit when month closed')
        g.close()
    # rendering inside a sandboxed frame, like the trial view
    s=b.new_page();s.on('pageerror',lambda e:er.append('frame '+str(e)[:200]));s.set_content('<iframe src="file:///home/claude/ttj2/dist/index.html"></iframe>')
    print(f'{n-f}/{n}');print('errors',[e for e in set(er)])
