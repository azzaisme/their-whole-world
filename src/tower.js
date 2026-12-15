// Rigid bodies exist only between the child's push and the last block settling.
// The character animation uses about 1.11 world units per metre.
import { Body, Box, Vec3, World } from 'cannon-es'

export function topple(blocks, impact) {
  const world = new World({ gravity: new Vec3(0, -10.9, 0), allowSleep: true })
  world.solver.iterations = 16
  world.defaultContactMaterial.friction = .34
  world.defaultContactMaterial.restitution = .16
  const floor = new Body({
    mass: 0, shape: new Box(new Vec3(4, .1, 4)), position: new Vec3(0, -.07, 0),
  })
  world.addBody(floor)
  const bodies = blocks.map((mesh, i) => {
    const {x, y, z} = mesh.position
    const body = new Body({
      mass: 1, shape: new Box(new Vec3(.19, .19, .19)), position: new Vec3(x, y, z),
      sleepSpeedLimit: .08, sleepTimeLimit: .32,
    })
    body.quaternion.copy(mesh.quaternion)
    let last = -1
    body.addEventListener('collide', e => {
      const speed = Math.abs(e.contact.getImpactVelocityAlongNormal())
      if (e.body === floor && speed > .45 && world.time - last > .14) {
        last = world.time
        impact(i, speed)
      }
    })
    world.addBody(body)
    return body
  })
  // The palm strikes the side below centre. Only the top block receives
  // an impulse. Friction and collisions carry the force through the stack.
  // Follow the hand's sweep across the rug. A diagonal shove straight
  // away from the camera would hide the topple behind the bottom block.
  bodies[2].applyImpulse(new Vec3(-1.5, 0, -3.2), new Vec3(.175, -.1, 0))
  const hz = 120
  let ticks = 0
  return seconds => {
    const end = Math.floor(seconds * hz + 1e-7)
    while (ticks < end && (!ticks || world.hasActiveBodies)) {
      world.step(1 / hz)
      ticks++
    }
    bodies.forEach((b, i) => {
      blocks[i].position.copy(b.position)
      blocks[i].quaternion.copy(b.quaternion)
    })
    return ticks > 0 && !world.hasActiveBodies
  }
}
