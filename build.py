import hashlib,re as _r
# גרסה לכל תמונה, כדי שטלפון או Gmail לא יציגו עותק ישן
ver=lambda p:hashlib.sha256(open(p,'rb').read()).hexdigest()[:8]
_m=open('src/mailtext.js').read();_n=_r.sub(r'mail\.jpg(\?v=\w+)?','mail.jpg?v='+ver('public/shots/mail.jpg'),_m)
if _n!=_m:open('src/mailtext.js','w').write(_n)
# מספר הגרסה של האפליקציה, ישר מקובץ הבנייה שלה
import os as _o
_g=open(next(p for p in('/home/claude/ttj-app/build.gradle','android/build.gradle') if _o.path.exists(p))).read();_s=open('src/shared.js').read()
_n=_r.sub(r"APPV=\d+,APPN='[\d.]+'","APPV=%s,APPN='%s'"%(_r.search(r'versionCode (\d+)',_g)[1],_r.search(r"versionName '([\d.]+)'",_g)[1]),_s)
if _n!=_s:open('src/shared.js','w').write(_n)
# בונה את האתר: public/ לשרת, dist/index.html להדגמה בקובץ אחד. שם, סמל וצבע: brand.json
import json,re,base64,shutil,os
B=json.load(open('brand.json',encoding='utf8'));rd=lambda p:open(p,encoding='utf8').read()
def br(t):
    t=t.replace('{{LOGOW}}',B['logo'].replace('LINE','#fdf6ec').replace('DOT',B['dot']).replace('<path','<path pathLength="100"'))
    for k in('NAME','TAGLINE','COLOR','DOT','LOGO'):t=t.replace('{{%s}}'%k,B[k.lower()])
    return t
def font(inline):
    o=''
    for fam,pkg,ws in(('Heebo','heebo',(400,500,700)),('Frank Ruhl Libre','frank-ruhl-libre',(700,))):
        for w in ws:
            for sub,r in(('hebrew','U+0307-0308,U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F'),('latin','U+0000-00FF,U+2000-206F,U+2190-2193')):
                f=f'{pkg}-{sub}-{w}-normal.woff2';F=f'node_modules/@fontsource/{pkg}/files/'
                u='data:font/woff2;base64,'+base64.b64encode(open(F+f,'rb').read()).decode() if inline else '/fonts/'+f
                if not inline:shutil.copy(F+f,'public/fonts/'+f)
                o+=f"@font-face{{font-family:'{fam}';font-weight:{w};font-display:swap;src:url({u}) format('woff2');unicode-range:{r}}}"
    return o
shutil.rmtree('public/fonts',ignore_errors=True)
for d in('public/fonts','public/lib','dist'):os.makedirs(d,exist_ok=True)
if os.path.exists('public/lib/chart.js'):os.remove('public/lib/chart.js')
js=br(re.sub(r'^export ','',rd('src/shared.js'),flags=re.M)+re.sub(r'^export ','','\n'+rd('src/mailtext.js'),flags=re.M)+re.sub(r'^export ','','\n'+rd('src/texts.js'),flags=re.M)+re.sub(r'^(export |import .*$)','','\n'+rd('src/gemach.js'),flags=re.M)+''.join('\n'+rd(f'src/{f}.js') for f in('core','weave','ui','people','landing','mail','library','import','export'))+'\nboot();\n').replace('</script','<\\/script')
names=sorted(set(re.findall(r"I\('([a-z0-9-]+)'\)|'([a-z][a-z0-9-]+)'",js)))
ic='node_modules/lucide-static/icons/';have=[n for n in sorted({a or b for a,b in names}) if os.path.exists(ic+n+'.svg')]
sprite='<!-- Icons: Lucide (lucide.dev), ISC License --><svg style="display:none">'+''.join(f'<symbol id="i-{n}" viewBox="0 0 24 24">'+re.sub(r'\s+',' ',re.search(r'<svg[^>]*>(.*)</svg>',rd(ic+n+'.svg'),re.S)[1]).strip()+'</symbol>' for n in have)+'</svg>'
os.makedirs('public/shots',exist_ok=True)
def shots(t,inline):
    def f(m):
        p=f'src/shots/{m[1]}.webp'
        if not os.path.exists(p):return ''
        if inline:return 'data:image/webp;base64,'+base64.b64encode(open(p,'rb').read()).decode()
        shutil.copy(p,'public/shots/'+m[1]+'.webp');return f'/shots/{m[1]}.webp?v={ver(p)}'
    return t.replace('{{SHOT:pc}}','${SHOTS.pc}').replace('{{SHOT:${n}}}','${SHOTS[n]}').replace('/*SHOTS*/','const SHOTS='+json.dumps({n:f(re.match('(.*)',n)) for n in('home','month','stats','anon','pc')})+';')
