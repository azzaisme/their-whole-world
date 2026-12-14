from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess,sys,base64,tempfile,shutil
src=Path('game.js').read_text().replace('requestAnimationFrame(frame)','void 0')
src+="""
let history=[],duration=0,paused=0,records=[],lastId,stuck=0
window.runStart=(r)=>{
 $('role').value=r;mode='menu';start();menu.hidden=true;mode='game';init(0)
 duration=0;paused=0;history=[];records=[];lastId='';stuck=0
}
window.run=(stop,wait=1)=>{
 let seen=new Set()
 while(mode==='game'&&duration<800&&stuck<500){
 let id=C+'/'+stage
 if(id!==lastId){lastId=id;history.push(id);stuck=0}
 if(id===stop&&u>=wait){render();return [id,t,u]}
 stuck++;duration+=.1;dt=.1;time+=dt
 if(release&&held){if($('toggle').checked)down();else up()}
 else if(hint&&!held){pointer=null;down()}
 playScene()
 if(C){
  for(const actor of [P,K]){
   for(const joint of [...actor.arms,...actor.legs,actor.head,actor.body]){
    if(!Number.isFinite(joint.position.lengthSq()+joint.quaternion.lengthSq()))throw Error("Invalid pose "+id)
   }
  }
  if(C===4){
   const [back,front]=bike.userData.wheels
   if(back.rotation.z!==front.rotation.z||Math.abs(back.rotation.z+ride/.432)>1e-5)throw Error("Wheel drift")
   for(let i=0;i<2;i++){
    const sole=K.legs[i].userData.shoe.localToWorld(new V(0,-.083,.034))
    const pedal=bike.userData.pedals[i].getWorldPosition(new V())
    if(sole.distanceTo(pedal)>.065)throw Error("Pedal gap "+sole.distanceTo(pedal))
   }
  }
  if(C===5&&stage>=2&&P.motion.sit<.99)throw Error("Lost seated pose")
 }
 cameraBeat(!C||C===8,C===3||C===4,false);if(!C)cradleMotion()
 if(shot>=0){records.push(shot);if(stop!=='skip')render();else shot=-1}
 if(fade){fade+=dt;if(fade>2.05){if(C===8){mode='loop';init(0)}else init(C+1)}}
 }
 return {mode,history,duration,records,stuck,progress,held,hint,release}
}
"""
temp=tempfile.TemporaryDirectory(dir='.')
entry=Path(temp.name)/'input.js'
output=Path(temp.name)/'output.js'
entry.write_text(src)
font=next(Path('node_modules/@fontsource/cormorant-garamond/files').glob('*-latin-500-normal.woff2'))

subprocess.run(['node_modules/.bin/esbuild',str(entry),'--bundle','--outfile='+str(output)],check=True)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':940,'height':580})
 p.on('pageerror',lambda e:print(e,flush=True))
 p.set_content(Path('shell.html').read_text().replace('FONT',base64.b64encode(font.read_bytes()).decode()).replace('CODE',output.read_text().replace('TITLE_WEBP',base64.b64encode(Path('title.webp').read_bytes()).decode())))
 for name in ['Mother','Father']:
  p.evaluate('runStart("'+name+'")')
  export='export' in sys.argv and name=='Mother'
  result=p.evaluate("run('album')" if export else "run('skip')")
  print(name,result,flush=True)
  assert result['mode']=='loop' and result['records']==list(range(8))
  if export:
   p.evaluate("document.getElementById('photos').click()")
   with p.expect_download(timeout=90000) as f:
    p.click('#booklet')
   f.value.save_as('family.jpg')
   p.click('#closeAlbum')
  p.evaluate('toggle.checked=true')
 b.close()
temp.cleanup()
