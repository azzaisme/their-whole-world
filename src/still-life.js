// Render the still life once. The game overlays a living flame on its wick.
window.bakeTitle = () => {
  seed = 60
  C = 0
  world.clear()
  world.background = new T.Color(0x18142a)
  const W = 2160,
    H = 1440
  R.setPixelRatio(1)
  R.setSize(W, H)
  cam.left = -9.45
  cam.right = 4.05
  cam.top = 5.45
  cam.bottom = -3.55
  cam.position.set(0, 6.1, 24)
  cam.lookAt(0, 0, 0)
  cam.updateProjectionMatrix()
  world.add(new T.HemisphereLight(0xffcbbe, 0x957999, 0.51))
  add(world, new T.PointLight(0xffac4f, 12.21, 8), -0.12, 2.92, 1.016)
  add(world, new T.PointLight(0xffb257, 6.8, 7), 0.21, 2.62, -0.97)
  add(world, new T.DirectionalLight(0x89aaff, 1.27), 3, 3, -6)
  boards(-2, 0, 19, 10)
  const gold = 0xaf6627,
    rim = 0xf3ac50
  shade(0, 0, 5.86, 5.46, 0.99)
  shade(0, 0, 4.82, 4.43, 0.96)
  shade(-1.32, -0.6, 6.2, 4.3, 0.81)
  function lathe(profile, mat, x = 0, z = 0) {
    let geo = new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      96,
    )
    return add(world, new T.Mesh(geo, mat), x, 0, z)
  }
  function brass(c) {
    return new T.MeshStandardMaterial({ color: c, roughness: 0.27, metalness: 0.39, side: T.DoubleSide })
  }
  function band(y, r, width, color) {
    let o = add(world, new T.Mesh(new T.TorusGeometry(r, width, 10, 96), brass(color)), 0, y, 0)
    o.rotation.x = pi / 2
  }
  lathe(
    [
      [0, 0.06],
      [0.92, 0.06],
      [1.04, 0.117],
      [0.94, 0.16],
      [1.32, 0.19],
      [1.495, 0.248],
      [1.58, 0.35],
      [1.525, 0.34],
      [1.42, 0.297],
      [1.2, 0.266],
      [0, 0.266],
    ],
    brass(gold),
  )
  band(0.346, 1.57, 0.031, rim)
  band(0.115, 1.022, 0.024, gold)
  band(0.291, 0.882, 0.053, rim)
  lathe(
    [
      [0.68, 0.28],
      [0.82, 0.28],
      [0.77, 0.355],
      [0.818, 0.406],
      [0.863, 0.431],
      [0.755, 0.424],
    ],
    brass(gold),
  )
  band(0.428, 0.839, 0.026, rim)
  let handle = add(
    world,
    new T.Mesh(new T.TorusGeometry(0.404, 0.064, 12, 70), brass(gold)),
    1.595,
    0.711,
    -0.146,
  )
  handle.rotation.y = -0.192
  for (let i = 0; i < 63; i++)
    ball(sin(i * 0.1) * 1.448, 0.3, cos(i * 0.1) * 1.448, 0.027, 0.025, 0.027, rim)
  let wax = new T.MeshLambertMaterial({ color: 0xffcc87, side: T.DoubleSide, vertexColors: true })
  let body = lathe(
    [
      [0, 0.357],
      [0.727, 0.357],
      [0.744, 0.455],
      [0.736, 1.02],
      [0.744, 1.8],
      [0.747, 2.19],
      [0.729, 2.29],
      [0.647, 2.277],
      [0.568, 2.171],
      [0.46, 2.119],
      [0, 2.108],
    ],
    wax,
  )
  let pos = body.geometry.attributes.position,
    cols = []
  for (let i = 0; i < pos.count; i++) {
    let a = Math.atan2(pos.getX(i), pos.getZ(i)),
      y = pos.getY(i),
      r = Math.hypot(pos.getX(i), pos.getZ(i)),
      v = 0.11 * sin(a * 4) + 0.048 * cos(a * 9)
    let k = cl((y - 1.89) * 3.28) * cl(r * 1.6)
    pos.setY(i, y + k * v)
    let color = new T.Color(0xa95b37).lerp(new T.Color(0xfff3ca), cl((y - 0.41) / 1.78))
    cols.push(color.r, color.g, color.b)
  }
  body.geometry.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
  body.geometry.computeVertexNormals()
  for (let i = 0; i < 28; i++) {
    let a = (i * 2 * pi) / 28,
      h = 2.204 + 0.11 * sin(a * 4) + 0.046 * cos(a * 9),
      l = i % 5 === 0 ? 0.526 + random() * 0.26 : 0.122 + random() * 0.19
    let r = 0.039 + random() * 0.041,
      x = 0.729 * sin(a),
      z = 0.729 * cos(a)
    ball(x, h - l * 0.5, z, r, l * 0.5 + 0.047, r * 0.71, 0xffcf83)
  }
  glowMat(cyl(0, 2.139, 0, 0.47, 0.051, rim), 0xffc364)
  rod(world, [0, 2.14, 0], [-0.028, 2.371, 0], 0.023, 0x3a211d)
  glowMat(ball(-0.028, 2.374, 0, 0.022, 0.026, 0.022, rust), 0xff6c31)
  shine(0, 2.49, 0.255, 2.56, 0.84)
  // Books, bear and a little wooden train behind the candle.
  for (let i = 0; i < 3; i++) {
    let g = group(2.75, 0.19 + i * 0.355, -1.565)
    g.rotation.y = -0.12 + i * 0.137
    let cover = [0x694248, 0x394b56, 0x98513a][i]
    for (let j of [-1, 1]) box(0, j * 0.154, 0, 2.39, 0.062, 1.663, cover, g)
    box(0, 0, 0, 2.289, 0.264, 1.54, linen, g)
    box(-1.116, 0, 0, 0.189, 0.368, 1.641, cover, g)
  }
  bear(2.764, 1.097, -1.513, 2.76, -0.51)
  train(-3.512, -0.862)
  for (let i = 0; i < 3; i++) {
    let x = -2.65 + i * 0.062,
      z = 0.128,
      y = 0.272 + i * 0.536
    let block = group(x, y, z)
    block.rotation.y = 0.18 + i * 0.367
    box(0, 0, 0, 0.544, 0.541, 0.54, [green, timber, rust][i], block, 0.049)
    box(0, 0, 0.267, 0.407, 0.407, 0.023, 0xefba74, block)
    ball(0, 0, 0.286, 0.119, 0.12, 0.014, [green, timber, rust][i], block)
  }
  shade(-2.65, 0.16, 1.59, 1.37)
  for (let j = 0; j < 4; j++) {
    let g = group(j % 2 === 0 ? -2.38 : 2.75, 0.059, 1.586 + j * 0.18)
    g.rotation.y = j % 2 === 0 ? -0.311 + j * 0.094 : pi + 0.29
    let last = [0, 0, 0]
    for (let i = 1; i <= 13; i++) {
      let x = i * 0.162,
        z = sin(i * 0.21) * 0.16
      rod(g, last, [x, 0.021, z], 0.013, 0xa57835)
      last = [x, 0.021, z]
      let d = i % 2 ? 1 : -1
      let leaf = ball(
        x,
        0.073,
        z + d * 0.167,
        0.266,
        0.032,
        0.104,
        [0x9c873f, 0x8f4832, 0xb37533][j % 3],
        g,
      )
      leaf.rotation.y = -d * 0.632
      leaf.rotation.x = 0.28
      if (i % 3 === 1) ball(x, 0.127, z, 0.053, 0.066, 0.058, 0xcb4822, g)
    }
  }
  // Moonlight through the nursery window.
  let night = paint(960, 850, (c, w, h) => {
    c.fillStyle = '#181729'
    c.fillRect(0, 0, w, h)
    lightwash(c, 703, 460, 694, 639, '#736ea1', '#394267', '#161831')
    for (let i = 0; i < 301; i++) {
      let x = random() * w,
        y = random() * h,
        r = 0.33 + random() * 2.21
      oval(c, x, y, r, r, '#fff3df')
      lightwash(c, x, y, r * 5, r * 5, '#ffe9c4aa', '#ffd97200')
    }
    for (let i = 0; i < 63; i++) {
      let x = random() * w,
        y = h - 30 - random() * 149
      oval(c, x, y, 67, 132, '#1a1b36')
    }
    noise(c, w, h, 9)
  })
  surface(world, 1.66, 2.29, -4.441, 8.22, 7.21, night)
  for (let i of [-2.39, 0.994, 3.982]) box(i, 2.29, -4.372, 0.145, 7.34, 0.156, 0x33283e)
  box(1.66, 2.106, -4.32, 8.401, 0.152, 0.201, 0x35283b)
  box(1.66, 0.329, -4.203, 8.404, 0.254, 0.439, walnut)
  film()
  let wick = new V(-0.028, 2.374, 0).project(cam)
  const plate = document.createElement('canvas')
  plate.width = W
  plate.height = H
  let g = plate.getContext('2d')
  g.drawImage(R.domElement, 0, 0)
  let d = g.createLinearGradient(110, 0, W, 0)
  d.addColorStop(0, '#101328f5')
  d.addColorStop(0.296, '#131429d9')
  d.addColorStop(0.46, '#19172b97')
  d.addColorStop(0.662, '#25182a03')
  d.addColorStop(0.94, '#13132930')
  d.addColorStop(1, '#14132966')
  g.fillStyle = d
  g.fillRect(0, 0, W, H)
  lightwash(g, 1512, 508, 858, 741, '#ffc25847', '#ff8e332c', '#ffaf3b00')
  noise(g, W, H, 7)
  return [plate.toDataURL('image/webp', 0.94), [((wick.x + 1) * W) / 2, ((1 - wick.y) * H) / 2]]
}
