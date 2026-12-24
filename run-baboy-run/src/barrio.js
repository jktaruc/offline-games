import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { groundMap, width, depth } from './ground.js'
export function barrio(world) {
  const scene = new T.Group()
  const mix = T.MathUtils.lerp
  function rng(seed) {
    return () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 4294967296
    }
  }
  const R = rng(42)
  const mat = (c, rough = 0.78) =>
    new T.MeshStandardMaterial({ color: c, roughness: rough })
  const wood = mat(0x946835),
    bamboo = mat(0xd8ae63),
    bambooNode = mat(0x8f682f),
    leaf = mat(0x446f3b),
    leaf2 = mat(0x75914c),
    grass = mat(0x81ac4b),
    black = mat(0x2e2924)
  const sph = new T.SphereGeometry(1, 9, 6),
    cyl = new T.CylinderGeometry(1, 1, 1, 10),
    boxgeo = new T.BoxGeometry(1, 1, 1),
    cone = new T.ConeGeometry(1, 1, 10)
  function mesh(g, m, parent, x, y, z, sx = 1, sy = 1, sz = 1, shadow = true) {
    const o = new T.Mesh(g, m)
    o.position.set(x, y, z)
    o.scale.set(sx, sy, sz)
    o.castShadow = shadow
    o.receiveShadow = true
    parent.add(o)
    return o
  }
  const sphere = (p, m, x, y, z, a, b, c, sh = true) =>
    mesh(sph, m, p, x, y, z, a, b, c, sh)
  const box = (p, m, x, y, z, a, b, c, sh = true) =>
    mesh(boxgeo, m, p, x, y, z, a, b, c, sh)
  const cylinder = (p, m, x, y, z, r, h, sh = true) =>
    mesh(cyl, m, p, x, y, z, r, h, r, sh)
  function group(p, x = 0, y = 0, z = 0) {
    const g = new T.Group()
    g.position.set(x, y, z)
    p.add(g)
    return g
  }
  function rod(p, m, a, b, r = 0.045, sh = true) {
    const va = new T.Vector3(...a),
      vb = new T.Vector3(...b),
      d = vb.clone().sub(va)
    const s = cylinder(
      p,
      m,
      ...va.clone().add(vb).multiplyScalar(0.5).toArray(),
      r,
      d.length(),
      sh,
    )
    s.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())
    return s
  }
  function plane(p, m, x, y, z, w, h) {
    const o = mesh(new T.PlaneGeometry(w, h), m, p, x, y, z, 1, 1, 1, false)
    o.rotation.x = -Math.PI / 2
    return o
  }
  const map = new T.CanvasTexture(groundMap())
  const roughnessMap = new T.CanvasTexture(groundMap(true))
  map.colorSpace = T.SRGBColorSpace
  map.minFilter = roughnessMap.minFilter = T.LinearMipmapLinearFilter
  const dirtMat = new T.MeshStandardMaterial({
    map,
    roughnessMap,
    color: 0xffefd8,
  })
  plane(scene, grass, 0, -0.09, 0, 100, 100)
  plane(scene, dirtMat, 0, 0, 0, width, depth)
  // Bamboo enclosure. A gate is suggested at the back for the victory scene.
  function pole(x, z, h = 1.38) {
    cylinder(scene, bamboo, x, h / 2, z, 0.095, h)
    for (let y = 0.3; y < h; y += 0.36)
      cylinder(scene, bambooNode, x, y, z, 0.106, 0.028)
    sphere(scene, bamboo, x, h, z, 0.1, 0.055, 0.1)
  }
  for (let x = -6; x <= 6.01; x += 1.2) {
    pole(x, -9.08)
    pole(x, 9.08, 0.78)
    if (x < 5.9) {
      for (const y of [0.38, 0.9]) {
        rod(scene, bamboo, [x, y, -9.08], [x + 1.2, y, -9.08], 0.052)
      }
      rod(scene, bamboo, [x, 0.38, 9.08], [x + 1.2, 0.38, 9.08], 0.045)
    }
  }
  for (let z = -8.0; z <= 8.01; z += 1.15) {
    for (const x of [-6.15, 6.15]) {
      pole(x, z)
      if (z < 7.9)
        for (const y of [0.4, 1.0])
          rod(scene, bamboo, [x, y, z], [x, y, z + 1.15], 0.05)
    }
  }
  const flagColors = [
    0xffbd1f, 0xe82d35, 0x008cd0, 0xff6340, 0xfff5be, 0x16af93,
  ].map(
    (x) =>
      new T.MeshStandardMaterial({
        color: x,
        side: T.DoubleSide,
        roughness: 0.8,
      }),
  )
  function bunting(a, b, num) {
    const sag = 0.48
    const point = (t) => [
      mix(a[0], b[0], t),
      mix(a[1], b[1], t) - Math.sin(t * Math.PI) * sag,
      mix(a[2], b[2], t),
    ]
    for (let i = 0; i < num; i++) {
      const t = i / num,
        t2 = (i + 1) / num,
        p = point(t),
        q = point(t2)
      rod(scene, black, p, q, 0.014, false)
      const p1 = point(t + 0.14 / num),
        p2 = point(t + 0.82 / num),
        v = new Float32Array([
          ...p1,
          ...p2,
          (p1[0] + p2[0]) / 2,
          (p1[1] + p2[1]) / 2 - 0.51,
          (p1[2] + p2[2]) / 2,
        ])
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.BufferAttribute(v, 3))
      g.computeVertexNormals()
      mesh(g, flagColors[i % flagColors.length], scene, 0, 0, 0, 1, 1, 1, false)
    }
  }
  for (const [x, z] of [
    [-6.5, -9.6],
    [6.5, -9.6],
    [-6.5, 4],
    [6.5, 4],
  ])
    cylinder(scene, wood, x, 2, z, 0.08, 4)
  bunting([-6.5, 3.85, -9.6], [6.5, 3.85, -9.6], 18)
  bunting([-6.5, 3.85, -9.6], [-6.5, 3.45, 4], 18)
  bunting([6.5, 3.85, -9.6], [6.5, 3.45, 4], 18)
  function nipaHut(x, z, rot = 0) {
    const g = group(scene, x, 0, z)
    g.rotation.y = rot
    const plaster = mat(0xc4a373),
      roof = mat(0x795c35)
    box(g, wood, 0, 0.35, 0, 3, 0.2, 2.4)
    box(g, plaster, 0, 1.26, 0, 2.9, 1.65, 2.25)
    box(g, black, 0, 0.98, 1.14, 0.69, 1.14, 0.035)
    box(g, wood, -0.88, 1.45, 1.15, 0.65, 0.66, 0.08)
    box(g, wood, 0.88, 1.45, 1.15, 0.65, 0.66, 0.08)
    for (let s of [-1, 1]) {
      const o = box(g, roof, s * 0.79, 2.28, 0, 1.85, 0.12, 2.8)
      o.rotation.z = -s * 0.62
      for (let i = 0; i < 14; i++) {
        let z = -1.35 + i * 0.2
        const a = rod(
          g,
          bambooNode,
          [s * 0.05, 2.83, z],
          [s * 1.62, 1.69, z],
          0.037,
          false,
        )
      }
    }
    cylinder(g, wood, -1.32, 0.18, -0.9, 0.09, 0.36)
    cylinder(g, wood, 1.32, 0.18, 0.9, 0.09, 0.36)
  }
  nipaHut(-4.9, -13.2, 0.1)
  nipaHut(4.9, -13.4, -0.12)
  nipaHut(10, -1, -1.57)
  function stall(x, z, col) {
    const g = group(scene, x, 0, z)
    const m = mat(col)
    box(g, wood, 0, 0.75, 0, 2.3, 0.16, 1.15)
    box(g, mat(0x8c6b46), 0, 0.35, 0, 2.1, 0.64, 1)
    for (let a of [-1, 1])
      for (let b of [-1, 1])
        rod(g, wood, [a * 1.1, 0.6, b * 0.54], [a * 1.1, 2.2, b * 0.54], 0.049)
    box(g, m, 0, 2.18, 0, 2.7, 0.12, 1.45)
    for (let i = 0; i < 8; i++)
      box(
        g,
        flagColors[i % 2],
        -1.18 + i * 0.34,
        2.03,
        0.72,
        0.32,
        0.19,
        0.05,
        false,
      )
    for (let i = 0; i < 4; i++) {
      cylinder(g, mat(0xd8a14b), -0.8 + i * 0.5, 0.93, -0.1, 0.12, 0.25)
      sphere(g, mat(0xf5d991), -0.8 + i * 0.5, 1.07, -0.1, 0.12, 0.05, 0.12)
    }
  }
  stall(-9, -4, 0xc8513c)
  stall(8.9, -5, 0x387d79)
  // Fine ground debris and grass around the ring.
  for (let i = 0; i < 130; i++) {
    const x = (R() - 0.5) * 26,
      z = (R() - 0.5) * 31
    if (Math.abs(x) < 6.45 && Math.abs(z) < 9.5) continue
    const g = group(scene, x, 0, z)
    for (let j = 0; j < 3; j++) {
      const o = mesh(
        cone,
        j % 2 ? leaf2 : leaf,
        g,
        (R() - 0.5) * 0.18,
        0.15,
        (R() - 0.5) * 0.18,
        0.052,
        0.29,
        0.052,
        false,
      )
      o.rotation.z = (R() - 0.5) * 0.8
    }
  }
  for (let i = 0; i < 16; i++) {
    const x = i < 6 ? i * 4 - 10 : (i % 2 ? 1 : -1) * (9 + R() * 4),
      z = i < 6 ? -15 + R() * 2 : -9 + (i - 6) * 2.2
    const height = 3 + R() * 3
    const tree = group(scene, x, 0, z)
    for (let j = 0; j < 10; j++) {
      const y = j * 0.1
      rod(
        tree,
        bambooNode,
        [y * y, height * y, 0],
        [(y + 0.1) ** 2, height * (y + 0.1), 0],
        0.16 - y * 0.07,
      )
    }
    for (let j = 0; j < 11; j++) {
      const a = j * 2.4,
        len = 1.6 + R() * 1.4
      const verts = [],
        idx = []
      for (let k = 0; k <= 10; k++) {
        const t = k / 10,
          d = t * len,
          w = Math.sin(t * Math.PI) * (i % 3 ? 0.29 : 0.53)
        for (const s of [-1, 0, 1])
          verts.push(
            1 + d * Math.cos(a) - w * s * Math.sin(a),
            height +
              Math.sin(t * Math.PI) * 0.6 -
              t * t * (j % 3) * 0.61 -
              Math.abs(s) * w * 0.52,
            d * Math.sin(a) + w * s * Math.cos(a),
          )
        if (k)
          for (let n = k * 3; n < k * 3 + 2; n++)
            idx.push(n - 3, n, n + 1, n - 3, n + 1, n - 2)
      }
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
      g.setIndex(idx)
      g.computeVertexNormals()
      mesh(g, j % 2 ? leaf : leaf2, tree, 0, 0, 0)
    }
    for (let n = 0; n < 4; n++)
      sphere(
        tree,
        wood,
        1 + Math.sin(n * 2) * 0.21,
        height - 0.22,
        Math.cos(n * 2) * 0.21,
        0.16,
        0.2,
        0.14,
      )
  }
  for (const s of [-1, 1]) {
    const g = group(scene, s * 8, 0, 4)
    cylinder(g, flagColors[4], 0, 0.76, 0, 0.68, 0.09)
    cylinder(g, wood, 0, 0.38, 0, 0.09, 0.76)
    for (const z of [-1, 1]) {
      const chair = group(g, 0, 0, z)
      const red = flagColors[1]
      box(chair, red, 0, 0.46, 0, 0.49, 0.065, 0.48)
      box(chair, red, 0, 0.84, 0.22 * z, 0.48, 0.18, 0.055)
      for (const x of [-0.2, 0.2]) {
        box(chair, red, x, 0.63, 0.22 * z, 0.058, 0.35, 0.053)
        for (const q of [-0.19, 0.19])
          box(chair, red, x, 0.21, q, 0.055, 0.48, 0.055)
      }
    }
  }
  function sign(text, x, y, z, w, bg) {
    const c = document.createElement('canvas')
    c.width = 768
    c.height = 144
    const ctx = c.getContext('2d')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 768, 144)
    ctx.fillStyle = '#fff5c8'
    ctx.textAlign = 'center'
    ctx.font = 'bold 76px sans-serif'
    ctx.fillText(text, 384, 101, 735)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    const o = new T.Mesh(
      new T.PlaneGeometry(w, (w * 144) / 768),
      new T.MeshBasicMaterial({ map }),
    )
    o.position.set(x, y, z)
    world.add(o)
  }
  sign('★  PISTA SA NAYON  ★', 0, 2.73, -9.65, 5.6, '#d33724')
  for (const x of [-2.78, 2.78])
    cylinder(scene, wood, x, 1.65, -9.7, 0.066, 3.3)
  sign('HALO-HALO', -9, 1.69, -3.22, 2.21, '#b2294d')
  sign('IHAW-IHAW', 8.9, 1.69, -4.22, 2.21, '#125347')
  // Bake static colours and transforms, preserving the mapped arena.
  scene.updateMatrixWorld(true)
  const items = []
  scene.traverse((o) => {
    if (!o.isMesh) return
    const m = o.material
    if (m.map || m.transparent) {
      const copy = o.clone()
      copy.applyMatrix4(o.parent.matrixWorld)
      world.add(copy)
      return
    }
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    g.applyMatrix4(o.matrixWorld)
    g.deleteAttribute('uv')
    const colors = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) m.color.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    items.push(g)
  })
  {
    const o = new T.Mesh(
      mergeGeometries(items),
      new T.MeshStandardMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        roughness: 0.9,
      }),
    )
    o.receiveShadow = true
    world.add(o)
  }
  const props = []
  for (let i = 0; i < 3; i++) {
    const p = group(world)
    const bucket = new T.Mesh(
      new T.CylinderGeometry(0.223, 0.17, 0.42, 14, 1, true),
      new T.MeshStandardMaterial({ side: T.DoubleSide, color: 0x267891 }),
    )
    p.add(bucket)
    const rim = new T.Mesh(
      new T.TorusGeometry(0.222, 0.018, 5, 20),
      flagColors[4],
    )
    rim.position.y = 0.21
    rim.rotation.x = 1.57
    p.add(rim)
    cylinder(p, black, 0, -0.19, 0, 0.17, 0.023)
    props.push(p)
  }
  return props
}
