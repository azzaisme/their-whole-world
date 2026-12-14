let seed = 54,
  random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
import * as T from 'three'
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
try {
  Object.assign(save, JSON.parse(localStorage.world3))
} catch {}
function persist() {
  try {
    localStorage.world3 = JSON.stringify(save)
  } catch {}
}
for (let id of ['vol', 'toggle', 'soft', 'still', 'role']) {
  let el = $(id),
    key = el.type == 'checkbox' ? 'checked' : 'value'
  el[key] = save[id] ?? el[key]
  el.oninput = () => {
    save[id] = el[key]
    persist()
    volume()
  }
}
function title() {
  play.innerText = save.done ? 'Continue your journey' : save.chapter ? 'Resume' : 'Start'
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
function grad(x, y, X, Y, ...colors) {
  let g = b.createLinearGradient(x, y, X, Y)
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
let scale, X, Y
function base() {
  seed = 429
  bg.width = art.width = W
  bg.height = art.height = H
  scale = Math.min(W / (portrait ? 760 : 1480), H / (portrait ? 1350 : 950))
  X = W * (portrait ? 0.5 : 0.707)
  Y = H * (portrait ? 0.585 : 0.345)
  b.translate(X, Y)
  b.scale(scale, scale)
  b.fillStyle = glow(b, 0, 30, 1100, '#a96236', '#513435', '#302837', '#191b30', '#101326')
  b.fillRect(-4000, -4000, 8000, 8000)
  b.save()
  b.translate(290, -240)
  b.rotate(0.057)
  b.shadowColor = '#949deb73'
  b.shadowBlur = 74
  b.fillStyle = grad(0, -180, 0, 480, '#131429', '#202642', '#56547c')
  b.fillRect(-131, -510, 740, 890)
  b.shadowBlur = 0
  for (let j = 0; j < 91; j++) {
    let x = random() * 625 - 125,
      y = random() * 710 - 402
    oval(b, x, y, 1.75, 1.75, '#fff0c8')
    lightwash(b, x, y, 15, 15, '#ffde8990', '#faefbf00')
  }
  for (let x of [-152, 81, 371]) {
    b.fillStyle = '#19162a'
    b.fillRect(x, -510, 28, 890)
    b.fillStyle = '#8c7072'
    b.fillRect(x, -510, 3, 890)
  }
  b.fillStyle = '#19162a'
  b.fillRect(-147, 30, 654, 29)
  b.fillStyle = '#65575b'
  b.fillRect(-147, 57, 655, 4)
  b.restore()
  b.fillStyle = glow(b, 0, -35, 670, '#ffb64e8e', '#db682034', '#de601200')
  b.fillRect(-670, -705, 1340, 1340)
  for (let i = 0; i < 105; i++) {
    let x = random() * 1750 - 1200,
      y = Math.random() * 1000 - 850,
      r = 5 + Math.random() * 48
    oval(b, x, y, r, r, glow(b, x, y, r, '#ffb1530b', '#ffbf5b0c', '#ffab5100'))
  }
  b.save()
  b.translate(0, 330)
  b.transform(1, -0.042, 0, 1, 0, 0)
  b.fillStyle = glow(b, 0, 90, 950, '#f79d44', '#9e4826', '#4c2221', '#190f19', '#0d0b15')
  b.fillRect(-4000, -98, 8000, 4000)
  for (let y of [-97, -40, 44, 181, 390, 670]) {
    b.fillStyle = '#1d0915aa'
    b.fillRect(-3000, y, 6000, 4)
    b.fillStyle = '#ffb35a40'
    b.fillRect(-3000, y + 4, 6000, 2)
  }
  for (let i = 0; i < 3000; i++) {
    let x = Math.random() * 2100 - 1450,
      y = Math.random() * 800 - 96
    oval(
      b,
      x,
      y,
      Math.random() * 165,
      Math.random() * 2,
      i % 2 ? '#2c09171e' : '#ffcb7220',
      0.01 * sin(x * 0.01 + y * 0.07),
    )
  }
  b.restore()
  oval(b, 0, 420, 390, 80, '#210f17a0')
  oval(b, 0, 417, 250, 56, '#2f1214')
  let brass = grad(
    -236,
    0,
    236,
    0,
    '#66271c',
    '#e68c39',
    '#8a3c21',
    '#421918',
    '#26131b',
    '#702c1b',
    '#ffa64a',
  )
  path(b, 'M-235 363Q-185 490 125 441Q211 425 235 363Z', brass)
  oval(b, 0, 363, 237, 62, '#ffce73')
  oval(b, 0, 363, 231, 57, grad(0, 305, 0, 420, '#76311a', '#ffbd50', '#a6471d', '#461819'))
  path(b, 'M182 325 C300 198 352 369 214 386', brass, 19)
  path(b, 'M180 319 C300 192 352 363 214 380', '#ffcb68', 3)
  oval(b, 0, 372, 152, 34, '#532114')
  oval(b, 0, 366, 138, 30, brass)
  for (let i = 0; i < 30; i++) {
    let x = (i - 14.5) * 12
    oval(b, x, 433 - 0.00083 * x * x, 2.66, 2.8, '#ffbe5b95')
  }
  let wax = grad(0, 0, 0, 386, '#fffad2', '#ffd479', '#efa448', '#cc682a', '#7d3019')
  path(b, 'M-119 30Q-128 12 -65 16Q-5 42 66 12Q120 2 119 35L119 360C119 399 -119 399 -119 360Z', wax)
  oval(b, 0, 34, 119, 26, '#ffef99')
  oval(b, 0, 31, 94, 18, '#ffba40')
  for (let [x, h, r] of [
    [-110, 121, 8],
    [-88, 197, 11],
    [-64, 87, 9],
    [-28, 115, 6],
    [55, 158, 10],
    [77, 90, 12],
    [103, 241, 7],
  ]) {
    let d =
      'M' +
      (x - r * 1.6) +
      ' 40 Q' +
      (x - r / 2) +
      ' 55 ' +
      (x - r) +
      ' ' +
      h +
      ' q' +
      r +
      ' ' +
      3 * r +
      ' ' +
      2 * r +
      ' 0 L' +
      (x + r) +
      ' 38'
    path(b, d, '#88341450', 4)
    path(b, d, grad(0, 35, 0, h, '#fff7ae', '#ffce6b', '#ffba55'))
    oval(b, x - 3, h, 2, 6, '#fff7c28a')
  }
  path(b, 'M-119 25Q-86 45 -10 42T119 20L119 52Q80 38 63 71T12 63Q-10 49 -53 70T-119 47Z', '#fff3a1')
  b.save()
  b.clip(new Path2D('M-119 26L119 26L119 357C119 398 -119 398 -119 357Z'))
  b.fillStyle = grad(-119, 0, 119, 0, '#5c233375', '#6d2c1b21', '#ffcb5512', '#fff1a12a', '#692d1c45')
  b.fillRect(-119, 44, 238, 350)
  for (let j = 0; j < 19; j++) {
    let x = sin(j * 4) * 112,
      y = 184 + 73 * sin(j * 17) + j * 5,
      l = 2 + (j % 6)
    b.save()
    b.translate(x, y)
    b.scale(l, l)
    path(b, 'M0 -1.5Q0 0 1 0Q0 0 0 1.5Q0 0 -1 0Q0 0 0 -1.5', '#ffde85bb')
    b.restore()
  }
  for (let i = 0; i < 2; i++) {
    b.beginPath()
    b.ellipse(0, 319 + 9 * i, 121, 29, 0, 0, pi)
    b.lineWidth = i ? 1.4 : 3
    b.strokeStyle = '#ffcb6c9c'
    b.stroke()
  }
  b.restore()
  path(b, 'M0 32Q6 14 -4 -8', '#592219', 7)
  for (let j = 0; j < 3; j++) {
    b.save()
    b.translate(j == 1 ? 460 : -440, 500 + j * 20)
    b.rotate(j == 1 ? 2.91 : -0.5 + j * 0.28)
    path(b, 'M0 0Q120 -48 306 -6', '#ac6333', 3)
    for (let i = 0; i < 9; i++) {
      let x = 30 + i * 29,
        y = -20 + 10 * cos(i * 0.7)
      oval(
        b,
        x,
        y + (i % 2 ? 17 : -17),
        34,
        11,
        grad(x, y - 22, x, y + 20, '#efad50', '#9c512a', '#472322'),
        i % 2 ? 0.65 : -0.8,
      )
    }
    b.restore()
  }
  let pixels = b.getImageData(0, 0, W, H),
    data = pixels.data
  for (let i = 0; i < data.length; i += 4) {
    let n = (Math.random() - 0.5) * 13
    for (let j = 0; j < 3; j++) data[i + j] += n
  }
  b.putImageData(pixels, 0, 0)
}
function candle() {
  a.drawImage(bg, 0, 0)
  a.save()
  a.translate(X, Y)
  a.scale(scale, scale)
  let k = mode == 'out' ? cl(1 - clock * 1.65) : 1,
    f = $('soft').checked ? 0 : sin(time * 8) * 0.04 + sin(time * 15) * 0.026
  for (let i = 0; i < 78; i++) {
    let x = sin(i * 67) * 760 - 220,
      y = cos(i * 23) * 500 - 180 + 20 * sin(time * 0.4 + i)
    a.globalAlpha = 0.38 + 0.33 * cos(i + time)
    oval(a, x, y, 1 + (i % 3), 1 + (i % 3), '#ffd787')
  }
  a.globalAlpha = k
  oval(a, 0, -50, 510, 510, glow(a, 0, -50, 510, '#ffea88ed', '#ffad3450', '#ff822214', '#ff681100'))
  a.rotate(f + 1.15 * (1 - k))
  a.scale(k, k * (1 + f))
  path(
    a,
    'M0 15C-67 3 -28 -81 4 -156C7 -82 73 -10 0 15',
    glow(a, 0, -42, 120, '#ffffee', '#fff9ad', '#ff9a22'),
  )
  oval(a, 0, -32, 20, 41, '#ffffef')
  a.restore()
  if (mode == 'out') {
    a.fillStyle = 'rgba(5,2,8,' + (1 - k) * 0.65 + ')'
    a.fillRect(0, 0, W, H)
  }
}
const R = new T.WebGLRenderer({ antialias: true }),
  cam = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 100),
  world = new T.Scene(),
  V = T.Vector3
const gl = R.getContext(),
  ext = gl.getExtension('WEBGL_debug_renderer_info'),
  low = ext && /swiftshader|llvmpipe/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
document.body.prepend(R.domElement)
R.shadowMap.enabled = !low
R.shadowMap.type = T.PCFSoftShadowMap
let factor = 1,
  lag = 0
function resize() {
  W = innerWidth
  H = innerHeight
  portrait = W <= H
  veil.width = W
  veil.height = H
  R.setPixelRatio(factor * Math.min(devicePixelRatio, 1.65, (low ? 1024 : 1920) / W))
  R.setSize(W, H)
  base()
}
onresize = resize
resize()
let geo = {},
  mats = {},
  sphere = new T.SphereGeometry(1, 16, 12),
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
        ? new T.MeshLambertMaterial({ color: c, flatShading: true })
        : new T.MeshStandardMaterial({ color: c, roughness: 0.91, flatShading: true })),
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
  props,
  partner,
  baby,
  blocks,
  stage,
  u,
  t,
  progress,
  fade,
  ready,
  angle = 0.704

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
const horizon = paint(1536, 960, (c, w, h) => {
  c.fillStyle = '#171a30'
  c.fillRect(0, 0, w, h)
  lightwash(c, 765, 476, 850, 810, '#ae7443', '#654839', '#302a32', '#1c1e31', '#17192c')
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
  let floor = surface(world, x, 0.001, z, w, d, tex, 0, 1, true)
  floor.material = new T.MeshLambertMaterial({ map: tex })
  floor.receiveShadow = true
  box(x, -0.12, z, w, 0.23, d, 0x302b40, world, 0.015)
}
function tapestry(x, z, size) {
  let textile = paint(768, 768, (c, W, H) => {
    c.translate(384, 384)
    oval(c, 0, 0, 380, 380, '#915536')
    for (let i = 1; i < 380; i += 8) {
      c.strokeStyle = ['#d79a54', '#efbc76', '#e8af69', '#f6c981', '#cc904e'][Math.floor(i / 48) % 5]
      c.lineWidth = 7.6
      c.beginPath()
      c.arc(0, 0, i, 0, 2 * pi)
      c.stroke()
      for (let j = 0; j < 6.28; j += 8 / i)
        oval(c, i * cos(j), i * sin(j), 4, 1.55, random() < 0.4 ? '#78432b66' : '#fff4b981', j + 0.62)
    }
    noise(c, W, H, 21)
  })
  shade(x, z, size * 2.51, size * 2.51, 0.78)
  let rug = surface(world, x, 0.024, z, size * 2, size * 2, textile, 0, 1, true)
  rug.material = new T.MeshLambertMaterial({ map: textile, alphaTest: 0.48 })
  rug.receiveShadow = true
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
  for (let i of [-1, 0, 1]) {
    box(i * 0.554, 0, 0.059, i ? 0.07 : 0.04, 1.32, 0.105, 0xf4dbc1, g, 0.009)
    box(0, i * 0.634, 0.06, 1.16, i ? 0.072 : 0.04, 0.106, 0xffe2c0, g, 0.009)
  }
  box(0, -0.703, 0.073, 1.28, 0.08, 0.24, milk, g, 0.013)
  let blueLight = add(g, new T.PointLight(0x97b9ff, 1.04, 3), 0, 0, 0.48)
}
const timber = 0x945536,
  walnut = 0x653b30,
  linen = 0xf7d3a0,
  cream = 0xf4e1ce
function lamp(x, z, s = 1) {
  let g = group(x, 0, z)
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
  cyl(0, 0.767, 0, 0.107, 0.08, timber, g)
  ball(0, 0.86, 0, 0.128, 0.141, 0.128, honey, g)
  cyl(0, 0.98, 0, 0.057, 0.19, walnut, g)
  let shadeTop = add(
    g,
    new T.Mesh(
      new T.CylinderGeometry(0.114, 0.198, 0.272, 28),
      new T.MeshBasicMaterial({ color: 0xffdf92 }),
    ),
    0,
    1.132,
    0,
  )
  glowMat(cyl(0, 1.27, 0, 0.105, 0.006, milk, g), 0xfff5c4)
  add(g, new T.PointLight(0xffca75, 0.72 * s * s, 3.4 * s), 0.06, 1.11, 0.08)
  shine(0.14, 1.13, 0.104, 1.33, 0.65, g)
  shine(0.157, 1.13, 0.169, 0.76, 0.57, g)
}
function bear(x, y, z, s, rot = 0.25, parent = world) {
  let g = group(x, y, z, parent)
  g.scale.setScalar(s)
  g.rotation.y = rot
  let fur = 0xc69b7d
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
  if (parent === world) shade(x, z, s * 1.23, s * 0.84, 0.89, y + 0.014)
}
function rocking(x, z, s = 1) {
  let g = group(x, 0, z)
  g.rotation.y = 1.025
  g.scale.setScalar(s)
  shade(x, z, 1.7 * s, 1.48 * s)
  for (let i of [-1, 1]) {
    let pts = []
    for (let j = -6; j <= 6; j++) pts.push(new V(i * 0.338, 0.045 + j * j * 0.0034, j * 0.108))
    mesh(
      g,
      (geo.rail ??= new T.TubeGeometry(new T.CatmullRomCurve3(pts), 18, 0.036, 8, false)),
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
  box(0, 0.532, 0, 2.11, 0.187, 0.99, cream, g, 0.082)
  box(-0.559, 0.656, 0, 0.714, 0.142, 0.796, 0xffedcd, g, 0.063)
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
function plaster(x, z, w, h, rot, corner, first = false) {
  let tex = paint(768, 480, (c, W, H) => {
    let band = c.createLinearGradient(0, 0, 0, H)
    for (let [a, k] of [
      [0, '#26234e26'],
      [0.4, '#34264500'],
      [0.8, '#2919341c'],
      [1, '#1a133b89'],
    ])
      band.addColorStop(a, k)
    c.fillStyle = band
    c.fillRect(0, 0, W, H)
    let edge = c.createLinearGradient(corner ? W : 0, 0, corner ? 0 : W, 0)
    for (let [a, k] of [
      [0, '#1c123955'],
      [0.14, '#48253a18'],
      [0.54, '#20133800'],
      [1, '#19174245'],
    ])
      edge.addColorStop(a, k)
    c.fillStyle = edge
    c.fillRect(0, 0, W, H)
    if (first && corner) {
      c.save()
      c.filter = 'blur(8px)'
      c.strokeStyle = '#241a3485'
      c.lineWidth = 16
      for (let i = 0; i < 6; i++) {
        c.beginPath()
        c.moveTo(54 + 17 * i, 495)
        c.lineTo(79 + 18 * i, 288)
        c.stroke()
      }
      c.beginPath()
      c.moveTo(76, 300)
      c.lineTo(169, 286)
      c.stroke()
      c.restore()
      lightwash(c, 391, 301, 283, 198, '#ffcb7182', '#ffae4524', '#ffb65900')
      lightwash(c, 400, 221, 87, 63, '#ffdd8273', '#ffb75b00')
    } else if (first) {
      lightwash(c, 389, 164, 250, 224, '#bdbef44c', '#a2b4f400')
      lightwash(c, 365, 362, 361, 122, '#321827bd', '#2d182d00')
    } else {
      lightwash(c, corner ? 360 : 205, 245, 225, 223, corner ? '#b6cbff44' : '#f9ad4d5c', '#efc68900')
    }
  })
  surface(world, x, h / 2 + 0.093, z, w, h, tex, rot)
}

function airlight() {
  let size = Math.min(H, W),
    fx = W / 2,
    fy = H / 2
  v.save()
  v.globalCompositeOperation = 'screen'
  for (let i = 0; i < 74; i++) {
    let x = fx + size * (0.64 * sin(i * 523.12) + 0.012 * sin(time * 0.232 + i)),
      y = fy + size * (0.485 * cos(i * 182.77) + 0.032 * sin(i + time * 0.2))
    let r = ((0.4 + 0.51 * (i % 3)) * size) / 960
    v.globalAlpha = (0.51 + 0.39 * sin(i * 45 + time * 0.716)) * (C ? 0.4 : 0.61)
    oval(v, x, y, r, r, '#ffd998')
  }
  let pt = (C === 0 ? hand : K.head).getWorldPosition(new V()).project(cam)
  let px = ((pt.x + 1) * W) / 2,
    py = ((1 - pt.y) * H) / 2
  v.globalAlpha = C == 0 ? 0.48 : 0.16
  lightwash(v, px, py, size * 0.183, size * 0.183, '#ffce7459', '#ffb45229', '#ffae3e00')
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
      (geo[k] ??= new T.CylinderGeometry(r2, r1, 1, 12)),
      c,
      ...h.lerp(j, 0.5).toArray(),
      1,
      d.length(),
      1,
    )
  o.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize())
  return o
}
function face(g, hair, bun = false) {
  ball(0, 0, 0, 0.228, 0.271, 0.226, peach, g)
  ball(0, 0.088, -0.055, 0.258, 0.245, 0.254, hair, g)
  for (let i of [-1, 1]) {
    ball(i * 0.194, 0.004, -0.076, 0.073, 0.165, 0.148, hair, g)
    ball(i * 0.225, -0.041, 0.015, 0.039, 0.066, 0.049, peach, g)
    ball(i * 0.089, -0.048, 0.207, 0.012, 0.021, 0.008, dark, g)
    ball(i * 0.126, -0.099, 0.181, 0.035, 0.019, 0.008, pink, g).rotation.y = i * 0.66
    ball(i * 0.091, 0.002, 0.21, 0.041, 0.008, 0.009, hair, g).rotation.z = i * 0.19
  }
  ball(0, -0.083, 0.219, 0.027, 0.031, 0.042, peach, g)
  ball(0, -0.147, 0.185, 0.043, 0.007, 0.009, 0x964e43, g)
  for (let i = 0; i < 4; i++)
    ball(-0.149 + i * 0.097, 0.165 + 0.029 * sin(i * 2), 0.117, 0.112, 0.139, 0.123, hair, g).rotation.z =
      -0.76
  if (bun) ball(0, 0.15, -0.26, 0.137, 0.131, 0.118, hair, g)
}
function nursery() {
  seed = 623
  reachAmt = 0
  boards(0, 0, 4, 4, true)
  for (let i = 0; i < 2; i++) {
    let g = group(i ? -1.999 : 0, 0, i ? 0 : -1.999)
    g.rotation.y = i ? pi / 2 : 0
    box(0, 1.56, 0, 4.152, 3.12, 0.169, 0x6e6187, g, 0.006)
    box(0, 1.546, 0.086, 3.99, 3.09, 0.016, i ? 0xb89c93 : 0xc7a08c, g, 0.002)
    box(0, 0.073, 0.12, 3.98, 0.143, 0.069, 0xe3c5a4, g, 0.009)
  }
  plaster(-1.898, 0, 3.82, 3, pi / 2, true, true)
  plaster(0, -1.898, 3.82, 3, 0, false, true)
  nightWindow(-0.035, 2.101, -1.88, 1.06)
  tapestry(0.458, 0.46, 0.916)
  shade(0.37, 0.415, 2.06, 2.06, 0.82, 0.013)
  rocking(-1.343, 1.16, 0.96)
  lamp(-1.54, 0.013)
  surface(world, -1.899, 1.205, 0, 2.42, 2.37, halo, pi / 2, 0.59)
  surface(world, 0.075, 1.075, -1.897, 3.92, 2.95, halo, 0, 0.484)
  crib()
  bear(1.629, 0, -1.39, 0.95, -0.12)
  for (let [x, z, r, c, h] of [
    [1.394, -0.276, 0.16, timber, 0.12],
    [1.66, -0.387, -0.41, oat, 0.12],
    [1.493, -0.27, 0.36, linen, 0.334],
    [1.47, 0.013, 0.27, oat, 0.106],
    [0.16, 1.611, -0.56, timber, 0.062],
  ]) {
    box(x, h, z, 0.211, h < 0.1 ? 0.11 : 0.214, 0.207, c, world, 0.018).rotation.y = r
    shade(x, z, 0.53, 0.51, 0.72)
  }
  let toy = group(-0.138, 0, 1.57)
  toy.rotation.y = -0.64
  box(0, 0.164, 0, 0.36, 0.17, 0.159, oat, toy)
  box(0.108, 0.297, 0, 0.148, 0.181, 0.14, timber, toy).rotation.z = 0.25
  for (let i of [-1, 1])
    for (let j of [-1, 1]) cyl(0.115 * i, 0.084, 0.106 * j, 0.074, 0.06, walnut, toy).rotation.x = pi / 2
  shade(-0.14, 1.57, 0.8, 0.52)
  let g = (hero = group(-0.617, 0, 0.226))
  g.rotation.y = 2.257
  shade(-0.321, 0.066, 1.86, 0.72, 0.38, 0.031)
  shade(-0.574, 0.23, 1.36, 0.81, 0.72, 0.029)
  for (let i of [-1, 1]) {
    let x = 0.143 * i,
      stepZ = i > 0 ? 0.182 : -0.104
    shade(x, 0.08 + stepZ, 0.29, 0.62, 0.81, 0.033, g)
    ball(x, 0.094, 0.07 + stepZ, 0.102, 0.079, 0.201, 0x8d563b, g)
    cyl(x, 0.168, stepZ, 0.079, 0.154, cream, g)
    taper(g, [x, 0.226, stepZ], [x, 0.697, 0.069 + stepZ * 0.62], 0.089, 0.111, slacks)
    taper(g, [x, 0.688, 0.069 + stepZ * 0.62], [x * 0.94, 1.25, -0.078], 0.11, 0.147, slacks)
    ball(x, 0.694, 0.069 + stepZ * 0.62, 0.113, 0.115, 0.115, slacks, g)
    cyl(x, 0.261, stepZ, 0.104, 0.081, 0x8c7258, g)
  }
  let pivot = group(0, 1.14, 0, g)
  g = group(0, -1.14, 0, pivot)
  let top = group(0, 1.146, -0.077, g)
  top.rotation.x = 0.272
  taper(top, [0, 0, 0], [0, 0.739, 0], 0.282, 0.247, oat).scale.z = 0.8
  cyl(0, 0.031, 0, 0.289, 0.099, 0xbd9675, top).scale.z = 0.231
  ball(0, 0.701, 0, 0.291, 0.147, 0.211, oat, top)
  cyl(0, 0.829, 0, 0.116, 0.16, peach, top)
  cyl(0, 0.798, 0, 0.143, 0.082, 0xbf9771, top)
  let head = group(0, 1.104, 0.066, top)
  head.rotation.x = 0.24
  head.rotation.y = -0.18
  face(head, hairTone)
  for (let i of [-1, 1]) {
    let shoulder = new V(i * 0.24, 1.826, 0.113),
      mid = new V(i * 0.317, 1.435, 0.261)
    ball(...shoulder.toArray(), 0.137, 0.149, 0.14, oat, g)
    taper(g, shoulder.toArray(), mid.toArray(), 0.138, 0.109, oat)
    ball(...mid.toArray(), 0.111, 0.118, 0.12, oat, g)
    let sleeve = taper(g, mid.toArray(), [i * 0.314, 1.4, 0.72], 0.112, 0.079, oat)
    let palm = group(i * 0.314, 1.4, 0.72, g)
    cyl(0, 0, -0.037, 0.083, 0.087, 0xbf9570, palm).rotation.x = pi / 2
    ball(0, 0, 0.074, 0.067, 0.041, 0.098, peach, palm)
    for (let j = -1.5; j < 2; j++)
      ball(0.028 * j, -0.014, 0.155, 0.016, 0.019, 0.059, peach, palm).rotation.x = 0.25
    ball(-i * 0.063, 0.001, 0.095, 0.024, 0.027, 0.067, peach, palm).rotation.y = -0.44 * i
    if (i > 0) {
      hand = palm
      forearm = sleeve
      elbow = mid
    } else {
      palm.position.set(-0.299, 1.275, 0.757)
      palm.rotation.x = 0.5
      sleeve.scale.y = palm.position.distanceTo(mid)
      sleeve.position.lerpVectors(mid, palm.position, 0.5)
      sleeve.quaternion.setFromUnitVectors(new V(0, 1, 0), palm.position.clone().sub(mid).normalize())
    }
  }
  let kid = group(0.254, 0.858, -1.163)
  ball(-0.464, 0.065, 0, 0.185, 0.174, 0.176, skin, kid)
  ball(-0.53, 0.054, 0, 0.167, 0.181, 0.181, cream, kid)
  for (let i of [-1, 1]) {
    ball(-0.418, 0.232, 0.061 * i, 0.016, 0.01, 0.014, dark, kid)
    ball(-0.369, 0.201, 0.09 * i, 0.026, 0.013, 0.024, pink, kid)
  }
  ball(-0.382, 0.217, 0, 0.016, 0.021, 0.014, peach, kid)
  ball(0.046, 0, 0, 0.437, 0.176, 0.207, 0xfdeacb, kid)
  box(0.5, -0.031, 0, 0.923, 0.302, 0.877, 0xead3af, kid, 0.13)
  infant = group(-0.158, 0.109, 0.024, kid)
  cyl(0, 0.117, 0, 0.052, 0.227, cream, infant)
  ball(0, 0.254, 0, 0.048, 0.057, 0.036, peach, infant)
  for (let j = -2; j <= 2; j++)
    ball(j * 0.021, 0.303, 0, 0.01, 0.041, 0.012, skin, infant).rotation.z = -j * 0.261
  handspark = shine(0, 0.311, 0, 0.61, 0.82, infant)
  bridge = add(
    world,
    new T.Line(
      new T.BufferGeometry().setFromPoints(Array.from({ length: 26 }, () => new V())),
      new T.LineBasicMaterial({ color: 0xfff0a8, transparent: true }),
    ),
  )
  beam = Array.from({ length: 13 }, () => shine(0, 0, 0, 0.174, 0.47))
}
function cradleMotion() {
  reachAmt += ((held || stage ? 1 : 0) - reachAmt) * cl(dt * 2.55)
  hero.rotation.y = 2.257 + 0.012 * sin(time * 1.72) + 0.035 * sin(rock)
  infant.rotation.z = -0.2 + 0.45 * reachAmt + 0.19 * sin(time * 2.24) * (1 - reachAmt)
  infant.rotation.x = 0.18 + 0.206 * reachAmt
  let tip = infant.localToWorld(new V(0, 0.337, 0))
  hand.parent.parent.rotation.x = reachAmt * 0.213 + 0.074 * sin(rock)
  let dest = hand.parent.worldToLocal(tip.clone())
  hand.position.lerpVectors(
    new V(0.275, 1.52 + 0.017 * sin(time * 2), 0.778),
    dest.add(new V(0, 0.103, -0.176)),
    reachAmt,
  )
  hand.rotation.x = 0.449
  forearm.position.lerpVectors(elbow, hand.position, 0.5)
  forearm.scale.y = hand.position.distanceTo(elbow)
  forearm.quaternion.setFromUnitVectors(new V(0, 1, 0), hand.position.clone().sub(elbow).normalize())
  let start = hand.localToWorld(new V(0, -0.019, 0.207)),
    attr = bridge.geometry.attributes.position
  for (let i = 0; i <= 25; i++) {
    let q = i / 25,
      p = start.clone().lerp(tip, q)
    p.y += sin(q * pi) * (0.113 + 0.06 * sin(time * 2 + q * 7)) * (1 - reachAmt)
    attr.setXYZ(i, p.x, p.y, p.z)
    if (i % 2 == 0) beam[i / 2].position.copy(p)
  }
  attr.needsUpdate = true
  bridge.frustumCulled = false
  L.position.copy(tip).add(new V(0.024, 0.245, 0.18))
  L.intensity = 0.49 + reachAmt * 0.55 + 0.18 * sin(rock)
}

function actor(x, z, s, child = false, hair = 0x512927, shirt = child ? honey : green, bun = false) {
  let root = group(x, 0, z),
    body = group(0, 0, 0, root),
    head = group(0, 1.708, 0, body),
    arms = [],
    legs = [],
    eyes = []
  let little = child && s < 0.8,
    school = C == 3 || C == 4
  if (shirt == green) {
    shirt = C >= 7 ? 0xab9588 : oat
    bun = false
    if (C < 5) hair = hairTone
  } else if (shirt == honey) shirt = 0xd89851
  body.scale.setScalar(s)
  shade(0, 0.047, 1.22 * s, 0.68 * s, 0.67, school ? 0.056 : 0.034, root)
  shade(0.23, -0.21, 1.59 * s, 0.76 * s, 0.35, school ? 0.055 : 0.033, root)
  taper(body, [0, 0.803, 0], [0, 1.367, 0], 0.24, 0.2, shirt).scale.z = 0.81
  ball(0, 1.345, 0, 0.234, 0.111, 0.167, shirt, body)
  cyl(0, 0.822, 0, 0.243, 0.083, shirt, body).scale.z = 0.197
  cyl(0, 1.455, 0, 0.094, 0.151, peach, body)
  cyl(0, 1.416, 0, 0.122, 0.083, shirt, body)
  face(head, hair, bun)
  head.scale.setScalar(little ? 1.21 : 0.961)
  if (child && C < 5) {
    ball(0, 0.217, -0.041, 0.276, 0.15, 0.267, 0xa34532, head)
    cyl(0, 0.189, -0.036, 0.284, 0.056, 0xbb5940, head)
    ball(0.032, 0.342, -0.063, 0.059, 0.059, 0.057, 0xb34938, head)
  }
  eyes = head.children.filter((m) => m.material === mats[dark] && m.scale.y === 0.021)
  for (let i of [-1, 1]) {
    let arm = group(i * 0.215, 1.358, 0, body),
      leg = group(i * 0.106, 0.82, 0, body)
    ball(0, -0.032, 0, 0.105, 0.117, 0.105, shirt, arm)
    taper(arm, [0, -0.02, 0], [0, -0.272, 0.012], 0.101, 0.081, shirt)
    ball(0, -0.265, 0.012, 0.084, 0.086, 0.084, shirt, arm)
    taper(arm, [0, -0.265, 0.012], [0, -0.47, 0.054], 0.083, 0.067, shirt)
    cyl(0, -0.476, 0.054, 0.07, 0.074, shirt, arm)
    ball(0, -0.563, 0.071, 0.05, 0.093, 0.055, peach, arm)
    ball(-i * 0.043, -0.55, 0.101, 0.023, 0.053, 0.027, peach, arm)
    let pants = child ? 0x495363 : slacks
    taper(leg, [0, 0, 0], [0, -0.369, 0], 0.116, 0.093, pants)
    let knee = group(0, -0.365, 0, leg)
    leg.userData.knee = knee
    ball(0, 0, 0, 0.093, 0.097, 0.093, pants, knee)
    taper(knee, [0, 0, 0], [0, -0.25, 0], 0.093, 0.076, pants)
    cyl(0, -0.254, 0, 0.084, 0.065, pants, knee)
    cyl(0, -0.326, 0, 0.066, 0.099, cream, knee)
    ball(0, -0.396, 0.057, 0.091, 0.067, 0.159, walnut, knee)
    arms.push(arm)
    legs.push(leg)
  }
  root.rotation.y = 0.45
  return { root, body, arms, legs, eyes, head, s, pos: root.position }
}
function adorn(n, hosp) {
  shade(-n + 0.8, -1.51, 2.59, 3.45, 0.83)
  if (!hosp) {
    tapestry(0.094, 0.61, 1.721)
    lamp(-1.75, -1.979, 0.998)
    shade(0.44, -1.64, 4.24, 2.38, 0.97)
    shade(-3.3, 2, 1.3, 1.26, 0.71)
    shade(2, -2.27, 1.43, 1.25, 0.65)
    box(1.116, 0.943, -1.939, 0.597, 0.562, 0.217, 0xdab374).rotation.z = -0.19
    if (C !== 6) bear(-2.996, 0.691, -1.956, 0.81, 0.51)
    if (C >= 5) {
      box(-2.28, 0.41, 1.96, 1.56, 0.813, 0.54, timber)
      for (let j = 0; j < 10; j++) {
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
        box(n - 0.93 + i * 0.266, 0.624 + j * 1.101, -2.64, 0.48, 0.984, 0.045, 0x487369, world, 0.013)
        box(n - 0.93 + i * 0.266, 0.624 + j * 1.101, -2.615, 0.399, 0.88, 0.025, 0x345d55, world, 0.012)
      }
    for (let i = 0; i < 8; i++)
      box(
        -3.64 + i * 0.197,
        2.134 + 0.09 * sin(i),
        -2.674,
        0.179,
        0.412 + 0.18 * sin(i),
        0.236,
        [green, cream, walnut, rust][i % 4],
      )
    box(-2.99, 1.878, -2.68, 1.79, 0.085, 0.444, timber)
  } else {
    lamp(-1.62, -2.351, 1.09)
    box(-1.6, 1.991, -2.79, 2.324, 0.123, 0.171, cream)
    for (let i = 0; i < 6; i++) box(-2.37 + i * 0.222, 1.942, -2.664, 0.128, 0.162, 0.036, blue)
    if (C !== 8 || !save.sketch) {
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
    let x = C == 8 ? 1.57 : 0.86,
      z = C == 8 ? -1.66 : -0.36
    shade(x, z, 3.7, 3.61, 0.95)
    for (let i of [-1, 1]) {
      box(x + i * 0.946, 0.928, z, 0.051, 0.08, 2.172, lightOak)
      box(x + i * 0.946, 1.141, z, 0.051, 0.08, 2.172, lightOak)
      for (let j of [-1, 1]) cyl(x + i * 0.946, 0.911, z + j * 0.99, 0.036, 0.509, cream)
    }
    box(x, 0.654, z + 1.097, 1.907, 0.763, 0.106, 0x88a99e)
    box(x, 0.639, z + 1.16, 1.712, 0.581, 0.04, 0xb8c9b9)
    plant(-2.61, 0, -2.24, 1.34)
    bear(-0.883, 0, -2.289, 0.98)
  }
  nightWindow(-n + 0.122, 1.879, -0.193, 1.344, pi / 2)
  box(-n + 0.274, 1.002, -0.193, 0.411, 0.102, 2.149, cream)
  for (let i of [-1, 1])
    for (let j = 0; j < 4; j++)
      cyl(-n + 0.221, 1.791, -0.194 + i * (0.926 + 0.103 * j), 0.104, 2.323, hosp ? 0xb4c7bc : 0xb7745b)
}
const lightOak = 0xbb8963
function landscape() {
  for (let i = 0; i < 22; i++) {
    let x = i * 0.68 - 7
    if (x < 1 || C == 4) {
      box(x, 0.531, -3.067, 0.115, 1.07, 0.124, linen)
      box(x, 0.667, -3.074, 0.698, 0.086, 0.097, cream)
      ball(x + 0.14, 0.249, -1.611, 0.594, 0.37 + random() * 0.37, 0.52, i % 2 ? 0x6a7a48 : 0x566944)
    }
    for (let j = 0; j < 4; j++) {
      let a = x + random() * 0.651,
        b = 2.412 + random() * 0.88
      ball(a, 0.119, b, 0.054, 0.192, 0.044, 0x657a49).rotation.z = random() - 0.5
      ball(a, 0.308, b, 0.063, 0.065, 0.064, [milk, honey, rust][j % 3])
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
function pose(o, yaw = 0.45, walk = 0, reach = 0, wave = 0, sit = 0, lean = 0, nod = 0) {
  let { root, body, head, arms, legs, eyes, s } = o
  root.rotation.y += Math.atan2(sin(yaw - root.rotation.y), cos(yaw - root.rotation.y)) * cl(dt * 6)
  let step = sin(time * 8) * walk
  body.position.y = s * (0.055 * Math.abs(step) + 0.012 * sin(time * 2) - 0.13 * sit)
  head.rotation.set(nod + 0.04 * sin(time * 2), 0.09 * sin(time * 1.2), lean)
  eyes.forEach(
    (e) => (e.scale.y = 0.021 * ((time + s * 3) % 4 < 0.168 || (C === 5 && stage === 3) ? 0.12 : 1)),
  )
  for (let j = 0; j < 2; j++) {
    let i = j * 2 - 1
    arms[j].scale.y = 1
    legs[j].rotation.x = i * step * 0.484 - sit * 1.33
    legs[j].userData.knee.rotation.x = sit * 1.17 + Math.max(0, -i * cos(time * 8)) * walk * 0.64
    arms[j].rotation.set(-reach - i * step * 0.38, 0, i * (0.12 + reach * 0.08))
    if (j && wave) arms[j].rotation.set(-0.4, 0, 2.35 + sin(time * 7) * 0.43)
  }
}
function cradle(o) {
  baby = group(0, 1.167, 0.283, o.body)
  baby.scale.setScalar(0.877)
  baby.rotation.z = 1.12
  ball(0, -0.074, 0, 0.202, 0.38, 0.193, milk, baby)
  ball(0, 0.174, 0, 0.198, 0.204, 0.199, skin, baby)
  ball(0, 0.273, -0.016, 0.208, 0.139, 0.216, 0xffd88e, baby)
  for (let i of [-1, 1]) {
    ball(i * 0.071, 0.18, 0.186, 0.017, 0.011, 0.012, dark, baby)
    ball(i * 0.164, 0.032, 0.124, 0.052, 0.067, 0.055, skin, baby)
  }
}
function plant(x, y, z, s = 1) {
  let g = group(x, y, z)
  g.scale.setScalar(s)
  cyl(0, 0.19, 0, 0.22, 0.38, rust, g)
  cyl(0, 0.36, 0, 0.245, 0.09, pink, g)
  for (let i = 0; i < 8; i++)
    ball(
      0.2 * sin(i * 5),
      0.61 + 0.09 * cos(i),
      0.19 * cos(i * 5),
      0.116,
      0.32,
      0.105,
      [green, 0x78964d, 0x467d54][i % 3],
      g,
    ).rotation.z = -sin(i * 5) * 0.84
}
function tree(x, z, s) {
  let g = group(x, 0, z)
  g.scale.setScalar(s)
  cyl(0, 1, 0, 0.18, 2, oak, g)
  shade(x, z, s * 3.7, s * 2.37, 0.84)
  for (let i = 0; i < 6; i++)
    rod(g, [0, 0.962, 0], [sin(i * 4) * 1.06, 2.276, cos(i * 4) * 1.073], 0.074, walnut)
  for (let i = 0; i < 43; i++) {
    let a = i * 2.397,
      b = Math.acos(1 - (2 * (i + 0.5)) / 43)
    let c = (C >= 4 ? [0xb5512d, 0xc87136, 0xe19d4c, 0x8b442f] : [0x70844c, 0x92a34e, 0xaeb256, 0x566f44])[
      i % 4
    ]
    ball(
      1.277 * sin(b) * cos(a),
      2.372 + 0.926 * cos(b),
      1.149 * sin(b) * sin(a),
      0.446,
      0.427,
      0.438,
      c,
      g,
    )
  }
  for (let i = 0; i < 9; i++)
    ball(
      0.59 * sin(i * 7),
      2.28 + 0.45 * cos(i * 2),
      0.53 * cos(i * 7),
      0.744,
      0.86,
      0.77,
      (C >= 4 ? [rust, 0xe1923a, 0xc96831] : [0x718347, 0xa8a552, 0x526647])[i % 3],
      g,
    )
}
function home() {
  let hosp = C >= 7,
    n = C === 0 ? 2.6 : 4
  boards(0, 0, n * 2, 6)
  adorn(n, hosp)
  plaster(-n + 0.098, 0, 5.94, 2.877, pi / 2, true)
  plaster(0, -2.903, 2 * n - 0.13, 2.877, 0, false)
  box(0, 1.52, -3, n * 2, 0.0 + 3.1, 0.18, hosp ? 0x91a99e : 0xb99b86)
  box(-n, 1.52, 0, 0.18, 3.1, 6, 0x7f8881)
  for (let y of [0.13, 3.05]) {
    box(0, y, -2.9, n * 2, 0.16, 0.17, milk)
    box(-n + 0.1, y, 0, 0.17, 0.16, 6, milk)
  }

  if (!hosp) {
    box(n - 0.93, 1.28, -2.85, 1.46, 2.56, 0.15, oak)
    box(n - 0.93, 1.17, -2.73, 1.23, 2.34, 0.15, green)
    ball(n - 1.34, 1.04, -2.59, 0.084, 0.084, 0.084, honey)
    for (let i = 0; i < C + 1; i++) box(n - 1.72, 0.66 + 0.155 * i, -2.742, 0.15, 0.032, 0.04, rust)
    if (C) {
      box(5, -0.25, 0, 2, 0.48, 6, 0x87955c)
      tree(5.21, -1.85, 0.72 + C * 0.072)
      for (let i = 0; i < 25; i++) {
        let xx = 4.3 + 0.66 * (1 + sin(i * 18)),
          zz = 1.8 + sin(i)
        cyl(xx, 0.142, zz, 0.027, 0.304, green)
        ball(xx, 0.326, zz, 0.069, 0.074, 0.069, i % 2 ? milk : honey)
        ball(xx + 0.044, 0.11, zz, 0.039, 0.127, 0.039, 0x688449).rotation.z = -0.615
      }
    }
    if (C >= 1) {
      for (let x of [-0.6, 1.3]) box(x, 0.3, -1.71, 0.16, 0.6, 0.68, oak)
      box(0.35, 0.98, -2.2, 2.68, 1.37, 0.38, green, world, 0.15)
      box(0.35, 0.44, -1.69, 2.68, 0.44, 1.18, 0x5f8078, world, 0.18)
      for (let x of [-1, 1.7]) box(x, 0.69, -1.72, 0.33, 0.82, 1.25, green, world, 0.15)
      box(-0.66, 0.98, -2, 0.55, 0.56, 0.26, rust).rotation.z = 0.24
    }
    if (C >= 2) {
      for (let x of [-1.23, -0.26, 0.71]) {
        box(x, 2.31, -2.8, 0.79, 0.74, 0.1, oak)
        box(x, 2.31, -2.735, 0.69, 0.64, 0.04, milk)
        ball(x, 2.4, -2.69, 0.122, 0.122, 0.03, honey)
        box(x, 2.19, -2.68, 0.21, 0.21, 0.04, x > 0 ? green : rust)
      }
    }
    plant(-n + 0.6, 0, 2.06, 1.2)
  } else {
    plant(-3.48, 0, 2.4)
    box(-1, 1.84, -2.82, 3, 0.21, 0.18, milk)
    for (let i = 0; i < 8; i++) cyl(2 + i * 0.21, 1.64, -2.5, 0.165, 2.8, i % 2 ? 0x76b6b5 : 0x95cebd)
  }
  if (C === 6) {
    for (let obj of world.children) {
      let { x, y, z } = obj.position
      if (x > 2.41 && x < 3.71 && z > -2.79 && z < -2.55 && y < 2.42) doorParts.push([obj, x, z])
    }
  }
  let x = C == 8 ? 1.57 : hosp ? 0.86 : -n + 0.85,
    z = C == 8 ? -1.66 : hosp ? -0.36 : -1.69,
    w = hosp ? 1.88 : 1.29,
    h = hosp ? 0.85 : 0.52
  box(x, h / 2, z, w, h, 2.17, hosp ? blue : oak)
  box(x, h, z, w + 0.06, 0.24, 2.18, milk)
  box(x, h + 0.17, z - 0.7, w * 0.85, 0.23, 0.65, 0xfff9de)
  box(x, h + 0.18, z + 0.42, w + 0.08, 0.19, 1.37, hosp ? 0x9ad2c4 : pink)
  if (!hosp && C < 3)
    for (let i of [1]) {
      box(x + i * 0.65, 1.26, z, 0.09, 0.1, 2.19, oak)
      for (let j = 0; j < 9; j++) cyl(x + i * 0.65, 0.93, z - 1 + j * 0.25, 0.034, 0.64, oak)
    }
  if (!C) {
    plant(1.94, 0, 1.53)
    for (let i = 0; i < 5; i++) {
      let x = -1.72 + 0.49 * sin(i * 4),
        z = -1.69 + 0.48 * cos(i * 4)
      cyl(x, 2.44, z, 0.01, 1, milk)
      ball(x, 1.99 + 0.16 * sin(i), z, 0.124, 0.124, 0.124, [rust, green, honey][i % 3])
    }
  } else if (!hosp) plant(2.13, 0, -2.23)
}
function outdoors() {
  landscape()
  box(0, -0.24, 0, 15, 0.45, 7, 0x87955c)
  box(0, 0, 0.66, 15, 0.09, 2.8, 0xd4aa7a)
  for (let i = -7; i <= 7; i++) {
    box(i, 0.08, -0.78, 0.94, 0.18, 0.24, milk)
    box(i, 0.08, 2.1, 0.94, 0.18, 0.24, milk)
    if (i % 3 == 0 && (i < 2 || C == 4)) tree(i, -2.29, 0.69 + 0.137 * random())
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
      actor(4 + i * 0.86, -0.46, 0.66, true, dark, i == 1 ? green : pink)
    }
    for (let i of [-0.65, 1.94]) {
      box(2, 0.86, i, 0.38, 1.72, 0.39, oak)
      ball(2, 1.78, i, 0.24, 0.24, 0.24, honey)
    }
  } else {
    bike = group(-4, 0, 0.7)
    for (let i of [-1, 1]) {
      let wheel = add(
        bike,
        new T.Mesh(
          new T.TorusGeometry(0.375, 0.057, 10, 40),
          (mats[dark] ??= new T.MeshStandardMaterial({ color: dark })),
        ),
        i * 0.58,
        0.47,
        0,
      )
      for (let j = 0; j < 6; j++) box(0, 0, 0, 0.72, 0.016, 0.017, milk, wheel, 0).rotation.z = (j * pi) / 6
      rod(bike, [i * 0.58, 0.47, 0], [0, 0.51, 0], 0.05, rust)
      rod(bike, [i * 0.58, 0.47, 0], [0, 0.89, 0], 0.048, rust)
    }
    rod(bike, [0.58, 0.47, 0], [0.48, 1.26, 0], 0.045, blue)
    box(0.48, 1.26, 0, 0.1, 0.09, 0.61, oak, bike)
    box(0, 0.91, 0, 0.37, 0.12, 0.26, dark, bike)
  }
}
let audio,
  master,
  beat,
  next,
  dt,
  old = 0
function volume() {
  if (master) master.gain.value = $('vol').value / 100
  $('waves').style.opacity = +$('vol').value ? 1 : 0
}
function note(f, d = 0.8, g = 0.09, type = 'sine') {
  if (!audio) return
  let o = audio.createOscillator(),
    env = audio.createGain(),
    n = audio.currentTime
  o.type = type
  o.frequency.value = f
  env.gain.setValueAtTime(0.0001, n)
  env.gain.exponentialRampToValueAtTime(g, n + Math.min(0.054, d / 4))
  env.gain.exponentialRampToValueAtTime(0.0001, n + d)
  o.connect(env).connect(master)
  o.start()
  o.stop(n + d)
}
function air(d, frequency, g) {
  let n = audio.currentTime,
    src = audio.createBufferSource(),
    buf = audio.createBuffer(1, audio.sampleRate * d, audio.sampleRate),
    ar = buf.getChannelData(0)
  for (let i = 0; i < ar.length; i++) ar[i] = (Math.random() - 0.5) * sin((pi * i) / ar.length) * g
  let filter = audio.createBiquadFilter()
  filter.frequency.value = frequency
  src.buffer = buf
  src.connect(filter).connect(master)
  src.start()
}
const captions = [
  'A World Begins',
  'First Steps',
  'The Little Things',
  'Beyond the Door',
  'Finding Balance',
  'Still Here',
  'A World of Their Own',
  'Another World Begins',
]
// Let the nursery's five notes follow this particular family into the last room.
let bells = [],
  melodyStep = -1
const pentatonic = [0, 4, 7, 9, 14],
  phrase = [0, 1, 2, 4, 3, 2, 1, 0]
function sparkleWindow() {
  let mount = group(-0.035, 2.101, -1.79)
  for (let i = 0; i < 5; i++) {
    let star = group((i - 2) * 0.206, 0.201 * sin(i * 1.7) + 0.114, 0, mount)
    let shinePoint = shine(0, 0, 0, 0.27, 0.1, star)
    let gold = glowMat(ball(0, 0, 0, 0.018, 0.018, 0.016, cream, star), 0xffdf9c)
    bells.push({ star, shinePoint, gold, life: 0 })
  }
}
function lullaby() {
  let n = -1
  if (!C && stage === 2) {
    n = Math.min(7, Math.floor(progress * 8))
    if (n !== melodyStep && held) {
      let i = phrase[n]
      if (pointer && pointerSpeed > 0.02) {
        let best = Infinity
        bells.forEach(({ star }, j) => {
          let pos = star.getWorldPosition(new V()).project(cam),
            d = Math.abs(((pos.x + 1) * W) / 2 - pointer.x)
          if (d < best) {
            best = d
            i = j
          }
        })
      } else if (keys.ArrowLeft || keys.KeyA || axis[0] < -0.25) i = Math.max(0, i - 1)
      else if (keys.ArrowRight || keys.KeyD || axis[0] > 0.25) i = Math.min(4, i + 1)
      save.song[n] = i
      melodyStep = n
      bells[i].life = 1
      piano(523.25 * 2 ** (pentatonic[i] / 12), 3.5, 0.081)
    }
  } else if ((C === 5 && stage === 3) || (C === 8 && t >= 7)) {
    n = Math.floor((C === 8 ? t - 7 : u) / 0.861)
    if (n !== melodyStep && n < 8) {
      let key = save.song?.[n] ?? phrase[n]
      melodyStep = n
      piano((C === 8 ? 523.25 : 261.63) * 2 ** (pentatonic[key] / 12), 4.17, 0.095)
    }
  }
  if (C === 0) {
    bells.forEach(({ star, shinePoint, gold, life }, i) => {
      let k = stage === 2 ? 0.33 + 0.08 * sin(time * 2 + i) : 0.08
      gold.scale.setScalar(0.011 + 0.045 * life + 0.023 * k)
      shinePoint.material.opacity = k + life * 0.62
      shinePoint.scale.setScalar(0.16 + 0.42 * life)
      bells[i].life *= Math.exp(-dt * 2.16)
    })
  }
}
// Static scenery can share a draw call without coupling the character rigs.
function batchRoom() {
  let exclude = new Set([
    P?.root,
    K?.root,
    partner?.root,
    bike,
    marble,
    toy,
    hero,
    infant,
    crayon,
    drawPad,
    ...(blocks || []),
    ...weather.map((row) => row[0]),
    ...doorParts.map((row) => row[0]),
  ])
  let bins = new Map()
  world.updateMatrixWorld(true)
  function collect(o) {
    if (exclude.has(o) || !o.visible) return
    if (o.isMesh && o.material === mats[o.material.color.getHex()] && !o.material.transparent) {
      let key = o.geometry.uuid
      if (!bins.has(key)) bins.set(key, [])
      bins.get(key).push(o)
    }
    o.children.forEach(collect)
  }
  world.children.forEach(collect)
  for (let parts of bins.values()) {
    if (parts.length < 5) continue
    let mat = parts[0].material.clone()
    mat.color.set(0xffffff)
    let inst = new T.InstancedMesh(parts[0].geometry, mat, parts.length)
    inst.receiveShadow = inst.castShadow = true
    parts.forEach((o, i) => {
      inst.setMatrixAt(i, o.matrixWorld)
      inst.setColorAt(i, o.material.color)
      o.removeFromParent()
    })
    world.add(inst)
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
  moments = JSON.parse(localStorage.worldPhotos || '[]')
} catch {}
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
  } catch {}
}
function showAlbum(i = moments.findLastIndex(Boolean)) {
  held = false
  keys = {}
  page = i
  $('spread').innerHTML = ''
  if (i < 0) {
    $('spread').innerHTML = '<p>As you play, photographs of your time together will appear here.</p>'
  } else {
    let img = new Image()
    img.src = moments[i]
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
    b.onclick = () => showAlbum(j)
    $('strip').append(b)
  })
  $('picture').hidden = i < 0
  $('picture').href = moments[i] || ''
  $('picture').download = 'Their Whole World - ' + captions[i] + '.jpg'
  $('booklet').hidden = i < 0
  $('revisit').hidden = i < 0 || !save.completed || mode !== 'menu'
  if (!album.open) album.showModal()
}
$('revisit').onclick = () => {
  if (page < 0 || mode !== 'menu') return
  save.chapter = page
  save.done = false
  persist()
  album.close()
  start()
}
$('booklet').onclick = async () => {
  const items = moments.map((url, j) => ({ url, j })).filter((s) => s.url)
  const columns = items.length === 1 ? 1 : 2,
    rows = Math.ceil(items.length / columns)
  const c = document.createElement('canvas'),
    ctx = c.getContext('2d')
  const images = await Promise.all(
    items.map(async (item) => {
      let img = new Image()
      img.src = item.url
      await img.decode()
      return img
    }),
  )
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
  held = false
  keys = {}
  pointer = null
  $('leave').hidden = mode === 'menu'
  $('back').innerText = mode === 'game' ? 'Resume' : 'Back'
  $('role').disabled = mode === 'game' && C >= 7
  $('confirm').hidden = true
  $('restart').hidden = false
  panel.showModal()
}
$('leave').onclick = () => {
  panel.close()
  mode = 'menu'
  title()
}
$('again').onclick = () => {
  save.chapter = 0
  save.done = false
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
}
$('pause').onclick = pause
function menuControls() {
  const hide = mode !== 'game' || t < 2 || fade > 0 || C === 8
  if ($('pause').hidden !== hide) $('pause').hidden = hide
}
function paperArt() {
  ink = paint(480, 320, (c, w, h) => {
    c.fillStyle = '#fff0c9'
    c.fillRect(0, 0, w, h)
    noise(c, w, h, 11)
  })
  drawPad = surface(world, 0, 0.053, 1.03, 1.81, 1.207, ink, 0, 1, true)
  drawPad.visible = false
  crayon = group(0, 0, 0)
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
    chalk([...path.slice(0, j + 1), end], crayons[i === 5 ? 2 : i === 4 ? 1 : (save.colors?.[i % 3] ?? 0)])
    if (i === Math.floor(p))
      crayon.position.set((end[0] / 480 - 0.5) * 1.81 - 0.1, 0.23, 0.427 + (end[1] / 320) * 1.207)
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
  if (previous) chalk([previous, pt], crayons[choice], 6)
  previous = pt
}
function decorate() {
  if (C === 1) {
    marble = group(-0.96, 0.218, 1.09)
    ball(0, 0, 0, 0.193, 0.193, 0.193, rust, marble)
    for (let i of [-1, 1]) cyl(0, i * 0.073, 0, 0.19, 0.041, milk, marble)
  }
  if (C === 2) paperArt()
  if (C === 5 || C === 6 || C === 8) {
    let x = C === 8 ? 1.18 : -0.23,
      y = C === 8 ? 1.882 : 2.31,
      z = C === 8 ? -2.558 : -2.612
    if (save.sketch) {
      let tex =
        ink?.image && save.sketch === freshSketch
          ? new T.CanvasTexture(ink.image)
          : new T.TextureLoader().load(save.sketch)
      tex.colorSpace = T.SRGBColorSpace
      box(x, y, z, 1.035, 0.731, 0.084, timber)
      surface(world, x, y, z + 0.052, 0.951, 0.633, tex)
    }
  }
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
  }
  if (C === 5) {
    K.pos.set(2.95, 0, -2.11)
    K.root.rotation.y = -0.92
  }
}
function seasons() {
  for (let [m, x, y, z] of weather) {
    if (C === 5) {
      let b = (y + time * z) % 1.49
      m.position.set(x - 0.68 + 0.11 * (0.75 - b), 0.745 - b, 0.028)
    } else {
      let b = (time * 0.47 + y) % 4.16
      m.position.set(x - 7.5 + 0.37 * sin(time * 1.52 + x), 4.16 - b, z - 3 + 0.211 * cos(time + x))
      m.rotation.set(x + time * 1.8, z + time * 0.5, time + y)
    }
  }
}
function selectObject() {
  if (C === 2 && stage < 3 && progress === 0) {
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
  if (C === 2 && stage < 3 && progress === 0) {
    choice = (choice + dir + 3 - stage) % (3 - stage)
  } else if (C === 2 && stage === 5) choice = (choice + dir + 3) % 3
}
let lens = null,
  flashback = [],
  hour = 0
// Frame the invitation first, then move closer as the player connects.
function cameraBeat(birth, street, fixed) {
  let x = 0,
    z = 0,
    y = 1.19,
    height = 9.84,
    tx = 0,
    tz = 0,
    ty = 1.13,
    tight = 5.71
  let p = P.pos,
    k = K.pos
  let pull = ease((t - 1.61) / 3.72)
  if (!C) {
    x = 0
    z = 0
    y = 1.416
    height = 6.86
    pull = ease((t - 8.4) / 4.31)
    tight = 4.33
    tx = -0.086
    tz = -0.546
    ty = 1.24
  } else if (C === 8) {
    height = 9.27
    pull = ease((t - 7.2) / 7.48)
    tight = 4.64
    tx = 0.083
    tz = 0.29
  } else {
    let spread = Math.hypot(p.x - k.x, p.z - k.z)
    tx = (p.x + k.x) / 2
    tz = (p.z + k.z) / 2
    tight = Math.max(5.41, spread * 0.91 + 2.9)
    if (street) {
      x = fixed ? 0 : tx
      z = 0.422
      height = fixed ? 14 : 9.93
      ty = 1.06
      tight = Math.max(6.14, spread + 0.8)
    } else if (C < 7) x = 0.42
    if (C === 2) {
      tx = 0.011
      tz = 0.7
      ty = 0.816
      tight = stage >= 4 ? 4.27 : 5.14
    }
    if (C === 1) {
      ty = 0.894
      tight = Math.max(tight, 5.22)
    }
    if (C === 5) {
      pull = ease((t - 4.3) / 5.43)
      tight = stage === 3 ? 4.4 : 5.99
    }
    if (C === 6 && (stage === 2 || stage === 3)) tight = 4.24
    if (C === 6 && stage >= 4 && stage < 10) {
      pull = 1 - ease(u / 3)
      if (stage >= 5) pull = 0
      tx = 2.5
      tz = -1.2
    }
    if (C === 7) {
      ty = 1.32
      tight = 4.92
      tx += 0.356
    }
    if (C === 3 && stage === 4) pull = 0.461
    if (C === 4 && stage === 2) pull = 0.715
  }
  if (fixed) pull = 0
  if (C === 2 && (stage === 4 || stage === 5) && !fixed) ty = 0.604
  if (C && C !== 8 && !street && stage !== 6) {
    tight = Math.max(tight, Math.hypot(p.x - tx, p.z - tz) * 1.68 + 1.93)
  }
  let size = mix(height, tight, pull),
    wide = C === 0 ? 0.92 : street && fixed ? 1.4 : 1.19
  size = Math.max(size, (mix(height * wide, tight * 0.96, pull) * H) / W)
  let goal = new V(mix(x, tx, pull), mix(y, ty, pull), mix(z, tz, pull))
  if (!lens) lens = { at: goal.clone(), size, up: !C ? 7.85 : 10.25 }
  let rate = 1 - Math.exp(-dt * (street ? 3.85 : 2.35))
  lens.at.lerp(goal, rate)
  lens.size = mix(lens.size, size, rate)
  lens.up = mix(lens.up, !fixed && C === 2 && stage >= 4 ? 26 : !C ? 7.85 : birth ? 8.22 : 10.25, rate)
  let dir = !C ? pi / 4 : C === 7 ? 0.267 : C === 6 ? 0.428 : angle
  cam.top = lens.size / 2
  cam.bottom = -cam.top
  cam.right = (cam.top * W) / H
  cam.left = -cam.right
  cam.updateProjectionMatrix()
  cam.position.copy(lens.at).add(new V(15 * sin(dir), lens.up, 15 * cos(dir)))
  cam.lookAt(lens.at)
}
function guiding() {
  if (mode !== 'game' || fade || C === 8 || t < (!C ? 6 : 1.75)) return
  let m = focus
  if (C === 6 && m === K && !m.root.visible) return
  let worldPt =
    m === hand
      ? hand.localToWorld(new V(0, 0, 0.21))
      : m.root
        ? m.pos.clone().add(new V(0, m.s * 1.08, 0))
        : m.getWorldPosition(new V())
  if (m === toy) worldPt.y += 0.34
  let pt = worldPt.project(cam),
    x = ((pt.x + 1) * W) / 2,
    y = ((1 - pt.y) * H) / 2
  let unit = Math.min(1.26, Math.max(0.82, H / 755))
  if (hint || release) {
    let q = $('soft').checked ? 0.54 : release ? (time * 0.84) % 1 : 1 - ((time * 0.54) % 1),
      fadeIn = sin(q * pi)
    v.save()
    v.translate(x, y)
    v.scale(unit, unit)
    v.lineWidth = 1.86
    v.shadowBlur = 8
    v.shadowColor = '#ffb86c'
    v.strokeStyle = '#fff3c1'
    v.globalAlpha = 0.81 * fadeIn
    let r = 12 + 27 * q
    v.beginPath()
    v.arc(0, 0, r, 0, pi * 2)
    v.stroke()
    if (release) {
      for (let i = 0; i < 4; i++) {
        v.rotate(pi / 2)
        path(v, 'M-5 -36L0 -42L5 -36', '#fff7df', 2)
      }
    } else {
      oval(v, 0, 0, 3.26, 3.26, '#fff6cf')
    }
    v.restore()
  } else if (held && progress > 0 && progress < 1 && !(C === 2 && stage === 5)) {
    v.save()
    v.beginPath()
    v.lineWidth = 2 * unit
    v.lineCap = 'round'
    v.strokeStyle = '#ffefbeab'
    v.arc(x, y, 21 * unit, -pi / 2, pi * 2 * progress - pi / 2)
    v.stroke()
    v.restore()
  }
  if (C === 3 && (stage === 3 || stage === 4)) {
    let q = stage === 3 ? ease((u - 3.23) / 1.38) : 1 - ease(u / 1.42)
    v.fillStyle = 'rgba(255,219,165,' + q + ')'
    v.fillRect(0, 0, W, H)
  }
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
function piano(f, d, amp) {
  if (!audio) return
  let n = audio.currentTime
  for (let [r, g, decay] of [
    [1, 1, 1],
    [2.002, 0.32, 0.54],
    [3.01, 0.12, 0.29],
    [4.02, 0.054, 0.2],
    [0.999, 0.26, 0.91],
  ]) {
    let o = audio.createOscillator(),
      e = audio.createGain()
    o.frequency.value = f * r
    e.gain.setValueAtTime(0.00005, n)
    e.gain.exponentialRampToValueAtTime(amp * g, n + 0.012)
    e.gain.exponentialRampToValueAtTime(0.00005, n + d * decay)
    o.connect(e).connect(master)
    o.start(n)
    o.stop(n + d * decay + 0.04)
  }
}
function score() {
  if (time < next || fade || ((C === 0 || C === 8) && t < 5)) return
  let tempo = [0.93, 0.56, 0.437, 0.526, 0.42, 1.064, 0.873, 0.94, 0.985][C]
  let k = beat++ % 32,
    j = k % 8,
    r = [0, -5, -3, -7][k >> 3],
    f = (n) => 261.626 * 2 ** (n / 12)
  next = time + tempo
  let n = [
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
  ][k]
  if (C === 8 && t >= 14.2) {
    piano(f(0), 6, 0.101)
    piano(f(-12), 7, 0.069)
    piano(f(4), 5, 0.057)
    piano(f(7), 5, 0.044)
    next = time + 20
    return
  }
  if (!j) {
    piano(f(r - 12), 6, 0.117)
    note(f(r - 5), 5, 0.038)
    air(tempo * 7.9, C === 5 ? 3400 : C === 4 ? 1070 : 592, C === 5 ? 0.108 : 0.053)
  }
  if (n != null && !((!C && stage === 2) || (C === 5 && (stage === 3 || j % 2)) || (C === 8 && t > 7)))
    piano(f(n), 3.9, 0.076)
  if (C >= 1 && C <= 4 && j % 2) piano(f(r + [0, 7, 12, 7][j >> 1]), 1.94, 0.041)
  if (C === 6 && j === 2) note(f(r - 12), 4.77, 0.055, 'triangle')
  if ((C === 3 || C === 4) && k % 16 === 3) {
    for (let i = 0; i < 3; i++) {
      let n = audio.currentTime + 0.157 * i,
        o = audio.createOscillator(),
        e = audio.createGain()
      o.frequency.setValueAtTime(1960 + i * 85, n)
      o.frequency.exponentialRampToValueAtTime(2740, n + 0.089)
      e.gain.setValueAtTime(0.0001, n)
      e.gain.linearRampToValueAtTime(0.009, n + 0.047)
      e.gain.exponentialRampToValueAtTime(0.0001, n + 0.151)
      o.connect(e).connect(master)
      o.start(n)
      o.stop(n + 0.16)
    }
  }
}
function bindSound() {
  if (!audio) return
  const delay = audio.createDelay(0.63),
    wet = audio.createGain(),
    filter = audio.createBiquadFilter()
  delay.delayTime.value = 0.279
  wet.gain.value = 0.167
  filter.frequency.value = 1622
  master.connect(delay).connect(filter).connect(wet)
  wet.connect(audio.destination)
  wet.connect(delay)
}
function init(c) {
  bells = []
  melodyStep = -1
  if (!c && mode !== 'loop') save.song = []
  lens = null
  pointer = null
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

  world.traverse((o) => {
    if (o.material && !Object.values(mats).includes(o.material)) {
      if (o.material.map && ![halo, penumbra].includes(o.material.map)) o.material.map.dispose()
      o.material.dispose()
    }
    if (o.shadow) o.shadow.dispose()
    if (o.isInstancedMesh) o.dispose()
  })
  C = c
  world.clear()
  stage = progress = t = u = beat = fade = 0
  next = time + 0.5
  held = false
  ready = false
  baby = bike = partner = null
  if (C < 8) {
    if (mode !== 'loop') save.done = false
    save.chapter = C
    persist()
  }
  let street = C == 3 || C == 4,
    hosp = C >= 7,
    father = $('role').value == 'Father'
  world.background = horizon
  world.add(
    new T.HemisphereLight(
      C === 5 ? 0xafbfdc : C === 6 ? 0xffcc9d : 0xf4ebff,
      0xc4abd4,
      street ? 1.75 : C === 5 ? 0.74 : C === 1 || C === 2 ? 1.57 : 1.23,
    ),
  )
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
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7 })
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.normalBias = 0.023
  L = add(world, new T.PointLight(0xffcb80, 6, 6), 0, 2, 1)
  F = add(world, new T.PointLight(0xffad61, 0, 4), -1, 2, 1)
  if (!C) {
    nursery()
    sparkleWindow()
    P = K = { pos: new V(), head: hand }
    batchRoom()
    return
  }
  street ? outdoors() : home()
  if (C === 1) stage = -3
  if (C === 5) stage = -1
  P = actor(
    ...[
      [0, 0.71],
      [-1.54, 1],
      [-1.74, 0.88],
      [-5, 0.95],
      [-5, 0.7],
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
  )
  {
    K = actor(
      ...[
        [0, 0],
        [0.14, 0.37],
        [0.97, 0.4],
        [-4, 0.44],
        [-4, 0.7],
        [0.77, -1.39],
        [1.2, 0.19],
        [father ? -0.61 : 0.39, father ? 0.28 : -0.13],
        [0.25, 0.34],
      ][C],
      [0, 0.45, 0.55, 0.65, 0.76, 0.88, 1, 1, 1][C],
      true,
      0x633432,
      honey,
      C >= 5 && !father,
    )
    if (C === 3) box(0, 0.91, -0.29, 0.56, 0.7, 0.32, rust, K.body, 0.14)
    if (C === 7) {
      partner = actor(father ? 0.85 : 2.184, father ? -0.22 : -0.48, 1, false, oak, 0x8099a2, father)
      let patient = father ? partner : K
      patient.pos.y = 0.62
      patient.body.rotation.x = -0.22
      box(0.88, 1.19, 0.33, 1.8, 0.38, 0.92, 0x98cdc0)
    }
    if (C === 8) cradle(K)
  }
  if (C == 2 || C == 5 || C == 6) {
    blocks = [rust, green, honey].map((c, i) => box(-0.37 + i * 0.47, 0.21, 1.42, 0.38, 0.38, 0.38, c))
    if (C >= 5) blocks.forEach((b, i) => b.position.set(-2.55 + i * 0.4, 0.2, -0.1))
    if (C == 6) {
      box(0.18, 0.3, 0.77, 1, 0.6, 0.87, 0xbe8651)
      box(0.18, 0.61, 0.77, 0.91, 0.04, 0.78, oak)
      for (let i of [-1, 1]) box(0.18 + i * 0.62, 0.72, 0.77, 0.36, 0.04, 0.87, honey).rotation.z = i * 0.6
    }
  }
  decorate()
  batchRoom()
}
function step() {
  u = 0
  stage++
  progress = 0
  note(523, 1.6, 0.05)
}
function end() {
  if (!fade) {
    fade = 0.001
    held = false
  }
}
function move(o, x, z, speed = 1.53) {
  let a = x - o.pos.x,
    b = z - o.pos.z,
    d = Math.hypot(a, b),
    p = Math.min(1, (speed * dt) / (d || 1))
  o.pos.x += a * p
  o.pos.z += b * p
  return d > 0.04
}
function touch(o, i, target) {
  let a = o.arms[i],
    d = o.body.worldToLocal(target.clone()).sub(a.position)
  a.scale.y = Math.max(0.65, Math.min(1.6, d.length() / 0.565))
  a.quaternion.setFromUnitVectors(new V(0, -1, 0), d.normalize())
}
function join(i, j, ratio = 0.53) {
  let pt = P.arms[i].getWorldPosition(new V()).lerp(K.arms[j].getWorldPosition(new V()), ratio)
  pt.y -= 0.155
  pt.z += 0.14
  touch(P, i, pt)
  touch(K, j, pt)
}
let hint,
  focus,
  release,
  rock = 0,
  ghost = 0,
  openDoor = 0,
  doorParts = [],
  foot = 0,
  ride = 0,
  cycleYaw = 0
function change(n) {
  step()
  stage = n
}
function advance(n) {
  change(n)
  held = false
  previous = null
}
// Advance story actions independently from rendering and camera motion.
function playScene() {
  t += dt
  u += dt
  lullaby()
  score()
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
  hint = false
  release = false
  focus = K
  let a = +(keys.KeyD || keys.ArrowRight || false) - +(keys.KeyA || keys.ArrowLeft || false) + axis[0],
    b = +(keys.KeyS || keys.ArrowDown || false) - +(keys.KeyW || keys.ArrowUp || false) + axis[1]
  function free() {
    if (Math.hypot(a, b) > 0.15) {
      yaw = (C === 6 ? 0.428 : C === 7 ? 0.267 : angle) + Math.atan2(a, b)
      walk = 1
      let street = C === 3 || C === 4,
        range = street ? 6.6 : 3.13
      let nx = Math.max(-range, Math.min(range, p.x + dt * 1.87 * sin(yaw))),
        nz = Math.max(street ? -0.31 : -0.77, Math.min(street ? 1.79 : 2.47, p.z + dt * 1.87 * cos(yaw)))
      if (C === 6 || C === 5) {
        if (nx < -1.32 && nz > 1.42 && nz < 2.49) nx = Math.max(nx, -1.32)
      }
      if (C === 7 && nx > -0.35 && nz < 1) nx = -0.35
      p.x = nx
      p.z = nz
    }
  }
  function approach(x, z, face, amount = 1.3) {
    hint = !h
    if (h) {
      walk = +move(P, x, z)
      yaw = walk ? Math.atan2(x - p.x, z - p.z) : face
      if (!walk) {
        reach = amount
        return true
      }
    } else free()
    return false
  }
  function charge(seconds) {
    progress = cl(progress + dt / seconds)
    return progress >= 1
  }
  if (!C) {
    focus = hand
    if (!stage) {
      hint = t > 6 && !h
      if (h && t > 5 && charge(3.1)) {
        remember(0)
        change(1)
      }
    } else if (stage === 1) {
      release = h
      if (!h) change(2)
    } else if (stage === 2) {
      hint = !h
      rock += dt * (1.64 + Math.min(2, pointerSpeed))
      if (h && charge(8.42 / (1 + Math.min(0.36, pointerSpeed * 0.19 + Math.abs(a) * 0.25)))) {
        persist()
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
        if (approach(-1.38, 1.24, 1.94, 1.04)) {
          bow = 0.61
          progress = cl(progress + dt / 0.93)
          marble.position.x = -0.96 - 0.114 * progress
          if (progress === 1) change(-2)
        }
      } else if (stage === -2) {
        release = h
        bow = 0.61
        yaw = 1.94
        reach = 0.85
        if (!h) {
          change(-1)
          air(0.35, 360, 0.22)
        }
      } else {
        let q = ease(u / 1.62),
          back = ease((u - 2.5) / 1.63)
        yaw = 1.98
        bow = 0.36 * (1 - q)
        kr = q * 1.15
        lean = 0.23 * sin(u * 5) * q
        marble.position.set(
          mix(-1.074, -0.074, q) - 1.22 * back,
          0.22 + 0.071 * Math.abs(sin(q * 6.28)) + 0.18 * sin(back * pi),
          1.09 - 0.42 * q + 1.19 * back,
        )
        marble.rotation.z = -6 * q + back * 7
        if (u >= 2.54 && u - dt < 2.54) note(367, 0.46, 0.095)
        if (u > 4.5) advance(0)
      }
    } else if (!stage) {
      ky = -1.13
      kr = 1.3
      if (approach(-0.57, 0.79, 1.96)) {
        bow = 0.38
        connected = true
        if (charge(1.7)) change(1)
      }
    } else if (stage === 1) {
      let moving = h && progress < 1
      if (moving) {
        charge(5.8)
        kw = walk = 1
      }
      k.x = 0.14 + 1.66 * progress
      p.x = k.x - 0.71
      ky = 1.47
      yaw = 1.92
      lean = 0.138 * sin(time * 5)
      kr = 1.16
      bow = 0.352
      connected = true
      if (progress >= 1) {
        release = h
        kv = h
        if (!h) change(2)
      } else hint = !h
    } else if (stage === 2) {
      yaw = 1.51
      ky = 1.54
      kr = 1.26
      lean = 0.17 * sin(u * 5)
      kw = +move(K, 2.82, 0.41, 0.47)
      if (u > 2.9) {
        ky = -1.27
        kv = 1
      }
      if (u > 4.3) advance(3)
    } else if (stage === 3) {
      ky = -1.34
      kr = 1.18
      hint = !h
      if (h) {
        reach = 1.1
        bow = 0.38
        yaw = 1.72
        kw = +move(K, p.x + 0.39, p.z, 0.69)
        if (!kw) change(4)
      }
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
      if (approach(-0.68, 0.87, 1.89)) {
        bow = 0.55 * (1 - progress) + 0.21
        if (!m.userData.from) m.userData.from = m.position.clone()
        charge(1.76)
        let q = ease(progress)
        m.position.lerpVectors(m.userData.from, new V(0.075, 0.22 + stage * 0.38, 0.653), q)
        m.position.y += 0.63 * sin(q * pi)
        m.rotation.y = 0.16 * sin(pi * q)
        if (progress === 1) {
          save.colors[stage] = [rust, green, honey].indexOf(m.material.color.getHex())
          if (save.colors[stage] < 0)
            save.colors[stage] = [rust, green, honey].findIndex((c) => m.material === mats[c])
          note(196 + stage * 65, 0.21, 0.24, 'triangle')
          choice = 0
          advance(stage + 1)
        }
      } else if (progress) {
        progress = Math.max(0, progress - dt * 1.8)
        let q = ease(progress)
        m.position.lerpVectors(m.userData.from, new V(0.075, 0.22 + stage * 0.38, 0.653), q)
        m.position.y += 0.63 * sin(q * pi)
        m.rotation.y = 0.16 * sin(pi * q)
      }
    } else if (stage === 3) {
      yaw = 1.87
      kr = 1.43
      lean = 0.17 * sin(u * 4)
      k.y = 0.106 * Math.abs(sin(u * 6))
      kw = +move(K, 0.568, 0.494, 0.38)
      blocks.forEach((m, i) => {
        let q = ease((u - 1.25) / 0.97),
          r = ease((u - 3.26 - i * 1.38) / 1.17)
        m.position.set(
          0.075 + (0.58 - i * 0.57) * q * (1 - r),
          0.22 + i * 0.38 * (1 - q + r) + 0.42 * sin(q * pi) + 0.68 * sin(r * pi),
          0.653 + (i * 0.27 + 0.42) * q * (1 - r),
        )
        m.rotation.z = ((q - r) * pi) / 2
      })
      for (let n of [1.96, 2.28, 2.49, 4.43, 5.81, 7.19])
        if (u > n && u - dt <= n) note(156 + 36 * n, 0.18, 0.15, 'triangle')
      if (u > 8.6) advance(4)
    } else {
      drawPad.visible = true
      focus = drawPad
      ky = -0.67
      kr = 1.08
      kn = 0.51
      kw = +move(K, 1.12, 0.88)
      for (let m of blocks) {
        m.position.x = mix(0.075, -1.86, stage === 4 ? ease(u / 1.55) : 1)
        m.position.z = mix(0.653, 0.24, stage === 4 ? ease(u / 1.55) : 1)
      }
      if (stage === 4) {
        if (u > 1.55 && approach(-1.11, 1.05, 1.54, 0.92)) {
          change(5)
        }
      } else if (stage === 5) {
        hint = !h
        yaw = 1.54
        bow = 0.71
        crayon.visible = true
        if (h) {
          reach = 1.27
          charge(7.25)
          drawTogether(progress)
          drawFree()
          if (Math.floor(progress * 19) !== Math.floor((progress - dt / 7.25) * 19)) air(0.182, 2060, 0.081)
          release = progress === 1
        } else if (progress === 1) {
          freshSketch = save.sketch = ink.image.toDataURL('image/jpeg', 0.83)
          persist()
          crayon.visible = false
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
      ky = -0.98
      kr = 1.21
      if (approach(k.x - 0.71, 0.86, 1.82)) {
        connected = true
        if (charge(1.42)) change(1)
      }
    } else if (stage === 1) {
      connected = true
      yaw = 1.39
      ky = 1.47
      if (h && progress < 1) {
        charge(8.64)
        walk = kw = 1
      }
      k.x = -4 + 5.27 * progress
      p.x = k.x - 0.71
      if (progress >= 1) {
        release = h
        ky = -1.01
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
        if (p.x < 0.55) walk = +move(P, 0.55, 0.86, 0.86)
        if (!kw) {
          ky = -1.18
          kv = wave = 1
        }
      }
      if (u > 9.4) end()
    }
  } else if (C === 4) {
    yaw = ky = 1.57
    ks = 1
    kr = 1.45
    k.y = 0.457
    if (!stage) {
      if (approach(k.x - 0.86, k.z + 0.17, 1.68)) {
        bow = 0.253
        if (charge(1.76)) change(1)
      }
    } else if (stage === 1) {
      bow = 0.225
      reach = 1.13
      if (h && progress < 1) {
        charge(7.84)
        walk = 1
      }
      ride = progress * 6.61
      k.x = -4 + ride
      p.x = k.x - 0.86
      if (progress === 1) {
        release = h
        kv = h
        if (!h) {
          change(2)
          note(1174, 0.84, 0.047)
        }
      } else hint = !h
    } else {
      let q = Math.min(u * 1.557, 12.12)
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
        k.set(-2.372, 0.457, 1.73)
        kv = 1
        wave = 1
        yaw = -1.35
        hint = false
        if (u > 3.43) end()
      }
    }
    bike.position.set(k.x, 0, k.z)
    bike.rotation.order = 'YXZ'
    bike.rotation.y = -cycleYaw
    K.body.rotation.z = 0.127 * (1 - progress) * (stage < 2 ? 1 : 0) * sin(t * 4) + 0.13 * sin(cycleYaw)
    bike.rotation.x = K.body.rotation.z
    bike.children.slice(0, 2).forEach((w) => (w.rotation.z = -ride / 0.375))
  } else if (C === 5) {
    if (stage === -1) {
      yaw = 2.03
      ky = -1.31
      nod = 0.44
      if (u > 1.04) {
        kw = +move(K, 0.77, -1.344, 0.69)
        if (!kw) {
          ky = 0.35
          ks = ease((u - 4.6) / 0.97)
          k.y = 0.25 * ks
          if (u > 5.8) advance(0)
        }
      }
    } else {
      ks = 1
      k.y = 0.25
      nod = 0.47
      if (!stage && approach(0.012, -1.344, 0.24, 0)) change(1)
      if (stage) {
        sit = ease(u / 0.78)
        p.y = 0.252 * sit
        yaw = 0.25
        if (stage === 1 && u > 3.2) advance(2)
        if (stage >= 2) {
          if (stage === 2) {
            hint = !h
            if (h && charge(3.13)) change(3)
          }
          lean = stage === 2 ? 0.5 * ease(progress) : 0.5
          nod = 0.46 - lean * 0.68
          K.body.rotation.z = lean * 0.35
          reach = 0.21
          connected = h || stage >= 3
          if (stage === 3) {
            if (u > 0.92) remember(5)
            if (u > 8.91) end()
          }
        }
      }
    }
  } else if (C === 6) {
    ky = -0.91
    if (stage < 2) {
      let m = stage === 0 ? toy : blocks[1]
      focus = m
      let startX = stage === 0 ? -2.57 : -1.92
      if (approach(startX + 0.371, 0.433, -2.42)) {
        bow = 0.49
        charge(1.22)
        m.position.y = mix(stage ? 0.2 : 0, 0.875, ease(progress))
        if (progress === 1) change(stage + 10)
      }
    } else if (stage >= 10) {
      let j = stage - 10,
        m = j ? blocks[1] : toy
      focus = m
      hint = !h
      yaw = 1.41
      reach = 1.37
      if (h) {
        walk = +move(P, -0.47, 0.679, 0.85)
        m.position.set(p.x + 0.404, 0.87, p.z + 0.091)
        if (!walk) {
          charge(1.219)
          m.position.y = mix(0.87, j ? 0.778 : 0.613, ease(progress))
          m.position.x = mix(-0.066, j ? 0.403 : -0.028, ease(progress))
          if (progress === 1) {
            air(0.42, 780, 0.34)
            advance(j + 1)
          }
        }
      }
    } else if (stage === 2) {
      kw = +move(K, 2.91, -1.81, 0.96)
      ky = kw ? 2.54 : -0.53
      kr = kw ? 0 : 1.42
      if (approach(2.56, -1.405, 2.54) && !kw) {
        connected = true
        if (charge(3.02)) change(3)
      }
    } else if (stage === 3) {
      yaw = 2.54
      ky = -0.53
      kr = 1.28
      connected = true
      if (u > 1.04) remember(6)
      release = h
      if (!h && u > 1.51) change(4)
    } else if (stage === 4) {
      openDoor = ease(u / 1.03) * (1 - ease((u - 3.2) / 1.21))
      if (u > 0.9) kw = +move(K, 3.15, -3.32, 0.67)
      ky = 2.97
      K.root.visible = k.z > -2.69
      yaw = 2.57
      wave = 1
      if (u > 5.7) advance(5)
    } else {
      K.root.visible = false
      focus = toy
      if (stage === 5) {
        if (approach(-0.44, 0.693, 1.46, 0.22) && charge(1.65)) change(6)
      } else {
        yaw = 1.45
        free()
        ghost = ease(u / 1.25) * (1 - ease((u - 7) / 2))
        if (u > 11.5) end()
      }
    }
  } else if (C === 7) {
    let father = role === 'Father'
    ky = -0.67
    kr = 1.32
    ks = father ? 0 : 1
    nod = 0.296 + 0.174 * sin(t * 2.6)
    pose(partner, father ? 0.13 : -1.51, 0, 0.86, 0, father ? 1 : 0, 0, nod)
    if (!father) touch(partner, 0, new V(1.686, 1.463, -0.21))
    if (!stage && approach(k.x - (father ? 0.734 : 0.963), k.z + 0.23, 1.79)) change(1)
    if (stage) {
      yaw = 1.79
      reach = 0.23
      lean = 0.21
      nod *= 1 - ease(u / 10)
      connected = true
      if (u > 11.3) end()
    }
  } else if (C === 8) {
    yaw = 1.46
    reach = t < 8 ? 1.28 : 0.38
    kr = 1.46
    K.body.rotation.z = 0.048 * sin(time * 1.55)
    baby.rotation.z = 1.12 + 0.078 * sin(time * 2)
    if (t > 15) remember(7)
    if (t > 21) end()
  }
  pose(P, yaw, walk, reach, wave, sit, 0, C == 1 ? 0.343 : C == 7 ? 0.19 : 0.076)
  P.body.position.z = 0
  P.body.rotation.x = bow
  if (bow) {
    P.body.position.z = -0.82 * sin(bow) * P.s
    P.body.position.y += 0.82 * (1 - cos(bow)) * P.s
    P.legs.forEach((l) => (l.rotation.x -= bow))
  }
  pose(K, ky, kw, kr, kv, ks, lean, C == 8 ? 0.39 : nod + kn)
  if (C === 7 && stage) {
    P.head.rotation.x = -0.157
    K.head.rotation.x = nod + 0.13
    touch(K, 1, new V(0.49, 1.41, 0.235))
  }
  if (connected) {
    join(1, 0, C == 1 ? 0.67 : 0.53)
    if (C == 1 && progress < 0.33) join(0, 1, 0.68)
    if (C == 6) {
      for (let i of [-1, 1]) {
        const side = (i+1)/2
        touch(P, side, K.body.localToWorld(new V(-i*.248,1.23,-.048)))
        touch(K, side, P.body.localToWorld(new V(-i*.241,1.073,-.06)))
      }
      P.head.rotation.z = -.17
      K.head.rotation.z = -.15
    }
  }
  if (C === 1 && stage < 0 && bow > 0.46) touch(P, 1, marble.position)
  if (C === 1 && stage === 4) {
    for (let i = 0; i < 2; i++) touch(P, i, K.body.localToWorld(new V(i ? 0.24 : -0.24, 1.2, 0)))
  }
  if (C === 2 && stage < 3 && reach) touch(P, 1, blocks[stage].position)
  if (C === 2 && stage === 3 && u < 2) touch(K, 0, blocks[2].position)
  if (C === 2 && stage === 5) {
    let tip = crayon.position
    if (tip.x < 0.03) touch(P, 1, tip)
    else touch(K, 0, tip)
  }
  if (C === 4) {
    if (stage < 2 && reach) touch(P, 1, new V(k.x - 0.181, 0.96, k.z))
    for (let i = 0; i < 2; i++) {
      if (!kv || !i) touch(K, i, bike.localToWorld(new V(0.48, 1.26, i ? -0.231 : 0.231)))
      let pedal = ride * 4.67 + i * pi
      K.legs[i].rotation.x = -0.89 + 0.492 * sin(pedal)
      K.legs[i].userData.knee.rotation.x = 0.986 - 0.57 * sin(pedal) + 0.26 * cos(pedal)
    }
  }
  if (C === 6) {
    if ((stage < 2 || stage >= 10) && h)
      touch(P, 1, focus.position.clone().add(new V(0, focus === toy ? 0.24 : 0, 0)))
    for (let [obj, x, z] of doorParts) {
      let dx = x - 3.685,
        dz = z + 2.73,
        r = openDoor * 1.24
      obj.rotation.y = r
      obj.position.x = 3.685 + dx * cos(r) + dz * sin(r)
      obj.position.z = -2.73 - dx * sin(r) + dz * cos(r)
    }
  }
  if (C === 8) {
    for (let i = 0; i < 2; i++) touch(K, i, baby.localToWorld(new V(0, i ? -0.18 : 0.142, 0.053)))
    if (t < 8) touch(P, 1, K.arms[0].getWorldPosition(new V()))
  }
  if ((walk || kw) && Math.floor(time * 3) !== Math.floor((time - dt) * 3)) air(0.11, 480, 0.426)
}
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
  if (C === 7 && stage) {
    let mid = K.arms[0].getWorldPosition(new V()).lerp(P.arms[1].getWorldPosition(new V()), 0.5)
    L.position.lerp(mid.add(new V(0, 0.41, 0.53)), ease(u / 2.23))
    L.intensity = 2.06 + sin(u * 1.83) * 0.28
  }
  if (!C) cradleMotion()
  if (!(birth && t < 1.58)) {
    R.render(world, cam)
    photograph()
  }
  v.clearRect(0, 0, W, H)
  let r = Math.hypot(W, H) * 0.55
  v.fillStyle = glow(v, W / 2, H / 2, r, '#180a1000', '#180a1000', '#100d2138')
  v.fillRect(0, 0, W, H)
  airlight()
  if (C === 8 && t > 7.1) {
    let haloPoint = baby.getWorldPosition(new V()).project(cam)
    v.save()
    v.globalCompositeOperation = 'screen'
    v.globalAlpha = ease((t - 7.1) / 5.6) * 0.46
    lightwash(
      v,
      (1 + haloPoint.x) * W * 0.5,
      (1 - haloPoint.y) * H * 0.5,
      H * 0.33,
      H * 0.33,
      '#ffc65e7d',
      '#ffb45330',
      '#ff943400',
    )
    v.restore()
  }
  if (birth && t < 8) {
    let pulse = $('soft').checked
      ? ease((t - 1.6) / 2)
      : t < 2.49
        ? 0.48 * Math.max(0, 1 - Math.abs(t - 1.89) * 5)
        : ease((t - 2.49) / 0.64)
    let q = ease((t - 3.2) / 4.8),
      radius = 22 + r * 1.7 * q
    v.fillStyle = glow(
      v,
      W / 2,
      H / 2,
      radius,
      'rgba(0,0,0,' + (1 - pulse) + ')',
      'rgba(0,0,0,' + (1 - pulse) + ')',
      '#000',
    )
    v.fillRect(0, 0, W, H)
    oval(
      v,
      W / 2,
      H / 2,
      radius,
      radius,
      glow(v, W / 2, H / 2, radius, 'rgba(255,177,80,' + pulse * (1 - q) + ')', '#ff9d3800'),
    )
  } else if (!birth && t < 1.5) {
    v.fillStyle = 'rgba(0,0,0,' + (1 - t / 1.5) + ')'
    v.fillRect(0, 0, W, H)
  }
  guiding()
  if (fade) {
    fade += dt
    v.fillStyle = 'rgba(0,0,0,' + cl(fade / 1.85) + ')'
    v.fillRect(0, 0, W, H)
    if (fade > 2.05) {
      if (C == 8) {
        save.completed = true
        save.done = true
        save.chapter = 0
        persist()
        mode = 'loop'
        init(0)
      } else init(C + 1)
    }
  }
}
function start() {
  if (mode != 'menu') return
  if (!audio) {
    audio = new AudioContext()
    master = audio.createGain()
    master.connect(audio.destination)
    bindSound()
  }
  audio.resume()
  volume()
  air(1, 980, 0.55)
  mode = 'out'
  clock = 0
  menu.style.opacity = 0
}
play.onclick = start
art.onclick = start
$('gear').onclick = pause
$('sound').onclick = () => {
  $('vol').value = +$('vol').value ? 0 : 65
  $('vol').oninput()
}
$('back').onclick = () => panel.close()
$('restart').onclick = () => {
  $('confirm').hidden = false
  $('restart').hidden = true
}
function down() {
  if (mode !== 'game' || panel.open || album.open || fade) return
  if (!held) selectObject()
  held = $('toggle').checked ? !held : true
}
function up() {
  if (!$('toggle').checked) held = false
  previous = null
}
veil.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return
  veil.setPointerCapture(e.pointerId)
  pointer = { x: e.clientX, y: e.clientY }
  down()
}
veil.onpointermove = (e) => {
  if (pointer && e.isPrimary) {
    pointerSpeed = Math.min(
      2.1,
      pointerSpeed + Math.hypot(pointer.x - e.clientX, pointer.y - e.clientY) / 115,
    )
    pointer = { x: e.clientX, y: e.clientY }
  }
}
window.onpointerup = (e) => {
  if (e.isPrimary) {
    up()
    pointer = null
  }
}
window.onpointercancel = () => {
  held = false
  pointer = null
}
onkeydown = (e) => {
  if (e.repeat) return
  if (album.open) {
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') browse(e.code === 'ArrowLeft' ? -1 : 1)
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
    if (mode === 'menu' && document.activeElement.tagName === 'BUTTON' && e.code === 'Enter') return
    e.preventDefault()
    mode === 'menu' ? start() : down()
  }
}
onkeyup = (e) => {
  keys[e.code] = false
  if (e.code === 'Space' || e.code === 'Enter') up()
}
onblur = () => {
  keys = {}
  held = false
  pointer = null
}
document.onvisibilitychange = () => {
  if (document.hidden && mode === 'game') pause()
}
let buttonA = false,
  buttonStart = false
function poll() {
  let pad
  try {
    pad = navigator.getGamepads?.()?.[0]
  } catch {
    return
  }
  if (!pad) {
    axis = [0, 0]
    return
  }
  axis = [0, 1].map((i) => (Math.abs(pad.axes[i]) > 0.2 ? pad.axes[i] : 0))
  let press = pad.buttons[0]?.pressed,
    esc = pad.buttons[9]?.pressed
  if (esc && !buttonStart) {
    if (album.open) album.close()
    else if (panel.open) panel.close()
    else pause()
  }
  if (press && !buttonA) {
    if (album.open) browse(1)
    else if (panel.open) panel.close()
    else if (mode === 'menu') start()
    else down()
  }
  if (!press && buttonA) up()
  buttonA = press
  buttonStart = esc
}
// Update at most 50 ms per simulation tick, even on slow graphics devices.
function frame(now) {
  requestAnimationFrame(frame)
  let elapsed = Math.max(0.001, (now - old) / 1000)
  old = now
  poll()
  menuControls()
  dt = Math.min(0.33, elapsed)
  if (mode === 'game' && !panel.open && !album.open && !document.hidden) {
    lag = Math.max(0, lag + (elapsed > 0.088 ? 1 : -0.3))
    if (lag > 8 && factor === 1) {
      factor = low ? 0.6 : 0.79
      R.setPixelRatio(factor * Math.min(devicePixelRatio, 1.65, (low ? 1024 : 1920) / W))
      lag = 0
    }
  }
  if (panel.open || album.open || document.hidden) return
  time += dt
  clock += dt
  if (mode === 'menu' || mode === 'out') {
    candle()
    if (mode === 'out' && clock > 1.45) {
      menu.hidden = true
      mode = 'game'
      init(save.chapter)
    }
  } else if (mode === 'loop') {
    t += dt
    render()
    if (t > 6.57) {
      mode = 'menu'
      title()
    }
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
volume()
title()
requestAnimationFrame(frame)
