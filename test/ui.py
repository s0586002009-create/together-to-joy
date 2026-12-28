import json
from playwright.sync_api import sync_playwright
C=json.load(open('test/ctx.json'));O='http://localhost:8799';n=f=0
def ok(c,m):
    global n,f;n+=1
    if not c:f+=1;print('FAIL',m)
def E0(g):
    g.evaluate("(()=>{const e=document.querySelector('.calc'),i=e.querySelector('[name=n]');i.value=5;i.dispatchEvent(new Event('input',{bubbles:true}))})()")
    return '87,000' in g.inner_text('.tot') and g.evaluate("[...document.images].every(i=>i.complete&&i.naturalWidth)&&document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.calc b')].every(b=>b.getBoundingClientRect().left>=0)")
with sync_playwright() as p:
    b=p.chromium.launch();er=[]
    def ctx(c=None,**k):
        x=b.new_context(locale='he-IL',**k)
        if c:x.add_cookies([dict(name=q.split('=')[0],value=q.split('=')[1],domain='localhost',path='/') for q in c.split('; ') if q.split('=')[1]])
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
    m.reload();m.wait_for_selector('.sum');ok(m.evaluate("state.history.at(-1).vals.p2+state.goal")==61777,'persisted')
    m.evaluate("go('users')");m.wait_for_selector('#nu');k=m.locator('#ub details').count();m.fill('#nu','new@gmail.com');m.click('#ub form .btn');m.wait_for_timeout(700);ok(m.locator('#ub details').count()==k+1,'user added')
    i=m.evaluate("users.findIndex(u=>u.email==='new@gmail.com')");m.locator('#ub summary').nth(i).click();m.select_option(f'#ul{i}','anon');m.wait_for_timeout(600);ok(m.evaluate(f"users[{i}].amounts&&!users[{i}].names"),'level anon');m.select_option(f'#ul{i}','own');m.wait_for_timeout(600)
    nw=ctx(C['x']);nw.goto(O);nw.wait_for_selector('.sum');nw.evaluate("go('months')");ok('שאר המשפחה' in nw.inner_text('table') and 'סודי' not in nw.content(),'default hides');ok('עוד לא שויכת' in nw.evaluate("go('home');$('app').innerText"),'unlinked')
    w=ctx();w.goto(O);w.wait_for_timeout(500);ok(w.evaluate("[...document.images].every(i=>i.naturalWidth)"),'server screenshots');ok('כניסה עם Google' in w.inner_text('#app'),'landing')
    o=ctx(C['own']);o.goto(O);o.wait_for_timeout(900);ok('כהן' in o.inner_text('#ob'),'owner list');o.fill('#nf','קופה ב');o.click('text=פתיחת קופה חדשה');o.wait_for_selector('.srow')
    o.locator('.srow input').nth(0).fill("חנה'לה");o.fill('#sGoal','30000');o.click('main .btn');o.wait_for_timeout(1500);ok(o.evaluate("state.participants.length+state.participants[0].name+state.goal")=='1חנה׳לה30000','setup')
    o.select_option('#whoami',index=1);o.wait_for_timeout(900);o.fill('#mine','500');o.click('.ask .btn');o.wait_for_timeout(900);ok(o.evaluate("fundTotal()")==500,'who am I and first deposit opens month')
    o.reload();o.wait_for_selector('.sum');ok(o.evaluate("fundTotal()")==500,'persist new fund')
    for name,vp,mob in(('pc',{'width':1280,'height':900},False),('tel',{'width':360,'height':740},True)):
        g=ctx(viewport=vp,is_mobile=mob,has_touch=mob);g.goto('file:///home/claude/ttj2/dist/index.html');ok('NaN' not in g.inner_text('body') and E0(g),f'{name} landing');g.click('.hero .gbtn');ok('אין חיבור ל-Google' in g.inner_text('#gate'),'honest trial sign-in')
        g.click('text=יעקב ולאה');g.wait_for_selector('.sum');t=g.evaluate("JSON.stringify(state)");ok('שמעון' not in t and g.evaluate("currentPerm")=='member','trial user sees only his view');g.evaluate("go('users')");ok(g.evaluate("page")=='home','trial user has no manager pages')
        g.evaluate("go('settings')");g.click('text=יציאה');g.click('text=משה ושרה');g.wait_for_selector('.sum');g.fill('#mine','320');g.click('.ask .btn');g.wait_for_timeout(200);g.evaluate("logout()");g.reload();g.click('.hero .gbtn');g.click('text=ישראל וישראלה');g.wait_for_selector('.sum');ok(g.evaluate("state.history.at(-1).vals.d4")==320 and g.evaluate("state.history.at(-1).vals.d2")==800,'member deposit reaches manager and survives reload')
        g.evaluate("logout()");g.wait_for_timeout(100);g.click('text=איפוס ההדגמה');g.click('text=ישראל וישראלה');g.wait_for_selector('.sum');ok(g.evaluate("fundTotal()")==37150,'reset');E=g.evaluate;W=lambda t=250:g.wait_for_timeout(t);yes=lambda t:(g.click(f'[role=alertdialog] >> text="{t}"'),W())
        for x in E("Object.keys(PAGES)"):
            E(f"go('{x}')");W(120);t=g.inner_text('body');ok(E("document.documentElement.scrollWidth<=innerWidth") and not any(k in t for k in('undefined','NaN','Invalid','[object','Infinity','{{')),f'{name} {x}')
            sm=E("[...document.querySelectorAll('#app button,#app select,#app input:not([type=checkbox]):not([type=file])')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<27).length");ok(sm==0,f'{name} {x} small targets {sm}')
        if mob:E("go('months')");ok(E("(()=>{const s=document.querySelector('.scroll');return s.scrollWidth-s.clientWidth})()")<=0,'table fits phone '+str(E("document.querySelector('.scroll').scrollWidth")))
        E("go('home')");t0=E("fundTotal()");g.fill('#mine','900');g.click('.ask .btn');W();ok(E("fundTotal()")==t0+900 and '900' in g.inner_text('.ask'),'own deposit');g.click('text=שינוי הסכום');g.fill('#mine','850');g.press('#mine','Enter');W();ok(E("fundTotal()")==t0+850,'edit own')
        # month: fill, save, undo
        E("go('month')");g.fill('#mv3','300');g.click('main form .btn');W();ok(E("fundTotal()")==t0+1150 and E('page')=='months','month save');g.click('#toast button');W();ok(E("fundTotal()")==t0+850,'undo')
        E("go('month',label(monthKey(curLabel())+1))");g.click('text=למלא כמו');g.click('main form .btn');W();ok(E("state.history.length")==18 and E("state.history.at(-1).vals.d1")==850,'new month prefilled');E("go('month',state.history.at(-1).label)");g.click('text=מחיקת החודש');yes('מחיקה');ok(E("state.history.length")==17,'delete')
        g.click('#toast button');W();ok(E("state.history.length")==18,'undo delete');E("go('month',state.history.at(-1).label)");g.click('text=נרשם בחודש');E("$('mvSel').value=label(monthKey(curLabel())+2)");g.click('text="העברה"');W();ok(E("monthKey(state.history.at(-1).label)-monthKey(curLabel())")==2,'move month');E("change('x',()=>state.history.pop())")
        E("go('month',state.history[0].label)");ok(g.is_disabled('#mv0'),'locked');g.click('text=פתיחה לשינויים');W();ok(g.is_enabled('#mv0'),'unlock')
        g.fill('#mv0','5');g.select_option('#mSel',index=3);W(100);g.click('[role=alertdialog] >> text=ביטול');W(100);ok(g.input_value('#mv0')=='5','unsaved guard');E("$('mForm').dataset.dirty=''")
        # filters
        E("go('months')");g.select_option('#yearF',index=1);W(100);r=g.locator('tbody tr').count();ok(0<r<17,'year filter');g.select_option('#yearF','');g.check('main input[type=checkbox]');ok('כהן' not in g.inner_text('table'),'hide names');g.uncheck('main input[type=checkbox]')
        # settings: typing then tapping the next thing must work at once
        E("go('goal')");g.fill('#gGoal','70000');g.click('.back');W();ok(E("state.goal")==70000 and E('page')=='settings','goal saves and click lands');ok('70,000' in g.inner_text('main'),'goal shown');g.click('#toast button');W();ok(E("state.goal")==60000,'undo goal')
        E("go('people')");g.click('text=הוספת משתתף');W(100);g.fill('#husbandName4','דוד');g.press('#husbandName4','Tab');W(100);ok(E("document.activeElement.id")=='wifeName4','tab order');g.keyboard.type('חנה');g.press('#wifeName4','Tab');W(100);ok(E("state.participants[4].name")=='דוד וחנה' and 'דוד וחנה' in g.inner_text('main'),'person');g.locator('details[open] .bad').click();W();ok(E("state.participants.length")==4,'remove empty person')
        g.locator('.per summary').nth(0).click();g.locator('details[open] .bad').click();yes('הסרה');ok(E("state.participants.length")==3,'remove');g.click('#toast button');W();ok(E("state.participants.length")==4 and E("fundTotal()")==t0+850,'undo remove brings deposits back')
        # mail
        E("go('home')");E("go('mail','remind')");W();h=g.get_attribute('#mGo','href');import urllib.parse as U;q=U.unquote(h)
        ok(h.startswith('mailto:?bcc=') and 'moshe@example.com' in q and 'rivka@' not in q and 'manager@' not in q,'remind only missing '+q[:90]);ok(not any(k in q for k in('ברגר','כהן','משה')),'no names in shared mail')
        g.click('text="עדכון"');W();q=U.unquote(g.get_attribute('#mGo','href'));ok('rivka@' in q and 'moshe@' in q and '%0D%0A' in g.get_attribute('#mGo','href') and 'נצבר' in q,'update to all');g.fill('#mBody','שלום & ברכה?');ok('body=%D7%A9%D7%9C%D7%95%D7%9D%20%26' in g.get_attribute('#mGo','href'),'encoded');g.locator('#mTo input').nth(0).uncheck();ok('rivka@' not in U.unquote(g.get_attribute('#mGo','href')),'uncheck')
        g.click('text="הזמנה"');W();ok('Google' in g.input_value('#mBody'),'invite');g.screenshot(path=f'test/{name}_mail.png',full_page=True)
        # users + preview
        E("go('users')");W();g.locator('#ub summary').nth(2).click();g.locator('details[open] >> text=לראות את האתר').click();W();E("go('months')");t=g.inner_text('table');ok('כהן' not in t and 'לוי' in t,'preview anon');E("go('settings')");ok('מי רואה מה' not in g.inner_text('main'),'member settings');g.click('#previewBar button');W();ok(E("currentPerm")=='admin' and E("state.participants.length")==4,'end preview')
        g.go_back();W();ok(E("page")!='users','back button')
        E("go('sim')");g.fill('#simx','1000');ok(g.inner_text('#simOut')!='','sim');g.click('#simOut .btn');yes('עדכון');ok(E('state.goal')!=60000,'sim goal');g.click('#toast button')
        for fn,k in(('printCard()','card'),('exportPDF()','pdf')):
            E(fn);W(400);g.screenshot(path=f'test/{name}_{k}.png')
            if not mob:r=b.new_page();r.set_content(E("document.querySelector('#printBox iframe').srcdoc"));r.wait_for_timeout(200);r.pdf(path=f'test/{k}.pdf',prefer_css_page_size=True,print_background=True,format='A4')
            g.click('.p2')
        for fn,ext in(('exportExcel()','xlsx'),('exportCSV()','csv'),('exportDataJSON()','json')):
            with g.expect_download() as d:E(fn)
            d.value.save_as('test/x.'+ext)
        E("change('z',()=>{state.goal=1})");E("go('data')");g.set_input_files('#imp','test/x.json');W();yes('טעינה');ok(E("state.goal")==60000 and E("state.history.length")==17,'import '+str(E("state.goal")))
        E("go('backups')");W();ok(g.locator('#bb button').count()>0,'backups')
        g.set_input_files('#imp','test/ui.py') if g.locator('#imp').count() else None
        E("go('goal')");g.click('text=סיום ומעבר');yes('סיום');g.locator('.per summary').nth(0).click();W();g.screenshot(path=f'test/{name}_archive.png');ok(E("state.archive[0].detail.history.length")==17 and E("fundTotal()")==0,'archive')
        for x in E("Object.keys(PAGES)"):E(f"go('{x}')");W(60);t=g.inner_text('body');ok(not any(k in t for k in('undefined','NaN','Invalid','Infinity')),f'empty {x}')
        E("go('home')");ok(g.is_visible('#mine'),'deposit when month closed')
        g.close()
    # rendering inside a sandboxed frame, like the trial view
    s=b.new_page();s.on('pageerror',lambda e:er.append('frame '+str(e)[:200]));s.set_content('<iframe src="file:///home/claude/ttj2/dist/index.html"></iframe>')
    print(f'{n-f}/{n}');print('errors',[e for e in set(er)])
