"""Check the opening glider and the handoff to gameplay. Run after build.py."""
import base64
from pathlib import Path
import shutil
import subprocess
import tempfile
from playwright.sync_api import sync_playwright

# Only the test bundle exports the joints. Exercise the shipping animation,
# including the world-to-local conversion through the glider's moving pivot.
src = Path(__file__).resolve().parent
js = (src/'game.js').read_text().replace("from './","from '../").replace(
    "from '../vigil.js'", "from './vigil.js'").replace('requestAnimationFrame(frame)','void 0')
rig = (src/'vigil.js').read_text().replace("from './","from '../").replace(
    'return {role,draw,dispose}', 'return {role,draw,dispose,scene,adult,baby,animate,key}')
js += """
window.checkPose=role=>{
  $('firstParent').value=role
  mode='story'
  story.reveal=1
  time=clock=6
  candle()
  const {adult,baby,scene,animate}=vigil
  const {root,arms,legs}=adult
  const model=root.userData.portrait
  const cushion=scene.getObjectByName('Seat cushion')
  const rest=scene.getObjectByName('Footrest')
  cushion.geometry.computeBoundingBox()
  rest.geometry.computeBoundingBox()
  const top=cushion.position.y+cushion.geometry.boundingBox.max.y
  const p=new V()
  const ranges={}
  const log=(key,v)=>{
    if(!Number.isFinite(v))throw Error(key)
    const r=ranges[key]??=[Infinity,-Infinity]
    r[0]=Math.min(v,r[0])
    r[1]=Math.max(v,r[1])
  }
  const previous=new V()
  const grip=[]
  for(let i=0;i<3600;i++){
    const t=i/60
    animate(t,ease((t-36)/3),4)
    scene.updateMatrixWorld(true)
    baby.getWorldPosition(p)
    log('sway',p.x)
    if(i)log('step',p.distanceTo(previous))
    previous.copy(p)
    arms.forEach((arm,j)=>{
      const fore=arm.userData.fore
      log('scale',arm.scale.y)
      const hand=baby.worldToLocal(fore.localToWorld(new V(0,-.298,0)))
      if(!i)grip.push(hand)
      log('slip',hand.distanceTo(grip[j]))
      const elbow=root.worldToLocal(fore.getWorldPosition(p))
      log('elbowX'+j,Math.abs(elbow.x))
      log('elbowY'+j,elbow.y)
      const knee=root.worldToLocal(legs[j].userData.knee.getWorldPosition(p))
      log('knee',knee.z)
      if(i%60===0){
        const palm=baby.worldToLocal(fore.localToWorld(new V(0,-.289,0)))
        let nearest=Infinity
        const blanket=baby.geometry.attributes.position
        for(let k=0;k<blanket.count;k++)nearest=Math.min(nearest,p.fromBufferAttribute(blanket,k).distanceToSquared(palm))
        log('palm'+j,Math.sqrt(nearest)*baby.scale.x)
      }
    })
    if(i%180===0){
      const pos=model.geometry.attributes.position
      let shoe=Infinity,seat=Infinity
      for(let j=0;j<pos.count;j++){
        if(pos.getY(j)>.875)continue
        model.getVertexPosition(j,p)
        if(Math.abs(p.x)<.22 && p.z>0 && p.z<.25)seat=Math.min(seat,p.y)
        if(p.z>.345){
          const y=(p.y-rest.position.y)*Math.cos(rest.rotation.x)+(p.z-rest.position.z)*Math.sin(rest.rotation.x)
          shoe=Math.min(shoe,y-rest.geometry.boundingBox.max.y)
        }
      }
      log('shoe',shoe)
      log('seat',seat-top)
    }
  }
  return ranges
}
window.checkEdges=()=>{
  resize()
  mode='story'
  $('still').checked=false
  for(const phase of [0,.5,1]){
    time+=1
    story.reveal=1
    story.push=phase
    candle()
    for(const x of [0,W-1])for(const y of [0,H-1])
      if(a.getImageData(x,y,1,1).data[3]<250)throw Error('Unpainted edge '+[x,y,W,H,phase])
  }
}
window.checkFocus=()=>{
  const check=(flag,msg)=>{if(!flag)throw Error(msg)}
  const {baby,key}=vigil
  $('still').checked=true
  story.push=1
  time+=1
  candle()
  const pose=baby.matrixWorld.clone()
  time+=1
  candle()
  check(pose.equals(baby.matrixWorld),'Still setting')
  check(key.intensity>0,'Missing flame')
  check(R.getRenderTarget()===null,'Wrong render target')
  mode='out'
  time+=1
  clock=1
  candle()
  check(key.intensity===0,'Extinguished candle')
  stopPrologue()
  check(!vigil&&!story.reveal,'Unreleased rig')
  mode='menu'
  candle()
  check(!vigil,'Idle menu should have no glider until the greeting')
}
"""
with tempfile.TemporaryDirectory(dir=src) as td:
    d = Path(td)
    (d/'vigil.js').write_text(rig)
    (d/'test.js').write_text(js)
    subprocess.run([src/'node_modules/.bin/esbuild',d/'test.js','--bundle','--minify',
                    '--outfile='+str(d/'test.min.js')],check=True)
    page = (src.parent/'index.html').read_text()
    script = (d/'test.min.js').read_text().replace('TITLE_WEBP',base64.b64encode((src/'title.webp').read_bytes()).decode())
    html = page[:page.index('<script>try{')+len('<script>try{')] + script + page[page.rindex('}catch(error){\n const notice'):]
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader'])
    p=b.new_page(viewport=dict(width=812,height=375))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    p.set_content(html,timeout=60000)
    for role in ['Mother','Father']:
        metrics=p.evaluate("r=>checkPose(r)",role)
        assert metrics['scale']==[1,1] and metrics['slip'][1]<1e-5,metrics
        assert metrics['sway'][1]-metrics['sway'][0]>.08 and metrics['step'][1]<.003,metrics
        for side in '01':
            lo,hi=metrics['palm'+side]
            # A .055-radius palm should touch the cloth with soft compression.
            assert .03<lo<=hi<.055,metrics
            assert metrics['elbowX'+side][1]<.331 and metrics['elbowY'+side][0]>.935,metrics
        assert metrics['knee'][0]>.42,metrics
        assert -.03<metrics['seat'][0]<=metrics['seat'][1]<=0,metrics
        assert -.006<metrics['shoe'][0]<=metrics['shoe'][1]<.003,metrics
        print(role, '3600 poses OK',flush=True)
    p.evaluate("checkFocus()")
    print('Reduced motion, extinction and cleanup OK',flush=True)
    for width,height in [(375,812),(844,390),(1440,900),(800,650),(960,540),(1280,520)]:
        p.set_viewport_size(dict(width=width,height=height))
        p.evaluate('checkEdges()')
    print('Framing at six aspect ratios OK',flush=True)
    assert not errors,errors
    b.close()
