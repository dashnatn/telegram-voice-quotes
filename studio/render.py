from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,base64,json,math
root=Path(__file__).resolve().parents[1]
p=sync_playwright().start()
browser=p.chromium.launch()
test='--preview' in sys.argv
page=browser.new_page(viewport={'width':540,'height':960},device_scale_factor=2)
page.on('pageerror',lambda e: print(e,flush=True))
page.goto((root/'index.html').as_uri())
page.wait_for_selector('#wave span')
page.evaluate("document.fonts.ready")
cdp=page.context.new_cdp_session(page)
def shot(name,scale=1):
 data=cdp.send('Page.captureScreenshot',dict(format='jpeg',quality=97,clip=dict(x=0,y=0,width=540,height=960,scale=scale),optimizeForSpeed=True))
 Path(name).write_bytes(base64.b64decode(data["data"]))
if test:
 page.wait_for_timeout(300)
 shot('/tmp/g0.jpg')
 page.click('#quote')
 page.wait_for_timeout(600)
 shot('/tmp/g1.jpg')
 page.click('#done')
 page.fill('#msg','Was that a bird?')
 page.wait_for_timeout(500)
 shot('/tmp/g2.jpg')
 page.click('#send')
 page.wait_for_timeout(500)
 shot('/tmp/g3.jpg')
 print(page.evaluate("getComputedStyle(document.querySelector('#edit')).backdropFilter"))
 browser.close()
 quit()
page.add_style_tag(path=root/'studio'/'keyboard.css')
page.add_script_tag(path=root/'studio'/'keyboard.js')
page.wait_for_timeout(300)
def ease(x):
 x=min(1,max(0,x))
 return x*x*(3-2*x)
def box(s):
 return page.locator('#'+s).bounding_box()
def center(s):
 q=box(s);return (q['x']+q['width']/2,q['y']+q['height']/2)
def tap(s):
 global pt
 pt=center(s);page.mouse.click(*pt)
pt=(0,0)
start,stop=map(int,sys.argv[1:] or [0,816])
folder=root/'studio'/'take'
folder.mkdir(exist_ok=True)
timing=json.loads((root/'studio/timing.json').read_text())
typed=''
letter=''
pressed=-20
for i in range(stop):
 if i<min(240,start) and i%3:continue
 if i==60:tap('quote')
 if i==60 and start>60:page.wait_for_timeout(600)
 if i in (108,183):
  l=box('selection');origin=0 if i==108 else 1;end=.6 if i==108 else .9;at=i
  page.mouse.move(*center('left' if i==108 else 'right'));page.mouse.down()
 if 108<=i<=162 or 183<=i<=213:
  pt=(l['x']+l['width']*(origin+(end-origin)*ease((i-at)/(54 if at==108 else 30))),l['y']+28)
  page.mouse.move(*pt)
  if i in (162,213):page.mouse.up()
 if i==249:
  assert page.inner_text('#times').startswith('0:06 – 0:09')
  page.evaluate("""()=>{
    const sheet=document.querySelector('#edit'),veil=document.querySelector('#veil')
    const ghost=sheet.cloneNode(true)
    ghost.id='ghost'
    const rules=Array.from(document.styleSheets).flatMap(s=>{try{return Array.from(s.cssRules,r=>r.cssText)}catch{return []}})
    const style=document.createElement('style')
    style.textContent=rules.filter(s=>s.includes('#edit')).map(s=>s.replaceAll('#edit','#ghost')).join('\\n')
    document.head.append(style)
    sheet.after(ghost)
    ghost.style.cssText+=';pointer-events:none;position:absolute;display:block;bottom:134px;z-index:8;width:calc(100% - 24px);border-radius:34px;background:#282631db;backdrop-filter:blur(16px);padding:13px 14px 19px;animation:none'
    veil.style.cssText='display:block;pointer-events:none;animation:none'
  }""")
  tap('edit #done')
 for frame,key in timing:
  if frame==i:
   pressed,letter=i,key
   if key!='123':
    char=' ' if key=='space' else key
    typed+=char
    page.keyboard.insert_text(char)
 if i==510:
  tap('send')
 if i==564:tap('chat .snip')
 path=folder/f'{i:04}.jpg'
 if i<start and i not in (288,548):continue
 if path.exists() and i not in (288,548):continue
 if i%30==0:print(i,flush=True)
 still=(0<i<48 or 88<i<108 or 172<i<183 or 223<i<237 or 282<i<292 or 292<i<497 and i-pressed>7 or 544<i<552 or 583<i<744 and int((i-564)*32/180)==int((i-565)*32/180) or i>748)
 prev=folder/f'{i-1:04}.jpg'
 if still and prev.exists() and i not in (288,548):
  path.hardlink_to(prev)
  continue
 if 249<=i<=548:
  def spring(t):
   t=max(0,min(1,t))
   return 1-(1+7*t)*math.exp(-7*t)*(1-t**3)
  n=spring((i-249)/32)-spring((i-510)/34)
  phase=(i-pressed)/7
  page.evaluate("""([n,letter,phase,symbols,typed,closing,fade])=>{
    drawKeyboard(n,letter,phase,symbols,typed,closing)
    const ghost=document.querySelector('#ghost'), veil=document.querySelector('#veil')
    if(ghost){
      ghost.style.opacity=veil.style.opacity=1-fade
      ghost.style.transform='translateY('+(-60*fade)+'px) scale('+(1-.32*fade)+')'
      if(fade>=1){ghost.remove();veil.style.cssText=''}
    }
    const bar=document.querySelector('#bar')
    if(closing){
      document.querySelector('#chat').style.transform='translateY('+(32*n)+'px)'
    }
  }""",[n,letter,phase,444<=i<510,typed if i<510 else '',i>=510,ease((i-249)/15)])
 if 564<=i<=748:
  page.evaluate(f"""()=>{{const el=document.querySelector('#chat .snip');icon(el.firstChild,{str(i<744).lower()});paint(el.querySelector('.clip'),0,{(i-564)/180 if i<744 else 0})}}""")
 k=max([0]+[1-abs(i-t)/12 for t in (60,249,510,564)])
 if 108<=i<=162 or 183<=i<=213:k=1
 if 162<i<172:k=(172-i)/10
 if 213<i<223:k=(223-i)/10
 if 237<=i<249:pt=center('done')
 if 498<=i<510:pt=center('send')
 if 552<=i<564:pt=center('chat .snip')
 page.evaluate("""([x,y,k,t])=>{const el=document.querySelector('#touch');el.style.transform='translate('+(x-92)+'px,'+(y-75)+'px) scale('+(.74+.26*k)+')';el.style.opacity=k;for(const anim of document.getAnimations()){anim.pause();anim.currentTime=t}}""",[pt[0],pt[1],k,(i-(60 if i<249 else 249 if i<510 else 510))*1000/60])
 if not path.exists(): shot(path,2)
browser.close()
