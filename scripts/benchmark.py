import time,sys,statistics,os
from pathlib import Path
from playwright.sync_api import sync_playwright
id=sys.argv[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox','--enable-unsafe-swiftshader'])
 t=b.new_page(viewport={'width':720,'height':450},device_scale_factor=1)
 t.on('pageerror',lambda e: print('ERROR',e))
 t.on('console',lambda m: print(m.text[:1500]) if m.type=='error' else None)
 t.context.set_offline(True)
 t.set_default_timeout(240000)
 start=time.monotonic()
 t.goto(Path(sys.argv[2]).resolve().as_uri(),wait_until='domcontentloaded')
 t.wait_for_selector(".opacity-0:has-text('Loading Interactive 3D Masterplan')",state='attached')
 print('ready',time.monotonic()-start)
 t.wait_for_timeout(1200)
 print(t.locator('canvas').first.evaluate('e=>[e.width,e.height]'))
 t.screenshot(path=id+'.png',timeout=180000)
 print('captured',time.monotonic()-start)
 d=t.evaluate("""async()=>{let a=[];for(let i=0;i<9;i++)a.push(await new Promise(requestAnimationFrame));return a.slice(1).map((x,i)=>x-a[i])}""")
 print(d,1000/statistics.mean(d))
 b.close()