def make(inline):
    h='<style id="fontCss">'+font(inline)+'</style><style>'+rd('src/style.css')+rd('src/landing.css')+'</style>'
    if inline:h+='<script>window.DEMO_ONLY=true</script><script>'+rd('node_modules/xlsx/dist/xlsx.mini.min.js').replace('</script','<\\/script')+'</script>'
    else:h+='<link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/icon.svg">'
    return br(rd('src/page.html')).replace('{{HEAD}}',br(h))+sprite+'<script>\n'+shots('/*SHOTS*/'+js,inline)+'</script>\n</body>\n</html>\n'
shutil.copy('node_modules/xlsx/dist/xlsx.mini.min.js','public/lib/xlsx.js')
# קורא הצילומים (Tesseract, Apache-2.0), מוגש מהאתר עצמו
T='node_modules/tesseract.js';os.makedirs('public/ocr',exist_ok=True);shutil.copy(T+'/dist/tesseract.min.js','public/lib/tesseract.js')
for a in(T+'/dist/worker.min.js',T+'-core/tesseract-core-simd-lstm.wasm.js','node_modules/@tesseract.js-data/heb/4.0.0_best_int/heb.traineddata.gz','node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz'):shutil.copy(a,'public/ocr/')
for p,i in(('public/index.html',False),('dist/index.html',True)):open(p,'w',encoding='utf8').write(make(i))
open('public/icon.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="{B["color"]}"/><g transform="translate(11.2 13.6) scale(1.3)">'+B['logo'].replace('LINE','#fdf6ec').replace('DOT',B['dot'])+'</g></svg>')
json.dump({'name':B['name'],'short_name':B['name'],'description':B['tagline'],'lang':'he','dir':'rtl','start_url':'/','display':'standalone','background_color':B['color'],'theme_color':B['color'],'icons':[{'src':'/icon.svg','sizes':'any','type':'image/svg+xml','purpose':'any'}]+[{'src':f'/icon-{n}.png','sizes':f'{n}x{n}','type':'image/png','purpose':'any'} for n in(192,512)]},open('public/manifest.webmanifest','w',encoding='utf8'),ensure_ascii=False)
open('public/sw.js','w').write("addEventListener('install',()=>skipWaiting());addEventListener('activate',e=>e.waitUntil(clients.claim()));addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.mode!=='navigate'||u.pathname!=='/'||u.search||u.origin!==location.origin)return;e.respondWith((async()=>{const c=await caches.open('page'),net=fetch(q).then(r=>{if(r.ok&&/html/.test(r.headers.get('content-type')||''))e.waitUntil(c.put('/',r.clone()));return r;});net.catch(()=>{});const old=await c.match('/');if(!old)return net;const slow=q.cache==='reload'||q.cache==='no-cache'?6000:900;return Promise.race([net.catch(()=>old),new Promise(k=>setTimeout(()=>k(old),slow))]);})());});\n")
print('icons',have);print({f:os.path.getsize(f)//1024 for f in('public/index.html','dist/index.html')},re.findall(r'\{\{[A-Z]+\}\}',make(False)))
