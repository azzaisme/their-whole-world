let seed = 54,
  random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
import * as T from 'three'
import { makeVigil } from './vigil.js'
import { fitParent, parentYears, infantSkin } from './parents.js'
import { departure, placeShoe, releaseRail, looseBoard, warning, settleTime } from './quiet-step.js'
import { babyPortrait, babySleeve, sleepsuit } from './newborn.js'
import { skinMaterial } from './skin.js'
import { topple } from './tower.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const $ = (id) => document.getElementById(id),
  art = $('art'),
  menu = $('menu'),
  veil = $('veil'),
  panel = $('panel'),
  play = $('play'),
  sin = Math.sin,
  cos = Math.cos,
  pi = Math.PI,
  cl = (x) => Math.max(0, Math.min(x, 1)),
  ease = (x) => cl(x) ** 2 * (3 - 2 * cl(x)),
  mix = (a, b, t) => a + (b - a) * t
let save = { chapter: 0, done: false },
  keys = {},
  time = 0,
  mode = 'menu',
  clock = 0,
  held = false,
  W,
  H,
  portrait
function storageWarning(message){
  $('storage').hidden=false
  $('storage').textContent=message
}
const noStorage="Saving is unavailable in this browser. Progress and photos may disappear when you close the game."
try {
  const stored=JSON.parse(localStorage.getItem('world3')||'{}')
  if(stored && typeof stored==='object' && !Array.isArray(stored))Object.assign(save,stored)
  if(!Number.isInteger(save.chapter)||save.chapter<0||save.chapter>7)save.chapter=0
  for(const key of ['role','firstParent','parentRole'])
    if(!['Mother','Father'].includes(save[key]))delete save[key]
  for(const key of ['song','colors'])if(!Array.isArray(save[key]))delete save[key]
  if(typeof save.sketch!=='string'||!save.sketch.startsWith('data:image/jpeg;base64,'))delete save.sketch
  if(save.colors)save.colors=save.colors.slice(0,3).map((x,i)=>[0,1,2].includes(x)?x:i)
  // A stale or incomplete family melody must never index a missing star.
  const validTune = notes => notes.length <= 8 && notes.every(n=>Number.isInteger(n) && n>=0 && n<5)
  if(save.song && !validTune(save.song)) delete save.song
  if(save.inherited && (!Array.isArray(save.inherited.song) || !validTune(save.inherited.song)))delete save.inherited
  for(const key of ['done','completed','measured']) if(typeof save[key]!=='boolean') save[key]=false
  if(!Number.isSafeInteger(save.generation) || save.generation<0) save.generation=0
  if(!(Number(save.unmuted)>0 && Number(save.unmuted)<=100)) delete save.unmuted
} catch {storageWarning(noStorage)}
const nurseryMarks=['arrival','grip','sway','window','settle']
if(save.chapter || save.done || !nurseryMarks.includes(save.nursery)) delete save.nursery
function nurseryMark(mark) {
  if(save.nursery!==mark){
    delete save.windowBeat
    save.nursery=mark
    persist()
  }
}
function persist() {
  try {
    localStorage.world3 = JSON.stringify(save)
  } catch {storageWarning(noStorage)}
}
for (let id of ['vol', 'hints', 'toggle', 'soft', 'still', 'role', 'narrate', 'subtitles', 'speech', 'instant', 'extras', 'firstParent']) {
  let el = $(id),
    key = el.type == 'checkbox' ? 'checked' : 'value'
  const saved = save[id]
  // Old saves store slider values as strings. Reject malformed values instead
  // of letting HTML turn "false" into a checked box or junk volume into 50%.
  if (el.type === 'range') {
    if (/^(100|[1-9]?\d)$/.test(String(saved)) && ['number','string'].includes(typeof saved)) el.value = saved
  } else if (typeof saved === 'boolean' && el.type === 'checkbox') el.checked = saved
  else if ((id==='role' || id==='firstParent') && saved) el.value = saved
  el.oninput = () => {
    save[id] = el[key]
    persist()
    volume()
  }
}
function title() {
  stopPrologue()
  menu.inert=false
  menu.style.opacity = 0
  menu.classList.remove('legacy')
  stopSceneAudio()
  hush()
  prepared = null
  play.innerText = save.done ? 'Continue your journey' : save.chapter || save.nursery ? 'Resume' : 'Start'
  menu.hidden = false
  requestAnimationFrame(() => (menu.style.opacity = 1))
}
const bg = document.createElement('canvas'),
  a = art.getContext('2d'),
  b = bg.getContext('2d'),
  v = veil.getContext('2d')
function glow(c, x, y, r, ...colors) {
  let g = c.createRadialGradient(x, y, 0, x, y, r)
  colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col))
  return g
}
function oval(c, x, y, r, h, color, rot = 0) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, r, h, rot, 0, 2 * pi)
  c.fill()
}
function path(c, d, color, width) {
  let p = new Path2D(d)
  if (width) {
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke(p)
  } else {
    c.fillStyle = color
    c.fill(p)
  }
}
let scale, X, Y, bleed, vigil
const cover = new Image()
cover.onload = () => { if(W && H)base() }
cover.src = 'data:image/webp;base64,TITLE_WEBP'
function base() {
  art.width=W
  bleed=Math.ceil(W*.27)
  bg.width=W+bleed
  bg.height = art.height = H
  b.fillStyle = '#101225'
  b.fillRect(0,0,bg.width,H)
  b.translate(bleed,0)
  // Positions are measured on the 1672 by 941 background plate.
  const fit = portrait ? Math.min(W/1280,H/1280) : Math.min(H/941,W/1130)
  scale = fit
  X = portrait ? W*.539 : Math.max(W*.653, W-589*fit)
  Y = portrait ? H*.568 : H*.397
  if (!cover.naturalWidth) return
  const x = X - 1079*fit, y = Y - 372*fit
  b.drawImage(cover,x,y,1672*fit,941*fit)
  if (x>-bleed) b.drawImage(cover,0,0,2,941,-bleed,y,bleed+Math.ceil(x)+1,941*fit)
  if (x+1672*fit<W) b.drawImage(cover,1670,0,2,941,x+1672*fit-1,y,W,941*fit)
  if (portrait || y > 2*fit) {
    let g = b.createLinearGradient(0, Math.max(0, y), 0, Y)
    g.addColorStop(0, '#101225')
    g.addColorStop(0.28, '#101225c0')
    g.addColorStop(0.92, '#10122500')
    b.fillStyle = g
    b.fillRect(-bleed,0,bg.width,Y)
  }
  const bottom = Math.min(H,y+941*fit)
  let shadow = b.createLinearGradient(0,bottom-(portrait?122*fit:H*.18),0,bottom)
  shadow.addColorStop(0, '#10122500')
  shadow.addColorStop(1, bottom<H ? '#101225' : '#0c0c1baf')
  b.fillStyle = shadow
  b.fillRect(-bleed,0,bg.width,bottom+1)
}
// Take a short envelope from the narrator alone. The inner flame responds
// first, then the same pulse travels up to the tip. Both use the audio
// clock so pauses and slow frames cannot shift the rhythm.
function wickVoice(buffer) {
  const samples = buffer.getChannelData(0)
  const hop = Math.round(buffer.sampleRate / 100)
  const levels = new Float32Array(Math.ceil(samples.length / hop) + 1)
  let level = 0
  for (let i = 1; i < levels.length; i++) {
    let energy = 0
    const end = Math.min(samples.length, i * hop)
    for (let j = (i - 1) * hop; j < end; j++) energy += samples[j] ** 2
    const rms = Math.sqrt(energy / hop)
    const target = cl(Math.log1p(Math.max(0, rms - .006) * 23) / 1.55)
    level = mix(level, target, target > level ? .31 : .13)
    levels[i] = level
  }
  return seconds => {
    const frame = Math.max(0, seconds * buffer.sampleRate / hop)
    const i = Math.floor(frame)
    return mix(levels[i] || 0, levels[i + 1] || 0, frame - i)
  }
}
// Anchor the vapour and the wick to the same illustration. The tea
// cools over the first two recordings, regardless of time on the menu.
function bedsideTea(quiet) {
  const hot = mode === 'menu' ? 1 : mode === 'out' ? 0 : story.heat
  a.save()
  a.translate(X, Y)
  a.scale(scale, scale)
  a.translate(-423, 411)
  a.lineCap='round'
  const spill = quiet || $('soft').checked ? 0 : .08*sin(7*time)+.04*cos(2*time)
  a.globalCompositeOperation='screen'
  a.globalAlpha=mode==='out'?0:.32+spill
  lightwash(a,44,-127,41,6,'#ffd983c0','#ffa34168','#ff972200')
  lightwash(a,96,-51,24,91,'#ff9e5061','#ffa34118','#ff972200')
  const now=quiet?0:time
  for(let j=0;j<3 && hot>0;j++){
    const h=hot*(206+j*28), seed=now*1.34+j*2.3
    const mist=a.createLinearGradient(0,-127,0,-127-h)
    mist.addColorStop(0,'#ffe3bf00')
    mist.addColorStop(.24,'#ffe3bf88')
    mist.addColorStop(1,'#fff2de00')
    a.beginPath()
    for(let i=0;i<=36;i++){
      const u=i/36
      a.lineTo((j-1)*33+u*42*sin(seed-9*u)+u*u*31*sin(now*.81),-127-u*h)
    }
    for(const w of [38,18,6]){
      a.globalAlpha=hot*(w===38?.12:.2)
      a.lineWidth=w;a.strokeStyle=mist;a.stroke()
    }
  }
  a.restore()
}
// The room ends at the back edge of the table. Keep the block tower
// in front of the chair even during the camera push and portrait reframe.
const tabletop=new Path2D('M0 -230H934V609H628L598 597L563 605L565 540L506 517L441 529L441 587L414 594L414 611L0 611Z')
function nightShift(quiet,amount,light){
  if(amount<=0)return
  const role=currentParent()
  if(!vigil || vigil.role!==role){
    vigil?.dispose()
    const adult=actor(0,0,1,false,hairTone,oat,false,false,true)
    vigil=makeVigil(role,adult,touch,expression)
  }
  const room=vigil.draw(R,time,ease(story.settle),light,quiet)
  a.save()
  a.translate(X-1079*scale,Y-372*scale)
  a.scale(scale,scale)
  a.clip(tabletop)
  a.globalAlpha=amount
  a.drawImage(room,169,38,666,666)
  a.restore()
}
function candle() {
  const quiet = $('still').checked || reducedMotion.matches
  const move = quiet ? 0 : story.push
  const reveal=ease(story.reveal)
  const room=Math.min(1,Math.max(0,(W/scale-1190)/480))
  const zoom = 1 + move * (portrait ? .046 : .049+.179*room)
  const focusX=portrait ? .738*W : Math.max(.754*W-.101*W*room,X)
  const rise=portrait ? -.017 : .014+.022*room
  a.save()
  const pan=quiet && !save.chapter && !save.nursery && !save.done ? 1 : reveal
  a.translate(mix(X,focusX,pan) - (portrait ? 0 : .024*W*room*move), Y + rise*H*move)
  a.scale(zoom, zoom)
  a.translate(-X,-Y)
  a.drawImage(bg,-bleed,0)
  const k = mode === 'out' ? 1 - ease((clock - 0.1) / 0.69) : 1
  const soft = $('soft').checked
  const voiced = !quiet && mode !== 'out' && speaking?.wick && (voice.gain.value > 0 || $('subtitles').checked)
  const elapsed = voiced ? audio.currentTime - speaking.voiceStart : 0
  const open = voiced ? speaking.wick(elapsed + .022) : 0
  const lift = voiced ? speaking.wick(elapsed - .046) : 0
  const accent = open - lift
  const f = soft || quiet ? 0 : .045 * sin(time * 7) + .026 * sin(time * 13.7) + .03 * cos(time * 2)
  const warmth = soft ? 0 : .6 * open + .4 * lift
  nightShift(quiet,reveal,k*(4.21 + 2.1*f + .36*warmth))
  if (!portrait) {
    const shade = a.createLinearGradient(0,0,W*.58,0)
    shade.addColorStop(0,'#100f20dc')
    shade.addColorStop(.48,'#1c13239c')
    shade.addColorStop(1,'#170e1c00')
    a.fillStyle=shade
    a.globalAlpha = mode==='menu'?1:1-.94*ease(clock/3.6)
    if(mode==='out')a.globalAlpha=.06
    a.fillRect(-bleed,0,bg.width,H)
    a.globalAlpha=1
  }
  bedsideTea(quiet)
  a.save()
  for (let i = 0; i < 19; i++) {
    const driftTime = quiet ? 0 : time
    let x = W * (0.49 + 0.504 * sin(17 * i + 0.01 * driftTime)),
      y = H * (0.41 + 0.43 * cos(6 * i + driftTime * 0.021))
    a.globalAlpha = k*(.16 + .14 * cos(i + (quiet ? 0 : time * .81)))
    oval(a, x, y, scale * (1 + (i % 3)), scale * (1 + (i % 3)), '#ffe6a3')
  }
  a.translate(X, Y)
  a.scale(scale, scale)
  // The wick lights the china, brass and pile of the bear in the same rhythm.
  a.globalCompositeOperation = 'screen'
  a.globalAlpha = k * (.33 + f + .18*warmth)
  lightwash(a,4,59,239,248,'#ffb449ac','#ff9b332e','#ff872000')
  lightwash(a,-335,333,99,193,'#ffa94965','#ef601000')
  lightwash(a,362,-2,152,217,'#ffb5534d','#ff883300')
  a.globalAlpha = k
  lightwash(a, 0, -79 - 10 * warmth, 426 + f * 250 + 24 * warmth, 457 + 25 * warmth, '#fff794a6', '#ffb6394a', '#ff7d3611', '#ff7d3600')
  // A gust bends both the wick light and its faint reflection. Carry
  // the deflection into the last warm pool of light on the wax.
  const puff = mode==='out' && !quiet ? ease((clock-.05)/.26)*(1-ease((clock-.33)/.38)) : 0
  lightwash(a, 22*puff, -34 - 16 * warmth + 17*puff, 129 + 22 * warmth, 195 + 30 * warmth - 24*puff, '#ffffd1', '#ffb5376c', '#ffb53700')
  // Keep the root fixed. A vowel rounds the belly before the tip unfurls.
  // A dim second flame in the frosted pane follows the wick.
  lightwash(a,-55+f*27+28*puff,-198-7*lift+42*(1-k),25,58*Math.max(.01,k),'#ffdc8eba','#ffb85547','#ffb84200')
  // A puff first catches the tip. The base follows when the hot
  // column gives way, keeping the flame attached to the wick.
  const bend = -18*lift + 23*accent + 38*puff
  const tip = -205 - 45 * lift + 17 * accent
  const width = .69 + .14 * open + .12 * accent
  a.transform(1,0,-f*.87,1,0,0)
  a.rotate(f + 1.226 * (1 - k))
  a.scale(k*(1-.21*puff), k*(1+f+.13*puff))
  let flame = a.createLinearGradient(0, tip + 7, 0, 13)
  flame.addColorStop(0, '#ffb935')
  flame.addColorStop(.58, '#fff693')
  flame.addColorStop(.89, '#fffdd4')
  flame.addColorStop(1, '#ff954500')
  a.fillStyle = flame
  a.beginPath()
  a.moveTo(0,9)
  a.bezierCurveTo(-83 * width,-23,-19 + bend * .45,-123 - 34 * lift,5 + bend,tip)
  a.bezierCurveTo(2 + bend * 1.25,-127 - 26 * lift,91 * width,-40,0,9)
  a.fill()
  oval(a, -3 * open, -54 - 13 * open, 14 + 4 * open, 53 + 15 * open, '#ffffed')
  if (open > .015) {
    // A warm hollow opens inside the white core, then closes on consonants.
    a.globalCompositeOperation = 'source-over'
    a.globalAlpha = k * .76 * ease(open * 1.7)
    a.translate(-4,-59 - 5 * open)
    const span = 15 - 5 * lift
    const height = 1 + 11 * open
    lightwash(a,0,3,span * 1.6,height * 1.8,'#ffbd48bb','#ffde7600')
    const inner = a.createLinearGradient(0,-height,0,height + 4)
    inner.addColorStop(0,'#db762b')
    inner.addColorStop(1,'#ffcd54')
    a.fillStyle = inner
    a.beginPath()
    a.moveTo(-span,-2)
    a.bezierCurveTo(-span * .45,6 - height,span * .45,6 - height,span,-2)
    a.bezierCurveTo(span * .74,6 + height,-span * .74,6 + height,-span,-2)
    a.fill()
  }
  a.restore()
  if (mode === 'out') {
    // Let the blue window remain visible after the warm light dies.
    a.save()
    a.globalAlpha = 1-k
    a.globalCompositeOperation = 'multiply'
    const dusk = a.createLinearGradient(0,Y-112*scale,0,Y+204*scale)
    dusk.addColorStop(0,'#90b6e1')
    dusk.addColorStop(.32,'#314875')
    dusk.addColorStop(1,'#172849')
    a.fillStyle=dusk
    a.fillRect(0,0,W,H)
    lightwash(a,X,Y+85*scale,238*scale,460*scale,'#171a29','#384769ac','#51618400')
    a.restore()
    const glow = 1 - ease((clock - 0.71) / 1.65)
    if (k < 0.74) {
      a.save()
      a.globalAlpha = glow * ease((.74-k)/.61)
      lightwash(a,X,Y,21*scale,17*scale,'#fff7b4','#ff965e85','#ff512000')
      a.restore()
    }
    let n = (clock - 0.55) / 1.97
    if (n > 0 && n < 1 && !quiet) {
      a.save()
      a.translate(X, Y)
      a.scale(scale, scale)
      a.globalAlpha = 0.26 * sin(cl(n) * pi)
      a.filter = 'blur(3px)'
      // The last puff rolls sideways. The tail lifts off the wick after
      // the ember cools, leaving a widening, slightly slower second curl.
      for (let j = 0; j < 3; j++) {
        a.beginPath()
        const tail = .67 * ease((n-.31)/.77)
        for (let i = 0; i <= 32; i++) {
          const h = mix(tail, 1, i/32)
          const spread = h * n
          const eddy = 10*h - 5*n + .35*j
          // Air resistance slows the initial puff. Buoyancy gradually
          // takes over as the plume gains height above the cooling wick.
          const drift=1-Math.exp(-3.4*spread)
          const x = drift*(123+(j-1)*13)+spread*(59*sin(eddy)+17*sin(eddy*1.69))
          const y = -spread*(310-16*j+22*cos(eddy))*(.54+.46*drift)
          a.lineTo(x,y)
        }
        a.strokeStyle = '#d7deeb'
        a.lineWidth = 2.1 + n * (1.6 + .47*j)
        a.stroke()
      }
      a.restore()
    }
  }
  if (mode === 'story' && story.ready && $('hints').checked) {
    const q = quiet ? 0.55 : (story.rest / 1.75) % 1
    a.globalAlpha = quiet ? 0.85 : 0.81*sin(pi*q)
    a.lineWidth = 1.85/zoom
    a.strokeStyle = '#fff5ca'
    a.beginPath()
    a.arc(X, Y-85*scale, (125-54*ease(q))*scale,0,pi*2)
    a.stroke()
  }
  a.restore()
}

let graphicsLost=false
function graphicsNotice(message){
  $('problemText').textContent=message
  if(!$('problem').open)$('problem').showModal()
}
$('retry').onclick=()=>location.reload()
function renderer(){
  try{return new T.WebGLRenderer({antialias:false})}
  catch {
    graphicsLost=true
    graphicsNotice('This game needs WebGL 2. Enable hardware acceleration or open the game in another browser.')
    throw new Error('WebGL 2 unavailable')
  }
}
const R = renderer(),
  cam = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 100),
  V = T.Vector3
let world = new T.Scene()
const gl = R.getContext(),
  ext = gl.getExtension('WEBGL_debug_renderer_info'),
  low = ext && /swiftshader|llvmpipe/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
document.body.prepend(R.domElement)
R.domElement.addEventListener('webglcontextlost',event=>{
  event.preventDefault()
  graphicsLost=true
  cancelInput()
  audio?.suspend().catch(()=>{})
  graphicsNotice('Graphics paused. Waiting for the browser to restore the picture. If the picture stays blank, reload from your last save.')
})
R.domElement.addEventListener('webglcontextrestored',()=>{
  graphicsLost=false
  $('problem').close()
  resize()
  old=performance.now()
  if(!panel.open && !album.open && !document.hidden)audio?.resume().catch(()=>{})
})
R.shadowMap.enabled = !low
R.shadowMap.type = T.PCFSoftShadowMap
let factor = 1,
  lag = 0
const compactGPU=matchMedia('(pointer: coarse)').matches || navigator.deviceMemory<=4
function renderRatio(){
  const budget=low?1048576:compactGPU?1555200:2621440
  return factor*Math.min(devicePixelRatio,1.65,Math.sqrt(budget/(W*H)),(low?1024:2560)/Math.max(W,H))
}
function resize() {
  W = Math.max(1,innerWidth)
  H = Math.max(1,innerHeight)
  portrait = W <= H
  veil.width = W
  veil.height = H
  R.setPixelRatio(renderRatio())
  R.setSize(W, H)
  base()
}
onresize = resize
resize()
let geo = {},
  mats = {},
  sphere = new T.SphereGeometry(1, low ? 20 : 28, low ? 14 : 20),
  cube = new T.BoxGeometry(),
  cylinder = new T.CylinderGeometry(1, 1, 1, 32)
function add(g, o, x = 0, y = 0, z = 0) {
  g.add(o)
  o.position.set(x, y, z)
  return o
}
function group(x, y, z, g = world) {
  return add(g, new T.Group(), x, y, z)
}
function mesh(g, shape, c, x, y, z, w, h, d) {
  let o = add(
    g,
    new T.Mesh(
      shape,
      (mats[c] ??= low
        ? new T.MeshLambertMaterial({ color: c, flatShading: false })
        : new T.MeshStandardMaterial({ color: c, roughness: 0.91, flatShading: false })),
    ),
    x,
    y,
    z,
  )
  o.scale.set(w, h, d)
  o.castShadow = o.receiveShadow = true
  return o
}
function box(x, y, z, w, h, d, c, g = world, r = 0.05) {
  let key = [w, h, d, r]
  return r
    ? mesh(g, (geo[key] ??= new RoundedBoxGeometry(w, h, d, low ? 1 : 2, r)), c, x, y, z, 1, 1, 1)
    : mesh(g, cube, c, x, y, z, w, h, d)
}
function ball(x, y, z, w, h, d, c, g = world) {
  return mesh(g, sphere, c, x, y, z, w, h, d)
}
function cyl(x, y, z, w, h, c, g = world) {
  return mesh(g, cylinder, c, x, y, z, w, h, w)
}
function rod(g, a, b, r, c) {
  let A = new V(...a),
    B = new V(...b),
    D = B.clone().sub(A),
    o = cyl(...A.lerp(B, 0.5).toArray(), r, D.length(), c, g)
  o.quaternion.setFromUnitVectors(new V(0, 1, 0), D.normalize())
  return o
}
const oak = 0x965336,
  honey = 0xeeb35f,
  milk = 0xffebbe,
  rust = 0xcc5335,
  green = 0x37796d,
  blue = 0x35556b,
  dark = 0x392731,
  pink = 0xde8062,
  skin = 0xf4ad78
let C,
  P,
  K,
  B,
  L,
  F,
  bike,
  partner,
  baby,
  blocks,
  stage,
  u,
  t,
  progress,
  fade,
  ready,
  angle = pi / 4

function paint(w, h, draw) {
  let paper = document.createElement('canvas')
  paper.width = w
  paper.height = h
  let c = paper.getContext('2d')
  draw(c, w, h)
  let tex = new T.CanvasTexture(paper)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
function lightwash(c, x, y, rx, ry, ...colors) {
  c.save()
  c.translate(x, y)
  c.scale(rx, ry)
  c.fillStyle = glow(c, 0, 0, 1, ...colors)
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}
function noise(c, w, h, power) {
  let img = c.getImageData(0, 0, w, h),
    d = img.data
  for (let i = 0; i < d.length; i += 4) {
    let n = (random() - 0.5) * power
    d[i] += n
    d[i + 1] += n
    d[i + 2] += n
  }
  c.putImageData(img, 0, 0)
}
// Layered mist painted at startup, behind the floating sets.
function cloudBank(c, w, h, strength) {
  const old = seed
  seed = 934
  let tile = document.createElement('canvas')
  tile.width = 640
  tile.height = 400
  let ctx = tile.getContext('2d')
  ctx.globalCompositeOperation = 'lighter'
  for (let n = 6; n < 400; n *= 2) {
    let layer = document.createElement('canvas')
    layer.width = n
    layer.height = Math.ceil(0.64 * n)
    let l = layer.getContext('2d')
    for (let j = 0; j < layer.height; j++)
      for (let i = 0; i < n; i++) {
        l.fillStyle = 'rgba(161,195,215,' + random() ** 2 * 0.86 * (6 / n) ** 0.55 + ')'
        l.fillRect(i, j, 1, 1)
      }
    ctx.drawImage(layer, 0, 0, 640, 400)
  }
  ctx.globalCompositeOperation = 'destination-in'
  lightwash(ctx, 318, 245, 300, 105, '#fff', '#ffffffd9', '#ffffff00')
  c.save()
  c.globalAlpha = strength
  c.drawImage(tile, 0, 0, w, h)
  c.restore()
  seed = old
}
// Each triangle keeps its own normal and a small pigment variation.
function facets(parent) {
  const coords = [],
    colors = []
  function tri(a, b, c, color, vary = 0.19) {
    const tone = new T.Color(color).multiplyScalar(1 + (random() - 0.5) * vary)
    coords.push(...a, ...b, ...c)
    for (let j = 0; j < 3; j++) colors.push(tone.r, tone.g, tone.b)
  }
  function quad(a, b, c, d, color, vary) {
    if (random() < 0.5) {
      tri(a, b, c, color, vary)
      tri(a, c, d, color, vary)
    } else {
      tri(a, b, d, color, vary)
      tri(b, c, d, color, vary)
    }
  }
  function finish(plaster = false) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.computeVertexNormals()
    const obj = add(
      parent,
      new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })),
    )
    if (plaster) {
      // Average only the room-facing plaster. Preserve the cut edge of the set.
      const normals = geo.attributes.normal, shared = new Map(), uv = []
      for (let i=0;i<normals.count;i++) {
        const x=coords[i*3], y=coords[i*3+1]
        uv.push(x*.52,y*.52)
        if (normals.getZ(i)<.7) continue
        const key=x+','+y
        if (!shared.has(key)) shared.set(key,[])
        shared.get(key).push(i)
      }
      for (const indices of shared.values()) {
        const normal=new V(), temp=new V()
        for (const i of indices) normal.add(temp.fromBufferAttribute(normals,i))
        normal.normalize()
        for (const i of indices) normals.setXYZ(i,normal.x,normal.y,normal.z)
      }
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      const lime=paint(384,384,(c,w,h)=>{
        c.fillStyle='#faf7f4'
        c.fillRect(0,0,w,h)
        noise(c,w,h,29)
      })
      lime.wrapS=lime.wrapT=T.RepeatWrapping
      obj.material.map=lime
    }
    obj.userData.facet = true
    obj.receiveShadow = obj.castShadow = true
  }
  return { tri, quad, finish }
}
function island(w, d, outside = false, district = false) {
  if (hasNeighbourhood() && !district) return
  const keep = seed
  seed = 2137 + w
  const { quad, finish } = facets(world),
    deep = district ? 4.2 : w === 4 ? 1.75 : 2.45
  const n = 40,
    ring = []
  for (let j = 0; j < 6; j++) {
    let row = [],
      radius = (district ? [.99,.99,.945,.79,.52,0] : [1, 0.97, 0.86, 0.65, 0.39, 0])[j],
      drop = [0.055, 0.21, 0.44, 0.67, 0.84, 1][j]
    for (let i = 0; i < n; i++) {
      let a = ((i + 0.24 * random()) * 2 * pi) / n,
        corner = (k) => Math.sign(k) * Math.abs(k) ** (district ? .145+.041*j : 0.42 + 0.07 * j)
      let r = radius * (district ? .945+random()*.079 : 0.91 + random() * 0.14)
      row.push([
        (w === 8 && C < 7 ? 1 : 0) + (w === 8 && C < 7 ? 10 : w) * 0.5 * r * corner(cos(a)),
        -deep * (drop + (j === 5 ? 0 : random() * 0.13)),
        d * 0.5 * r * corner(sin(a)),
      ])
    }
    ring.push(row)
    if (j)
      for (let i = 0; i < n; i++) {
        let k = (i + 1) % n
        const palette = [0x514843, 0x695747, 0x443e40, 0x59473b, 0x484346, 0x79634e]
        quad(
          ring[j - 1][i],
          ring[j - 1][k],
          row[k],
          row[i],
          palette[Math.floor(random() * palette.length)],
          0.65,
        )
      }
  }
  finish()
  for (let i = 0; i < 20; i++) {
    let [x, y, z] = ring[2][i * 2]
    if ((x < 0 && z < 0) || i % 3 === 0) continue
    const s = deep * (0.18 + random() * 0.225)
    for (let j = 0; j < 4; j++) {
      const a = x + (random() - 0.56) * 0.23,
        b = y - s * 0.26,
        e = z + (random() - 0.56) * 0.23
      rod(world, [x, y, z], [a, b, e], (0.031 - 0.007 * j) * deep * 0.58, 0x493124)
      if (j === 2) rod(world, [x, y, z], [a + 0.16, b - 0.1, e - 0.11], 0.009, 0x593829)
      x = a
      y = b
      z = e
    }
  }
  if (!outside) {
    for (let axis of [0, 1]) {
      let g = group(0, 0, 0),
        span = axis ? d : w,
        depth = axis ? w : d
      g.rotation.y = axis ? pi / 2 : 0
      for (let i of [-0.37, 0, 0.37]) {
        let x = span * i
        box(x, axis ? -0.413 : -0.233, 0, 0.174, 0.18, depth + 0.47, 0x71452c, g, 0.012)
        for (let j = 0; j < 3; j++)
          box(x, -0.29 - .18*axis + 0.047 * j, depth * 0.5 + 0.236, 0.144, 0.009, 0.005, 0x462a20, g, 0)
      }
      if (w === 4) continue
      let count = Math.round(span * 4)
      for (let i = 0; i < count; i++) {
        let x = -span / 2 + ((i + 0.5) * span) / count,
          len = 0.14 + random() * 0.106
        box(
          x,
          -0.068 - .006*axis,
          depth / 2 + len * 0.5 - 0.119,
          span / count - 0.005,
          0.132,
          len,
          [0x955b38, 0x865434, 0x9a6742, 0x80442b][i % 4],
          g,
          0.006,
        )
      }
    }
  }
  seed = keep
}
function clayWall(g, w, h, left, color, edgeDrop) {
  const old = seed
  seed = left ? 654 : 79
  const { quad, finish } = facets(g),
    rows = [],
    cols = Math.ceil(w * 2.8),
    n = 7
  for (let j = 0; j <= n; j++) {
    const row = []
    for (let i = 0; i <= cols; i++) {
      let u = i / cols,
        outer = left ? 1 - u : u
      let top =
        h -
        edgeDrop * outer ** 4 -
        (w < 5 ? 0.52 : 0.23) * (1 - outer) ** 3 +
        0.106 * sin(pi * u) +
        0.165 * (random() - 0.5)
      let x =
        w * (u - 0.5) + (i && i < cols ? (random() - 0.5) * 0.26 : outer ? (random() - 0.5) * 0.077 : 0)
      let y = (top * j) / n + (j && j < n ? (random() - 0.5) * 0.27 : 0)
      row.push([x, y, 0.082 - random() * 0.031])
    }
    rows.push(row)
  }
  // The rear wall has a real opening on moving day. Align the boundary
  // vertices to the jambs before triangulating the surrounding plaster.
  const exit=C===6 && !left && w>7.9
  if(exit)for(let j=0;j<=5;j++) {
    for(let i=18;i<=22;i++){
      rows[j][i][0]=2.413+(i-18)*.329
      rows[j][i][1]=2.39*j/5
    }
  }
  const back = (p) => [p[0], p[1], -0.109]
  for (let j = 0; j < n; j++)
    for (let i = 0; i < cols; i++) {
      const a = rows[j][i],
        b = rows[j][i + 1],
        c = rows[j + 1][i + 1],
        d = rows[j + 1][i]
      if(!(exit && j<5 && i>=18 && i<22))quad(a, b, c, d, color, 0.019)
      if (j === n - 1) quad(c, d, back(d), back(c), 0x786556)
      if (!i) quad(a, d, back(d), back(a), 0x715d52)
      if (i === cols - 1) quad(b, c, back(c), back(b), 0x715d52)
    }
  finish(true)
  for(const [x,width] of exit ? [[(2.413-w/2)/2,w/2+2.413],[(3.729+w/2)/2,w/2-3.729]] : [[0,w]]){
    box(x,.076,.103,width,.15,.078,0x764529,g,.008)
    box(x,.154,.109,width,.025,.085,0xa56b43,g,.005)
  }
  seed = old
}
function woven(x, z, s) {
  const tex = paint(864, 576, (c, w, h) => {
    c.fillStyle = '#dfad73'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 6; i++) {
      const p = 9 + i * 10
      c.strokeStyle = ['#703c2a', '#c37a43', '#704034', '#49605b', '#ffe3a1', '#983f2d'][i]
      c.lineWidth = 9
      c.strokeRect(p, p, w - p * 2, h - p * 2)
    }
    for (let j = -11; j <= 11; j++)
      for (let i = -18; i <= 18; i++) {
        const r = Math.abs(i) + Math.abs(j)
        let color = [
          '#88543b',
          '#f4c47d',
          '#526260',
          '#f4c47d',
          '#b46038',
          '#a94f2b',
          '#f6cf88',
          '#9b512d',
          '#ac5834',
          '#f3c880',
          '#66736a',
        ][r]
        const a = Math.abs(Math.abs(i) - 15) + Math.abs(j)
        if (a <= 5) color = ['#ead29a', '#89402e', '#a15232', '#5d6761', '#f1d393', '#a44c2b'][a]
        if (color) {
          c.fillStyle = color
          c.fillRect(422 + i * 19, 278 + j * 19, 20, 20)
        }
      }
    for (let i = 0; i < w; i += 4) {
      c.fillStyle = '#532e2130'
      c.fillRect(i, 0, 1, h)
    }
    for (let j = 0; j < h; j += 3) {
      c.fillStyle = '#fffbd72e'
      c.fillRect(0, j, w, 1)
    }
    noise(c, w, h, 43)
  })
  const mat = group(x, 0, z)
  mat.rotation.y = s < 1 ? -0.095 : 0.071
  if(C===1){
    const yaw=mat.rotation.y
    props.rugHeight=p=>{
      const dx=p.x-x, dz=p.z-z
      const left=1.145*s-Math.abs(dx*cos(yaw)-dz*sin(yaw))
      const front=.763*s-Math.abs(dx*sin(yaw)+dz*cos(yaw))
      return .024*ease((Math.min(left,front)+.046)/.092)
    }
  }
  shade(0, 0, s * 3, s * 2.1, 0.75, 0.009, mat)
  const rug = surface(mat, 0, 0.024, 0, s * 2.29, s * 1.526, tex, 0, 1, true)
  rug.material = new T.MeshLambertMaterial({ map: tex })
  rug.receiveShadow = true
  for (let i of [-1, 1])
    for (let j = -25; j <= 25; j++) {
      box(
        i * s * 1.18,
        0.017,
        j * s * 0.029,
        s * (0.104 + 0.016 * sin(j * 8 + i)),
        0.012,
        s * 0.015,
        0xe3bd84,
        mat,
        0,
      ).rotation.y = 0.24 * sin(j * 14 + i)
    }
}

const horizon = paint(1536, 960, (c, w, h) => {
  c.fillStyle = '#121d26'
  c.fillRect(0, 0, w, h)
  lightwash(c, 765, 476, 850, 810, '#726454', '#394957', '#23333f', '#172531', '#111b25')
  cloudBank(c, w, h, 0.22)
  for (let i = 0; i < 200; i++)
    oval(
      c,
      775 + (random() - 0.5) * 1030,
      465 + (random() - 0.5) * 770,
      0.3 + random(),
      0.4 + random(),
      'rgba(255,218,158,' + random() * 0.54 + ')',
    )
  noise(c, w, h, 4)
})
const penumbra = paint(128, 128, (c) => lightwash(c, 64, 64, 64, 64, '#210f21df', '#210f2190', '#220e2000'))
const halo = paint(128, 128, (c) =>
  lightwash(c, 64, 64, 64, 64, '#ffda8caa', '#ffb5544a', '#ff9c3110', '#ffae4c00'),
)
const plane = new T.PlaneGeometry()
function surface(g, x, y, z, w, h, map, rot = 0, opacity = 1, ground = false) {
  let mat = new T.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false })
  let o = add(g, new T.Mesh(plane, mat), x, y, z)
  o.rotation.y = rot
  o.scale.set(w, h, 1)
  if (ground) o.rotation.x = -pi / 2
  return o
}
function shade(x, z, w, h, alpha = 0.65, y = 0.009, g = world) {
  return surface(g, x, y, z, w, h, penumbra, 0, alpha, true)
}
function shine(x, y, z, s, opacity = 0.6, g = world) {
  let sprite = add(
    g,
    new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        opacity,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
    x,
    y,
    z,
  )
  sprite.scale.setScalar(s)
  return sprite
}
function glowMat(o, color) {
  o.material = new T.MeshBasicMaterial({ color })
  return o
}
function boards(x, z, w, d, nursery = false) {
  let tex = paint(1280, 1024, (c, W, H) => {
    let h = H / (nursery ? 16 : 22)
    for (let j = 0; j < H / h; j++) {
      let y = j * h
      for (let x = -random() * 510; x < W; ) {
        let l = 260 + random() * 300
        c.fillStyle = ['#a46a4e', '#a77051', '#b07554', '#9b624a', '#ac7051', '#a96d4c'][
          Math.floor(random() * 6)
        ]
        c.fillRect(x, y, l, h)
        for (let k = 0; k < 100; k++) {
          let yy = y + random() * h
          c.beginPath()
          c.moveTo(x, yy)
          c.bezierCurveTo(x + l * 0.3, yy + random() * 6 - 3, x + l * 0.7, yy + random() * 5 - 2, x + l, yy)
          c.strokeStyle = k % 3 ? '#63353519' : '#ffe19a1a'
          c.lineWidth = random() * 2
          c.stroke()
        }
        c.strokeStyle = '#3e202795'
        c.lineWidth = 1.6
        c.strokeRect(x, y, l, h)
        c.fillStyle = '#ffda9944'
        c.fillRect(x + 1, y + 1, l - 2, 1.5)
        x += l
      }
    }
    lightwash(c, W * 0.55, H * 0.45, W * 0.7, H * 0.78, '#ffbf6355', '#77323422', '#1a112983')
    let edge = c.createLinearGradient(0, 0, 0, H)
    edge.addColorStop(0, '#280e25a6')
    edge.addColorStop(0.11, '#220e2000')
    edge.addColorStop(0.95, '#220e2000')
    edge.addColorStop(1, '#200d2229')
    c.fillStyle = edge
    c.fillRect(0, 0, W, H)
    noise(c, W, H, 11)
  })
  if (nursery) {
    // Individual boards follow the chipped rim, sharing one grain texture.
    const verts = [],
      uv = []
    for (let j = 0; j < 16; j++) {
      const end = 2.018 + 0.069 * sin(j * 4.38) - 0.036 * Math.max(0, j - 12) ** 2
      const edge = 1.875 - 0.25 * j
      const mid = -2 + (end + 2) / 2
      box(mid, -0.075, -edge, end + 2, 0.142, 0.247, 0x895135, world, 0.005)
      const z0 = -edge - 0.123,
        z1 = -edge + 0.123
      for (let [a, b] of [
        [-2, z0],
        [-2, z1],
        [end, z1],
        [-2, z0],
        [end, z1],
        [end, z0],
      ]) {
        verts.push(a, 0.001, b)
        uv.push((a + 2) * 0.244, 1 - j / 16 - (b === z1 ? 1 / 16 : 0))
      }
    }
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    geom.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geom.computeVertexNormals()
    let top = add(world, new T.Mesh(geom, new T.MeshLambertMaterial({ map: tex })))
    top.receiveShadow = top.userData.facet = true
    if(!nextBirth)island(w, d)
    return
  }
  let floor = surface(world, x, 0.001, z, w, d, tex, 0, 1, true)
  floor.material = new T.MeshLambertMaterial({ map: tex })
  floor.receiveShadow = true
  box(x, -0.074, z, w, 0.138, d, 0x613a28, world, 0.009)
  if (w <= 8) island(w, d)
}
function nightWindow(x, y, z, s = 1, rot = 0) {
  let g = group(x, y, z)
  g.rotation.y = rot
  g.scale.setScalar(s)
  let sky = paint(256, 300, (c, w, h) => {
    let dusk = c.createLinearGradient(0, 0, 0, h)
    dusk.addColorStop(0, C === 1 || C === 2 ? '#729dc5' : C === 6 ? '#a56677' : '#20203b')
    dusk.addColorStop(1, C === 1 || C === 2 ? '#ffebb7' : C === 6 ? '#ffc58a' : '#686988')
    c.fillStyle = dusk
    c.fillRect(0, 0, w, h)
    if (C === 1 || C === 2 || C === 6) {
      for (let i = 0; i < 17; i++)
        oval(c, random() * w, h - 23 - random() * 38, 38, 69, C === 6 ? '#bb6646' : '#8b9e61')
    } else
      for (let i = 0; i < 18; i++) {
        let x = random() * w,
          y = random() * h
        oval(c, x, y, random() * 2, 1.5, '#ffefd8')
        lightwash(c, x, y, 10, 10, '#ffe7b051', '#ffdf8100')
      }
    noise(c, w, h, 13)
  })
  surface(g, 0, 0, 0.026, 1.07, 1.25, sky)
  if (C === 0 || C === 8) {
    const tail = Array.from({ length: 12 }, (_, j) => shine(0, 0, 0.041, 0.147 - j * 0.009, 0.7, g))
    scenery.push((t) => {
      for (let j = 0; j < tail.length; j++) {
        const q = (((t + 4) % 13.6) - j * 0.024) / 1.53
        tail[j].position.set(-0.47 + 0.94 * q, 0.54 - 0.42 * q, 0.041)
        tail[j].material.opacity = sin(pi * cl(q)) ** 2 * (1 - j / 12) * 0.84
      }
    })
  }
  for (let i of [-1, 0, 1]) {
    box(i * 0.554, 0, 0.059, i ? 0.07 : 0.04, 1.32, 0.105, 0x925930, g, 0.009)
    box(0, i * 0.634, 0.06, 1.16, i ? 0.072 : 0.04, 0.106, 0x965833, g, 0.009)
  }
  box(0, -0.703, 0.073, 1.28, 0.08, 0.24, timber, g, 0.013)
  let blueLight = add(
    g,
    new T.PointLight([1, 2, 6].includes(C) ? 0xffdd89 : 0x97b9ff, C === 0 ? 1.45 : 2.47, 4.5),
    0,
    0,
    0.48,
  )
}
const timber = 0x945536,
  walnut = 0x653b30,
  linen = 0xf7d3a0,
  cream = 0xf4e1ce
function lamp(x, z, s = 1) {
  let g = group(x, 0, z)
  g.rotation.y = C >= 7 ? -0.14 : 0.104
  g.scale.setScalar(s)
  shade(x, z, 1.44 * s, 1.24 * s)
  for (let i of [-1, 1])
    for (let j of [-1, 1]) {
      box(i * 0.26, 0.34, j * 0.234, 0.058, 0.68, 0.063, walnut, g, 0.007)
      shade(i * 0.26, j * 0.234, 0.26, 0.2, 0.77, 0.015, g)
    }
  box(0, 0.17, 0, 0.54, 0.041, 0.5, timber, g)
  box(0, 0.578, 0, 0.55, 0.17, 0.51, timber, g, 0.015)
  box(0, 0.697, 0, 0.67, 0.06, 0.61, 0xbc8052, g, 0.012)
  ball(0.03, 0.575, 0.27, 0.039, 0.039, 0.036, honey, g)
  for (let y of [0.77, 1.178]) box(0, y, 0, 0.339, 0.054, 0.339, 0x613b25, g, 0.014)
  for (let i of [-1, 1])
    for (let j of [-1, 1]) box(i * 0.134, 0.973, j * 0.134, 0.027, 0.39, 0.027, 0x5b3924, g, 0.003)
  const glass = glowMat(box(0, 0.974, 0, 0.244, 0.329, 0.244, linen, g, 0.006), 0xffdd81)
  const roof = add(
    g,
    new T.Mesh((geo.lanternRoof ??= new T.ConeGeometry(0.28, 0.17, 4)), mats[walnut]),
    0,
    1.286,
    0,
  )
  roof.rotation.y = pi / 4
  mesh(
    g,
    (geo.hook ??= new T.TorusGeometry(0.049, 0.012, 7, 16)),
    walnut,
    0,
    1.391,
    0,
    1,
    1,
    1,
  ).rotation.y = 0.66
  for (let j = 0; j < 2; j++) {
    const book = group(j ? -0.026 : 0.022, 0.222 + 0.064 * j, j ? 0.056 : 0.019, g)
    book.rotation.y = j ? -0.18 : 0.058
    box(0, 0, 0, 0.33, 0.063, 0.343, j ? green : rust, book, 0.015)
    box(0, 0, 0.024, 0.315, 0.041, 0.314, linen, book, 0.009)
  }

  const flame = add(g, new T.PointLight(0xffca63, 1.64 * s * s, 3.4 * s), 0.06, 1.11, 0.08)
  lantern(
    glass,
    flame,
    [shine(0.14, 1.02, 0.104, 1.35, 0.53, g), shine(0.157, 1.02, 0.169, 0.76, 0.45, g)],
    x,
  )
  for (let j = 0; j < 3; j++) {
    let mote = shine(0, 1.41, 0, 0.08, 0.4, g)
    scenery.push((t, l) => {
      const f = (t * 0.23 + j / 3) % 1
      mote.position.set(0.1 + 0.11 * sin(5 * f + j), 1.33 + f * 0.72, 0.12 + 0.08 * cos(f * 4))
      mote.material.opacity = 0.61 * sin(pi * f) ** 2
    })
  }
}
function bear(x, y, z, s, rot = 0.25, parent = world) {
  let g = group(x, y, z, parent)
  g.scale.setScalar(s)
  g.rotation.y = rot
  const repaired = C >= 5 || (C === 0 && heir)
  const fur = repaired ? 0xaf8569 : 0xc69b7d
  if (repaired) {
    // The ear the candle remembers, and the worn knee patched with an old shirt.
    for (let i=-2;i<=2;i++)
      box(0.139+0.012*i,0.571-0.006*i,0.091,0.006,0.038,0.009,linen,g,0.002).rotation.z=-0.39
    ball(-0.072,0.219,0.133,0.062,0.061,0.015,0x557d73,g)
    for (let i=0;i<8;i++) {
      const a = i*pi/4
      box(-0.072+0.053*cos(a),0.219+0.051*sin(a),0.148,0.008,0.018,0.006,cream,g,0).rotation.z=a
    }
  }
  ball(0, 0.225, 0, 0.17, 0.208, 0.145, fur, g)
  ball(0, 0.472, 0, 0.196, 0.183, 0.168, fur, g)
  for (let i of [-1, 1]) {
    ball(i * 0.15, 0.606, 0, 0.078, 0.081, 0.059, fur, g)
    ball(i * 0.15, 0.609, 0.04, 0.045, 0.052, 0.037, 0x98675b, g)
    ball(i * 0.076, 0.492, 0.152, 0.019, 0.019, 0.019, dark, g)
    ball(i * 0.177, 0.235, 0.053, 0.068, 0.144, 0.062, fur, g).rotation.z = i * 0.51
    ball(i * 0.137, 0.095, 0.142, 0.087, 0.09, 0.111, fur, g)
    ball(i * 0.137, 0.091, 0.22, 0.062, 0.062, 0.04, linen, g)
  }
  ball(0, 0.423, 0.151, 0.094, 0.071, 0.049, linen, g)
  ball(0, 0.449, 0.204, 0.029, 0.022, 0.016, dark, g)
  // Stitched mouth and bead catchlights clear the shorter pile on the muzzle.
  rod(g,[0,.439,.2],[0,.408,.201],.0038,dark)
  for (const side of [-1,1]) {
    rod(g,[0,.408,.201],[side*.021,.403,.199],.0036,dark)
    rod(g,[side*.021,.403,.199],[side*.037,.412,.197],.0036,dark)
    ball(side*.076-.005,.499,.169,.005,.005,.004,cream,g)
  }
  // One draw for all the tapered tufts. Keep randomness local to Teddy.
  const saved=seed, vertices=[], normals=[], tones=[]
  seed=347
  for (const part of g.children) {
    if (part.material!==mats[fur]) continue
    const size=part.scale
    const count=Math.ceil(26500*(size.x*size.y+size.y*size.z+size.x*size.z))
    for (let i=0;i<count;i++) {
      const y=2*random()-1, r=Math.sqrt(1-y*y), az=2*pi*random()
      const dir=new V(r*cos(az),y,r*sin(az))
      const root=dir.clone().multiply(size).applyQuaternion(part.quaternion).add(part.position)
      const n=dir.divide(size).normalize().applyQuaternion(part.quaternion)
      const short=root.z>.10 && root.y>.35 && root.y<.54 && Math.abs(root.x)<.12
      const length=(.011+.016*random())*(short ? .3 : 1)
      const tip=root.clone().addScaledVector(n,length)
      tip.y-=length*.48
      tip.x+=length*(random()-.5)
      const across=new V(random()-.5,random()-.5,random()-.5).cross(n).normalize()
      const tone=.62+random()*.62
      root.addScaledVector(n,-.003)
      for(const side of [-1,1,0]) {
        const p=side ? root.clone().addScaledVector(across,side*.005) : tip
        vertices.push(p.x,p.y,p.z)
        normals.push(n.x,n.y,n.z)
        const value=side ? tone*.78 : tone*1.28
        tones.push(value,value,value)
      }
    }
  }
  seed=saved
  const pile=new T.BufferGeometry()
  for(const [key,list] of [['position',vertices],['normal',normals],['color',tones]])
    pile.setAttribute(key,new T.Float32BufferAttribute(list,3))
  const fuzz=add(g,new T.Mesh(pile,new T.MeshLambertMaterial({color:fur,vertexColors:true,side:T.DoubleSide})))
  fuzz.receiveShadow=fuzz.userData.facet=true
  if (parent === world) shade(x, z, s * 1.23, s * 0.84, 0.89, y + 0.014)
}
function rocking(x, z, s = 1) {
  let g = group(x, 0, z)
  animateSet(g, (t) => {
    const still=!C ? ease((hero.userData.exitTime||0)/4) : 0
    const a = 0.047 * sin(2.23 * t) * (0.53 + 0.47 * cos(0.43 * t)) * (1-still)
    g.rotation.order = 'YXZ'
    g.rotation.x = a
    g.position.y = 0.86 * a * a
  })
  g.rotation.y = 1.24
  g.scale.setScalar(s)
  shade(x, z, 1.7 * s, 1.48 * s)
  for (let i of [-1, 1]) {
    let pts = []
    for (let j = -6; j <= 6; j++) pts.push(new V(i * 0.338, 0.045 + j * j * 0.0034, j * 0.108))
    mesh(
      g,
      (geo['rail' + i] ??= new T.TubeGeometry(new T.CatmullRomCurve3(pts), 18, 0.036, 8, false)),
      walnut,
      0,
      0,
      0,
      1,
      1,
      1,
    )
    for (let j of [-1, 1])
      rod(g, [i * 0.33, 0.075, j * 0.285], [i * 0.316, 0.762, j * 0.229], 0.028, timber)
    box(i * 0.328, 0.795, 0, 0.087, 0.062, 0.689, timber, g, 0.028)
    rod(g, [i * 0.32, 0.47, -0.24], [i * 0.32, 1.39, -0.477], 0.036, walnut)
  }
  box(0, 0.462, 0, 0.724, 0.083, 0.648, timber, g)
  box(0, 0.542, 0.055, 0.61, 0.118, 0.563, linen, g, 0.054)
  for (let j = -2; j <= 2; j++) rod(g, [j * 0.101, 0.48, -0.25], [j * 0.101, 1.25, -0.447], 0.023, timber)
  box(0, 1.29, -0.45, 0.635, 0.167, 0.061, timber, g).rotation.x = -0.24
  box(-0.348, 0.589, 0.061, 0.074, 0.524, 0.34, 0xab8581, g)
  for (let i = 0; i < 9; i++) box(-0.369, 0.302, -0.082 + i * 0.036, 0.018, 0.093, 0.016, cream, g)
}
function crib() {
  let g = group(0.34, 0, -1.094)
  shade(0.39, -0.99, 3.84, 2.02, 0.96)
  shade(0.34, -1.08, 2.9, 1.46, 0.94)
  box(0, 0.361, 0, 2.21, 0.178, 1.035, timber, g, 0.023)
  box(0, 0.532, 0, 1.995, 0.187, 0.926, cream, g, 0.082)
  box(0.417, 0.656, 0, 0.714, 0.142, 0.796, 0xffedcd, g, 0.063)
  for (let i of [-1, 1]) {
    for (let j of [-1, 1]) {
      box(i * 1.075, 0.667, j * 0.508, 0.108, 1.33, 0.104, timber, g, 0.016)
      ball(i * 1.075, 1.331, j * 0.508, 0.063, 0.048, 0.063, timber, g)
      shade(i * 1.075, j * 0.508, 0.36, 0.3, 0.84, 0.015, g)
    }
    box(0, 1.174, i * 0.518, 2.18, 0.088, 0.09, 0xaa6841, g, 0.016)
    for (let j = -6; j <= 6; j++) box(j * 0.16, 0.773, i * 0.512, 0.05, 0.737, 0.041, 0xc38354, g, 0.01)
    for (let j = -4; j <= 4; j++) {
      let y = 1.37 - j * j * 0.006
      box(i * 1.079, (y + 0.347) / 2, j * 0.106, 0.064, y - 0.347, 0.106, timber, g, 0.009)
    }
    for (let j = -5; j <= 5; j++)
      box(i * 1.079, 1.385 - j * j * 0.0043, j * 0.094, 0.104, 0.075, 0.125, walnut, g, 0.014).rotation.x =
        j * 0.09
  }
}
// The environment has a separate clock so reduced motion can stop it without
// freezing the parent, the child's actions or the musical prompts.
let breezeTime = 0,
  lightTime = 0,
  scenery = []
function drift(x, t = breezeTime) {
  const q = t - 0.32 * x
  return (
    (0.54 + 0.35 * sin(0.55 * q)) * (sin(q * 1.63) + 0.36 * sin(3.44 * q + 0.24 * x)) + 0.23 * sin(0.76 * q)
  )
}
function animateSet(root, update) {
  root.userData.moving = true
  scenery.push(update)
}
function lantern(glass, light, halos, phase) {
  if (light) {
    light.userData.lantern = true
    for (const o of [glass, ...halos]) o.material.userData.lantern = true
  }
  const base = glass.material.color.clone(),
    strength = light?.intensity
  const sprites = halos.map((o) => [o, o.material.opacity, o.scale.x])
  scenery.push((t, l) => {
    const q = l + phase
    const flame =
      0.45 * sin(4.1 * q + 0.8 * sin(q * 2.1)) +
      0.22 * sin(8.71 * q) +
      0.15 * sin(11.4 * q) +
      0.18 * cos(1.82 * q)
    glass.material.color.copy(base).multiplyScalar(0.97 + 0.16 * flame)
    if (light) {
      light.intensity =
        strength *
        (1 +
          0.168 * flame +
          (!C && !$('soft').checked ? 0.12 * bells.reduce((n, b) => Math.max(n, b.life), 0) : 0))
      light.position.x = 0.06 + 0.018 * sin(q * 3.1)
      light.position.y = 1.08 + 0.026 * flame
    }
    for (const [o, alpha, r] of sprites) {
      o.material.opacity = alpha * (1 + 0.25 * flame)
      o.scale.setScalar(r * (1 + 0.095 * flame))
    }
  })
}
function flutter(anchor, phase, day) {
  const root = group(...anchor),
    wings = []
  for (const side of [-1, 1]) {
    const wing = group(0, 0, 0, root)
    ball(0.057 * side, 0, 0, 0.069, 0.012, 0.051, day ? 0xffbd56 : 0xffedba, wing)
    ball(0.037 * side, 0, -0.055, 0.044, 0.009, 0.03, day ? 0xb84e24 : 0xb88a52, wing)
    wings.push(wing)
  }
  ball(0, 0, 0, 0.011, 0.012, 0.08, walnut, root)
  root.scale.setScalar(day ? 1 : 0.54)
  animateSet(root, (t) => {
    const a = t + phase,
      b = day ? 1.26 : 0.46
    root.position.set(
      anchor[0] + b * sin(a * 1.36),
      anchor[1] + 0.31 * cos(a * 1.68) + 0.09 * sin(4 * a),
      anchor[2] + b * 0.68 * sin(a * 2.72),
    )
    root.rotation.set(0.28 * sin(a * 3), Math.atan2(cos(a * 1.36), 1.36 * cos(a * 2.72)), 0.21 * sin(a * 2))
    wings[0].rotation.z = -0.4 - 0.86 * sin(23 * a)
    wings[1].rotation.z = -wings[0].rotation.z
  })
}
function sparks() {
  const street = C === 3 || C === 4,
    n = street ? 62 : 38
  const points = new T.BufferGeometry(),
    attr = new T.BufferAttribute(new Float32Array(3 * n), 3)
  points.setAttribute('position', attr)
  const material = new T.PointsMaterial({
    size: street ? 0.063 : 0.042,
    map: halo,
    transparent: true,
    opacity: 0.79,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const dust = add(world, new T.Points(points, material))
  dust.frustumCulled = false
  dust.userData.facet = true
  scenery.push((t) => {
    material.size = Math.max(3, Math.min(10, R.domElement.height * (street ? 0.011 : 0.009)))
    for (let i = 0; i < n; i++) {
      const f = (i * 0.618 + t * (0.039 + 0.012 * sin(9 * i))) % 1
      const x = (street ? 7 : C ? 3.4 : 1.67) * sin(i * 67) + 0.25 * sin(i + t * 0.61) + 0.094 * drift(i, t)
      attr.setXYZ(i, x, 0.12 + f * 2.78, (C ? 2.18 : 1.64) * cos(i * 28) + 0.16 * sin(t + i))
    }
    attr.needsUpdate = true
  })
}
// One periodic noise map. Two currents sample it at different scales and speeds.
function cloudNoise() {
  const old = seed
  seed = 912883
  const w = 256,
    data = new Uint8Array(w * w),
    field = new Float32Array(w * w)
  for (let n = 4; n <= 128; n *= 2) {
    const grid = Float32Array.from({ length: n * n }, () => random() - 0.5)
    const at = (x, y) => grid[(x % n) + (y % n) * n]
    for (let j = 0; j < w; j++)
      for (let i = 0; i < w; i++) {
        const x = (i * n) / w,
          y = (j * n) / w,
          a = Math.floor(x),
          b = Math.floor(y),
          u = ease(x - a),
          v = ease(y - b)
        field[i + w * j] +=
          mix(mix(at(a, b), at(a + 1, b), u), mix(at(a, b + 1), at(a + 1, b + 1), u), v) * (4 / n) ** 0.68
      }
  }
  seed = old
  for (let i = 0; i < data.length; i++) data[i] = 255 * cl(0.5 + 0.74 * field[i])
  const tex = new T.DataTexture(data, w, w, T.RedFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

function airlight(ambient) {
  const time = breezeTime
  let size = Math.min(H, W),
    fx = W / 2,
    fy = H / 2
  v.save()
  v.globalCompositeOperation = 'screen'
  for (let i = 0; i < 74; i++) {
    let x = fx + size * (0.64 * sin(i * 523.12) + 0.012 * sin(time * 0.232 + i)),
      y = fy + size * (0.485 * cos(i * 182.77) + 0.032 * sin(i + time * 0.2))
    let r = ((0.4 + 0.51 * (i % 3)) * size) / 960
    v.globalAlpha = ambient * (0.51 + 0.39 * sin(i * 45 + lightTime * 0.716)) * (C ? 0.4 : 0.61)
    oval(v, x, y, r, r, '#ffd998')
  }
  v.restore()
}

let hand,
  infant,
  beam,
  bridge,
  forearm,
  elbow,
  handspark,
  reachAmt = 0,
  hero
const oat = 0xe3be99,
  slacks = 0x766052,
  hairTone = 0x553333,
  peach = 0xe69d75
function taper(g, a, b, r1, r2, c) {
  let h = new V(...a),
    j = new V(...b),
    d = j.clone().sub(h)
  let k = 't' + [r1, r2],
    o = mesh(
      g,
      (geo[k] ??= new T.CylinderGeometry(r2, r1, 1, 24)),
      c,
      ...h.lerp(j, 0.5).toArray(),
      1,
      d.length(),
      1,
    )
  o.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize())
  return o
}
// A swept crown, close at the temples and fuller along the part. The ridges
// and changes in colour are baked once and shared between generations.
function crown(cropped) {
  const key = cropped ? 'crop' : 'sweep'
  if (geo[key]) return geo[key]
  const n = 64, rows = 20
  const verts = [], colours = [], indices = []
  for (let i=0;i<=rows;i++) {
    const v = Math.min(i / (rows-1),1)
    for (let j=0;j<n;j++) {
      const angle = 2*pi*j/n
      const front = cos(angle), side = sin(angle)
      const edge = 1.66 - 0.74 * front + 0.085 * sin(angle*3) - (cropped ? 0.085 : 0)
      const latitude = edge * v
      const sweep = angle + (1-v) * (cropped ? 0.53 : 0.83)
      const wave = 0.6 * cos(11*sweep) + 0.4 * sin(7*sweep + 0.9)
      const taper = i === rows ? 0.73 : 1
      const span = (0.257 + wave * 0.011 - (cropped ? 0.011 : 0)) * sin(latitude) * taper
      const top = (cropped ? 0.303 : 0.342) * cos(latitude)
      verts.push(side*span-0.032*(1-v), top + 0.016*side*(1-v)*sin(latitude) + 0.012*wave*v,
        span * front * 1.04 - 0.04*(1-v) - 0.028*Math.max(0,-front)*v)
      const value = 1.11 + 0.18*wave - 0.29*v
      colours.push(value,value*0.98,value*0.955)
      if (i<rows) {
        const a=i*n+j,b=i*n+(j+1)%n
        indices.push(a,a+n,b,b,a+n,b+n)
      }
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  shape.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  shape.setIndex(indices)
  shape.computeVertexNormals()
  return geo[key] = shape
}
function face(g, hair, bun = false, bedsideMan = false) {
  g.userData.eyes = []
  g.userData.locks = []
  g.userData.brows = []
  g.userData.smile = []
  const skinMesh = ball(0, 0, 0, 0.228, 0.271, 0.226, peach, g)
  skinMesh.material = skinMaterial(peach,2.3)
  const hairMesh = mesh(g,crown(bedsideMan),hair,0,0,0,1,1,1)
  hairMesh.material = hairMesh.material.clone()
  hairMesh.material.vertexColors = true
  hairMesh.material.flatShading = false
  if (bedsideMan) {
    // Cropped nape and swept crown read in profile from the foot of the bed.
    ball(0, 0.034, -0.112, 0.206, 0.203, 0.149, hair, g)
    ball(-0.039, 0.217, 0.108, 0.181, 0.099, 0.123, hair, g).rotation.z = 0.21
    const beard = hair === 0xdbc8af ? 0xbaa994 : hair
    ball(0, -0.191, 0.071, 0.169, 0.104, 0.132, beard, g)
    for (const side of [-1, 1]) {
      taper(g, [side * 0.202, -0.051, 0.084], [side * 0.119, -0.197, 0.101], 0.023, 0.064, beard)
      ball(side * 0.076, -0.127, 0.176, 0.091, 0.031, 0.029, beard, g).rotation.z = -0.3 * side
    }
    g.userData.bedsideMan = true
  }
  for (let i of [-1, 1]) {
    if (!bedsideMan) {
      const tuck = ball(i*0.178, -0.019,-0.127,0.067,0.14,0.124,hair,g)
      tuck.rotation.x = 0.48
    }
    ball(i * 0.225, -0.041, 0.015, 0.039, 0.066, 0.049, peach, g).material=skinMaterial(peach,.38)
    const eye = ball(i * 0.087, -0.045, 0.206, 0.016, 0.022, 0.012, 0x39242a, g)
    g.userData.eyes.push(eye)
    const glint = ball(i * 0.087 - 0.004, -0.039, 0.218, 0.004, 0.005, 0.003, cream, g)
    eye.userData.glint = glint
    ball(i * 0.246, -0.045, 0.036, 0.016, 0.032, 0.017, pink, g).material=skinMaterial(pink,.78)
    if (bedsideMan) {
      ball(i * 0.208, 0.055, 0.057, 0.032, 0.12, 0.053, hair, g)
    } else {
      const lock = ball(i * 0.205, 0.082, 0.087, 0.048, 0.113, 0.078, hair, g)
      lock.rotation.z = i * 0.29
      g.userData.locks.push(lock)
      const cheek=ball(i * 0.126, -0.099, 0.181, 0.035, 0.019, 0.008, pink, g)
      cheek.material=skinMaterial(pink,1.8)
      cheek.rotation.y=i*.66
    }
    g.userData.brows.push(ball(i * 0.091, 0.008, 0.213, 0.041, 0.008, 0.01, hair, g))
  }
  ball(0, -0.083, 0.219, 0.027, 0.031, 0.042, peach, g).material=skinMaterial(peach,.86)
  for (const side of [-1, 1]) {
    const lip = ball(side * 0.022, -0.143, 0.193, 0.026, 0.006, 0.007, 0x974c40, g)
    lip.rotation.z = side * 0.19
    g.userData.smile.push(lip)
  }
  if (bedsideMan) return
  for (const [x,y,roll,w,h] of [[-0.137,0.145,-0.51,0.089,0.134],[-0.028,0.17,-0.93,0.095,0.167],[0.111,0.164,0.62,0.082,0.126]]) {
    const fringe = ball(x,y,0.139,w,h,0.089,hair,g)
    fringe.rotation.z = roll
    fringe.rotation.x = -0.29
  }
  if (bun) {
    const knot = group(-0.026,0.133,-0.242,g)
    knot.rotation.z = 0.24
    for (let i=-1;i<=1;i++)
      ball(0,i*0.051,0,0.135-0.015*Math.abs(i),0.087,0.125,hair,knot).rotation.z = i*0.27
  }
}
// Eyes lead the head. Blink timing varies independently of the breathing cycle.
function eyelids(clock) {
  const phase = (clock + 0.19 * sin(clock * 0.93)) % 9.7
  const blink = (at) => ease((phase - at) / 0.066) * (1 - ease((phase - at - 0.078) / 0.135))
  return Math.max(blink(1.86), blink(5.94), 0.71 * blink(6.28))
}
function expression(head, blink, smile, concern, gaze = 0, downcast = 0) {
  const features = head.userData
  // The hair trails a turn, then recovers without changing the head pose.
  const turn = head.rotation.y
  const lag = turn - follow(features, 'yaw', turn, 13)
  const air = $('still').checked ? 0 : drift(0.5, breezeTime)
  for (const [i, lock] of features.locks.entries()) {
    lock.rotation.x = T.MathUtils.clamp(0.29 * lag + air * 0.044, -0.19, 0.19)
    lock.rotation.z = (i ? 1 : -1) * 0.29 + 0.036 * air - 0.12 * lag
  }
  for (let j = 0; j < 2; j++) {
    const i = j ? 1 : -1,
      eye = features.eyes[j],
      brow = features.brows[j],
      lip = features.smile[j]
    const dx = follow(eye.userData, 'look', 0.012 * gaze, 28)
    eye.position.set(i * 0.087 + dx, -0.045 - 0.009 * downcast, 0.206 - i * dx * 0.4 - 0.002 * downcast)
    if(features.lidDepth){
      const x=i*.079+dx
      eye.position.set(x,-.045-.009*downcast,features.lidDepth(x))
    }
    eye.userData.glint.position.copy(eye.position)
    eye.userData.glint.position.x -= 0.004
    eye.userData.glint.position.y += 0.006
    eye.userData.glint.position.z += 0.012
    eye.scale.y = 0.022 * (1 - 0.92 * blink) * (1 - 0.19 * smile)
    eye.userData.glint.visible = blink < 0.36
    brow.rotation.z = i * (0.05 - 0.39 * concern)
    brow.position.y = 0.008 + 0.012 * smile + 0.016 * concern
    lip.rotation.z = i * (0.05 + 0.34 * smile - 0.25 * concern)
    lip.position.y = -0.146 + 0.006 * smile + i * 0.002 * smile
    brow.position.y += 0.004 * i * gaze - 0.006 * blink
    lip.scale.x = 0.026 + 0.005 * smile - 0.004 * concern
  }
}
// The same little house appears on the nursery sampler and in the family pictures.
function sampler(parent, x, y, z, width, scene, age = 0) {
  const textile = paint(384, 352, (c,w,h) => {
    c.fillStyle = ['#325369','#e8b883','#95bbbf','#d39876'][scene]
    c.fillRect(0,0,w,h)
    const gold = '#ffe4a3'
    if (!scene) {
      for (let i = 1; i <= 14; i++) {
        c.save()
        c.translate(38 + (i*137)%300, 32 + (i*41)%134)
        c.scale(i%3 ? 0.6 : 1,1)
        path(c,'M0 -12 L3 -3 L10 0 L3 3 L0 12 L-3 3 L-10 0 L-3 -3 Z',gold)
        c.restore()
      }
    }
    oval(c,scene === 1 ? 109 : 265,96,47,47,gold)
    if (!scene) oval(c,245,78,46,46,'#325369')
    oval(c,87,350,290,177,'#638783')
    oval(c,356,376,273,183,'#425e59')
    if (scene === 2) {
      path(c,'M70 223 L314 223 L268 277 L121 277Z','#a04732')
      path(c,'M185 64 L185 215 L80 215Z M199 96 L299 215 L199 215Z','#fff0ca')
    } else {
      c.fillStyle = '#efd19b'
      c.fillRect(103,184,111,90)
      path(c,'M79 188 L159 116 L237 188 Z','#ac533c')
      c.fillStyle = '#653b33'
      c.fillRect(143,222,32,52)
      c.fillStyle = gold
      for(const x of [112,184]) c.fillRect(x,207,21,24)
      for(const x of [273,305]) {
        c.fillStyle = '#513737'
        c.fillRect(x,188,8,83)
        oval(c,x,186,x===273?34:26,x===273?70:48,scene===3?'#cb703d':'#324d49')
      }
    }
    c.strokeStyle='#fff0c4bd'
    c.lineWidth=4
    c.setLineDash([9,7])
    c.strokeRect(13,13,w-26,h-26)
    c.fillStyle='rgba(194,139,82,' + age + ')'
    c.fillRect(0,0,w,h)
    for(let i=0;i<h;i+=4) { c.fillStyle='#38253525'; c.fillRect(0,i,w,1) }
  })
  const art = surface(parent,x,y,z,width,width*352/384,textile)
  art.material = new T.MeshLambertMaterial({map:textile})
  art.receiveShadow = true
  return art
}
// Cross sections through the wrist, heel, metacarpals and knuckles.
// The wider, shorter newborn palm has a deep pad under the thumb.
function palmSurface(root,baby){
  const rows = baby ? [
    [-.028,.026,.022],[-.009,.035,.026],[.01,.042,.029],
    [.03,.053,.031],[.049,.054,.027],[.062,.049,.021],
    [.07,.036,.014],[.073,.001,.001]
  ] : [
    [-.04,.048,.036],[-.012,.044,.032],[.02,.043,.029],
    [.046,.05,.028],[.082,.055,.026],[.107,.054,.022],
    [.119,.05,.018],[.128,.035,.012],[.131,.001,.001]
  ]
  const shape=new T.BufferGeometry(), pos=[], indices=[], sides=24
  rows.forEach(([z,w,h],i)=>{
    for(let j=0;j<sides;j++){
      const a=j*2*pi/sides
      const x=w*cos(a),y=h*sin(a)
      pos.push(x,y,z)
      const n=i*sides+j,m=i*sides+(j+1)%sides
      if(i)indices.push(n-sides,m-sides,n,m-sides,m,n)
    }
  })
  shape.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  shape.setIndex(indices)
  shape.computeVertexNormals()
  const surface=mesh(root,shape,baby?infantSkin:peach,0,0,0,1,1,1)
  surface.material=skinMaterial(baby?infantSkin:peach,.91)
  if(baby)surface.rotation.x=-pi/2
}
// One continuous skin per digit. Integrate the bend along its length,
// carrying the section normal through the curl and rounding the pad.
function fingerSurface(root,length,width,baby,wrap=false){
  const sides=16, rings=22, geometry=new T.BufferGeometry(), indices=[]
  const pos=new T.BufferAttribute(new Float32Array((rings+1)*sides*3),3)
  geometry.setAttribute('position',pos.setUsage(T.DynamicDrawUsage))
  for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){
    const n=i*sides+j,m=i*sides+(j+1)%sides
    indices.push(n,m,n+sides,m,m+sides,n+sides)
  }
  geometry.setIndex(indices)
  const digit=mesh(root,geometry,baby?infantSkin:peach,0,0,0,1,1,1)
  digit.material=skinMaterial(baby?infantSkin:peach,baby?.34:.48)
  digit.frustumCulled=false
  if(baby)digit.rotation.x=-pi/2
  let previous
  root.userData.bend=angle=>{
    if(Math.abs(previous-angle)<.001)return
    previous=angle
    let y=0,z=0
    for(let i=0;i<=rings;i++){
      const q=Math.min(i/16,1)
      const turn=angle*(wrap ? q : .6*ease((q-.10)/.57)+.4*ease((q-.54)/.45))
      const r=width*(baby?1.06-.15*q:1.08-.23*q)
      // A grasping digit bends along a circular arc of fixed length.
      // At full flexion the centre of that arc is the parent's index.
      if(wrap && angle){
        y=(cos(turn)-1)*length/angle
        z=sin(turn)*length/angle
      }else if(i && i<=16){
        z+=length/16*cos(turn)
        y-=length/16*sin(turn)
      }
      const cap=Math.max(0,i-16)*pi/12
      const tip=r*sin(cap)
      for(let j=0;j<sides;j++){
        const theta=j*2*pi/sides, across=r*cos(cap)*cos(theta)
        const depth=r*cos(cap)*sin(theta)*.95
        pos.setXYZ(i*sides+j,across,y+depth*cos(turn)-tip*sin(turn),z+depth*sin(turn)+tip*cos(turn))
      }
    }
    pos.needsUpdate=true
    geometry.computeVertexNormals()
  }
  root.userData.bend(0)
}
// Local to the baby's wrist. X runs along the offered index. Each
// fingertip travels around the same axis, with space for both pads.
const grasp = { y:.068, z:.0355, base:-.094, rootAngle:.32 }
function babyHand(parent,height,active=false){
  const wrist=group(0,height,0,parent)
  wrist.scale.setScalar(.87)
  palmSurface(wrist,true)
  wrist.userData.digits=[]
  for(let j=0;j<4;j++){
    const digit=group((j-1.5)*.023,.050-.001*j,-.010,wrist)
    // The thumb sits on the positive X side, beside the index finger.
    const width=j===0 ? .0144 : .0155
    if(active){
      // Allow for the taper towards the tip and the smaller little finger.
      const radius=[.0318,.031,.0302,.0284][j]
      const length=[.074,.083,.086,.079][j]
      digit.position.set((j-1.5)*.027,grasp.y-radius*sin(grasp.rootAngle),grasp.z-radius*cos(grasp.rootAngle))
      digit.userData.wrap=length/radius
      fingerSurface(digit,length,width,true,true)
    }else fingerSurface(digit,[.052,.063,.069,.064][j],width,true)
    wrist.userData.digits.push(digit)
  }
  const thumb=wrist.userData.thumb=group(.032,.024,.011,wrist)
  if(active){
    // Round the base of the thumb into the palm, including at full spread.
    ball(.032,.021,.016,.021,.023,.017,infantSkin,wrist).material=skinMaterial(infantSkin,.57)
    thumb.position.set(.04,.015,.019)
  }
  fingerSurface(thumb,.048,.017,true)
  thumb.userData.bend(.57)
  return wrist
}
// One sleeve surface from shoulder to cuff. The same two IK links still
// solve the wrist and elbow, but the fabric rounds the bend between them.
function knittedSleeve(parent) {
  const rings = 32, sides = 24
  const shape = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array((rings+1)*sides*3),3)
  pos.setUsage(T.DynamicDrawUsage)
  shape.setAttribute('position',pos)
  const indices = [], shades = []
  for (let i=0;i<=rings;i++) {
    for (let j=0;j<sides;j++) {
      const a=i*sides+j, b=i*sides+(j+1)%sides
      if (i<rings) indices.push(a,b,a+sides,b,b+sides,a+sides)
      const shade = i>28 ? 0.73 + 0.12*(j%2) : 0.98+0.02*cos(j*pi)
      shades.push(shade,shade,shade)
    }
  }
  shape.setIndex(indices)
  shape.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  const cloth = add(parent,new T.Mesh(shape,new T.MeshLambertMaterial({color:oat,vertexColors:true})))
  cloth.userData.facet = cloth.receiveShadow = cloth.castShadow = true
  cloth.frustumCulled = false
  cloth.userData.inverse = new T.Matrix4()
  const tangent = new V(), center = new V(), normal = new V(), across = new V()
  const upper = new V(), lower = new V()
  cloth.userData.fit = (start, elbow, wrist) => {
    upper.subVectors(elbow,start).normalize()
    lower.subVectors(wrist,elbow).normalize()
    const crease = cl(1-upper.dot(lower))
    normal.set(1,0,0)
    for(let i=0;i<=rings;i++) {
      const f=(i-17)/15
      const blend=ease((f+0.34)/0.68)
      tangent.lerpVectors(upper,lower,blend).normalize()
      across.crossVectors(tangent,normal).normalize()
      normal.crossVectors(across,tangent)
      // Quadratic rounding avoids a pinched inner elbow at deep bends.
      const d=f*0.41, radius=0.149
      const bend = Math.abs(d)<radius ? (d+radius)**2/(4*radius) : Math.max(0,d)
      center.copy(elbow).addScaledVector(upper,d-bend).addScaledVector(lower,bend)
      if (f>0.34) center.lerpVectors(elbow,wrist,f)
      const width = i<4 ? [0.016,0.088,0.121,0.136][i] :
        i>=29 ? [0.087,0.089,0.087,0.073][i-29] : 0.139 - 0.055*(i-4)/25
      for(let j=0;j<sides;j++) {
        const theta=2*pi*j/sides
        const fold = 0.009*crease*sin(26*f+cos(theta)*1.8)*Math.exp(-7*f*f)
        const r=width+fold+(i===28 ? 0.01 : 0)
        const a=r*cos(theta), b=r*sin(theta)
        pos.setXYZ(i*sides+j,center.x+normal.x*a+across.x*b,
          center.y+normal.y*a+across.y*b,center.z+normal.z*a+across.z*b)
      }
    }
    // Compress only the loose fabric over the top rail. Use world space
    // so the constraint follows the bow and leaves wrist support intact.
    cloth.updateWorldMatrix(true,false)
    const toWorld = cloth.matrixWorld
    const localUp = normal.set(0,1,0).transformDirection(cloth.userData.inverse.copy(toWorld).invert())
    for (let i=0;i<pos.count;i++) {
      center.fromBufferAttribute(pos,i).applyMatrix4(toWorld)
      const dz = Math.abs(center.z+0.576)
      if (dz>0.112 || center.y>1.272 || center.y<1.13) continue
      const lift = Math.max(0,1.236-center.y) * (1-ease((dz-0.059)/0.053))
      if (lift>0) {
        tangent.fromBufferAttribute(pos,i).addScaledVector(localUp,lift)
        pos.setXYZ(i,tangent.x,tangent.y,tangent.z)
      }
    }
    pos.needsUpdate = true
    shape.computeVertexNormals()
  }
  return cloth
}
// The loose end catches a sliver of window light. Match the surrounding
// grain so the dark gap, worn lip and old nails identify a real board.
function raisedBoard() {
  const {left,right,back,front,rise}=looseBoard
  const span=right-left, depth=front-back-.009
  const g=group((left+right)/2,.006+rise/2,(front+back)/2)
  g.rotation.z=-Math.atan(rise/span)
  shade(left+.18,g.position.z+.026,.81,.46,.93,.0035)
  box(g.position.x,.004,g.position.z,span+.014,.004,.249,0x43222a,world,0)
  const tex=paint(512,128,(c,w,h)=>{
    c.fillStyle='#b57650'
    c.fillRect(0,0,w,h)
    for(let i=0;i<155;i++){
      const y=64+64*sin(i*17.411)
      c.lineWidth=.54+.87*(1+cos(i*21.37))
      c.strokeStyle=i%3?'#662a2441':'#ffcc9b57'
      c.beginPath()
      c.moveTo(46+96*sin(i),y)
      c.bezierCurveTo(128,y+11*sin(i*.34),327,y+6*cos(i*.25),w-22+120*sin(i*3.3),y-3)
      c.stroke()
    }
    c.fillStyle='#edb076'
    c.fillRect(0,0,w,3)
    c.fillRect(0,h-4,w,4)
    c.fillRect(0,0,4,h)
    for(const y of [24,97]){
      c.fillStyle='#76442d'
      c.beginPath()
      c.moveTo(0,y-4);c.lineTo(59,y);c.lineTo(0,y+3);c.fill()
    }
  })
  // Project the grain onto the bevelled timber itself. A second sheet
  // above the board used to fight the top face as the camera turned.
  const strip=box(0,-.032,0,span,.064,depth,0x935836,g,.008)
  strip.geometry=strip.geometry.clone()
  const {position,uv}=strip.geometry.attributes
  for(let i=0;i<position.count;i++)
    uv.setXY(i,.5+position.getX(i)/span,.5-position.getZ(i)/depth)
  strip.material=new T.MeshLambertMaterial({map:tex})
  // The small gap under the toe reads best against its own shadow.
  // Project it in board space, so the dark patch stops at the seam.
  const shoes=[new T.Vector3(),new T.Vector3()]
  const inverse=new T.Matrix4()
  g.updateWorldMatrix(true,false)
  inverse.copy(g.matrixWorld).invert()
  strip.material.onBeforeCompile=shader=>{
    shader.uniforms.soles={value:shoes}
    shader.fragmentShader='uniform vec3 soles[2];\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',`#include <map_fragment>
      for(int i=0;i<2;i++){
        vec3 p=soles[i];
        vec2 delta=(vMapUv-p.xy)*vec2(${span},${depth});
        float stretch=1.+p.z*1.6;
        delta/=vec2(.19,.306)*stretch;
        float penumbra=1.-smoothstep(.02,1.,dot(delta,delta));
        diffuseColor.rgb*=1.-.62*penumbra/(1.+4.*p.z);
      }`)
  }
  strip.onBeforeRender=()=>{
    for(const [i,{foot}] of hero.userData.feet.entries()){
      const v=shoes[i].set(0,0,.114).applyMatrix4(foot.matrixWorld).applyMatrix4(inverse)
      v.set(.5+v.x/span,.5-v.z/depth,Math.max(0,v.y))
    }
  }
  for(const z of [-.067,.067]){
    cyl(-span/2+.075,.004,z,.018,.008,0x583638,g)
    cyl(-span/2+.075,.009,z,.01,.003,0xa97f57,g)
  }
}
function nursery() {
  seed = 623
  reachAmt = 0
  boards(0, 0, 4, 4, true)
  floorLight()
  for (let i = 0; i < 2; i++) {
    let g = group(i ? -1.999 : 0, 0, i ? 0 : -1.999)
    g.rotation.y = i ? pi / 2 : 0
    clayWall(g, 4.045, 3.08, !!i, i ? 0xceaa80 : 0xe3bc8e, 1.07)
  }
  nightWindow(-0.035, 2.101, -1.88, 1.06)
  const hanging = group(-1.848, 1.965, 0.19)
  hanging.rotation.y = pi / 2
  for (const i of [-1,1])
    rod(hanging, [0,0.738,0], [i*0.48,0.442,0], 0.012, cream)
  rod(hanging,[-0.61,0.442,0],[0.61,0.442,0],0.033,timber)
  ball(0,0.738,0,0.041,0.041,0.041,honey,hanging)
  animateSet(hanging, now => {
    if ($('still').checked || reducedMotion.matches) return
    const note = bells.reduce((n,b)=>Math.max(n,b.life),0)
    hanging.rotation.x = -.028 - .017*sin(now*1.1) - .055*note
    hanging.rotation.z = .02*sin(now*1.42)
  })
  const legacy = nextBirth ? save : save.inherited
  sampler(hanging,0,0,0.012,0.98,0,heir ? 0.19 : 0)
  if (heir && legacy?.sketch) {
    const frame = group(-1.856,1.738,1.283)
    frame.rotation.y = pi/2
    frame.rotation.z = -0.052
    box(0,0,0,0.898,0.636,0.061,timber,frame)
    pictureOn(frame,0,0,0.034,0.803,legacy.sketch)
  }
  for (let i=-8;i<=8;i++) cyl(i*0.055,-0.493,0.012,0.014,0.114+0.022*cos(i*3),linen,hanging)
  woven(.621,.292,.837)
  raisedBoard()
  for (let i = 0; i < 5; i++) {
    box(1.08, 0.958, -1.07 + i * 0.176, 0.049, 0.021, 0.141, 0xe0b882, world, 0.009)
  }
  shade(0.37, 0.415, 2.06, 2.06, 0.82, 0.013)
  rocking(-1.372,1.103,.884)
  lamp(-1.54, 0.013)
  surface(world, -1.899, 1.205, 0, 2.42, 2.37, halo, pi / 2, 0.59)
  surface(world, 0.075, 1.075, -1.897, 3.92, 2.95, halo, 0, 0.484)
  crib()
  const inheritedBlock = heir && legacy?.keepsake === 'block'
  bear(1.592, 0, -1.295, 0.95, -0.48)
  if (inheritedBlock) {
    const block = group(1.56,0.164,-0.742)
    block.rotation.y = -0.29
    box(0,0,0,0.324,0.324,0.324,[rust,green,honey][legacy.colors?.[1]] ?? green,block,0.032)
    box(0.055,0.163,-0.044,0.103,0.004,0.017,lightOak,block).rotation.y = 0.54
    shade(1.56,-0.742,0.64,0.62)
  }
  if (heir && legacy?.keepsake === 'bear') {
    const bow = group(1.52,0.332,-1.15)
    for(const side of [-1,1]) ball(0.057*side,0,0,0.06,0.046,0.027,rust,bow).rotation.z=side*0.26
    ball(0,0,0,0.034,0.036,0.033,honey,bow)
  }
  for (let [x, z, r, c, h] of [
    [1.394, -0.276, 0.16, timber, 0.12],
    [1.66, -0.387, -0.41, oat, 0.12],
    [1.493, -0.27, 0.36, green, 0.334],
    [1.47, 0.013, 0.27, oat, 0.106],
    [1.179, 1.375, -0.56, rust, 0.062],
  ]) {
    box(x, h, z, 0.211, h < 0.1 ? 0.11 : 0.214, 0.207, c, world, 0.018).rotation.y = r
    shade(x, z, 0.53, 0.51, 0.72)
  }
  const house = group(1.387, 0, 0.68)
  house.rotation.y = -0.26
  for (let i of [-1, 1])
    box(0.156 * i, 0.089, 0, 0.149, 0.17, 0.163, i < 0 ? 0x567773 : 0xc98849, house, 0.009)
  box(0, 0.212, 0, 0.47, 0.08, 0.16, 0xe0ad6b, house, 0.008)
  box(0.054, 0.332, 0, 0.183, 0.17, 0.156, 0x60867d, house, 0.007)
  mesh(
    house,
    (geo.blockRoof ??= new T.ConeGeometry(0.178, 0.137, 4)),
    0xa33e2c,
    0.054,
    0.485,
    0,
    1,
    1,
    1,
  ).rotation.y = 0.785
  shade(1.387, 0.68, 0.82, 0.55)
  let toy = group(.779, 0, 1.631)
  toy.rotation.y = -0.64
  box(0, 0.164, 0, 0.36, 0.17, 0.159, oat, toy)
  box(0.108, 0.297, 0, 0.148, 0.181, 0.14, timber, toy).rotation.z = 0.25
  for (let i of [-1, 1])
    for (let j of [-1, 1]) cyl(0.115 * i, 0.084, 0.106 * j, 0.074, 0.06, walnut, toy).rotation.x = pi / 2
  shade(.779, 1.631, 0.8, 0.52)
  let g = (hero = group(-0.617, 0, 0.226))
  hero.userData.sleeves = []
  g.rotation.y = 2.257
  const rig = hero.userData
  rig.feet = []
  shade(0, 0, 1.32, 0.85, 0.52, 0.026, g)
  for (const side of [-1, 1]) {
    const foot = group(0, 0, 0, g)
    const shadow=shade(0, 0.07, 0.34, 0.63, 0.81, 0.033, foot)
    ball(0, 0.094, 0.07, 0.102, 0.079, 0.201, 0x8d563b, foot)
    ball(0, 0.055, 0.07, 0.105, 0.041, 0.203, walnut, foot)
    cyl(0, 0.168, 0, 0.079, 0.154, cream, foot)
    cyl(0, 0.261, 0, 0.104, 0.081, 0x8c7258, foot)
    const shin = taper(g, [0, 0, 0], [0, 1, 0], 0.089, 0.111, slacks)
    const thigh = taper(g, [0, 0, 0], [0, 1, 0], 0.111, 0.129, slacks)
    const knee = ball(0, 0, 0, 0.113, 0.115, 0.115, slacks, g)
    rig.feet.push({ side, foot, shin, thigh, knee, shadow })
  }
  ball(0, 1.076, -0.041, 0.268, 0.194, 0.21, slacks, g)
  let pivot = (rig.pivot = group(0, 1.14, 0, g))
  g = group(0, -1.14, 0, pivot)
  let top = group(0, 1.146, -0.077, g)
  top.rotation.x = 0.272
  const knit = (geo.knitBody ??= new T.LatheGeometry(
    [
      [0, -0.047],
      [0.295, -0.047],
      [0.308, -0.036],
      [0.309, 0.038],
      [0.305, 0.054],
      [0.297, 0.065],
      [0.285, 0.159],
      [0.25, 0.69],
      [0.221, 0.739],
      [0, 0.739],
    ].map(([x, y]) => new T.Vector2(x, y)),
    24,
  ))
  // Narrow ribbed bands keep the jumper hem and neckline legible in silhouette.
  const jumper = mesh(top, knit, oat, 0, 0, 0, 1, 1, 0.825)
  jumper.material = jumper.material.clone()
  jumper.material.flatShading = false
  const yarn = paint(384,384,(c,w,h)=>{
    c.fillStyle='#fffaf4'
    c.fillRect(0,0,w,h)
    for(let y=0;y<h;y+=8) {
      c.fillStyle= y < 90 ? '#a8644333' : '#99492110'
      c.fillRect(0,y,w,1)
    }
    for(let x=0;x<w;x+=6) {
      c.fillStyle='#96542c26'
      c.fillRect(x,0,2,90)
      c.fillStyle='#9950320c'
      c.fillRect(x,90,1,h-90)
    }
  })
  jumper.material.map = yarn
  for(const y of [0.766,0.821])
    mesh(top,(geo.neckEdge ??= new T.TorusGeometry(0.14,0.012,6,28)),0xe8bd8d,0,y,0,1,1,1).rotation.x=pi/2
  ball(0, 0.701, 0, 0.291, 0.147, 0.211, oat, top)
  cyl(0, 0.829, 0, 0.116, 0.16, peach, top)
  cyl(0, 0.798, 0, 0.143, 0.082, 0xbf9771, top)
  let head = group(0, 1.104, 0.066, top)
  head.rotation.x = 0.24
  head.rotation.y = -0.18
  hero.userData.head = head
  face(head, heir ? 0x633432 : hairTone, heir && crownedRole() === 'Mother')
  if (heir) cyl(0, 0.842, 0, 0.151, 0.047, honey, top)

  for (let i of [-1, 1]) {
    let shoulder = new V(i * 0.24, 1.826, 0.113),
      mid = new V(i * 0.317, 1.435, 0.261)
    const cloth = knittedSleeve(g)
    const upper = taper(g, shoulder.toArray(), mid.toArray(), 0.138, 0.109, oat)
    const joint = ball(...mid.toArray(), 0.111, 0.118, 0.12, oat, g)
    let sleeve = taper(g, mid.toArray(), [i * 0.314, 1.4, 0.72], 0.112, 0.079, oat)
    let palm = group(i * 0.314, 1.4, 0.72, g)
    upper.visible = sleeve.visible = joint.visible = false
    palmSurface(palm,false)
    palm.userData.digits=[]
    for(let j=0;j<4;j++){
      const finger=group((j-1.5)*.026*i,0,.106-.004*j,palm)
      fingerSurface(finger,[i < 0 ? .125 : .108,.103,.094,.072][j],j===3 ? .011:.013,false)
      palm.userData.digits.push(finger)
    }
    const thumb=palm.userData.thumb=group(-i*.037,-.008,.042,palm)
    fingerSurface(thumb,.078,.016,false)
    thumb.userData.bend(.49)
    if (i < 0) {
      hand = palm
      forearm = sleeve
      elbow = mid
    }
    rig.sleeves.push({ palm, upper, joint, shoulder, sleeve, cloth, side: i })
  }
  let kid = group(0.254, 0.858, -1.163)
  const newbornHead = group(-0.419,0.058,0,kid)
  kid.userData.head = newbornHead
  kid.userData.moving = true
  // Portrait +Y points towards the crown and +Z faces the viewer.
  const features=group(-.023,.009,0,newbornHead)
  features.scale.setScalar(1.035)
  features.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new V(0,0,-1),new V(-1,0,0),new V(0,1,0)))
  kid.userData.expression=babyPortrait(features)
  sleepsuit(kid)
  box(-0.234, 0.716, -1.112, 0.83, 0.182, 0.877, 0xead3af, world, 0.087)
  box(0.132, 0.798, -1.112, 0.112, 0.042, 0.869, cream, world, 0.02)
  // The shoulders sit either side of the collar. Both sleeves have
  // a rounded shoulder, an upper arm, a hinged elbow and a cuff.
  function newbornArm(side) {
    const active=side>0
    const upper=group(-.164,.026,side*.15,kid)
    const length=.107*1.18, fore=.115*1.18
    const elbow=upper.userData.elbow=group(0,length,0,upper)
    babySleeve(upper,elbow,length,fore)
    const wrist=upper.userData.wrist=babyHand(elbow,fore,active)
    if(!active){
      wrist.scale.multiply(new V(-.93,.93,.93))
      wrist.userData.thumb.rotation.z=-.8
      for(const finger of wrist.userData.digits)finger.userData.bend(1.44)
    }
    return upper
  }
  kid.userData.other = newbornArm(-1)
  rig.contact = shade(0.21, -1.112, 1.58, 0.72, 0.01, 0.731)
  infant = newbornArm(1)
  handspark = shine(0, .078, 0, .61, .82, infant.userData.wrist)
}
let grand,
  delivery,
  cradleAge = 0,
  heir = false,
  prepared = null
function currentParent(){
  return save.generation && save.parentRole || $('firstParent').value
}
function crownedRole() {
  return C === 0 && save.generation && !nextBirth ? save.parentRole : role
}
let nextBirth = false
function bookend(c) {
  nextBirth = c === 8
  heir = c === 8 || !!save.generation
  C = 0
  nursery()
  const parent=c===8 ? role : currentParent()
  // Front contact of each fitted shoe, measured from the ankle.
  hero.userData.toeLength=parent==='Mother'?.253:.263
  fitParent({root:hero,head:hero.userData.head},parent,{cradle:true})
  sparkleWindow()
  P = K = { pos: new V(), head: hand }
  sparks()
  C = c
  grand = null
  if (c === 8) {
    grand = actor(0.98, 0.45, 0.91, false, 0xdbc8af, green)
    fitParent(grand,currentParent(),{years:parentYears[8]})
    grand.root.visible = false
  }
  neighbourhood()
  batchRoom()
  lightRig.opening = nurseryLight()
}
// Two fixed-length links, with an explicit preferred plane for each elbow and knee.
function spanLink(mesh, a, b) {
  const d = b.clone().sub(a)
  mesh.position.lerpVectors(a, b, 0.5)
  mesh.scale.y = d.length()
  mesh.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize())
}
function hinge(a, b, length1, length2, bend) {
  const delta = b.clone().sub(a),
    d = Math.max(0.001, delta.length()),
    axis = delta.divideScalar(d)
  const along = (d * d + length1 ** 2 - length2 ** 2) / (2 * d)
  bend.addScaledVector(axis, -axis.dot(bend)).normalize()
  return a
    .clone()
    .addScaledVector(axis, along)
    .addScaledVector(bend, Math.sqrt(Math.max(0, length1 ** 2 - along ** 2)))
}
// Follow the original two-handed transfer path in reverse to pick up the
// newborn. Stop before the step, so both feet stay planted by the rail.
function rockingPose() {
  if (C || stage !== 2) return 0
  const name = visitName()
  if (name !== 'listen' && name !== 'sway') return 0
  const left = visit.list[visit.index][1] - visit.age
  // Ease out of the mattress and back into it without a velocity
  // change at the boundary between the lift and the rock.
  const x = cl(left / 4.3)
  const travel = x*x*(3-2*x)*.18 + .82*x
  return name === 'listen' ? 1 - travel : travel
}
function cradleLife() {
  const born = C === 8,
    pickup = rockingPose(),
    age = born ? 0 : pickup ? 16.3 - 4.3 * pickup : cradleAge
  const phase = (start, span) => ease((age - start) / span)
  const step = phase(10.12, 1.86),
    // Finish the arm movement independently so the reverse step never starts.
    extend = phase(11.35, 1.57) * (1 - ease((pickup - .72) / .28)),
    lower = phase(12.56, 1.87)
  const clear = phase(14.64, 0.65),
    rise = phase(14.97, 1.23)
  const rig = hero.userData,
    child = infant.parent
  const exit=rig.exitTime>0 ? departure(rig.exitTime,rig.toeLength) : null
  // The rail takes the weight after the second transfer. Rest the hands
  // one at a time while the player follows the notes in the window.
  if(!C && stage===2 && visit.stage===2 && visit.index>=2) rig.restAt ??= t
  const resting = rig.restAt==null || C ? 0 : ease((t-rig.restAt)/2.45)
  const sway = sin(t * 1.39) * 0.031 * (1 - step),
    breath = sin(t * 1.74)
  // Open the baby's fingers and lift the adult wrist at the release beat.
  // Time from the actual release survives the change from listening to rocking.
  const since = !C && props.liftTime != null && stage>=2 ? t-props.liftTime : -1
  const opening = since<0 ? 0 : ease((since-.58)/1.14)
  const supported = since<0 ? 0 : 1-ease((since-5.35)/1.65)
  const reach = Math.max(reachAmt,supported)*rise
  const cradle = ease((pickup - .84) / .16)
  const turn = mix(2.17, 2.67, step) + sway + .32*cradle
  hero.rotation.y = turn
  hero.position.set(mix(-0.57, -0.217, step) + sway, 0, mix(0.195, -0.184, step))

  const bow =
    0.008 * breath + 0.216 * extend + 0.794 * lower - 0.64 * phase(14.64, 1.53) + 0.185 * reach + 0.028 * sin(rock) * rise
  // Keep the swaddle at a fixed distance from the chest. The knees
  // cushion each reversal, with a smaller settling pulse between beats.
  // In the final nursery the new parent finds the same rhythm.
  // Keep the swaddle and both supporting palms on the same transform.
  const echo = born && !reducedMotion.matches && !$('still').checked ? ease((t-8)/5) : 0
  const swayByHand = motion.sway*cradle + echo*(.44*sin(t*1.27)+.11*sin(t*2.18))
  const bounce = cradle * (reducedMotion.matches || $('still').checked ? 0 :
    .012*sin(rock*2-.36)+.005*sin(rock*5+.32)-.002*motion.swaySpeed**2)
  hero.position.x += .074*swayByHand
  hero.position.z += .074*Math.tan(pi-turn)*swayByHand
  rig.pivot.rotation.z = .084 * swayByHand
  rig.pivot.rotation.x = bow
  rig.pivot.position.y = 1.14 + bounce - 0.037 * (lower - rise) - 0.026 * sin(pi * step) ** 2
  if(exit){
    const {leave,watch,balance,listen,relief}=exit
    hero.rotation.y=exit.yaw
    hero.position.set(exit.x,0,exit.z)
    rig.pivot.position.y=exit.height
    rig.pivot.rotation.x=mix(bow,-.146+.119*watch-.024*relief,leave)
    rig.pivot.rotation.z=.067*balance-.024*exit.arms
    rig.pivot.rotation.y=-.205*sin(pi*ease((exit.t-3.41)/2.84))+.73*listen
  }
  for (const leg of rig.feet) {
    const { side, foot, shin, thigh, knee }=leg
    if(exit)placeShoe(hero,leg,exit)
    else {
      const f = phase(side < 0 ? 10.07 : 10.99, 1.01)
      const start = new V(side * 0.144, 0, -side * 0.061)
        .applyAxisAngle(new V(0, 1, 0), 2.17)
        .add(new V(-0.57, 0, 0.195))
      const end = new V(-0.217 - side * 0.154, 0, -0.167 - side * 0.073)
      foot.position.copy(hero.worldToLocal(start.lerp(end, f)))
      foot.position.y = 0.087 * sin(pi * f) + .023*f
      foot.rotation.y = mix(2.17, 2.67, f) - turn - side * 0.09
    }
    const standing=exit?.leave||0
    const ankle = foot.position.clone().add(new V(0, mix(.226,.104,standing), 0)),
      hip = new V(side * 0.134, rig.pivot.position.y + 0.026, -0.042)
    knee.position.copy(hinge(ankle,hip,mix(.475,.545,standing),mix(.511,.535,standing),new V(side*.19,0,1)))
    spanLink(shin, ankle, knee.position)
    spanLink(thigh, knee.position, hip)
  }
  const windowLook = stage===2 ? resting * ease(u/3) : 0
  const gaze = follow(rig,'windowLook',windowLook,2.7)
  rig.head.rotation.x = .42-.36*lower+.24*rise+.044*sin(t*1.6)-.41*gaze
  const fondness = follow(rig, 'fondness', 0.42 + 0.46 * reach + 0.11 * lower, 3.6)

  rig.head.rotation.y = -.25-.2*extend-.12*reach+.35*gaze
  // Track the active pane in the moving parent frame. Lead with the
  // eyes, then turn the chin without disturbing either supporting arm.
  let lookX=-.32, lookY=.89
  if(gaze>.001 && bells.length===5 && !exit){
    const star=bells[songNote(Math.min(7,Math.floor(progress*8)))].star
    const axis=rig.head.parent.worldToLocal(star.getWorldPosition(new V())).sub(rig.head.position).normalize()
    const pitch=T.MathUtils.clamp(Math.atan2(-axis.y,axis.z),-.96,.48)
    const yaw=T.MathUtils.clamp(Math.asin(axis.x),-.94,.94)
    rig.head.rotation.x=mix(rig.head.rotation.x,follow(rig,'panePitch',pitch,6),gaze)
    rig.head.rotation.y=mix(rig.head.rotation.y,follow(rig,'paneYaw',yaw,6),gaze)
    lookX=mix(lookX,T.MathUtils.clamp((yaw-rig.head.rotation.y)*2,-1,1),gaze)
    lookY=mix(lookY,-.46,gaze)
  }
  if(!exit)expression(rig.head,eyelids(t+.52),fondness,.36*sin(pi*lower),lookX,lookY)
  rig.head.rotation.z = 0.071 + 0.033 * sin(t * 1.21) - 0.055 * swayByHand
  const start = hero.localToWorld(new V(.007-.142*swayByHand, 1.535 + sway + .009*breath + bounce, .598))
  child.position.lerpVectors(start, new V(0.281, 1.572, -1.094), extend)
  child.position.y += 0.078 * sin(pi * extend) - 0.761 * lower
  child.rotation.order = 'YXZ'
  child.rotation.set(
    -0.49 + 0.18 * extend,
    pi + (-0.46 + sway) * (1 - extend),
    -0.163 * (1 - lower) - 0.014 * lower,
  )
  child.rotation.z -= .062 * swayByHand
  child.rotation.y += .32 * cradle
  child.scale.setScalar(0.91)
  rig.contact.material.opacity = 0.45 * ease((lower - 0.78) / 0.22)
  if(exit){
    const {t:age,leave,watch,listen,relief,balance}=exit
    const scan=ease((age-3.8)/1.48)*(1-ease((age-6.24)/1.24))
    rig.head.rotation.x=mix(rig.head.rotation.x,.191+.427*watch-.139*listen+.075*relief,leave)
    rig.head.rotation.y+=leave*(.42-.52*scan+.12*watch+1.205*listen)
    rig.head.rotation.z=-.041*balance+.053*listen
    // Turn first, then lower the chin towards the sleeping face.
    // Pitching in the old forward direction would look above the cot.
    if(listen){
      const look=new T.Quaternion().setFromEuler(new T.Euler(.426+.047*relief,1.20,.034,'YXZ'))
      rig.head.quaternion.slerp(look,listen)
    }
    expression(rig.head,eyelids(t+.52),mix(fondness,.31+.38*relief,leave),.22*leave+.57*watch,
      mix(-.32,-.3*scan+.54*listen,leave),mix(.89,.63+.29*watch,leave))
  }
  // Leave the crown supported. Only the cheek and chin follow the
  // change of direction, a fraction after the crook of the elbow.
  const still = reducedMotion.matches || $('still').checked
  const nest = follow(rig, 'nest', still ? 0 : swayByHand, 10)
  const asleep = follow(rig, 'sleep', born || stage < 2 ? 0 : stage === 2 ? ease(progress * 1.4) : 1, 5)
  const tuck = .5 - .5*cos(t*2.73)
  const sleepy = asleep * (.65 + .35*tuck)
  const blink = sin(pi * cl(((t + 1.1) % 3.35) / 0.21)) ** 2
  child.userData.head.rotation.x = -0.19 - 0.19 * sin(extend * pi) + 0.084 * asleep + 0.033 * breath * (1-.6*sleepy) + .021*nest
  const yawn = pickup ? 0 : phase(13.94,0.65)*(1-phase(14.72,0.77))
  child.userData.head.rotation.z = 0.08 * (1 - lower) + 0.024 * sin(1.12 * t) + 0.06 * yawn + .046*nest
  child.userData.expression(Math.max(blink,asleep,yawn),-.53+.38*reach+.14*sin(t*.79),reach-.61*yawn)
  const released = !C && stage >= 2
  const droop = released ? ease((since-1.15)/3.75) : 0
  const rest = follow(motion,'armRest',released ? Math.max(.89*droop,asleep) : 0,4)
  // Swing the upper arm out from the shoulder, then unfold the
  // forearm. Both directions are in the baby's frame, so turning or
  // lowering the swaddle carries the whole arm without changing length.
  const wrist = infant.userData.wrist
  const upAxis = new V(0,1,0)
  function poseArm(upper, shoulderDir, foreDir){
    const elbow = upper.userData.elbow
    upper.quaternion.setFromUnitVectors(upAxis,shoulderDir.normalize())
    const fore = new T.Quaternion().setFromUnitVectors(upAxis,foreDir.normalize())
    elbow.quaternion.copy(upper.quaternion).invert().multiply(fore)
    return fore
  }
  const awake=phase(14.84,1.43)*(1-rest)
  const stirring=(.08*sin(t*2.24)*(1-reach)+.013*breath*reach)*(1-asleep)
  const fore=poseArm(infant,
    new V(.74,.45,.50).lerp(new V(.38-.15*reach,.83+.08*reach,.41-.06*reach),awake),
    new V(.04+stirring-.15*yawn,.83,-.56).lerp(new V(-.337+stirring-.153*reach,.906-.036*reach,-.23+.134*reach),awake))
  // Turn the palm to receive the finger without twisting the elbow.
  const receive=new T.Quaternion().setFromEuler(new T.Euler(.08-.06*reach,0,-.23+.46*reach))
    .multiply(new T.Quaternion().setFromEuler(new T.Euler(0,-1.88,-.44*reach,'YXZ')))
  wrist.rotation.set(.16,-1.16,-.28-.14*rest,'YXZ')
  wrist.quaternion.slerp(fore.invert().multiply(receive),awake)
  const other=child.userData.other
  poseArm(other,new V(.76,.42,-.54),new V(.015+.049*sin(t*2.11)*(1-asleep),.84,.54))
  other.userData.wrist.rotation.set(-.16,-1.08,-.31,'ZXY')
  // One heel draws up during the yawn and the toes uncurl a beat later.
  // Keep the supporting palm underneath the pelvis throughout the lift.
  for(const {leg,knee,ankle,side} of child.userData.legs){
    const delay = side>0 ? 0 : .32
    const stir = still ? 0 : born
      ? sin(pi*ease((t-15-delay)/2.5))**2
      : pickup ? 0 : sin(pi*ease((age-13.58-delay)/1.84))**2
    // The hips open and the knees fold back, keeping the heels close.
    const bend=.55+.085*side+.61*stir+.034*(1-asleep)*tuck
    leg.rotation.set(0,-side*(.41+.24*stir),bend,'YZX')
    knee.rotation.set(0,side*(.42+.29*stir),-1.77*bend,'ZYX')
    ankle.rotation.set(.33*side,0,.21-.19*stir+.042*sleepy,'ZXY')
  }
  const target = gripCenter()
  // Clear the pads before sliding out sideways, then return to the
  // outside of the wrist to guide the arm down without crossing the palm.
  const guide = since < 0 ? 0 : ease((since-1.36)/.65)
  if (since >= 0) {
    const slide = ease((since-.52)/1.03)
    const lift = ease((since-.43)/.48)
    target.copy(wrist.localToWorld(new V(
      -.145*slide+.0168*guide,
      mix(grasp.y,.022,guide),
      mix(grasp.z+.021*lift,.012,guide),
    )))
    target.y += .094*ease((since-5.35)/.76)
  } else if (reach > 0) {
    target.add(new V(0,0,.021*ease((1-reach)/.16)).applyQuaternion(wrist.getWorldQuaternion(new T.Quaternion())))
  }
  for (const arm of rig.sleeves) {
    const {palm,upper,joint,shoulder,sleeve,cloth,side}=arm
    const head = side < 0,
      parent = palm.parent
    // Keep the base of each palm against the swaddle until the mattress takes the weight.
    const anchor = child.localToWorld(new V(head ? -0.401 : 0.153, head ? -0.044 : -0.127, -0.117))
    anchor.x -= side * 0.025 * clear
    anchor.z += 0.067 * clear
    anchor.y += 0.145 * clear
    const idle = new V(head ? 0.438 : -0.113, head ? 1.464 : 1.243, head ? -0.862 : -1.263)
    if (head) {
      const offer = rise * (1 - reach) * (0.5 + 0.5 * sin(t * 3.22))
      idle.x += 0.074 * offer
      idle.y += 0.085 * offer
      idle.z += 0.09 * (1 - reach)
      idle.lerp(target, reach)
    }
    const onRail = head ? ease((resting-.13)/.87) : ease(resting/.81)
    if (onRail) {
      idle.lerp(new V(head ? .415 : -.182,1.277,-.581),onRail)
      idle.y += .109*sin(pi*onRail)
    }
    anchor.lerp(idle, rise)
    anchor.y += 0.105 * sin(pi * rise)
    const pitch = mix(mix(-.23,.24,lower)+.17*rise+.15*reach,.066,onRail)
    palm.rotation.set(pitch - bow, -side * 0.17, side * 0.17 * (1 - clear), 'XYZ')
    const pointWeight = head ? reach : 0
    palm.rotateZ(-side*.72*pointWeight)
    palm.userData.thumb.rotation.set(.27+.19*pointWeight,-side*(.48+.039*pointWeight),0)
    palm.userData.digits.forEach((finger,j) => {
      const offer = head ? rise*(1-onRail) : 0
      finger.rotation.x = mix(-.31+.035*j,.15+.049*j,clear)+offer*(j ? .32+.035*j+.065*reach:-.15)
      finger.rotation.y = side*(j-1.5)*(.050+.021*opening)
      finger.userData.bend(j ? .24+(.32+.27*j+.19*reach)*offer+.056*j:.19*(1-offer))
    })
    const offset = new V(0,0,mix(.084,head ? .175 : .109,rise*(1-onRail))).applyQuaternion(palm.quaternion)
    if (head && !C && reach > 0) {
      const index = palm.userData.digits[0]
      // Preserve the wrist roll while aligning the actual index shaft.
      // Use a point on the shaft so the fingertip clears the little finger.
      const contact = reach * (1-guide)
      const axis = new V(1,0,0).applyQuaternion(wrist.getWorldQuaternion(new T.Quaternion()))
        .applyQuaternion(parent.getWorldQuaternion(new T.Quaternion()).invert())
      const forward = new V(0,0,1).applyQuaternion(index.quaternion).applyQuaternion(palm.quaternion)
      const align = new T.Quaternion().setFromUnitVectors(forward,axis)
      palm.quaternion.premultiply(new T.Quaternion().slerp(align,contact))
      const depth = mix(.098,-grasp.base*child.scale.x*wrist.scale.x,reach)
      const point = new V(0,0,depth).applyQuaternion(index.quaternion).add(index.position)
      offset.lerp(point.applyQuaternion(palm.quaternion), reach)
    }
    palm.position.copy(parent.worldToLocal(anchor)).sub(offset)
    // Guide each elbow outward in world space as the torso bows.
    const over = phase(11.48, 1.14) * (1-phase(15.56, .71))
    const bend = new V(side * 0.76, -1, -0.46).lerp(
      head ? new V(side * 0.82, -0.35, -0.62) : new V(0.28, -0.53, 1),
      rise,
    )
    const down = phase(12.77,0.81) * (1-phase(15.01,0.59))
    const pole = (head ? new V(1,-0.55,-0.31-0.39*down) : new V(-1,-1,0.08))
      .applyQuaternion(parent.getWorldQuaternion(new T.Quaternion()).invert())
    bend.lerp(pole, over)
    if(onRail) bend.lerp(new V(side*.46,-.37,-1),onRail)
    const off=exit ? releaseRail(arm,exit) : 0
    if(off)bend.lerp(new V(side*.53,-.16,-1),off)
    const mid = hinge(shoulder, palm.position, 0.43, 0.403, bend)
    if(off){
      const forward=new V(0,0,1).applyQuaternion(palm.quaternion)
      const axis=palm.position.clone().sub(mid).normalize()
      const align=new T.Quaternion().setFromUnitVectors(forward,axis)
      palm.quaternion.premultiply(new T.Quaternion().slerp(align,.71*off))
    }
    joint.position.copy(mid)
    spanLink(upper, shoulder, mid)
    spanLink(sleeve, mid, palm.position)
    cloth.userData.fit(shoulder,mid,palm.position)
  }
  handspark.material.opacity = 0.27 * reach * (1 - opening) * (1-(lens?.gripShot||0))
  L.position.copy(child.position).add(new V(0.91, 0.62, 0.21))
  L.intensity = 0.22 + reach * 0.08 + 0.06 * beatGlow + 0.04 * sin(rock)
  if (grand) {
    const warm = ease((t - 10) / 6)
    grand.root.visible = warm > 0
    // A quiet nod to the new parent before looking down at the baby.
    const nod = still ? 0 : sin(pi * ease((t-16.9)/2.7))
    pose(grand, -1.46, 0, .47*warm, 0, 0, .1-.061*nod, .11+.08*warm+.102*nod)
    // The eyes find the newborn before the chin follows. Leave a
    // delay between the nod and the long breath into the palm.
    const look = ease((t-17.9)/2.35)
    const sigh = still ? 0 : sin(pi*ease((t-20.6)/4.7))
    // Start with the new parent, then find the infant in the moving
    // swaddle. A shorter grandparent actually has to look up here.
    const target=rig.head.getWorldPosition(new V()).lerp(child.userData.head.getWorldPosition(new V()),look)
    const direction=grand.head.parent.worldToLocal(target).sub(grand.head.position).normalize()
    const yaw=Math.asin(direction.x)
    const pitch=Math.atan2(-direction.y,direction.z)
    grand.head.rotation.y=mix(grand.head.rotation.y,follow(grand.motion,'babyYaw',yaw,5.4),warm)
    grand.head.rotation.x=mix(grand.head.rotation.x,follow(grand.motion,'babyPitch',pitch,5.4),warm)+.086*nod+.023*sigh
    grand.arms[1].position.y = (grand.motion.restShoulder ??= grand.arms[1].position.y)+.021*sigh
    // The older parent starts to reach, then folds that hand against
    // their own chest. The new parent has the baby's full weight.
    const fold = warm*ease((t-15.6)/2.8)
    const offer=ease((t-12.24)/2.37)*(1-ease((t-16.32)/2.35))
    if (offer>0 || fold>0) {
      const palm = grand.arms[1].userData.fore.localToWorld(new V(0,-.294,0))
      const heart = grand.body.localToWorld(new V(-.027,1.25+.014*breath,.246))
      const out=grand.body.localToWorld(new V(.19,1.227,.54))
      palm.lerp(out,offer)
      palm.z+=.038*sin(pi*fold)
      touch(grand,1,palm.lerp(heart,fold),new V(.49,-1,.08))
    }
    settle(grand)
    F.position.set(0.34, 1.86, 0.87)
    F.intensity = warm * 0.89
    grand.root.traverse((o) => {
      if (!o.material || (o.material.transparent && !o.userData.reveal)) return
      if (!o.userData.reveal) {
        o.userData.reveal = true
        // The fitted skin has its own material and animated face uniforms.
        if(o!==grand.root.userData.portrait){
          const original=o.material
          o.material=original.clone()
          o.material.onBeforeCompile=original.onBeforeCompile
          o.material.customProgramCacheKey=original.customProgramCacheKey
        }
        o.material.transparent = true
      }
      o.material.opacity = warm
      o.material.transparent = warm < 1
    })
  }
}
// Stay with the three generations, then widen to the whole street.
const finalVistaAt=28, finalMenuAt=43
function finishStory() {
  if (mode !== 'game') return
  delete save.nursery
  save.completed = save.done = true
  save.chapter = 0
  persist()
  mode = 'loop'
  held = false
  menu.inert=false
  menu.classList.add('legacy')
  menu.hidden = false
  play.textContent = 'Continue your journey'
  requestAnimationFrame(() => (menu.style.opacity = 1))
}
function continueStory() {
  stopSceneAudio()
  lens = null
  mode = 'game'
  C = 0
  held = false
  stage = progress = beat = u = 0
  next = time + 0.55
  visit = {}
  beatGlow = 0
  ambience()
  // One previous generation, bounded even when the player continues indefinitely.
  save.inherited = { sketch: save.sketch, song: save.song?.slice(0,8), colors: save.colors?.slice(0,3), keepsake: save.keepsake }
  save.parentRole = role
  save.measured = false
  save.nursery = 'arrival'
  save.generation = (save.generation || 0) + 1
  save.done = false
  save.chapter = 0
  save.song = []
  save.sketch = null
  save.colors = []
  save.keepsake = null
  marked = false
  shot = -1
  cradleAge = 9.75
  melodyStep = -1
  heard.clear()
  hush()
  menu.hidden = true
  menu.classList.remove('legacy')
  persist()
}

function gripCenter(){
  return infant.userData.wrist.localToWorld(new V(0,grasp.y,grasp.z))
}
function cradleMotion() {
  const time = t
  // An interrupted hold opens the fingers before the hand draws back.
  const offering = C===0 && !fade && stage<2 && (held || motion.squeeze>.06 || motion.cup>.06)
  const hello = !C && stage===0 && !fade ? .32*ease((props.tapEcho || 0)/.42) : 0
  reachAmt = follow(hero.userData,'offer',offering ? 1 : hello,offering ? 8.4 : 5.4)
  const caress = !C && visitName() === 'sway'
  // A thumb held to one side still supports the baby there. Only a
  // release returns control to the parent's unassisted sway.
  const manual = held ? ease(motion.reach / .28) : 0
  const cadence = caress ? ease(visit.age/.93) : 0
  const rhythm = sin(rock)*mix(.18,.85,cadence)
  const direction = mix(rhythm, Math.tanh(1.5 * motion.x), manual)
  // Smooth rapid reversals and keep automatic rocking in phase.
  const goal = caress ? direction*ease((visit.wait ?? visit.age)/.54) : 0
  // Lead with the parent's weight, then bring both forearms through
  // together. Feed the second spring the midpoint of this interval.
  const oldWeight = motion.weight
  // Weight shifts at most 3.1 sway units per second, easing down as
  // it arrives. Exact integral of dx/dt = 3.1 tanh((goal - x) / .31).
  const gap = (oldWeight-goal)/.31
  motion.weight = goal + .31*Math.asinh(Math.sinh(gap)*Math.exp(-10*dt))
  follow(motion, 'sway', (oldWeight + motion.weight) * .5, 13.5)
  // Keep a continuous breathing phase across the lift and settling.
  const rig = hero.userData
  rig.breathPhase = (rig.breathPhase || 0) + dt * (3.4 - .72*(rig.sleep || 0))
  const pulse = sin(rig.breathPhase)
  // Keep the hand open through the release. A new sweep should never
  // reset the grip, even if the player lifts before the fingers uncurl.
  // Let the finger seat before the first curl. Tighten the grasp as
  // the camera comes close, then leave a loose hold for the release cue.
  const seated = !C && held && !fade && cradleAge > 16.2 ? ease((reachAmt-.89)/.108) : 0
  const squeeze = stage===0 ? .54 + .46*ease((progress-.26)/.18) - .91*ease((progress-.57)/.38)
    : stage===1 ? .09*(1-ease(u/.46)) : 0
  const grip = follow(motion, 'squeeze', seated*squeeze, squeeze > .95 ? 7 : 15)
  const cupped = stage===0 ? ease((progress-.47)/.1) : stage===1 ? 1 : 0
  const loose = follow(motion, 'cup', seated*cupped, 12)
  infant.parent.userData.blanket.scale.y = 1 + (.045-.017*(rig.sleep || 0)) * pulse
  const wrist=infant.userData.wrist
  const relax=follow(motion,'relax',motion.armRest || 0,3.1)
  wrist.userData.digits.forEach((finger,j)=>{
    const curl=mix(loose*(.744-.062*j),1,ease((grip-.075-.08*j)/.69))
    finger.rotation.set(mix(-.205+.46*relax+.027*(1-relax)*sin(3*time+j),-grasp.rootAngle,curl),
      0,(1.5-j)*(.135-.07*relax)*(1-curl))
    finger.userData.bend(mix(.16+.75*relax,finger.userData.wrap,curl))
  })
  const tuck=Math.max(grip,.56*loose)
  // The thumb comes across last, pressing underneath the index.
  const oppose=tuck**4
  wrist.userData.thumb.rotation.set(.52+.15*tuck-.169*oppose,0,-.71+.99*tuck+.343*oppose)
  cradleLife()
}
function actor(x, z, s, child = false, hair = 0x512927, shirt = child ? honey : green, bun = false, bedsideMan = false, opening = false) {
  let root = opening ? new T.Group() : group(x, 0, z),
    body = group(0, 0, 0, root),
    head = group(0, 1.708, 0, body),
    arms = [],
    legs = [],
    eyes = []
  let little = child && s < 0.8,
    school = C == 3 || C == 4
  const sleeper = child && C===1
  const inherited = shirt === green && !!save.generation
  if (shirt == green) {
    shirt = C >= 7 ? 0xab9588 : oat
    bun = false
    if (C < 5) hair = inherited ? 0x633432 : hairTone
    if (inherited && !bedsideMan) bun = save.parentRole === 'Mother'
  } else if (shirt == honey) shirt = 0xd89851
  if (sleeper) shirt=0x95bdad
  body.scale.setScalar(s)
  if(!opening){
    shade(0, 0.047, 1.22 * s, 0.68 * s, 0.67, school ? 0.056 : 0.034, root)
    shade(0.23, -0.21, 1.59 * s, 0.76 * s, 0.35, school ? 0.055 : 0.033, root)
  }
  taper(body, [0, 0.803, 0], [0, 1.367, 0], 0.24, 0.2, shirt).scale.z = 0.81
  ball(0, 1.345, 0, 0.234, 0.111, 0.167, shirt, body)
  if (sleeper) ball(0,.853,0,.254,.244,.202,shirt,body)
  else cyl(0, 0.822, 0, 0.243, 0.083, shirt, body).scale.z = 0.197
  cyl(0, 1.455, 0, 0.094, 0.151, peach, body).material=skinMaterial(peach,2.)
  cyl(0, 1.416, 0, 0.122, 0.083, shirt, body)
  face(head, hair, bun, bedsideMan)
  for (let j = 0; j < 3; j++)
    ball(0, 1.33 - j * 0.107, 0.171 + j * 0.006, 0.017, 0.017, 0.011, sleeper ? cream : child ? walnut : timber, body)
  cyl(0, 1.435, 0, 0.128, 0.046, sleeper ? cream : child ? 0xdb7b45 : inherited ? honey : 0xd4b397, body)
  let scarf
  if (child && C === 4) {
    cyl(0, 1.425, 0, 0.151, 0.097, rust, body)
    scarf = group(0, 1.418, -0.11, body)
    let joint = scarf
    scarf.userData.tail = []
    for (let i=0;i<7;i++) {
      joint = group(0,0,i ? -0.076 : 0,joint)
      scarf.userData.tail.push(joint)
      box(0,0,-0.038,0.146,0.041,0.087,i===5 ? 0xf4ba76 : rust,joint,0.012)
    }
    for (let i=-2;i<=2;i++) box(0.029*i,0,-0.099,0.017,0.018,0.063,rust,joint)
  }
  if (C >= 7 && hair === 0xdbc8af) {
    for (let i of [-1, 1]) {
      mesh(
        head,
        (geo.frames ??= new T.TorusGeometry(0.065, 0.006, 6, 28)),
        0x544245,
        i * 0.089,
        -0.056,
        0.221,
        1,
        0.88,
        1,
      )
      rod(head, [i * 0.144, -0.04, 0.223], [i * 0.225, -0.022, 0.031], 0.005, walnut)
    }
    box(0, -0.052, 0.226, 0.068, 0.01, 0.011, walnut, head)
  }
  head.scale.setScalar(sleeper ? 1.33 : little ? 1.21 : 0.961)
  if (child && C < 5 && !sleeper) {
    if (C === 4) {
      // A fitted shell with a rolled edge, vents, webbing and a short peak.
      ball(0,0.172,-0.032,0.296,0.201,0.293,rust,head)
      cyl(0,0.151,-0.032,0.297,0.043,0x583338,head)
      ball(0,0.155,0.182,0.245,0.026,0.137,rust,head)
      for (const side of [-1,1]) {
        for (const z of [-0.136,0.05])
          ball(side*0.107,0.353-0.94*(z+0.032)**2,z,0.024,0.009,0.061,0x673330,head).rotation.x = -(z+0.032)*2.4
        rod(head,[side*0.258,0.15,0.092],[side*0.21,-0.162,0.101],0.014,walnut)
        rod(head,[side*0.261,0.15,-0.124],[side*0.21,-0.162,0.101],0.012,walnut)
        rod(head,[side*0.21,-0.162,0.101],[0,-0.243,0.1],0.013,walnut)
        ball(side*0.213,-0.15,0.099,0.023,0.025,0.023,honey,head)
      }
    } else {
      ball(0, 0.217, -0.041, 0.276, 0.15, 0.267, 0xa34532, head)
      cyl(0, 0.189, -0.036, 0.284, 0.056, 0xbb5940, head)
      ball(0.032, 0.342, -0.063, 0.059, 0.059, 0.057, 0xb34938, head)
    }
  }
  eyes = head.userData.eyes
  const trim = child ? 0xb65e38 : 0xab8360
  if (!sleeper) cyl(0, 0.866, 0, 0.246, 0.024, trim, body).scale.z = 0.197
  if (sleeper) {
    // Repeat the nursery moon on the back of the same green sleepsuit.
    ball(0,1.144,-.171,.091,.093,.016,cream,body)
    ball(.034,1.168,-.178,.072,.071,.014,shirt,body)
    for(const i of [-1,1])ball(i*.112,1.265,-.144,.018,.018,.016,cream,body)
  } else if (child && C < 5) {
    // Felt ears, rolled brim, dungarees and brass buttons.
    for (const i of [-1, 1]) {
      if (C !== 4) ball(0.163 * i, 0.304, -0.03, 0.071, 0.079, 0.054, 0xa34532, head)
      if (C !== 4) ball(0.163 * i, 0.308, 0.009, 0.048, 0.044, 0.021, 0xd18253, head)
      box(0.113 * i, 1.277, 0.136, 0.057, 0.24, 0.043, 0x485364, body, 0.016).rotation.x = -0.28
      ball(0.113 * i, 1.217, 0.184, 0.021, 0.021, 0.013, 0xeaba69, body)
    }
    box(0, 1.047, 0.151, 0.346, 0.317, 0.083, 0x465367, body, 0.043)
    box(0, 1.067, 0.199, 0.177, 0.113, 0.019, 0x607387, body, 0.009)
  } else {
    for (const i of [-1, 1])
      taper(body, [0.094 * i, 1.382, 0.119], [0.016 * i, 1.21, 0.169], 0.026, 0.017, trim)
    if (C >= 5 && !child)
      for (const i of [-1, 1])
        ball(i * 0.212, 0.038, 0.079, 0.03, 0.081, 0.047, C >= 7 ? 0xe7d8c9 : 0xc8ab94, head)
  }
  for (let i of [-1, 1]) {
    let arm = group(i * 0.215, 1.358, 0, body),
      leg = group(i * 0.106, 0.82, 0, body)
    ball(0, -0.032, 0, 0.105, 0.117, 0.105, shirt, arm)
    taper(arm, [0, -0.02, 0], [0, -0.265, 0], 0.101, 0.081, shirt)
    let fore = (arm.userData.fore = group(0, -0.265, 0, arm))
    ball(0, 0, 0, 0.084, 0.086, 0.084, shirt, fore)
    taper(fore, [0, 0, 0], [0, -0.205, 0], 0.083, 0.067, shirt)
    cyl(0, -0.211, 0, 0.07, 0.074, sleeper ? cream : shirt, fore)
    cyl(0, -0.232, 0, 0.071, 0.023, trim, fore)
    ball(0, -0.289, 0, 0.057, 0.081, 0.055, peach, fore)
    arm.userData.fingers = [-0.029, 0, 0.029].map(z => ball(0,-0.344,z,0.036,0.042,0.017,peach,fore))
    ball(-i * 0.043, -0.285, 0.03, 0.023, 0.053, 0.027, peach, fore)
    if(child && C<6){
      const palm=skinMaterial(peach,.81)
      for(const part of fore.children)if(part.position.y<-.26)part.material=palm
    }
    let pants = sleeper ? shirt : child ? 0x495363 : slacks
    taper(leg, [0, 0, 0], [0, -0.369, 0], 0.116, 0.093, pants)
    let knee = group(0, -0.365, 0, leg)
    leg.userData.knee = knee
    ball(0, 0, 0, 0.093, 0.097, 0.093, pants, knee)
    taper(knee, [0, 0, 0], [0, -0.25, 0], 0.093, 0.076, pants)
    cyl(0, -0.254, 0, 0.084, 0.065, pants, knee)
    cyl(0, -0.326, 0, 0.066, 0.099, cream, knee)
    let shoe = (leg.userData.shoe = group(0, -0.396, 0, knee))
    if (sleeper) ball(0,0,.043,.096,.076,.132,shirt,shoe)
    else {
    ball(0, 0, 0.057, 0.091, 0.067, 0.159, walnut, shoe)
    ball(0, -0.049, 0.053, 0.093, 0.026, 0.16, child ? cream : 0x503538, shoe)
    for (const z of [0.054, 0.107])
      box(0, 0.061, z, 0.103, 0.013, 0.021, child ? cream : 0xb68c68, shoe, 0.005)
    }
    // Each foot gets contact darkening even on devices without shadow maps.
    // Use the resolved ankle after walk, pivot and crouch corrections.
    if (!opening && !(child && C === 4) && C !== 8) {
      const floor = school ? 0.055 : 0.032
      const contact = shade(0,0,0.38*s,0.53*s,0.7,floor,root)
      const sole = new V()
      scenery.push(() => {
        contact.visible = root.visible && leg.visible
        if (!contact.visible) return
        root.worldToLocal(shoe.localToWorld(sole.set(0,-0.075,0.053)))
        const height = Math.max(0,sole.y + root.position.y - floor)
        contact.position.set(sole.x,floor-root.position.y,sole.z)
        contact.material.opacity = 0.73 * Math.exp(-height * 15 / s)
        contact.visible = contact.material.opacity > 0.018
      })
    }
    arms.push(arm)
    legs.push(leg)
  }
  root.rotation.y = 0.45
  return {
    scarf,
    motion: { x, z, phase: 0, lift: 0, raise: 0, waveTime: 0, sit: 0, bow: 0 },
    root,
    body,
    arms,
    legs,
    eyes,
    head,
    s,
    pos: root.position,
  }
}
function wardFloor() {
  const vinyl = paint(1024, 768, (c, w, h) => {
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 8; i++) {
        c.fillStyle = ['#92a9ad', '#9aafb1', '#95acaf'][Math.floor(random() * 3)]
        c.fillRect(i * 128, j * 128, 128, 128)
        c.strokeStyle = '#516a743b'
        c.strokeRect(i * 128, j * 128, 128, 128)
      }
    for (let i = 0; i < 13000; i++) {
      c.fillStyle = i % 2 ? '#f3ffff38' : '#253a481b'
      c.fillRect(random() * w, random() * h, 1 + random() * 3, 2)
    }
    lightwash(c, w / 2, h / 2, w * 0.66, h * 0.67, '#edffff16', '#4d637311', '#18294088')
    noise(c, w, h, 9)
  })
  const floor = surface(world, 0, 0.001, 0, 8, 6, vinyl, 0, 1, true)
  floor.material = new T.MeshLambertMaterial({ map: vinyl })
  floor.receiveShadow = true
  box(0, -0.074, 0, 8, 0.138, 6, 0x546977, world, 0.009)
  island(8, 6)
}
function headwall() {
  const white = 0xe3eeee, steel = 0x7c939e
  box(-1.275, 1.838, -2.79, 3.55, 0.35, 0.172, white)
  box(-1.275, 1.77, -2.692, 3.5, 0.039, 0.036, steel)
  for (const x of [-2.78, -2.53, -0.69, -0.44, -0.19, 0.06]) {
    box(x, 1.893, -2.688, 0.178, 0.159, 0.052, steel, world, 0.014)
    cyl(x, 1.893, -2.652, 0.056, 0.047, x < -0.5 ? white : 0x4d8784).rotation.x = pi / 2
    cyl(x, 1.893, -2.62, 0.024, 0.023, blue).rotation.x = pi / 2
  }
  box(-1.5, 2.54, -2.769, 2.61, 0.175, 0.229, steel)
  glowMat(box(-1.5, 2.52, -2.644, 2.48, 0.118, 0.055, white), 0xc5f3ff)
  add(world, new T.PointLight(0xb4eaff, 1.83, 4), -1.45, 2.35, -2.32)
  const monitor = group(-1.58, 1.565, -2.296)
  monitor.rotation.y = 0.265
  rod(world, [-1.57, 1.74, -2.7], [-1.57, 1.59, -2.3], 0.09, steel)
  box(0, 0, 0, 1.09, 0.807, 0.226, white, monitor, 0.07)
  box(-0.067, 0.017, 0.109, 0.862, 0.622, 0.049, 0x203441, monitor, 0.032)
  for (let j = 0; j < 3; j++)
    cyl(0.436, 0.208 - 0.18 * j, 0.119, j === 2 ? 0.068 : 0.041, 0.057, j ? steel : green, monitor).rotation.x = pi / 2
  // A scrolling, wordless trace keeps the bedside quiet.
  const trace = paint(384, 224, (c, w, h) => {
    c.fillStyle = '#102837'
    c.fillRect(0, 0, w, h)
    c.lineWidth = 6
    c.lineJoin = 'round'
    for (let j = 0; j < 2; j++) {
      c.strokeStyle = j ? '#6ddaf7' : '#82ffbd'
      c.beginPath()
      for (let i = 0; i <= w; i++) {
        const a = (i % 128) / 128
        const peak = (x, scale) => Math.exp(-(((a - x) / scale) ** 2))
        const pulse = 17 * peak(0.26, 0.07) - 68 * peak(0.36, 0.036) + 28 * peak(0.43, 0.04) - 15 * peak(0.68, 0.09)
        c.lineTo(i, j ? 167 + 19 * sin(4 * pi * i / w) : 84 + pulse)
      }
      c.stroke()
    }
  })
  trace.wrapS = T.RepeatWrapping
  surface(monitor, -0.067, 0.017, 0.136, 0.79, 0.54, trace)
  scenery.push((t) => { trace.offset.x = (t * 0.36) % 1 })
}
function adorn(n, hosp) {
  shade(-n + 0.8, -1.51, 2.59, 3.45, 0.83)
  if (!hosp) {
    woven(0.094, 0.61, 1.721)
    lamp(-1.75, -1.979, 0.998)
    shade(-.11, -1.64, 4.24, 2.38, 0.97)
    shade(-3.3, 2, 1.3, 1.26, 0.71)
    shade(2, -2.27, 1.43, 1.25, 0.65)
    storyCorner()
    if (C >= 5) {
      const width=C===5 ? 1.617 : 1.395
      box(-2.962+width/2, .41, 2.029, width, .813, .383, timber)
      for (let j = 0; j < 3; j++) {
        let h = 0.273 + random() * 0.23
        box(
          -2.825 + 0.119 * j,
          0.827 + h / 2,
          1.953,
          0.108,
          h,
          0.277,
          [green, linen, 0xaa5644, blue][j % 4],
        )
      }
      shade(-2.346, 1.94, 2.36, 1.04)
    }
    for (let i of [-1, 1])
      for (let j of [0, 1]) {
        box(n - 0.93 + i * 0.266, 0.624 + j * 1.101, -2.64, 0.48, 0.984, 0.045, 0xa76941, world, 0.013)
        box(n - 0.93 + i * 0.266, 0.624 + j * 1.101, -2.615, 0.399, 0.88, 0.025, 0x80442b, world, 0.012)
      }
  } else {
    headwall()
    // Fix the keepsake to the wall behind the clinical rail.
    box(1.19,1.92,-2.837,.69,.49,save.sketch ? .452 : .206,walnut)
    if (save.sketch) {
      box(1.18,1.98,-2.59,1.016,0.704,0.079,0xe8e3cf)
      pictureOn(world,1.18,1.98,-2.547,0.932,save.sketch)
    } else {
      box(1.192, 1.893, -2.767, 1.17, 1.148, 0.128, walnut)
      box(1.192, 1.893, -2.673, 1.05, 1.04, 0.065, cream)
      ball(1.246, 2.048, -2.622, 0.184, 0.184, 0.021, honey)
      for (let j = 0; j < 3; j++)
        ball(
          1.064 + 0.162 * j,
          1.622,
          -2.604 + 0.02 * j,
          0.31,
          0.152 + 0.067 * sin(j * 4),
          0.038,
          [0x7d9181, green, blue][j],
        )
    }
    const x = 0.86, z = -0.36
    shade(x, z, 3.7, 3.61, 0.95)
    box(x, 0.326, z, 1.51, 0.128, 1.95, 0x627989)
    box(x, 0.498, z, 0.81, 0.292, 1.36, 0xa1bac3)
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        const leg = group(x + 0.661 * side, 0, z + 0.862 * end)
        leg.rotation.y = 0.28 * side + 0.51 * end
        cyl(0, 0.115, 0, 0.114, 0.09, 0x344455, leg).rotation.x = pi / 2
        cyl(0, 0.115, 0, 0.052, 0.102, 0xafc2cc, leg).rotation.x = pi / 2
        box(0, 0.224, 0, 0.069, 0.129, 0.126, 0x8297a4, leg)
        shade(0, 0, 0.57, 0.43, 0.81, 0.012, leg)
        cyl(x + side * 0.946, 0.911, z + end * 0.99, 0.036, 0.509, 0xc4d6de)
      }
      for (const y of [0.928, 1.141])
        box(x + side * 0.946, y, z, 0.057, 0.079, 2.08, 0xcbdde2)
    }
    box(x, 0.797, z + 1.097, 1.907, 0.593, 0.123, 0xe0ebed, world, 0.058)
    box(x, 0.765, z + 1.16, 1.69, 0.323, 0.04, 0x79a7ad)
    box(x, 1.001, z + 1.16, 0.666, 0.086, 0.024, 0x607887)
    bear(-0.883, 0, -2.289, 0.98)
  }
  nightWindow(-n + 0.122, 1.879, -0.193, 1.344, pi / 2)
  box(-n + 0.274, 1.002, -0.193, 0.411, 0.102, 2.149, cream)
  if (C === 1) {
    // A butterfly at the sill takes off just as the ball misses the glass.
    const visitor = group(-n+.42,1.09,-.19)
    ball(0,0,0,.025,.026,.076,walnut,visitor)
    const wings = [-1,1].map(side=>{
      const wing = movable(group(0,0,0,visitor))
      ball(side*.064,0,-.025,.076,.014,.088,honey,wing)
      ball(side*.049,0,.062,.048,.011,.053,rust,wing)
      ball(side*.099,.012,-.047,.018,.007,.021,cream,wing)
      return wing
    })
    animateSet(visitor,now=>{
      if (reducedMotion.matches || $('still').checked) return
      const age = visitName()==='roll' ? visit.age : 0
      const fly = ease((age-6.7)/1.25)*(1-ease((age-8.1)/1.85))
      visitor.position.set(-n+.42+.29*fly,1.09+fly*(1.04+.09*sin(9*now)), -.19+.44*fly*sin(age*3))
      wings.forEach((wing,i)=>wing.rotation.z=(i?1:-1)*(.68+.54*sin(now*4+fly*12+fly*sin(19*now))))
    })
  }
  const rail = group(-n + 0.585, 3.025, -0.193)
  rail.rotation.y = pi / 2
  curtainRod(rail, 2.84, 0.56)
  for (const side of [-1, 1]) {
    drape(group(side * 1.107, 0, 0, rail), 0.495, 2.32, 3, hosp ? '#bccbc1' : '#c07a60', side)
  }
}
function curtainRod(root, width, reach = 0.43) {
  rod(root, [-width / 2, 0, 0], [width / 2, 0, 0], 0.026, 0x896342)
  for (const side of [-1, 1]) {
    const end = side * width / 2
    ball(end, 0, 0, 0.054, 0.054, 0.054, 0xc09259, root)
    rod(root, [end, 0, 0], [end, 0, -reach], 0.022, 0x896342)
  }
}
function drape(root, width, length, folds, dye, phase) {
  // Unevenly gathered pleats share their anchors with the hardware.
  const openWindow = C === 2
  const gathered = (u) => width * (u - 0.5 + 0.033 * sin(2 * pi * u) - 0.016 * sin(3 * pi * u))
  for (let i = 0; i <= folds; i++) {
    const ring = (geo.curtainRing ??= new T.TorusGeometry(0.056, 0.012, 6, 16))
    mesh(root, ring, 0xd2ae77, gathered(i / folds), -0.025, 0, 1, 1, 1).rotation.y = pi / 2
  }
  const weave = paint(Math.round(width * 240), 640, (c, w, h) => {
    c.fillStyle = dye
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#fff5d838'
    c.fillRect(0, 0, w, 38)
    c.fillRect(0, h - 25, w, 25)
    for (const y of [33, 40, h - 36, h - 26]) {
      c.fillStyle = '#37493e50'
      c.fillRect(0, y, w, 2)
      c.fillStyle = '#fff8deaa'
      for (let x = 0; x < w; x += 6) c.fillRect(x, y + 2, 4, 2)
    }
    c.fillStyle = '#fffaec1a'
    for (let x = 0; x < w; x += 3) c.fillRect(x, 0, 1, h)
    noise(c, w, h, 17)
  })
  // Bake two breeze shapes with matching normals. The rings stay fixed at v = 0.
  const sheet = new T.PlaneGeometry(1, 1, folds * 14, 24)
  const { position, uv } = sheet.attributes
  const depth = width / folds * 0.36
  function shape(wind) {
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i), v = 1 - uv.getY(i)
      const a = 2 * pi * folds * u
      const billow = v * v * sin(phase + u * 4 - v * 2 + wind)
      const fold = a + v * (0.52 * sin(7 * u + phase + v) + 0.32 * billow)
      const x = gathered(u) + (u - 0.5) * v * 0.09 + 0.037 * billow + 0.044 * v * sin(phase)
      const y = -0.058 - length * v - 0.021 * (1 - cos(a)) * (1 - v) ** 5
      const z = depth * (sin(fold) + 0.16 * sin(2 * fold)) * (1 - 0.21 * v)
      const air = openWindow ? (phase>0 ? .38 : 1) * v ** 1.6 * (.5 + .5 * cos(wind + phase*.45 + 1.4*u - 1.1*v)) : 0
      position.setXYZ(i, x - phase * .12 * air, y + .13 * air + v * (0.02 * cos(fold) + 0.012 * billow + 0.031 * sin(5 * u + phase)), z + v * 0.064 + 0.055 * billow + .56 * air)
    }
    sheet.computeVertexNormals()
  }
  for (const wind of [0, pi]) {
    shape(wind)
    for (const key of ['position', 'normal']) (sheet.morphAttributes[key] ??= []).push(sheet.attributes[key].clone())
  }
  shape(pi / 2)
  const panel = add(root, new T.Mesh(sheet, new T.MeshLambertMaterial({ map: weave, side: T.DoubleSide })), 0, 0, 0)
  panel.castShadow = panel.receiveShadow = panel.userData.facet = true
  animateSet(panel, (t) => {
    const gust = drift(panel.userData.windX ??= root.getWorldPosition(new V()).x, t)
    const passing = openWindow && ['train','pushBack'].includes(visitName()) ? sin(pi*cl((visit.age/visit.list[visit.index][1]-.3)/.52)) : 0
    const wave = $('still').checked || reducedMotion.matches ? .5 :
      .5 + .5 * follow(panel.userData, 'gust', Math.tanh(gust + .77*sin(t*.91+phase) + passing*1.9),3.5)
    panel.morphTargetInfluences[0] = wave * wave
    panel.morphTargetInfluences[1] = (1 - wave) ** 2
  })
}
const lightOak = 0xbb8963
// Thin folded blades share one silhouette, including the leaves that fall.
function blade() {
  if (geo.blade) return geo.blade
  const shape=geo.pollen ??= new T.SphereGeometry(1,10,8)
  const p=shape.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i)
    p.setXYZ(i,x*(1-.41*y),y,z*.21+.3*Math.abs(x)+.48*y*y)
  }
  shape.computeVertexNormals()
  return geo.blade=shape
}
function daisy(g,x,y,z,color,phase) {
  const petals=geo.petal ??= new T.SphereGeometry(1,8,6)
  const tilt=.52+.31*cos(phase)
  for(let i=0;i<6;i++){
    const angle=phase+i*pi/3
    const petal=mesh(g,petals,color,x+.046*sin(angle),y+.046*cos(angle)*cos(tilt),
      z-.046*cos(angle)*sin(tilt),.024,.049,.014)
    petal.rotation.set(-tilt,0,-angle)
  }
  mesh(g,petals,0xe39938,x,y+.016*sin(tilt),z+.016*cos(tilt),.034,.034,.024)
}
function landscape() {
  for (let i = 0; i < 22; i++) {
    let x = i * 0.68 - 7
    if ((x < 1 || C == 4) && Math.abs(x-address.x)>1.1) {
      box(x, 0.531, -3.067, 0.115, 1.07, 0.124, linen)
      box(x, 0.667, -3.074, 0.698, 0.086, 0.097, cream)
      for (let n = 0; n < 5; n++) {
        mesh(
          world,
          (geo.bush ??= new T.DodecahedronGeometry(1, 1)),
          [0x436152, 0x57754d, 0x718041, 0x869947, 0x96a547][n],
          x + 0.16 + 0.262 * sin(n * 7 + i),
          0.15 + 0.092 * n + 0.092 * sin(i * 0.92),
          -1.713 + 0.15 * sin(n + i),
          0.472,
          0.313,
          0.493,
        ).rotation.y = i * n
        ball(
          x + 0.163 + 0.27 * sin(i + n),
          0.493 + 0.116 * sin(n * 8),
          -1.279,
          0.049,
          0.055,
          0.054,
          n % 2 ? linen : honey,
        )
      }
    }
    const meadow = group(x + 0.32, 0, 0)
    animateSet(meadow, (t) => {
      meadow.rotation.z = -0.19 * drift(x, t)
    })
    for (let j = 0; j < 4; j++) {
      let a = random() * 0.651 - 0.32,
        b = 2.412 + random() * 0.88
      ball(a, 0.119, b, 0.054, 0.192, 0.044, 0x657a49, meadow).rotation.z = 0.17 * (random() - 0.5)
      daisy(meadow,a,.308,b,[milk,honey,rust][j%3],i*9+j)
    }
  }
  for (let i = 0; i < 103; i++)
    ball(
      random() * 14 - 7,
      0.053,
      random() * 2.63 - 0.69,
      0.064,
      0.007,
      0.023,
      i % 2 ? 0xd09e6b : 0xf1cf97,
    ).rotation.y = i
  if (C === 3) {
    box(4, 3.3, -2.251, 5.642, 0.159, 2.857, walnut)
    for (let i of [-1, 1])
      box(4, 3.696, -2.196 + i * 0.719, 5.654, 0.12, 1.687, 0x51465b).rotation.x = i * 0.476
    box(4, 4.011, -2.222, 1.113, 1.409, 1.216, 0xe0b57f)
    box(4, 4.77, -2.222, 1.328, 0.16, 1.434, blue)
    cyl(4, 4.029, -1.58, 0.419, 0.081, walnut).rotation.x = pi / 2
    cyl(4, 4.029, -1.522, 0.373, 0.061, cream).rotation.x = pi / 2
    rod(world, [4, 4.03, -1.48], [4.21, 4.17, -1.48], 0.023, walnut)
    rod(world, [4, 4.03, -1.48], [3.94, 4.303, -1.48], 0.019, walnut)
    box(4, 2.117, -1.057, 1.692, 0.132, 0.641, timber)
    for (let i of [-1, 1]) {
      box(4 + i * 1.59, 1.652, -0.956, 1.03, 0.046, 0.07, milk)
      box(4 + i * 1.59, 0.866, -0.926, 1.31, 0.167, 0.267, walnut)
    }
  }
}
// Exponential response keeps gesture timing independent of refresh rate.
function response(rate) {
  return -Math.expm1(-dt * rate)
}
// Exact critically damped step. A reversal changes the destination but
// preserves velocity, including when two pointer samples arrive far apart.
function follow(state, key, target, rate) {
  const speed = key + 'Speed'
  const gap = (state[key] ?? 0) - target
  const v = state[speed] || 0
  const offset = (v + rate * gap) * dt
  const decay = Math.exp(-rate * dt)
  state[speed] = (v - rate * offset) * decay
  return (state[key] = target + (gap + offset) * decay)
}
function bendLeg(leg, down, forward, pitch = 0, sit = 0) {
  const a = 0.365,
    b = 0.396,
    d = Math.min(a + b, Math.max(0.04, Math.hypot(down, forward)))
  const hip =
    -Math.atan2(forward, down) - Math.acos(T.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1))
  const knee = Math.acos(T.MathUtils.clamp((d * d - a * a - b * b) / (2 * a * b), -1, 1))
  leg.rotation.x = mix(hip, -1.33, sit)
  leg.userData.knee.rotation.x = mix(knee, 1.17, sit)
  leg.userData.shoe.rotation.x = pitch - leg.rotation.x - leg.userData.knee.rotation.x
}
function pose(o, yaw = 0.45, walk = 0, reach = 0, wave = 0, sit = 0, lean = 0, nod = 0) {
  const { root, body, head, arms, legs, eyes, s, motion: m } = o
  // Crawl and drawing are local poses, never offsets for the next walk.
  if (o === K && (C === 1 || C === 2 || C === 6)) {
    body.rotation.x = 0
    if(C===1)body.rotation.z = 0
    body.position.z = 0
  }
  // Clear the compound lean after the embrace, including the turn around Y.
  if(C===6) body.rotation.set(0,0,0)
  const rider = C === 4 && o === K,
    young = s < 0.6,
    offset = o === P ? 0 : o === K ? 2.34 : 4.15
  // Shift across the cushion before resting the temple on the shoulder.
  if (C===5 && o===K && sit) o.pos.x = .77 - .22*body.rotation.z
  const dx = o.pos.x - m.x,
    dz = o.pos.z - m.z
  const dist = Math.hypot(dx, dz) / s
  m.x = o.pos.x
  m.z = o.pos.z
  const traveling = walk && dist > 0.00001 && dist < 0.6
  m.walking = dist > .00001 && dist < .6 && !sit
  // Follow the actual path, even when the child glances back.
  // Backward steps let the actor keep looking where they started.
  const backing = o===P && ((C===2 && visitName()==='admire') || (C===1 && visitName()==='roll')) ||
    o===K && C===6 && stage===3
  // Short side steps keep both hands facing the tower, even on the
  // way back for another block. Project the stride into the feet's frame.
  const shuffle = o===K && visitName()==='rebuild'
  // The last steps into a cuddle are side steps. Keep the child's
  // chest facing the parent as the feet close the remaining gap.
  const gathering = C===1 && o===K && stage===3 && !visitName()
  if (gathering) yaw = facing(o.pos,P.pos)
  if (traveling && !rider && !backing && !shuffle && !gathering) yaw = Math.atan2(dx, dz)
  if(m.turnTo!=null){
    yaw=m.turnTo
    m.turnTo=null
  }
  if (shuffle && traveling) {
    m.across = dz/(dist*s)
    m.ahead = -dx/(dist*s)
  }
  // On the second morning a run has a flight phase and a longer
  // stride. Build up from a walk and take shorter steps at the gate.
  const dash = C===3 && o===K && stage===4 && !visitName()
    ? ease((u-1.21)/.68)*(1-ease((o.pos.x-2.67)/1.17)) : 0
  m.dash = dash
  // Small steps keep the support phase short on slow walks.
  // Hold the stride fixed within each walk to preserve the footprint.
  const escort=!visitName() && stage===1
  const stride = rider ? .937 : C===1 && o===P && escort ? .28 :
    C===3 && escort ? (o===P ? .42 : .55) :
    C===4 && escort ? .5 :
    C===7 && o===P ? .36 :
    C===5 && o===K ? .43 :
    young ? .62 : C>=6 && o===P ? .765 : .937+.32*dash,
    stepOff = escort && !rider && (C===3 || o===P && (C===1 || C===4))
      || C===6 && o===P && stage===5 && (!visitName() || visitName()==='picture')
  // Start the shared walk from the two actual footprints. The first
  // swing covers a shorter distance than the following full steps.
  if(stepOff && traveling && m.lift<.04){
    m.phase=Math.ceil(m.phase)+.125
    m.depart=m.phase
    for(const leg of o.legs)leg.userData.plant=null
  }
  if(!stepOff)m.depart=null
  const prev = m.phase
  m.stride=stride
  if (traveling) m.phase += dist / stride
  // Ease the first push and decelerate the swing foot before both
  // feet return to rest. Keep the toddler's separate crawl cadence.
  if (C===1 && o===K) m.lift=mix(m.lift,traveling?1:0,response(traveling?18:11))
  else follow(m,'lift',traveling ? 1 : 0,traveling ? 24 : 17)
  if (!(C===1 && o===K && m.balance) && Math.floor(2 * prev) !== Math.floor(2 * m.phase))
    here('foot', young ? 0.075 : 0.096, (young ? 1.22 : 0.92) + 0.046 * sin(m.phase * pi * 2), false, o.pos)
  // Use the nearest equivalent angle across +/- pi. Let the gaze lead
  // the hips, and brake before arriving. A bent torso has a longer arc.
  const turn = Math.atan2(sin(yaw - root.rotation.y), cos(yaw - root.rotation.y))
  const before = root.rotation.y
  if (rider || !m.ready) {
    root.rotation.y += turn
    m.yawSpeed = 0
  } else {
    const load = o===P ? cl(m.bow) : 0
    const cap = C===7 ? 2.5 : C===5 && sit ? 2.2 : young ? (m.balance ? 2.57 : 4.1) : 4.55 - 1.53*load
    const accel = young ? 24 : 19 - 5*load
    const request = Math.sign(turn)*Math.min(cap, Math.sqrt(1.62*accel*Math.abs(turn)), 10*Math.abs(turn))
    const delta = T.MathUtils.clamp(request-m.yawSpeed, -accel*dt, accel*dt)
    const step = (m.yawSpeed+.5*delta)*dt
    m.yawSpeed += delta
    if (step*turn>=0 && Math.abs(step)>=Math.abs(turn)) {
      root.rotation.y += turn
      m.yawSpeed = 0
    } else root.rotation.y += step
  }
  // A standing pivot alternates feet. Never add this to the staged first
  // steps, a seated pose, the bike, or a weight-bearing crouch.
  const plant = !rider && !young && !sit && !traveling && m.sit<.03 && m.bow<.33 && C!==7 && !(C===3 && o===K && !stage && !visitName())
  m.pivotPhase = (m.pivotPhase || 0) + (plant ? Math.abs(root.rotation.y-before) : 0)
  const stepping = follow(m,'pivotLift',plant ? ease(Math.abs(m.yawSpeed)/3.65) : 0,18)
  // Step along the actual path while the chest is still turning.
  // Using the facing direction here dragged the planted shoe in an
  // arc and made the first step after a reversal go backwards.
  if (traveling && !rider && !shuffle && !(C===1 && o===K)) {
    const next=Math.atan2(dx,dz)
    if(m.travelHeading==null || m.lift<.08)m.travelHeading=next
    const delta=Math.atan2(sin(next-m.travelHeading),cos(next-m.travelHeading))
    m.travelHeading+=T.MathUtils.clamp(delta,-6*dt,6*dt)
    const angle=m.travelHeading-root.rotation.y
    m.across=sin(angle)
    m.ahead=cos(angle)
  }
  reach = follow(m, 'extension', reach, 18)
  const breath = sin(time * (young ? 2.95 : 1.94) + offset),
    sway = sin(m.phase * 2 * pi) * m.lift
  const bounce = (1 - cos(m.phase * 4 * pi)) * 0.5 * m.lift
  m.sit = mix(m.sit, sit, m.ready ? response(11) : 1)
  body.position.y = s * (0.02 - 0.041 * m.lift + 0.034 * bounce - 0.13 * m.sit + 0.006 * breath)
  body.position.x = rider ? -0.457 * sin(m.bank) : s * (young ? 0.051 : 0.029) * sway
  if(C===5 && o===K) {
    body.position.x += .82*s*sin(body.rotation.z)
    body.position.y += .82*s*(1-cos(body.rotation.z))
    // Fold over the planted feet, then ease back as the seat takes the load.
    // Rotate around the hips so the shoulders lead without dragging the knees.
    const fold=.325*ease(sit/.51)*(1-ease((m.sit-.35)/.65))
    body.rotation.x=fold
    body.position.z=-.82*s*sin(fold)
    body.position.y+=.82*s*(1-cos(fold))
  }
  // A child looks for permission just before stepping away. The adult
  // answers a fraction later. Keep this on the head, clear of arm IK.
  const parting = (C === 1 || C === 3) && !visitName() && stage === 1
  const question = parting ? ease((progress - 0.87) / 0.12) : 0
  const answer = follow(m, 'answer', question, o === K ? 9 : 5)
  const nodBeat = parting ? sin(pi * answer) : 0
  const reply = o === P ? 0.16 * nodBeat : -0.17 * answer
  // Additive gestures (the mirrored frown, wobble, chime and lean)
  // belong to this frame only. Never feed them back into the resting pose.
  const basePitch = nod + .032 * breath + reply + .074*(m.curve||0)
  m.pitch = mix(m.pitch ?? basePitch, basePitch, response(8))
  m.roll = mix(m.roll ?? lean, lean - .038*sway, response(9))
  head.rotation.set(
    m.pitch,
    0.064 * sin(time * 1.25 + offset) +
      follow(m, 'lookAhead', rider ? 0 : 0.29 * T.MathUtils.clamp(turn, -1, 1), 17),
    m.roll,
  )
  head.rotation.y += (o === K ? -0.45 : 0.21) * answer
  const blink = Math.max(eyelids(time * (young ? 1.14 : 1) + offset), o === P ? nodBeat ** 8 : 0)
  const relief = follow(m, 'relief', held && !fade ? 1 : 0, young ? 6 : 3.4)
  const goodbye = C === 6 && stage >= 1
  const attention = o === P ? K : P
  const bearing = attention?.pos ? facing(o.pos, attention.pos) - root.rotation.y : 0
  const glanceAt = rider ? 0 : sin(bearing) * (1 - m.lift) + 0.48 * sin(turn) * m.lift
  const soften = follow(m, 'tilt', (goodbye ? 0.104 : 0.064) * glanceAt * (0.48 + relief), 5)
  head.rotation.z += soften
  if(C===5 && o===K) head.rotation.z -= .57*body.rotation.z
  head.rotation.y += (o === P || C === 7 ? 0.17 : 0.032) * glanceAt
  const glanceDown = follow(m, 'lowerEyes', (o === P && C < 4) || (C === 7 && held) ? 1 : 0, 7)
  const uneasy =
    C === 5 && o === K ? 1 - ease((stage - 1) * 0.55) : C === 7 ? 0.58 + 0.28 * sin(t * .71 - (o===P ? 1.27 : o.motion.sit>.5 ? 0 : .64)) : 0
  // The child copies the parent's expression a beat later.
  const mimic = C === 2 && visitName() === 'mess' ? visit.age - (o === K ? .65 : 0) : -1
  const frown = ease(mimic / .85) * (1 - ease((mimic - 4.7) / 1.4))
  head.rotation.z += (o === K ? -.12 : .12) * frown
  const worry = follow(m, 'concern', cl(uneasy * (1 - 0.54 * relief) + (goodbye ? 0.38 : 0) + .90 * frown), 5)
  const rest=C===5 && stage===3 ? ease((u-(o===P?1.52:.15))/1.07)*
    (1-ease((u-(o===P?6.38:10.31))/1.69)) : 0
  const close = Math.max(blink,.96*rest)
  const smile = follow(m, 'smile', cl(0.27 + 0.37 * m.raise + 0.29 * relief + 0.08 * breath - worry), 6)
  expression(head, close, smile, worry, glanceAt, glanceDown)
  if (o === K && !rider && C < 7 && P?.pos && (!C || C !== 5 || stage >= 1)) {
    const diff = facing(o.pos, P.pos) - root.rotation.y
    const glance = traveling ? 0.42 * ease(sin(time * 1.74)) : hint ? 0.78 : 0.36
    m.look = mix(
      m.look || 0,
      T.MathUtils.clamp(Math.atan2(sin(diff), cos(diff)), -0.87, 0.87) * glance,
      response(5),
    )
    head.rotation.y += m.look
  }
  if (wave && !m.waving) m.waveTime = 0
  m.waving = wave
  m.waveTime += dt
  m.raise = mix(m.raise, +wave, response(wave ? 10 : 6))
  const beat =
    sin(m.waveTime * (young ? 9 : 6.8) + 0.35 * sin(m.waveTime * 3)) *
    (1 - 0.65 * ease((m.waveTime - 2) / 1.4))
  for (let j = 0; j < 2; j++) {
    let i = j * 2 - 1,
      leg = legs[j],
      arm = arms[j],
      fore = arm.userData.fore
    // Stance contacts, seated leans and the toddler rise rotate in
    // three axes. Clear the previous solution before the next stride.
    for(const part of [leg,leg.userData.knee,leg.userData.shoe]) part.rotation.set(0,0,0)
    if (o===K && C===5) leg.rotation.z = -body.rotation.z
    // The planted foot travels backwards at exactly the root's forward speed.
    let f = (m.phase + 0.5 * j) % 1,
      q = cl(2 * f - 1),
      swing = sin(pi * q) ** 2
    // Take two small steps into the turn before the first shared stride.
    const turning = o === K && !stage && !visitName() && (C === 1 || C === 3)
    const pivotStep = turning ? cl((progress - 0.08 - 0.38 * j) / 0.38) : 0
    const stepAround = Math.max(0, i*sin(3.55*m.pivotPhase))
    const liftFoot = Math.max(sin(pi*pivotStep)**2, .49*stepping*stepAround**2)
    // In world space the shoe should leave and arrive with zero
    // horizontal speed. Subtract the moving root throughout the swing.
    const stance=.5-.13*dash
    const start=m.depart==null ? 1 : m.phase-m.depart
    const first=start<.375
    const swingPhase=first ? (j ? cl(start/.375) : 0) : cl((f-stance)/(1-stance))
    const push=!j && start>=.375 && start<.875
    const travel=first ? -start+.625*ease(swingPhase) : push ? -start+1.125*ease(swingPhase) : stance*.5-f+ease(swingPhase)
    const along=travel*stride*m.lift
    const z=backing ? -along : along
    const forward=m.ahead ?? 1
    const lateral=m.across || 0
    bendLeg(
      leg,
      0.747 - 0.041 * m.lift + 0.034 * bounce + 0.006 * breath -
        (young ? .15 : .121) * sin(pi*swingPhase)**2 * m.lift - .108*liftFoot,
      along * forward - i * 0.085 * liftFoot,
      0.32 * sin(2 * pi * q) * m.lift + 0.17 * liftFoot,
      m.sit,
    )
    if(lateral)leg.rotation.z = lateral*along*1.31
    // The schoolchild has a lunchbox in the right hand. Wave with the
    // free arm, the elbow just below shoulder height and the wrist leading.
    const waveHand = C===3 && o===K && stage<4 ? 0 : 1
    const w = j===waveHand ? m.raise : 0
    arm.scale.y = fore.scale.y = 1
    arm.rotation.set(
      mix(-reach + z * 1.36 - 0.022 * breath, -0.76, w),
      0,
      i*mix(.117+reach*.082,1.31+.077*beat,w),
    )
    fore.rotation.set(mix(-.17-.18*m.lift-.14*reach,-.42,w),0,i*w*(1.38+.44*beat))
    if (dash>0) {
      // Opposite arm and leg lead. Bend the elbows as the heels lift.
      arm.rotation.x += dash*(z*1.12+.43)
      fore.rotation.x -= 1.02*dash
      // Let the knee release on toe-off, never during stance.
      leg.rotation.x -= dash*.19*swing
      leg.userData.knee.rotation.x += dash*.65*swing
    }
    arm.userData.open = arm.userData.aim = arm.userData.clasp = false
  }
  if (C===3 && o===K) {
    const angle=.19*dash
    body.rotation.x=angle
    // The short flight belongs between footfalls. At mid-stance the
    // supporting knee needs room to flex rather than locking straight.
    const flight=.5+.5*cos(4*pi*(m.phase-.434))
    body.position.y+=s*(.82*(1-cos(angle))+.044*dash*flight**3)
    body.position.z=-s*.82*sin(angle)
    head.rotation.x-=angle*.7
  }
  if (o.scarf) {
    const speed = follow(m, 'airSpeed', cl(dist / Math.max(dt,0.001) * 0.33), 6)
    const wind = $('still').checked ? 0 : drift(o.pos.x)
    // Each joint follows its neighbour's absolute angle. Link lengths stay fixed.
    let pitch = 0, bank = 0
    o.scarf.userData.tail.forEach((joint, i) => {
      const lag = joint.userData
      const target = i ? pitch - 0.052 * (1 - speed) : -0.43 + 0.42 * speed
      const next = follow(lag, 'pitch', target + wind * 0.025, 20)
      const turn = follow(lag, 'bank', i ? bank : 0.42 * sin(cycleYaw) + wind * 0.13, 16)
      joint.rotation.set(next - pitch, turn - bank, wind * 0.028)
      pitch = next
      bank = turn
    })
  }
  m.ready = true
}
// Constrain the support leg after turns, torso lean and crouch are
// resolved. The planted shoe stays in the room while the hip passes
// above it. The swing leg keeps its authored toe lift and foot roll.
function walkingContacts(o) {
  const m=o.motion
  if(C===1 && o===K && m.balance)return
  if ((o!==P && o!==K) || (C===4 && o===K) || (C===1 && o===K &&
      (stage<0 || visitName() && !['measure','nestle'].includes(visitName()) || stage===2))) return
  for (let j=0;j<2;j++) {
    const leg=o.legs[j], shin=leg.userData.knee, shoe=leg.userData.shoe
    const step=m.phase+j*.5, f=step%1, side=j?1:-1
    const stance=.5-.13*m.dash
    if(m.sit>.01 || f>stance+.09 || m.lift<.06) {
      leg.userData.plant=null
      continue
    }
    const foot=o.root.worldToLocal(shoe.getWorldPosition(new V())).divideScalar(o.s)
    let plant=leg.userData.plant
    if(!plant || plant.step!==Math.floor(step)){
      // A half stride before and after mid-stance. During the run
      // contact ends earlier so both feet have a short flight phase.
      // Plan the whole stance at touchdown, even on the first step.
      // Scaling the landing by the current blend shortens the first
      // stride at higher frame rates and drags the rear foot forward.
      const first=m.depart!=null && m.phase-m.depart<.375 && j===0
      const stepSize=(first ? m.depart-m.phase : .5*stance-f)*m.stride
      const point=new V(leg.position.x+stepSize*(m.across || 0),.093,stepSize*(m.ahead ?? 1))
      plant=leg.userData.plant={step:Math.floor(step),point:o.root.localToWorld(point.multiplyScalar(o.s))}
    }
    const target=o.root.worldToLocal(plant.point.clone()).divideScalar(o.s)
    // Replant on a sharp change of direction instead of crossing the legs.
    const gap=target.distanceTo(foot)
    const blend=ease(m.lift)*(1-ease((f-stance)/.09))*(1-ease((gap-.15)/.43))
    if(blend<=.001)continue
    const hip=o.root.worldToLocal(leg.getWorldPosition(new V())).divideScalar(o.s)
    // Let the heel lift before it can leave the old footprint.
    const heel=foot.y*ease((f-stance)/.048)
    foot.lerp(target,blend)
    foot.y=Math.max(foot.y,heel)
    foot.sub(hip).clampLength(.20,.758).add(hip)
    const knee=hinge(hip,foot,.365,.396,new V(.06*side,0,1))
    const down=new V(0,-1,0)
    const upper=new T.Quaternion().setFromUnitVectors(down,knee.clone().sub(hip).normalize())
    const lower=new T.Quaternion().setFromUnitVectors(down,foot.sub(knee).normalize())
    const roll=leg.rotation.x+shin.rotation.x+shoe.rotation.x+o.body.rotation.x
    leg.quaternion.copy(o.body.quaternion).invert().multiply(upper)
    shin.quaternion.copy(upper).invert().multiply(lower)
    shoe.quaternion.copy(lower).invert()
    shoe.rotateX(roll*(1-blend))
  }
}
// Bend around the planted feet as the hips travel backwards. Solve after
// the upper body moves so a lean on the shoulder cannot lift either shoe.
function seatContact(o){
  const teen=o===K, m=o.motion
  const seat=props.cushions[teen?2:1].parent
  const weight=ease((m.sit-.52)/.45)
  seat.position.y=.378-.028*weight
  // The front of the cushion yields under the thighs.
  seat.rotation.x=.096*weight
  for(const [j,leg] of o.legs.entries()){
    const side=j?1:-1
    const hip=o.root.worldToLocal(leg.getWorldPosition(new V())).divideScalar(o.s)
    const tuck=ease((m.sit-(j?.18:.05))/.7)
    const foot=new V((teen?.77:.012)+side*.106*o.s,.093*o.s,(teen?-.86:-.735)-side*.024)
    foot.z-=teen ? .082*tuck : .219*ease(m.sit/.71)
    foot.x-=(teen?.035:0)*tuck
    o.root.worldToLocal(foot).divideScalar(o.s)
    foot.sub(hip).clampLength(.20,.759).add(hip)
    const knee=hinge(hip,foot,.365,.396,new V(side*.14,0,1))
    const down=new V(0,-1,0)
    const thigh=new T.Quaternion().setFromUnitVectors(down,knee.clone().sub(hip).normalize())
    const shin=new T.Quaternion().setFromUnitVectors(down,foot.sub(knee).normalize())
    const w=ease(m.sit/.22)
    leg.quaternion.slerp(o.body.quaternion.clone().invert().multiply(thigh),w)
    leg.userData.knee.quaternion.slerp(thigh.invert().multiply(shin),w)
    leg.userData.shoe.quaternion.slerp(shin.invert(),w)
  }
}
// Resolve contacts once, after the chapter has set all gesture targets.
function settle(o) {
  walkingContacts(o)
  if(C===5 && o.motion.sit>.001){
    seatContact(o)
    // Rest the free palm over the thigh instead of inside the seat.
    for(const [i,arm] of o.arms.entries()){
      if(arm.userData.aim)continue
      const thigh=o.legs[i]
      const palm=arm.userData.fore.localToWorld(new V(0,-.294,0))
      const target=thigh.getWorldPosition(new V()).lerp(thigh.userData.knee.getWorldPosition(new V()),.79)
      // The dress drapes above the knee. Support the hands on that fold.
      const skirt=o===P && o.root.userData.portrait?.name==='Mother'
      target.y+=o.s*(skirt?.216:.139)
      touch(o,i,palm.lerp(target,ease((o.motion.sit-.24)/.73)),new V(i?.42:-.42,-1,0))
    }
  }
  for (const arm of o.arms) {
    const a = arm.userData,
      f = a.fore
    if (!a.last) {
      a.last = arm.quaternion.clone()
      a.lower = f.quaternion.clone()
      a.stretch = 1
    }
    // Limit the angular step when changing targets so wrists cannot snap across the body.
    const arc = Math.max(a.last.angleTo(arm.quaternion), a.lower.angleTo(f.quaternion), 0.001)
    // The two hands on the bars must track the front wheel through a
    // tight turn. Give the rider's wave and the parent's reach time to land.
    const freeHand = visitName()==='highFive' && arm===o.arms[0]
    const followingBar = C===4 && o===K && !freeHand && a.aim && a.wasAiming && arc<.24
    const speed = followingBar ? 13 : C===7 ? 3.5 : C===5 ? 4.7 : a.clasp || C===2 || C===4 ? 6.2 : 5.2
    const gain = Math.min(response(a.aim ? (a.wasAiming ? (a.clasp ? 40 : 24) : 10) : 8), dt*speed/arc)
    a.last.slerp(arm.quaternion, gain)
    arm.quaternion.copy(a.last)
    a.lower.slerp(f.quaternion, gain)
    f.quaternion.copy(a.lower)
    a.stretch = mix(a.stretch, arm.scale.y, gain)
    arm.scale.y = 1 + (a.stretch - 1) * 0.9
    f.scale.y = 1 + (a.stretch - 1) * 0.12
    // A turning torso can still whip the palm around even after the joint
    // angles settle. Bound the visible swing in world space, without changing
    // bone lengths. The school-day dissolve deliberately resets both poses.
    if(C>=1 && C<=7 && !followingBar && dt>0){
      const v=a.travel??={last:new V(),end:new V(),pivot:new V(),from:new V(),to:new V(),
        turn:new T.Quaternion(),basis:new T.Quaternion(),ready:false}
      const end=f.localToWorld(v.end.set(0,-.294,0))
      const gap=v.last.distanceTo(end),limit=(C===7 ? 2.42 : C===5 ? 3.4 : 3.96)*dt
      if(v.ready && gap>limit && gap<1.6){
        arm.getWorldPosition(v.pivot)
        v.from.subVectors(end,v.pivot).normalize()
        v.to.copy(v.last).lerp(end,limit/gap).sub(v.pivot).normalize()
        o.body.getWorldQuaternion(v.basis)
        v.turn.setFromUnitVectors(v.from,v.to)
        v.turn.multiply(v.basis).premultiply(v.basis.invert())
        arm.quaternion.premultiply(v.turn).normalize()
        a.last.copy(arm.quaternion)
        f.localToWorld(end.set(0,-.294,0))
      }
      v.last.copy(end)
      v.ready=true
    }
    const openPalm = a.open || (C === 4 && freeHand) || !!a.wrist
    const gripping = C === 4 && o===K && a.aim && !openPalm
    const lettingGo = C===3 && visitName()==='courage' && visit.age>(o===K?6.42:7.36)
    const squeeze = follow(a, 'squeeze', gripping ? 1 : a.aim && !release && !openPalm && !lettingGo ? (held ? 1 : .62) : 0,14)
    const inward = arm.position.x < 0 ? 1 : -1
    a.fingers.forEach((finger,j) => {
      const curl = squeeze * (1 - 0.12 * j)
      finger.position.x = inward * 0.021 * curl
      finger.position.y = -0.344 + 0.013 * curl
      finger.rotation.z = inward * 0.82 * curl
    })
    a.wasAiming = a.aim
  }
}
function cradle(o) {
  baby = group(0, 1.167, 0.283, o.body)
  baby.scale.setScalar(0.877)
  baby.rotation.z = 1.12
  ball(0, -0.074, 0, 0.202, 0.38, 0.193, milk, baby)
  const head=group(0,.206,.026,baby)
  babyPortrait(head)
  for (const i of [-1,1])
    ball(i*.164,.032,.124,.052,.067,.055,infantSkin,baby).material=skinMaterial(infantSkin,.46)
}
function plant(x, y, z, s = 1) {
  let g = group(x, y, z)
  g.rotation.y = 1.7 * sin(x * 3 + z)
  g.scale.setScalar(s)
  cyl(0, 0.19, 0, 0.22, 0.38, rust, g)
  cyl(0, 0.36, 0, 0.245, 0.09, pink, g)
  const leaves = group(0, 0.37, 0, g)
  animateSet(leaves, (t) => {
    const walker = P?.pos
    const wake = walker ? (x - walker.x) * Math.exp(-1.7 * ((walker.x - x) ** 2 + (walker.z - z) ** 2)) : 0
    leaves.rotation.z = follow(leaves.userData, 'bend', 0.091 * drift(x, t) - 0.46 * wake, 7)
    leaves.rotation.x = 0.044 * sin(t * 1.3 + z)
  })
  cyl(0,.405,0,.208,.012,0x513427,g)
  for (let i=0;i<12;i++){
    const a=i*2.4, tilt=.28+.072*i
    const leaf=mesh(leaves,blade(),[green,0x86a056,0x467d54][i%3],
      .24*sin(a)*sin(tilt),.26*cos(tilt),.24*cos(a)*sin(tilt),.11,.31,.085)
    leaf.rotation.set(tilt,a,.17*cos(a),'YXZ')
  }
}
// Hand-painted textiles and indirect window light.
function fabric(o, pattern) {
  const tex = paint(384, 384, (c, w, h) => {
    c.fillStyle =
      pattern === 'stars'
        ? '#64748a'
        : pattern === 'knit'
          ? '#bd644b'
          : pattern === 'stripe'
            ? '#8caea8'
            : '#ffc876'
    c.fillRect(0, 0, w, h)
    if (pattern === 'stars') {
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 8; j++) {
          c.save()
          c.translate(i * 48 + 13 + 24 * (j % 2), j * 48 + 23)
          c.rotate(0.13 * i)
          path(c, 'M0 -10 L2 -2 L8 0 L2 2 L0 10 L-2 2 L-8 0 L-2 -2Z', '#ffdc94')
          c.restore()
        }
    } else if (pattern === 'lamp') {
      for (let x = 0; x < w; x += 12) {
        c.fillStyle = '#bd522155'
        c.fillRect(x, 0, 3, h)
      }
      let g = c.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, '#fff7c5a0')
      g.addColorStop(0.58, '#fff4abf2')
      g.addColorStop(1, '#ffd89699')
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
      for (let y of [12, 366]) {
        c.fillStyle = '#be653c'
        c.fillRect(0, y, w, 6)
      }
    } else {
      for (let j = 0; j < 8; j++)
        for (let i of [0, 1]) {
          c.save()
          if (i) {
            c.translate(384, 0)
            c.rotate(pi / 2)
          }
          c.fillStyle = pattern === 'stripe' ? '#fff6ca45' : '#ffedb850'
          c.fillRect(0, j * 48, w, 11)
          c.fillStyle = '#57302759'
          c.fillRect(0, j * 48 + 18, w, 3)
          c.restore()
        }
    }
    noise(c, w, h, 21)
  })
  o.material =
    pattern === 'lamp' ? new T.MeshBasicMaterial({ map: tex }) : new T.MeshLambertMaterial({ map: tex })
  return o
}
function strand(x, y, z, w, n, sag) {
  for(const end of [x,x+w]){
    rod(world,[end,y,-2.934],[end,y,z],.016,walnut)
    ball(end,y,z,.033,.033,.033,honey)
  }
  let last
  for (let i = 0; i <= n; i++) {
    const f = i / n,
      pos = [x + w * f, y - sag * sin(f * pi), z]
    if (last) rod(world, last, pos, 0.008, 0x6b463a)
    last = pos
    let [a, b, c] = pos
    cyl(a, b - 0.039, c, 0.012, 0.073, walnut)
    const bulb = glowMat(ball(a, b - 0.089, c, 0.034, 0.051, 0.034, cream), 0xffdfa1)
    const aura = shine(a, b - 0.094, c + 0.026, 0.418, 0.51)
    scenery.push((t, l) => {
      const q = 0.5 + 0.5 * cos(2 * l - i * 0.73)
      aura.material.opacity = 0.34 + 0.4 * q * q
      bulb.scale.y = 0.043 + 0.012 * q
    })
  }
}
function floorLight() {
  const isNight = C === 0 || C === 5 || C === 7
  let patch = paint(640, 480, (c, w, h) => {
    c.filter = 'blur(10px)'
    c.fillStyle = isNight ? '#a3bfff8a' : '#ffdb8cce'
    c.transform(1, -0.21, 0.018, 1, 43, 132)
    for (let x of [0, 266]) for (let y of [0, 156]) c.fillRect(x, y, 246, 139)
    c.filter = 'none'
    for (let i = 0; i < 230; i++) oval(c, random() * 512, random() * 300, 1.6, 1.6, '#ffecc47f')
  })
  let s = surface(
    world,
    C === 0 ? 0.35 : -1.425,
    0.039,
    C === 0 ? 0.34 : 0.489,
    C === 0 ? 2.7 : 5.71,
    C === 0 ? 1.85 : 2.96,
    patch,
    0,
    C === 0 ? 0.085 : C === 5 ? 0.144 : 0.192,
    true,
  )
  s.material.blending = T.AdditiveBlending
  const origin = s.position.x,
    alpha = s.material.opacity
  scenery.push((t, l) => {
    s.position.x = origin + 0.12 * sin(0.41 * t)
    s.material.opacity = alpha * (0.94 + 0.19 * sin(0.63 * l))
  })
}
function bouquet(x, y, z, s = 1) {
  let g = group(x, y, z)
  g.scale.setScalar(s)
  ball(0, 0.199, 0, 0.186, 0.235, 0.186, 0x508b8c, g)
  cyl(0, 0.39, 0, 0.096, 0.142, 0x52878a, g)
  cyl(0, 0.466, 0, 0.112, 0.029, honey, g)
  for (let i = 0; i < 11; i++) {
    let theta = i * 2.395,
      r = 0.11 + 0.221 * random(),
      a = r * sin(theta),
      b = 0.693 + random() * 0.291,
      d = r * cos(theta)
    rod(g, [0, 0.409, 0], [a, b, d], 0.012, 0x6c7641)
    ball(a * 0.81, b - 0.115, d * 0.78, 0.052, 0.137, 0.04, 0x748749, g).rotation.z = -sin(theta) * 0.98
    let flower = group(a, b, d, g)
    animateSet(flower, (t) => {
      flower.rotation.x = 0.48 + 0.14 * drift(theta, t)
      flower.rotation.z = theta + 0.11 * sin(t * 1.72 + theta)
    })
    flower.rotation.set(0.48, theta, theta)
    for (let j = 0; j < 5; j++) {
      let angle = pi * j * 0.4
      ball(
        sin(angle) * 0.052,
        cos(angle) * 0.052,
        0,
        0.044,
        0.062,
        0.035,
        [0xffddbf, 0xfcba71, 0xe98867][i % 3],
        flower,
      ).rotation.z = -angle
    }
    ball(0, 0, 0.035, 0.039, 0.039, 0.028, 0xd38a32, flower)
  }
}
function train(x, z) {
  let g = (props.train = movable(group(x, 0, z)))
  g.rotation.y = C === 2 ? 0 : -0.43
  g.userData.axles = []
  for (let j = 0; j < 3; j++) {
    let m = group(j * 0.503, 0, 0, g)
    m.rotation.y = C === 2 ? 0 : j * 0.109
    if (j) box(-0.25, 0.139, 0, 0.111, 0.038, 0.055, walnut, m)
    box(0, 0.141, 0, 0.439, 0.077, 0.236, walnut, m)
    box(0, 0.235, 0, 0.371, 0.144, 0.218, [rust, green, honey][j], m, 0.029)
    for (let i of [-1, 1])
      for (let k of [-1, 1]) {
        cyl(i * 0.135, 0.103, k * 0.132, 0.083, 0.052, 0x40333c, m).rotation.x = pi / 2
        const axle = movable(group(i * 0.135, 0.103, k * 0.165, m))
        cyl(0, 0, 0, 0.038, 0.019, linen, axle).rotation.x = pi / 2
        ball(0.045, 0, k * 0.008, 0.014, 0.014, 0.012, honey, axle)
        g.userData.axles.push(axle)
      }
    if (!j) {
      box(0.08, 0.358, 0, 0.161, 0.243, 0.21, timber, m)
      box(0.08, 0.501, 0, 0.24, 0.059, 0.289, 0x426876, m)
      cyl(-0.127, 0.345, 0, 0.041, 0.107, blue, m)
      cyl(-0.127, 0.413, 0, 0.067, 0.05, walnut, m)
    } else for (let k of [-1, 1]) ball(k * 0.079, 0.3, 0, 0.071, 0.072, 0.079, k > 0 ? cream : pink, m)
  }
  if (C===2) {
    // Release steam in world space so reversing leaves the old puffs behind.
    const wisps = Array.from({length:6},()=>shine(0,0,0,.2,0))
    let last=x, next=0, index=0
    scenery.push(now=>{
      const speed=Math.abs(g.position.x-last)/Math.max(.001,dt)
      last=g.position.x
      if (now>=next && speed>.08 && !reducedMotion.matches && !$('still').checked) {
        const w=wisps[index++%wisps.length]
        w.position.copy(g.localToWorld(new V(-.127,.446,0)))
        w.userData.start=now
        w.userData.origin=w.position.clone()
        next=now+.26
      }
      for (const w of wisps) {
        if (!w.userData.origin) continue
        const q=cl((now-w.userData.start)/1.4)
        w.position.copy(w.userData.origin)
        w.position.y+=q*.56
        w.position.x+=q*(.15+.07*sin(now*3))
        w.scale.setScalar(.14+.36*q)
        w.material.opacity=.49*sin(pi*q)
      }
    })
  }
  shade(0.45, 0, 2.32, 0.633, 0.67, 0.032, g)
}
// The visitor put the book down mid-page. Its spine rests in the seat cushion.
function openBook(seat) {
  const book = group(0.063, 0.776, 0.108, seat)
  book.rotation.y = -0.34
  for (const side of [-1, 1]) {
    const page = group(0, 0, 0, book)
    page.rotation.z = side * (side < 0 ? 0.21 : 0.13)
    box(side * 0.119, 0.008, 0, 0.238, 0.016, 0.324, 0x954833, page, 0.006)
    box(side * 0.114, 0.036, 0, 0.226, 0.04, 0.304, 0xffedc6, page, 0.009)
    for (let j = 0; j < 6; j++)
      box(side * 0.115, 0.057, -0.092 + 0.032 * j, j === 5 ? 0.09 : 0.164, 0.002, 0.009, 0xbb9975, page, 0)
  }
  box(0.015, 0.06, 0.078, 0.023, 0.006, 0.257, rust, book, 0.002)
}
function upholstery(o) {
  const saved=seed
  const cloth=paint(256,256,(c,w,h)=>{
    c.fillStyle='#f6f5f1'
    c.fillRect(0,0,w,h)
    for(let i=0;i<w;i+=4){
      c.fillStyle='#4e2c1a24'
      c.fillRect(i,0,1,h)
      c.fillRect(0,i,w,1)
    }
    noise(c,w,h,35)
  })
  seed=saved
  o.material=o.material.clone()
  o.material.map=cloth
  return o
}
function livingRoomSofa(){
  const sofa=group(-.11,0,-1.72)
  const cushions=props.cushions=[]
  for(const x of [-.99,.99])for(const z of [-.36,.36])
    box(x,.107,z,.132,.214,.138,oak,sofa,.016)
  box(0,.218,.013,2.68,.174,1.064,0x406c64,sofa,.075)
  box(0,.837,-.48,2.68,1.38,.347,green,sofa,.138)
  for(const side of [-1,1]){
    upholstery(box(side*1.389,.537,0,.281,.821,1.25,green,sofa,.132))
  }
  for(const i of [-1,0,1]){
    const x=i*.787
    const back=upholstery(box(x,1.008,-.291,.78,1.113,.289,0x3b746a,sofa,.124))
    back.rotation.x=-.085
    box(x,1.553,-.287,.626,.023,.021,0x639181,sofa,.009)
    for (const dx of [-.173,.173]) ball(x+dx,1.173,-.149,.032,.032,.016,0x264e4a,sofa)
    const seat=group(x,.378,.142,sofa)
    if(C===5)movable(seat)
    const pad=upholstery(box(0,0,0,.778,.183,.806,0x5d8b7a,seat,.082))
    cushions.push(pad)
    for(const y of [-.038,.038])box(0,y,.396,.649,.012,.015,0x779e89,seat,.006)
  }
  const pillow=fabric(box(-.897,.765,-.035,.524,.515,.194,milk,sofa,.076),'knit')
  pillow.rotation.set(-.23,.34,-.22)
  const throwPillow=upholstery(box(-.65,.683,.179,.437,.451,.176,rust,sofa,.073))
  throwPillow.rotation.set(-.21,-.18,.27)
}
function townhouse() {
  floorLight()
  if (C >= 7) {
    box(-2.94, 0.435, -1.18, 0.671, 0.828, 0.69, 0x648581)
    box(-2.94, 0.878, -1.18, 0.744, 0.064, 0.736, cream)
    for (let j = 0; j < 3; j++) {
      box(-2.94, 0.19 + j * 0.245, -0.817, 0.584, 0.201, 0.045, 0x95afa4)
      box(-2.94, 0.19 + j * 0.245, -0.775, 0.222, 0.035, 0.065, walnut)
    }
    bouquet(-3.071, 0.941, -1.29, 0.952)
    const cup = group(-2.77, 0.91, -1.043)
    cup.rotation.y = -0.36
    cyl(0, 0.084, 0, 0.099, 0.168, cream, cup)
    cyl(0, 0.169, 0, 0.081, 0.004, 0x714331, cup)
    mesh(cup, (geo.cupHandle ??= new T.TorusGeometry(0.051, 0.014, 6, 14)), cream, 0.105, 0.091, 0, 1, 1, 1)
    ball(-3.05, 0.915, -0.954, 0.045, 0.007, 0.024, pink).rotation.y = -0.61
    shade(-2.95, -1.16, 1.52, 1.41, 0.74)
    let g = group(-1.48, 0, 2.143)
    g.rotation.y = 2.09
    for (let i of [-1, 1]) for (let j of [-1, 1]) cyl(i * 0.368, 0.275, j * 0.318, 0.032, 0.55, walnut, g)
    upholstery(box(0, 0.55, 0, 0.939, 0.224, 0.85, 0x548180, g, 0.098))
    upholstery(box(0, 0.951, -0.39, 0.949, 1.049, 0.233, 0x527a7a, g, 0.103))
    fabric(box(0.046, 0.719, 0.069, 0.62, 0.121, 0.496, cream, g), 'stripe').rotation.y = -0.113
    openBook(g)
    shade(-1.48, 2.143, 1.68, 1.57, 0.79)
    return
  }
  strand(-1.78, 2.96, -2.522, 3.84, 14, 0.193)
  if (C <= 2) {
    train(C === 1 ? -1.9 : 0.543, C === 1 ? 2.182 : 2.366)
    let g = group(-2.172, 0, 0.08)
    cyl(0, 0.081, 0, 0.291, 0.113, walnut, g)
    for (let j = 0; j < 5; j++)
      cyl(0, 0.192 + j * 0.097, 0, 0.259 - 0.033 * j, 0.09, [rust, honey, green, blue, linen][j], g)
    ball(0, 0.704, 0, 0.084, 0.084, 0.084, honey, g)
    shade(-2.17, 0.08, 1.17, 0.91)
  } else {
    for (let j = 0; j < 3; j++) {
      let g = group(-2.294, 0, 2.237)
      box(0, 0.156 + j * 0.231, 0.003, 1.379, 0.178, 0.041, 0xb47a51, g)
      ball(0, 0.155 + j * 0.231, 0.045, 0.044, 0.044, 0.042, honey, g)
    }
  }
  for (let i = -1; i <= 1; i++) cyl(-3.58, 1.077, -0.2 + i * 0.19, 0.062, 0.139, 0xb27049)
  for (let j = 0; j < 11; j++)
    ball(
      -3.575 + 0.083 * cos(j * 3),
      1.205,
      -0.2 + 0.22 * sin(j * 4),
      0.043,
      0.124,
      0.047,
      0x6f994c,
    ).rotation.z = 0.93 * cos(j * 3)
  for (let j = 0; j < 8; j++) {
    let x = 4.139 + j * 0.242
    box(x, 0.351, -2.72, 0.19, 0.793, 0.091, linen)
  }
  box(5, 0.39, -2.711, 1.904, 0.124, 0.118, cream)
}
function canopy(x, z, s) {
  let g = group(x, 0, z)
  g.scale.setScalar(s)
  animateSet(g, (t) => {
    const q = drift(x, t)
    g.rotation.z = follow(g.userData, 'bend', -0.046 * q, 5 / s)
    g.rotation.x = 0.021 * sin(t * 1.44 + x)
    g.rotation.y = 0.039 * sin(t * 1.17 - x)
  })
  let spring = C === 3,
    autumn = C >= 4
  let colors = spring
    ? [0xbe6671, 0xe99591, 0xffb4a7, 0xffd2b5]
    : autumn
      ? [0x913a2c, 0xb64d24, 0xe57932, 0xf5aa42]
      : [0x3b5944, 0x5f7846, 0x93a74b, 0xbec35e]
  taper(g, [0, 0, 0], [0.086, 1.91, 0.061], 0.182, 0.104, 0x724734)
  const shadeTree = shade(x, z, 3.66 * s, 2.072 * s, 0.74)
  scenery.push((t) => {
    shadeTree.position.x = x + 0.102 * drift(x, t)
  })
  for (let i = 0; i < 10; i++) {
    let a = i * 2.399,
      b = i / 9,
      dist = 1.04 * (1 - b * 0.69),
      v = [sin(a) * dist, 1.83 + 1.18 * b, cos(a) * dist]
    taper(g, [0.04, 0.651 + b, 0], v, 0.081, 0.031, 0x744130)
    let radius = 0.677 + random() * 0.224
    ball(...v, radius, 0.76 * radius, radius, colors[0], g)
    for (let k = 0; k < 10; k++) {
      let ang = k * 2.399 + 7 * i,
        c = 0.07 + k * 0.063,
        r = radius * 0.798 * Math.sqrt(1 - c * c)
      let point = [v[0] + r * sin(ang), v[1] + radius * (c - 0.228), v[2] + r * cos(ang)]
      let size = 0.313 + random() * 0.188
      let level = Math.min(3, Math.max(0, Math.floor(c * 3.4 + b * 0.9 + random() * 0.92)))
      mesh(
        g,
        (geo.foliage ??= new T.DodecahedronGeometry(1, 1)),
        colors[level],
        ...point,
        size,
        size * 0.866,
        size,
      ).rotation.y = a * c
      for (let j = 0; j < 9; j++) {
        let phi = ang + j * 2.4
        let o = mesh(
          g,
          blade(),
          colors[Math.min(3, level + 1)],
          point[0] + sin(phi) * size * 0.702,
          point[1] + size * (.62 + .16*cos(j*2.1)),
          point[2] + cos(phi) * size * 0.708,
          0.072,
          0.143,
          0.079,
        )
        o.rotation.set(1.04, phi, c, "YXZ")
      }
    }
  }
}
function pathSurface(spring){
  return paint(1536, 288, (c, w, h) => {
    c.fillStyle = spring ? '#dab487' : '#d69a5c'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 6200; i++) {
      let x = random() * w,
        y = random() * h,
        r = random() * 3
      oval(c, x, y, r, r * 0.632, i % 3 ? '#fff4b442' : '#87423435', y)
    }
    for (let i = 0; i < 120; i++) {
      let x = random() * w,
        y = random() * h
      oval(c, x, y, 5.4, 2.51, spring ? '#ffe7ceab' : '#b54426bb', i)
    }
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 37; j++) {
        let x = i * 309 + random() * 165,
          y = random() * 122
        lightwash(c, x, y, 42, 25, '#35253e30', '#291c3800')
      }
    noise(c, w, h, 17)
  })
}
function avenue() {
  const spring = C === 3
  if (spring) for (let x of [-4, 0.12, 4.8]) flutter([x, 0.82, 2.33], x, true)
  world.userData.gravel=pathSurface(spring)
  for (let x of [-3.76, C === 3 ? 0.51 : 4.286]) {
    let g = group(x, 0, -1.086)
    cyl(0, 1.3, 0, 0.059, 2.61, 0x263442, g)
    cyl(0, 0.24, 0, 0.11, 0.49, 0x343844, g)
    cyl(0, 2.5, 0, 0.173, 0.099, walnut, g)
    const glass = glowMat(cyl(0, 2.741, 0, 0.151, 0.389, linen, g), 0xffedac)
    for (let i of [-1, 1]) for (let j of [-1, 1]) cyl(i * 0.11, 2.737, j * 0.111, 0.014, 0.416, blue, g)
    taper(g, [0, 2.92, 0], [0, 3.082, 0], 0.265, 0.062, 0x33414b)
    ball(0, 3.131, 0, 0.056, 0.076, 0.056, honey, g)
    lantern(glass, null, [shine(0, 2.69, 0.099, 1.44, 0.63, g)], x)
    flutter([x, 2.64, -0.76], x, false)
  }
  if (spring) {
    for (let i of [-1, 1]) {
      box(4 + 1.584 * i, 0.797, -0.847, 1.286, 0.23, 0.316, timber)
      for (let j = -3; j <= 3; j++) {
        let x = 4 + 1.584 * i + j * 0.161
        ball(x, 0.97, -0.83, 0.132, 0.149, 0.106, 0x6f913c)
        daisy(world,x,1.068,-.76,j%2 ? milk : honey,j)
      }
    }
    for (let j = 0; j < 7; j++) box(4, 3.34 + j * 0.094, -0.735 - j * 0.187, 5.73, 0.077, 0.071, 0x70657a)
  }
}

function home() {
  let hosp = C >= 7,
    n = C === 0 ? 2.6 : 4
  if (hosp) wardFloor()
  else boards(0, 0, n * 2, 6)
  adorn(n, hosp)
  townhouse()

  const left = group(-n, 0, 0)
  left.rotation.y = pi / 2
  clayWall(left, 6.06, 3.28, true, hosp ? 0xaac5cc : 0xcdaa83, 0.67)
  clayWall(group(0, 0, -3), n * 2 + 0.04, 3.26, false, hosp ? 0xc6d8db : 0xd1af87, 0.44)
  if (!hosp) {
    if(C!==6)box(n-.93,1.28,-2.85,1.46,2.56,.15,oak)
    if(C===6){
      for(const x of [2.391,3.749])box(x,1.21,-2.85,.108,2.42,.15,oak)
      box(3.07,2.447,-2.85,1.46,.226,.15,oak)
      const hall=group(3.07,0,-5.24)
      box(0,-.033,1.209,1.39,.077,2.41,0x61443b,hall)
      for(const x of [-.662,.662])box(x,1.19,1.202,.063,2.38,2.41,0x362831,hall)
      box(0,2.336,1.205,1.39,.083,2.42,0x352631,hall)
      box(0,1.17,.032,1.213,2.34,.018,0x252134,hall)
      box(.397,1.15,.047,.31,2.30,.012,0x392d38,hall)
      box(.235,1.15,.052,.031,2.30,.01,0x533d41,hall)
      box(0,.055,.057,1.21,.11,.018,0x64463d,hall)
    }
    const panel=box(n - 0.93, 1.17, -2.73, 1.23, 2.34, 0.15, 0x653922)
    if(C===6)props.exitPanel=panel
    ball(n - 1.34, 1.04, -2.59, 0.084, 0.084, 0.084, honey)
    for (let i = 0; i < (C === 1 ? 0 : C); i++)
      box(n - 1.72, (i ? 1.08 + 0.145 * i : .936), -2.742, 0.15, 0.032, 0.04, rust)
    if (C) {
      box(5, -0.25, 0, 2, 0.48, 6, 0x87955c)
      canopy(5.58, C===6?-2.59:-2.28, C===6?.68:.61+C*.057)
      for (let i = 0; i < 25; i++) {
        let xx = 4.3 + 0.66 * (1 + sin(i * 18)),
          zz = 1.8 + sin(i)
        cyl(xx, 0.142, zz, 0.027, 0.304, green)
        daisy(world,xx,.316,zz,i%2 ? milk : honey,i)
        ball(xx + 0.044, 0.11, zz, 0.039, 0.127, 0.039, 0x688449).rotation.z = -0.615
      }
    }
    if (C >= 1) {
      // Keep the aisle beside the height marks wide enough for an adult.
      livingRoomSofa()
    }
    if (C >= 2) {
      for (const [x, y, tilt] of [[-1.23, 2.32, 0.054], [-0.29, 2.455, -0.024], [0.73, 2.29, -0.083]]) {
        const frame = group(x, y, -2.8)
        frame.rotation.z = tilt
        box(0, 0, 0, 0.79, 0.74, 0.1, oak, frame)
        box(0, 0, 0.065, 0.69, 0.64, 0.04, milk, frame)
        sampler(frame,0,0,0.089,0.592,x < -1 ? 1 : x < 0 ? 2 : 3)
      }
    }
    plant(-n + 0.56, 0, 2.736, 0.78)
  } else {
    plant(-3.39, 0, 2.124, 0.88)
    const screen = group(2.735, 3.08, -2.52)
    curtainRod(screen, 1.99)
    drape(screen, 1.74, 2.78, 7, '#75b4a9', 2.8)
  }
  if (C === 6) {
    for (let obj of world.children) {
      let { x, y, z } = obj.position
      if (x > 2.41 && x < 3.71 && z > -2.79 && z < -2.55 && y < 2.42) doorParts.push([obj, x, z])
    }
  }
  if (hosp) {
    const x = 0.86,
      z = -0.36
    box(x, 0.696, z, 1.84, 0.166, 2.17, 0x567282)
    box(x, 0.85, z, 1.81, 0.24, 2.18, 0xe8f5f6, world, 0.048)
    // Raise the backrest behind the shoulders and tuck the quilt around the lap.
    const center = role === 'Father' ? 0.763 : 0.656
    box(x, 1.27, -1.32, 1.89, 1.03, 0.13, 0x547681, world, 0.064)
    box(x, 1.78, -1.32, 1.91, 0.09, 0.16, cream, world, 0.04)
    box(x, 1.26, -0.96, 1.69, 0.82, 0.39, milk, world, 0.16).rotation.x = -0.39
    box(center, 1.45, -0.82, 1.21, 0.82, 0.32, 0xfff6de, world, 0.15).rotation.x = -0.42
    // Shape a single continuous cover and a folded hem from the same profile.
    for (const hem of [false, true]) {
      const depth = hem ? 0.17 : 1.255
      const height = hem ? 0.064 : 0.2
      const radius = hem ? 0.03 : 0.088
      const shape = new T.BoxGeometry(1.86, height, depth, 56, 6, hem ? 6 : 36)
      const point = new V(), inner = new V(), extent = new V(0.93, height / 2, depth / 2).addScalar(-radius)
      const minimum = extent.clone().negate()
      const pos = shape.attributes.position
      for (let i = 0; i < pos.count; i++) {
        point.fromBufferAttribute(pos, i)
        inner.copy(point).clamp(minimum, extent)
        point.sub(inner).setLength(radius).add(inner)
        const dx = x + point.x - center
        const along = point.z + depth / 2
        const lap = Math.exp(-((dx / 0.42) ** 2))
        const fold = 0.019 * sin(dx * 17 + along * 2) + 0.009 * cos(dx * 32 - along)
        const top = hem ? 1 : cl(0.5 + point.y * 5)
        const knees = Math.exp(-(((Math.abs(dx) - 0.17) / 0.18) ** 2 + ((along - 0.48) / 0.28) ** 2))
        const rise = lap * (0.235 - 0.16 * ease(along / 1.25)) + 0.11 * knees
        pos.setX(i, point.x)
        pos.setY(i, point.y + top * (rise + fold) - 0.075 * ease((Math.abs(pos.getX(i)) - 0.76) / 0.17))
        pos.setZ(i, along - 0.49 + 0.292 * lap * (1 - ease(along / 1.25)) + (0.056 * dx + 0.022 * sin(8 * dx)) * (1 - ease(along / 0.68)))
      }
      shape.computeVertexNormals()
      // Only the portion over the lap rises with the breath. The edges
      // stay against the bed and the hem follows the same displacement.
      const raised=pos.clone()
      for(let i=0;i<pos.count;i++){
        const dx=(x+pos.getX(i)-center)/.395
        const dz=(pos.getZ(i)+.1)/.38
        raised.setY(i,pos.getY(i)+.031*Math.exp(-dx*dx-dz*dz))
      }
      shape.morphAttributes.position=[raised]
      const quilt = mesh(world, shape, hem ? cream : 0x99ccc0, x, hem ? 1.176 : 1.06, 0, 1, 1, 1)
      ;(props.quilt??=[]).push(quilt)
      if (!hem) fabric(quilt, 'stripe')
    }
  } else plant(3.64, 0, -1.57, 0.76)
}
// The same street, first glimpsed over the garden wall, grows behind each set.
// Bounds are in world units. The front edge stays put so nothing masks a hand.
const reachOfWorld = [
  [4,4], [10,6], [13,9], [19.8,14.15], [20,18.5], [22,19.75], [28.5,21], [8,6], [32,25.5],
]
// All street scenes share this survey. Inside the house the actors use
// room units (two per street unit), with the active floor at local y=0.
const address={x:-6.21,z:-6.36,pondX:4.17,pondZ:-7.52}
function homeInterior(){ return C===5 || C===6 || C===8 }
function townPoint(x,y,z){
  return homeInterior()?new V(2*(x-address.x),2*(y-(C===8?2.01:.1)),2*(z-address.z)):new V(x,y-.13,z)
}
// The ward has its own floating floor. The suburb returns with the next nursery.
function hasNeighbourhood() {
  return C>=2 && C!==7
}
// Sweep a single gravel surface round the block. Both kerbs follow its
// actual edges so the inside stones take a shorter route round the bend.
function gardenCircuit(land){
  const gravel=world.userData.gravel??pathSurface(false)
  gravel.wrapS=gravel.wrapT=T.RepeatWrapping
  const verts=[],uv=[],ids=[],edges=[[],[]]
  const gate=address.x
  const rows=[]
  function row(x,z,angle,r){
    const y=mix(.178,.036,ease((-z-1.2)/2.3))
    rows.push([x,y,z,angle,r])
  }
  for(let i=0;i<=52;i++)row(-6.5+i*.25,.66,0,1.44)
  function end(side){
    const start=rows.length
    for(let i=1;i<=36;i++){
      const a=pi*.5*i/36
      row(side*(6.5+1.96*sin(a)),-1.3+1.96*cos(a),side*a,mix(1.44,.56,ease(i/36)))
    }
    for(let i=1;i<=12;i++)row(side*8.46,-1.3-1.48*i/12,side*pi/2,mix(.56,.44,ease(i/12)))
    for(let i=1;i<=24;i++){
      const a=pi*.5*i/24
      row(side*(7.26+1.2*cos(a)),-2.78-1.2*sin(a),side*(pi/2+a),.44)
    }
    if(side<0)rows.push(...rows.splice(start).reverse())
  }
  end(1)
  for(let i=1;i<60;i++)row(7.26-14.52*i/60,-3.98,pi,.44)
  end(-1)
  rows.push(rows[0])
  let length=0
  rows.forEach(([x,y,z,a,r],i)=>{
    if(i)length+=Math.hypot(x-rows[i-1][0],z-rows[i-1][2])
    for(const j of [0,1]){
      const d=(2*j-1)*r, X=x+d*sin(a),Z=z+d*cos(a)
      edges[j].push(new V(X,y,Z))
      verts.push(X,y,Z)
      uv.push(length,.5+d/2.88)
    }
    const k=2*i
    if(i)ids.push(k-2,k-1,k,k-1,k+1,k)
  })
  for(let i=0;i<uv.length;i+=2)uv[i]*=3/length
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(ids)
  geometry.computeVertexNormals()
  const trail=add(land,new T.Mesh(geometry,new T.MeshLambertMaterial({map:gravel})))
  trail.name='Garden circuit'
  trail.receiveShadow=trail.userData.facet=true
  box(0,.06,2.79,14.91,.125,1.15,0x87955c,land,.06)
  for(const edge of edges){
    // Even spacing measured along each edge, including the closing joint.
    const line=new T.CurvePath()
    for(let i=1;i<edge.length;i++)line.add(new T.LineCurve3(edge[i-1],edge[i]))
    const count=Math.round(line.getLength()/.43)
    let a=edge[0]
    for(let i=1;i<=count;i++){
      const b=line.getPoint(i/count),m=a.clone().lerp(b,.5)
      const entrance=Math.abs(m.x-gate)<.82 && m.z<0
      const park=C>=4 && m.z<-4.3 && Math.abs(m.x-1.45)<.52
      const school=C===3 && Math.abs(m.x-4)<.8 && Math.abs(m.z+.78)<.15
      if(!(entrance||park||school)){
        const stone=box(m.x,m.y-.047,m.z,a.distanceTo(b)-.017,.218,.166,i%4?milk:cream,land,.021)
        stone.rotation.y=Math.atan2(a.z-b.z,b.x-a.x)
      }
      a=b
    }
  }
  // Level landing through the hedge, sloping down to the garden loop.
  for(let i=0;i<8;i++){
    const z=-.78-(i+.5)*.345
    const y=mix(.18,.038,ease((-z-1.2)/2.3))
    box(gate,y-.102,z,1.36,.205,.348,i%2?0xd6b184:0xe2bf93,land,.016)
  }
  for(const side of [-1,1]){
    const x=gate+side*.79
    box(x,.616,-3.067,.17,1.16,.17,linen,land)
    box(x,1.22,-3.067,.235,.09,.235,cream,land)
    ball(x,1.314,-3.067,.089,.089,.089,honey,land)
    for(let i=0;i<4;i++){
      const z=-1.39-.415*i
      ball(x,.243,z,.224,.242,.257,0x738949,land)
      daisy(land,x,.475,z,i%2?milk:honey,i)
    }
  }
  box(gate,.022,-4.47,1.41,.042,.112,lightOak,land)
}

function neighbourhood() {
  if (!hasNeighbourhood()) return
  const [w,d]=reachOfWorld[C], front=3.5, back=front-d, mid=front-d/2
  const saved=seed
  seed=1732
  const night=C===5 || C===8
  const land=group(...townPoint(0,0,0).toArray())
  land.name='Neighbourhood'
  world.userData.district=land
  if(homeInterior())land.scale.setScalar(2)
  land.userData.moving=true
  const turf=night ? 0x466259 : C===4 ? 0x99a04f : 0x8da661
  // Extend the rock below the new perimeter, preserving the existing room floor.
  const first=world.children.length
  island(w,d,true,true)
  for(const part of world.children.slice(first)){
    part.position.z+=mid
    part.position.y+=.13
    land.add(part)
  }
  box(0,-.39,mid,w,.69,d,0x76523e,land,.24)
  box(0,-.12,mid,w+.03,.24,d+.03,turf,land,.105)
  const turfSeed=seed
  const meadow=paint(768,512,(ctx,w,h)=>{
    ctx.fillStyle='#'+turf.toString(16)
    ctx.fillRect(0,0,w,h)
    for(let i=0;i<770;i++){
      const x=random()*w,y=random()*h
      oval(ctx,x,y,3+random()*36,2+random()*21,i%2?'#ffffaf13':'#2b442d12')
    }
    for(let j=0;j<5600;j++){
      ctx.fillStyle=j%2?'#ffffaf55':'#2b442d42'
      ctx.fillRect(w*random(),h*random(),1.4,2.3)
    }
  })
  seed=turfSeed
  const lawn=surface(land,0,.004,mid,w-.17,d-.17,meadow,0,1,true)
  lawn.material=new T.MeshLambertMaterial({map:meadow})
  lawn.receiveShadow=true
  const crown=geo.treetop ??= new T.IcosahedronGeometry(1,1)
  const leaf=(g,x,y,z,r,h,color)=>mesh(g,crown,color,x,y,z,r,h,r*.94)
  function tree(x,z,s,i) {
    const g=group(x,0,z,land)
    g.scale.setScalar(s)
    const palette=C===4?[0xb95d32,0xd48b3e,0xbb9b39,0x889444]:[0x537956,0x6c883c,0x87a449,0x418278]
    shade(0,0,2.9,2.2,.73,.015,g)
    cyl(0,.76,0,.092,1.53,walnut,g)
    for(const sign of [-1,1]){
      rod(g,[0,.74,0],[.41*sign,1.42,.11*sign],.048,oak)
      leaf(g,.46*sign,1.55+sign*.18,.11*sign,.51,.63,palette[(i+1)%4])
    }
    leaf(g,0,2.08,0,.74,.91,palette[i%4])
    for(let j=0;j<6;j++)leaf(g,.45*sin(j*2.4),2.36+.18*cos(j),.45*cos(j*2.4),.31,.36,palette[(i+1)%4])
  }
  function lamp(x,z){
    cyl(x,.77,z,.035,1.54,dark,land)
    cyl(x,.2,z,.072,.4,dark,land)
    box(x,1.73,z,.32,.067,.32,walnut,land,.02)
    glowMat(box(x,1.56,z,.19,.27,.19,milk,land),0xffdf94)
    shine(x,1.58,z,night?1.7:.87,night?.7:.3,land)
  }
  function bench(x,z,angle) {
    const g=group(x,0,z,land)
    g.rotation.y=angle
    for(const i of [-1,1]){
      box(i*.57,.23,0,.069,.46,.46,walnut,g)
      box(i*.57,.52,-.21,.066,.76,.062,walnut,g)
    }
    for(let i=0;i<3;i++)box(0,.46,.16*i-.16,1.56,.066,.145,lightOak,g,.018)
    for(let i=0;i<2;i++)box(0,.69+i*.16,-.18,1.56,.139,.064,oak,g,.014)
    shade(0,0,2.1,.95,.6,.02,g)
  }
  // In the last shot, bring up one household at a time, starting by the cot.
  const panes=[]
  function windowPane(o,x,z) {
    if(homeInterior()&&o.parent.name==='Family home'){
      glowMat(o,0xffcf88)
      return
    }
    panes.push({o,start:finalMenuAt+3.1+Math.hypot(x-address.x,z-address.z)*.23+.43*sin(x*3+z)})
  }
  function finishWindows(){
    world.updateMatrixWorld(true)
    const glow=new T.InstancedMesh(cube,new T.MeshBasicMaterial(),panes.length)
    world.add(glow)
    const unlit=new T.Color(0x344461), lit=new T.Color(night?0xffce77:0xffe6ad), tint=new T.Color()
    panes.forEach(({o},i)=>{
      glow.setMatrixAt(i,o.matrixWorld)
      glow.setColorAt(i,lit)
      o.removeFromParent()
    })
    if(C===8)scenery.push(()=>{
      const quiet=$('still').checked||reducedMotion.matches
      panes.forEach(({start},i)=>glow.setColorAt(i,tint.copy(unlit).lerp(lit,quiet?1:ease((t-start)/1.26))))
      glow.instanceColor.needsUpdate=true
    })
  }
  function cottage(x,z,s,cut,i=0,angle=0){
    const g=group(x,0,z,land)
    g.rotation.y=angle
    g.scale.set(s,cut?s:s*(.86+.17*cos(i*2.45)),s)
    if(cut){
      g.name='Family home'
      g.userData.moving=true
    }
    const plaster=[0xe5c393,0xb07155,0x96afa1,0xd69969][i%4]
    const slate=[0x45465a,0x7c493b,0x43565b][i%3]
    shade(0,0,6.8,4.8,.87,.012,g)
    box(0,1.92,cut&&homeInterior()?-1.63:-1.29,4.4,3.84,.16,plaster,g)
    for(const side of [-1,1]){
      if(cut && homeInterior()){
        // Follow the open side of the room. Keep the fascia but no wall across the actors.
        box(side*2.13,C===8?.96:2.87,0,.14,1.91,2.58,plaster,g)
      }else{
      box(side*2.13,1.92,0,.14,3.84,2.58,plaster,g)
      for(let j=0;j<2;j++){
        box(side*2.21,1.06+j*1.91,0,.09,1.04,1.02,walnut,g)
        for(const a of [-1,1])for(const b of [-1,1])
          windowPane(box(side*2.26,1.06+j*1.91+a*.228,b*.223,.035,.39,.39,milk,g,0),x,z)
      }
      }
      box(side*1.14,4.47,0,2.69,.19,3.12,slate,g,.035).rotation.z=-side*.51
      for(let j=0;j<8;j++)
        box(side*1.14,4.588,-1.42+j*.405,2.62,.048,.046,0x626274,g,0).rotation.z=-side*.51
      box(side*1.14,4.47,1.56,2.72,.14,.086,lightOak,g).rotation.z=-side*.51
    }
    for(let j=0;j<10;j++)box(0,3.86+j*.122,0,4.28-j*.43,.122,2.61,plaster,g,0)
    box(-1.27,4.92,-.61,.49,1.3,.48,0x975438,g)
    box(-1.27,5.59,-.61,.57,.14,.55,walnut,g)
    box(0,5.14,0,.189,.153,3.23,slate,g)
    if(cut){
      if(!homeInterior())for(let j=1;j<19;j++)box(2.2,j*.193,0,.024,.026,2.56,lightOak,g,0)
      for(const side of [-1,1]){
        box(side*1.087,1.82,1.36,2.24,.165,.14,walnut,g)
        box(side*2.16,1.9,1.33,.117,3.8,.119,lightOak,g)
      }
      for(let j=0;j<3;j++)box(0,.049-j*.018,1.55+j*.19,1.5,.055,.19,lightOak,g)
      if(C!==5&&C!==6)for(let j=0;j<3;j++)box(-.71,.405+j*.105,.51,1.48-j*.28,.11,.42,oak,g)
      if(C!==5&&C!==6)for(const a of [-1,1])box(-.71+a*.51,.261,.51,.096,.39,.39,walnut,g)
      if(C!==8)box(-.38,2.57,-.33,1.58,.171,.79,0x63899e,g,.082)
      if(C!==8)ball(-1.25,2.63,-.31,.234,.152,.405,linen,g)
    }
    for(let j=0;j<3;j++)box(0,j*1.91,0,4.59,.17,2.84,oak,g)
    if(!cut){
      box(0,1.92,1.24,4.32,3.8,.12,plaster,g)
      box(0,.81,1.34,.79,1.62,.1,green,g)
      for(const a of [-1,1])for(const y of [1.08,2.94]){
        box(a*1.29,y,1.32,1.01,1.12,.12,walnut,g)
        windowPane(box(a*1.29,y,1.39,.86,.93,.04,linen,g),x,z)
        box(a*1.29,y,1.43,.064,.95,.05,oak,g)
        box(a*1.29,y,1.43,.88,.055,.05,oak,g)
      }
      return
    }
    // Downstairs, the green sofa. Above it, the cot and its five slats.
    for(let j=0;j<2;j++){
      if((j===0&&(C===5||C===6)) || (j===1&&C===8))continue
      const y=j*1.91
      box(0,y+.099,.19,2.93,.025,1.65,j?0xe7b562:0xad5742,g)
      box(1.33,y+.36,-.37,.71,.63,.67,oak,g)
      cyl(1.33,y+.839,-.37,.086,.38,walnut,g)
      glowMat(cyl(1.33,y+1.1,-.37,.208,.31,milk,g),0xffdb83)
      shine(1.33,y+1.1,-.33,2,.74,g)
      box(-.62,y+1.38,-1.15,.87,.59,.08,walnut,g)
      box(-.62,y+1.38,-1.09,.75,.48,.06,blue,g)
      ball(-.49,y+1.44,-1.05,.11,.11,.02,milk,g)
    }
    if(C!==5&&C!==6){
    box(-.63,.42,-.42,2.29,.61,1.05,green,g,.14)
    box(-.63,.87,-.87,2.29,.75,.29,0x39746a,g,.12)
    box(-1.22,.93,-.52,.56,.53,.21,rust,g,.1).rotation.z=.23
    }
    if(C!==8){
    box(-.54,2.41,-.29,2.07,.28,.99,linen,g)
    for(const a of [-1,1])box(-.54+a*1.02,2.56,-.29,.12,1.21,1.08,oak,g)
    for(let j=0;j<5;j++)box(-1.31+j*.38,2.76,.22,.056,.73,.064,lightOak,g)
    box(-.54,3.11,.22,2.07,.083,.09,oak,g)
    }
    for(let j=0;j<11;j++)box(-2.58,.33,-1.57+.32*j,.067,.66,.16,milk,g)
    box(-2.58,.39,0,.055,.085,3.42,cream,g)
    if(homeInterior()){
      // Reveal the outer storey only after the camera clears the walls.
      const finishes=new Map()
      g.traverse(o=>{
        if(!o.material)return
        if(!finishes.has(o.material)){
          const mat=o.material.clone()
          finishes.set(o.material,{mat,base:mat.opacity})
          mat.transparent=true
          mat.depthWrite=!o.isSprite
        }
        o.material=finishes.get(o.material).mat
        o.castShadow=false
      })
      world.userData.shell={g,finishes}
    }
  }
  for(let j=0;j<Math.floor(w*3);j++){
    const x=(random()-.5)*(w-1), z=back+.3+random()*.55
    if(C===4 && Math.abs(x+6.24)<1.82)continue
    leaf(land,x,.19+.031*sin(j*1.32),z,.24+random()*.26,.25,0x59783e).rotation.y=j*.57
    if(j%2)daisy(land,x,.39,z+.18,j%3?milk:pink,j)
  }
  function border(x,z,count){
    for(let j=0;j<count;j++){
      const a=j*2.4, r=Math.sqrt(j/count)*.71
      leaf(land,x+r*sin(a),.143,z+r*cos(a),.18+.1*random(),.147+random()*.23,j%2?0x819940:0x507846)
      cyl(x+r*sin(a),.334,z+r*cos(a),.01,.185,0x507846,land)
      daisy(land,x+r*sin(a),.424,z+r*cos(a),[0xe48b71,cream,honey][j%3],j)
    }
  }
  if(C===2){
    for(let j=0;j<4;j++)tree(-5.45+j*3.42,-4.6,1.18+j*.09,j)
    border(-5.42,1.78,11)
    for(let j=0;j<15;j++)box(-5.82,.43,-2.51+.31*j,.083,.89,.172,cream,land,.021)
    box(-5.86,.56,-.34,.113,.096,4.58,oak,land)
    lamp(5.93,1.29)
    bench(5.12,-4,.02)
    lamp(-5.17,-2.85)
    seed=saved
    return
  }
  if(C<=4){
    border(-w/2+.81,2.52,10)
    border(w/2-.79,2.6,10)
  }
  cottage(address.x,address.z,1,true)
  gardenCircuit(land)
  border(-2.81,-6.36,12)
  tree(-2.48,-7.18,.92,2)
  border(-3.17,-7.72,8)
  bench(-2.09,-5.24,-.19)
  lamp(-3.51,-4.91)
  border(-1.12,-6.22,7)
  function vehicle(parent,x,z,angle,color,size){
    const car=group(x,.08,z,parent)
    car.rotation.y=angle
    car.scale.setScalar(size)
    box(0,.28,0,.65,.32,1.26,color,car,.11)
    box(0,.5,0,.6,.34,.81,0x92b2b4,car,.11)
    box(0,.656,0,.56,.066,.67,color,car)
    for(const a of [-1,1])for(const b of [-1,1]){
      cyl(.317*a,.139,.4*b,.14,.083,dark,car).rotation.z=pi/2
      ball(a*.2,.29,b*.62,.077,.06,.027,b>0?milk:rust,car)
    }
  }
  // Leave the floor and the blanket chest clear when the cutaway
  // expands to the full room. Keep the same bed beside the garden gate.
  border(-8.08,-4.03,9)
  if(C===3){
    tree(-8.66,-8.35,.74,1)
    tree(.59,-6.4,1.08,2)
    bench(1.26,-7.78,1.32)
    finishWindows()
    seed=saved
    return
  }
  border(8.89,-7.67,9)
  // A continuous path, with its own bank and concentric ripples.
  const curve=new T.CatmullRomCurve3([[1.39,-4.07],[2,-5.4],[6.6,-5],[8.1,-6.7],[6.52,-9.79],[2.09,-9.74],[.36,-8],[1.84,-5.33]].map(([x,z])=>new V(x,.029,z)))
  const verts=[],ids=[]
  for(let j=0;j<=96;j++){
    const p=curve.getPoint(j/96), q=curve.getTangent(j/96)
    for(const sign of [-1,1])verts.push(p.x+.389*sign*q.z,p.y,p.z-.389*sign*q.x)
    const a=j*2
    if(j)ids.push(a-2,a-1,a,a-1,a+1,a)
  }
  const pathGeo=new T.BufferGeometry()
  pathGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  pathGeo.setIndex(ids)
  pathGeo.computeVertexNormals()
  const path=add(land,new T.Mesh(pathGeo,new T.MeshLambertMaterial({color:0xd5ad75,side:T.DoubleSide})))
  path.userData.facet=path.receiveShadow=true
  const pond=group(address.pondX,0,address.pondZ,land)
  pond.name='Pond'
  pond.userData.moving=true
  for(const [y,r,color] of [[.04,1.56,0xaf9d72],[.061,1.44,0x528889],[.078,1.31,0x73abb1]]){
    const pool=cyl(0,y,0,r,.024,color,pond)
    pool.scale.x*=1.52
  }
  for(let i=0;i<3;i++){
    const wave=mesh(pond,geo.ripple??=new T.TorusGeometry(1,.024,4,32),0xb5e4d8,-.5+i*.41,.1,.26*cos(i*4),1,1,1)
    wave.rotation.x=-pi/2
    animateSet(wave,now=>{
      const radius=.247+.131*sin(now*1.26+i*1.8)
      wave.scale.set(1.7*radius,radius,radius)
    })
  }
  for(let j=0;j<22;j++){
    const a=j*2.4
    leaf(pond,2.31*sin(a),.094,1.46*cos(a),.086+.137*random(),.167,j%2?0x887559:0xaaa27e)
  }
  bench(6.39,-5.83,-.13)
  bench(1.26,-7.78,1.32)
  for(const [i,[x,z]] of [[-9.37,-6.15],[-9.26,-4.93],[-.61,-9.54],[2.6,-10.28],[7.99,-9.56],[9.14,-6.16],[9.54,-2.42]].entries())
    tree(x,z,.8+.33*random(),i)
  if(C>=5){
    // A garden walk links the open room to the same park seen on the first lap.
    const paving=night?0x958681:0xd7b890
    function walk(x1,z1,x2,z2,width=.57){
      const count=Math.ceil(Math.hypot(x2-x1,z2-z1)/.439)
      for(let j=0;j<count;j++){
        const p=(j+.5)/count
        box(mix(x1,x2,p),.024,mix(z1,z2,p),width,.043,.394,paving,land,.025).rotation.y=Math.atan2(x2-x1,z2-z1)
      }
    }
    walk(-9.26,-10.26,9.52,-10.26,.65)
    // Retain the bike lane, the white fence and the gate directly below the house.
    for(let i=0;i<22;i++){
      const x=i*.68-7
      if(Math.abs(x-address.x)<1.1)continue
      box(x,.59,-3.067,.115,1.07,.124,linen,land)
      box(x,.714,-3.074,.695,.086,.097,cream,land)
      leaf(land,x,.36,-1.85,.49,.46,0x728747)
      if(i%3===0)daisy(land,x,.715,-1.55,cream,i)
    }
    for(const x of [-3.76,4.286])lamp(x,-1.086)
    for(const x of [-3,0,6])tree(x,-2.45,.83,3)
    for(let j=0;j<10;j++)border(-6.38+j*1.415,2.89,6)
    for(const side of [-1,1])border(side*9.15,2.66,8)
  }
  // Each address is permanent. A timber frame on the next lot becomes a
  // finished home between visits, even if a player resumes at a later chapter.
  const lane=-11.38, asphalt=night?0x3e4653:0x77736d, paving=0xbfb6a6
  const count=[0,0,0,0,0,2,4,9,17][C]
  land.userData.homes=count
  function street(x,z,length,angle){
    const g=group(x,0,z,land)
    g.rotation.y=angle
    // Side streets meet the main carriageway flush at the junction.
    box(0,.026,0,length,.055,1.54,asphalt,g,.012)
    for(const side of [-1,1]){
      const gaps=[]
      if(!angle && C>=6 && (z===lane || side===1)){
        gaps.push(-10.85)
        if(C===8)gaps.push(10.85)
      }
      let left=-length/2
      for(const end of [...gaps,length/2+.99]){
        const right=Math.min(length/2,end-.99)
        if(right>left){
          box((left+right)/2,.039,side*.874,right-left,.077,.224,paving,g,.021)
          box((left+right)/2,.061,side*.762,right-left,.049,.051,linen,g,.01)
        }
        left=end+.99
      }
    }
    const n=Math.floor(length/.82)
    for(let j=0;j<n;j++)box(length*((j+.5)/n-.5),.058,0,.386,.007,.047,cream,g,0)
    return g
  }
  function crossing(x,z,angle){
    const g=group(x,0,z,land)
    g.rotation.y=angle
    for(let j=-3;j<=3;j++)box(.162*j,.067,0,.087,.011,.61,milk,g,0)
  }
  const exit=C>=6?11.84:9.76
  street(0,lane,exit*2,0)
  for(const x of [-8.62,-4.48,.35,4.72,8.42])lamp(x,-10.31)
  const lots=[[-6.24,-13.84],[-1.87,-13.84],[2.56,-13.84],[6.98,-13.84],
    [-13.31,-8.18,1],[-13.31,-3.98,1],[-13.31,.26,1],[13.31,-8.18,-1],[13.31,-3.98,-1],
    [13.31,.26,-1],[-12.6,-20.28],[-8.43,-20.28],[-4.22,-20.28],[0,-20.28],
    [4.22,-20.28],[8.43,-20.28],[12.6,-20.28]]
  if(C===6){
    street(-10.85,-9.025,3.17,pi/2)
    for(let i=0;i<3;i++)box(-11.37+i*.52,.244,-7.47,.27,.45,.27,rust,land)
  }
  if(C>=7)for(const side of [-1,1]){
    const x=side*10.85
    street(x,-4.62,11.98,pi/2)
    cyl(x,.045,1.37,1.27,.053,asphalt,land)
    cyl(x,.091,1.37,.46,.063,cream,land)
    leaf(land,x,.202,1.37,.38,.29,green)
    lamp(x-side*1.02,-7.63)
    lamp(x-side*1.02,-.08)
    crossing(x,-10.11,0)
    if(C===8)street(x,-14.61,4.92,pi/2)
  }
  if(C===8){
    street(0,-17.84,30.4,0)
    for(let j=0;j<9;j++){
      const x=-8.96+j*2.22
      tree(x,-16.04,.61+.17*cos(j),j)
      if(j%2)lamp(x,-16.77)
    }
  }
  for(let i=0;i<Math.min(lots.length,count+1);i++){
    const [x,z,side=0]=lots[i], angle=side*pi/2
    const lot=group(x,0,z,land)
    lot.rotation.y=angle
    const frame=i===count
    const size=.54+.046*sin(i*7.53)
    if(frame){
      box(0,.065,0,2.49,.102,1.55,0xb6a692,lot)
      for(const sign of [-1,1]){
        for(let j=-2;j<=2;j++)box(j*.577,.711,sign*.69,.057,1.28,.069,lightOak,lot)
        box(0,1.34,sign*.69,2.41,.087,.074,oak,lot)
        for(const pitch of [-1,1])
          box(.59*pitch,1.68,sign*.69,1.43,.07,.079,lightOak,lot).rotation.z=-pitch*.54
      }
      for(let j=0;j<4;j++)box(1.55,.095+j*.08,0,.33,.075,1.72,lightOak,lot)
      continue
    }
    cottage(x,z,size,false,i+1,angle)
    box(1.63,.034,.68,.74,.057,1.52,paving,lot,.025)
    box(0,.044,1.08,.424,.058,.86,paving,lot,.022)
    box(-.497,.29,1.349,.055,.56,.062,walnut,lot)
    box(-.497,.58,1.349,.187,.167,.279,i%2?rust:blue,lot,.045)
    for(let j=0;j<8;j++)box(-1.91+j*.159,.224,1.23,.089,.434,.054,cream,lot,.026)
    box(-1.364,.241,1.18,1.208,.063,.054,lightOak,lot)
    for(let j=0;j<3;j++)leaf(lot,-1.54,.178,.87-j*.43,.279,.275,0x59864a)
    if(i%3!==1)vehicle(lot,1.63,.86,0,[rust,green,0xe9cea3,blue][i%4],.74)
  }
  if(C>=6){
    vehicle(land,4.67,lane+.35,pi/2,0xd9b478,.87)
    vehicle(land,-7.16,lane-.36,-pi/2,green,.82)
  }
  if(C>=7)vehicle(land,-10.51,-6.46,0,0xe3b891,.89)
  if(C===8)vehicle(land,10.52,-2.79,pi,rust,.91)
  if(C>=5 && C<8)for(let j=-4;j<=4;j++)tree(j*2.38,back+.77,.64+.18*sin(j),j+4)
  if(C===7)for(const side of [-1,1]){
    tree(12.68*side,-14.03,.93,1)
    tree(11.16*side,-16.02,1.18,2)
    border(10.82*side,-13.29,8)
    bench(11.47*side,-13.82,-side*.49)
  }
  if(C>=6 && C<8)for(let j=0;j<5;j++)tree(-8.7+4.26*j,-15.04,.8+.15*cos(j),j)
  finishWindows()
  seed=saved
}

const schoolPost={x:2,z:-1.04}
function outdoors() {
  landscape()
  avenue()
  // Fallen petals collect in small eddies at the curb, away from the player.
  for (let i=0;i<68;i++) {
    const side=i%2?1:-1
    const cluster=Math.floor(i/7)
    const x=6.41*sin(4.18*cluster)+0.49*sin(9*i)
    const z=0.66+side*(1.164+0.14*cos(i*1.6))
    const leaf=mesh(world,(geo.litter ??= new T.OctahedronGeometry(1,0)),
      (C===3?[0xebaca1,0xffdfce,0xe88392]:[0x9d4224,0xcc7526,0xb58e38])[i%3],
      x,0.058,z,0.032,0.009,0.061)
    leaf.rotation.y=i*3.71
  }
  island(15, 7, true)
  // Only raise the planted beds. The former rectangular lawn covered the gate.
  box(.88,-.152,-2.04,12.48,.26,2.44,0x79934d,world,.13)
  for (let i = -7; i <= 7; i++) {
    if ((C===3 && (i===-3 || i===0)) || (C===4 && [-3,0,6].includes(i)))
      canopy(i + .24*sin(i), -2.45 + .19*cos(i), i===-3 ? .67 : .46+.073*random())
  }
  for (let i = 0; i < 23; i++) shade(7 * sin(i * 93), 2.82 + 0.46 * cos(i * 57), 1.36, 0.851, 0.52, 0.016)
  if (C == 3) {
    box(4, 1.58, -2.2, 5, 3.16, 2, rust)
    box(4, 3.2, -2.2, 5.49, 0.28, 2.55, blue)
    box(4, 0.99, -1.16, 1.36, 2, 0.15, green)
    for (let i of [-1, 1]) {
      box(4 + i * 1.59, 1.67, -1.14, 1.16, 1.61, 0.13, milk)
      box(4 + i * 1.59, 1.67, -1.04, 0.96, 1.39, 0.08, 0x91bdc5)
      box(4 + i * 1.59, 1.67, -0.99, 0.06, 1.5, 0.07, milk)
      // Leave a lane into the doorway on both school mornings.
      const friend = actor(i<0 ? 2.63 : 4.86, i<0 ? -.96 : -.46, 0.66, true, i > 0 ? dark : walnut, i == 1 ? 0x518374 : pink)
      props['friend' + i] = friend.root
      scenery.push((now) => {
        const welcome = K.pos.x > 1 && stage >= 1
        pose(
          friend,
          -0.57 + 0.24 * sin(now * 0.8 + i),
          0,
          0,
          welcome && sin(now * 1.43 + i) > 0.08 ? 1 : 0,
          0,
          0,
          0.12 * sin(now * 1.5),
        )
        settle(friend)
      })
    }
    // Keep the foreground boundary below the goodbye in isometric view.
    // Two short rails run along the flower bed, outside the walking area.
    // Allow the full running stride, including the trailing foot.
    box(schoolPost.x, .86, schoolPost.z, .38, 1.72, .39, oak)
    ball(schoolPost.x, 1.78, schoolPost.z, .24, .24, .24, honey)
    for (const x of [2, 3.38, 4.76]) {
      box(x, 0.265, 2.32, 0.19, 0.53, 0.19, oak)
      box(x, 0.529, 2.32, 0.225, 0.051, 0.225, timber)
      ball(x, 0.6, 2.32, 0.095, 0.088, 0.095, honey)
      if (x < 4) for (const y of [0.16, 0.372])
        box(x + 0.69, y, 2.32, 1.29, 0.082, 0.071, oak)
    }
  } else {
    bike = group(-4, 0, 0.7)
    bike.userData.wheels = []
    lastClick = 0
    const rim = geo.bikeRim ??= new T.TorusGeometry(0.328, 0.014, 6, 40)
    bike.userData.pedals = []
    const crank = (bike.userData.crank = group(0.088, 0.58, 0, bike))
    for (let i of [1, -1]) {
      rod(crank, [0, 0, i * 0.112], [i * 0.117, 0, i * 0.112], 0.019, blue)
      bike.userData.pedals.push(box(i * 0.117, 0, i * 0.112, 0.145, 0.025, 0.107, walnut, crank))
    }
    for (let i of [-1, 1]) {
      let wheel = add(
        bike,
        new T.Mesh(
          geo.bikeTyre ??= new T.TorusGeometry(0.375, 0.057, 10, 40),
          (mats[dark] ??= new T.MeshStandardMaterial({ color: dark })),
        ),
        i * 0.58,
        0.47,
        0,
      )
      bike.userData.wheels.push(wheel)
      mesh(wheel,rim,0xd6aa69,0,0,0,1,1,1)
      box(0,0.222,0,0.046,0.096,0.038,honey,wheel,0.014)
      box(0,-0.222,0,0.046,0.096,0.038,honey,wheel,0.014)
      for (let j = 0; j < 6; j++) box(0, 0, 0, 0.72, 0.016, 0.017, milk, wheel, 0).rotation.z = (j * pi) / 6
      rod(bike, [i * 0.58, 0.47, 0], [0, 0.51, 0], 0.05, rust)
      rod(bike, [i * 0.58, 0.47, 0], [0, 0.89, 0], 0.048, rust)
    }
    rod(bike,[0.58,0.47,0],[0.49,1.26,0],0.04,blue)
    rod(bike,[0.49,1.26,0],[0.391,1.26,0],0.032,blue)
    rod(bike,[0.391,1.26,-0.286],[0.391,1.26,0.286],0.032,blue)
    rod(bike,[0,0.89,0],[0.506,1.045,0],0.042,rust)
    rod(bike,[0,0.91,0],[0.088,0.58,0],0.036,blue)
    box(0,0.91,0,0.37,0.12,0.26,dark,bike,0.055)
    for (const i of [-1,1]) {
      rod(bike,[0.391,1.26,0.152*i],[0.391,1.26,0.286*i],0.041,walnut)
      ball(0.391,1.26,0.288*i,0.044,0.044,0.014,honey,bike)
      ball(0.58*i,0.47,0.034,0.072,0.072,0.045,honey,bike)
    }
    const bell = group(.405,1.305,.113,bike)
    ball(0,.014,0,.057,.053,.057,honey,bell)
    const striker = group(0,0,.04,bell)
    rod(striker,[0,0,0],[.006,.017,.062],.009,walnut)
    ball(.006,.018,.062,.016,.015,.016,cream,striker)
    const flash = shine(.018,.058,.016,.39,0,bell)
    animateSet(bell, now=>{
      const hit = visitName()==='chime' ? props.ring || 0 : 0
      striker.rotation.x = -.92*hit
      bell.rotation.z = $('still').checked || reducedMotion.matches ? 0 : hit*.18*sin(now*44)
      flash.material.opacity = $('soft').checked || reducedMotion.matches ? 0 : .87*hit
    })
    // Faded ribbons on the grip ends stream behind the front wheel.
    for (const side of [-1,1]) {
      const knot = group(.391,1.26,.303*side,bike)
      const tails = [rust,honey,cream].map((color,j)=>{
        const strand = movable(group(0,0,.014*j*side,knot))
        box(0,-.108-.019*j,0,.024,.224+.038*j,.012,color,strand)
        return strand
      })
      let last = bike.position.clone()
      animateSet(knot, now=>{
        const speed = dt>0 ? cl(last.distanceTo(bike.position)/(dt*2.8)) : 0
        last.copy(bike.position)
        const air = follow(knot.userData,'air',speed,5)
        tails.forEach((tail,j)=>{
          tail.rotation.x = -.23*side*(1+j*.4)
          tail.rotation.z = -.14*j - ($('still').checked || reducedMotion.matches ? 0 :
            1.02*air+(.09+.13*air)*sin(6*now+j+side)+.22*(visitName()==='chime'?props.ring||0:0))
        })
      })
    }
    cyl(0.405,1.286,0.113,0.056,0.025,walnut,bike)
    box(-0.178,0.904,0,0.032,0.073,0.151,0xde5841,bike,0.014)
    box(0.677, 1.076, 0, 0.293, 0.249, 0.41, timber, bike, 0.065)
    for (let j = 0; j < 3; j++) box(0.677, 1.029 + 0.067 * j, 0, 0.31, 0.028, 0.43, lightOak, bike)
    for (let j = 0; j < 7; j++)
      ball(
        0.72 + 0.068 * sin(j * 7),
        1.223 + 0.061 * cos(j),
        0.14 * sin(j * 2),
        0.069,
        0.068,
        0.073,
        j % 2 ? cream : honey,
        bike,
      )
    // Contact shadows stay flat on the road when the bike banks.
    bike.userData.contact = group(-4,0,0.7)
    shade(0,0,2.21,0.533,0.59,0.057,bike.userData.contact)
    for (const x of [-0.58,0.58]) shade(x,0,0.54,0.21,0.8,0.061,bike.userData.contact)
  }
}
let audio,
  master,
  beat,
  next,
  dt,
  old = 0
import script from './candle.json'
import bank from './sounds.json'
let voice,
  duck,
  speaking,
  speechLevel,
  room,
  music,
  musicStarted = false,
  pendingLine,
  beatGlow = 0,
  lastClick = 0
const heard = new Set(),
  clips = {},
  loads = {}
function unlock() {
  if (!audio) {
    try{audio = new AudioContext()}catch{
      graphicsNotice('The browser could not start audio. Allow audio playback and reload, or open the game in another browser.')
      return
    }
    master = audio.createGain()
    duck = audio.createGain()
    voice = audio.createGain()
    bindSound()
    volume()
    for (const id of Object.keys(bank)) {
      const bytes = Uint8Array.from(atob(bank[id]), (c) => c.charCodeAt(0))
      loads[id] = audio
        .decodeAudioData(bytes.buffer)
        .then((buffer) => (clips[id] = buffer))
        .catch(() => null)
    }
  }
  audio.resume().catch(() => {})
}
// Place diegetic sounds in the same stereo field as the miniature. Narration stays centred.
const soundStage = new Map()
function placeSound(source, target, position) {
  if (!position || !audio.createStereoPanner) return source.connect(target)
  const projected = position.clone().project(cam)
  const pan = audio.createStereoPanner()
  pan.pan.value = Number.isFinite(projected.x) ? T.MathUtils.clamp(projected.x * 0.86,-0.84,0.84) : 0
  source.connect(pan).connect(target)
  return pan
}
function soundPoint(id) {
  if (id === 'hinge') return new V(3,1,-2.6)
  if (id === 'kettle' || id === 'creak') return new V(-1.7,0.8,-1.3)
  if (id === 'bird') return new V(-3.8,2,-1.7)
  if (id === 'wheel') return props.train?.position
  if (id === 'rollBall') return marble?.position
  if (id === 'crayon') return crayon?.position
  if (['laugh','giggle','bikeBell','bicycle'].includes(id)) return K?.pos
  if (['paper','cloth','clack'].includes(id)) return P?.pos
}
function here(id, gain = 0.18, rate = 1, loop = false, at = soundPoint(id)) {
  if (!clips[id] || !audio) return
  const o = audio.createBufferSource(),
    env = audio.createGain()
  o.buffer = clips[id]
  o.loop = loop
  o.playbackRate.value = rate
  env.gain.value = gain
  o.connect(env)
  let colour
  if (pieces.includes(id)) {
    // Open the upper register of the recorded ensemble as contact builds.
    colour = audio.createBiquadFilter()
    colour.type = 'highshelf'
    colour.frequency.value = 1950
    colour.gain.value = -4
    env.connect(colour).connect(master)
  } else {
    const pan = placeSound(env,master,at)
    if (at && pan?.pan) {
      soundStage.set(o,{pan,at})
      o.onended = () => soundStage.delete(o)
    }
  }
  if (loop) {
    env.gain.setValueAtTime(0, audio.currentTime)
    env.gain.linearRampToValueAtTime(gain, audio.currentTime + 0.7)
  }
  o.start()
  return {
    shape(amount) {
      if (!colour) return
      colour.gain.setTargetAtTime(-4 + amount * 5.5, audio.currentTime, 0.21)
      env.gain.setTargetAtTime(gain * (0.81 + 0.26 * amount), audio.currentTime, 0.26)
    },
    fade(seconds) {
      const now = audio.currentTime
      env.gain.cancelScheduledValues(now)
      env.gain.setTargetAtTime(0, now, seconds / 5)
      o.stop(now + seconds)
    },
  }
}
function hush() {
  pendingLine = null
  if (speaking) {
    // Explicit skip, mute, restart or exit.
    const now = audio.currentTime
    speechLevel.gain.cancelScheduledValues(now)
    speechLevel.gain.setTargetAtTime(0, now, 0.012)
    speaking.stop(now + 0.06)
    speaking = null
  }
  $('words').textContent = ''
  if (duck) duck.gain.setTargetAtTime(1, audio.currentTime, 0.16)
}
// Leave the teenager's answer, the goodbye and the recognition at
// the cot to the actors. Keep the fuller reading available in Settings.
const extraLines = new Set(['noHurry','bear','door','last'])
function narrationEnabled(){
  return $('narrate').checked && (+$('vol').value * +$('speech').value > 0 || $('subtitles').checked)
}
function say(id, force = false) {
  if (extraLines.has(id) && !$('extras').checked) return
  if (!audio || !narrationEnabled() || (!force && heard.has(id))) return
  if (!force && (speaking || pendingLine)) return
  if (force) hush()
  pendingLine = id
  loads[id].then((buffer) => {
    if (pendingLine !== id) return
    pendingLine = null
    if (!buffer || !$('narrate').checked) return
    if (mode === 'game' && C === 7) return
    const src = audio.createBufferSource()
    src.buffer = buffer
    speechLevel = audio.createGain()
    // Retain the recorded pauses, easing the opening breath and tail into the room.
    if (mode === 'story' || mode === 'menu') src.wick = wickVoice(buffer)
    const startAt = audio.currentTime
    src.voiceStart = startAt
    const length = buffer.duration
    speechLevel.gain.setValueAtTime(0,startAt)
    speechLevel.gain.linearRampToValueAtTime(1,startAt + Math.min(0.018,length*0.1))
    speechLevel.gain.setValueAtTime(1,startAt + length - Math.min(.012,length*.07))
    speechLevel.gain.linearRampToValueAtTime(0,startAt + length)
    src.connect(speechLevel).connect(voice)
    speaking = src
    src.lineId = id
    duck.gain.setTargetAtTime(0.32, audio.currentTime, 0.075)
    if ($('subtitles').checked) $('words').textContent = script[id]
    src.onended = () => {
      if (speaking === src) {
        speaking = null
        $('words').textContent = ''
        duck.gain.setTargetAtTime(1, audio.currentTime, 0.22)
      }
    }
    src.start()
    heard.add(id)
  })
}
// Sustain the resonant tails of the ElevenLabs keys as a soft string-like section.
// Crossfade over whole periods so neither the piano attack nor a loop click repeats.
const resonance = new Map(), swells = new Set()
function sustainBuffer(key, base) {
  if (resonance.has(key)) return resonance.get(key)
  const source = clips[key]
  const hz = source.sampleRate
  const raw = source.getChannelData(0)
  const start = Math.floor(hz * 0.088)
  const size = Math.round(hz * Math.round(base * 0.33) / base)
  const loop = audio.createBuffer(1, size, hz)
  const data = loop.getChannelData(0)
  for (let i=0;i<size;i++) {
    const weight = ease(i / (size * 0.44))
    data[i] = mix(raw[start+size+i],raw[start+i],weight)
  }
  resonance.set(key,loop)
  return loop
}
function ensemble(root, duration, amount) {
  if (!audio || !clips.low || !clips.mid || amount < 0.18 || speaking || swells.size >= 6) return
  const now = audio.currentTime
  for (const [key,base,interval,pan] of [['low',130.75,0,-0.42],['mid',261.9,0,0.18],['mid',261.9,7,0.52]]) {
    const src = audio.createBufferSource()
    src.buffer = sustainBuffer(key,base)
    src.loop = true
    src.playbackRate.value = 2 ** ((root + interval) / 12)
    src.detune.value = pan * 7
    const env = audio.createGain()
    env.gain.value = 0
    env.gain.setValueAtTime(0,now)
    env.gain.linearRampToValueAtTime((interval ? 0.047 : 0.077) * amount,now+duration*0.35)
    env.gain.linearRampToValueAtTime(0,now+duration)
    src.connect(env)
    if (audio.createStereoPanner) {
      const seat = audio.createStereoPanner()
      seat.pan.value = pan
      env.connect(seat).connect(master)
    } else env.connect(master)
    swells.add(env)
    src.onended = () => swells.delete(env)
    src.start(now,0.08 + pan*0.12)
    src.stop(now+duration+0.01)
  }
}
function stopSceneAudio() {
  for (const env of swells) {
    env.gain.cancelScheduledValues(audio.currentTime)
    env.gain.setTargetAtTime(0,audio.currentTime,0.07)
  }
  room?.fade(0.42)
  music?.fade(0.68)
  room = music = null
  musicStarted = false
}
function ambience() {
  stopSceneAudio()
  if (mode !== 'game' || C >= 7 || !C) return
  const outdoor = C === 3 || C === 4
  const id = C === 5 ? 'rain' : outdoor ? 'park' : 'room'
  const chapter = C
  // A resume from the title may arrive before a longer loop has decoded.
  loads[id]?.then(() => {
    if (C === chapter && mode === 'game' && !room && !fade)
      room = here(id, C === 5 ? 0.24 : outdoor ? 0.135 : 0.081, 1, true)
  })
}
function pulseBeat() {
  if (!held || C >= 7 || fade) return
  beatGlow = 1
  here('beat', 0.102)
  try {
    const motor = navigator.getGamepads?.()?.[0]?.vibrationActuator
    motor
      ?.playEffect('dual-rumble', { duration: 94, weakMagnitude: 0.09, strongMagnitude: 0.11 })
      .catch(() => {})
  } catch {}
}
// Actual fundamentals of the isolated ElevenLabs keys. Keep the player's
// five-star phrase in tune through its octave changes later in the story.
const keysByPitch = [
  ['low', 130.75],
  ['mid', 261.9],
  ['high', 1047.5],
]
function playKey(id, rate, seconds, gain) {
  if (!clips[id]) return
  const src = audio.createBufferSource(),
    env = audio.createGain(),
    now = audio.currentTime
  src.buffer = clips[id]
  src.playbackRate.value = rate
  env.gain.value = gain
  env.gain.setTargetAtTime(0, now + seconds * 0.36, seconds * 0.13)
  src.connect(env)
  const pan = audio.createStereoPanner?.()
  if (pan) {
    pan.pan.value = id === 'low' ? -0.21 : id === 'mid' ? -0.05 : 0.22
    env.connect(pan).connect(master)
  } else env.connect(master)
  src.start()
  src.stop(now + seconds + 0.1)
}
function piano(f, d, amp) {
  const [key, base] = keysByPitch.reduce((a, b) =>
    Math.abs(Math.log(f / a[1])) < Math.abs(Math.log(f / b[1])) ? a : b,
  )
  playKey(key, f / base, d, amp * 2.65)
}
function chime(f, d, gain) {
  playKey('bells', f / 1762, d, gain * 1.85)
}
function quietMenu() {
  if (mode !== 'menu' || panel.open || album.open) return
  unlock()
  if (!save.done && !save.chapter && !save.nursery && !heard.has('idle')) say('idle')
}
document.addEventListener(
  'pointerdown',
  (e) => {
    if (mode === 'menu' && e.target !== play && e.target !== art) unlock()
  },
  { once: true },
)
document.addEventListener('keydown', (e) => {
  if (e.code === 'Tab') quietMenu()
})
// Some browsers grant sound on return visits before the first click.
setTimeout(() => {
  if (
    mode === 'menu' &&
    !save.done &&
    !panel.open &&
    navigator.getAutoplayPolicy?.('audiocontext') === 'allowed'
  )
    quietMenu()
}, 4600)
for (const dialog of [panel, $('album')]) {
  dialog.addEventListener('close', () => {
    if (!panel.open && !album.open && !document.hidden) audio?.resume().catch(() => {})
    if (!panel.open && !album.open && mode === 'menu') quietMenu()
  })
}

function volume() {
  if (voice) {
    voice.gain.value = ($('vol').value * $('speech').value) / 10000
    if (!narrationEnabled()) hush()
    $('words').textContent = $('subtitles').checked && speaking?.lineId ? script[speaking.lineId] : ''
  }
  if (master) master.gain.value = $('vol').value / 100
  $('sound').setAttribute('aria-label',+$('vol').value?'Mute sound':'Unmute sound')
  $('waves').style.opacity = +$('vol').value ? 1 : 0
}
const captions = [
  'A little light',
  'Back to you',
  'Our masterpiece',
  'The long way round',
  'Two wheels',
  'On the sofa',
  'One last box',
  'In good hands',
]
// Let the nursery's five notes follow this particular family into the last room.
let bells = [],
  melodyStep = -1
const pentatonic = [0, 4, 7, 9, 14],
  phrase = [0, 1, 2, 4, 3, 2, 1, 0]
function sparkleWindow() {
  // Star centres in the four clear panes, behind the wooden cross bars.
  const mount = group(-0.035, 2.101, -1.828)
  for (const [x, y] of [
    [-0.418, 0.361],
    [-0.349, -0.224],
    [-0.184, 0.233],
    [0.116, 0.271],
    [0.332, -0.195],
  ]) {
    const star = group(x, y, 0, mount)
    let shinePoint = shine(0, 0, 0, 0.27, 0.1, star)
    let gold = glowMat(ball(0, 0, 0, 0.018, 0.018, 0.016, cream, star), 0xffdf9c)
    bells.push({ star, shinePoint, gold, life: 0 })
  }
}
function inSong(){return !C && stage===2 && visit.stage===2 && !visitName() && bells.length===5}
function songNote(i){return save.inherited?.song?.[i] ?? phrase[i]}
function windowPoint(i){
  const point=bells[i].star.getWorldPosition(new V()).project(cam)
  return {x:W*(1+point.x)/2,y:H*(1-point.y)/2}
}
function readyStars(){
  return $('still').checked || reducedMotion.matches || u>=2.65
}
function nearestStar(point) {
  let best=T.MathUtils.clamp(Math.min(W,H)*.072,22,42), over=-1
  for(let i=0;i<bells.length;i++){
    const pt=windowPoint(i)
    const d=Math.hypot(pt.x-point.x,pt.y-point.y)
    if(d<best){best=d;over=i}
  }
  return over
}
// Pick the pane against the displayed camera at event time. A fast
// brush may enter and leave a pane before the next animation frame.
function queueNote(note,stamp) {
  const taps=props.starTaps ??= []
  if (taps.length<8) taps.push({note,stamp})
}
function lullaby() {
  let n = -1
  if (inSong()) {
    n=Math.min(7,Math.floor(progress*8))
    const taps=props.starTaps
    const tap=taps?.shift()
    // On the keyboard or pad each deliberate press plays one beat. A
    // sustained hold still plays the rest for anyone who needs assistance.
    const tapped=tap?.note==='beat' ? songNote(Math.min(7,n+Number(props.struck===n))) : tap?.note
    const over=tapped ?? (held && pointer ? nearestStar(pointer) : -1)
    // The next note may arrive before this one's ring has finished.
    // Advance only for a deliberate hit on the neighbouring note. A
    // stationary fingertip must not re-trigger a repeated family note.
    if(props.struck===n && n<7 && over===songNote(n+1) && (tap || over!==songNote(n))){
      n++
      progress=n/8
    }
    const target=songNote(n)
    let pick=over!==-1 ? over : target
    if(over===-1 && held && !pointer && Math.abs(axisInput())>.25){
      pick=T.MathUtils.clamp(target+Math.sign(axisInput()),0,4)
    }
    // Keep the player's variations. A fingertip resting on the last
    // note cannot accidentally overwrite the next note in the melody.
    const crossed=over!==-1 && (tap || (over!==props.lastStar && time-motion.noteAt>.16))
    const replay=tap && props.playedAt!=null && tap.stamp-props.playedAt<80 &&
      props.lastStar===over && melodyStep===n
    if((held || over!==-1) && n>=2)say('stars')
    if(!replay && (held || over!==-1) && (n!==melodyStep || crossed)){
      if(!crossed && over!==-1)pick=target
      if(tap)props.playedAt=tap.stamp
      save.song[n]=pick
      if(props.struck===n && tap)persist()
      melodyStep=n
      bells[pick].life=1
      motion.noteAt=time
      piano(523.25*2**(pentatonic[pick]/12),3.5,.081)
    }
    if(over===-1 || crossed)props.lastStar=over
    if(over===target && props.struck!==n && crossed){
      props.struck=n
      bells[target].life=1
      bells[target].answered=time
      if(save.nursery==='window'){
        if(n===7) nurseryMark('settle')
        else {
          save.windowBeat=n+1
          persist()
        }
      }
    }
  } else if ((C === 5 && stage === 3) || (C === 8 && t >= familyAt)) {
    n = Math.floor((C === 8 ? t - familyAt : u) / 0.861)
    if (n !== melodyStep && n < 8) {
      let key = save.song?.[n] ?? phrase[n]
      melodyStep = n
      if (C === 8 && bells[key]) bells[key].life = 1
      piano((C === 8 ? 523.25 : 261.63) * 2 ** (pentatonic[key] / 12), 4.17, 0.095)
    }
  }
  if (C === 0 || C === 8) {
    bells.forEach(({ star, shinePoint, gold, life }, i) => {
      let k = stage === 2 ? 0.33 + 0.08 * sin(lightTime * 2 + i) : 0.08
      gold.scale.setScalar(0.011 + 0.045 * life + 0.023 * k)
      shinePoint.material.opacity = k + life * 0.62
      shinePoint.scale.setScalar(0.14 + 0.26 * life)
      if(inSong() && readyStars() && $('hints').checked && i===songNote(n)){
        gold.scale.setScalar(.049+.016*life)
        shinePoint.scale.setScalar(.49+.14*life)
        shinePoint.material.opacity=.82
      }
      bells[i].life *= Math.exp(-dt * 2.16)
    })
  }
}
// Keep the original joints as the source of transforms for hand targets,
// blinks and gait. Only the drawing of opaque, shared geometry is batched.
function batchFigure(root) {
  const groups = new Map()
  root.traverseVisible(part => {
    if (!part.isMesh || part.isInstancedMesh || part.material.transparent ||
        part.material !== mats[part.material.color.getHex()] || !part.castShadow || !part.receiveShadow) return
    const geometry = part.geometry
    if (!groups.has(geometry)) groups.set(geometry,[])
    groups.get(geometry).push(part)
  })
  const batches = []
  for (const [geometry,parts] of groups) {
    if (parts.length < 4) continue
    const material = parts[0].material.clone()
    material.color.set(0xffffff)
    const draw = new T.InstancedMesh(geometry,material,parts.length)
    draw.instanceMatrix.setUsage(T.DynamicDrawUsage)
    draw.castShadow = draw.receiveShadow = true
    draw.frustumCulled = false
    for (const part of parts) part.layers.disable(0)
    root.add(draw)
    batches.push({parts,draw})
  }
  const inverse = new T.Matrix4(), matrix = new T.Matrix4()
  root.userData.syncFigure = () => {
    if (!root.visible) return
    root.userData.fit?.()
    root.updateWorldMatrix(true,true)
    inverse.copy(root.matrixWorld).invert()
    for (const {parts,draw} of batches) {
      let count = 0
      for (const part of parts) {
        if (!part.visible) continue
        draw.setMatrixAt(count,matrix.multiplyMatrices(inverse,part.matrixWorld))
        draw.setColorAt(count++,part.material.color)
      }
      draw.count = count
      draw.instanceMatrix.needsUpdate = true
      draw.instanceColor.needsUpdate = true
    }
  }
}
// Static scenery can share a draw call without coupling the character rigs.
// Repack large static batches only after the camera moves. Offscreen trees
// and buildings otherwise submit every triangle in the suburb for a close-up.
function indexScenery(owner,inst,parts){
  const cache=owner.userData.culling??={batches:[],view:new T.Matrix4(),frustum:new T.Frustum(),last:new T.Matrix4()}
  if(!inst.geometry.boundingSphere)inst.geometry.computeBoundingSphere()
  inst.computeBoundingSphere()
  const bounds=parts.map(o=>inst.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld))
  cache.batches.push({inst,bounds,matrices:inst.instanceMatrix.array.slice(),colors:inst.instanceColor.array.slice()})
}
function cullScenery(){
  const c=world.userData.district?.userData.culling
  if(!c)return
  c.view.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  if(c.view.elements.every((n,i)=>Math.abs(n-c.last.elements[i])<.0001))return
  c.last.copy(c.view)
  c.frustum.setFromProjectionMatrix(c.view)
  for(const plane of c.frustum.planes)plane.constant+=R.shadowMap.enabled?3.5:.6
  for(const batch of c.batches){
    const {inst,bounds,matrices,colors}=batch
    let count=0,changed=false
    const indices=batch.indices??=new Int32Array(bounds.length).fill(-1)
    for(let i=0;i<bounds.length;i++){
      if(!c.frustum.intersectsSphere(bounds[i]))continue
      if(indices[count]!==i){
        indices[count]=i
        for(let k=0;k<16;k++)inst.instanceMatrix.array[count*16+k]=matrices[i*16+k]
        for(let k=0;k<3;k++)inst.instanceColor.array[count*3+k]=colors[i*3+k]
        changed=true
      }
      count++
    }
    inst.count=count
    if(changed)inst.instanceMatrix.needsUpdate=inst.instanceColor.needsUpdate=true
  }
}
function batchRoom() {
  if (C === 0 || C === 8) {
    batchFigure(hero)
    batchFigure(infant.parent)
  } else {
    batchFigure(P.root)
    batchFigure(K.root)
    if (partner) batchFigure(partner.root)
  }
  let exclude = new Set([
    P?.root,
    K?.root,
    partner?.root,
    bike,
    marble,
    toy,
    hero,
    grand?.root,
    infant?.parent,
    infant,
    crayon,
    drawPad,
    ...(blocks || []),
    ...weather.map((row) => row[0]),
    ...doorParts.map((row) => row[0]),
    ...Object.values(props).flat(),
  ])
  let bins = new Map()
  world.updateMatrixWorld(true)
  function collect(o, owner = world) {
    if (o.userData.moving) owner = o
    if (exclude.has(o) || !o.visible) return
    if (o.isMesh && o.material === mats[o.material.color.getHex()] && !o.material.transparent) {
      let key = owner.id + ':' + o.geometry.uuid
      if (!bins.has(key)) bins.set(key, { owner, parts: [] })
      bins.get(key).parts.push(o)
    }
    for (const child of o.children) collect(child, owner)
  }
  for (const child of world.children) collect(child)
  for (let { owner, parts } of bins.values()) {
    if (parts.length < 5) continue
    const inverse = owner.matrixWorld.clone().invert()
    let mat = parts[0].material.clone()
    mat.color.set(0xffffff)
    let inst = new T.InstancedMesh(parts[0].geometry, mat, parts.length)
    inst.receiveShadow = inst.castShadow = true
    parts.forEach((o, i) => {
      inst.setMatrixAt(i, new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld))
      inst.setColorAt(i, o.material.color)
      o.removeFromParent()
    })
    owner.add(inst)
    if(owner.name==='Neighbourhood' && parts.length>32)indexScenery(owner,inst,parts)
  }
}

let freshSketch,
  photosInRun = [],
  moments = [],
  shot = -1,
  album = $('album'),
  choice = 0,
  drawPad,
  ink,
  crayon,
  toy,
  marble,
  weather = [],
  lightTrails = [],
  page = null,
  marked = false,
  moveTarget = null,
  pan = 0,
  axis = [0, 0],
  pointer = null,
  pointerSpeed = 0,
  previous,
  role,
  childhood,
  activeTime = 0
try {
  const savedPhotos=JSON.parse(localStorage.worldPhotos || '[]')
  if(Array.isArray(savedPhotos))moments=savedPhotos.slice(0,8).map(x=>
    typeof x==='string' && x.startsWith('data:image/jpeg;base64,') ? x : null)
} catch {storageWarning(noStorage)}
function remember(i) {
  if (!marked && mode === 'game') {
    marked = true
    shot = i
  }
}
function photograph() {
  if (shot < 0) return
  let i = shot
  shot = -1
  let sheet = document.createElement('canvas'),
    c = sheet.getContext('2d'),
    src = R.domElement
  sheet.width = 800
  sheet.height = 500
  let sw = Math.min(src.width, src.height * 1.6),
    sh = Math.min(src.height, src.width / 1.6)
  if (portrait) {
    sheet.width = 480
    sheet.height = 690
    sw = Math.min(src.width, (src.height * 480) / 690)
    sh = Math.min(src.height, (src.width * 690) / 480)
  }
  c.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, sheet.width, sheet.height)
  photosInRun[i] = sheet
  moments[i] = sheet.toDataURL('image/jpeg', 0.88)
  try {
    localStorage.worldPhotos = JSON.stringify(moments)
  } catch {storageWarning('The browser could not store your latest photo. Save the album before leaving.')}
}
function damagedPhoto(i, url) {
  if (!url || moments[i] !== url) return
  moments[i] = null
  $('photoWarning').hidden = false
  if (album.open) showAlbum(moments[page] ? page : undefined)
}
function showAlbum(i = moments.findLastIndex(Boolean)) {
  if (!album.open) audio?.suspend().catch(() => {})
  cancelInput()
  page = i
  $('spread').innerHTML = ''
  if (i < 0) {
    $('spread').innerHTML = '<p>As you play, photographs of your time together will appear here.</p>'
  } else {
    let img = new Image()
    const url = moments[i]
    img.onerror = () => damagedPhoto(i, url)
    img.src = url
    img.alt = captions[i]
    $('spread').append(img)
  }
  $('caption').textContent = i < 0 ? 'Family album' : captions[i]
  $('strip').innerHTML = ''
  moments.forEach((url, j) => {
    if (!url) return
    let b = document.createElement('button')
    b.style.backgroundImage = 'url(' + url + ')'
    b.ariaLabel = captions[j]
    b.className = i === j ? 'selected' : ''
    b.setAttribute('aria-pressed',String(i===j))
    b.onclick = () => showAlbum(j)
    $('strip').append(b)
  })
  $('picture').hidden = i < 0
  $('picture').href = moments[i] || ''
  $('picture').download = 'Their Whole World - ' + captions[i] + '.jpg'
  $('booklet').hidden = i < 0
  $('revisit').hidden = i < 0 || !save.completed || mode !== 'menu'
  if (!album.open) album.showModal()
  else $('strip').querySelector('.selected')?.focus()
}
$('revisit').onclick = () => {
  if (page < 0 || mode !== 'menu') return
  delete save.nursery
  save.chapter = page
  save.done = false
  persist()
  album.close()
  if (panel.open) panel.close()
  start()
}
$('booklet').onclick = async () => {
  const photos = moments.map((url, j) => ({ url, j })).filter((s) => s.url)
  const c = document.createElement('canvas'),
    ctx = c.getContext('2d')
  const decoded = await Promise.all(
    photos.map(async (item) => {
      let img = new Image()
      img.src = item.url
      try {
        await img.decode()
        return img
      } catch {
        damagedPhoto(item.j, item.url)
        return null
      }
    }),
  )
  const items = photos.filter((_, i) => decoded[i])
  const images = decoded.filter(Boolean)
  if (!images.length) return
  const columns = images.length === 1 ? 1 : 2,
    rows = Math.ceil(images.length / columns)
  const upright = images.every((img) => img.width < img.height)
  const w = upright ? 515 : 826,
    h = upright ? 740 : 516,
    spacing = w + 140,
    high = h + 172
  c.width = columns * spacing + 128
  c.height = rows * high + 254
  ctx.fillStyle = '#1f1c2a'
  ctx.fillRect(0, 0, c.width, c.height)
  lightwash(ctx, c.width * 0.5, c.height * 0.48, c.width * 0.73, c.height * 0.72, '#6c4433', '#211b2900')
  ctx.fillStyle = '#ffe7bb'
  ctx.textAlign = 'center'
  ctx.font = Math.min(120, c.width * 0.108) + 'px Book, serif'
  ctx.fillText('Their Whole World', c.width / 2, 154)
  ctx.strokeStyle = '#9c7751'
  ctx.lineWidth = 2
  ctx.strokeRect(35, 35, c.width - 70, c.height - 70)
  ctx.font = '43px Book, serif'
  for (let [n, { j }] of items.entries()) {
    let img = images[n]
    let x = n === items.length - 1 && items.length % 2 ? c.width / 2 : 64 + spacing * (0.5 + (n % columns)),
      y = 237 + Math.floor(n / columns) * high + h * 0.5
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(0.018 * sin(j * 8 + 1))
    ctx.fillStyle = '#ffebcc'
    ctx.fillRect(-w / 2 - 15, -h / 2 - 15, w + 30, h + 94)
    ctx.fillStyle = '#201e2a'
    ctx.fillRect(-w / 2, -h / 2, w, h)
    let scale = Math.min(w / img.width, h / img.height)
    ctx.drawImage(
      img,
      (-img.width * scale) / 2,
      (-img.height * scale) / 2,
      img.width * scale,
      img.height * scale,
    )
    ctx.fillStyle = '#50342b'
    ctx.fillText(captions[j], 0, h * 0.5 + 51)
    ctx.restore()
  }
  c.toBlob(
    (blob) => {
      if (!blob) return
      let link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'Their Whole World - Family album.jpg'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 60000)
    },
    'image/jpeg',
    0.94,
  )
}
$('photos').onclick = () => showAlbum()
$('collection').onclick = () => showAlbum()
$('closeAlbum').onclick = () => album.close()
function browse(sign) {
  if (page < 0) return
  let j = page
  do {
    j = (j + sign + 8) % 8
  } while (!moments[j])
  showAlbum(j)
}
$('spread').onclick = () => browse(1)
function pause() {
  if (panel.open || album.open || mode === 'out') return
  cancelInput()
  $('leave').hidden = mode === 'menu'
  $('back').innerText = mode === 'menu' ? 'Back' : 'Resume'
  $('role').disabled = mode === 'game' && C >= 7
  $('firstParent').disabled = mode!=='menu' || !!save.chapter || !!save.nursery || !!save.generation || !!save.done
  $('confirm').hidden = true
  $('restart').hidden = false
  buttonDown = false
  audio?.suspend().catch(() => {})
  // Native dialogs restore the opener synchronously. Space must return to gameplay.
  if (document.activeElement === $('pause') || document.activeElement === $('skip')) document.activeElement.blur()
  $('settingsTitle').textContent = mode === 'menu' ? 'Settings' : 'Paused'
  panel.showModal()
  $('options').scrollTop=0
}
$('leave').onclick = () => {
  panel.close()
  mode = 'menu'
  title()
}
$('again').onclick = () => {
  save.chapter = 0
  save.done = false
  save.measured = false
  save.parentRole = null
  save.generation = 0
  delete save.nursery
  save.song = []
  save.inherited = null
  save.keepsake = null
  save.colors = null
  save.sketch = null
  persist()
  panel.close()
  mode = 'menu'
  title()
}
$('cancel').onclick = () => {
  $('confirm').hidden = true
  $('restart').hidden = false
  $('restart').focus()
}
$('pause').onclick = pause
function menuControls() {
  const hide = mode !== 'story' && (mode !== 'game' || t < (C ? 2 : 8) || fade > 0 || C === 8)
  if ($('pause').hidden !== hide) $('pause').hidden = hide
}
function paperArt() {
  ink = paint(480, 320, (c, w, h) => {
    c.fillStyle = '#fff0c9'
    c.fillRect(0, 0, w, h)
    noise(c, w, h, 11)
  })
  drawPad = surface(world, 0, 0.053, 1.03, pictureWidth, pictureHeight, ink, 0, 1, true)
  drawPad.rotation.set(-pi / 2, -pi / 2, 0, 'YXZ')
  drawPad.material.side = T.DoubleSide
  drawPad.material.color.multiplyScalar(0.775)
  drawPad.visible = false
  crayon = group(-0.35, 0.214, 1.04)
  cyl(0, 0, 0, 0.033, 0.39, rust, crayon)
  cyl(0, -0.067, 0, 0.034, 0.046, cream, crayon)
  crayon.rotation.z = 0.61
  crayon.visible = false
}
function chalk(pts, color, width = 7) {
  let c = ink.image.getContext('2d')
  c.save()
  c.strokeStyle = color
  c.lineWidth = width
  c.lineJoin = c.lineCap = 'round'
  c.beginPath()
  for (let [x, y] of pts) c.lineTo(x, y)
  c.stroke()
  c.restore()
  ink.needsUpdate = true
}
const crayons = ['#c44f39', '#36796b', '#d8982c']
const strokes = [
  [
    [119, 250],
    [119, 146],
    [219, 66],
    [320, 146],
    [320, 250],
    [119, 250],
  ],
  [
    [94, 160],
    [219, 62],
    [342, 160],
  ],
  [
    [189, 250],
    [189, 185],
    [237, 185],
    [237, 250],
  ],
  [
    [265, 168],
    [296, 168],
    [296, 199],
    [265, 199],
    [265, 168],
  ],
  [
    [38, 263],
    [96, 249],
    [242, 262],
    [389, 245],
    [457, 254],
  ],
  Array.from({ length: 50 }, (_, i) => [387 + 32 * cos((i * pi) / 24), 62 + 32 * sin((i * pi) / 24)]),
]
function drawTogether(q) {
  let p = Math.min(strokes.length - 0.0001, q * strokes.length)
  for (let i = 0; i <= p; i++) {
    let path = strokes[i],
      f = Math.min(1, p - i) * (path.length - 1),
      j = Math.min(path.length - 2, Math.floor(f)),
      a = path[j],
      b = path[j + 1],
      end = [mix(a[0], b[0], f - j), mix(a[1], b[1], f - j)]
    chalk(
      [...path.slice(0, j + 1), end],
      crayons[props.picked ? choice : i === 5 ? 2 : i === 4 ? 1 : (save.colors?.[i % 3] ?? 0)],
    )
    if (i === Math.floor(p))
      crayon.position
        .copy(drawPad.localToWorld(new V(end[0] / 480 - 0.5, 0.5 - end[1] / 320, 0)))
        .add(new V(-0.11, 0.16, 0))
  }
}
function drawFree() {
  if (!pointer || !drawPad.visible || stage !== 5 || !held) return
  let ray = new T.Raycaster()
  ray.setFromCamera(new T.Vector2((pointer.x / W) * 2 - 1, 1 - (pointer.y / H) * 2), cam)
  let hit = ray.intersectObject(drawPad)[0]
  if (!hit) {
    previous = null
    return
  }
  let pt = [hit.uv.x * 480, (1 - hit.uv.y) * 320]
  if (previous && motion.reach > 0.055) {
    chalk([previous, pt], crayons[choice], 6)
    crayon.position.copy(hit.point).add(new V(-0.11, 0.16, 0))
  }
  previous = pt
}
function guideCrayon() {
  const tip = crayon.position
  if (!props.pencil) {
    props.pencil = tip.clone()
    props.pencilLast = tip.clone()
    props.penLift = 0
  }
  const last = props.pencilLast,
    grip = props.pencil
  if (tip.distanceTo(last) > 0.16) props.penLift = 1
  last.copy(tip)
  // Keep the hand on the paper during strokes and lift across gaps.
  const gap = tip.distanceTo(grip)
  grip.lerp(tip, Math.min(response(30), (dt * 2.35) / Math.max(gap, 0.001)))
  props.penLift = Math.max(0, props.penLift - dt * 3.7)
  tip.copy(grip)
  tip.y += 0.108 * sin(pi * props.penLift) ** 2
}
function pictureOn(parent,x,y,z,width,sketch) {
  const tex = ink?.image && sketch === freshSketch
    ? new T.CanvasTexture(ink.image)
    : new T.TextureLoader().load(sketch)
  tex.colorSpace = T.SRGBColorSpace
  return surface(parent,x,y,z,width,width*2/3,tex)
}
function decorate() {
  if (C === 1) {
    marble = group(-0.96, 0.22, 1.09)
    ball(0, 0, 0, 0.193, 0.193, 0.193, rust, marble)
    for (let i of [-1, 1]) cyl(0, i * 0.073, 0, 0.19, 0.041, milk, marble)
  }
  if (C === 2) paperArt()
  if (C === 6) {
    toy = group(-2.57, 0.008, -0.12)
    bear(0, 0, 0, 1, 0.57, toy)
  }
  if (C === 3 || C === 4) {
    for (let i = 0; i < 47; i++) {
      let m = ball(
        0,
        0,
        0,
        0.059,
        0.012,
        0.029,
        (C === 3 ? [0xffc9ae, 0xffddb8, 0xffecdf] : [rust, 0xfb9933, honey])[i % 3],
      )
      weather.push([m, random() * 15, random() * 4, random() * 6])
    }
  }
  if (C === 5) {
    let g = group(-3.78, 1.86, -0.19)
    g.rotation.y = pi / 2
    for (let i = 0; i < 42; i++) {
      let m = box(0, 0, 0.039, 0.008, 0.045 + random() * 0.116, 0.007, 0xa2bed0, g, 0)
      m.rotation.z = -0.155
      weather.push([m, random() * 1.36, random() * 1.51, 0.47 + random()])
    }
  }
  if (C === 6 || C === 5) {
    for (let i = 0; i < 3; i++) blocks[i].material = mats[[rust, green, honey][save.colors?.[i] ?? i]]
  }
  if (C === 6) {
    blocks[0].visible = false
    blocks[1].position.set(-1.92, 0.2, -0.11)
    blocks[2].position.set(-2.815, .2, -.687)
  }
  if (C === 5) {
    K.pos.set(2.95, 0, -2.11)
    K.root.rotation.y = -0.92
  }
}
function seasons() {
  const time = breezeTime
  for (let [m, x, y, z] of weather) {
    if (C === 5) {
      let b = (y + time * z) % 1.49
      m.position.set(x - 0.68 + 0.11 * (0.75 - b), 0.745 - b, 0.028)
    } else {
      let b = (time * (0.36 + 0.1 * sin(x * 5)) + y) % 4.16
      m.scale.y = 0.012 * ease(b * 3)
      m.visible = b > 0.04
      m.position.set(
        x - 7.5 + 0.27 * sin(time * 1.52 + x) + 0.34 * drift(x - 7.5) + 0.38 * b - 0.66,
        4.16 - b,
        z - 3 + 0.211 * cos(time + x),
      )
      m.rotation.set(x + time * 1.8, z + time * 0.5, time + y)
    }
  }
}
function selectObject() {
  if (C === 2 && stage === 5 && pointer) {
    const d = props.palette.map((m) => {
      const v = m.position.clone().project(cam)
      return Math.hypot(pointer.x - ((1 + v.x) * W) / 2, pointer.y - ((1 - v.y) * H) / 2)
    })
    // On narrow screens the finger-sized crayon targets can cover the paper.
    const paper = drawPad.getWorldPosition(new V()).project(cam)
    const center = Math.hypot(pointer.x - ((1 + paper.x) * W) / 2, pointer.y - ((1 - paper.y) * H) / 2)
    if (Math.min(...d) < Math.min(center, Math.max(24, H * 0.055))) {
      choice = d.indexOf(Math.min(...d))
      props.picked = true
      return true
    }
  }
  if (C === 2 && stage < 3 && progress === 0 && !visit.list?.[visit.index]) {
    let i = stage,
      d = Infinity
    for (let j = stage; j < 3; j++) {
      let q = blocks[j].position.clone().project(cam),
        dist = pointer
          ? Math.hypot(pointer.x - ((q.x + 1) * W) / 2, pointer.y - ((1 - q.y) * H) / 2)
          : Math.abs(choice - j + stage)
      if (dist < d) {
        i = j
        d = dist
      }
    }
    if (pointer && d > Math.min(W, H) * 0.155) i = stage
    ;[blocks[stage], blocks[i]] = [blocks[i], blocks[stage]]
    choice = 0
  }
}
function cycle(dir) {
  if (C === 2 && stage < 3 && progress === 0 && !visit.list?.[visit.index]) {
    choice = (choice + dir + 3 - stage) % (3 - stage)
  } else if (C === 2 && stage === 5) {
    choice = (choice + dir + 3) % 3
    props.picked = true
  }
}
let lens = null,
  flashback = [],
  hour = 0
// Each chapter keeps some of the space the player has opened. A quick
// tap should play its gesture without sending the camera out and back.
let openness = 0,
  discovered = 0
function growView() {
  if (C === 8 || (!C && cradleAge < 16)) return
  const bonding = sustaining || release
  if (bonding && held) discovered = Math.max(discovered, warmth)
  // Leave space for the first solo steps, school walk and bicycle ride.
  const solo = (C === 1 || C === 3 || C === 4) && stage === 2
  const keep = (solo ? 0.32 + 0.43 * (1 - ease((u - 2) / 5)) : 0.32) * discovered
  const target = keep + (1 - keep) * warmth * (bonding ? 1 : 0.46 * ease((holdTime - 0.2) / 1.8))
  openness = mix(openness, target, response(target > openness ? 2.2 : 0.64))
}

// The lens stays isometric. Widen toward a composed view of this place,
// with a smaller change when only a phone's width is available.
function openView(goal, size, birth, street) {
  if (C === 8 || reducedMotion.matches || !openness) return size
  // Keep the sheet of paper registered to the pointer during a stroke.
  if (C === 2 && (stage === 4 || stage === 5) && !visitName()) return size
  const span = [7.38, 6.65, 6.78, 6.9, 6.8, 6.36, 6.9, 5.65][C]
  const aspect = W / H
  const wide = span * Math.max(1, 0.94 / aspect)
  const limit = mix(1.37, 1.68, ease((aspect - 0.6) / 0.9))
  const room = Math.max(0, Math.min(wide, size * limit) - size)
  const gain = room * openness
  // Recenter as space opens. Limit any shift to the newly exposed margin
  // so the original subjects and their gesture targets stay in frame.
  const center = street
    ? new V(goal.x + (C === 3 ? 1.6 : 1.05), 0.84, 0.21)
    : birth
      ? new V(0, 0.84, 0)
      : new V(C === 7 ? 0.42 : 0.64, C === 7 ? 1.1 : 0.73, 0)
  const shift = center.sub(goal).multiplyScalar(openness)
  goal.add(shift.clampLength(0, gain * 0.45 * Math.min(1, aspect)))
  return size + gain
}

function cameraBeat(birth, street, fixed) {
  let x = 0,
    z = 0,
    y = 0.92,
    height = 9.84,
    tx = 0,
    tz = 0,
    ty = 1.13,
    tight = 5.71
  let p = P.pos,
    k = K.pos
  let pull = ease((t - 1.61) / 3.72)
  if (birth) {
    x = 0
    z = 0
    y = 0.84
    height = 7.08
    pull = ease((t - 8.4) / 4.31)
    tight = 4.33
    tx = -0.086
    tz = -0.546
    ty = 1.24
    if (C === 8) pull *= 1 - ease((t - 10) / 5)
  } else {
    let spread = Math.hypot(p.x - k.x, p.z - k.z)
    tx = (p.x + k.x) / 2
    tz = (p.z + k.z) / 2
    tight = Math.max(5.41, spread * 0.91 + 2.9)
    if (street) {
      x = fixed ? 0 : tx
      z = 0.422
      height = fixed ? 14 : 7.35
      ty = 1.06
      tight = Math.max(6.14, spread + 0.8)
    } else if (C < 7) x = 0.42
    if(!fixed && !street)height=C===7?7.1:7.55
    if (C === 2) {
      tx = 0.011
      tz = 0.7
      ty = 0.816
      tight = stage >= 4 ? 4.27 : 5.14
    }
    if (C === 1) {
      ty = 0.894
      tight = stage === -3 ? 4.86 : Math.max(tight, 5.22)
    }
    if (C === 5) {
      pull = ease((t - 4.3) / 5.43)
      tight = stage === 3 ? 4.4 : 5.99
    }
    if (C === 6 && (stage === 2 || stage === 3)) tight = 4.24
    if (C === 6 && stage === 4) {
      // Stay at the door through the wave. Follow the parent once the door closes.
      pull = 1
      tight = mix(4.24,5.38,ease(u/4))
      tx = p.x
      tz = mix(p.z,k.z,.42*(1-ease((u-3)/3)))
    }
    if (C === 7) {
      ty = 1.24
      tight = 4.48
      tx = (p.x + partner.pos.x + k.x) / 3
      tz = (p.z + partner.pos.z + k.z) / 3
    }
    if (C === 3 && stage === 4) pull = 0.461
    if (C === 4) {
      const close = visitName() === 'highFive' || visitName() === 'chime'
      if (stage === 2 && !visitName()) {
        const away = ease(u/1.8)
        pull = mix(1,0.715,away)
        tight = mix(4.62,tight,away)
        tx += 0.32*(1-away)
      }
      else if (close || stage < 2 || visitName() === 'steady') {
        tight = close ? 3.78 : 4.62
        tx += close ? 0.04 : 0.32
        ty = close ? 1.19 : 1.01
      }
    }
  }
  if (!birth && hint && !(C === 2 && stage === 5)) tight *= 1 - 0.054 * ease((guideAge - 3) / 5)
  if (C === 6 && stage === 5) {
    tx = p.x
    tz = p.z
    pull = 0.62
    tight = 6.1
  }
  if (C === 2 && visit.list?.[visit.index]) {
    tx = (p.x + k.x) / 2
    tz = (p.z + k.z) / 2
    tight = 6.37
    if (visitName() === 'pin' || visitName() === 'admire') {
      const follow = visitName() === 'admire' ? 1 : ease((visit.age - 5) / 4)
      ty = mix(1, 1.24, follow)
      tx = mix(-0.36, -3, follow)
      tz = mix(1.07, 1.74, follow)
      tight = 5.22
    }
  }
  if (fixed) pull = 0
  if (C === 2 && (stage === 4 || stage === 5) && !fixed) ty = 0.604
  if (C && C !== 8 && !street && stage !== 6) {
    tight = Math.max(tight, Math.hypot(p.x - tx, p.z - tz) * 1.68 + 1.93)
  }
  let size = mix(height, tight, pull),
    wide = birth ? 0.92 : street && fixed ? 1.4 : 1.19
  size = Math.max(size, (mix(height * wide, tight * 0.96, pull) * H) / W)
  let goal = new V(mix(x, tx, pull), mix(y, ty, pull), mix(z, tz, pull))
  if (!birth && !fixed)
    size = Math.max(
      size,
      ...(K.root.visible ? [p,k] : [p]).map((o) => ((Math.abs(o.x - goal.x - o.z + goal.z) * 1.42 + 1.86) * H) / W),
    )
  // A wall keepsake can sit beyond both actors. Frame it before the
  // invitation appears, leaving space for the pulse on portrait screens.
  if (!fixed && (visitName() === 'measure' || visitName() === 'picture')) {
    const diagonal = (o) => (o.x - o.z) * Math.SQRT1_2
    const points = [p, cueAnchor()]
    if (K.root.visible) points.push(k)
    const left = Math.min(...points.map(diagonal)) - 1.22
    const right = Math.max(...points.map(diagonal)) + 1.22
    size = Math.max(size, ((right - left) * H) / W)
    const half = (size * W) / H / 2
    const center = diagonal(goal)
    const slide = (Math.max(right - half, Math.min(left + half, center)) - center) * Math.SQRT1_2
    goal.x += slide
    goal.z -= slide
  }
  if (!fixed) {
    const close = ease(rockingPose())
    const expanded = openView(goal, size, birth, street)
    size = mix(expanded, size * .69, close)
    goal.lerp(new V(.03,1.51,-.64),close)
  }
  // See both ends of the railway in profile, and leave the window in frame.
  const railway = C === 2 && ['train','pushBack'].includes(visitName())
  if (!fixed && !reducedMotion.matches) {
    if (C===5 && visitName()==='rain') {
      const close=ease((visit.age-2.3)/2.97)*(1-ease((visit.age-9.46)/2.81))
      goal.lerp(p.clone().setY(1.38),close)
      size=mix(size,Math.max(2.1,1.64*H/W),close)
    }
    if (railway) {
      const ride = visitName()==='train' ? ease(visit.age/3.8) : 1-ease((visit.age-8)/3)
      goal.lerp(new V(.02,1.04,.33),ride)
      size = mix(size,Math.max(5.85,6.8*H/W),ride)
    }
    if (C === 5 && visitName()==='brew') {
      const pour = ease((visit.age-1.9)/4)*(1-ease((visit.age-9.6)/4.4))
      goal.lerp(new V(-2,1.19,1.73),pour)
      size = mix(size,3.48*Math.max(1,.92*H/W),pour)
    }
  }
  if (!fixed && !reducedMotion.matches && C === 6 && visitName()==='empty') {
    const station = ease((visit.age-1.9)/3.4)*(1-ease((visit.age-7.1)/2.9))
    goal.lerp(new V(2.18,.97,.5),station)
    size = mix(size,Math.max(5.35,4.98*H/W),station)
  }
  // Compose around the family in room units. The town can grow independently
  // of the lens, even when a room uses two units per street unit.
  let vista=0
  if(C>0 && C<7)vista=1-ease((t-2.4)/4.8)
  if(C===5 && visitName()==='rain') vista*=1-ease((visit.age-2.5)/2.65)
  if(C===4 && visitName()==='returnRide')vista=ease(visit.age/5.6)*(1-ease((visit.age-11.6)/6.35))
  if(C===5 && stage===3)vista=ease((u-6)/6.5)
  if(C===6 && stage===6)vista=ease((u-9)/6.4)
  if(C===8){
    vista=ease((t-finalVistaAt)/12)
    if(!fixed && !reducedMotion.matches){
      const family=ease((t-9.75)/5.75)*(1-ease((t-23)/5))
      goal.lerp(new V(.18,1.44,.09),family)
      size=mix(size,Math.max(2.96,2.74*H/W),family)
    }
  }
  if(fixed || reducedMotion.matches)vista=0
  if(vista>0){
    const focus=birth?new V(0,1.13,-.45):p.clone().lerp(k,K.root.visible ? .5 : 0)
    if(!birth)focus.y=1
    const room=[0,6.1,6.55,6.35,6.25,6.7,7.05,0,7.4][C]
    const aspect=W/H
    const radius=birth?0:K.root.visible?Math.hypot(k.x-p.x,k.z-p.z):0
    const fit=Math.max(room,2.8+.54*radius,Math.max(room*.82,radius+2.2)/aspect)
    goal.lerp(focus,vista)
    size=mix(size,fit,vista)
  }
  // Reserve the full neighbourhood for the background of the closing menu.
  const shift = C===8 && mode==='loop' ? (fixed || reducedMotion.matches ? 1 : ease((t-finalMenuAt)/7)) : 0
  if(shift){
    const [width,depth]=reachOfWorld[C]
    const wide=2*Math.max(.51*depth+.26*width+4.3,(width*.92+depth*.51+1.3)*H/W)
    size*=Math.pow(wide/size,shift)
    goal.lerp(townPoint(0,.84,3.5-depth/2),shift*size/wide)
    vista=Math.max(vista,shift)
  }
  const pan = portrait ? 0 : shift * size * 0.184
  goal.x -= pan * 0.707
  goal.z += pan * 0.707
  goal.y += portrait ? shift * 1.31 : 0
  if (portrait && shift) size += shift * 2.65
  else if(shift)size*=1+.32*shift
  if(C===1 && !fixed && !reducedMotion.matches){
    const watch=visitName()==='crawl'?ease((visit.age-6)/2.4)*(1-ease((visit.age-11)/1)):
      visitName()==='returnBall'?ease((visit.age-6)/3):
      visitName()==='stand'?1:
      !visitName()&&stage===0?1-ease(u/2.5):
      !visitName()&&stage===2?ease(u/1.1)*(1-ease((u-5.65)/2.2)):0
    if (visitName()==='surprise') {
      const close=ease(visit.age/1.92)*(1-ease((visit.age-6.34)/2))
      goal.lerp(p.clone().lerp(k,.5).setY(.92),1-close)
      size=mix(Math.max(3.48,2.96*H/W),size,ease((visit.age-6.34)/2))
      goal.lerp(p.clone().lerp(k,portrait?.43:.12).setY(portrait?1.11:1.32),close)
      size=mix(size,Math.max(2.29,2.05*H/W),close)
    }
    const reaction=visitName()==='beckon'?ease(visit.age/1.45):
      visitName()==='nestle'?1-ease((visit.age-7.4)/3.92):
      stage===3 && !visitName()?1:0
    if(reaction){
      goal.lerp(p.clone().lerp(k,.48).setY(.9),reaction)
      size=mix(size,Math.max(2.95,2.42*H/W),reaction)
    }
    const distance=Math.abs(k.x-p.x)+Math.abs(k.z-p.z)
    goal.lerp(p.clone().lerp(k,.6).setY(.86),watch)
    const framing=visitName()==='stand' ? 2.55 : visitName()==='crawl' ? 3.06 : 3.48
    size=mix(size,Math.max(framing,(1.82+.89*distance)*H/W),watch)
  }
  // Hold an uninterrupted two-shot through the handoff and its reaction.
  // Reserve horizontal room for both actors on a phone, including the
  // third person at the bedside. Reframe only after the approach ends.
  if (!fixed && !reducedMotion.matches && C>=4 && C<=7) {
    const name = visitName()
    let detail = 0, span = 3.12, height = 1.17
    if (C===4 && name==='highFive') {
      detail = ease(visit.wait/1.85)*(1-ease((visit.age-6.1)/3.9))
      span = 2.76
    }
    if (C===5) {
      detail = name==='share' ? ease((visit.age-6.55)/3.21)
        : stage===3 ? 1-ease((u-2.6)/3.4)
        : stage>0 || (!stage && visit.stage===0 && visit.index>=2) ? 1 : 0
      height = 1.2
    }
    if (C===6) {
      detail = name==='lastLook' ? ease(visit.age/3.6)
        : stage===4 ? 1-ease(u/3.48)
        : stage===3 || (stage===2 && visit.stage===2 && visit.index>=3) ? 1 : 0
      span = 2.59
      height = 1.096
    }
    if (C===7 && stage) {
      detail = ease(u/3.25)*(1-ease((u-23)/5.4))
      span = 3.37
      height = 1.29
    }
    if (detail>0) {
      const end = C===7 ? partner.pos : k
      const mid = p.clone().lerp(end,.5).setY(height)
      const across = Math.abs(end.x-p.x-end.z+p.z)*Math.SQRT1_2
      const fit = Math.max(span,(across+1.71)*H/W)
      goal.lerp(mid,detail)
      size = mix(size,fit,detail)
    }
  }
  // Settle on the panes before the first note and keep them still under a thumb.
  // Reduced motion uses a stationary cut. Keeping the wide view here
  // left adjacent panes only ten pixels apart on a phone.
  const stillWindow=inSong() && (fixed || reducedMotion.matches)
  const returning=!C && stage===3 && lens?.sawPanes && !fixed && !reducedMotion.matches && u<1.5
  if(inSong() || returning){
    const paneSize=Math.max(1.96,1.75*H/W)
    let close=stillWindow ? 1 : ease(u/1.75)
    if(returning){
      // Ease magnification as well as position. A linear span change
      // travels fastest on the very first frame of the pullback.
      const q=ease(u/1.5)
      const span=paneSize*(size/paneSize)**q
      close=Math.abs(size-paneSize)<.001 ? 1-q : (size-span)/(size-paneSize)
    }
    goal.lerp(new V(-.05,1.93,-1.83),close)
    size=mix(size,paneSize,close)
  }
  // Look down with the parent at the warning, then let the cot come
  // back into frame before the parent turns to check on the baby.
  const leaving=!C && hero.userData.exitTime || 0
  const detail=!fixed && !reducedMotion.matches
    ? ease((leaving-6.18)/2.78)*(1-ease((leaving-12.26)/3.56)) : 0
  if(leaving && !fixed && !reducedMotion.matches){
    const crossing=ease((leaving-2.26)/4.75)*(1-ease((leaving-12.1)/3.8))
    const returnView=ease((leaving-12.83)/3.42)
    goal.lerp(new V(-.26,1.04,.24),ease(leaving/3.4))
    size=mix(size,Math.max(4.29,3.75*H/W),returnView)
    goal.lerp(new V(-.29,1.09,.79),crossing)
    size=mix(size,Math.max(3.62,2.84*H/W),crossing)
    // On a phone in portrait keep the face and the foot in frame.
    // Leave the lower strip of the landscape shot clear for captions.
    const tall=ease((H/W-.93)/.56)
    goal.lerp(new V(-.258,mix(.198,.974,tall),1.05),detail)
    size=mix(size,Math.max(1.58+1.91*tall,1.786*H/W),detail)
  }
  if (!lens) lens = { at: goal.clone(), size, up: 10.5 }
  const lockWindow=stillWindow ? 1 : inSong() ? ease((u-2.12)/.53) : 0
  if(inSong())lens.sawPanes=lockWindow===1 && !stillWindow
  const rate = returning || (C===8 && mode==='loop' && (fixed || reducedMotion.matches)) ? 1 : mix(response(street ? 3.85 : 2.35),1,lockWindow)
  // Hold the same viewing angle on every pane and cut back to the
  // room once. No zoom or orbit when reduced motion is enabled.
  if (stillWindow || lens.stillWindow) {
    lens.at.copy(goal)
    lens.size=size
    lens.up=10.5
    lens.orbit=lens.orbitSpeed=0
  }
  lens.stillWindow=stillWindow
  lens.at.lerp(goal, rate)
  lens.size = mix(lens.size, size, rate)
  // Move around the action only on wide screens. Drawing stays registered to the pointer.
  const moving = !fixed && !portrait && !reducedMotion.matches
  const beat = moving ? ease((t - 2) / 5) * (1 - ease(fade / 1.8)) : 0
  const cradleShot = C === 0 ? ease((cradleAge-8.1)/5.4) * (1 - ease((cradleAge-17)/6)) : 0
  const orbit = birth ? 0.064 * (1 - ease((t - 9) / 6)) - 0.23 * cradleShot + .595*detail
    : railway ? -.39 * (visitName()==='train' ? ease(visit.age/4) : 1-ease((visit.age-8)/3))
    : C === 7 ? -0.104 * ease(u / 7)
    : C === 5 ? 0.098 * ease((stage + 1) / 3)
    : street ? 0.049 * Math.tanh(k.x * 0.55) : 0
  let dir = pi / 4 - .12*vista - .20*shift + follow(lens, 'orbit', beat * orbit, 3)
  if(leaving && !fixed && !reducedMotion.matches)dir-=.267*ease((leaving-12.37)/3.9)
  const intimacy = birth ? ease((t-8)/5) : C === 7 ? 0.84 : C === 5 ? 0.53 : 0
  lens.up = mix(lens.up, 10.5 + beat * (4.05 * cradleShot - 1.42 * intimacy - 1.71*detail), response(1.4))
  // Frame the fingers during the first squeeze, then return to the
  // continuously widening nursery as the two hands part.
  let framing = lens.size
  const center = lens.at.clone()
  // Stay with the swaddle through the first breath, then let the
  // returning room light lead the camera out to the original wide shot.
  if (birth && t < 8 && !fixed && !reducedMotion.matches) {
    const close = 1 - ease((t - 2.96) / 5.04)
    const detail = Math.min(1.69 * Math.max(1, .83 * H / W), lens.size * .9)
    framing *= Math.pow(detail / framing, close)
    center.lerp(new V(-.049, 1.697, -.04), (lens.size - framing) / (lens.size - detail))
    dir = mix(dir, .26, close)
  }
  lens.gripShot = 0
  if (!C && !fixed && !reducedMotion.matches) {
    // Let the camera settle before the fingers open. The return starts
    // after the actual lift, leaving a beat for the empty palm.
    const returning = stage === 2 && props.liftTime != null
    const close = stage === 0 ? ease((progress - .025) / .39) : stage === 1 ? 1
      : returning ? 1 - ease((t - props.liftTime - 1.4) / 4.5) : 0
    lens.gripShot = close
    if (close > 0) {
      // Leave the elbow and the side of the onesie in the shot.
      const target = gripCenter().lerp(infant.getWorldPosition(new V()),.57)
      const detail = Math.min(Math.max(.495,.435*H/W),lens.size*.9)
      // Interpolate magnification logarithmically to avoid rushing the last inch.
      framing *= Math.pow(detail / framing, close)
      center.lerp(target, (lens.size-framing)/(lens.size-detail))
      dir = mix(dir, 1.43, close)
    }
  }
  cam.top = framing / 2
  cam.bottom = -cam.top
  cam.right = (cam.top * W) / H
  cam.left = -cam.right
  cam.updateProjectionMatrix()
  cam.position.copy(center).add(new V(15 * sin(dir), mix(lens.up-1.49*vista, 14.6, lens.gripShot), 15 * cos(dir)).multiplyScalar(1+vista*(homeInterior()?2.05:.7)))
  // Orthographic scale is independent of distance. Keep the whole expanded
  // district inside the depth range even when framing a single room.
  if(world.userData.district)cam.position.sub(center).setLength(54).add(center)
  lens.vista=vista
  const shell=world.userData.shell
  if(shell){
    const reveal=ease((lens.size* Math.min(1,W/H)-13)/8)
    shell.g.visible=reveal>0
    for(const {mat,base} of shell.finishes.values())mat.opacity=base*reveal
  }
  cam.lookAt(center)
}
// A drag is relative to the original press, so a thumb can start beside
// the object. A held button alone still carries every action to completion.
const motion = { origin: null, x: 0, y: 0, recent: 0, reach: 0, pull: 0, sway: 0 }
function startMotion() {
  motion.noteAt = -1
  motion.origin = pointer
  motion.x = motion.y = motion.recent = motion.reach = 0
  pointerSpeed = 0
}
function trackMotion() {
  motion.recent = Math.max(0, motion.recent - dt)
  if (!held) return
  const span = Math.max(48, Math.min(125, Math.min(W, H) * 0.154))
  let x = motion.x,
    y = motion.y
  const stick = axisInput()
  if (pointer && motion.origin) {
    x = (pointer.x - motion.origin.x) / span
    y = (pointer.y - motion.origin.y) / span
  } else if (visitName()==='sway') {
    // An arrow or stick sets a side directly. No accumulated travel to undo.
    x = T.MathUtils.clamp(stick,-1,1)
  } else if (Math.abs(stick) > 0.12) x += stick * dt * 1.6
  x = Math.max(-2, Math.min(2, x))
  y = Math.max(-2, Math.min(2, y))
  if (Math.hypot(x - motion.x, y - motion.y) > 0.008) motion.recent = 0.78
  motion.x = x
  motion.y = y
  motion.reach = Math.max(motion.reach, Math.hypot(motion.x, motion.y))
}
// A vertical sweep lifts a keepsake or sets it down. Measure each stroke
// from where the hand is when the parent reaches the object or the box.
function packStroke(action, seconds) {
  if (motion.pack !== action) {
    startMotion()
    motion.pack = action
    motion.packRate = 0
  }
  const direction = action === 'lift' ? -1 : 1
  const input = axis[1] + Number(!!(keys.ArrowDown || keys.KeyS)) - Number(!!(keys.ArrowUp || keys.KeyW))
  if (Math.abs(input) > 0.12) motion.y += dt * input * 1.6
  const drag = cl(direction * motion.y)
  // Cap the pace so the knees, shoulder and hand can follow a quick flick.
  motion.packRate = mix(
    motion.packRate,
    Math.max(1 / seconds, Math.min(0.86, (drag - progress) * 5)),
    response(9),
  )
  progress = cl(progress + motion.packRate * dt)
}
// The centre of the arc is wherever the press landed. Project onto the
// nearest part of the arch so small off-path movements don't break contact.
function eyeStroke(name,before) {
  const start=name==='rain' ? 5.78 : 2.13
  const end=name==='rain' ? 8.37 : 5.11
  if(visit.age<start || before>end+.00001) return
  const rub=visit.eyeStroke??={y:0,distance:0,elapsed:0,manual:false,started:false,done:false}
  if(rub.done) return
  visit.age=start
  if(!rub.started && !held && !visit.tapped) {
    hint=true
    return
  }
  visit.tapped=false
  rub.started=true
  if(!held) {
    // A tap or an early lift lets the parent finish the motion on their own.
    rub.done=true
    visit.age=mix(start,end,rub.distance)
    rub.liftAt=visit.age
    return
  }
  sustaining=true
  if(rub.distance>=1) {
    visit.age=end
    release=true
    return
  }
  rub.elapsed+=dt
  const span=Math.max(48,Math.min(125,Math.min(W,H)*.154))
  const stick=axis[1]+Number(!!(keys.ArrowDown||keys.KeyS))-Number(!!(keys.ArrowUp||keys.KeyW))
  const vertical=pointer && motion.origin ? motion.y*span : stick*rubRadius()
  const horizontal=pointer && motion.origin ? motion.x*span : 0
  if(Math.abs(vertical)>.09*rubRadius()) rub.manual=true
  let nearest=0, best=Infinity
  for(let i=-32;i<=32;i++){
    const q=i/32
    const error=(vertical-q*rubRadius())**2+(horizontal-guideArc(q))**2
    if(error<best){best=error;nearest=q}
  }
  const target=rub.manual ? nearest : sin(rub.elapsed*2*pi/2.68)
  const delta=T.MathUtils.clamp((target-rub.y)*response(17),-dt*5,dt*5)
  rub.y+=delta
  rub.distance=cl(Math.max(rub.distance+Math.abs(delta)/6,rub.elapsed/(rub.manual?6:3.7)))
  visit.age=mix(start,end,rub.distance)
  release=rub.distance>=1
}
function rubRadius(){return Math.min(54,Math.min(W,H)*.15)}
function guideArc(q){return 9*q*q}

function dragAction() {
  if(visit.eyeStroke && !visit.eyeStroke.done) return 'rub'
  if (motion.pack) return motion.pack
  const name = visitName()
  if (name === 'sway' || (!C && stage === 2 && !name)) return 'sweep'
  if (name === 'train' && visit.age >= 3.72 && visit.age < 11.32) return 'push'
  if (C === 4 && stage === 1 && !name) return 'pedal'
  if (C === 1 && stage === -2) return 'pull'
  if (C === 2 && stage >= 0 && stage < 3 && !name && props.lifting) return 'lift'
  if (C === 2 && stage === 5) return 'sketch'
}
// Different silhouettes keep the cues legible with colour or motion disabled.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const coarse = matchMedia('(pointer: coarse)')
let keyboardGuide=false
function guideDevice(keys){
  keyboardGuide=keys
  $('skip').classList.toggle('keyboard',keys)
}
document.addEventListener('pointerdown',()=>{if(!contacts.size)guideDevice(false)},true)
const cue = { kind: '', age: 0, last: null, lift: null }
const pointing = new Path2D(
  'M-3 14V2C-3 -2 3 -2 3 2V10C4 7 8 8 9 11C10 9 14 10 14 13C17 11 20 13 20 16V20Q20 26 16 30H1L-10 18Q-12 14 -8 13Q-6 13 -3 17Z',
)
const openingHand = new Path2D(
  'M-4 18L-9 4Q-10 0 -5 1L0 12L-2 -2Q-2 -6 3 -5L6 11L7 -2Q8 -6 12 -3L12 12L17 3Q20 0 22 4L18 18Q19 25 14 30H0L-12 20Q-15 16 -10 15Z',
)
let buttonDown = false,
  sustaining = false,
  holdTime = 0,
  warmth = 0,
  lightRig
function visitName() {
  return visit.stage === stage ? visit.list?.[visit.index]?.[0] : null
}
// Track the whole gesture, including walks that lead straight into a hold.
function releasePoint(name, duration) {
  return duration - (name === 'sway' ? 4.3 : .95)
}
function heldFraction() {
  if(visit.eyeStroke && !visit.eyeStroke.done) return visit.eyeStroke.distance
  if (visitName() === 'sway' || visitName() === 'train') return cl(visit.age / releasePoint(visitName(), visit.list[visit.index][1]))
  if (C === 1 && stage === -2) return Math.max(cl(u / 2.4),cl(motion.pull / .76))
  if ([1, 3, 4].includes(C) && (stage === 0 || stage === 1))
    return stage === 0 ? progress * 0.13 : 0.13 + 0.87 * progress
  if (C === 6 && (stage < 2 || stage >= 10)) return (stage >= 10 ? 0.5 : 0) + 0.5 * progress
  if (C === 7 && stage === 1) return cl(u / 24)
  if (C === 1 && stage === 3) return cl(1 - Math.abs(K.pos.x - P.pos.x - .515) / 1.23)
  if (C === 5 && stage === 1) return cl(u / 6.2)
  return progress
}
function updateLight() {
  // Time provides immediate feedback even on the way to a distant object.
  // The final rise follows the action, including long walks and lullabies.
  const on = held && !fade && C < 8
  // Retain a brief response even when down and up arrive between frames.
  props.tapEcho = Math.max(0, (props.tapEcho || 0) - dt)
  holdTime = on ? holdTime + dt : 0
  const fraction = sustaining ? heldFraction() : cl(holdTime / 9)
  const target = on
    ? (release ? 1 : 0.34 * (1 - Math.exp(-holdTime * 2.8)) + 0.66 * fraction)
    : 0.46 * props.tapEcho
  const gentle = $('soft').checked
  if (!on || target > warmth) warmth = mix(warmth, target, response(gentle ? 1.65 : on ? 6 : 2.25))
  // Global exposure can settle without taking the child's light away.
  const light=lightRig.family
  light.given=Math.max(light.given,on && sustaining ? warmth : 0)
  if((C===3 || C===4) && stage>=2)light.soloAt ??= t
  if(C===2) {
    const name=visitName()
    if(name==='train' || name==='pushBack') {
      const travel=cl(visit.age/visit.list[visit.index][1])
      light.play=Math.max(light.play,name==='train' ? .58*travel : .58+.42*travel)
    } else if(stage>0 || visit.index>=2)light.play=1
  }
  // Restore from authored colours each tick. Never accumulate exposure.
  const { sky, sun, top, bottom, strength, amber, bounce } = lightRig
  const amount = warmth * (gentle ? 0.46 : 1)
  sky.color.copy(amber).multiplyScalar(amount).add(top)
  sky.groundColor.copy(bounce).multiplyScalar(amount).add(bottom)
  sun.intensity = strength * (1 + 0.24 * amount)
}
// Wait before demonstrating a new touch. A player who regularly finds
// it unaided gets longer to watch, while a missed invitation brings the
// next one forward. Do not delay feedback after a press or a retry.
const guidance = { key:null, elapsed:0, confidence:0, gleam:0, delay:0 }
function invitation(pending) {
  const g=guidance
  g.gleam=0
  if (!pending) {
    if (g.key && held && g.delay>0) {
      const early=g.elapsed<g.delay
      g.confidence=T.MathUtils.clamp(g.confidence+(early ? .35 : -.45),-1,1)
    }
    g.key=null
    return false
  }
  const action=visitName()
  const key=C+'/'+stage+'/'+(action||'')
  if (g.key!==key) {
    g.key=key
    g.elapsed=0
    const retry=progress>0 || recover>0 || (C===7 && stage===1 && u>0)
    // The hands are already at the eyelids after the long lead-in.
    const guided=retry || inSong() || action==='rain' || action==='surprise'
    g.delay=guided ? 0 : (C===1 && stage===3 && !action ? 1.04 : 1.74+.82*g.confidence)
  }
  g.elapsed+=dt
  if ($('instant').checked || reducedMotion.matches || $('still').checked) g.delay=0
  if (g.elapsed>=g.delay) return true
  g.gleam=ease((g.elapsed/g.delay-.49)/.41)
  return false
}
function updateCue() {
  let kind = ''
  if (mode === 'game' && !fade && C < 8 && $('hints').checked && t > (C ? 1.75 : 6)) {
    const toggle = $('toggle').checked
    const lifting = buttonDown && !toggle && !held && hint
    const tapped = held && !sustaining && visitName() && visit.running && holdTime > 0.42 && !toggle
    const finished = buttonDown && !toggle && (!held || !sustaining) && ['drag', 'hold', 'release'].includes(cue.kind)
    if (release || lifting || tapped || finished) kind = 'release'
    else if (buttonDown && held && visitName() && visit.running && !sustaining && !toggle) kind = 'tap'
    else if (sustaining && held) kind = dragAction() ? 'drag' : 'hold'
    else if (hint && !held && ((!speaking && !pendingLine) || recover>0 || (!C && (stage === 0 || visitName()==='sway')))) kind = 'touch'
  }
  // An early touch is valid throughout the pan. Wait for the cot
  // to be in view before pointing at the baby's hand.
  if(kind==='touch' && !C && stage===3 && lens?.sawPanes && u<1.32)kind=''
  if (!invitation(kind==='touch') && kind==='touch') kind=''
  if (kind !== cue.kind) {
    cue.age = 0
    cue.lift = kind === 'release' && !release ? cue.last : null
    cue.kind = kind
    if (kind === 'release' && cue.touch && buttonDown && !$('toggle').checked && navigator.vibrate && !reducedMotion.matches && !$('still').checked)
      navigator.vibrate([22, 55, 28])
    if (kind === 'release' && C !== 7 && (C || stage !== 1) && !speaking && !visitName()) piano(783.99, 1.2, 0.04)
  }
  cue.age += dt
}
function cueAnchor() {
  const name = visitName()
  if(inSong()) return bells[songNote(Math.min(7,Math.floor(progress*8)))].star.getWorldPosition(new V())
  if (!C) return gripCenter()
  if (name === 'rain' || name === 'surprise') return P.head.getWorldPosition(new V())
  if (name==='highFive') return K.arms[0].userData.fore.localToWorld(new V(0,-.294,0))
  if (C===6 && stage===2 && !name) return K.arms[1].userData.fore.localToWorld(new V(0,-.294,0))
  if (name === 'measure') return new V(2.28, .936, -2.69)
  if (name === 'garden') return new V(4.54, 0.34, 1.76)
  if (name === 'picture' && props.picture) return props.picture.getWorldPosition(new V())
  if (name === 'chair' || (C === 5 && !stage && !name)) return new V(0, 0.75, -1.28)
  if (C === 3 && visitName() === 'pack') return props.lunch.localToWorld(new V(0, 0.229, 0))
  if (C === 4 && stage < 2)
    return bike.localToWorld(name === 'chime' ? new V(0.405, 1.315, 0.113) : new V(-0.17, 0.958, 0.074))
  if (joined) return joined.clone()
  if (C===7 && !name) return role==='Father' ? K.body.localToWorld(new V(-.096,1.22,-.223))
    : K.arms[0].userData.fore.localToWorld(new V(0,-.294,0))
  const m = focus || K
  if (m.root) return m.pos.clone().add(new V(0, m.s * 1.08, 0))
  const p = m.getWorldPosition(new V())
  if (m === toy || m === props.train) p.y += 0.34
  return p
}
function cuePoint() {
  const world = cue.lift || cueAnchor()
  cue.last = world
  const pt = world.clone().project(cam)
  return { x: ((pt.x + 1) * W) / 2, y: ((1 - pt.y) * H) / 2 }
}
// On glass the fingertip can hide the entire prompt. Float a smaller
// guide clear of the contact. Only the invitation needs a leader line.
// The world-space target and hit tests stay independent of the drawing.
function guidePlacement(kind, x, y, size) {
  // Offset the demonstration on phones so the player can follow it
  // without putting a thumb over a face or a pair of joined hands.
  const margin = Math.min(74, W*.23, H*.23)
  const clamp = T.MathUtils.clamp
  if (visit.eyeStroke && !visit.eyeStroke.done) {
    // Keep the demonstration on the opposite side of the pressing thumb.
    const pad=Math.min(102,Math.min(W,H)*.29)
    const origin=motion.origin
    const far=kind==='touch' || !buttonDown || !origin ||
      (W>H ? origin.x<W/2 : origin.y<H/2)
    return {x:W>H ? (far ? W-pad : pad) : W*.5,
      y:W>H ? H*.52 : far ? H-pad : pad,size:Math.min(size,.94,W/185,H/185)}
  }
  // Leave the parent and child unobstructed even with a mouse or keyboard.
  if (inSong())
    return {x:clamp(x,margin,W-margin),y:clamp(y+Math.max(98,H*.18),margin,H-margin),size,offset:true}
  if (!C && visitName()==='sway' && kind!=='touch' && (!cue.touch || !buttonDown))
    return {x: W>H ? W-margin : W*.5, y: W>H ? H*.52 : H-margin-12, size:Math.min(size,.94)}
  // The wobble is the cue to catch them. Keep the invitation and
  // the keyboard or mouse progress ring off the child and saddle.
  if ((C===1 || C===4) && stage===1 && !visitName() &&
      (kind==='touch' || !pointer || !buttonDown || !cue.touch)) {
    const wide=W>=H
    const dx=wide ? Math.min(132,W*.26) : 0
    return {x:clamp(x+(x<W-margin-dx ? dx : -dx),margin,W-margin),
      y:clamp(y+(wide ? 78 : 138),margin,H-margin),
      size:Math.min(size,.94),offset:kind==='touch'}
  }
  // Keep the demonstration away from the gaze, the transfer and
  // the high five even when a key stays held after a tap.
  if(C>=1 && C<=7 && (!pointer || !cue.touch || !buttonDown || kind==='touch')){
    const wide=W>=H, edge=wide ? (x>W*.5 ? 1 : -1) : (y>H*.52 ? 1 : -1)
    const pad=Math.min(margin,68)
    return {x:wide?(edge===1?W-pad:pad):clamp(x,pad,W-pad),
      y:wide?clamp(y,pad,H-pad):(edge===1?H-pad:pad),size:Math.min(size,.86),offset:kind==='touch'}
  }
  if (kind === 'touch' && (coarse.matches || cue.touch || !C) && (joined || (!C && (stage === 0 || visitName() === 'sway')))) {
    return { x: clamp(x + (x < W-180 ? 1 : -1) * 97, margin, W-margin),
      y: clamp(y + 76, margin, H-margin), size, offset:true }
  }
  if (!C && lens?.gripShot > .1 && (!pointer || !cue.touch || !buttonDown))
    return {x:W>H ? W-margin : W*.5,y:W>H ? H*.5 : margin+20,size:.9}
  if (!pointer || !buttonDown || !cue.touch || kind === 'touch')
    return { x:clamp(x, margin, W-margin), y:clamp(y, margin, H-margin), size }
  const scale = Math.min(size, .96, W / 190, H / 180)
  const pad = 88 * scale + 4
  const offset = 48 + 83 * scale
  // In landscape use the spare room beside the action. Keep the hand
  // on one side for the whole gesture rather than chasing a moving thumb.
  const px = T.MathUtils.clamp(x, pad, W - pad)
  if (W >= 1.28 * H) {
    if (!cue.edge) cue.edge = pointer.x > W*.55 ? -1 : 1
    if (Math.abs((cue.edge > 0 ? W-pad : pad)-pointer.x) < 94) cue.edge *= -1
    return {x:cue.edge > 0 ? W-pad : pad,y:clamp(y,pad,H-pad),size:scale,raised:true}
  }
  // Leave some slack so a small reversal cannot flip the guide.
  const above = pointer.y - pad
  const below = H - pad - pointer.y
  if (!cue.side || (cue.side < 0 ? above : below) < offset - 22)
    cue.side = above >= offset || above >= below ? -1 : 1
  // Leave the adult fingertip and the opening palm visible in portrait.
  const gap = 65 + (!C ? 91 * (lens?.gripShot || 0) : 0)
  const py = cue.side < 0 ? Math.min(y - gap, pointer.y - offset)
    : Math.max(y + gap, pointer.y + offset)
  return { x: px, y: T.MathUtils.clamp(py, pad, H - pad), size: scale, raised: true }
}
function spaceKey(x,y,down,colour){
  v.save()
  v.translate(x,y)
  v.lineWidth=2
  v.strokeStyle='#422330'
  v.fillStyle='#6b4732'
  v.beginPath()
  v.roundRect(-29,-10,58,23,5)
  v.fill()
  v.stroke()
  v.translate(0,down?3:-1)
  v.fillStyle=colour
  v.beginPath()
  v.roundRect(-29,-10,58,19,5)
  v.fill()
  v.stroke()
  v.beginPath()
  v.moveTo(-15,-2)
  v.lineTo(-15,3)
  v.lineTo(15,3)
  v.lineTo(15,-2)
  v.stroke()
  v.restore()
}
function drawCue() {
  const { age } = cue
  const kind = cue.kind
  if (!kind) return
  const target = cuePoint()
  const still = $('soft').checked || $('still').checked || reducedMotion.matches
  const base = Math.max(cue.touch || coarse.matches ? 1 : .84, Math.min(1.26, Math.min(W, H) / 710))
  const { x, y, size, offset } = guidePlacement(kind, target.x, target.y, base)
  const radius = keyboardGuide ? 42 : coarse.matches ? 38 : 25
  const ink = '#422330df',
    gold = '#ffcf76',
    ivory = '#fff8d9'
  v.save()
  if (offset) {
    const dx = target.x - x, dy = target.y - y
    const length = Math.hypot(dx, dy)
    if (length > 55) {
      const start = (kind === 'drag' ? 40 : 34) * size / length
      v.beginPath()
      v.moveTo(x + dx * start, y + dy * start)
      v.lineTo(target.x, target.y)
      stroke(2.8, '#42233080')
      stroke(1.35, '#ffedb4e0')
      oval(v, target.x, target.y, 3, 3, ivory)
    }
  }
  v.translate(x, y)
  v.scale(size, size)
  v.lineCap = 'round'
  function stroke(width, color) {
    v.lineWidth = width
    v.strokeStyle = color
    v.stroke()
  }
  function ring(r, width, color) {
    v.beginPath()
    v.arc(0, 0, r, 0, pi * 2)
    stroke(width + 2.6, ink)
    stroke(width, color)
  }
  // A filled amber arc follows actual gesture progress. The same mark
  // appears on holds and drags, away from the fingertip on touch screens.
  function progressArc(cy, r) {
    const amount = cl(heldFraction())
    v.beginPath()
    v.arc(0,cy,r,0,2*pi)
    stroke(6,ink)
    stroke(2,'#fff0c582')
    if (amount > .001) {
      v.beginPath()
      v.arc(0,cy,r,-pi/2,2*pi*amount-pi/2)
      stroke(4.5,gold)
      oval(v,r*sin(2*pi*amount),cy-r*cos(2*pi*amount),3,3,ivory)
    }
  }
  if (kind === 'release') {
    if(keyboardGuide) spaceKey(0,39,false,'#a4ffdf')
    // The silhouette stays visible even between waves. A flattened
    // contact mark remains on the glass as the palm peels away.
    const tapAgain = $('toggle').checked
    const q = still ? .6 : (age % 1.22) / 1.22
    const lift = still ? 1 : ease(q / .44) * (1 - ease((q-.78)/.22))
    const mint = '#a4ffdf'
    v.translate(0, 15)
    v.save()
    v.scale(1,.48)
    if (!still) {
      v.globalAlpha = 1-ease(q)
      ring(17 + 39*ease(q),3,mint)
    }
    v.globalAlpha = 1
    ring(17,3,mint)
    v.restore()
    const side = x > W - 80 ? -1 : 1
    v.scale(side,1)
    const height = tapAgain ? 25*(1-lift) : 9+31*lift
    v.translate(0,-height)
    v.rotate(tapAgain ? -.48 : -.35-.22*lift)
    if (!tapAgain) v.translate(-5,-24)
    v.scale(1.18,1.18)
    const hand = tapAgain ? pointing : openingHand
    v.lineWidth = 4
    v.lineJoin = 'round'
    v.strokeStyle = ink
    v.stroke(hand)
    v.fillStyle = mint
    v.fill(hand)
    for (const angle of [-.85,0,.85]) {
      v.save()
      v.translate(4,0)
      v.rotate(angle)
      v.beginPath()
      v.moveTo(0,-9)
      v.lineTo(0,-14-4*lift)
      stroke(4.5,ink)
      stroke(2.3,ivory)
      v.restore()
    }
    v.restore()
    return
  }
  if (kind === 'tap') {
    // A short action has registered. Flash a contact ripple before the lift.
    ring(12, 3, gold)
    if (!still) {
      v.globalAlpha = 1 - ease(age/.42)
      ring(14 + 26 * ease(age/.42), 2.5, ivory)
    }
    v.restore()
    return
  }
  const invite=kind==='touch'
  const preview=invite && dragAction()
  if (kind === 'drag' || preview) {
    const action = dragAction()
    if(keyboardGuide)spaceKey(0,action==='rub'?68:55,!invite,invite?ivory:gold)
    const oneWay = action === 'pedal' || action === 'pull' || action === 'push' || action === 'lift' || action === 'lower'
    const sketch = action === 'sketch'
    const angle =
      action === 'lift' || action === 'rub'
        ? pi / 2
        : action === 'lower'
          ? -pi / 2
          : action === 'pedal'
            ? -2.65
          : action === 'push'
            ? 0.52
            : action === 'pull'
              ? -0.13
              : 0
    const distance = action==='rub' ? rubRadius()/size : Math.min(
      coarse.matches ? 54 : 45,
      Math.max(22, (x - 12) / size),
      Math.max(22, (W - x - 12) / size),
    )
    const phase = still ? 0.58 : (age / (oneWay ? 1.65 : 2.68)) % 1
    const demonstration = oneWay ? -ease(phase / .76) : sin(phase * 2 * pi)
    const tracking = !invite && held && (action==='rub' ? visit.eyeStroke.manual :
      action==='sweep' && motion.reach>.12)
    const along = !tracking ? demonstration : action==='rub' ? visit.eyeStroke.y : Math.tanh(1.5*motion.x)
    const curve = (q) => (sketch ? 10 * sin(q * pi) : oneWay ? 0 : -guideArc(q))
    // Step back as soon as the player starts moving. The actual hand,
    // wheels or crayon take over from the demonstration.
    v.globalAlpha = motion.reach > 0.12 ? 1 - 0.28 * ease(motion.recent / 0.35) : 1
    if(invite){
      const q=still ? .56 : age%1.55/1.55
      ring(39+9*(1-ease(q)),2.3,ivory)
    }else progressArc(0, 39)
    v.rotate(angle)
    v.beginPath()
    for (let j = -16; j <= (oneWay ? 0 : 16); j++) v.lineTo((distance * j) / 16, curve(j / 16))
    stroke(5, ink)
    stroke(2.45, gold)
    for (const dir of oneWay ? [-1] : [-1, 1]) {
      v.beginPath()
      const end = distance * dir,
        h = curve(dir)
      v.moveTo(end - 8 * dir, h - 7)
      v.lineTo(end, h)
      v.lineTo(end - 8 * dir, h + 7)
      stroke(6, ink)
      stroke(3, ivory)
    }
    if (oneWay && !still) v.globalAlpha *= ease(phase / 0.12) * ease((1 - phase) / 0.18)
    if (tracking) {
      // A small contact follows the actual stroke. The pointing hand
      // is only a demonstration, never a competing metronome.
      v.translate(distance*along,curve(along))
      oval(v,0,0,9,9,ink)
      oval(v,0,0,6,6,ivory)
      v.restore()
      return
    }
    v.translate(distance * along * 0.85, curve(along * 0.85))
    v.rotate(-angle)
    ring(7.5, 3, gold)
    v.rotate(-0.38)
    v.scale(0.9, 0.9)
    v.lineWidth = 3.6
    v.lineJoin = 'round'
    v.strokeStyle = ink
    v.stroke(pointing)
    v.fillStyle = ivory
    v.fill(pointing)
    v.restore()
    return
  }
  const holdDemo=invite && !$('toggle').checked && !visitName()
  if (holdDemo) {
    // The hand arrives, stays planted and fills the ring, then repeats.
    // Real progress still comes exclusively from a live press.
    const q=still ? .67 : age%2.65/2.65
    const press=ease(q/.24)*(1-ease((q-.86)/.14))
    ring(radius+10*(1-press),2.5,ivory)
    v.beginPath()
    v.arc(0,0,radius,-pi/2,-pi/2+pi*1.69*ease((q-.17)/.68))
    v.globalAlpha=1-ease((q-.89)/.11)
    stroke(7,ink)
    stroke(4,gold)
    v.globalAlpha=1
    if(keyboardGuide)spaceKey(0,0,press>.68,press>.68?gold:ivory)
    else {
      oval(v,0,0,7,7,ink)
      oval(v,0,0,5,5,press>.7?gold:ivory)
      v.translate(18*(1-press),18*(1-press))
      v.rotate(-.44)
      v.lineWidth=3.8
      v.strokeStyle=ink
      v.stroke(pointing)
      v.fillStyle=press>.7?gold:ivory
      v.fill(pointing)
    }
    v.restore()
    return
  }
  if (kind === 'touch') {
    // A stationary pearl keeps a receding signal easy to find.
    const q = still ? 0.44 : (age / 1.38) % 1
    const r = 42 - 30 * ease(q)
    oval(v, 0, 0, 21, 21, glow(v, 0, 0, 21, '#fffacd', '#ffb3437a', '#ff903200'))
    oval(v, 0, 0, 6.4, 6.4, ink)
    oval(v, 0, 0, 4.7, 4.7, ivory)
    v.globalAlpha = still ? 1 : ease(q / 0.13) * ease((1 - q) / 0.21)
    v.beginPath()
    for (let i = 0; i < 4; i++) {
      const a = pi * 0.5 * i
      v.moveTo(r * cos(a - 0.49), r * sin(a - 0.49))
      v.arc(0, 0, r, a - 0.49, a + 0.49)
    }
    stroke(5, ink)
    stroke(2.7, ivory)
  } else {
    // One contact ring. The fingertip does not point at a second target.
    progressArc(0, radius)
    oval(v,0,0,10,10,glow(v,0,0,10,'#ffe499','#ffb34300'))
  }
  if(keyboardGuide){
    v.globalAlpha=1
    spaceKey(0,0,kind==='hold',kind==='hold'?gold:ivory)
    v.restore()
    return
  }
  const phase = still ? .5 : (age / 1.38) % 1
  const travel = kind === 'hold' ? 0 : 7 + 27 * (1 - ease(phase))
  const side = x > W - 80 ? -1 : 1
  v.globalAlpha = 1
  v.translate(side * travel * .71, travel * .71)
  v.scale(side, 1)
  v.rotate(-.5)
  const symbol = pointing
  v.lineWidth = 3.8
  v.lineJoin = 'round'
  v.strokeStyle = ink
  v.stroke(symbol)
  v.fillStyle = kind === 'hold' ? gold : ivory
  v.fill(symbol)
  v.restore()
}
// Eight beats on five panes. The ring marks this note, the moving spark
// previews the next, and the row below the window remembers completed beats.
function drawMelody(){
  const quiet=reducedMotion.matches || $('soft').checked || $('still').checked
  const beat=Math.min(7,Math.floor(progress*8))
  const active=songNote(beat), next=songNote(beat+1)
  const pts=bells.map((_,i)=>windowPoint(i))
  const from=pts[active], to=pts[next]
  const spacing=Math.hypot(pts[0].x-pts[2].x,pts[0].y-pts[2].y)
  const scale=T.MathUtils.clamp(Math.min(Math.min(W,H)/425,spacing/43),.46,1.35)
  const phase=quiet ? .5 : (time*.76)%1
  const glow='#ffbe4d', lit='#fff5bf', ink='#53364d'
  v.save()
  v.lineCap='round'
  function path(width,color){
    v.strokeStyle=color
    v.lineWidth=width*scale
    v.stroke()
  }
  function star(x,y,r,color){
    v.save()
    v.translate(x,y)
    v.shadowColor=glow
    v.shadowBlur=r*.82
    v.fillStyle=color
    v.beginPath()
    for(let i=0;i<8;i++){
      const radius=i%2 ? r*.32 : r
      v.lineTo(radius*sin(i*pi/4),-radius*cos(i*pi/4))
    }
    v.closePath()
    v.strokeStyle=ink
    v.lineWidth=1.8*scale
    v.stroke()
    v.fill()
    v.restore()
  }
  const struck=props.struck===beat
  if(to && next!==active){
    v.globalAlpha=struck ? .95 : .49
    v.beginPath()
    v.moveTo(from.x,from.y)
    v.lineTo(to.x,to.y)
    path(4,ink)
    path(1.7,glow)
    const f=quiet ? .5 : ease(struck ? (time-bells[active].answered)/.84 : phase)
    star(mix(from.x,to.x,f),mix(from.y,to.y,f),6*scale,'white')
    v.globalAlpha=1
  }
  pts.forEach(({x,y},i)=>{
    const remain=1-ease((time-(bells[i].answered??-1))/.62)
    if(i!==active)star(x,y,((i===next && struck?10:6)+4*remain)*scale,
      remain>.3?'#a4ffdf':i===next && struck?glow:'#e5e7ff')
  })
  v.beginPath()
  v.arc(from.x,from.y,(quiet?26:33-11*ease(phase))*scale,0,2*pi)
  path(5,ink)
  const colour=struck ? '#a4ffdf' : lit
  path(2.6,colour)
  star(from.x,from.y,scale*(16+3*sin(pi*phase)),colour)
  const y=Math.min(H-22*scale,Math.max(...pts.map(p=>p.y))+62*scale)
  const cx=T.MathUtils.clamp((Math.min(...pts.map(p=>p.x))+Math.max(...pts.map(p=>p.x)))/2,100*scale,W-100*scale)
  for(let j=0;j<8;j++){
    const x=cx+(j-3.5)*21*scale
    if(j===beat && !struck)star(x,y,10*scale,lit)
    else {
      oval(v,x,y,5*scale,5*scale,ink)
      oval(v,x,y,3.4*scale,3.4*scale,j<beat || (j===beat && struck)?glow:'#9892a3')
    }
  }
  if(keyboardGuide && !struck)spaceKey(cx,Math.min(H-20,y+30),held,held?glow:lit)
  if(!held && hint && !struck && !keyboardGuide){
    // Keep the pointing fingertip outside the neighbouring pane.
    const side=active===0 ? -1 : 1
    v.translate(from.x+side*10*scale,from.y+(quiet?17:23-9*ease(phase))*scale)
    v.scale(side*scale,scale)
    v.rotate(-.41)
    v.strokeStyle=ink
    v.lineWidth=4
    v.stroke(pointing)
    v.fillStyle='#fff8df'
    v.fill(pointing)
  }
  v.restore()
}

function guiding() {
  if (mode !== 'game' || fade || C === 8) return
  if (guidance.gleam && $('hints').checked) {
    // A pool of light at the actual contact, before the full hand demo.
    const pt=cuePoint()
    v.save()
    v.globalAlpha=.56*guidance.gleam
    v.globalCompositeOperation='screen'
    oval(v,pt.x,pt.y,27,27,glow(v,pt.x,pt.y,27,'#ffeaa4','#ffba4200'))
    v.restore()
  }
  if(inSong()){
    if($('hints').checked && readyStars())drawMelody()
  }else drawCue()
  if (ghost > 0) {
    let count = flashback.length
    flashback.forEach((img, i) => {
      if (img instanceof Image && (!img.complete || !img.naturalWidth)) return
      let q = ghost * ease((u - i * 0.632) / 1.4),
        sw = Math.min(W * 0.267, H * 0.35),
        sh = (sw * img.height) / img.width
      v.save()
      v.globalAlpha = q
      v.translate(W * 0.5 + sw * (i - (count - 1) / 2) * 1.04, H * (0.28 + 0.48 * (1 - q)))
      v.rotate((i - 1) * 0.121)
      v.fillStyle = '#ffecc7'
      v.shadowColor = '#20152499'
      v.shadowBlur = 22
      v.fillRect(-sw / 2 - 6, -sh / 2 - 6, sw + 12, sh + 23)
      v.shadowBlur = 0
      v.drawImage(img, -sw / 2, -sh / 2, sw, sh)
      v.restore()
    })
  }
}
// Let each miniature play once. Leave breathing room between the recorded
// performance, the live star song and the quieter, touch-responsive reprise.
const pieces = ['cradle', 'playroom', 'playroom', 'avenue', 'avenue', 'home', 'home', null, 'theme']
// Give both nurseries exactly the same opening phrase. The family
// answers it on the return, before the closing arrangement comes in.
const nurseryNotes = [5, 6.03, 7.06, 8.35]
const familyAt = 10.3
const entrances = [familyAt, 4, 32, 5, 28, 6, 36, 0, familyAt+7.7]
const tempos = [0.93, 0.56, 0.437, 0.526, 0.42, 1.064, 0.873, 0.94, 0.93]
const reprise = [
  4,
  7,
  14,
  12,
  7,
  4,
  null,
  2,
  4,
  7,
  9,
  null,
  7,
  4,
  2,
  null,
  0,
  4,
  7,
  12,
  16,
  14,
  12,
  7,
  9,
  null,
  7,
  2,
  4,
  null,
  0,
  null,
]
function score() {
  for (const {pan,at} of soundStage.values()) {
    const x = at.clone().project(cam).x
    if (Number.isFinite(x)) pan.pan.setTargetAtTime(T.MathUtils.clamp(x*0.86,-0.84,0.84),audio.currentTime,0.045)
  }
  music?.shape(warmth)
  beatGlow *= Math.exp(-dt * 4)
  if (C === 7 || mode === 'loop' || fade) return
  if ((!C || C === 8) && t < familyAt) {
    const n = props.nurseryStep ?? 0
    if (n < nurseryNotes.length && t >= nurseryNotes[n]) {
      piano(523.25*2**(pentatonic[phrase[n]]/12), 2.85, .067)
      props.nurseryStep = n+1
    }
    return
  }
  const singing = (!C && stage === 2 && !visitName()) || (C === 5 && stage === 3) || (C === 8 && t < entrances[8])
  if (singing && music) {
    music.fade(1)
    music = null
  }
  const piece = pieces[C]
  if (!musicStarted && !singing && t >= entrances[C] && clips[piece]) {
    music = here(piece, C === 8 ? 0.32 : 0.245)
    musicStarted = true
    music.until = t + clips[piece].duration
  }
  if (music && t >= music.until) music = null
  if (time < next || C === 8) return
  if (hint && guideAge > 3 && guideAge < 4.1 && !speaking && !held && C < 6) {
    piano(659.26, 1.8, 0.042)
    if (guideAge > 3.5) piano(783.99, 1.9, 0.03)
  }
  if (beat % 2 === 0) pulseBeat()
  const k = beat++ % 32,
    j = k % 8,
    r = [0, -5, -3, -7][k >> 3]
  next = time + tempos[C]
  if ((C === 3 || C === 4) && k === 3) here('bird', 0.084, C === 4 ? 1.13 : 1)
  if (music || singing || (C === 6 && stage >= 4)) return
  // The piano answers a gesture, leaving longer waits to the room tone.
  const f = (n) => 261.626 * 2 ** (n / 12)
  if (!j) piano(f(r - 12), 5, 0.075)
  if (!(j % 4)) ensemble(r, tempos[C] * 4.3, warmth)
  // Answer a long hold with the family's own phrase, leaving the recorded solo untouched.
  if (warmth > 0.32 && !(j % 4) && !speaking && save.song?.length) {
    const note = save.song[(k >> 2) % 8]
    if (Number.isInteger(note)) {
      const pitch = pentatonic[note]
      piano(f(pitch - 12), 4.2, 0.039 * warmth)
      chime(f(pitch + 24), 2.7, 0.023 * warmth)
    }
  }
  const n = reprise[k]
  if (n != null && (held || (!hint && !(j % 2))) && !(C === 5 && j % 2))
    piano(f(n), 3.9, held ? 0.072 : 0.049)
  if (held && C >= 1 && C <= 4 && j % 2) piano(f(r + [0, 7, 12, 7][j >> 1]), 1.94, 0.033)
}
function mixOutput(context) {
  // Leave ordinary samples untouched. Round only the loudest overlaps,
  // including peaks from music, narration and the returning room echo.
  const output = context.createWaveShaper()
  output.curve = Float32Array.from({length: 8193}, (_, i) => {
    const x = i / 4096 - 1, a = Math.abs(x)
    return a <= 0.58 ? x : Math.sign(x) * (0.58 + 0.18 * Math.tanh((a - 0.58) / 0.18))
  })
  output.oversample = '4x'
  output.connect(context.destination)
  return output
}
function bindSound() {
  if (!audio) return
  const delay = audio.createDelay(0.63),
    wet = audio.createGain(),
    filter = audio.createBiquadFilter()
  delay.delayTime.value = 0.279
  wet.gain.value = 0.167
  filter.frequency.value = 1622
  master.connect(duck)
  const output = mixOutput(audio)
  voice.connect(output)
  duck.connect(output)
  duck.connect(delay).connect(filter).connect(wet)
  wet.connect(output)
  wet.connect(delay)
}
// Stage the next nursery while entering the hospital. Keep its scene and
// animation bindings together, so the blackout only has to switch references.
function prepareNursery() {
  init(8)
  const cache = {
    world,
    lightRig,
    P,
    K,
    L,
    F,
    grand,
    hero,
    infant,
    hand,
    elbow,
    forearm,
    handspark,
    scenery,
    bells,
    heir,
  }
  prepared = () => {
    ;({
      world,
      lightRig,
      P,
      K,
      L,
      F,
      grand,
      hero,
      infant,
      hand,
      elbow,
      forearm,
      handspark,
      scenery,
      bells,
      heir,
    } = cache)
    C = 8
    reachAmt = 0
  }
  prepared.parent=currentParent()
  prepared.child=role
  world = new T.Scene()
}
function init(c, keepSong=false) {
  // A restart during the ward can leave a prebuilt nursery from
  // another family. Never restore that family's models or joints.
  if(prepared && (prepared.parent!==currentParent() || prepared.child!==$('role').value))
    prepared=null
  if (menu.classList.contains('listening')) stopPrologue()
  if (c === 7 && !prepared) prepareNursery()
  hush()
  cradleAge = 0
  beatGlow = 0
  const finalRoom = c === 8
  if (finalRoom) c = 0
  bells = []
  melodyStep = -1
  if (!c && !finalRoom && mode !== 'loop' && !keepSong) save.song = []
  lens = null
  contacts.clear()
  activeTouch = null
  pointer = null
  props = {}
  visit = {}
  cue.kind = ''
  guidance.key=null
  guidance.gleam=0
  if (c===0) guidance.confidence=0
  cue.last = cue.lift = null
  openness = discovered = 0
  startMotion()
  motion.armRest = motion.armRestSpeed = motion.relax = motion.relaxSpeed = 0
  motion.squeeze = motion.squeezeSpeed = motion.cup = motion.cupSpeed = 0
  motion.weight = 0
  motion.sway = motion.pull = motion.open = 0
  motion.swaySpeed = motion.pullSpeed = motion.openSpeed = 0
  motion.pack = null
  cue.age = holdTime = warmth = 0
  buttonDown = sustaining = false
  holdWarm = recover = restTime = waiting = guideAge = 0
  pressedLast = false
  joined = null
  scenery = []
  weather = []
  doorParts = []
  marked = false
  role = $('role').value
  shot = -1
  ghost = ride = cycleYaw = choice = rock = openDoor = 0
  seed = 990 + c
  flashback =
    c === 6
      ? moments
          .slice(0, 3)
          .map((url, j) => {
            if (!url) return null
            if (photosInRun[j]) return photosInRun[j]
            let i = new Image()
            i.src = url
            return i
          })
          .filter(Boolean)
      : []
  if (c === 2) save.colors = []

  const sharedMaterials=new Set(Object.values(mats))
  const sharedShapes=new Set([cube,sphere,cylinder,...Object.values(geo)])
  const disposed=new Set()
  world.traverse((o) => {
    if (o.material && !sharedMaterials.has(o.material) && !disposed.has(o.material)) {
      disposed.add(o.material)
      if (o.material.map && ![halo, penumbra].includes(o.material.map)) o.material.map.dispose()
      o.material.dispose()
    }
    if(o.isSkinnedMesh)o.skeleton.dispose()
    if(o.geometry && !o.isSprite && !sharedShapes.has(o.geometry) && !disposed.has(o.geometry)){
      disposed.add(o.geometry)
      o.geometry.dispose()
    }
    if (o.shadow) o.shadow.dispose()
    if (o.isInstancedMesh) o.dispose()
  })
  C = c
  if (world.background && world.background !== horizon) world.background.dispose()
  world.clear()
  delete world.userData.district
  delete world.userData.gravel
  delete world.userData.shell
  hint = release = false
  stage = progress = t = u = beat = fade = 0
  next = time + 0.5
  held = false
  ready = false
  baby = bike = partner = null
  if (!finalRoom && C < 8) {
    if (mode !== 'loop') save.done = false
    if (C) delete save.nursery
    save.chapter = C
    persist()
  }
  if (finalRoom && prepared) {
    prepared()
    prepared = null
    ambience()
    return
  }
  let street = C == 3 || C == 4,
    hosp = C >= 7,
    father = $('role').value == 'Father'
  world.background =
    C === 0
      ? horizon
      : paint(1250, 780, (ctx, w, h) => {
          let shades = [
            [],
            ['#f7d89b', '#805c42', '#41343a', '#1a1a2d'],
            ['#ffe0a4', '#a5704e', '#4c3742', '#201f33'],
            ['#ffe6af', '#d7a18b', '#7d7185', '#3d485f'],
            ['#ffdc89', '#cf7c43', '#7e4652', '#38283e'],
            ['#937579', '#4a4760', '#242840', '#10192b'],
            ['#f3af74', '#975057', '#583043', '#20192e'],
            ['#e8c1a2', '#785d66', '#384257', '#151d31'],
            ['#ffce86', '#8c5e45', '#483244', '#191b32'],
          ][C]
          ctx.fillStyle = shades[3]
          ctx.fillRect(0, 0, w, h)
          lightwash(ctx, w * 0.48, h * 0.46, 749, 618, ...shades)
          for (let j = 0; j < 121; j++) {
            let x = random() * w,
              y = random() * h,
              r = random() * 18
            lightwash(ctx, x, y, r, r, '#ffebb719', '#ffe0ab00')
            oval(ctx, x, y, 0.9, 0.9, '#ffeebe85')
          }
          cloudBank(ctx, w, h, 0.14)
          noise(ctx, w, h, 6)
        })
  const sky = new T.HemisphereLight(
    C === 5 ? 0xafbfdc : C === 6 ? 0xffcc9d : 0xf4ebff,
    0xc4abd4,
    street ? 1.75 : C === 5 ? 0.74 : C === 1 || C === 2 ? 1.57 : 1.23,
  )
  if (C === 7) sky.color.setHex(0xc4e4ff)
  world.add(sky)
  let sun = add(
    world,
    new T.DirectionalLight(
      C === 5 ? 0x9eaed5 : C === 4 || C === 6 ? 0xffc68d : 0xffebd4,
      street ? 2.1 : C === 5 ? 0.57 : C ? 1.16 : 0.85,
    ),
    -4,
    7,
    3,
  )
  const rim = add(
    world,
    new T.DirectionalLight(C === 5 || !C ? 0xb5c9ff : 0xffdfa9, street ? 1.03 : 0.84),
    1.8,
    2.33,
    -5,
  )
  if (C === 7) {
    sun.color.setHex(0xe2f4ff)
    rim.color.setHex(0xcce8ff)
  }
  lightRig = {
    sky,
    sun,
    top: sky.color.clone(),
    bottom: sky.groundColor.clone(),
    strength: sun.intensity,
    amber: new T.Color(1.02, 0.62, 0.24),
    bounce: new T.Color(0.82, 0.4, 0.15),
    family: familyLights(),
  }
  sun.castShadow = true
  const extent = street ? 9 : C === 0 ? 3.55 : 5.55
  Object.assign(sun.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent, far: 24 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.setScalar(compactGPU?1024:2048)
  sun.shadow.bias = -0.00014
  sun.shadow.normalBias = 0.023
  L = add(world, new T.PointLight(0xffcb80, 6, 6), 0, 2, 1)
  F = add(world, new T.PointLight(0xffad61, 0, 4), -1, 2, 1)
  if (!C) {
    bookend(finalRoom ? 8 : 0)
    ambience()
    return
  }
  ambience()
  street ? outdoors() : home()
  if (C === 1) stage = -3
  if (C === 5) stage = -1
  P = actor(
    ...[
      [0, 0.71],
      [-1.54, 1],
      [-1.74, 0.88],
      [-5, 0.95],
      [-5.86, 1.04],
      [-1.9, 1],
      [-1.93, 1.34],
      [-2.6, 1.51],
      [-1.09, 0.28],
    ][C],
    C >= 7 ? 0.94 : 1,
    false,
    C >= 7 ? 0xdbc8af : C >= 5 ? 0x967c70 : dark,
    green,
    true,
    C === 7,
  )
  {
    K = actor(
      ...[
        [0, 0],
        [0.14, 0.37],
        [0.97, 0.4],
        [-4, 0.44],
        [-5.25, 0.7],
        [0.77, -1.39],
        [1.2, 0.19],
        [father ? -.468 : .656, father ? .015 : -.13],
        [0.25, 0.34],
      ][C],
      [0, 0.45, 0.55, 0.65, 0.76, 0.88, 1, 1, 1][C],
      true,
      0x633432,
      honey,
      C >= 5 && !father,
      C === 7 && father,
    )
    if (C === 3) box(0, 0.91, -0.29, 0.56, 0.7, 0.32, rust, K.body, 0.14)
    if (C === 7) {
      // The couple trade places. The father stands beside the mother on either route.
      partner = actor(father ? .763 : 2.164, father ? -.22 : -.19, 1, false, oak, 0x8099a2, father, !father)
      let patient = father ? partner : K
      patient.pos.y = 0.45
      // The quilt supplies the contour of the covered legs.
      for (const leg of patient.legs) leg.visible = false
      fitParent(partner,father?'Mother':'Father',{bed:father})
    }
    fitParent(P,currentParent(),{years:parentYears[C]})
    if(C>=6)fitParent(K,role,{bed:C===7 && !father})
    if(C===7 && father)prepareSupportHand()
  }
  if (C == 2 || C == 5 || C == 6) {
    blocks = [rust, green, honey].map((c, i) => box(-0.37 + i * 0.47, 0.22, 1.42, 0.38, 0.38, 0.38, c))
    // Enough room to get a hand behind the first cube without
    // pulling it through the knees on the way up.
    if(C===2){blocks[0].position.z=1.735;blocks[1].position.z=1.537}
    if (C >= 5) blocks.forEach((b, i) => b.position.set(-2.55 + i * 0.4, 0.2, -0.1))
    if (C == 6) {
      props.slots = [new V(.083,.682,.974), new V(.098,.863,.554)]
      // Fold the flaps down the unoccupied sides. Both people can
      // lean in from the ends without cutting through a flap.
      box(.149,.3,.77,.688,.6,.87,0xbe8651)
      box(.149,.61,.77,.635,.04,.78,oak)
      for(const i of [-1,1])box(.149,.465,.77+i*.49,.688,.312,.032,honey).rotation.x=-i*.302
    }
  }
  decorate()
  propSet()
  sparks()
  neighbourhood()
  batchRoom()
}
// A small sequence of one-off invitations for each room. The child acts
// independently between invitations. Only the scenes with a hold need input.
let visit = {},
  props = {},
  joined = null,
  holdWarm = 0,
  restTime = 0,
  recover = 0,
  waiting = 0,
  pressedLast = false,
  guideAge = 0
function movable(o) {
  o.userData.moving = true
  return o
}
function propSet() {
  if (C === 1) {
    props.newMark = box(2.28, .936, -2.72, 0.16, 0.027, 0.047, rust)
    props.newMark.visible = !!save.measured
  }
  if (C === 1 || C === 2 || C === 5 || C === 6) {
    gallery()
  }
  if (C===1 || C===2) {
    for(const item of C===1?[marble]:blocks){
      const shadow=shade(0,0,.72,.61,.58,.032)
      scenery.push(()=>{
        shadow.position.set(item.position.x,.032,item.position.z)
        const gap=Math.max(0,item.position.y-.22)
        shadow.material.opacity=.72*Math.exp(-gap*4.7)
        shadow.visible=gap<.86
      })
    }
  }
  if (C === 2) {
    props.palette = [rust, green, honey].map((c, i) => {
      const g = group(-0.46 + i * 0.4, 0.101, 1.858)
      g.rotation.z = pi / 2
      cyl(0, 0, 0, 0.058, 0.305, c, g)
      cyl(0, -0.079, 0, 0.06, 0.043, linen, g)
      g.visible = false
      return g
    })
  }
  if (C === 3) {
    const lunch = (props.lunch = group(-5.13, 0.18, 1.47))
    lunch.scale.setScalar(0.8)
    box(0, 0, 0, 0.482, 0.24, 0.32, 0x588176, lunch)
    box(0, 0.13, 0, 0.494, 0.066, 0.342, cream, lunch)
    for (const i of [-1, 1]) box(i * 0.101, 0.216, 0, 0.032, 0.12, 0.044, honey, lunch)
    box(0, 0.274, 0, 0.232, 0.036, 0.044, honey, lunch, 0.012)
    // A tied name tag trails the lunchbox, then settles against the lid.
    const tag = group(.109,.258,.04,lunch)
    rod(tag,[0,0,0],[.046,-.07,.13],.01,walnut)
    box(.052,-.153,.155,.135,.178,.017,linen,tag,.008)
    box(.052,-.124,.166,.09,.017,.009,rust,tag)
    box(.052,-.168,.166,.07,.013,.009,green,tag)
    animateSet(tag, now=>{
      const moving = visitName()==='pack' || visitName()==='strap'
      const swing = moving ? sin(pi*cl((visit.age-3)/7)) : K.motion.lift || 0
      tag.rotation.z = reducedMotion.matches || $('still').checked ? 0 : swing*.49*sin(now*5.8)
      tag.rotation.x = -.19 - .28*Math.abs(tag.rotation.z)
    })
    props.flower = group(-2.52, 0, 1.798)
    cyl(0, 0.2, 0, 0.017, 0.4, green, props.flower)
    for (let j = 0; j < 6; j++)
      ball(0.082 * sin(j * 1.047), 0.43 + 0.082 * cos(j * 1.047), 0, 0.061, 0.061, 0.04, milk, props.flower)
    ball(0, 0.43, 0.036, 0.066, 0.066, 0.048, honey, props.flower)
  }
  if (C === 5) {
    const pot = (props.pot = group(-1.89, 0.829, 1.95))
    pot.rotation.order = 'YXZ'
    pot.rotation.y = pi
    mesh(pot,(geo.potHandle ??= new T.TorusGeometry(.118,.023,7,18)),0x527b70,-.182,.177,0,1,1,1)
    ball(0, 0.16, 0, 0.218, 0.171, 0.2, 0x527b70, pot)
    cyl(0, 0.328, 0, 0.112, 0.055, walnut, pot)
    rod(pot, [0.145, 0.147, 0], [0.32, 0.31, 0], 0.044, 0x527b70)
    for (let i = 0; i < 2; i++) {
      let cup = (props['cup' + i] = group(-2.32 - i * 0.29, 0.927, 2.08))
      const color = i ? linen : honey
      const wall = new T.MeshLambertMaterial({color,side:T.DoubleSide})
      add(cup,new T.Mesh(geo.teaWall ??= new T.CylinderGeometry(.112,.088,.208,24,1,true),wall))
      cyl(0,-.098,0,.089,.013,color,cup)
      mesh(cup,geo.teaRim ??= new T.TorusGeometry(.109,.008,6,24),cream,0,.104,0,1,1,1).rotation.x=pi/2
      mesh(cup,geo.teaHandle ??= new T.TorusGeometry(.055,.014,7,16),color,.107,0,0,1,1,1)
      const tea = cyl(0,.08,0,.105,.008,0x803b1c,cup)
      if (!i) {
        props.tea = tea
        tea.position.y = -.091
        const wisps = Array.from({length:6},()=>shine(0,0,0,.22,0,cup))
        scenery.push(now=>{
          const heat = cl((tea.position.y+.09)*6)
          wisps.forEach((w,j)=>{
            const q=(j/6+now*.47)%1
            w.position.set(q*.068*sin(now*2.3+q*5),.108+.47*q,.022*cos(j+now))
            w.material.opacity = .42*heat*sin(pi*q)*(1-.66*ease((t-(props.poured ?? t))/32))
          })
        })
      }
    }
    props.stream = group(0,0,0)
    for(let j=0;j<10;j++)cyl(0,0,0,1,1,0xc07732,props.stream)
    props.stream.visible = false
    const steam = Array.from({ length: 5 }, () => shine(0, 0, 0, 0.174, 0.3, pot))
    scenery.push((t) =>
      steam.forEach((s, i) => {
        const q = (i * 0.2 + t * 0.39) % 1
        s.position.set(0.316 + 0.049 * sin(t * 2 + i), 0.35 + 0.53 * q, 0)
        s.material.opacity = 0.36 * sin(pi * q)
      }),
    )
  }
  // The train's candle station stays in the same spot after moving day.
  if (C === 2 || C === 6) {
    const station = movable(group(2.42, 0, 2.37))
    box(0,.06,0,.62,.12,.54,walnut,station,.04)
    cyl(0,.15,0,.21,.06,honey,station)
    cyl(0,.31,0,.132,.28,milk,station)
    cyl(0,.47,0,.012,.052,walnut,station)
    const flame = glowMat(ball(0,.54,0,.048,.09,.048,honey,station),0xffedab)
    lantern(flame,null,[shine(0,.54,0,.84,.68,station)],.3)
    const pool = shine(0,.5,.04,1.52,0,station)
    const wick = group(0,.457,0,station)
    wick.add(flame)
    flame.position.y = .083
    animateSet(wick,now=>{
      const arrival = visitName()==='pushBack' ? ease((visit.age-4)/3)*(1-ease((visit.age-9)/2)) : 0
      const farewell = visitName()==='empty' ? ease((visit.age-3.4)/2.3)*(1-ease((visit.age-8)/2)) : 0
      const response = arrival+farewell
      pool.material.opacity = $('soft').checked ? 0 : .84*response
      wick.scale.y = 1+.36*response
      wick.rotation.z = $('still').checked || reducedMotion.matches ? 0 : (.1+.22*response)*sin(now*5.1)
    })
    for (const side of [-1,1]) cyl(side*.192,.445,0,.016,.56,walnut,station)
    cyl(0,.73,0,.225,.045,walnut,station)
    cyl(0,.78,0,.106,.066,honey,station)
    shade(2.42,2.37,.92,.8)
  }
  if (C === 6) {
    props.mark = group(2.28, 1.805, -2.71)
    // Follow the growing child up the jamb, pausing on the tiptoe mark.
    const sunspot = shine(2.28,1.08,-2.63,.61,0)
    scenery.push(()=>{
      const age = visitName()==='marks' ? visit.age : 0
      sunspot.position.y = .936+.869*ease((age-1.2)/2.8)
      sunspot.material.opacity = .63*ease(age/2)*(1-ease((age-7)/3))
    })
    props.frame = group(-1.78, .954, 2.01)
    props.frame.rotation.y = pi-.55
    box(0, 0, 0, 0.48, 0.344, 0.047, oak, props.frame)
    if (moments[0]) {
      const tex = new T.TextureLoader().load(moments[0])
      tex.colorSpace = T.SRGBColorSpace
      surface(props.frame, 0, 0, 0.03, 0.42, 0.28, tex)
    }
  }
}
// A little paper sky lives indoors while the child is small. The same
// five notes as the nursery window hang from the cloud like raindrops.
function paperSky() {
  // Leave headroom on the walk to the height chart, even at full swing.
  const mobile = group(1.18, 3.28, -2.166)
  // Fixed cantilever reaches the pivot of the swinging cloud.
  rod(world,[1.18,3.22,-2.928],[1.18,3.32,-2.166],.027,oak)
  cyl(1.18,3.254,-2.166,.012,.14,honey)
  const cloud = group(0, -0.27, 0, mobile)
  const blueGrey = 0x9dbfc1
  for (const [x, y, r] of [
    [-0.461, 0, 0.207],
    [-0.226, 0.122, 0.216],
    [0.04, 0.17, 0.3],
    [0.304, 0.057, 0.228],
    [0.488, 0, 0.154],
  ]) {
    ball(x, y, 0, r, r, 0.096, milk, cloud)
  }
  box(0, -0.075, 0, 1.121, 0.207, 0.19, milk, cloud, 0.085)
  for (let j = 0; j < 5; j++) {
    const x = (j - 2) * 0.238
    const cord = group(x, -0.116, 0, cloud)
    const h = [0.35, 0.639, 0.428, 0.748, 0.28][j]
    cyl(0, -h / 2, 0, 0.006, h, cream, cord)
    if (j === 1 || j === 3) {
      ball(0, -h, 0, 0.126, 0.126, 0.126, j === 1 ? blueGrey : rust, cord)
      const ring = mesh(
        cord,
        (geo.planetRing ??= new T.TorusGeometry(0.176, 0.014, 5, 24)),
        honey,
        0,
        -h,
        0,
        1,
        1,
        1,
      )
      ring.rotation.x = 1.51
      ring.rotation.y = 0.47
    } else {
      for (const theta of [-1, 1]) {
        const ray = box(0, -h, 0, 0.055, 0.198, 0.052, honey, cord, 0.014)
        ray.rotation.z = theta * pi * 0.25
      }
      ball(0, -h, 0, 0.055, 0.055, 0.055, cream, cord)
    }
    animateSet(cord, (t) => {
      cord.rotation.z = 0.09 * sin(1.47 * t + j)
      cord.rotation.y = 0.343 * sin(0.91 * t + j)
    })
  }
  animateSet(mobile, (t) => {
    mobile.rotation.y = 0.31 + 0.12 * sin(t * 0.6)
    mobile.rotation.z = 0.06 * sin(t * 0.92)
  })
}

// A miniature house inside the house. The nursery quilt becomes the
// reading cushion, with the bear tucked under a roof of books.
function storyCorner() {
  if (C === 1 || C === 2) paperSky()
  const shelf = group(-2.98, 0, -2.5)
  box(0, 0.77, -0.18, 1.68, 1.54, 0.09, 0x5f4941, shelf)
  for (const i of [-1, 1]) {
    box(i * 0.828, 0.82, 0, 0.11, 1.64, 0.5, oak, shelf, 0.019)
    box(i * 0.455, 1.96, 0, 1.2, 0.115, 0.62, 0x9e4935, shelf, 0.022).rotation.z = -i * 0.613
    box(i * 0.455, 1.89, 0.324, 1.16, 0.046, 0.047, lightOak, shelf).rotation.z = -i * 0.613
  }
  for (const y of [0.102, 0.578, 1.108, 1.625]) box(0, y, 0.014, 1.7, 0.084, 0.526, timber, shelf, 0.012)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 10; j++) {
      const x = (j - 4.5) * 0.152
      if ((i === 2 && j > 5) || (i === 0 && j >= 6) || (i === 1 && j === 3)) continue
      const h = 0.25 + 0.123 * (0.5 + 0.5 * sin(13 * i + 8 * j))
      const c = [0x52636a, honey, 0x945344, green, cream, 0x7d8689][(i * 4 + j) % 6]
      const book = group(x, [0.144, 0.62, 1.15][i] + h / 2, 0.051 + 0.043 * sin(j * 4 + i), shelf)
      if (i === 1 && j === 2) {
        book.rotation.z = -0.34
        book.position.x += 0.064
        book.position.y += 0.012
      }
      box(0, 0, 0, 0.128, h, 0.318, c, book, 0.008)
      box(0, 0.079, 0.161, 0.104, 0.017, 0.008, 0xe8c086, book)
      if (j % 3 === 0) box(0, -0.078, 0.161, 0.101, 0.012, 0.008, cream, book)
    }
  for (let j = 0; j < 3; j++) {
    const stack = group(0.467 + 0.034 * sin(j * 4), 0.202 + 0.116 * j, 0.06, shelf)
    stack.rotation.y = [0.072, -0.11, 0.19][j]
    box(0, 0, 0, 0.428, 0.116, 0.302, [green, rust, blue][j], stack, 0.01)
    box(0, 0, 0.021, 0.401, 0.079, 0.281, linen, stack, 0.007)
  }
  glowMat(ball(0.448, 1.357, 0.105, 0.16, 0.16, 0.151, honey, shelf), 0xffda75)
  shine(0.45, 1.373, 0.25, 0.69, 0.76, shelf)
  box(0.45, 1.187, 0.104, 0.236, 0.08, 0.263, walnut, shelf)
  ball(0, 1.889, -0.074, 0.229, 0.22, 0.067, 0x324459, shelf)
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      box(i * 0.058, 1.89 + j * 0.06, 0.003, 0.086, 0.093, 0.025, 0xffdd91, shelf, 0.008)
  shade(-3, -1.48, 2.49, 1.61, 0.8)
  fabric(ball(-3.056, 0.213, -1.535, 0.718, 0.234, 0.61, blue), 'stars')
  const pillow = fabric(box(-3.385, 0.54, -1.814, 0.573, 0.519, 0.242, cream, world, 0.078), 'stripe')
  pillow.rotation.set(-0.192, 0.71, 0.21)
  if (C !== 6) bear(-2.934, 0.422, -1.501, 0.86, 0.42)
}

// A low cork board for the child's first picture, still here years later.
const pictureWidth = 1.19,
  pictureHeight = (pictureWidth * 2) / 3
function gallery() {
  const board = (props.board = group(-3.826, 1.55, 1.94))
  board.rotation.y = pi / 2
  box(0, 0, 0, 1.562, 1.158, 0.09, oak, board, 0.042)
  box(0, 0, 0.053, 1.425, 1.036, 0.031, 0xbf8960, board, 0.022)
  for (const side of [-1, 1]) {
    rod(board, [0, 0.841, 0], [side * 0.58, 0.551, 0], 0.013, walnut)
    ball(side * 0.52, 0.372, 0.108, 0.041, 0.042, 0.036, side > 0 ? honey : rust, board)
  }
  cyl(0, 0.833, 0.017, 0.043, 0.076, honey, board).rotation.x = pi / 2
  const scrap = (props.scrap = group(-0.23, 0.01, 0.076, board))
  scrap.rotation.z = 0.09
  box(0, 0, 0, 0.45, 0.651, 0.008, 0xffefc4, scrap)
  for (let i = 0; i < 4; i++) {
    ball(-0.135, 0.205 - 0.13 * i, 0.009, 0.021, 0.021, 0.005, green, scrap)
    box(0.04, 0.205 - 0.13 * i, 0.01, 0.223 - 0.04 * (i % 3), 0.014, 0.006, 0x927960, scrap)
  }
  ball(0, 0.294, 0.02, 0.035, 0.034, 0.028, rust, scrap)
  if (C >= 5 && save.sketch) {
    scrap.visible = false
    props.picture = pictureOn(board,0,0,0.079,pictureWidth,save.sketch)
    props.picture.material.color.multiplyScalar(0.775)
  }
}
function facing(a, b) {
  return Math.atan2(b.x - a.x, b.z - a.z)
}
function approachSpot(o, x, z, speed) {
  const d = Math.hypot(x - o.pos.x, z - o.pos.z)
  return +move(o, x, z, Math.min(speed, 0.18 + 2 * d))
}
function actList() {
  // [gesture, seconds, optional line, cue time in action seconds]. A response starts
  // with a short hold then plays out, so long presses are never mandatory.
  return {
    '0/2': [
      // An immediate release can leave most of the line still playing.
      // Leave room for the next observation before the sway starts.
      ['listen', $('narrate').checked
        ? Math.max(8, (clips.letGo?.duration || 0) + 1.35 + (clips.night?.duration || 0)) : 8],
      ['sway', 14],
    ],
    '0/3': [
      ['settle', settleTime, 'sleep', warning],
      ['sleeping', 7],
    ],
    '1/-3': [
      ['crawl', 12, 'crawl', 2.4],
      ['peekBack', 4.2],
    ],
    '1/0': [
      ['roll', 10, 'ball', 7.3],
      ['returnBall', 9],
      ['stand', 7.4],
    ],
    '1/3': [['surprise', 8.4], ['beckon', 4.5]],
    '1/4': [
      ['nestle', 11.8, 'hug', 0.55],
      ['measure', 16],
    ],
    '2/0': [
      ['train', 14],
      ['pushBack', 11, 'wood', 4.0],
    ],
    '2/4': [
      ['mess', 9, 'copy', 1.25],
      ['rebuild', 34],
      ['garden', 15],
      ['petals', 12],
    ],
    '2/6': [
      ['pin', 12],
      ['admire', 8, 'art', 0.35],
    ],
    '3/0': [
      ['pack', 12, 'school', 3.2],
      ['strap', 9],
      ['daisy', 14],
      ['gift', 10],
    ],
    '3/2': [['courage', 10, 'gate', 8.55]],
    '3/4': [['morning', 10]],
    '4/0': [
      ['check', 12],
      ['chime', 8, 'bell', 2.15],
      ['practice', 14],
    ],
    '4/2': [['steady', 2.1, 'seat', 0.28]],
    '4/3': [
      ['returnRide', 18, 'ride', 6.5],
      ['highFive', 10],
    ],
    '5/-1': [
      ['rain', 12.3],
      ['arrive', 13],
    ],
    '5/0': [
      ['brew', 14, 'sofa', 3.6],
      ['share', 13],
    ],
    '5/2': [['shoulder', 14]],
    '6/0': [
      ['album', 15, 'boxes', 4.1],
      ['wrap', 11],
    ],
    '6/2': [
      ['pick', 13, 'bear', 7.6],
      ['carry', 12],
      ['lastLook', 10],
    ],
    '6/5': [
      ['empty', 15, 'tidy', 7.55],
      ['marks', 11, 'door', 2.6],
      ['picture', 12],
      ['chair', 11],
    ],
    '7/0': [
      ['enter', 12],
      ['breath', 10],
    ],
  }[C + '/' + stage]
}
function interlude() {
  if (visit.stage !== stage) visit = { stage, list: actList(), index: 0, age: 0 }
  const item = visit.list?.[visit.index]
  if (!item) return false
  const [name, duration, line, cueAt] = item
  const automatic = [
    'crawl',
    'rain',
    'stand',
    'surprise',
    'peekBack',
    'returnBall',
    'pushBack',
    'admire',
    'morning',
    'steady',
    'returnRide',
    'arrive',
    'shoulder',
    'pick',
    'lastLook',
    'empty',
    'enter',
    'listen',
    'sleeping',
    'mess',
    'rebuild',
    'beckon',
    'nestle',
  ].includes(name)
  const p = P.pos,
    k = K.pos
  if (!visit.start) {
    visit.start = [p.clone(), k.clone()]
    visit.arrived = null
    if (name === 'pin') visit.rise = props.lastBend || 0
    if (name === 'returnRide') visit.waveEnd = K.arms[1].userData.fore.localToWorld(new V(0,-.294,0))
    visit.eyeStroke=null
    visit.running = automatic
    visit.tapped = !automatic && visit.buffered===visit.index
    visit.buffered = null
    visit.wait = 0
    visit.wasHeld = false
    visit.steer = visit.steerSpeed = 0
    visit.lastSide = visit.swings = 0
    visit.railSpeed = 1
    visit.driving = false
    visit.lastWheel = 0
    if (name === 'brew') here('kettle', 0.061)
    if (name === 'arrive') here('hinge', 0.08)
    if (name === 'steady') here('cloth', 0.11)
    if (name === 'nestle') remember(1)
    if (name === 'pin') remember(2)
    if (name === 'empty') K.root.visible = false
  }
  visit.wait += dt
  if (!visit.running && (held || visit.tapped) && visit.wait > 0.67) {
    visit.running = true
    visit.tapped = false
  }
  hint = !visit.running && visit.wait > 0.65
  release = false
  focus = K
  const before = visit.age
  const pressed = held && !visit.wasHeld
  // Tell the night memory during the quiet listen, leaving the next
  // gesture free for the rocking line even on a fast playthrough.
  if (!C && (name === 'listen' || name === 'sway')) {
    visit.quiet = speaking || pendingLine ? 0 : (visit.quiet || 0) + dt
    if (name === 'listen' && visit.running && visit.age >= 1.6 && visit.quiet >= 1.15 && !heard.has('night')) say('night')
  }
  if (!C && name === 'sway' && !save.generation && $('hints').checked && visit.running && visit.age < 6 && visit.quiet >= 0.55) {
    if (!speaking && !pendingLine && !heard.has('sweep')) say('sweep')
  }
  visit.wasHeld = held
  if (visit.running && held && (name === 'sway' || name === 'train')) {
    sustaining = true
    if (name === 'sway' && Math.abs(motion.x) > 0.43 && Math.sign(motion.x) !== visit.lastSide) {
      visit.lastSide = Math.sign(motion.x)
      visit.swings++
    }

  }
  if (visit.running) {
    // Movement shapes the action. A short touch commits the gesture, and
    // moving with it can quicken the response without any timing penalty.
    visit.age +=
      dt *
      (name === 'sway'
          ? 1 + Math.min(.85, visit.swings * .22) * (1 - ease((before - 8) / 1.6))
          : 1 + (held && !automatic && name!=='settle' ? 0.23 * cl(pointerSpeed + Math.abs(axisInput())) : 0))
    // Keep the child in both arms until the player lifts. A short tap
    // still completes the movement without needing a sustained hold.
    if (held && (name === 'sway' || name === 'train') && visit.age >= releasePoint(name, duration)) {
      release = true
      visit.age = releasePoint(name, duration)
    }
    if (name === 'train' && before >= duration * 0.304 && before < duration * 0.808) {
      // Drive the story clock along the rail. Keep arm, axle and sound
      // positions in sync when a player pulls the train backwards.
      const along = cl(-motion.x - 0.38 * motion.y)
      if (!visit.driving && motion.reach > 0.1) {
        visit.driving = true
        motion.recent = 1.2
      }
      const manual = held && motion.reach > 0.1 && (motion.recent > 0 || along > 0.98)
      const goal = duration * (0.304 + 0.504 * (along > 0.98 ? 1 : along))
      // Two short integration steps at 60 Hz also handle slower displays.
      const count = Math.ceil(dt * 120)
      let pos = before
      for (let i = 0; i < count; i++) {
        const h = dt / count
        const velocity = manual ? T.MathUtils.clamp((goal - pos) * 10, -7.4, 6.6) : 1
        visit.railSpeed = mix(visit.railSpeed, velocity, -Math.expm1(-24 * h))
        pos += h * visit.railSpeed
      }
      visit.age = Math.max(duration * 0.304, pos)
      if (manual && along > 0.98 && goal - visit.age < 0.025) visit.age = duration * 0.808
    }
  }
  if (name==='rain' || name==='surprise') eyeStroke(name,before)
  const age = visit.age,
    r = cl(age / duration),
    q = ease(r),
    arc = sin(pi * q)
  const through = (a, b) => ease((r - a) / (b - a))
  const cross = (n) => age >= n && before < n
  // Retry only inside the matching action. Never queue a stale observation.
  if (line && age >= cueAt && !(line === 'bear' && save.keepsake === 'block')) say(line)
  let [a, b] = visit.start
  let pw = 0,
    kw = 0,
    reach = 0,
    kr = 0,
    ky = 0,
    yaw = 0,
    tilt = 0,
    lean = 0,
    ps = 0,
    ks = 0,
    kn = 0,
    nod = 0.22,
    pWave = 0,
    kWave = 0,
    grip = false
  let pt = null,
    kt = null,
    pc = null
  function walkTo(x, z, v = 0.78) {
    if (visit.running) pw = approachSpot(P, x, z, v)
  }
  function childTo(x, z, v = 0.74) {
    if (visit.running) kw = approachSpot(K, x, z, v)
  }
  function faceEach() {
    yaw = facing(p, k)
    ky = facing(k, p)
  }
  function prop(m) {
    focus = m
    return m.getWorldPosition(new V())
  }
  const axis = cl(0.5 + (pointer ? pointer.x / W - 0.5 : axisInput() * 0.41))
  if (!C) {
    focus = hand
    rock += dt * (1.16 + pointerSpeed * 0.34)
    if (name==='sway' && visit.running) {
      if (cross(1) || cross(6) || cross(11)) here('creak', .046, 1+.2*sin(time))
      rock+=dt*.61
    }
    // A successful step makes no creak. Stay in the last pose through
    // the quiet interval and fade, even after the visits have ended.
    if(name==='settle' || name==='sleeping'){
      hero.userData.exitTime=name==='settle'?Math.min(age,settleTime):settleTime+age
      if(name==='settle')progress=q
    }
  } else {
    faceEach()
    switch (name) {
      case 'crawl': {
        const path = through(0, 0.675)
        k.x = 0.14 + 0.97 * sin(pi * path) + 0.21 * sin(2 * pi * path)
        k.z = 0.37 + (.874 - .60*ease((path-.5)/.49))*sin(pi*path) + .19*sin(2*pi*path)
        kw = +(r < 0.675)
        ky = facing(k,p)
        ks = 0
        kr = 1.26 * (1-through(.68,1))
        kn = 0
        reach = 0.98 * through(0.56, 0.91)
        break
      }
      case 'peekBack':
        kn=.25*through(.02,.24)*(1-through(.54,.68))
        kWave=+(r>.73)
        if(cross(duration*.69)) here('giggle',.082)
        break
      case 'surprise': {
        // Let the parent register the third landing before the hands rise.
        const turn=through(.05,.23)*(1-through(.71,.96))
        yaw=mix(1.51,.84,turn)
        ky=-1.27
        kr=1.24-.28*through(.67,.93)
        lean=.06*sin(age*3.4)
        nod=.26-.29*through(0,.09)+.14*turn+.28*through(.72,.95)
        break
      }
      case 'roll':
      case 'returnBall': {
        const back = name === 'returnBall',
          m = marble
        focus = m
        if (!visit.from) visit.from = m.position.clone()
        if (!back && r < .29) visit.aim = axis
        const to = back ? new V(-1.158, .22, 1.38) : new V(.26+(visit.aim ?? .5)*.74, .22, 1.03)
        const f = cl((r-.29)/.54)
        const roll = rugTravel(f)
        rollOnRug(mix(visit.from.x,to.x,roll),mix(visit.from.z,to.z,roll))
        // Get behind the ball before pushing. Keep the receiving hand there
        // until the outbound pass has actually left it.
        yaw = pi / 2
        ky = -pi / 2
        // The pass begins from the crouch already on the rug.
        // Reposition only after the ball has left the hand.
        if(!back && r>.67) walkTo(-1.66,1.28,.47)
        if (!back || r < 0.41) childTo((back ? visit.from.x : to.x) + 0.39, 0.93, 0.88)
        else childTo(0.14, 0.37, 0.58)
        tilt = 0.86 * (back ? through(0.56, 0.78) : 1 - through(0.35, 0.59))
        if ((!back && roll < 0.085) || (back && roll > 0.94))
          pt = m.position.clone().add(new V(-.174,.142,.008))
        if ((!back && roll > 0.91) || (back && roll < 0.06))
          kt = m.position.clone().add(new V(.184,.112,.012))
        if (cross(duration * 0.29)) here('rollBall', 0.18, back ? 1.08 : 0.96)
        break
      }
      case 'stand':
        // Clear the ball, then stand beside the toddler on the trailing side.
        if (age < 1.65) walkTo(-1.64, .9)
        else walkTo(-.09, .85)
        ks = 0
        kr = 1.34
        yaw = 1.72
        tilt = .15
        grip = r > .934
        k.y = 0
        break
      case 'beckon':
        // The toddler spots the parent, offers both arms and takes the
        // first uncertain step back before the adult can reach for them.
        ky = facing(k,p)
        yaw = facing(p,k)
        kWave = +(r < .21)
        kr = .54 + .99 * through(.16,.42)
        kn = -.29 * through(.13,.39)
        lean = .12 * sin(age * 2)
        reach = 1.15 * through(.53,.85)
        tilt = .38 * through(.49,.86)
        if (age > 2.62) childTo(p.x+.515,p.z,.16*ease((age-2.62)/.53))
        break
      case 'nestle':
        tilt = .43+.058*arc
        kr = 1.22
        lean = .11*sin(2.3*age)*arc
        reach = 1.18
        break
      case 'measure':
        ky=age<.68 ? facing(k,p) : facing(k,new V(2.3,0,-2.19))
        tilt=.45*(1-ease((age-.27)/.48))
        // Unfold both arms before turning away from the child's face.
        if(age>.94) childTo(2.3,-2.19,.414*ease((age-.94)/.53))
        // Leave room for the near sleeve as the child looks up and waves.
        if(age>.67)walkTo(1.915, -2.235, .61*ease((age-.67)/.45))
        else yaw=1.54
        if (r > 0.5 && !kw) {
          ky = 0.75
          yaw = 2.46
          tilt = .48*through(.46,.56)*(1-through(.78,.89))
          nod = .06-.15*through(.62,.84)
          if (r<.84 && !pw && cos(P.root.rotation.y-yaw)>.93) pt = new V(2.21+.14*through(.649,.69),.936,-2.67)
        }
        if (cross(11)) {
          props.newMark.visible = true
          here('cloth', 0.19)
          save.measured = true
          persist()
        }
        if (r > 0.75) kWave = 1
        break
      case 'train':
      case 'pushBack': {
        const back = name === 'pushBack',
          m = props.train
        focus = m
        // Send it between two waiting sets of hands, down a clear lane.
        const rail = through(0.304, 0.808)
        const travel = back ? 1 - rail : rail
        m.position.x = 0.543 - 2.19 * travel
        follow(visit, 'steer', !back && held ? axis - 0.5 : 0, 12)
        m.position.z = 2.366 + (0.054 + 0.17 * visit.steer) * sin(pi * travel)
        m.rotation.y = 0.082 * sin(2 * pi * travel)
        // Project each hub's travel onto its rolling direction. The
        // outside wheel travels farther, including on a reversed push.
        for(const axle of m.userData.axles){
          const pt=axle.getWorldPosition(new V())
          const prev=axle.userData.last
          if(prev){
            const heading=.5*(m.rotation.y+axle.userData.yaw)
            axle.rotation.z-=((pt.x-prev.x)*cos(heading)-(pt.z-prev.z)*sin(heading))/.083
          }
          axle.userData.last=pt
          axle.userData.yaw=m.rotation.y
        }
        if (!back) {
          walkTo(-2.07, 1.883, 0.821)
          childTo(1.872, 2.089, 0.919)
        } else if (r > .845) {
          walkTo(-1.04, 1.09, 0.862)
          childTo(0.99, 0.574, 1.18)
        }
        const ready = (back ? 1 : through(0.16, 0.271)) * (back ? 1 - through(0.8, 0.84) : 1)
        tilt = 0.86 * ready
        kn = 0.3
        reach = .63 * ready
        kr = .7 * ready
        yaw = 1.34
        ky = -1.32
        if (ready > 0.75 && travel > 0.84) pt = m.position.clone().add(new V(0.096, 0.511, 0))
        if (ready>.75 && travel<.066) kt = m.localToWorld(new V(1.089,.329,-.063))
        if (Math.abs(rail - visit.lastWheel) > 0.055) {
          here('wheel', 0.146, 1 + 0.07 * sin(time * 8))
          visit.lastWheel = rail
        }
        if (cross(4)) chime(back ? 587 : 440, 0.82, 0.04)
        break
      }
      case 'mess':
        if (cross(1)) here('laugh', 0.071)
        tilt = 0.42 * arc
        nod += 0.38 * arc
        pc = [P.body.localToWorld(new V(-0.11, 1.72, 0.26)), P.body.localToWorld(new V(0.25, 1.29, 0.38))]
        kWave = 1
        kn = -0.24
        break
      case 'rebuild': {
        // Keep the actual landing positions and the player's colour order.
        visit.pieces ??= blocks.map(block=>({
          start:block.position.clone(), spin:block.quaternion.clone(),
          // Preserve the face that landed on the rug. Turn only about up.
          square:squareBlock(block)
        }))
        const j=Math.min(2,Math.floor(age/10))
        const {start}=visit.pieces[j], beat=age-10*j
        const from=j ? new V(-.295,0,.26) : b
        const along=(a,d)=>ease((beat-a)/(d-a))
        // Back away first, find the next block, then come in square.
        k.x=mix(from.x,.36,along(0,.97))
        k.z=mix(from.z,start.z,along(j ? .89 : 0,2.17))
        k.x=mix(k.x,start.x+.405,along(1.92,2.48))
        k.z=mix(k.z,.26,along(4.68,6.53))
        k.x=mix(k.x,-.295,along(6.41,7.68))
        k.x=mix(k.x,.56,along(10,11.65))
        kw=1
        ky=mix(-pi/2,facing(k,p),along(11.1,12.35))
        yaw=facing(p,k)
        nod=.41-.17*along(3.41,4.95)+.09*sin(3*age)*along(11,14)
        kn=.46*(1-along(3.1,4.7))-.23*along(11,12.3)
        kWave=beat>12.22 && beat<13.58
        if(cross(10*j+8.65))here('clack',.069,1+.08*j,false,blocks[j].position)
        if(cross(32.25))here('giggle',.062)
        break
      }
      case 'garden':
      case 'petals': {
        const out = name === 'garden'
        const x = out ? 4.36 : 1.12,
          z = out ? 1.49 : 0.88
        childTo(x, z, 0.72)
        walkTo(out ? 3.72 : -1.11, out ? 1.14 : 1.05, 0.68)
        if (kw) ky = facing(k, new V(x, 0, z))
        yaw = pw ? facing(p, new V(x, 0, z)) : facing(p, k)
        if (!kw) ky = facing(k, p)
        if (!kw && out && visit.running) {
          visit.atFlowers ??= age
          const gather = ease((age-visit.atFlowers)/.84)*(1-through(.89,1))
          ky = facing(k,new V(4.54,.34,1.76))
          kn = .34*gather
          lean = .072*sin(time)*gather
          if(gather>.35) kt = new V(4.54,.34,1.76)
        }
        if (!out) {
          // Wait for both turns before reaching across the path.
          const turn=through(.075,.15)*(1-through(.215,.29))
          kr = .23 + .56*turn
          reach = .13 + .56*turn
          grip = r>.12 && r<.245
        }
        break
      }
      case 'pin': {
        focus = drawPad
        const turn = through(0.31, 0.46),
          walk = through(0.46, 0.756)
        yaw = mix(pi / 2, -1.2, turn) - 0.371 * through(0.742, 0.81)
        tilt = 0.72 + 0.5 * through(0.01, 0.116) - 1.22 * through(0.133, 0.315)
        nod = 0.32 - 0.24 * turn
        p.x = mix(a.x, -3.206, walk)
        p.z = mix(a.z, 1.94, walk)
        pw = +(r > 0.46 && r < 0.756)
        // The child goes around the turn, then watches from the other side.
        const follow = through(0.405, 0.81)
        k.x = mix(b.x, -2.54, follow)
        k.z = mix(b.z, 1.178, follow) - 0.32 * sin(pi * follow)
        kw = +(r > 0.405 && r < 0.81)
        ky = facing(k, drawPad.position)
        kn = 0.38 - 0.7 * through(0.09, 0.32)
        if (cross(1.62) || cross(10.7)) here('paper', 0.128)
        break
      }
      case 'admire': {
        const back = through(0.02, 0.26)
        p.x = a.x + 0.542 * back
        p.z = a.z + 0.22 * back
        pw = +(back > 0 && back < 1)
        yaw = ky = -1.57
        kn = -0.37
        nod = -0.02
        kWave = +(r > 0.16 && r < 0.66)
        pWave = +(r > 0.43 && r < 0.8)
        break
      }
      case 'pack':
      case 'strap':
      case 'daisy':
      case 'gift': {
        const food = name === 'pack' || name === 'strap',
          m = food ? props.lunch : props.flower
        const give = name === 'strap' || name === 'gift'
        if (!visit.from) visit.from = m.position.clone()
        focus = give ? K : m
        walkTo(food ? -4.87 : -2.85, food ? 0.985 : 1.36)
        childTo(food ? -4 : -2.18, food ? 0.44 : 1.04)
        const f = through(0.31, 0.82)
        const direction = facing(p, k)
        if (!give && !pw) yaw = mix(food ? -0.49 : 0.58, direction, f)
        const gripOffset = food ? 0.219 : 0.204
        // Carry the handle in an arc around the parent instead of cutting
        // straight through the body when the adult turns toward the child.
        const heading = give ? direction : yaw
        const offset = food ? 0.493 : 0.4
        const carryHeight = 1.084 - gripOffset
        const receive = new V(
          k.x - 0.31 * sin(direction),
          K.s * 1.24 - gripOffset,
          k.z - 0.31 * cos(direction),
        )
        if (give) m.position.lerpVectors(visit.from, receive, f)
        else if (r > 0.31) {
          const dist = mix(Math.hypot(visit.from.x - p.x, visit.from.z - p.z), offset, f)
          m.position.set(
            p.x + dist * sin(heading),
            mix(visit.from.y, carryHeight, f),
            p.z + dist * cos(heading),
          )
        }
        m.position.y += 0.035 * sin(f * pi)
        if (food)
          m.rotation.y = heading * through(0.31, 0.43) + (give ? direction * (1 - through(0.31, 0.43)) : 0)
        if (give && !food && r > .8) props.tucked=through(.8,.976)
        const link = m.position.clone().add(new V(0, gripOffset, 0))
        // Set the feet, then sink through the knees before picking up
        // lunch or the daisy. The shoulders lead the turn back to the child.
        if (!pw && visit.running) visit.arrived ??= age
        const bend = ease((age-(visit.arrived ?? age))/.63)
        if (!pw && (give ? r<.817 : bend>.52 && cos(P.root.rotation.y-yaw)>.88)) pt = link
        tilt = give ? .104+.39*f : bend*mix(.914,.108,f)
        kr = give ? 1.2 : 0.45
        kn = 0.23
        if (give && !food && r > 0.48 && !props.tucked) kt = link
        if (cross(duration * 0.63)) here('cloth', 0.18)
        if (name === 'gift') {
          visit.schoolX = k.x
          props.schoolX = k.x
          props.schoolZ = k.z
        }
        break
      }
      case 'courage':
        kr = 1.03
        grip = visit.running && r<.73
        kn = .18+.15*sin(age*1.4)
        tilt = 0.19
        ky = mix(-1,1.98,through(.62,.94))
        kr *= 1-through(.72,.94)
        break
      case 'morning':
        ky = 1.57
        yaw = 1.5
        reach = 1.21 * (1 - q)
        kWave = +(r < 0.56)
        break
      case 'check':
      case 'chime':
      case 'practice':
      case 'steady':
      case 'returnRide':
      case 'highFive': {
        const back = name === 'returnRide' || name === 'highFive'
        const bell = name === 'chime'
        const steady = name === 'steady'
        if (name === 'check' || bell) focus = bike
        ks = 1
        kr = 1.34
        ky = back ? -1.57 : 1.57
        k.y = 0.457
        if (!back && !steady){
          // Ease both riders down the path before the assisted ride.
          // Travel ends at the original start mark, with zero speed.
          const run=name==='practice'?through(.08,.945):0
          k.x=-5.25+1.25*run
          ride=k.x+4
          if(name==='practice'){
            p.x=k.x-.61
            pw=+(run>0 && run<1)
          }else walkTo(k.x-.61,1.04,.76)
        }
        if (bell) {
          if ((pressed && age > 0) || cross(2) || cross(3.6) || cross(6)) {
            here('bikeBell', 0.26, 1 + 0.022 * sin(time))
          }
          tilt = .15
          kn = 0.25
          if (pressed) props.ringTime = age
          const elapsed = age - Math.max(props.ringTime ?? -1, age>=6 ? 6 : age>=3.6 ? 3.6 : age>=2 ? 2 : -1)
          props.ring = ease((elapsed+0.02)/0.11)*(1-ease((elapsed-0.14)/0.31))
        } else if (back) {
          if (name === 'returnRide') {
            // Step aside before the front wheel arrives.
            if (r > 0.36) walkTo(a.x-0.64, 1.41, 0.6)
            const arc = pi * through(0.05, 0.29),
              path = through(0.29, 0.96)
            k.x = b.x - 0.51 * sin(arc) + (a.x - b.x - 0.39) * path
            k.z = b.z - 0.51 * (1 - cos(arc))
            cycleYaw = pi + arc
            ky = pi / 2 - cycleYaw
            ride = 18.73 + 0.51 * arc + (a.x - b.x - 0.39) * path
            if (cross(7)) here('laugh', 0.06)
          } else {
            ky = pi / 2
            reach = 0.19
            // Anticipate, meet palms once, then let the wrists recoil.
            grip = r > 0.12 && r < 0.61
            kWave = +grip
            kn = -0.13
            if (cross(3.48)) here('cloth', 0.14, 1.3)
          }
        } else {
          tilt = steady ? .15 * (1-through(0.14,0.52)) : .15
          kn = -0.1
        }
        yaw = facing(p, k)
        const bank = (name === 'practice' ? 0.14 : 0.034) * sin(time * 2.5) * (1 - q)
        alignCycle(bank)
        if (!back && (!pw || name==='practice') && Math.abs(p.x-k.x+.61)<0.06) {
          const lift = steady ? mix(props.seatLift ?? 0, 1, through(0,0.47)) : 0
          pt = saddlePoint(lift)
        }
        break
      }
      case 'rain':
      case 'arrive': {
        const rain=name==='rain'
        if(rain)childTo(2.66,-1.46,.31)
        else if(k.x>1.88 && k.z<-.68)childTo(1.94,-.61,.38)
        else childTo(1.38,-.59,.37)
        const turn=rain ? through(.24,.41)*(1-through(.76,.96)) : 0
        yaw=mix(yaw,.73,turn)
        nod=.11*turn
        ky=-1.04
        kn=.44+.056*sin(time*1.31)
        lean=.12
        break
      }
      case 'brew':
      case 'share': {
        const brew = name === 'brew',
          m = props.cup0
        k.y = -.064
        ks = 1
        ky = 0.35
        kn = 0.54
        focus = brew ? props.pot : m
        if (brew) walkTo(-1.79, 1.37, 0.54)
        else if (r>.204) walkTo(.217,-.794,.63)
        if (brew) {
          yaw = -.56
          tilt = .34+.188*through(.927,1)
          // A level lift, a sustained pour, then return the pot before
          // reaching for the cup. Anchor the stream at the moving lip.
          const lift = through(.24,.39)*(1-through(.76,.94))
          const tiltPot = through(.38,.49)*(1-through(.67,.77))
          const pot = props.pot
          pot.position.set(-1.89+.098*tiltPot+.258*through(.77,.921),.829+.45*lift,1.95+.13*lift+.071*through(.77,.921))
          pot.rotation.z = -.76*tiltPot
          pourTea(age-6.91)
          if (!pw && cos(P.root.rotation.y-yaw)>.9) {
            pt = pot.localToWorld(new V(-.276,.164,0))
            // Release the loop, clear the lid on its near side and take the
            // cup by its handle. The wrist never travels through the pot.
            const across=through(.916,1)
            pt.lerp(m.localToWorld(new V(.144,0,0)),across)
            pt.y+=.344*sin(pi*across)
            pt.z-=.312*sin(pi*across)
          }
        } else {
          // Finish the reach facing the table, then turn with the cup.
          if (!visit.from) visit.from = m.position.clone()
          if (r < .204) yaw = -.56
          tilt = (.34+.188*(1-through(.052,.181)))*(1-through(.07,.2))
          kn = 0.49 - 0.3 * q
        }
        break
      }
      case 'shoulder':
        p.y = -.117
        k.y = -.064
        ps = ks = 1
        ky = 0.35
        yaw = 0.25
        lean = 0.34 * q
        kn = 0.49 - 0.17 * q
        K.body.rotation.z = .27*q
        // Meet over the lap. Start both reaches during the lean and
        // carry the same clasp through the cut to the playable hold.
        grip = r>.19
        break
      case 'album':
      case 'wrap': {
        const m = props.frame
        focus = m
        walkTo(name === 'album' ? -1.3 : -.645, name === 'album' ? 1.38 : 0.99, 0.46)
        childTo(.941,1.19,.47)
        if (!visit.from) visit.from = m.position.clone()
        if (name==='album') {
          yaw = mix(-.55,facing(p,k),through(.43,.73))
          tilt = .46*through(.085,.18)*(1-through(.27,.45))
        } else {
          yaw = facing(p,new V(.07,0,.88))
          tilt = .474*through(.45,.81)*(1-through(.92,1))
        }
        nod = .39
        kn = 0.33
        break
      }
      case 'pick':
      case 'carry':
      case 'lastLook': {
        if (name==='pick') ky=mix(ky,-1.73,through(.03,.22)*(1-through(.49,.76)))
        if (name === 'pick' && r >= 0.67) props.taken = true
        if (!save.keepsake) save.keepsake = save.colors?.[0] === 1 ? 'block' : 'bear'
        const m = save.keepsake === 'bear' ? toy : blocks[1]
        if (!visit.from) visit.from = m.position.clone()
        // Let the child take the last step back from the doorway.
        if(name==='pick') childTo(.939,save.keepsake==='bear'?1.117:.722,.53)
        else if(name==='carry' || r<.33)childTo(3.036,-1.955,.56)
        else childTo(2.873,-1.767,.32)
        // Round the back corner of the carton before joining the child.
        if(name==='pick')walkTo(-.663,1.06,.51)
        else if(name==='carry' && p.z>.017)walkTo(-.663,.005,.66)
        else if(name==='carry' && p.x<1.62)walkTo(1.84,-.625,.657)
        else walkTo(2.56,-1.405,.635)
        // Resolve the keepsake after posing the child, including the
        // turn at the door. One arm stays wrapped around it in the hug.
        kn = 0.24
        tilt = name==='pick' ? .15 : 0
        if (name === 'lastLook') {
          // Look back from the door and open the free arm around the
          // parent before the embrace. The keepsake stays in arm zero.
          ky = facing(k,p)
          yaw = facing(p,k)
          kr=.16
          reach=.12
          kn-=.21*through(.18,.32)
        }
        break
      }
      case 'empty':
      case 'marks':
      case 'picture':
      case 'chair': {
        K.root.visible = false
        let [x, z] = {
          empty: [2.56, -1.405],
          marks: [2.09, -2.33],
          picture: [-3.27, 1.67],
          chair: [0.23, -.715],
        }[name]
        focus = name === 'picture' ? props.board : name === 'marks' ? props.mark : props.frame
        if (name === 'empty') hint = false
        if (!visit.running) {
          const side = axisInput(),
            along =
              axis[1] + Number(!!(keys.KeyS || keys.ArrowDown)) - Number(!!(keys.KeyW || keys.ArrowUp))
          if (Math.hypot(side, along) > 0.14) {
            yaw = pi / 4 + Math.atan2(side, along)
            pw = 1
            p.x = T.MathUtils.clamp(p.x + dt * 1.29 * sin(yaw), -2.73, 3.1)
            p.z = T.MathUtils.clamp(p.z + dt * 1.29 * cos(yaw), -1.87, 2.43)
          }
        }
        // Walk out past the armrest, across the gap behind the carton,
        // then approach the picture on the clear side of the table.
        if(name==='picture' && p.x>1.32 && p.z<-.60)
          walkTo(1.87-.68*ease((p.z+1.19)/.61),-.424,1.06)
        else if(name==='picture' && p.x>-.72 && p.z<.19)walkTo(-.86,-.46,1.13)
        else if(name==='picture' && p.x>-3.06 && p.z<1.36)walkTo(-3.105,1.02,1.14)
        else if(name==='chair' && p.x< -2.98 && p.z>1.14)walkTo(-3.27,1.118,.79)
        else walkTo(x,z,name==='picture' ? .88 : .815)
        if (visit.running || !pw) yaw = pw ? facing(p, new V(x, 0, z)) : name === 'picture' ? -1.55 : name==='marks' ? 3.04 : 2.7
        nod = name === 'chair' ? 0.43 : 0.08
        if (name === 'marks' && !pw) pt = new V(2.28,1.34+.45*through(.24,.5),-2.66)
        if (name === 'picture' && !pw && cos(P.root.rotation.y-yaw)>.95) {
          tilt=.12
          pt=props.board.localToWorld(new V(.092,-.084,.104))
        }
        // Save the photographs for the pause after the walk.
        ghost = 0
        break
      }
      case 'enter':
      case 'breath': {
        const father = role === 'Father',
          strain = sin(pi * r) ** 2
        if (name === 'enter') walkTo(father ? -1.69 : -.95, father ? .78 : .45, .28)
        yaw = 2.03
        ky = father ? 1.58 : -.2
        ks = father ? 0 : 1
        kr = .08
        kn = 0.31 * strain
        pose(partner, father ? 0.13 : -1.38, 0, .08, 0, father ? 1 : 0, 0, 0.27 * strain)
        break
      }
    }
    pose(P, yaw, pw, reach, pWave, ps, 0, nod)
    pose(K, ky, kw, kr, kWave, ks, lean, kn)
    // Stay on the rug until the single rise immediately before first steps.
    if (name==='crawl') toddlerRise(0,through(.69,.91))
    if (name==='peekBack') toddlerRise(0,1)
    if (name==='roll') toddlerRise(0,1-through(.005,.14)+through(.42,.67))
    if (name==='returnBall') toddlerRise(0,1-through(.31,.44))
    if (name === 'train' || name === 'pushBack') {
      const crouched =
        (name === 'train' ? through(0.164, 0.292) : 1) *
        (name === 'pushBack' ? 1 - through(.766,.84) : 1)
      childBend(crouched, 0.716 * crouched)
    }
    if (name==='garden' && !kw && visit.atFlowers!=null) {
      const gather = ease((age-visit.atFlowers)/.84)*(1-through(.89,1))
      childBend(gather,.64*gather)
    }
    if (name === 'stand') {
      // Both palms on the rug, then rise once the parent is beside the child.
      toddlerRise(through(.17,.9))
      K.head.rotation.x-=.14*through(.73,.91)
      // Carry the chin lift into the first assisted stride.
      K.motion.pitch = K.head.rotation.x
      if(r>=.90)toddlerBalance(through(.9,1))
    }
    if (C===1 && stage>=3) toddlerBalance()
    if (name === 'pin' && visit.wait < 0.56) {
      const stand = 1 - ease(visit.wait / 0.56)
      childBend(visit.rise*stand,.98*visit.rise*stand)
      K.head.rotation.x -= .66*visit.rise*stand
    }
    // Ease the idle glance in and out, even when a player taps halfway
    // through it. It must not override the next gesture on the first tick.
    if (!visit.running || age<.37) {
      const invite = ease(visit.wait/.42)*(1-ease(age/.37)) *
        (.5+.5*sin(time*2.6))**3 * (.5+.5*cos(visit.wait*.76))**2
      K.head.rotation.y += 0.36 * sin(visit.wait * 1.2) * invite
      K.head.rotation.z += 0.14 * invite
      if (name !== 'stand' && K.root.visible && C < 6 && C !== 4 && C !== 5) K.arms[0].rotation.x -= 0.65 * invite
    }
    crouch(tilt)
    if (name === 'pin') {
      // Lift in front of the chest, then follow the actual shoulder turn.
      const lift = through(0.132, 0.327),
        press = through(0.806, 0.902)
      const center = P.root.localToWorld(new V(0, 1.16 + P.body.position.y, 0.47))
      center.y = Math.min(center.y, 1.19)
      const wall = props.board.localToWorld(new V(0, 0, 0.079))
      drawPad.position.set(0, 0.053, 1.03).lerp(center, lift).lerp(wall, press)
      drawPad.position.y += 0.088 * sin(pi * lift)
      // Root yaw is continuous over multiple revolutions. Use the
      // shortest turn while lifting so the two edges never swap hands.
      drawPad.rotation.set((-pi / 2) * (1 - lift), -pi/2 + Math.atan2(-cos(P.root.rotation.y),sin(P.root.rotation.y))*lift, 0, 'YXZ')
      drawPad.quaternion.slerp(props.board.getWorldQuaternion(new T.Quaternion()), press)
      props.scrap.visible = press < 0.57
      if (r < 0.964) {
        // Paper faces the holder, so the hands grip opposite local edges.
        pc = [1, -1].map((side) =>
          drawPad.localToWorld(new V(side * 0.277, mix(-0.41, 0.08, lift) + 0.14 * press, 0.032)),
        )
      }
    }
    if (C === 7) {
      bedsideGrip()
      settle(partner)
    }
    if (grip && C !== 4) join(1, 0, C === 1 ? 0.67 : 0.53)
    if (name==='courage') {
      // Uncurl the child's fingers first. Let the empty adult hand
      // linger at the same point before dropping back to their side.
      if (grip) visit.parting = joined.clone()
      else if (visit.parting && r<.97) {
        const palm=P.arms[1].userData.fore.localToWorld(new V(0,-.294,0))
        touch(P,1,palm.lerp(visit.parting,1-through(.8,.97)))
      }
    }
    if (pt && pt.distanceTo(P.pos) < 1.91) touch(P, ['train', 'pushBack', 'roll', 'returnBall', 'measure', 'marks'].includes(name) ? 0 : 1, pt)
    if (kt && kt.distanceTo(K.pos) < 1.96 * K.s) touch(K, ['roll','returnBall','train','pushBack'].includes(name) ? 1 : 0, kt)
    if (C === 3) {
      if (name === 'strap' && r > 0.45) carryLunch(through(0.815, 0.992))
      else if (name === 'daisy' || name === 'gift' || name === 'courage') carryLunch(1)
      else if (name === 'morning') props.lunch.visible = props.flower.visible = false
    }
    // Solve from this frame's shoulders after the walk and bend.
    if (name==='share') {
      const cup = props.cup0
      const lift = through(.048,.191), offer = through(.669,.91)
      const carry = P.body.localToWorld(new V(.104,1.114,.391))
      // Raise the cup on the clear side of the spout, draw it close, then turn.
      const swing=through(.09,.2)
      cup.position.lerpVectors(visit.from,carry,swing)
      cup.position.y=mix(visit.from.y,carry.y,lift)+.205*sin(lift*pi)
      cup.position.z-=.191*sin(swing*pi)
      cup.position.x-=.081*sin(swing*pi)
      cup.position.lerp(teaRest(),offer)
      // Turn the handle with the wrist, then present it to the child.
      const swivel=through(.116,.181)*(1-through(.493,.621))
      cup.rotation.y=T.MathUtils.clamp(P.root.rotation.y,0,pi)*swivel
      cup.position.y += .072*sin(offer*pi)
      // The cup stays upright. The tea surface lags the hand, with
      // sufficient freeboard for the small wave when the parent stops.
      props.tea.rotation.z = pendulum(props.tea.userData,cup.position,new V(1,0,0),.064,9,.129)*(1-through(.91,1))
      // Support the base until the nearer palm and the handle are secure.
      if (r<.784) {
        const pass=through(.622,.72)
        const hand = cup.position.clone().add(new V(.144-.109*ease((pass-.45)/.55),-.193*ease(pass/.69),.08*sin(pi*pass)+.057*pass))
        if(swivel>0)hand.copy(cup.localToWorld(new V(.145,0,0)))
        touch(P,1,hand)
      }
      if (r>.59) {
        const hand = cup.position.clone().add(new V(-.147,-.041,.018))
        const catchUp=through(.59,.686)
        const rest=K.arms[0].userData.fore.localToWorld(new V(0,-.294,0))
        touch(K,0,rest.lerp(hand,catchUp))
      }
      if (r>.765) holdTea()
    }
    if (name==='shoulder') {
      props.cup0.position.copy(teaRest(K.body.rotation.z))
      holdTea()
    }
    if (name==='album' || name==='wrap') {
      // Grip both edges before the lift. Keep the frame in front through
      // the turn, then tip the photo face up as the knees bend.
      const m = props.frame, lift = name==='album' ? through(.23,.406) : 1
      const lower = name==='wrap' ? through(.49,.84) : 0
      const carry = P.root.localToWorld(new V(0,1.196,.39))
      m.position.lerpVectors(visit.from,carry,lift).lerp(new V(.038,.664,.88),lower)
      m.rotation.set(mix(-.19*lift,-pi/2,lower),pi+mix(-.55,Math.atan2(sin(P.root.rotation.y),cos(P.root.rotation.y)),lift),0,'YXZ')
      if ((name==='album' && r>.135 && !pw && cos(P.root.rotation.y-yaw)>.96) || (name==='wrap' && r<.896)) {
        pc = [.213,-.213].map(x=>m.localToWorld(new V(x,-.043,.022)))
      } else if(name==='wrap'){
        const out=through(.896,.995)
        pc=[.213,-.213].map(x=>m.localToWorld(new V(x,-.043,.022)).add(new V(-.379*out,.104*sin(pi*out),0)))
      }
    }
    if (pc) pc.forEach((v, i) => touch(P, i, v))
    if (C===6 && ['pick','carry','lastLook'].includes(name)) {
      if(name==='pick'){
        const stoop = through(.15,.32)*(1-through(.39,.611))
        childBend(.71*stoop,.515*stoop)
      }
      if(name==='lastLook')goodbyeHug(through(.27,.55),through(.425,.697),0)
      carryKeepsake(visit.from,name==='pick' ? through(.39,.67) : 1)
    }
    if (name==='rebuild') rebuildTower(age)
    if (name==='nestle') embraceToddler()
    if (name==='measure' && age<.63) embraceToddler(1-ease(age/.63))
    if (name==='rain') rubEyes(age-4.92,4.42)
    if (name==='surprise') {
      const wonder=through(0,.055)*(1-through(.11,.18))+.72*through(.73,.8)*(1-through(.88,.99))
      for(const [i,eye] of P.eyes.entries()){
        eye.scale.y*=1+.45*wonder
        P.head.userData.brows[i].position.y+=.032*wonder
        P.head.userData.smile[i].rotation.z+=(i?1:-1)*.21*through(.69,.94)
      }
      rubEyes(age-1.27,4.82)
    }
    if (name==='peekBack') {
      // Imitate the parent by hiding, then opening both hands for the reveal.
      const cover=through(.02,.24)*(1-through(.54,.68))
      if(cover>0) for(let j=0;j<2;j++){
        const palm=K.arms[j].userData.fore.localToWorld(new V(0,-.298,0))
        const lid=K.head.localToWorld(new V(j ? .093 : -.093,-.05,.255))
        touch(K,j,palm.lerp(lid,cover))
      }
    }
    if (C === 4) {
      pedalPose(kWave,0)
      // Catch the approaching rider with the free hand. Keep it
      // against the near shoulder blade through the high five.
      const support=name==='returnRide' ? through(.805,.935) : name==='highFive' ? 1 : 0
      if(support){
        const rest=P.arms[1].userData.fore.localToWorld(new V(0,-.294,0))
        const back=K.body.localToWorld(new V(-.21,1.26,-.167))
        touch(P,1,rest.lerp(back,support),new V(.59,-1,-.12))
      }
      if (name==='returnRide' && visit.wait<.94) {
        // Finish the wave with the bike still. Lower the palm over the
        // grip in a shallow arc before the wheels start turning again.
        const land = ease(visit.wait/.94)
        const palm = bike.localToWorld(new V(.391,1.26,-.211))
        palm.lerp(visit.waveEnd,1-land)
        palm.y += .075*sin(pi*land)
        touch(K,1,palm)
      }
      if (name === 'chime') {
        // Let the rider reach inward to ring the bell while the adult
        // keeps the saddle steady and the far hand stays on its grip.
        const press = props.ring
        touch(K,0,bike.localToWorld(new V(0.391,1.26+0.083*press,0.211-0.096*press)))
        K.head.rotation.x += 0.09*press
        K.head.rotation.y = mix(K.head.rotation.y,-.54,through(.79,.96))
      }
      if(name==='highFive') {
        const look = ease(visit.wait/.67)
        K.head.rotation.y = mix(K.head.rotation.y,-1.27+.14*sin(pi*through(.27,.57)),look)
        K.head.rotation.x = mix(K.head.rotation.x,-.12+.14*sin(pi*through(.37,.58)),look)
      }
      if(name==='steady') K.head.rotation.y = mix(K.head.rotation.y,-.52,ease(visit.wait/.42)*(1-q))
      // Offer the high five while waiting. Keep the other palm on the bar.
      if (name==='highFive' && r <= .12) {
        const offer = ease((visit.wait-.12)/.54)
        const bar = bike.localToWorld(new V(.391,1.26,.211))
        const raised = K.body.localToWorld(new V(-.52,1.61,.21))
        touch(K,0,bar.lerp(raised,offer))
      }
      if (name === 'highFive' && grip) {
        const meet = through(0.284,0.346) * (1-through(0.356,0.425))
        const rebound = sin(pi*through(0.37,0.55))
        const point = K.arms[0].getWorldPosition(new V()).lerp(P.arms[0].getWorldPosition(new V()),0.46)
        point.x += 0.158
        point.y += 0.154 + 0.059*meet
        const gap = 0.033 + 0.121*(1-meet) + 0.048*rebound
        const rise = through(0.12,0.25)*(1-through(0.47,0.61))
        // Return to the grip as the hands separate. Ending the gesture
        // on the raised target would snap the wrist back in one frame.
        const free = K.body.localToWorld(new V(-.52,1.61,.21))
        free.lerp(bike.localToWorld(new V(.391,1.26,.211)),through(.42,.58))
        touch(K,0,free.lerp(point.clone().add(new V(0,0,-gap)),rise))
        const offer = P.arms[0].userData.fore.localToWorld(new V(0,-.298,0))
        touch(P,0,offer.lerp(point.add(new V(0,0,gap)),rise))
      }
      if (name==='practice') {
        const look = mix(-.54,-.67,ease(visit.wait/.6))
        K.head.rotation.y = mix(look,K.head.rotation.y,q)
      }
    }
    settle(P)
    settle(K)
  }
  // A fast drag can finish a gesture before the candle finishes speaking.
  // Stay in the embrace, at the kettle or with the photo for the last words.
  if (r >= 1 && ['hug', 'school', 'sofa', 'boxes'].includes(line) &&
      (speaking?.lineId === line || pendingLine === line)) return true
  if (r >= 1) {
    held = false
    previous = null
    visit.index++
    visit.wait = 0
    visit.running = visit.tapped = false
    visit.age = 0
    visit.start = null
    visit.from = null
    u = 0
    if (name === 'carry') persist()
    if (name === 'sway') nurseryMark('window')
    if (name === 'sleeping') progress = 1
  }
  return true
}
function axisInput() {
  return axis[0] + Number(!!(keys.ArrowRight || keys.KeyD)) - Number(!!(keys.ArrowLeft || keys.KeyA))
}

// Lean from the seated hips. The feet and the tea stay level.
// Integrate the spout's flow after the flight to the tea surface. Once
// the kettle tips upright the last part continues falling into the cup.
function pourTea(seconds) {
  const {tea,stream,pot,cup0} = props
  const origin = pot.localToWorld(new V(.32,.31,0))
  const gravity=10.9, speed=.42
  const span=2.16, edge=.23
  const integral=x=>x<=0 ? 0 : x>=edge ? x-edge*.5 : x*x/(2*edge)
  const level=x=>cl((integral(x)-integral(x-span+edge))/(span-edge))
  const flight=y=>(Math.sqrt(speed**2+2*gravity*Math.max(0,origin.y-cup0.position.y-y))-speed)/gravity
  // Iterate for the rising surface. The delay shortens as the cup fills.
  let y=-.091
  for(let i=0;i<4;i++)y=mix(-.091,.08,level(seconds-flight(y)))
  tea.position.y=y
  const end=Math.min(seconds,flight(y)), start=Math.max(0,seconds-span)
  stream.visible=end>start
  if(!stream.visible)return
  props.poured ??= t
  const point=q=>new V(origin.x-.41*q,origin.y-speed*q-gravity*q*q*.5,origin.z)
  let from=point(start)
  for(const [i,link] of stream.children.entries()){
    const q=mix(start,end,(i+1)/stream.children.length)
    const to=point(q)
    const at=seconds-q+.5*(end-start)/stream.children.length
    const flow=cl(Math.min(at,span-at)/edge)
    spanLink(link,from,to)
    // Conservation of volume narrows the stream as it accelerates.
    link.scale.x=link.scale.z=.023*Math.sqrt(flow*speed/(speed+gravity*q))
    from=to
  }
}

function teaRest(lean=0) {
  const rest=C===5 && stage===3 ? ease(u/3.62) : 0
  return new V(.934-.74*lean+.048*rest,.906-.073*rest+.009*sin(time*1.7),-.967+.12*lean+.03*rest)
}
function holdTea(){
  touch(K,1,props.cup0.localToWorld(new V(.145,0,0)))
}

// Sweep the first two blocks out in front of the knees before
// passing them across. A straight lift would take them through
// the elbow. A partial lift waits in the hands until the next press.
function stackBlock(block, layer, amount) {
  const q = ease((amount-.174)/.826)
  const arc = sin(pi*q)
  block.position.lerpVectors(block.userData.from,new V(.075,.22+layer*.38,.588),q)
  if(block.userData.from.x<0) {
    // Lift clear of the green block first. Keep the near corner away
    // from the shoulder as the second hand comes under the far edge.
    const swing=ease((q-.213)/.273)
    block.position.x=mix(block.userData.from.x,block.position.x+(.432-.078*layer)*arc,swing)
    block.position.z+=.091*sin(pi*cl(q/.56))**2
    // Only sweep forward once the lower edge is above its neighbour.
    block.position.x+=.145*ease((q-.174)/.15)*(1-ease((q-.32)/.146))
  } else if(block.userData.from.x<.3) {
    block.position.x+=.197*arc*ease((q-.128)/.22)
  } else {
    block.position.x=mix(block.userData.from.x,block.position.x,ease((q-.12)/.27))
  }
  block.position.y += .63*arc
  block.rotation.y = .16*arc
}
// A hanging load reacts to the acceleration of the hand that holds it.
// Integrate a damped pendulum in the plane of travel. Reset on a cut.
function pendulum(state,anchor,axis,length,damping,limit) {
  const d=state.pendulum ??= {p:anchor.clone(),v:new V(),angle:0,rate:0}
  const velocity=anchor.clone().sub(d.p).divideScalar(Math.max(dt,.001))
  d.p.copy(anchor)
  if(velocity.length()>6 || dt<=0){
    d.v.set(0,0,0)
    return d.angle=d.rate=0
  }
  const last=d.v.dot(axis)
  d.v.lerp(velocity,response(12))
  const acceleration=T.MathUtils.clamp((d.v.dot(axis)-last)/dt,-7,7)
  const n=Math.ceil(dt*120), h=dt/n
  for(let i=0;i<n;i++){
    const torque=-(10.9*sin(d.angle)+acceleration*cos(d.angle))/length
    d.rate+=(torque-damping*d.rate)*h
    d.angle+=d.rate*h
    if(Math.abs(d.angle)>limit){
      d.angle=Math.sign(d.angle)*limit
      d.rate*=.25
    }
  }
  return d.angle
}
// The child reaches first with the free arm. The parent's near arm
// passes below it, and the other comes around the shoulder blades.
function goodbyeHug(offer,answer,squeeze){
  const close=answer*(.97+.03*sin(2.1*time))
  // The heads pass cheek to cheek. Start shifting sideways before the
  // last step and let the shoulders separate before straightening.
  const side=ease((.70-P.pos.distanceTo(K.pos))/.17)
  const tuck=(person,amount,pitch)=>{
    // Roll from the pelvis, keeping the shoes planted. Each head comes
    // to a different side of the embrace before the chests meet.
    const body=person.body
    const pivot=new V(0,.82*person.s,0)
    const before=body.quaternion.clone()
    const roll=(.149+.067*amount)*side
    const delta=new T.Quaternion().setFromEuler(new T.Euler(pitch*amount,0,-roll,'ZXY'))
    body.quaternion.premultiply(delta)
    body.position.add(pivot.clone().applyQuaternion(before).sub(pivot.applyQuaternion(body.quaternion)))
    const undo=body.quaternion.clone().invert().multiply(before)
    for(const leg of person.legs)leg.quaternion.premultiply(undo)
    person.head.rotation.z-=.064*amount
    person.head.rotation.x=mix(person.head.rotation.x,.136,amount)
    person.head.rotation.y=mix(person.head.rotation.y,-.29,amount)
    for(const eye of person.eyes)eye.scale.y*=1-.94*amount
  }
  tuck(K,offer,.085+.013*squeeze)
  tuck(P,close,.067+.016*squeeze)
  function wrap(o,j,to,weight,high){
    if(!weight)return
    const arm=o.arms[j], fore=arm.userData.fore, sign=j?1:-1
    const start=fore.localToWorld(new V(0,-.294,0))
    const target=start.lerp(to,weight)
    const arc=sin(pi*weight)
    const rise=o===K ? .197 : high ? .088 : .012
    target.add(new V(sign*.175*arc,rise*arc,.024*arc).applyQuaternion(o.root.quaternion))
    const lift=o===K ? .18 : high ? -.48 : -.91
    touch(o,j,target,new V(sign,mix(-.85,lift,ease((weight-.44)/.46)),.14))
    arm.userData.open=true
  }
  wrap(K,1,P.body.localToWorld(new V(-.179,1.292+.014*squeeze,-.115)),offer,true)
  wrap(P,0,K.body.localToWorld(new V(.202,1.147+.03*squeeze,-.081)),answer,false)
  wrap(P,1,K.body.localToWorld(new V(-.167,1.216+.028*squeeze,-.121)),answer,true)
  if(offer>.85) joined=P.body.localToWorld(new V(-.237,1.29,.013))
}

function carryKeepsake(origin,weight) {
  const bear = save.keepsake==='bear'
  const obj = bear ? toy : blocks[1]
  const swing = follow(props,'teddySwing',sin(K.motion.phase*2*pi)*K.motion.lift,12)
  const hugging = stage===3 || (stage===2 && (visitName()==='lastLook' || (!visitName() && props.taken)))
  const close = follow(props,'tuckToy',hugging ? 1 : 0,4)
  const grip = K.body.localToWorld(new V(-.417-.077*close,(bear ? 1.136 : 1.061)-.204*close,
                                        .251-.447*close+.053*swing))
  const to = grip.clone()
  const offset = bear ? .629 : .226
  to.y -= offset
  if(origin) obj.position.lerpVectors(origin,to,weight)
  else obj.position.copy(to)
  obj.position.y += .117*sin(pi*weight)
  // Roll the toy about the point where the fingers curl around it.
  const palm = obj.position.clone().add(new V(0,offset,0))
  if (bear) {
    const axis=new V(0,0,1).applyQuaternion(K.root.quaternion)
    const tilt=pendulum(obj.userData,palm,axis,.19,7,.31)
    obj.quaternion.setFromAxisAngle(new V(-axis.z,0,axis.x),tilt*weight*(1-.85*close))
    obj.position.copy(palm).sub(new V(0,offset,0).applyQuaternion(obj.quaternion))
  }
  if(props.taken || weight>0)touch(K,0,palm)
  else if(visit.age>1.98){
    // Rise above the lip first, then lower the palm onto the keepsake.
    const take=ease((visit.age-1.98)/1.56)
    const start=K.arms[0].userData.fore.localToWorld(new V(0,-.294,0))
    start.lerp(palm,take)
    start.y+=.31*sin(pi*take)
    touch(K,0,start)
  }
  obj.visible = K.root.visible
}

function carryLunch(amount) {
  const box = props.lunch
  // The handle stays in the palm. A smaller delayed swing below it
  // follows each stride, settling under gravity at the school gate.
  const swing = follow(props,'lunchSwing',sin(2*pi*K.motion.phase)*K.motion.lift,13)
  const hand = K.body.localToWorld(new V(.566,.933,.093+.134*swing))
  box.position.lerp(hand.add(new V(0, -0.219, 0)), amount)
  const turn = K.root.rotation.y - pi / 2 - box.rotation.y
  box.rotation.y += Math.atan2(sin(turn), cos(turn)) * amount
  const point = box.position.clone().add(new V(0,.219,0))
  const axis = new V(cos(box.rotation.y),0,-sin(box.rotation.y))
  box.rotation.z = pendulum(box.userData,point,axis,.219,6,.35)*amount
  const offset = new V(0,.219,0).applyQuaternion(box.quaternion)
  box.position.copy(point).sub(offset)
  touch(K,1,point)
  if(props.tucked){
    const flower=props.flower
    const to=box.localToWorld(new V(.224,-.052,.23))
    flower.position.lerp(to,props.tucked)
    if(props.tucked<1){
      const path=K.body.localToWorld(new V(-.12,.98,.54))
      path.y=flower.position.y+.055
      flower.position.lerp(path,.79*sin(pi*props.tucked))
    }
    flower.rotation.y=box.rotation.y*props.tucked
    flower.rotation.z=(box.rotation.z+.37)*props.tucked
    if(props.tucked<1 && visitName()==='gift'){
      const stem=flower.localToWorld(new V(0,.204,0))
      const release=ease((props.tucked-.67)/.33)
      const rest=K.body.localToWorld(new V(-.31,.945,.374))
      touch(K,0,stem.lerp(rest,release),new V(-.77,-.32,.76))
    }
  }
}
// A crawl ends on two knees. Move the feet around the outside of the
// body, then bring the pelvis over them before straightening the legs.
function toddlerRise(progress, kneel=0) {
  const phase=(a,b)=>ease((progress-a)/(b-a))
  const pulse=(a,b)=>sin(pi*phase(a,b))
  const lead=phase(.12,.36), trail=phase(.49,.67)
  const lean=phase(.04,.31), push=phase(.37,.64), tall=phase(.66,.91)
  const load=pulse(.27,.51), check=pulse(.77,.93)
  const balance=pulse(.83,1)
  const crawl=(1-lean)*(1-kneel)*K.motion.lift
  const stride=sin(K.motion.phase*2*pi)*crawl
  const weight=-.055*stride-.087*pulse(0,.3)+.122*pulse(.31,.73)-.064*check+.042*balance
  const height=.46+.017*stride*stride+.044*lead-.048*load+.121*push+.215*tall-.05*check
  // Lift the chest a little on all fours. The chin leads the gaze
  // toward the parent between pushes, then tucks for the rise.
  const ahead=(1-kneel)*(1-phase(0,.22))
  const pitch=1.34-.58*lean+.27*load-.42*push-.34*tall+.105*check-1.15*kneel-.087*ahead
  const forward=-.075*lean+.188*push-.113*tall
  const hip=new V(weight,height,forward)
  const body=K.body
  body.rotation.x=pitch
  body.position.set(weight,height-.82*cos(pitch),forward-.82*sin(pitch)).multiplyScalar(K.s)
  K.head.rotation.x=-.76*pitch-.18*pulse(.2,.48)+.09*check-.18*kneel
  K.head.rotation.x-=ahead*(.177+.061*cos(2*pi*K.motion.phase)*K.motion.lift)
  K.head.rotation.z+=(.12*load-.14*check+.075*balance)
  const down=new V(0,-1,0)
  for(let j=0;j<2;j++){
    const side=j?1:-1, plant=j?lead:trail, swing=sin(pi*plant)
    // Alternate diagonal pairs. Slide back by the distance travelled
    // in body space during support, then bring the free palm around.
    const stridePhase=(K.motion.phase+j*.5)%1
    const travel=f=>f<.5 ? .25-f : .5*ease((f-.5)*2)-.25
    const flight=f=>sin(pi*cl(2*f-1))**2*crawl
    const opposite=(stridePhase+.5)%1
    const gait=travel(opposite)*crawl
    const gather=j?phase(.815,.91):phase(.91,1)
    const ankle=new V(side*(.106+.073*plant+.144*swing),
      .137-.044*plant+.111*swing+.058*flight(opposite),
      mix(-.39+.49*gait,j ? .119 : -.036,plant)).lerp(new V(side*.106,.093,0),gather)
    ankle.y+=.045*sin(pi*gather)
    const socket=hip.clone().add(new V(side*.106,0,0))
    // Ankle positions are in the rug's frame. The pelvis moves over a
    // planted foot without pulling the ankle along sideways.
    ankle.x -= weight*swing*.26
    const knee=hinge(socket,ankle,.365,.396,new V(side*(.09+.72*swing+.25*plant)*(1-gather),0,1))
    const thigh=K.legs[j], shin=thigh.userData.knee, foot=thigh.userData.shoe
    const upper=new T.Quaternion().setFromUnitVectors(down,knee.clone().sub(socket).normalize())
    const lower=new T.Quaternion().setFromUnitVectors(down,ankle.sub(knee).normalize())
    const shoe=new T.Quaternion().setFromEuler(new T.Euler(.94*(1-plant),side*.19*plant*(1-gather),0))
    thigh.quaternion.copy(body.quaternion.clone().invert().multiply(upper))
    shin.quaternion.copy(upper.clone().invert().multiply(lower))
    foot.quaternion.copy(lower.invert().multiply(shoe))
    // One palm leaves first. The other braces until the weight crosses
    // the front foot. Spread both arms on the small second attempt.
    if(kneel>=1) continue
    const lift=j?phase(.065,.29):phase(.28,.52)
    const pass=flight(stridePhase)
    const palm=new V(side*(.27+.043*pass),.113+.104*pass,.55+.62*travel(stridePhase)*crawl)
    const catchUp=phase(.52,.78)
    const reach=new V(side*(.44+.17*catchUp+.09*check),.39+.17*catchUp+.105*side*balance,.46-.16*catchUp)
    const target=K.root.localToWorld(palm.lerp(reach.add(hip),lift).multiplyScalar(K.s))
    const current=K.arms[j].userData.fore.localToWorld(new V(0,-.298,0))
    touch(K,j,current.lerp(target,(1-kneel)*(1-phase(.89,1))))
  }
}

function embraceToddler(weight=1){
  // Face to face, the child's left shoulder meets the adult's right.
  // The child can reach the hem of the jumper, never the adult shoulders.
  for (let j=0;j<2;j++) {
    const side = j ? 1 : -1
    const hug=(actor,point)=>{
      const from=actor.arms[j].userData.fore.localToWorld(new V(0,-.294,0))
      from.lerp(point,weight)
      // Lead with open palms around the outside of each shoulder.
      from.add(new V(side*.098,.045,0).applyQuaternion(actor.root.quaternion).multiplyScalar(sin(pi*weight)))
      touch(actor,j,from,new V(side,-.68,.08))
      actor.arms[j].userData.open=true
    }
    hug(P,K.body.localToWorld(new V(-side*.224,1.238,-.035)))
    hug(K,P.body.localToWorld(new V(-side*.154,.99,.188)))
  }
}

// From the last half-second of the rise to the height mark, both ankles
// stay in world space. A foot may move only while it is taking a step.
function toddlerBalance(risen = 1) {
  const {body, head, root, motion:m, s, legs} = K
  const action=visitName()
  const b=m.balance ??= {
    feet:legs.map(l=>({point:l.userData.shoe.getWorldPosition(new V()),yaw:root.rotation.y})),
    x:0, v:0, next:0, count:0, last:K.pos.clone(), speed:0,
  }
  const yaw=root.rotation.y, up=new V(0,1,0)
  const angle=a=>Math.atan2(sin(a),cos(a))
  const velocity=K.pos.clone().sub(b.last).divideScalar(Math.max(.001,dt))
  const moving=velocity.length()
  b.last.copy(K.pos)
  b.speed=mix(b.speed,moving,response(12))
  const first=stage===2 && (u<=4.85 || u-dt<4.83)
  const catching=catchWeight()
  const helped=stage<=1 || action==='nestle' || stage===4 && !action
  const support=follow(b,'support',helped ? 1 : 0,7)
  const active=follow(b,'free',action==='nestle' || stage===4 && !action ? 0 : 1,6)
  const forward=(j,z,a=yaw)=>{
    const pt=new V((j?1:-1)*.143*s,0,z).applyAxisAngle(up,a).add(K.pos)
    pt.y=.076*s+props.rugHeight(pt)
    return pt
  }
  if(action==='stand')for(const f of b.feet)f.point.y=mix(.093*s,.076*s+props.rugHeight(f.point),risen)

  // The four footfalls have their own timings. The last short step
  // brings the trailing foot up. Keep the old stance until actual toe-off.
  if(first && !b.plan) {
    b.plan=b.feet.map(f=>({point:f.point.clone(),yaw:f.yaw,startY:f.point.y}))
    b.swing=null
  }
  let weight=0, landing=0
  if(first) {
    // Finish a supported step if the player lets go during swing.
    if(u<1)for(const [j,f] of b.feet.entries()){
      f.point.y=mix(b.plan[j].startY,.076*s+props.rugHeight(f.point),ease(u/.26))
      b.plan[j].point.y=f.point.y
    }
    const beats=[[0,1.04,.71,.206],[1,2.08,.64,.303],[0,3.22,.88,.415],[1,4.14,.69,.415]]
    for(const [j,start,span,x] of beats) {
      const phase=cl((u-start)/span), step=ease(phase)
      const f=b.feet[j]
      if(phase>0) {
        const from=start<3 ? b.plan[j].point : forward(j,1.8+(j?.303:.206)-K.pos.x,pi/2)
        f.point.lerpVectors(from,forward(j,1.8+x-K.pos.x,pi/2),step)
        f.point.y=.076*s+props.rugHeight(f.point)+s*(start>4?.064:.113)*sin(pi*phase)**2
        f.yaw=yaw+(1-step)*angle((start<3?b.plan[j].yaw:pi/2)-yaw)
      }
      weight+=(j?-1:1)*sin(pi*cl((u-start+.2)/(span+.23)))**2
      // Only a planted foot lights the rug. Store the world position so
      // the reflected light stays put when the shoe lifts again.
      const light=lightRig.family
      if(phase===1 && start>light.lastStep) {
        light.lastStep=start
        light.landedAt=t
        light.sole.copy(f.point)
        light.steps++
      }
      landing+=sin(pi*cl((u-start-span+.09)/.44))**2
    }
  } else {
    // A short, wide gait. Reposition the outside foot first during a
    // turn, keeping the other foot down until the moving one lands.
    if(!b.swing && risen>=1 && (moving>.01 || catching<.02)) {
      const pivot=Math.abs(m.yawSpeed)>.6
      const fast=cl((Math.max(b.speed,moving)-.17)/.31)
      const span=mix(pivot?.31:.53,.255,fast)*(1+.094*sin(3.9*b.count))
      const lead=velocity.multiplyScalar(1.41*span).clampLength(0,.153)
      const heading=yaw+T.MathUtils.clamp(m.yawSpeed*span*.48,-.5,.5)
      const gap=j=>b.feet[j].point.distanceTo(forward(j,0))+.04*Math.abs(angle(yaw-b.feet[j].yaw))
      let j=b.next
      if(gap(1-j)>gap(j)+.056 && moving<.01)j=1-j
      // On a long wait, a little corrective step widens the stance on
      // the losing side. Take the weight off that foot before replanting.
      const stumble=!helped && !pivot && b.speed<.02 && Math.abs(b.x)>.085 &&
        t-(b.lastCatch??0)>2.4 && !reducedMotion.matches && !$('still').checked
      if(stumble){
        j=b.x>0?1:0
        b.lastCatch=t
        lead.copy(new V(j?.031:-.031,0,.023).applyAxisAngle(up,yaw))
      }
      if(stumble || gap(j)>(pivot?.025:.044) || moving>.06) {
        const f=b.feet[j]
        b.swing={j,from:f.point.clone(),to:forward(j,0,heading).add(lead),a:f.yaw,heading,age:0,span}
        b.next=1-j
        b.count++
      }
    }
    if(b.swing){
      if(moving>.24)b.swing.span=Math.min(b.swing.span,.282)
      const step=b.swing,{j,from,to,a,heading,span}=step
      step.age+=dt/span
      const phase=cl((step.age-.09)/.91)
      const f=b.feet[j]
      f.point.lerpVectors(from,to,ease(phase))
      f.point.y=.076*s+props.rugHeight(f.point)+s*(.077+.017*sin(b.count*2.3))*sin(pi*phase)**2
      f.yaw=a+angle(heading-a)*ease(phase)
      weight=(j?-1:1)*sin(pi*phase)
      if(phase===1){
        b.swing=null
        b.hit=t
        if(moving>.04)here('foot',.062,1.17+.05*sin(b.count),false,K.pos)
      }
    }
    landing=sin(pi*cl((t-(b.hit??-1))/.29))**2
  }

  // Inverted pendulum at the hips. Gravity amplifies a lean until ankle
  // torque and the balancing arm arrest it. The adult damps that response.
  const reach=follow(b,'reach',first ? 1 : 0,5)
  const quiet=reducedMotion.matches || $('still').checked
  const uncertainty = (quiet?.28:1)*(.064*sin(3.81*t)+.047*sin(5.77*t+.8)+.034*sin(2.14*t))*(1-.42*support)
  const target=risen*(.104*weight+uncertainty+.032*T.MathUtils.clamp(m.yawSpeed,-2,2))
  const steps=Math.ceil(dt*120)
  const h=dt/Math.max(1,steps)
  for(let i=0;i<steps;i++){
    const gravity=10.9/(s*.78)*sin(b.x)
    const correction=(118+36*support)*(target-b.x)-(11+4*support)*b.v
    b.v+=(gravity+correction)*h
    b.x+=b.v*h
  }
  const drift=b.x*(.35+.65*active)
  const check=cl(Math.abs(b.v)*.92+.48*landing)
  const dip=risen*(.048+.033*check+.021*landing+.041*reach+.009*sin(t*5.53)+.225*catching)
  const pitch=risen*(.048+.059*check+.054*sin(t*3.13)+.2*catching)
  const roll=-.93*drift+.041*b.v*active
  body.rotation.set(pitch,0,roll)
  const hip=new V(.63*drift,.84-dip,.025*sin(2.41*t)*risen-.084*catching)
  // Bend both knees if the stance is too wide for either heel to reach.
  const ankles=b.feet.map(f=>root.worldToLocal(f.point.clone()).divideScalar(s))
  for(const [j,p] of ankles.entries()){
    const dx=hip.x+(j?1:-1)*.106-p.x
    const limit=Math.sqrt(Math.max(.02,.757**2-dx*dx-(hip.z-p.z)**2))
    hip.y=Math.min(hip.y,p.y+limit-.106*Math.abs(sin(roll)))
  }
  body.position.copy(hip).sub(new V(0,.82,0).applyQuaternion(body.quaternion)).multiplyScalar(s)
  head.rotation.z-=roll*.57+.041*b.v*active
  head.rotation.x-=pitch*.52
  for(const [j,p] of ankles.entries()){
    const side=j?1:-1, leg=legs[j], arm=K.arms[j]
    const socket=root.worldToLocal(leg.getWorldPosition(new V())).divideScalar(s)
    const knee=hinge(socket,p,.365,.396,new V(.2*side,0,1))
    const down=new V(0,-1,0)
    const upper=new T.Quaternion().setFromUnitVectors(down,knee.clone().sub(socket).normalize())
    const lower=new T.Quaternion().setFromUnitVectors(down,p.clone().sub(knee).normalize())
    leg.quaternion.copy(body.quaternion).invert().multiply(upper)
    leg.userData.knee.quaternion.copy(upper).invert().multiply(lower)
    const shoe=leg.userData.shoe
    shoe.quaternion.copy(lower).invert()
    shoe.rotateY(angle(b.feet[j].yaw-yaw)+.1*side*risen)
    shoe.rotateX(.7*Math.max(0,p.y-.076-props.rugHeight(b.feet[j].point)/s))
    // Free hand rises on the falling side. The clasp and the hug
    // are solved afterwards, keeping the supporting hand in place.
    const raise=active*risen*(1-(j?m.raise:0))
    const guard=.43+.27*reach+.16*check+.28*catching+.24*side*Math.tanh(7*drift)
    arm.rotation.z+=side*raise*guard
    arm.rotation.x+=raise*(.22+.16*reach+.10*side*sin(t*4.6))
    arm.userData.fore.rotation.x-=raise*(.32+.17*reach)
  }
}

function squareBlock(block) {
  // Pick whichever horizontal edge points closest to the positive X axis.
  const axes=[new V(1,0,0),new V(0,1,0),new V(0,0,1)]
  const edge=axes.map(v=>v.applyQuaternion(block.quaternion)).sort((a,b)=>Math.abs(b.x)-Math.abs(a.x))[0]
  return new T.Quaternion().setFromAxisAngle(new V(0,1,0),Math.atan(edge.z/edge.x)).multiply(block.quaternion)
}
function rebuildTower(age) {
  const j=Math.min(2,Math.floor(age/10)), beat=age-j*10
  const block=blocks[j], {start,spin,square}=visit.pieces[j]
  const lift=ease((beat-3.45)/1.18), lower=ease((beat-7.77)/.88)
  const grasp=ease((beat-2.56)/.73)*(1-ease((beat-8.82)/.62))
  const stoop=ease((beat-2.5)/.76)*(1-lift) + (j ? 0 : lower*(1-ease((beat-8.97)/.91)))
  childBend(.96*stoop,.68*stoop)
  if(beat>=3.45 && beat<10){
    const carry=[.576,.697,1.045][j]
    // Move sideways before stepping over the base. The top block
    // is supported low down, with the thumbs resting under the rim.
    block.position.set(K.pos.x-.405,mix(mix(start.y,carry,lift),.22+j*.38,lower),K.pos.z)
    block.quaternion.copy(spin).slerp(square,ease((beat-3.82)/.74))
  }
  if(!grasp)return
  const offset=mix(.095,[.073,-.016,-.147][j],lift)
  for(let i=0;i<2;i++){
    const palm=K.arms[i].userData.fore.localToWorld(new V(0,-.294,0))
    const target=block.position.clone().add(new V(.135,offset,(i?1:-1)*.194))
    touch(K,i,palm.lerp(target,grasp))
  }
}
function childBend(weight, angle) {
  if(!weight && !angle)return
  const drop = (C===2 && stage>=5 ? .422 : .29)*weight
  K.body.rotation.x = angle
  K.body.position.z = -K.s * 0.82 * sin(angle)
  K.body.position.y += K.s * (0.82 * (1 - cos(angle)) - drop)
  for (const l of K.legs) {
    // Preserve the swing and support phases while settling into a
    // crouch. Replacing both legs with the same bend causes a glide.
    const a=l.rotation.x,b=a+l.userData.knee.rotation.x
    bendLeg(l,.365*cos(a)+.396*cos(b)-drop,
      -.365*sin(a)-.396*sin(b),l.userData.shoe.rotation.x+b)
    l.rotation.x -= angle
  }
}
function crouch(bow) {
  // Keep both shoes planted. Pivot the torso around the hips and take the
  // remaining height out of the knees when handling objects on the floor.
  const m = P.motion
  const low =
    (C === 1 && stage <= 1) ||
    (C === 2 && (stage < 6 || visitName() === 'pin')) ||
    (C === 6 && stage < 2) ||
    (C === 3 && !stage)
  const gathering = C===1 && (stage===4 && (visitName()!=='measure' || visit.age<.34) || stage===3 && !visitName() && bow>0)
  const depth = gathering ? .348 : low ? ease((bow-.25)/.42)*(C===1 && stage>=0 ? .29 : .498) : 0
  // The legs straighten over the planted feet before the first stride.
  // Include scripted travel and the last short step onto a mark.
  const stride = m.rising || m.walking
  m.rising = false
  const pitch = bow + (C >= 6 ? .084 : 0)
  const rising=C===1 && stride && (visitName()==='stand' || visitName()==='roll')
  follow(m, 'drop', stride ? 0 : depth, rising ? 7 : stride ? 16 : 11.6)
  follow(m, 'bow', stride ? Math.min(.15, pitch) : pitch, rising ? 6.5 : stride ? 15 : 11)
  const tilt = m.bow
  P.body.position.z = -0.82 * sin(tilt) * P.s
  P.body.rotation.x = tilt
  P.body.position.y += (0.82 * (1 - cos(tilt)) - m.drop) * P.s
  for (const l of P.legs) {
    if (m.drop > 0.002) {
      const knee = l.userData.knee
      const a = l.rotation.x,
        b = knee.rotation.x + a
      bendLeg(
        l,
        0.365 * cos(a) + 0.396 * cos(b) - m.drop,
        -0.365 * sin(a) - 0.396 * sin(b),
        l.userData.shoe.rotation.x + b,
      )
    }
    l.rotation.x -= tilt
  }
}
function saddlePoint(lift = 0) {
  return bike.localToWorld(new V(-0.17-0.133*lift,0.958+0.171*lift,0.074+0.106*lift))
}
// Solve banking before the arms and pedals, including an interrupted push.
function lapDistance(seconds) {
  const arc=pi*.515, curveSpeed=1.04, turn=arc/curveSpeed
  const ramp=.68, brake=.54
  const cruise=(12.12-arc-brake*curveSpeed)/(7.82-turn-ramp-brake)
  const brakeAt=ramp/2+(2.76-brake*(cruise+curveSpeed)/2)/cruise
  const x=T.MathUtils.clamp(seconds,0,7.82)
  // Integral of a linear velocity ramp from zero to one.
  const rampArea=(start,length)=>{
    const q=Math.max(0,x-start)
    return q<length ? q*q/(2*length) : q-length/2
  }
  return cruise*(rampArea(0,ramp)-rampArea(7.82-ramp,ramp)) -
    (cruise-curveSpeed)*(rampArea(brakeAt,brake)-rampArea(brakeAt+brake+turn,brake))
}
function alignCycle(bank) {
  // A turn leans into lateral acceleration v * yaw rate. The wheels
  // continue to track distance even when the child changes cadence.
  const rate=dt>0 ? (cycleYaw-(props.prevYaw??cycleYaw))/dt : 0
  const speed=dt>0 ? (ride-(props.prevRide??ride))/dt : 0
  props.prevRide=ride
  props.prevYaw=cycleYaw
  const corner = T.MathUtils.clamp(Math.atan2(speed*rate,10.9),-.38,.38)
  const tilt = follow(props, 'tiltBike', bank+corner, 13)
  bike.position.set(K.pos.x, 0.045 + 0.057 - 0.095*cos(tilt), K.pos.z)
  bike.rotation.set(tilt,-cycleYaw,0,'YXZ')
  bike.userData.contact.position.set(K.pos.x,0,K.pos.z)
  bike.userData.contact.rotation.y = -cycleYaw
  K.body.rotation.z = K.motion.bank = tilt
  K.pos.y = bike.position.y + 0.457*cos(tilt)
  const { wheels,crank,pedals } = bike.userData
  wheels.forEach(w=>w.rotation.z=-ride/0.432)
  crank.rotation.z = -ride*2.82
  pedals.forEach(p=>p.rotation.z=-crank.rotation.z)
  if (Math.abs(ride-lastClick)>0.54) {
    here('bicycle',0.105,0.91+0.12*sin(ride))
    lastClick=ride
  }
}
function pedalPose(kv, freeArm=1) {
  for (let i = 0; i < 2; i++) {
    if (!kv || i!==freeArm) touch(K, i, bike.localToWorld(new V(0.391, 1.26, i ? -0.211 : 0.211)))
    // Follow the pedal in all three axes, including its lateral offset
    // on the crank. Roll the shoe about the sole, never the ankle.
    const leg=K.legs[i], shin=leg.userData.knee
    const pedal=K.body.worldToLocal(bike.userData.pedals[i].getWorldPosition(new V()))
    const toe=.12*sin(ride*2.82+i*pi)
    const shoe=new T.Quaternion().setFromAxisAngle(new V(1,0,0),toe)
    const ankle=pedal.sub(new V(0,-.083,.034).applyQuaternion(shoe))
    ankle.sub(leg.position).clampLength(.1,.759).add(leg.position)
    const knee=hinge(leg.position,ankle,.365,.396,new V(i?.134:-.134,0,1))
    const down=new V(0,-1,0)
    const upper=new T.Quaternion().setFromUnitVectors(down,knee.clone().sub(leg.position).normalize())
    const lower=new T.Quaternion().setFromUnitVectors(down,ankle.sub(knee).normalize())
    leg.quaternion.copy(upper)
    shin.quaternion.copy(upper).invert().multiply(lower)
    leg.userData.shoe.quaternion.copy(lower).invert().multiply(shoe)
  }
}
function step() {
  hint = false
  u = 0
  stage++
  progress = 0
  if (C !== 7) chime(523, 1.6, 0.05)
  else here('cloth', 0.075)
}
function end() {
  if (!fade) {
    const pivot = joined || (!C ? infant.parent.getWorldPosition(new V()) : K.head.getWorldPosition(new V()))
    props.lastLook = pivot.clone().project(cam)
    stopSceneAudio()
    fade = 0.001
    held = false
  }
}
function standBeforeStep(o) {
  if (o !== P || !(o.motion.drop > .01 || o.motion.bow > .21)) return false
  o.motion.rising = true
  return true
}
function move(o, x, z, speed = 1.53) {
  if (o === P && C >= 6) speed *= 0.76
  let a = x - o.pos.x,
    b = z - o.pos.z,
    d = Math.hypot(a, b),
    p = Math.min(1, (speed * dt) / (d || 1))
  if (d > .00001 && standBeforeStep(o)) return true
  // Lead a reversal with the hips before pushing off. Leave the
  // timed backwards steps and the toddler's own footfalls alone.
  const carryingTea=C===5 && (visitName()==='share' || stage===0 && !visitName())
  const packing=C===6 && (stage===5 || stage<2 && !visitName())
  if(o===P && (packing || carryingTea) && d>.001){
    const m=o.motion
    const turn=Math.atan2(a,b)-o.root.rotation.y
    if(d>.15 && Math.cos(turn)<.65 && !m.walking){
      m.turnTo=Math.atan2(a,b)
      return true
    }
    const drive=Math.min(1, .19+(m.lift||0)*1.24)
    p=Math.min(1,Math.min(speed*drive,.19+4*d)*dt/d)
  }
  o.pos.x += a * p
  o.pos.z += b * p
  return d > 0.04
}
// Track the lids after the head has turned. Sweep along the curved face,
// keeping the elbow forward so the sleeve clears the cheek.
function rubEyes(seconds,duration) {
  const actor=P
  // Leave time for the limited shoulder and wrist speeds to settle
  // before the touch invitation, especially with the older seated pose.
  const lift=ease((seconds+.55)/1.035)*(1-ease((seconds-duration+.92)/.92))
  if (!lift) return
  const seal=ease((seconds-.43)/.29)*(1-ease((seconds-duration+.82)/.46))
  const beat=cl((seconds-.83)/(duration-1.8))
  const travel=mix(beat,ease(beat),.36)
  for (let j=0;j<2;j++) {
    const eye=actor.eyes[j], sign=j?1:-1
    const close=seal
    eye.scale.y*=1-.94*close
    if(close>.35) eye.userData.glint.visible=false
    actor.head.userData.brows[j].position.y-=.013*close
    const arm=actor.arms[j], fore=arm.userData.fore
    const rub=visit.eyeStroke
    const control=!rub?.started ? 0 : rub.done ? 1-ease((visit.age-rub.liftAt)/.32) : 1
    const stroke=mix(sin(4*pi*travel),rub?.y || 0,control)
    const point=eye.position.clone()
    point.x+=sign*(.006+.019*stroke*stroke)
    point.y-=.046*stroke+.004+.018*(1-lift)
    point.z=actor.head.userData.lidDepth(point.x)
    const normal=new V(point.x,point.y*.70,point.z).normalize()
    point.addScaledVector(normal,(.054+.045*(1-lift))/actor.head.scale.x)
    const target=actor.body.worldToLocal(actor.head.localToWorld(point))
    // Follow a wrist arc in the torso's frame. Interpolating the folded
    // elbow rotations separately could choose opposite paths past the ribs.
    const down=new V(0,-1,0)
    const rest=down.clone().applyQuaternion(fore.quaternion).multiplyScalar(.289)
    rest.addScaledVector(down,.265).applyQuaternion(arm.quaternion).add(arm.position)
    const arc=sin(pi*lift)
    target.lerp(rest,1-lift)
    target.x+=sign*.074*arc
    target.z+=.153*arc
    const pole=new V(sign*.55,-1,mix(-.42,.92,lift))
    const elbow=hinge(arm.position,target,.265,.289,pole)
    const upper=new T.Quaternion().setFromUnitVectors(down,elbow.clone().sub(arm.position).normalize())
    const lower=new T.Quaternion().setFromUnitVectors(down,target.sub(elbow).normalize())
    arm.quaternion.copy(upper)
    fore.quaternion.copy(upper.invert().multiply(lower))
    arm.userData.aim=true
  }
}

function touch(o, i, target, elbowPole) {
  const arm = o.arms[i],
    fore = arm.userData.fore
  const d = o.body.worldToLocal(target.clone()).sub(arm.position)
  if (d.lengthSq() < 0.00001) return
  const len = d.length(),
    axis = d.normalize(),
    down = new V(0, -1, 0)
  const pole = elbowPole || new V(i ? 0.54 : -0.54, -1, -0.32)
  // The near cube starts beside the elbow. Keep the elbow outside
  // the load until the other hand has taken the weight.
  if(C===2 && stage<3 && !visitName() && o===P && !i && blocks[stage]?.userData.from?.x<0)
    pole.set(-.88,-.62,-.32)
  // An arm aimed along its own elbow guide has no preferred bend.
  // Steer around that singularity before it can reverse the elbow.
  const side=i ? 1 : -1
  if(!elbowPole){
    const parallel=axis.dot(pole)/pole.length()
    if(parallel>.82)pole.z-=.58*ease((parallel-.82)/.14)
  }
  pole.addScaledVector(axis,-axis.dot(pole))
  if(pole.lengthSq()<1e-8)pole.set(side,0,0).addScaledVector(axis,-side*axis.x)
  pole.normalize()
  // Leave room for the forearm and sleeve when a target comes in close.
  // At .18, these two links still have about 37 degrees between them.
  const a = 0.265,
    b = 0.298,
    r = T.MathUtils.clamp(len, .18, .561)
  const along = (r * r + a * a - b * b) / (2 * r)
  const radius=Math.sqrt(Math.max(0,a*a-along*along))
  const bend=axis.clone().multiplyScalar(along).addScaledVector(pole,radius)
  // When the hand crosses the chest, swivel around the reach axis.
  // The hand stays on its target and both bone lengths stay constant.
  const outer=side*(arm.position.x+bend.x)
  if(!elbowPole && outer<.221 && bend.z<.215 && radius>.001){
    const clear=new V(side,0,0).addScaledVector(axis,-side*axis.x)
    const width=clear.length()
    if(width>.02){
      clear.divideScalar(width)
      const margin=.219-.168*ease((Math.abs(bend.z)-.038)/.185)
      const need=T.MathUtils.clamp((margin-side*(arm.position.x+axis.x*along))/(radius*width),-1,1)
      const lateral=pole.dot(clear)
      if(lateral<need){
        pole.addScaledVector(clear,-lateral)
        if(pole.lengthSq()<1e-6)pole.crossVectors(axis,clear)
        pole.setLength(Math.sqrt(1-need*need)).addScaledVector(clear,need)
        bend.copy(axis).multiplyScalar(along).addScaledVector(pole,radius)
      }
    }
  }
  const wrist = axis.clone().multiplyScalar(r).sub(bend)
  arm.quaternion.setFromUnitVectors(down, bend.normalize())
  fore.quaternion.setFromUnitVectors(
    down,
    wrist.normalize().applyQuaternion(arm.quaternion.clone().invert()),
  )
  arm.scale.y = Math.min(1.105, Math.max(1, len / r))
  arm.userData.aim = true
}
// Both standing adults stay outside the rail. A natural elbow follows the
// outside of the arm and stays low while the forearm crosses above the rail.
function bedsideGrip() {
  const visitingDad=role==='Father'
  const patient=visitingDad?partner:K
  const dad=visitingDad?K:partner
  const strain = (0.5 + 0.5 * sin(t * .71)) ** 3 *
    (stage ? (.42 + .58*ease(u/1.57))*(1-ease((u-16)/11)) : .42)
  const exhale = stage ? ease((u - 21.8) / 2.2) : 0
  const lap=follow(props,'lapBreath',strain,6)
  for(const panel of props.quilt)panel.morphTargetInfluences[0]=lap
  const recline = -0.39 + 0.17 * strain + 0.014 * sin(time * 2.2) - 0.048 * exhale
  patient.body.rotation.x = recline
  patient.body.position.y = 1.12 - patient.pos.y - 0.82 * cos(recline)
  patient.body.position.z = -0.82 * sin(recline) - (visitingDad ? 0.095 : 0.186)
  patient.head.rotation.x = 0.39 + 0.29 * strain - 0.071 * ease(u / 12)

  // Pivot at the hips. Keep Dad looking at Mum, his spare arm hanging
  // clear of the bed, and let his shoulders yield to the reassuring hand.
  const answering=follow(props,'answerGrip',stage && held && u<24 ? 1 : 0,4.5)
  const tilt=(visitingDad ? .207 : .265)+.036*strain+.036*exhale-.035*answering
  dad.body.rotation.x=tilt
  dad.body.position.z=-.82*sin(tilt)
  dad.body.position.y+=.82*(1-cos(tilt))
  for(const leg of dad.legs)leg.rotation.x-=tilt
  const free=dad.arms[visitingDad?0:1]
  free.rotation.x=-tilt+.09
  free.rotation.z=(visitingDad?-.12:.12)
  free.userData.fore.rotation.x=-.21
  dad.head.rotation.x=.19+.083*strain+.065*exhale
  dad.head.rotation.y+=visitingDad ? .41 : -.32
  const look=stage ? ease((u-.49)/1.49)*(1-ease((u-3.83)/2.42)) : 0
  if(visitingDad){
    dad.head.rotation.x+=.091*look
    dad.head.rotation.z-=.114*answering
    touch(patient,1,new V(1.14,1.39+.014*lap,-.14))
  }else{
    patient.head.rotation.y-=.32*look
    patient.head.rotation.x-=.112*look
    touch(patient,0,new V(.25,1.36+.023*lap,-.19))
  }
  // Hold hands throughout, even when the visitor releases.
  const side=visitingDad ? 1 : -1
  const a=dad.arms[visitingDad?1:0].getWorldPosition(new V())
  const b=patient.arms[visitingDad?0:1].getWorldPosition(new V())
  const grip=a.clone().lerp(b,.49)
  grip.y+=.028*sin(pi*exhale)+.013*answering*sin(2.2*time-.62)-.014
  grip.z+=.065
  touch(dad,visitingDad?1:0,grip,new V(side,-.74,.17))
  touch(patient,visitingDad?0:1,grip,new V(-side,-1,.15))
}

// Keep the palm centre at the solved point while the fingers turn up the
// jumper. The original finger controls still work in their own coordinates.
function prepareSupportHand(){
  const arm=P.arms[0].userData, fore=arm.fore
  const pivot=arm.wrist=group(0,-.294,0,fore)
  const palm=group(0,.294,0,pivot)
  for(const mesh of [...fore.children])if(mesh.isMesh && mesh.position.y<-.26)palm.add(mesh)
}
function restPalm(){
  const {fore,wrist}=P.arms[0].userData
  const up=new V(-.16,1,.045).normalize().applyQuaternion(K.body.getWorldQuaternion(new T.Quaternion()))
  up.applyQuaternion(fore.getWorldQuaternion(new T.Quaternion()).invert())
  const bend=new T.Quaternion().setFromUnitVectors(new V(0,-1,0),up)
  wrist.quaternion.identity().rotateTowards(bend,1.04*ease(((props.bedReach||0)-.34)/.56))
}

// Solve the two gestures separately. The back contact lives in Dad's
// moving torso frame, so it follows his breathing even during a pause.
function bedsideVisit(){
  const dad=role==='Father'
  const contact=follow(props,'bedReach',held?1:0,held?5.8:4.5)
  const stroke=held ? Math.tanh(motion.x-motion.y)*ease(motion.recent/.38) : 0
  const rub=follow(props,'rub',stroke,8)
  const hand=(o,j)=>o.arms[j].userData.fore.localToWorld(new V(0,-.294,0))
  if(dad){
    const settle=.048*sin(pi*ease((u-.44)/2.07))-.027*ease((u-20)/3)
    const y=1.217+settle+.076*rub+.012*sin(u*1.6)
    // Match the slight taper of his jumper near the shoulder blade.
    const point=K.body.localToWorld(new V(-.096,y,-.223+.021*ease((y-1.28)/.085)))
    const start=hand(P,0).lerp(P.body.localToWorld(new V(-.28,1.16,.35)),1-ease(u/.66))
    const palm=start.lerp(point,ease(contact))
    palm.y+=.088*sin(pi*contact)
    palm.z+=.078*sin(pi*contact)
    touch(P,0,palm,new V(-.42,-1,-.1))
    if(held)joined=point
    return
  }
  const a=P.arms[1].getWorldPosition(new V())
  const b=K.arms[0].getWorldPosition(new V())
  const pt=a.clone().lerp(b,.49)
  pt.y+=.031*rub+.012*sin(u*2.2)*warmth-.017
  pt.z+=.04+.034*rub
  // Lift first, then cross the rail. Retrace that arc when letting go.
  const arrival=follow(props,'bedArrival',1,7)
  const ready=P.body.localToWorld(new V(.315,1.324,.236))
  ready.lerp(new V(-.148,1.251,-.353),arrival)
  const palm=ready.lerp(pt,ease(contact))
  palm.y+=.07*sin(pi*contact)
  touch(P,1,palm,new V(1,mix(-.26,-1,arrival*(1-contact)),.03))
  touch(K,0,hand(K,0).lerp(pt,ease(contact)),new V(-.73,-1,.16))
  if(held)joined=pt
}
function join(i, j, ratio = 0.53) {
  const parentShoulder = P.arms[i].getWorldPosition(new V())
  const childShoulder = K.arms[j].getWorldPosition(new V())
  let pt = parentShoulder.clone().lerp(childShoulder, ratio)
  pt.y += C === 4 ? 0.105 : C === 5 ? -0.253 : -0.155
  pt.z += C === 5 ? .238 : .14
  if (C===5 && visitName()==='shoulder') {
    // The teenager searches for a hand first. The parent answers
    // a beat later without dislodging the cup in the other hand.
    for (const [actor,side] of [[P,i],[K,j]]) {
      const reach = actor===K ? ease((visit.age-2.8)/2.24) : ease((visit.age-5)/2.35)
      const hand=actor.arms[side].userData.fore.localToWorld(new V(0,-.298,0))
      touch(actor,side,hand.lerp(pt,reach))
    }
    joined=visit.age>7.1 ? pt : null
    return
  }
  if ((C === 1 || C === 3 || C === 5 || C === 6) && !visitName()) {
    const give = held && !release ? Math.tanh(-motion.y) * ease(motion.recent / .36) : 0
    pt.y += follow(props,'handLift',.065 * give + (held && !release ? .032 : 0),10)
  }
  if ((C === 1 && visitName() === 'stand') ||
      ((C === 1 || C === 3) && stage <= 1 && !visitName())) {
    // Find a shared point in both reach spheres. Preserve the arc of the
    // joined hands perpendicular to the shoulder line as far as possible.
    const axis = childShoulder.clone().sub(parentShoulder)
    const distance = axis.length()
    axis.normalize()
    // Keep the grip beside the reaching hand, away from the temple.
    if(C===1)pt.z+=.084
    const a = P.s * (C===1 ? .573 : .551), b = K.s * 0.551
    const along = distance * a / (a + b)
    const side = pt.clone().sub(parentShoulder)
    side.addScaledVector(axis, -side.dot(axis))
    const limit = Math.min(a,b) * Math.sqrt(Math.max(0, 1 - (distance / (a+b))**2))
    pt.copy(parentShoulder).addScaledVector(axis, along).add(side.clampLength(0, limit))
    if(C===1){
      // The toddler turns almost a quarter turn underneath this grip.
      // Follow the outside shoulder instead of dragging a wrist over
      // the face. Project onto both arms' reach as the feet wobble.
      const hand=K.body.localToWorld(new V(-.392,1.762,.211))
      pt.lerp(hand,.88)
      pt.sub(parentShoulder).clampLength(0,.595).add(parentShoulder)
      pt.sub(childShoulder).clampLength(0,b).add(childShoulder)
    }
    P.arms[i].userData.clasp = K.arms[j].userData.clasp = true
  }
  joined = pt.clone()
  const open = (C === 1 || C === 3) && stage === 1 && release ? ease(waiting / 0.52) : 0
  touch(P, i, pt.clone().add(new V(-0.113 * open, 0.086 * open, 0)))
  touch(K, j, pt.add(new V(0.136 * open, -0.044 * open, 0)),
    C===1 ? new V(-1,-.25,.57) : undefined)
}
let hint,
  focus,
  release,
  rock = 0,
  ghost = 0,
  openDoor = 0,
  doorParts = [],
  ride = 0,
  cycleYaw = 0
function change(n) {
  step()
  stage = n
  guideAge = 0
}
function advance(n) {
  change(n)
  held = false
  previous = null
}
// Advance story actions independently from rendering and camera motion.
function playScene() {
  sustaining = false
  trackMotion()
  stepStory()
  updateLight()
  growView()
  updateCue()
}
// Accelerate during the shove, then coast to a stop with constant
// rolling resistance. The area under the speed curve is one trip.
function rugTravel(f) {
  f=cl(f)
  const push=.17
  return f<push ? f*f/push : 1-(1-f)**2/(1-push)
}
function rollOnRug(x,z) {
  const axis=new V(z-marble.position.z,0,marble.position.x-x)
  const angle=axis.length()/.193
  if(angle>0)marble.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis.normalize(),angle)).normalize()
  marble.position.set(x,.22,z)
}
function catchWeight() {
  return (1 - (props.support ?? 1)) * ease((3.4-recover)/.6) * ease(recover/1.05)
}
function stepStory() {
  guideAge = hint || release ? guideAge + dt : 0
  t += dt
  if (!(C === 7 && stage === 1 && u < 24 && !held)) u += dt
  lullaby()
  score()
  if (!$('still').checked) breezeTime += dt
  if (!$('soft').checked) lightTime += dt
  seasons()
  pointerSpeed *= Math.exp(-dt * 3)
  let p = P.pos,
    k = K.pos,
    h = held && !fade,
    walk = 0,
    yaw = 0.45,
    reach = 0,
    wave = 0,
    sit = 0,
    ky = 0.38,
    kw = 0,
    kr = 0,
    kv = 0,
    ks = 0,
    lean = 0,
    nod = 0,
    bow = 0,
    kn = 0,
    connected = false
  waiting = held && release ? waiting + dt : 0
  if (waiting > 5 && (!buttonDown || !$('hints').checked)) {
    h = held = false
    waiting = 0
  }
  hint = false
  release = false
  focus = K
  let a = +(keys.KeyD || keys.ArrowRight || false) - +(keys.KeyA || keys.ArrowLeft || false) + axis[0],
    b = +(keys.KeyS || keys.ArrowDown || false) - +(keys.KeyW || keys.ArrowUp || false) + axis[1]
  function free() {
    if (Math.hypot(a, b) > 0.15) {
      if (standBeforeStep(P)) return
      yaw = angle + Math.atan2(a, b)
      walk = 1
      let street = C === 3 || C === 4,
        range = street ? 6.6 : 3.13
      const step = dt * (C >= 6 ? 1.28 : 1.87)
      // A scripted pose may start outside the walking area. Let it walk back in.
      function bounded(value, delta, min, max) {
        return Math.max(Math.min(value, min), Math.min(Math.max(value, max), value + delta))
      }
      let nx = bounded(p.x, step * sin(yaw), -range, range)
      let nz = bounded(p.z, step * cos(yaw), street ? -0.31 : -0.77, street ? 1.79 : 2.47)
      // Clip only the axis that crossed an edge, keeping tangential movement.
      function avoid(left, right, back, front) {
        if (p.z > back && p.z < front) {
          if (p.x <= left) nx = Math.min(nx, left)
          if (p.x >= right) nx = Math.max(nx, right)
        }
        if (nx > left && nx < right) {
          if (p.z <= back) nz = Math.min(nz, back)
          if (p.z >= front) nz = Math.max(nz, front)
        }
      }
      if (C===6)avoid(-.54,.84,.027,1.523)
      if (C === 5 || C === 6) avoid(-3.35, -1.28, 1.42, 2.58)
      if (C === 7) {
        // Leave the visitor's swinging arms outside the side rails.
        avoid(-.61,2.34,-1.72,1.23)
        if(role==='Father')avoid(-1.07,.07,-1,.68)
        else avoid(1.6,2.73,-1,.44)
        avoid(-2.34, -0.62, 1.29, 2.96) // chair at (-1.48, 2.143), including walking clearance
      }
      if (C === 1 || C === 2) {
        const train = props.train
        for (let i = 0; i < 3; i++) {
          const x = train.position.x + i * 0.503 * cos(train.rotation.y)
          const z = train.position.z - i * 0.503 * sin(train.rotation.y)
          avoid(x - 0.48, x + 0.48, z - 0.44, z + 0.44)
        }
      }
      if (Math.hypot(nx - p.x, nz - p.z) < 0.00001) walk = 0
      p.x = nx
      p.z = nz
    }
  }
  function approach(x, z, face, amount = 1.3) {
    hint = !h
    if (h) {
      sustaining = true
      // Finish even the last small step before starting the reach, so a
      // second pickup on this mark never triggers another stand and step.
      const approaching = move(P, x, z, C===7 ? Math.min(.5,.13+Math.hypot(x-p.x,z-p.z)*1.22) : C===2 && stage===4 ? .73 : C===6 && stage===5 ? 1.14 : 1.53)
      walk = +(approaching || Math.hypot(x - p.x, z - p.z) > .00001)
      yaw = walk ? Math.atan2(x - p.x, z - p.z) : face
      if (!walk) {
        reach = amount
        return true
      }
    } else free()
    return false
  }
  function charge(seconds) {
    sustaining = true
    progress = cl(progress + dt / seconds)
    return progress >= 1
  }
  joined = null
  if (fade) return
  if (C < 8 && interlude()) return
  if (C === 4 && stage === 3 && visit.index >= 2) {
    if (u > 1.4) end()
    return
  }
  if (C === 1 && stage === 4 && visit.index >= 2) {
    // Hold the last wave at the height mark without freezing the stance.
    pose(K,.75,0,0,1,0,0,.22)
    toddlerBalance()
    settle(K)
    if (u > 1.5) end()
    return
  }
  if (C === 2 && stage === 6 && visit.index >= 2) {
    if (u > 2.1) end()
    return
  }
  if (C === 1 || C === 4) {
    if (stage === 1 && progress > 0.01 && progress < 0.995 && !h && pressedLast) {
      recover = 3.4
      here('cloth', 0.14)
    }
    // A stumble can finish under a supporting hand. Rejoining is
    // immediate, even while the child is finding their balance.
    if (recover > 0) recover = Math.max(0, recover - dt)
    if (stage===1) props.support = mix(props.support ?? 1, h ? 1 : 0, response(h ? 8 : 6))
    pressedLast = h
  }

  if (!C) {
    if ((cradleAge < 14.42 && cradleAge + dt >= 14.42) || (cradleAge < 11.76 && cradleAge + dt >= 11.76))
      here('cloth', 0.068)
    // The pulse in the dark resolves into the child's first small sound.
    if (cradleAge < 1.82 && cradleAge + dt >= 1.82) here('beat',0.116)
    if (cradleAge < 2.74 && cradleAge + dt >= 2.74) here('newborn',0.28)
    cradleAge += dt
    focus = hand
    if (!stage) {
      // Leave the transfer quiet. If a player reaches in before the
      // sentence ends, respond immediately and allow time for both lines.
      const teach = !save.generation && $('hints').checked && $('narrate').checked
      if (teach && cradleAge >= 15.85 && !props.introduced) {
        props.introduced = true
        say(h ? 'finger' : 'guide')
      }
      hint = cradleAge > 16.6 && !h
      if(cradleAge>16.6 && save.nursery==='arrival')nurseryMark('grip')
      // A hand already in place needs acknowledgement rather than an invitation.
      if (!teach && h && cradleAge > 16 && progress < .1 && !props.introduced && $('narrate').checked) {
        props.introduced = true
        say('finger')
      }
      const talking = speaking?.lineId || pendingLine
      const explaining = teach && (talking === 'guide' || talking === 'finger')
      if (teach && !explaining && h && cradleAge > 16 && !props.explained && progress >= 0.52 && progress < 0.75) {
        props.explained = true
        say('spread')
        // Leave a breath between the grip softening and the first release.
        // Keep progress moving, with the usual timing when narration is off.
        if (clips.spread && (pendingLine === 'spread' || speaking?.lineId === 'spread')) {
          props.holdSeconds = Math.max(9.6, (clips.spread.duration + 1) / (1 - progress))
        }
      }
      if (h && cradleAge > 16 && charge(explaining ? 12 : (props.holdSeconds || 9.6)) && !speaking && !pendingLine) {
        remember(0)
        nurseryMark('sway')
        change(1)
        say('letGo')
      }
    } else if (stage === 1) {
      release = h
      if (!h) {
        props.liftTime = t
        change(2)
      }
    } else if (stage === 2) {
      hint = !h
      rock += dt * (1.22 + Math.min(1.6, pointerSpeed))
      const beat=Math.floor(progress*8)
      if(props.struck===beat){
        // Finish this note even if the player taps and lifts between frames.
        sustaining=h
        progress=Math.min((beat+1)/8,progress+dt/8)
      } else if(h) charge(25.6)
      if(progress>=1){
        nurseryMark('settle')
        held=false
        change(3)
      }
    } else if (u > 3.8) end()
    return
  }
  if (C === 1) {
    if (stage < 0) {
      focus = marble
      ky = -1.1
      kn = 0.31
      if (stage === -3) {
        if (approach(-1.723, 1.397, 1.94, 1.04)) {
          bow = 0.61
          progress = cl(progress + dt / 0.93)
          // Let the palm arrive before drawing the ball back.
          const pull = ease((progress - 0.53) / 0.47)
          rollOnRug(-.96-.077*pull,1.09)
          if (progress === 1) change(-2)
        }
      } else if (stage === -2) {
        sustaining = h
        // A stationary hold still draws the ball back. Let an actual
        // drag lead the movement, and bias the path away from the shins.
        const pull = Math.max(cl(-motion.x),.61*ease(u/2.22))
        if (h) follow(motion, 'pull', pull, 19)
        release = h && (motion.pull > 0.76 || u > 2.4)
        rollOnRug(-1.037-.067*motion.pull,1.09-.13*motion.pull)
        bow = 0.61 + 0.085 * motion.pull
        yaw = 1.94
        reach = 0.85
        if (!h) {
          change(-1)
          here('rollBall', 0.17 + 0.09 * motion.pull, 0.94 + 0.26 * motion.pull)
        }
      } else {
        const push = motion.pull,
          arrival = 1.82 - 0.62 * push,
          turn = arrival + 0.79
        const q = rugTravel(u / arrival),
          back = rugTravel((u - turn) / 1.63)
        yaw = 1.94 + 0.04 * q
        bow = (0.61 + 0.085 * push) * (1 - ease(u / 1.18)) + 0.36 * back
        kr = q * 1.15
        lean = 0.23 * sin(u * 5) * q
        rollOnRug(mix(-1.037-.067*push,-.074,q)-.976*back,1.09-.13*push*(1-q)-.42*q+.81*back)
        if (u >= turn && u - dt < turn) here('rollBall', 0.18, 1.08)
        if (u > turn + 2) advance(0)
      }
    } else if (!stage) {
      // Keep the inside hand clasped and the outside arm free for balance.
      // Turn from the stance at the end of the rise, looking up first.
      ky = pi/2 * ease((progress-.07)/.82)
      kn = -.26*(1-ease(progress/.62))
      kr = 1.3
      if (approach(-.09, .85, 1.72, .12)) {
        bow = .15
        connected = true
        if (charge(1.7)) change(1)
      }
    } else if (stage === 1) {
      let moving = h && progress < 1
      if (moving) {
        const stride = follow(props,'stride',Math.tanh(motion.x) * ease(motion.recent/.45),6)
        charge(10.2 / ((1 + .19 * stride) * (recover ? .28+.72*props.support : 1)))
        kw = walk = 1
      }
      k.x = 0.14 + 1.66 * progress
      p.x = k.x - .23
      ky = 1.47
      yaw = 1.72
      lean = .038*sin(time*5)
      kr = 1.16
      bow = .15 + .29 * catchWeight()
      connected = true
      if (progress >= 1) {
        release = h
        kv = h
        if (!h) change(2)
      } else hint = !h
    } else if (stage === 2) {
      yaw = 1.51
      ky = pi/2
      kr = 1.26
      // Three uneven landings with time to find balance after each.
      const a=ease((u-1.04)/.71), b=ease((u-2.08)/.64), c=ease((u-3.22)/.88)
      k.x=1.8+.115*a+.153*b+.147*c
      lean=.046*sin(5*u)*(1-ease((u-4)/1.1))
      if (u >= 1.2) say('steps')
      if (u > 4.85) {
        ky = -1.27
        kv = 1
      }
      if (u > 5.22) advance(3)
    } else if (stage === 3) {
      // A welcoming hand quickens the reunion. Let the child finish
      // the approach even when the player simply watches.
      ky = -1.34
      kr = 1.48
      kn = -.22
      if (h) props.welcomed = true
      hint = !props.welcomed && u < 1.9
      sustaining = h
      reach = 1.13
      bow = .38
      yaw = 1.72
      const speed = follow(props,'toddle',props.welcomed ? .43 : .18,8)
      kw = +move(K, p.x + .515, p.z, speed)
      if (!kw) change(4)
    } else {
      yaw = 1.53
      ky = -1.55
      kr = 1.32
      reach = 1.11
      bow = 0.45
      lean = 0.22
      if (u > 0.81) remember(1)
      if (u > 4.72) end()
    }
  } else if (C === 2) {
    ky = -0.98
    if (stage < 3) {
      let m = blocks[stage]
      focus = blocks[stage + choice] || m
      // With a load in hand, stay crouched. A pause must not move the
      // parent away from the tower or pull the block back to the floor.
      if (progress>0 || approach(-0.52, 1.015, 1.89)) {
        hint = !h
        // Face the near cube before lifting it. Follow the load around
        // to the tower rather than reaching backwards from the shoulder.
        const nearSide=(m.userData.from ?? m.position).x<0
        // Square the chest to the next cube. A deep bend toward the
        // far cube must leave the inside shoulder clear of the tower.
        const farSide=(m.userData.from ?? m.position).x>.3
        yaw = 1.89 - (nearSide ? .97 : farSide ? .584 : .4)*(1-ease((progress-.37)/.31))
        reach = 1.3
        // Get the palm down to the block before moving it. Transfer the
        // load between hands at the crest instead of switching at the midline.
        const arc = ease((progress-.174)/.826)
        bow = mix((m.userData.from ?? m.position).x>.3 ? .91 : .76,.74-.265*stage,arc)-.31*sin(pi*arc)
        if (!m.userData.from) m.userData.from = m.position.clone()
        // Lift with a stroke or let the same animation complete on a steady hold.
        props.lifting = true
        const lift = Math.max(-motion.y, Number(!!(keys.KeyW || keys.ArrowUp)), -axis[1])
        const effort = follow(props,'towerLift',h ? cl(lift)*(1-ease((progress-.42)/.47)) : 0,9)
        // Bleed off the hand's velocity on release. The last fraction
        // of a stroke still requires a press before committing the layer.
        props.liftRate = mix(props.liftRate ?? 1, h ? 1+.77*effort : 0, response(15))
        sustaining = h
        progress = Math.min(h ? 1 : Math.max(progress,.998), progress + dt*props.liftRate/3.49)
        stackBlock(m,stage,progress)
        if (progress === 1) {
          save.colors[stage] = [rust, green, honey].indexOf(m.material.color.getHex())
          if (save.colors[stage] < 0)
            save.colors[stage] = [rust, green, honey].findIndex((c) => m.material === mats[c])
          here('clack', 0.23, 0.8 + 0.15 * stage)
          piano(196 + stage * 65, 0.32, 0.064)
          choice = 0
          props.lifting = false
          props.liftRate = 1
          props.towerLift = props.towerLiftSpeed = 0
          advance(stage + 1)
        }
      }
    } else if (stage === 3) {
      yaw = 1.87
      kr = 1.43
      lean = 0.17 * sin(u * 4)
      const arc=(start,span)=>{const t=cl((u-start)/span)*span;return 5.45*t*(span-t)}
      k.y=arc(1.42,.292)+arc(2.21,.26)
      kw = +move(K,.537,.522,.46)
      ky = -1.37
      kn = -.23*ease(u/.82)*(1-ease((u-1.5)/.9))
      if (u>=1.25 && !props.atRest) {
        props.fall ??= topple(blocks, (i,speed) => here('clack',Math.min(.25,.066*speed),.88+.12*i))
        props.atRest = props.fall(u-1.25)
      }
      if (u > 2.32 && u - dt <= 2.32) here('giggle', 0.076)
      if (u >= .15) say('tower')
      if (u > 9.8) advance(4)
    } else {
      drawPad.visible = true
      focus = drawPad
      ky = -1.42
      kr = 1.08
      kn = 0.51
      kw = +move(K,.778,1.058,.68)
      if(stage===4){
        const lay=ease(u/1.32)
        drawPad.position.set(.096*(1-lay),.053+.14*(1-lay),1.03-.21*(1-lay))
        drawPad.rotation.x=-pi/2+.295*(1-lay)
      }
      if (stage === 4) {
        if (u > 1.55 && approach(-0.69, 1.23, 1.54, 0.92)) {
          change(5)
        }
      } else if (stage === 5) {
        hint = !h
        yaw = 1.54
        bow = 0.915
        crayon.visible = u >= 0.72
        if (!props.pencil) {
          const first = strokes[0][0]
          crayon.position.copy(drawPad.localToWorld(new V(first[0] / 480 - 0.5, 0.5 - first[1] / 320, 0)))
          crayon.position.add(new V(-0.11, 0.16, 0))
          guideCrayon()
        }
        props.palette.forEach((m, i) => {
          m.visible = true
          m.position.y = choice === i ? 0.186 : 0.101
        })
        crayon.children[0].material = mats[[rust, green, honey][choice]]
        if (h && u >= 0.76) {
          reach = 1.27
          charge(23.4)
          drawTogether(progress)
          drawFree()
          guideCrayon()
          if (Math.floor(progress * 19) !== Math.floor((progress - dt / 23.4) * 19))
            here('crayon', 0.144, 1 + 0.11 * sin(time))
          release = progress === 1
        } else if (progress === 1) {
          freshSketch = save.sketch = ink.image.toDataURL('image/jpeg', 0.83)
          persist()
          crayon.visible = false
          props.palette.forEach((m) => (m.visible = false))
          change(6)
        }
      } else {
        yaw = 1.48
        kv = 1
        wave = 1
        if (u > 1) remember(2)
        if (u > 4.5) end()
      }
    }
  } else if (C === 3) {
    if (!stage) {
      ky = mix(-0.98,1.67,ease((progress-0.07)/0.76))
      kr = 1.21
      // Walk on the child's free side. Leave room for the lunchbox
      // and let the child turn before closing the two inside hands.
      if (approach(k.x - .34, k.z + .565, 1.55, .12)) {
        connected = progress>.4
        if (charge(1.42)) change(1)
      }
    } else if (stage === 1) {
      connected = true
      yaw = 1.39
      ky = 1.47
      if (h && progress < 1) {
        const stride = follow(props,'stride',Math.tanh(motion.x) * ease(motion.recent/.45),6)
        charge(13.3 / (1 + .19 * stride))
        walk = kw = 1
      }
      k.x = mix(props.schoolX ?? -4, 1.27, progress)
      k.z = mix(props.schoolZ ?? 0.44, 0.44, progress)
      p.x = k.x - .34
      p.z = k.z + .565
      bow = 0.145 + 0.046 * sin(progress * pi)
      if (progress >= 1) {
        release = h
        // Look back before turning the body away from the held hand.
        ky = 1.47 - 0.63 * ease(waiting / 0.61)
        nod = 0.22
        kv = h
        if (!h) change(2)
      } else hint = !h
    } else if (stage === 2) {
      yaw = 1.49
      kw = +move(K, 3.97, -0.58, 1.04)
      ky = kw ? 1.92 : -1.22
      if (!kw) {
        kv = 1
        hint = !h
        if (h) {
          wave = 1
          if (charge(1.42)) change(3)
        }
      }
    } else if (stage === 3) {
      yaw = 1.51
      wave = 1
      kv = 1
      ky = -1.18
      if (u > 0.35) remember(3)
      if (u > 4.69) {
        advance(4)
        k.set(-4, 0, 0.44)
        p.set(-4.71, 0, 0.86)
      }
    } else {
      ky = 1.69
      yaw = 1.4
      if (u > 1.21) {
        kw = +move(K, 3.96, -0.58, 1.64)
        if (!kw) say('run')
        if (p.x < 0.55) walk = +move(P, 0.55, 0.86, 0.86)
        if (!kw) {
          ky = -1.18
          kv = wave = 1
        }
      }
      if (u > 14) end()
    }
  } else if (C === 4) {
    yaw = ky = 1.57
    ks = 1
    kr = 1.45
    k.y = 0.457
    if (!stage) {
      if (approach(k.x - .61, k.z + 0.34, 1.68)) {
        bow = .15
        if (charge(1.76)) change(1)
      }
    } else if (stage === 1) {
      bow = .15
      reach = 1.13
      if (progress < 1) {
        // Coast through a missed push. The parent slows the bike by
        // the saddle. Keep both of them moving until the wheels stop.
        const pedal=follow(props,'pedal',h ? cl(motion.x+.52*motion.y) : 0,5)
        const speed=6.61/14.6*(1+.36*pedal)
        const old=props.rideSpeed || 0
        const wish=h ? Math.min(speed,Math.sqrt(2*1.34*6.61*(1-progress))) : 0
        props.rideSpeed=old+T.MathUtils.clamp(wish-old,-1.34*dt,1.04*dt)
        const distance=.5*(old+props.rideSpeed)*dt
        if(h || progress<.998)progress=Math.min(h?1:.998,progress+distance/6.61)
        sustaining=h
        walk=+(distance>.00001)
      }
      ride = progress * 6.61
      k.x = -4 + ride
      p.x = k.x - .61
      if (progress === 1) {
        release = h
        // Preserve the lift already shown during the invitation. Resetting
        // it here would pull the hand back toward the seat for one frame.
        if (h) props.seatLift = 0.31 * ease(waiting/0.7)
        if (!h) {
          change(2)
          here('bikeBell', 0.21, 0.92)
        }
      } else hint = !h
    } else {
      // Accelerate away from the parent's hand and coast to rest.
      const q=lapDistance(u)
      ride = 6.61 + q
      if (q < 2.76) k.x = 2.61 + q
      else if (q < 2.76 + pi * 0.515) {
        cycleYaw = (q - 2.76) / 0.515
        k.x = 5.37 + 0.515 * sin(cycleYaw)
        k.z = 0.7 + 0.515 * (1 - cos(cycleYaw))
      } else {
        cycleYaw = pi
        k.z = 1.73
        k.x = 5.37 - (q - 2.76 - pi * 0.515)
      }
      ky = 1.57 - cycleYaw
      yaw = Math.atan2(k.x - p.x, k.z - p.z)
      if (u > 3.66) remember(4)
      if (u > 3.45) wave = 1
      if (u > 7.9) {
        kv = 1
        hint = !h
        if (h && charge(1.43)) change(3)
      }
      if (stage === 3) {
        cycleYaw = pi
        ky = -pi / 2
        ride = 18.73
        k.set(5.37 - (12.12 - 2.76 - pi * 0.515), 0.457, 1.73)
        kv = 1
        wave = 1
        yaw = -1.35
        hint = false
        if (u > 3.43) end()
      }
    }
    const wobble = 0.127*(1-progress)*(stage<2 ? 1 : 0)*sin(t*4)
    const catchBike = catchWeight()
    alignCycle(mix(wobble,0.18,catchBike))
  } else if (C === 5) {
    if (stage === -1) {
      yaw = 2.03
      ky = -1.31
      nod = 0.44
      if (u > 1.04) {
        kw = u<4.6 ? +move(K,.77,-.86,.69) : 0
        if (!kw) {
          ky = 0.35
          ks = ease((u - 4.6) / 1.19)
          k.z = mix(-.86,-1.289,ks)
          k.y = -.064*ks-.009*sin(pi*ease((u-5.44)/.64))
          kn-=.088*sin(pi*ks)
          if (u > 8.8) advance(0)
        }
      }
    } else {
      ks = 1
      k.y = -.064
      nod = 0.47
      if (!stage && approach(.012,-.735,.24,0)) change(1)
      if (stage) {
        // Turn on the floor, flex the hips, then shift back into the cushion.
        sit = stage === 1 ? ease((u-.47)/1.13) : 1
        p.z = mix(-.735,-1.305,sit)
        bow = .26*sin(pi*sit)
        p.y = -.117*sit-.011*sin(pi*ease((u-1.28)/.66))
        yaw = 0.25
        if (stage === 1 && u >= 1.7) say('noHurry')
        if (stage === 1 && u > 6.2 && speaking?.lineId !== 'noHurry' && pendingLine !== 'noHurry') advance(2)
        else if (stage >= 2) {
          if (stage === 2) {
            hint = !h
            if ((h && charge(5.9)) || u > 13) change(3)
          }
          lean = stage === 2 ? 0.34 + 0.16 * ease(progress) : 0.5
          nod = 0.46 - lean * 0.68
          K.body.rotation.z = lean*.794
          reach = 0.21
          connected = true
          if (stage === 3) {
            if (u > 0.92) remember(5)
            if (u > 13.7) end()
          }
        }
      }
    }
  } else if (C === 6) {
    ky = -0.91
    if (stage < 2) {
      let m = stage === 0 ? toy : blocks[1]
      focus = m
      const startX = stage === 0 ? -2.57 : -1.92
      const preparing = progress > 0 || props.pickup > 0
      if (preparing) {
        yaw = -2.55
        hint = !h
        sustaining = h
      }
      if (preparing || approach(startX + 0.371, 0.433, -2.55)) {
        props.pickup = cl((props.pickup || 0) + (h ? dt : 0) / (stage ? .89 : .62))
        if (h && props.pickup === 1) packStroke('lift', 3.7)
        const rise = ease(progress)
        bow = ease(props.pickup) * (stage ? .663-.418*rise : .711-.466*ease(rise/.654))
        if(stage)kn=.18*sin(pi*ease(progress))
        m.position.y = mix(stage ? 0.2 : 0.008, 0.875, rise)
        m.position.x=startX-(stage?.066:.101)*sin(pi*rise)
        m.position.z=(stage?-.11:-.12)-(stage?.089:.136)*sin(pi*rise)
        if (progress === 1) {
          motion.pack = null
          props.pickup = 0
          props.turn = props.carry = props.turnRate = 0
          props.lifted = m.position.clone()
          change(stage + 10)
        }
      }
    } else if (stage >= 10) {
      const j = stage - 10,
        m = j ? blocks[1] : toy
      focus = m
      hint = !h
      sustaining = h
      props.turnRate = mix(props.turnRate, h ? 1 : 0, response(14))
      props.turn = cl(props.turn + (props.turnRate * dt) / 1.22)
      const turn = ease(props.turn)
      yaw = mix(-2.55, 1.41 - 2 * pi, turn)
      bow = 0.245 * (1 - turn) + (j ? 0.44 : 0.24) * ease(progress)
      // Slow the last step beside the box and keep a held object in the
      // palms during a pause instead of moving on without its owner.
      props.carry = mix(props.carry, h && turn === 1 ? 1 : 0, response(9))
      if (h && turn === 1 && progress < 1) {
        const standZ = props.slots[j].z - 0.086
        const remaining = Math.hypot(p.x + .565, p.z - standZ)
        walk = +move(P, -.565, standZ, Math.min(1.12 * props.carry, 0.115 + remaining * 3.4))
        if (!walk) packStroke('lower', 3.45)
        if (progress === 1) here(j ? 'cloth' : 'paper', 0.14)
      }
      if (progress === 1) {
        release = h
        if (!h) {
          m.position.copy(props.slots[j])
          motion.pack = null
          advance(j + 1)
        }
      }
    } else if (stage === 2) {
      kw = +move(K, 2.873, -1.767, 0.96)
      ky=kw ? 2.54 : facing(k,p)
      kr=.16
      if(approach(2.56,-1.405,facing(p,k),.12) && !kw){
        if(charge(3.02))change(3)
      }
      if(!walk && p.distanceTo(k)<.61)yaw=facing(p,k)
    } else if (stage === 3) {
      if(props.unwind!=null && u-props.unwind>.83)kw=+move(K,3.036,-1.955,.48)
      yaw=facing(p,k)
      ky=facing(k,p)
      kr=.16
      reach=.12
      if (u > 1.04) remember(6)
      release = h
      if (!h && u-(props.unwind??u) > 1.51) change(4)
    } else if (stage === 4) {
      openDoor = ease(u / 1.03) * (1 - ease((u - 5.04) / 1.31))
      if (u > 0.9) kw = +move(K, 2.965, -4.49, .716)
      ky = 2.97
      K.root.visible = u<6.31
      yaw = 2.57
      wave = +(u<5.69)
      nod=.17*ease((u-4.16)/2.33)
      if (u < dt * 1.1) here('hinge', 0.064)
      if (u > 7.8) advance(5)
    } else {
      K.root.visible = false
      focus = props.frame
      if (stage === 5) {
        // Pass the back edge first on the return from the empty chair.
        // Curve around the corner. A right-angle change of course on
        // touchdown displaced the forward foot in a single frame.
        if(p.x>-.525 && p.z<.19)approach(-.554,-.11+.29*ease((-.31-p.x)/.21),1.46,0)
        else if (approach(-.56,.693,1.46,.22) && charge(1.65)) change(6)
      } else {
        yaw = 1.45
        free()
        ghost = ease(u / 1.25) * (1 - ease((u - 7) / 2))
        if (u > 16.5) end()
      }
    }
  } else if (C === 7) {
    let father = role === 'Father'
    ky = father ? 1.58 : -.2
    kr = .08
    ks = father ? 0 : 1
    const strain = (0.5 + 0.5 * sin(t * 0.71)) ** 3 * (1 - ease((u - 16) / 11))
    nod = 0.21 + 0.32 * strain + 0.05 * sin(time * 2.7)
    pose(partner, father ? 0.13 : -1.38, 0, .08, 0, father ? 1 : 0, 0, nod)
    const face=father ? 2.24 : 1.48
    if(!stage){
      // A player can walk to the far side while waiting. Route the
      // assisted return around the footboard before the last step.
      if(!h && Math.hypot(a,b)>.15)props.beside=false
      if(p.x>=2.34 && p.z<1.23)approach(p.x,1.255,face,0)
      else if(p.x>-.61 && p.z>=1.23)approach(-.61,1.255,face,0)
      else if(p.z>1.29)approach(p.x,1.255,face,0)
      else if(father && p.x> -1.07 && p.z>=.68)approach(-1.16,.99,face,0)
      else if(!father && !props.beside && Math.hypot(p.x+.95,p.z-.45)>.001)
        approach(-.95,.45,2.55,0)
      else{
        if(h)props.beside=true
        if(approach(father ? -1.21 : -.56, father ? .32 : -.13,face,.07))change(1)
      }
    }
    if (stage) {
      // Accumulate contact time. An early release keeps credit and offers the hand again.
      if (u < 24 && !h) hint = true
      yaw = face
      reach = .065
      lean = .08
      nod *= 1 - 0.71 * ease(u / 24)
      bow = father ? .018 : .048
      sustaining = h && u < 24
      // The invitation to let go can go unanswered. Their hands rest
      // either way, then the room stays still for a few more breaths.
      if (u >= 24) {
        if (!h || u >= 28.8) {
          props.restAt ??= u
          h = held = buttonDown = false
        } else release = true
        if (props.restAt && u-props.restAt >= 12) end()
      }
    }
  } else if (C === 8) {
    if (t > 15.6) remember(7)
    if (t > 17.2) say('last')
    if (t > finalMenuAt && !speaking && !pendingLine) finishStory()
    return
  }
  pose(P, yaw, walk, reach, wave, sit, 0, C == 1 ? 0.343 : C == 7 ? 0.19 : 0.076)
  crouch(bow)
  pose(K, ky, kw, kr, kv, ks, lean, C == 8 ? 0.39 : nod + kn)
  if(C===1 && K.motion.balance && stage>=0) {
    toddlerBalance()
    if(stage===2)for(const when of [1.75,2.72,4.10,4.83])
      if(u>=when && u-dt<when)here('foot',.065,1.23,false,K.pos)
  }
  if (C === 7 && stage) {
    if (held && u > 2 && u < 22 && Math.floor(u / 5) !== Math.floor((u - dt) / 5)) here('cloth', 0.045, 0.83)
    const effort = (0.5 + 0.5 * sin(t * 0.71)) ** 3 * (1 - ease((u - 16) / 11))
    const enter = ease(u/1.24)
    P.head.rotation.x = mix(P.head.rotation.x,(role==='Father' ? .13 : -.157)+.071*effort,enter)
    P.body.rotation.x += .042*effort*enter
    K.head.rotation.z = mix(K.head.rotation.z,.113*effort,enter)
    K.head.rotation.x = mix(K.head.rotation.x,nod+.13,enter)
  }
  if (C === 7) {
    bedsideGrip()
    if(stage)bedsideVisit()
    else if(role==='Father' && h && Math.hypot(p.x+1.21,p.z-.32)<.62){
      const pre=ease(1-Math.hypot(p.x+1.21,p.z-.32)/.62)
      const hand=P.arms[0].userData.fore.localToWorld(new V(0,-.294,0))
      touch(P,0,hand.lerp(P.body.localToWorld(new V(-.28,1.16,.35)),pre),new V(-.42,-1,-.1))
    }
    else if(role==='Mother' && props.beside){
      // Let the elbow fold while approaching, well before the bed edge.
      const prepare=ease((P.pos.x+.99)/.34)
      const palm=P.arms[1].userData.fore.localToWorld(new V(0,-.294,0))
      const ready=P.body.localToWorld(new V(.315,1.324,.236))
      if(prepare)touch(P,1,palm.lerp(ready,prepare),new V(1,-.23,-.22))
    }
  }
  if (C===1 && stage===3 && !visitName() && K.motion.balance) {
    const close=ease((.815-p.distanceTo(k))/.295)
    if(close)embraceToddler(close)
  }
  if (connected) {
    join(1, 0, C == 1 ? 0.67 : 0.53)
  }
  if (C === 3 && stage < 4) carryLunch(1)
  if (C === 1 && stage < 0 && bow > 0.46)
    touch(P, 1, marble.position.clone().add(new V(-.117,.176,.049)))
  // advance() changes stage before the first roll tick. Keep the hips
  // down on that boundary, too.
  if (C===1 && (stage<0 || (stage===0 && visit.stage===-1))) toddlerRise(0,1)
  if (C === 1 && stage === -1) {
    const sinceCatch = u - (1.82 - 0.62 * motion.pull)
    if (sinceCatch > -0.4 && sinceCatch < 1.04)
      touch(K, 1, marble.position.clone().add(new V(.121,.146,-.091)))
  }
  if (C === 1 && stage === 4) {
    embraceToddler()
  }
  if (C === 2 && stage < 3 && reach) {
    const m=blocks[stage]
    const q=ease((progress-.174)/.826)
    // Keep the far hand clear until the block has cleared the chest.
    const nearSide=m.userData.from?.x<0
    const give=ease((q-.51)/.29), take=ease((q-(nearSide ? .25 : .2))/.24)
    for(let j=0;j<2;j++){
      const palm=P.arms[j].userData.fore.localToWorld(new V(0,-.294,0))
      const near = nearSide ? mix(.016,-.197,ease((q-.22)/.256)) : -.197
      const edge=m.localToWorld(new V(near,.19,j ? -.086 : m.userData.from?.x>.3 ? -.008 : .017))
      const amount=j ? take : 1-give
      if(j && stage>0 && take<1){
        const clear=new V(-.208,.469+.161*(stage-1),.461)
        // Lead with the wrist above the finished layer before reaching in.
        clear.y+=.334*ease((q-.07)/.17)
        palm.copy(clear)
      }
      if(amount>0 || (j && stage>0 && q<.4)){
        // Lift the releasing hand over the top edge before unfolding.
        palm.lerp(edge,amount)
        if(!j){
          palm.y+=.108*sin(pi*give)
          // Clear the upper corner on the diagonal reach for the next cube.
          palm.y+=.127*(1-ease(progress/.164))
        }
        touch(P,j,palm)
      }
    }
  }
  if (C===2 && stage===6 && visit.stage===5) {
    childBend(props.lastBend || 0,.98*(props.lastBend || 0))
    K.head.rotation.x -= .66*(props.lastBend || 0)
  }
  if(C===2 && stage===3 && u<2.94){
    const pulse=(start,peak,end)=>ease((u-start)/(peak-start))*(1-ease((u-peak)/(end-peak)))
    const load=pulse(1.05,1.29,1.46)+pulse(1.67,1.82,2.19)+pulse(2.43,2.59,2.94)
    const tuck=pulse(1.45,1.58,1.71)+pulse(2.22,2.36,2.47)
    childBend(.32*load+.135*tuck,u<1.68?0:.09*load)
    K.head.rotation.x-=.086*load
  }
  if (C===2 && stage===3 && u<1.68) {
    const reach = ease((u-.54)/.58)*(1-ease((u-1.37)/.31))
    if(reach)childBend(0,.19*reach)
    if (reach>0) {
      const palm=K.arms[1].userData.fore.localToWorld(new V(0,-.294,0))
      // Follow through with the palm instead of chasing the falling block.
      const sweep=ease((u-1.17)/.36)
      const corner=new V(.277-.084*sweep,.88-.052*sweep,.684-.184*sweep)
      touch(K,1,palm.lerp(corner,reach))
    }
  }
  if (C === 2 && stage === 5 && props.pencil) {
    // Aim the shaft from the paper toward the drawing shoulder. The nib,
    // grip and follower hand now share one physical line, even on free strokes.
    const nib = props.pencil.clone().add(new V(0.11, -0.16, 0))
    nib.y += 0.108 * sin(pi * props.penLift) ** 2
    const axis = P.arms[1].getWorldPosition(new V()).sub(nib)
    const grip = T.MathUtils.clamp(axis.length() - 0.505, 0.17, 0.352)
    axis.normalize()
    crayon.quaternion.setFromUnitVectors(new V(0, 1, 0), axis)
    crayon.position.copy(nib).addScaledVector(axis, 0.195)
    touch(P, 1, nib.clone().addScaledVector(axis, grip))
    // They draw together. The shorter arm braces the paper at its
    // near edge while the adult guides the crayon across the page.
    const crouched = ease(u/.79)
    props.lastBend = crouched
    childBend(crouched,.98*crouched)
    if (crouched>.1) {
      const edge=drawPad.localToWorld(new V(-.038,.444,.047))
      const palm=K.arms[0].userData.fore.localToWorld(new V(0,-.294,0))
      touch(K,0,palm.lerp(edge,ease((u-.26)/.53)))
    }
    K.head.rotation.y += .24*crouched*(nib.z-1.03)
    K.head.rotation.x -= .66*crouched
  }
  if (C === 4) {
    if (reach && stage <= 2) touch(P,1,saddlePoint(props.seatLift ?? 0))
    // Keep the hand hovering for a beat after the seat slips away.
    if(stage===2 && u<3.4) {
      const hand=P.arms[1].userData.fore.localToWorld(new V(0,-.298,0))
      // Remember the point in space where the child left the parent.
      // Chasing the moving saddle makes the elbow lock straight.
      props.releasedAt ??= saddlePoint(1)
      const hover=props.releasedAt.clone()
      hover.y += .047*sin(pi*ease(u/1.55))
      hover.x += .083*ease(u/.82)
      touch(P,1,hand.lerp(hover,1-ease((u-.92)/2.48)))
    }
    pedalPose(kv)
  }
  // The child takes their keepsake during "pick", never on the parent's
  // final frame of packing. Before that beat both objects stay in the box.
  if(C===6 && (stage===2 || stage===3) && props.taken){
    // A held goodbye lingers. Open the arms in sequence after release,
    // allowing the hands to clear the body before turning for the door.
    const letGo=stage===3 && !held
    if(letGo)props.unwind??=u
    const part=props.unwind==null ? 0 : u-props.unwind
    const near=1-ease((p.distanceTo(k)-.55)/.24)
    const squeeze=stage===2 ? ease((progress-.18)/.55) : 1-ease(part/.64)
    goodbyeHug(near*(1-ease((part-.32)/1.05)),near*(1-ease(part/1.15)),squeeze)
  }
  if (C === 6 && stage >= 2 && stage <= 4 && props.taken) {
    carryKeepsake(null,1)
  }
  if (C === 6) {
    if (stage >= 10) {
      const j = stage - 10,
        m = j ? blocks[1] : toy,
        turn = ease(props.turn)
      const radius = mix(.66, .541, turn)
      const palm = P.root.localToWorld(
        new V(0, 0.875 + 0.07 * sin(turn * pi) + 0.54 * P.body.position.y, radius),
      )
      m.position.copy(props.lifted).lerp(palm, ease(props.turn / 0.29))
      m.position.lerp(props.slots[j], ease(progress))
    }
    if (stage >= 10 || (stage < 2 && props.pickup > 0)) {
      const m = stage % 10 ? blocks[1] : toy
      const center = m.position.clone().add(new V(0, m === toy ? 0.246 : 0.052, 0))
      for (let i = 0; i < 2; i++) {
        const side = new V((i ? 1 : -1) * (m === toy ? .189 : .218), 0, 0).applyQuaternion(
          P.root.quaternion,
        )
        touch(P, i, center.clone().add(side))
      }
    }
    for (let [obj, x, z] of doorParts) {
      let dx = x - 3.685,
        dz = z + 2.73,
        // Open outwards, clear of the figure waiting on the inside.
        r = -openDoor * pi/2
      obj.rotation.y = r
      obj.position.x = 3.685 + dx * cos(r) + dz * sin(r)
      obj.position.z = -2.73 - dx * sin(r) + dz * cos(r)
    }
  }
  if (C === 2 && stage === 3 && u>2.16 && u<3.92) {
    // Gather both hands, clap three times, then let the elbows drop.
    const gather = ease((u-2.16)/.32)*(1-ease((u-3.57)/.35))
    const apart = .5+.5*cos(6*pi*cl((u-2.48)/1.09))
    for (let j=0;j<2;j++) {
      const palm = K.arms[j].userData.fore.localToWorld(new V(0,-.298,0))
      const meet = K.body.localToWorld(new V((j?1:-1)*(.028+.202*apart),1.26+.035*apart,.37))
      touch(K,j,palm.lerp(meet,gather))
    }
  }
  if (C===4 && stage===1) {
    const look = ease(u/.53)*(1-ease(progress*1.6))
    K.head.rotation.y = mix(K.head.rotation.y,-.85,look)
  }
  if (C === 5 && (stage > 0 || (stage === 0 && visit.stage === 0 && visit.index >= 2))) {
    props.cup0.position.copy(teaRest(K.body.rotation.z))
    holdTea()
  }
  if (C === 7) {
    for (let eye of (role === 'Father' ? partner : K).eyes)
      eye.scale.y *= 1 - 0.83 * (0.5 + 0.5 * sin(t * 0.71)) ** 3
  }
  if (recover > 0) {
    K.head.rotation.z += (C===1?.087:.16) * sin(recover * 6) * catchWeight()
  }
  settle(P)
  settle(K)
  if (partner) settle(partner)
  if(C===7 && role==='Father')restPalm()
}
// The light belongs to the person and the places they touch. Keep this
// separate from global exposure, which responds to the player's fingers.
function familyLights(){
  const pool=()=>({centre:new V(),scale:new V(1,1,1),strength:0})
  return {
    carried:pool(), reflected:pool(), detail:pool(),
    given:0,play:0,steps:0,sole:new V(),lastStep:-1,landedAt:-10,
    child:new V(),parent:new V(),mid:new V(),
  }
}
function spill(light,point,radius,height,power,depth=radius) {
  light.centre.copy(point)
  light.scale.set(1/radius,1/height,1/depth)
  light.strength=power
}
function illuminateFamily(){
  const light=lightRig.family
  const {carried,reflected,detail,child,parent,mid,given}=light
  const quiet=$('soft').checked || $('still').checked || reducedMotion.matches
  const name=visitName()
  carried.strength=reflected.strength=detail.strength=0
  if(C===0 || C===8){
    const baby=infant.parent
    baby.getWorldPosition(child).lerp(baby.userData.head.getWorldPosition(mid),.45)
    const next=C===8
    const handoff=next ? ease((t-9.5)/7.2) : save.generation ? 1 : 0
    // The two nurseries begin identically. The warmth on the new
    // parent's chest gathers around the swaddle as the older parent appears.
    const heldLight=Math.max(handoff,given)
    spill(carried,child,.55+.22*heldLight,.58+.25*heldLight,.08+.36*heldLight)
    if(next){
      hero.userData.head.getWorldPosition(parent)
      parent.y-=.41
      spill(reflected,parent,1.25,1.44,.11+.26*ease((t-7.8)/2.8)*(1-handoff))
      grand.head.getWorldPosition(mid)
      mid.y-=.37
      spill(detail,mid,1.09,1.55,.32*ease((t-10)/6))
    }else{
      const palm=gripCenter()
      const clasp=stage<2 ? reachAmt : 1-ease((t-(props.liftTime??0))/2.3)
      spill(reflected,child,1.38,1.03,.12*heldLight)
      spill(detail,palm,.145,.145,(.27+.42*motion.squeeze)*clasp)
    }
    return
  }
  // Body-space centres follow the actual seated lean, turn and bicycle bank.
  K.body.localToWorld(child.set(0,1.22,.018))
  P.body.localToWorld(parent.set(0,1.19,.018))
  const visible=K.root.visible
  const feet=mid.copy(K.pos)
  feet.y=.06
  if(C===1){
    const age=t-light.landedAt
    const steps=light.steps ? (light.steps-1+ease(age/.68))/4 : 0
    spill(carried,child,.62,.73,.21+.17*given)
    spill(reflected,feet,1.04+2.52*steps,.63+1.13*steps,.23+.2*steps)
    if(light.steps && !quiet){
      const rise=ease(age/.19)*(1-ease((age-.19)/.61))
      spill(detail,light.sole,.25+.72*ease(age/.82),.22,.66*rise)
    }
  }else if(C===2){
    // Open the rug from the train track to the blocks and drawing paper.
    const play=ease(light.play)
    spill(carried,child,.78,.91,.21+.13*given)
    mid.set(.16,.06,2.29-1.64*play)
    spill(reflected,mid,1.08+2.56*play,.91+.44*play,.23+.19*play,.72+1.9*play)
    if(name==='rebuild'){
      const index=Math.min(2,Math.floor(visit.age/10))
      const age=visit.age-10*index
      spill(detail,blocks[index].position,.67,.66,.22*ease((age-2)/1.4)*(1-ease((age-8.7)/1.2)))
    }
  }else if(C===3 || C===4){
    // A small source follows the child all the way through the gate,
    // round both bends of the path and back to the waiting parent.
    const bikeRide=C===4
    const solo=stage>=2 ? ease((t-light.soloAt)/1.9) : 0
    spill(carried,child,bikeRide?.98:.79,1.22,.27+.21*given+.32*solo)
    spill(reflected,feet,1.05+.58*solo,.74,.32+.24*given+.86*solo,1.02+.32*solo)
    if(joined && !solo)spill(detail,joined,.34,.4,.24*warmth)
  }else if(C===5){
    // Two islands of lamplight on the upholstery. As the teenager leans
    // in, the two centres and radii converge, without doubling exposure.
    const lean=stage<2 ? 0 : name==='shoulder' ? ease((visit.age-2.8)/6.4) : 1
    mid.lerpVectors(parent,child,.5)
    const centre=child.lerp(mid,lean)
    parent.lerp(mid,lean)
    const size=.57+.93*lean
    spill(carried,centre,size,.95+.44*lean,.29+.036*given)
    spill(reflected,parent,size,.95+.44*lean,.285)
    if(lean)spill(detail,mid,1.95,1.82,.16*lean)
  }else if(C===6){
    // The doorway keeps its light after the adult leaves. The second
    // pool stays behind on the keepsakes, never following an invisible actor.
    const leaving=stage===4 ? ease((u-.86)/2.1) : !visible ? 1 : 0
    if(visible)spill(carried,child,.99,1.41,.31)
    const home=stage===3 ? ease(u/1.5) : (stage>=4 && stage<10) ? 1 : 0
    mid.set(2.8,.83,-1.96)
    spill(reflected,mid,1.86,2.34,.12+.38*home)
    mid.set(-.39,.25,.78)
    spill(detail,mid,3.28,2.5,.15+.28*leaving)
  }else if(C===7){
    // Follow the real supporting hand until it leaves the back or palm.
    const touch=props.bedReach||0
    spill(carried,child,.77,1.06,.09+.078*given)
    const hand=P.arms[role==='Father'?0:1].userData.fore.localToWorld(mid.set(0,-.294,0))
    spill(reflected,hand,.51,.44,.23*touch)
    spill(detail,hand,.19,.18,.56*touch)
  }
}

// Two beats in the arms of the parent. Move the existing key light with
// the swaddle, then ease it back to its usual place above the cot.
function nurseryLight() {
  const lights = [], unlit = new Map()
  // Shared materials (including window stars) must only be dimmed once.
  world.traverse(o => {
    if (o.isLight && o !== L) lights.push({ light: o, intensity: 0 })
    const m = o.material
    if (m && (m.isMeshBasicMaterial || m.isSpriteMaterial || m.isPointsMaterial)
        && !unlit.has(m) && (m.color.r || m.color.g || m.color.b)) unlit.set(m, m.color.clone())
  })
  const key = L.color.clone(), first = new T.Color(0xffb668)
  const range = L.distance, bounceRange = F.distance
  const offset = new V(-.018, .279, .257), bounce = new V(.23, .47, .52), source = new V()
  // Keep one lighting program throughout the shot. Stop updating the
  // six shadow faces once the key has returned to the normal rig.
  if (R.shadowMap.enabled && !compactGPU) {
    L.castShadow = true
    L.shadow.mapSize.setScalar(256)
    L.shadow.camera.near = .035
    L.shadow.bias = -.0006
    L.shadow.normalBias = .008
  }
  return function renderNursery(ambient) {
    const settle = ease((t - 5) / 3)
    if (L.castShadow) {
      L.shadow.intensity = .82 * (1 - settle)
      L.shadow.autoUpdate = (t > 1.6 && t < 8) || !L.shadow.map
    }
    if (t >= 8) {
      R.render(world, cam)
      return
    }
    const quiet = $('soft').checked || $('still').checked || reducedMotion.matches
    const beat = quiet ? 0 : ease((t - 1.66) / .23) * (1 - ease((t - 1.89) / .43))
    const wake = quiet ? ease((t - 1.6) / 2) : ease((t - 2.49) / .76)
    const open = ease((t - 2.6) / 3.6)
    const flutter = quiet ? 1 : 1 + .068 * sin(7.1*t) + .037 * sin(12.3*t)
    source.copy(lightRig.family.child).add(offset)
    source.y += .15 * open
    L.position.lerp(source, 1 - settle)
    L.color.lerpColors(first, key, open)
    L.distance = mix(.73 + .47 * wake + 1.85 * open, range, settle)
    L.intensity = mix((.132 * beat + (.218 + .093 * open) * wake) * flutter, L.intensity, settle)

    // Stage the actual lamps and the materials that supply their own
    // light. Save this frame's animated levels, including the lantern.
    const lamp = ease((t - 3.55) / 2.95)
    const background = world.backgroundIntensity
    world.backgroundIntensity *= ambient
    for (const entry of lights) {
      const light = entry.light
      entry.intensity = light.intensity
      // A trace of the same window light stays on the swaddle through
      // the rest between heartbeats, even on a slow first draw.
      const outside = light===lightRig.sky ? Math.max(.018,ambient) : ambient
      light.intensity *= light.userData.lantern ? lamp : outside
    }
    // Reuse the hand light for a softer reflection off the blanket.
    F.position.copy(lightRig.family.child).add(bounce)
    F.distance = 1.21 + .31 * open
    F.intensity = (.086 * beat + .23 * wake) * (1 - settle)
    for (const [m, colour] of unlit) {
      colour.copy(m.color)
      m.color.multiplyScalar(m.userData.lantern ? lamp : ambient)
    }
    try {
      R.render(world, cam)
    } finally {
      world.backgroundIntensity = background
      for (const { light, intensity } of lights) light.intensity = intensity
      for (const [m, colour] of unlit) m.color.copy(colour)
      L.color.copy(key)
      L.distance = range
      F.distance = bounceRange
    }
  }
}

// Render in linear light, then shade contact edges and scatter bright light.
// Opposite samples cancel on slopes. All depth differences are in world units.
const film = (() => {
  const depth = new T.DepthTexture(1, 1, T.UnsignedIntType)
  const target = new T.WebGLRenderTarget(1, 1, {
    depthTexture: depth,
    samples: Math.min(compactGPU?2:4, R.capabilities.maxSamples),
    type: gl.getExtension('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
  })
  const bloom = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const passCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2))
  quad.frustumCulled = false
  const uniforms = {
    clouds: { value: cloudNoise() },
    wind: { value: 0 },
    frameTex: { value: target.texture },
    zTex: { value: depth },
    mistTex: { value: bloom.texture },
    px: { value: new T.Vector2() },
    span: { value: 7 },
    mood: { value: new T.Vector3() },
    power: { value: 1 },
    nurseryPool: { value: -1 },
    ambient: { value: 1 },
    softLight: { value: 1 },
    carried: { value: null }, reflected: { value: null }, detail: { value: null },
    shoulder: { value: 0 },
    warmth: { value: 0 },
    centre: { value: new T.Vector2() },
    cameraBasis: { value: new T.Matrix4() },
    windowMode: { value: 0 },
    focal: { value: 18 },
    aperture: { value: 0 },
    shaftTint: { value: new T.Color() },
  }
  const vertexShader = 'varying vec2 coord; void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}'
  function program(source) {
    return new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms,
      vertexShader,
      fragmentShader:
        `
 varying vec2 coord;
 uniform sampler2D frameTex,zTex,mistTex,clouds;
 uniform float wind;
 uniform vec2 px,centre;
 uniform float span,power,warmth,shoulder,nurseryPool,ambient;
 uniform vec3 mood,shaftTint;
 uniform mat4 cameraBasis;
 uniform float windowMode,focal,aperture;
 ` + source,
    })
  }
  const collect = program(`
 void main(){
 vec3 total=vec3(0.);
 for(int i=0;i<12;i++){
 float a=float(i)*2.399963;
 vec3 tap=texture2D(frameTex,coord+vec2(cos(a),sin(a))*sqrt(float(i))*px*1.9).rgb;
 // Keep reflected cloth and skin out of the halo. Fade into the
 // emissive range smoothly, including the lower precision fallback.
 float peak=max(tap.r,max(tap.g,tap.b));
 total+=max(min(tap,vec3(3.))-vec3(.48),vec3(0.))*smoothstep(.58,1.10,peak);
 }
 gl_FragColor=vec4(total/12.,1.);
 }`)
  const finish = program(`
 // Integrate the four panes only between the camera and the first opaque surface.
 float windowLight(vec2 xy,float depth,float seed){
   if(windowMode<.5) return 0.;
   vec3 eye=(cameraBasis*vec4(xy*span*vec2(px.y/px.x,1.),0.,1.)).xyz;
   vec3 ray=-cameraBasis[2].xyz;
   float start=max(0.,(3.25-eye.y)/ray.y);
   float travel=min(.1+99.9*depth,-eye.y/ray.y)-start;
   if(travel<=0.)return 0.;
   float beam=0.;
   for(int i=0;i<8;i++){
     vec3 p=eye+ray*(start+travel*(float(i)+seed)*.125);
     vec3 q=windowMode<1.5?p-vec3(-.035,2.101,-1.88):vec3(-p.z-.193,p.y-1.879,p.x+3.878);
     if(q.z<0.||q.z>4.75)continue;
     vec2 uv=abs((q.xy+vec2(-.24,.55)*q.z)/(windowMode<1.5?1.06:1.344));
     vec2 panes=1.-smoothstep(vec2(.18,.214),vec2(.32,.38)+.024*q.z,abs(uv-vec2(.27,.32)));
     beam+=panes.x*panes.y*exp(-.57*q.z);
   }
   return beam*travel*.125;
 }
 // Distances are measured at the visible surface, so a foreground
 // railing or a person passing the camera never gets a painted halo.
 struct Pool { vec3 centre; vec3 scale; float strength; };
 uniform Pool carried,reflected,detail;
 uniform float softLight;
 float radiance(Pool p,vec3 surface){
   vec3 local=(surface-p.centre)*p.scale;
   float d=max(0.,1.-dot(local,local));
   return softLight*p.strength*d*d;
 }
 vec3 familyBounce(vec3 colour,vec3 surface){
   float pool=radiance(reflected,surface);
   float source=radiance(carried,surface);
   float touch=radiance(detail,surface);
   // Protect the whites on the quilt and the eyes, retain cloth and floor grain.
   vec3 amber=vec3(1.,.535,.146);
   vec3 flame=vec3(1.,.738,.306);
   vec3 incoming=pool*amber+source*mix(amber,flame,.26)+touch*flame;
   vec3 headroom=max(vec3(.0),vec3(1.14,1.075,1.02)-colour);
   return colour+headroom*(1.-exp(-incoming*(.064+colour*1.79)));
 }
 float randomPixel(vec2 st){return fract(52.982*fract(dot(st,vec2(.06711056,.00583715))));}
 float diff(vec2 pos,float z){return (z-texture2D(zTex,pos).r)*99.9;}
 float shelter(vec2 offset,float z,float radius){
 float a=diff(coord+offset,z),b=diff(coord-offset,z);
 float a1=clamp(a/radius,-1.,1.);
 float b1=clamp(b/radius,-1.,1.);
 return max(0.,a1+b1-.036)*(1.-smoothstep(.24,.81,max(abs(a),abs(b))));
 }
 void main(){
 float z=texture2D(zTex,coord).r;
 float grain=randomPixel(gl_FragCoord.xy);
 vec2 xy=coord-.5;
 float vig=dot(xy,xy);
 vec3 col=texture2D(frameTex,coord).rgb;
 vec3 glow=texture2D(mistTex,coord).rgb*.18;
 float occlusion=0.;
 for(int i=0;i<12;i++){
 float k=(float(i)+.54)/12.;
 float theta=float(i)*2.4+grain*.56;
 vec2 radial=vec2(cos(theta),sin(theta))*px/px.y;
 float rad=.017+.21*k*k;
 if(z<.9999)occlusion+=shelter(radial*rad/span,z,rad*.94);
 glow+=texture2D(mistTex,coord+radial*(.004+k*k*.071)).rgb*(1.-.57*k)/10.;
 }
 float shadow=clamp(occlusion*.076,0.,.54);
 col*=1.-shadow*vec3(.88,1.,1.);
 col+=glow*vec3(.56,.40,.29);
 float luminance=dot(col,vec3(.2126,.7152,.0722));
 vec3 shade=vec3(.014,.019,.049);
 if(z<.9999){
 // The focus plane travels from the embrace to the child, never through the interface.
 float defocus=smoothstep(1.13,3.91,abs(.1+99.9*z-focal));
 float blur=max(smoothstep(.34,.57,abs(coord.y-.5))*.39,defocus*aperture);
 if(blur>.01){
 vec2 delta=px*(1.1+1.28*blur);
 vec3 edge=(texture2D(frameTex,coord+delta).rgb+texture2D(frameTex,coord-delta).rgb+texture2D(frameTex,coord+vec2(delta.x,-delta.y)).rgb+texture2D(frameTex,coord+vec2(-delta.x,delta.y)).rgb)*.25;
 col=mix(col,edge,blur);
 }
 col*=mood*power;
 col+=shaftTint*windowLight(xy,z,grain)*(.87+.13*sin(.42*wind+xy.y*4.));
 col=mix(col,vec3(luminance),.034);
 col+=ambient*shade*(1.-smoothstep(.01,.29,luminance))*.53;
 col=col*(1.22+.21*col)/(1.+.64*col);
 col*=1.-.20*smoothstep(.09,.53,vig);
 }else{
 vec2 p=(coord-vec2(.5,.38))*vec2(1.3,2.1);
 float bank=1.-smoothstep(.12,.66,length(p));
 float a=texture2D(clouds,p*.73-vec2(wind*.019,wind*.004)).r;
 float b=texture2D(clouds,p*1.47+vec2(wind*.013,wind*.009)+.18*a).r;
 float mist=bank*smoothstep(.22,.84,a*.62+b*.38);
 col=mix(col,vec3(.23,.336,.429),mist*.39*ambient)+glow*.25;
 col+=warmth*bank*(.19+mist)*vec3(.063,.031,.011);
 }
 col+=ambient*vec3(.008,.003,.0)*max(.0,1.-length(coord-centre)*2.);
 // Roll bright pavement and petals into the display range without dimming the figures.
 vec3 highlights=max(col-.55,vec3(0.));
 col-=shoulder*highlights*(1.-1./(1.+2.6*highlights));
 if(z<.9999 || nurseryPool>=0.){
   vec3 surface=(cameraBasis*vec4(xy*span*vec2(px.y/px.x,1.),-(.1+99.9*z),1.)).xyz;
   if(z<.9999)col=familyBounce(col,surface);
   if(nurseryPool>=0.){
   vec3 delta=(surface-vec3(.0,1.49,-.51))*vec3(.93,.79,1.);
   float pool=1.-smoothstep(.64+nurseryPool*1.8,1.68+nurseryPool*2.8,length(delta));
   col*=mix(vec3(.015,.024,.047)+.66*nurseryPool,vec3(1.),pool);
   }
 }
 col=pow(max(col,vec3(.0)),vec3(.455));
 col=col*1.079-.041;
 col+=(grain-.5)*.019;
 gl_FragColor=vec4(col,1.);
 }`)
  const buf = new T.Vector2()
  return function (ambient) {
    uniforms.ambient.value = ambient
    R.getDrawingBufferSize(buf)
    let w = buf.x,
      h = buf.y
    target.setSize(w, h)
    bloom.setSize(Math.ceil(w / 5), Math.ceil(h / 5))
    uniforms.px.value.set(1 / w, 1 / h)
    cam.updateMatrixWorld()
    uniforms.cameraBasis.value.copy(cam.matrixWorld)
    const birth = !C || C === 8
    const subject = birth ? infant.parent.getWorldPosition(new V()) : joined?.clone() ?? lens.at.clone()
    if (!C){
      subject.lerp(gripCenter(),lens.gripShot||0)
      const age=hero.userData.exitTime||0
      if(age>5.7)subject.lerp(hero.userData.feet[1].foot.getWorldPosition(new V()),ease((age-5.7)/2.88)*(1-ease((age-13)/3.42)))
    }
    if (C === 8 && grand) subject.lerp(grand.head.getWorldPosition(new V()),ease((t-9)/5))
    if ((C===3 || C===4) && stage===2) subject.lerp(K.head.getWorldPosition(new V()),ease(u/2))
    if (C===2 && stage===5 && crayon) subject.copy(crayon.position)
    if (C===7) subject.lerp((role==='Father'?partner:K).head.getWorldPosition(new V()),0.6)
    const distance = -subject.applyMatrix4(cam.matrixWorldInverse).z
    if (lens.focal == null) lens.focal = distance
    uniforms.focal.value = follow(lens,'focal',distance,4)
    uniforms.aperture.value = $('still').checked || reducedMotion.matches ? 0 : birth || C===7 ? 0.69 : 0.46
    uniforms.windowMode.value = C === 3 || C === 4 ? 0 : !C || C === 8 ? 1 : 2
    const night = !C || C === 8 || C === 5 || C === 7
    uniforms.shaftTint.value.setHex(night ? 0x96c5ff : 0xffdc9e).multiplyScalar(ambient * (night ? 0.052 : 0.115))
    uniforms.wind.value = breezeTime
    uniforms.warmth.value = ambient * warmth * ($('soft').checked ? 0.46 : 1)
    const family=lightRig.family
    // Keep the edges of the separate pads visible under the warm spill.
    uniforms.softLight.value = ambient * (1-.49*lens.gripShot) * ($('soft').checked ? .62 : 1)
    uniforms.carried.value=family.carried
    uniforms.reflected.value=family.reflected
    uniforms.detail.value=family.detail
    uniforms.span.value = cam.top * 2
    uniforms.mood.value.set(
      ...[
        [1.07, 1.02, 1.02],
        [1.04, 1.05, 1.06],
        [1.06, 1.04, 0.988],
        [1.04, 1.04, 0.985],
        [1.08, 0.988, 0.94],
        [0.96, 1.01, 1.14],
        [1.04, 0.97, 1.02],
        [0.96, 1.04, 1.11],
        [1.06, 1.02, 1.01],
      ][C === 8 ? 0 : C],
    )
    uniforms.shoulder.value = C === 3 ? 1 : C === 4 ? 0.76 : !C ? .32 + .55 * lens.gripShot : 0
    uniforms.nurseryPool.value = C===0 ? cl(.61*discovered + .31*openness + .31*warmth + .14*ease(stage/2)) : -1
    uniforms.aperture.value *= 1-lens.vista
    uniforms.power.value = [1.04,.89,1.02,1.06,1.1,1.19,1.13,1.14,1.25][C] * (1-.26*lens.gripShot)
    uniforms.centre.value.set(0.5, 0.49)
    if (birth) {
      hero.userData.syncFigure()
      if(grand?.root.visible && grand.root.parent===world)grand.root.userData.fit()
      infant.parent.userData.syncFigure()
    } else {
      P.root.userData.syncFigure()
      K.root.userData.syncFigure()
      partner?.root.userData.syncFigure()
    }
    illuminateFamily()
    cullScenery()
    R.setRenderTarget(target)
    if (birth) lightRig.opening(ambient)
    else R.render(world, cam)
    quad.material = collect
    R.setRenderTarget(bloom)
    R.render(quad, passCamera)
    quad.material = finish
    R.setRenderTarget(null)
    R.render(quad, passCamera)
  }
})()

function render() {
  let birth = C == 0 || C == 8,
    street = C == 3 || C == 4,
    transfer = C == 8 ? ease((t - 7) / 6) : 0,
    fixed = $('still').checked
  cameraBeat(birth, street, fixed)
  L.position.set(
    C == 8 ? mix(-1.23, 0.62, transfer) : P.pos.x + 0.72,
    2.13,
    (C == 8 ? 0.31 : P.pos.z) + 0.94,
  )
  L.intensity = street
    ? 1.6
    : birth
      ? 4.1
      : C === 5
        ? 1.34 + ease((u - 1) / 5) * (stage === 3 ? 1.86 : 0)
        : 2.12
  F.intensity = C == 8 ? transfer * 1.82 : 0
  if (!birth) {
    holdWarm = mix(holdWarm, joined || held ? 1 : 0, response(5))
    const mid = joined || P.arms[1].userData.fore.localToWorld(new V(0, -0.29, 0))
    F.position.copy(mid).add(new V(0.11, 0.128, 0.14))
    F.intensity = holdWarm * (0.085 + 0.036 * beatGlow)
    F.position.y += 0.13
  }
  if (C === 7 && stage) {
    const mid=joined?.clone() || cueAnchor()
    L.position.lerp(mid.add(new V(0.11, 0.66, 0.94)), ease(u / 2.23))
    L.intensity = 0.88 + sin(u * 1.83) * 0.067
    F.intensity *= 0.46
  }
  for (const update of scenery) update(breezeTime, lightTime)
  if (birth) cradleMotion()
  const ambient = birth ? ease((t - 4.25) / 3.75) : 1
  film(ambient)
  if(!C && !menu.hidden && mode==='game'){
    // Keep the extinguished wick visible until the first real light.
    if(t>=.23)menu.style.opacity=0
    if(t>=1.85){menu.hidden=true;menu.classList.remove('listening')}
  }
  photograph()
  v.clearRect(0, 0, W, H)
  const r = Math.hypot(W, H) * 0.55
  if (ambient) {
    v.globalAlpha = ambient
    v.fillStyle = glow(v, W / 2, H / 2, r, '#180a1000', '#180a1000', '#100d2138')
    v.fillRect(0, 0, W, H)
    v.globalAlpha = 1
    airlight(ambient)
  }
  // A brief dissolve hides the cut to the second school morning.
  if (C === 3 && (stage === 3 || (stage === 4 && (visit.stage !== 4 || visit.index === 0)))) {
    v.fillStyle = 'rgba(255,225,184,' + (stage === 3 ? ease((u - 4.04) / 0.6) : 1 - ease(u / 0.86)) + ')'
    v.fillRect(0, 0, W, H)
  }
  if (!birth && t < 1.5) {
    v.fillStyle = 'rgba(0,0,0,' + (1 - ease(t / 1.5)) + ')'
    v.fillRect(0, 0, W, H)
  }
  guiding()
  if (fade) {
    fade += dt
    const close = ease(fade / 1.85)
    const point = props.lastLook
    if (point && !$('still').checked && !reducedMotion.matches) {
      // Let the edges fall into shadow first. Preserve the last point of contact.
      const x = W * cl(0.5 + point.x * 0.5)
      const y = H * cl(0.5 - point.y * 0.5)
      const mask = v.createRadialGradient(x,y,0,x,y,r*1.34)
      mask.addColorStop(0,'rgba(0,0,0,' + ease((close-0.29)/0.71) + ')')
      mask.addColorStop(0.52,'rgba(0,0,0,' + ease(close/0.82) + ')')
      mask.addColorStop(1,'rgba(0,0,0,' + ease(close/0.62) + ')')
      v.fillStyle = mask
    } else v.fillStyle = 'rgba(0,0,0,' + close + ')'
    v.fillRect(0, 0, W, H)
    if (fade > 2.05) {
      init(C + 1)
    }
  }
}
// Play one memory at a time. Pauses start when the recording actually ends.
const memory = [
  ['wick',1.65], ['littleHand',0.64], ['teaCold',0.94],
  ['stillThere',0.97], ['stayed',1.09], ['humming',0.66], ['passedOn',1.32],
]
const story = { heat:1, index:0, rest:0, push:0, settle:0, reveal:0, ready:false, fire:null }
function stopPrologue() {
  vigil?.dispose()
  vigil=null
  story.fire?.fade(0.42)
  Object.assign(story,{heat:1,index:0,rest:0,push:0,settle:0,reveal:0,ready:false,fire:null})
  menu.classList.remove('listening')
  menu.querySelector('main').inert = false
  $('skip').hidden = true
}
function extinguish() {
  if (mode !== 'story') return
  story.fire?.fade(0.82)
  story.fire = null
  hush()
  mode = 'out'
  clock = story.rest = 0
  $('skip').hidden = true
  loads.breath.then(()=>{if(mode==='out') here('breath',0.3)})
}
function candleBeat() {
  // The optional greeting can start before Play. Continue the reveal
  // across that hand-off, including when the player skips a line.
  if (!save.chapter && !save.nursery && !save.done &&
      (mode !== 'menu' || speaking?.lineId === 'idle' || story.reveal)) {
    story.reveal = Math.min(1,story.reveal + dt/2.12)
  }
  if (mode === 'story') {
    if (!story.fire && clips.crackle) story.fire = here('crackle',0.87,1,true)
    if (story.index >= 5) story.settle = Math.min(1,story.settle + dt/3)
    const cold = story.index >= 3
    story.heat = Math.max(0,story.heat - dt * (cold ? .19 : .038))
    story.push = .13 * ease(clock/13) + .87 * ease((clock-23)/16)
    if (speaking || pendingLine) return
    if (save.chapter) return extinguish()
    story.rest += dt
    const voiced = narrationEnabled()
    if (!voiced || audio.state !== 'running') {
      if (clock > 2.75) extinguish()
      return
    }
    if (story.index < memory.length) {
      const [id,gap] = memory[story.index]
      if (story.rest < gap) return
      story.index++
      story.rest = 0
      say(id)
    } else {
      story.ready = story.rest > 1.2
      if (story.rest >= 5.1 || !$('hints').checked && story.rest > 2.1) extinguish()
    }
  } else if (mode === 'out') {
    if (clock >= 0.84 && !heard.has('out') && !pendingLine) say('out')
    if (!save.chapter && clock > 2.46 && !speaking && !pendingLine && !heard.has('dark')) say('dark')
    const audible = narrationEnabled()
    const last = save.chapter ? 'out' : 'dark'
    const finished = !audible || heard.has(last) && !speaking && !pendingLine
    if (finished || (clock > 7 && !speaking && !pendingLine)) story.rest += dt
    if (clock > 1.58 && story.rest > 0.12) menu.style.opacity = save.chapter ? 0 : .42
    if (clock > 2.95 && story.rest > 1.52) {
      menu.hidden = !!save.chapter
      menu.inert = true
      mode = 'game'
      init(save.chapter)
      if(!save.chapter){
        menu.classList.add('listening')
        nurseryMark('arrival')
      }
    }
  }
}
$('skip').onclick = extinguish
// Restore a stable pose rather than replaying the candle or a completed
// gesture. A new contact always begins with the player's next press.
function resumeNursery(mark) {
  menu.hidden=true
  mode='game'
  init(0,!!save.song && (mark==='settle' || mark==='window'))
  if(mark==='arrival')return
  cradleAge=t=16.5
  if(mark==='grip')return
  // The first grip permanently lights the child and opens the room.
  cradleAge=t=32
  lightRig.family.given=discovered=1
  openness=.32
  marked=true
  props.liftTime=t-10
  motion.relax=motion.armRest=.89
  props.introduced=true
  if(mark==='settle'){
    stage=3
    hero.userData.restAt=t-3
    hero.userData.sleep=1
    motion.relax=motion.armRest=1
    return
  }
  stage=2
  if(mark==='window' && Number.isInteger(save.windowBeat) && save.windowBeat>0 &&
      save.windowBeat<8 && save.windowBeat<=save.song.length)progress=save.windowBeat/8
  visit={stage,list:actList(),index:mark==='sway'?1:2,age:0}
}
function start() {
  if (mode === 'loop') {
    continueStory()
    return
  }
  if (mode != 'menu') return
  unlock()
  if(!audio)return
  volume()
  if (save.done) {
    init(8)
    t = 23
    continueStory()
    return
  }
  if (!story.reveal) stopPrologue()
  // Direct Play often supplies the very first audio activation.
  const greeted = heard.has('idle') || pendingLine === 'idle'
  heard.clear()
  if(save.nursery && !save.chapter){
    resumeNursery(save.nursery)
    return
  }
  if (!save.chapter && !greeted) say('idle')
  mode = 'story'
  clock = 0
  menu.classList.add('listening')
  menu.querySelector('main').inert = true
  play.blur()
  $('skip').hidden = false
  if (save.chapter && !speaking && !pendingLine) extinguish()
}
play.onclick = start
art.onclick = () => {
  if (mode === 'story' && story.ready) extinguish()
  else if (mode !== 'story') start()
}
$('gear').onclick = pause
$('sound').onclick = () => {
  if(+$('vol').value)save.unmuted=+$('vol').value
  $('vol').value = +$('vol').value ? 0 : save.unmuted||65
  $('vol').oninput()
}
$('back').onclick = () => panel.close()
$('restart').onclick = () => {
  $('confirm').hidden = false
  $('restart').hidden = true
  $('cancel').focus()
}
// A simultaneous press joins the existing hold. Releasing any one
// device cannot let go for the player still holding another.
const contacts = new Set()
function pressContact(source, stamp) {
  if (contacts.has(source)) return
  contacts.add(source)
  if (contacts.size===1) down(stamp)
}
function liftContact(source, cancelled=false) {
  if (!contacts.delete(source) || contacts.size) return
  if (cancelled) cancelInput()
  else up()
}
function down(stamp=performance.now()) {
  if (mode !== 'game' || panel.open || album.open || fade || C === 8 || (C===7 && props.restAt)) return
  if (!held && hint && !inSong()) props.tapEcho = 0.64
  // A discrete tap can end between two draws, including just before
  // an automatic action hands control back to the player.
  if(!held && visitName()){
    const next=visit.list[visit.index+1]
    if(visit.running && next && visit.list[visit.index][1]-visit.age<=.16)
      visit.buffered=visit.index+1
    if(visit.running && !visit.eyeStroke && ['surprise','rain'].includes(visitName())){
      const until=(visitName()==='rain'?5.78:2.13)-visit.age
      if(until>=0 && until<=.16) visit.tapped=true
    }
  }
  buttonDown = true
  if(inSong()){
    props.touchedNote=pointer ? nearestStar(pointer) : -1
    props.playingByTouch=props.touchedNote>=0
    if(props.touchedNote>=0) queueNote(props.touchedNote,stamp)
    else if(!pointer && Math.abs(axisInput())<.25) queueNote('beat',stamp)
  }
  if (!held) {
    motion.pack = null
    startMotion()
    if (visitName() && (!visit.running || (hint && visit.eyeStroke))) {
      if (visit.start) visit.tapped = true
      else visit.buffered = visit.index
    }
    if (selectObject()) {
      buttonDown = false
      return
    }
  }
  // A gesture can begin while the narrator finishes the current thought.
  held = $('toggle').checked && !(inSong() && props.touchedNote>=0) ? !held : true
}
function up() {
  buttonDown = false
  if (!$('toggle').checked || (inSong() && props.playingByTouch)) held = false
  previous = null
}
veil.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0 || activeTouch!==null) return
  activeTouch=e.pointerId
  try{veil.setPointerCapture(e.pointerId)}catch{}
  cue.side = cue.edge = 0
  cue.touch = e.pointerType === 'touch' || e.pointerType === 'pen'
  pointer = { x: e.clientX, y: e.clientY }
  pressContact('pointer',e.timeStamp)
}
veil.onpointermove = (e) => {
  if (pointer && e.pointerId===activeTouch) {
    pointerSpeed = Math.min(
      2.1,
      pointerSpeed + Math.hypot(pointer.x - e.clientX, pointer.y - e.clientY) / 115,
    )
    pointer = { x: e.clientX, y: e.clientY }
    if (inSong() && held) {
      const note=nearestStar(pointer)
      if(note>=0)props.playingByTouch=true
      if (note>=0 && note!==props.touchedNote) queueNote(note,e.timeStamp)
      props.touchedNote=note
    }
  }
}
let activeTouch=null
function cancelInput(){
  contacts.clear()
  if (visit) {
    visit.tapped = false
    visit.buffered = null
  }
  if (props) props.starTaps = null
  activeTouch=null
  pointer=null
  pointerSpeed=0
  keys={}
  previous=null
  held=buttonDown=false
  motion.origin=null
  axis=[0,0]
}
window.onpointerup = (e) => {
  if (e.pointerId===activeTouch) {
    activeTouch=null
    liftContact('pointer')
    pointer = null
  }
}
window.onpointercancel = veil.onlostpointercapture = e=>{
  if (e.pointerId!==activeTouch) return
  activeTouch=null
  pointer=null
  pointerSpeed=0
  liftContact('pointer',true)
}
onkeydown = (e) => {
  if (e.repeat || graphicsLost || $('problem').open) return
  if (!contacts.size && ['Space','Enter','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD'].includes(e.code)) guideDevice(true)
  if (album.open) {
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { e.preventDefault(); browse(e.code === 'ArrowLeft' ? -1 : 1) }
    return
  }
  if (panel.open) return
  keys[e.code] = true
  if (e.code === 'Escape' || e.code === 'KeyP') {
    e.preventDefault()
    pause()
    return
  }
  if (e.code === 'KeyM') $('sound').click()
  if (e.code === 'KeyQ' || e.code === 'KeyE') cycle(e.code === 'KeyQ' ? -1 : 1)
  if (e.code === 'Space' || e.code === 'Enter') {
    if (document.activeElement?.matches('button:not([hidden])') && document.activeElement.getClientRects().length) return
    e.preventDefault()
    if (mode === 'story') {
      if (e.code==='Enter' || story.ready || document.activeElement === $('skip')) extinguish()
      else if (document.activeElement === $('pause')) pause()
    } else if (mode === 'menu' || mode === 'loop') start()
    else pressContact(e.code,e.timeStamp)
  }
}
onkeyup = (e) => {
  keys[e.code] = false
  if (e.code === 'Space' || e.code === 'Enter') liftContact(e.code)
}
onblur = cancelInput
document.onvisibilitychange = () => {
  cancelInput()
  if (document.hidden && (mode==='game'||mode==='story')) pause()
  old=performance.now()
  if (document.hidden || graphicsLost) audio?.suspend().catch(()=>{})
  else if (!panel.open && !album.open) audio?.resume().catch(()=>{})
}
let padEdges=0, buttonA = false,
  buttonStart = false
function poll() {
  let pad
  try {
    pad = Array.from(navigator.getGamepads?.()||[]).find(Boolean)
  } catch {}
  if (!pad) {
    if(buttonA)liftContact('pad',true)
    buttonA=buttonStart=false
    padEdges=0
    axis[0]=axis[1]=0
    return
  }
  axis = [0, 1].map((i) => (Math.abs(pad.axes[i]) > 0.2 ? pad.axes[i] : 0))
  if (!contacts.size && keyboardGuide && pad.buttons.some(b=>b?.pressed)) guideDevice(false)
  let press = pad.buttons[0]?.pressed,
    esc = pad.buttons[9]?.pressed
  const mask=[1,12,13,14,15,4,5].reduce((m,k,j)=>m|(pad.buttons[k]?.pressed?1<<j:0),0)
  const taps=mask&~padEdges
  padEdges=mask
  const modal=album.open?album:panel.open?panel:null
  const root=modal || (mode==='menu'||mode==='loop'?menu:null)
  if((esc && !buttonStart) || (taps&1)){
    if(modal)modal.close()
    else pause()
  }else if(root){
    const controls=[...root.querySelectorAll('button,input,select,summary,a[href]')].filter(el=>!el.disabled&&el.getClientRects().length)
    const active=document.activeElement
    let idx=controls.indexOf(active)
    const horizontal=taps&8?-1:taps&16?1:0
    if(horizontal && idx>=0 && (active.type==='range'||active.tagName==='SELECT')){
      if(active.type==='range')active.value=+active.value+horizontal*5
      else active.selectedIndex=Math.max(0,Math.min(active.length-1,active.selectedIndex+horizontal))
      active.dispatchEvent(new Event('input',{bubbles:true}))
    }else if(album.open && (taps&96))browse(taps&32?-1:1)
    else if(taps&30){
      const step=taps&10?-1:1
      controls[(idx<0?(step>0?0:controls.length-1):(idx+step+controls.length)%controls.length)]?.focus()
    }else if(press&&!buttonA){
      if(idx<0&&!modal)start()
      else if(idx<0)controls[0]?.focus()
      else if(active.tagName==='SELECT')active.focus()
      else active.click()
    }
  }else if(mode==='game' && (taps&96))cycle(taps&32?-1:1)
  else if(press&&!buttonA){
    if(mode==='story')extinguish()
    else pressContact('pad',performance.now())
  }
  if(!press&&buttonA)liftContact('pad')
  buttonA = press
  buttonStart = esc
}
// Update at most 50 ms per simulation tick, even on slow graphics devices.
function frame(now) {
  requestAnimationFrame(frame)
  let elapsed = Math.max(0.001, (now - old) / 1000)
  old = now
  if(graphicsLost || $('problem').open || document.hidden)return
  poll()
  menuControls()
  dt = Math.min(0.33, elapsed)
  if (mode === 'game' && !panel.open && !album.open && !document.hidden) {
    lag = Math.max(0, lag + (elapsed > 0.088 ? 1 : -0.3))
    if (lag > (low ? 2 : 8) && factor === 1) {
      factor = low ? 0.6 : 0.79
      R.setPixelRatio(renderRatio())
      lag = 0
    }
  }
  if (panel.open || album.open || document.hidden || graphicsLost) return
  time += dt
  clock += dt
  if (mode === 'menu' || mode === 'story' || mode === 'out') {
    candle()
    candleBeat()
  } else if (mode === 'loop') {
    t += dt
    if (!$('still').checked) breezeTime += dt
    if (!$('soft').checked) lightTime += dt
    render()
  } else {
    let delta = dt,
      steps = Math.ceil(delta / 0.05)
    dt = delta / steps
    time -= delta
    for (let i = 0; i < steps; i++) {
      time += dt
      playScene()
    }
    dt = delta
    render()
  }
}
// On-demand snapshots for playback checks. No setters, live objects or frame hooks.
Object.defineProperty(window, '__og', {value: Object.freeze({
  get state() {
    return Object.freeze({
      mode, chapter: C, stage, progress, held, release, hint, t, cradleAge,
      action: mode==='game' ? visitName() || (inSong() ? 'lullaby' : null) : null,
      cue: mode==='game' ? cue.kind : '',
      starsReady: mode==='game' && inSong() && readyStars(),
      paused: panel.open || album.open || graphicsLost || document.hidden,
      line: speaking?.lineId || null, decoded: Object.keys(clips).length,
      audio: audio?.state, frames: R.info.render.frame,
      position: mode === 'game' ? Object.freeze([stage, progress]) : null
    })
  }
})})
volume()
title()
requestAnimationFrame(frame)
