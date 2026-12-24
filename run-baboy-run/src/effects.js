import * as T from 'three'
export function effects(scene) {
  const rand = (a, b) => a + Math.random() * (b - a)
  const mat = (color) => new T.MeshStandardMaterial({ color })
  const geometry = new T.IcosahedronGeometry(1, 0)
  function sphere(scene, m) {
    const o = new T.Mesh(geometry, m)
    scene.add(o)
    return o
  }
  const halo = new T.Mesh(
    new T.RingGeometry(0.55, 0.65, 40),
    new T.MeshBasicMaterial({
      color: 0xffe894,
      transparent: true,
      opacity: 0.7,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  halo.rotation.x = -Math.PI / 2
  halo.position.y = 0.026
  scene.add(halo)
  const ringMaterial = new T.MeshBasicMaterial({
    color: 0xffae45,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  })
  function indicator() {
    const o = new T.Mesh(
      new T.RingGeometry(0.65, 0.78, 36),
      ringMaterial.clone(),
    )
    o.rotation.x = -Math.PI / 2
    o.position.y = 0.029
    scene.add(o)
    o.visible = false
    return o
  }
  const particleMat = mat(0x8c633c)
  const dustMat = mat(0xcc935c)
  const particles = []
  for (let i = 0; i < 45; i++) {
    const o = sphere(scene, particleMat, 0, -5, 0, 0.07, 0.07, 0.07, false)
    o.visible = false
    particles.push({ o, life: 0, vx: 0, vy: 0, vz: 0 })
  }
  function splat(x, z, num = 7) {
    for (let i = 0; i < num; i++) {
      const p = particles.find((p) => p.life <= 0)
      if (!p) break
      p.o.material = particleMat
      p.life = rand(0.25, 0.65)
      p.o.visible = true
      p.o.position.set(x, 0.16, z)
      p.vx = rand(-2, 2)
      p.vz = rand(-2, 2)
      p.vy = rand(1, 3)
      p.o.scale.setScalar(rand(0.045, 0.09))
    }
  }
  function kickUp(pig, wet) {
    const x = Math.sin(pig.yaw),
      z = Math.cos(pig.yaw)
    for (let i = 0; i < (wet ? 5 : 3); i++) {
      const p = particles.find((o) => o.life <= 0)
      if (!p) return
      const lateral = (i % 2 ? 1 : -1) * 0.135
      p.o.material = wet ? particleMat : dustMat
      p.o.position.set(
        pig.x - x * 0.45 + z * lateral,
        0.062,
        pig.z - z * 0.45 - x * lateral,
      )
      p.o.scale.setScalar(rand(0.02, 0.055))
      p.life = wet ? 0.38 : 0.24
      p.vx = -x * rand(1, 2.4) + z * lateral * 4
      p.vz = -z * rand(1, 2.4) - x * lateral * 4
      p.vy = rand(0.7, wet ? 2.3 : 1.35)
      p.o.visible = true
    }
  }
  function particleTick(dt) {
    for (const p of particles) {
      if (p.life <= 0) continue
      p.life -= dt
      p.o.position.x += p.vx * dt
      p.o.position.z += p.vz * dt
      p.o.position.y += p.vy * dt
      p.vy -= 9.8 * dt
      if (p.life <= 0 || p.o.position.y < 0) {
        p.life = 0
        p.o.visible = false
      }
    }
  }
  const prints = new T.InstancedMesh(
    new T.CircleGeometry(1, 7),
    new T.MeshBasicMaterial({
      color: 0x4d2a1c,
      opacity: 0.55,
      transparent: true,
      depthWrite: false,
    }),
    96,
  )
  prints.count = 0
  prints.frustumCulled = false
  scene.add(prints)
  let index = 0
  const stamp = new T.Object3D()
  function print(c, pig) {
    const s = Math.sin(c.phase) > 0 ? 1 : -1
    stamp.rotation.set(-Math.PI / 2, c.yaw, 0, 'YXZ')
    stamp.scale.set(pig ? 0.045 : 0.077, pig ? 0.073 : 0.136, 1)
    for (const sign of pig ? [-1, 1] : [0]) {
      const shift = s * 0.132 + sign * 0.041
      stamp.position.set(
        c.x + shift * Math.cos(c.yaw),
        0.021,
        c.z - shift * Math.sin(c.yaw),
      )
      stamp.updateMatrix()
      prints.setMatrixAt(index, stamp.matrix)
      index = (index + 1) % 96
      prints.count = Math.min(96, prints.count + 1)
    }
    prints.instanceMatrix.needsUpdate = true
  }
  return {
    splat,
    kickUp,
    particleTick,
    halo,
    indicator,
    print,
    clear() {
      index = prints.count = 0
      particleTick(2)
    },
  }
}
