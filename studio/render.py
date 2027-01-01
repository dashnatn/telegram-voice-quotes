from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,base64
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
start,stop=map(int,sys.argv[1:] or [0,720])
folder=root/'studio'/'frames'
folder.mkdir(exist_ok=True)
text='Was that a bird?'
for i in range(stop):
 if i<start and i%3:continue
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
  print(page.inner_text('#times'),flush=True)
  assert page.inner_text('#times').startswith('0:06 – 0:09')
  tap('done')
 if 294<=i<=384 and i%6==0:page.keyboard.insert_text(text[(i-294)//6])
 if i==414:tap('send')
 if i==468:tap('chat .snip')
 if i<start and i not in (282,444):continue
 path=folder/f'{i:04}.jpg'
 if path.exists() and i not in (282,444):continue
 if i%60==0:print(i,flush=True)
 static=(0<i<48 or 88<i<108 or 172<i<183 or 223<i<237 or 280<i<294 or 294<i<385 and i%3 or 388<i<402 or 446<i<456 or 487<i<648 and int((i-468)*32/180)==int((i-469)*32/180) or i>652)
 if static and not (folder/f'{i-1:04}.jpg').exists():static=False
 if static:
  if path.exists():continue
  path.hardlink_to(folder/f'{i-1:04}.jpg')
  continue
 if 249<=i<=446:
  n=ease((i-249)/27)-ease((i-414)/27)
  letter=text[(i-294)//6].lower() if 294<=i<=384 and i%6<3 else ''
  if letter==' ':letter='space'
  pred=['I','The','Yes'] if i<294 else ['Was','Want','What'] if i<318 else ['that','this','there'] if i<348 else ['a','an','the'] if i<360 else ['bird','birds','birdsong']
  page.evaluate("""([n,letter,pred])=>{drawKeyboard(n,letter,pred);const g=document.createElement('canvas').getContext('2d');g.font='16px Inter';document.querySelector('#field').style.setProperty('--caret',(14+g.measureText(document.querySelector('#msg').value).width)+'px')}""",[n,letter,pred])
 if 468<=i<=652:
  page.evaluate(f"""()=>{{const el=document.querySelector('#chat .snip');icon(el.firstChild,{str(i<648).lower()});paint(el.querySelector('.clip'),0,{(i-468)/180 if i<648 else 0})}}""")
 k=max([0]+[1-abs(i-t)/12 for t in (60,249,414,468)])
 if 108<=i<=162 or 183<=i<=213:k=1
 if 162<i<172:k=(172-i)/10
 if 213<i<223:k=(223-i)/10
 page.evaluate("""([x,y,k,t])=>{const el=document.querySelector('#touch');el.style.transform='translate('+(x-92)+'px,'+(y-75)+'px) scale('+(.74+.26*k)+')';el.style.opacity=k;for(const anim of document.getAnimations()){anim.pause();anim.currentTime=t}}""",[pt[0],pt[1],k,(i-(60 if i<249 else 249 if i<414 else 414))*1000/60])
 if not path.exists(): shot(path,2)
browser.close()
