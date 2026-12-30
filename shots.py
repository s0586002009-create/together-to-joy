# מצלם מחדש את צילומי המסך של דף הנחיתה מתוך האתר עצמו
from playwright.sync_api import sync_playwright
from PIL import Image
import io
with sync_playwright() as p:
    g=p.chromium.launch().new_page(viewport={'width':390,'height':780},device_scale_factor=2,locale='he-IL');g.goto('file:///home/claude/ttj2/dist/index.html');g.evaluate("startDemo()");g.wait_for_selector('.sum')
    for n,js in(('home',"go('home')"),('month',"go('month')"),('stats',"go('stats')"),('anon',"anon=true;go('months');scrollTo(0,0)")):
        g.evaluate(js);g.wait_for_timeout(2000 if n=='home' else 250);Image.open(io.BytesIO(g.screenshot())).convert('RGB').save(f'src/shots/{n}.webp',quality=82,method=6)
    c=p.chromium.launch().new_page(viewport={'width':1280,'height':760},device_scale_factor=1.5,locale='he-IL');c.goto('file:///home/claude/ttj2/dist/index.html');c.evaluate("startDemo()");c.wait_for_selector('.sum');c.wait_for_timeout(2500);Image.open(io.BytesIO(c.screenshot())).convert('RGB').save('src/shots/pc.webp',quality=82,method=6)
