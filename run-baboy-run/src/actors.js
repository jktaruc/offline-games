import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { divePose, flight, ease } from './dive.js'
import { dt } from './physics.js'
import { gait } from './gait.js'
import { clamp, angle } from './pursuit.js'
const { lerp, smoothstep } = T.MathUtils
const vec = new T.Vector3(),
  parent = new T.Quaternion(),
  rotation = new T.Quaternion(),
  pose = new T.Quaternion()
const euler = new T.Euler()
export async function loadCast() {
  const loader = new GLTFLoader()
  return Promise.all(
    [
      'biik',
      'runner0',
      'runner1',
      'runner2',
      'runner3',
      'runner0low',
      'runner1low',
      'runner2low',
      'runner3low',
    ].map(
      async (name) =>
        (await loader.loadAsync('./assets/' + name + '.glb')).scene,
    ),
  )
}
export function rig(scene, source) {
  const root = clone(source),
    bones = {},
    dirt = { value: 0 }
  root.traverse((o) => {
    if (o.isBone) bones[o.name] = o
    if (!o.isMesh) return
    o.castShadow = true
    o.frustumCulled = false
    o.material = o.material.clone()
    o.material.onBeforeCompile = (shader) => {
      shader.uniforms.dirt = dirt
      shader.vertexShader =
        'varying vec3 rest;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n rest=position;',
        )
      shader.fragmentShader =
        'varying vec3 rest; uniform float dirt;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
       float spots=sin(rest.x*43.+rest.z*13.)*cos(rest.y*53.+rest.x*7.)+sin(rest.z*27.+rest.y*18.);
       float amount=smoothstep(.0,.13,dirt*.72-rest.y*.91+spots*.115-.08);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.158,.061,.024),amount*min(1.,dirt*6.));`,
        )
    }
  })
  scene.add(root)
  return {
    root,
    material: root.getObjectByProperty('isSkinnedMesh', true).material,
    b: bones,
    dirt,
    animate: bones.spine ? gait(bones) : null,
  }
}
export function place(r, c, t) {
  r.root.position.set(lerp(c.oldX, c.x, t), 0, lerp(c.oldZ, c.z, t))
  r.root.rotation.y = c.oldYaw + angle(c.oldYaw, c.yaw) * t
  r.dirt.value = c.dirt
}
function bend(b, x, y = 0, z = 0, k = 1) {
  pose.setFromEuler(euler.set(x, y, z))
  b.quaternion.slerp(pose, k)
}
const launch = {}
function dive(b, c, t) {
  const gripping = c.state === 'grip'
  const airborne = c.state === 'dive' || gripping
  const k = gripping
    ? 1 - ease((2.6 - c.timer) / 0.13)
    : airborne
      ? 1
      : ease(1 - c.timer / (c.windup ?? 0.5))
  const remaining = gripping ? c.grabTimer : c.timer
  divePose(
    launch,
    airborne ? flight - remaining - (1 - t) * dt : 0,
    c.lead ?? 1,
  )
  b.pelvis.position.y = lerp(b.pelvis.position.y, launch.height, k)
  for (const name in launch) if (b[name]) bend(b[name], launch[name], 0, 0, k)
}

function standUp(b, progress) {
  // Push off on the forearms, tuck one knee forward, then extend the legs.
  const tuck = smoothstep(progress, 0.28, 0.67)
  const stand = smoothstep(progress, 0.6, 1)
  const low = 1 - stand
  // The planted foot describes an arc as the knee straightens.
  b.pelvis.position.y =
    lerp(0.51 + 0.095 * tuck, 0.926, stand) + 0.082 * Math.sin(Math.PI * stand)
  bend(b.pelvis, (1.01 - 0.85 * tuck) * low)
  bend(b.chest, (0.19 + 0.36 * tuck) * low)
  bend(b.head, -0.42 * low)
  for (const s of [-1, 1]) {
    bend(b['thigh' + s], (-1.03 - s * 0.28 * tuck) * low)
    bend(b['shin' + s], (1.54 + 0.28 * tuck) * low)
    bend(b['foot' + s], (0.13 - 0.85 * tuck) * low)
    bend(b['arm' + s], (-0.96 + 0.18 * tuck) * low, 0, s * 0.18 * low)
    bend(b['fore' + s], (-0.51 - 0.53 * tuck) * low)
  }
}
export function runner(r, c, t, p) {
  const { root, b } = r
  place(r, c, t)
  const falling = c.doll
  const rise = c.state === 'rise' ? 1 - c.timer / 0.88 : 0
  const strength = falling
    ? (1 - smoothstep(rise, 0, 0.41)) *
      (falling.diving || rise ? 1 : smoothstep(falling.age, 0, 0.12))
    : 0
  const holding = c.state === 'grip'
  const reach = holding ? 1 : 0
  const stride = Math.sin(c.phase)
  const speed = falling ? falling.entrySpeed : Math.hypot(c.vx, c.vz)
  const power = Math.min(1, speed / 3) * (1 - reach)
  const crouch = holding ? 0.266 : 0
  const stumble = c.state === 'stumble'
  const recoil = Math.sin((Math.PI * c.recoil) / 0.24)
  b.pelvis.position.y = 0.926 - 0.045 * power * Math.abs(stride) - crouch
  bend(b.pelvis, 0)
  bend(
    b.chest,
    stumble ? 0.87 : 0.17 * power + 0.98 * reach - 0.34 * recoil,
    0.12 * stride * power,
    stumble ? 0.34 : 0,
  )
  bend(b.head, -0.13 * power - 0.32 * reach)
  for (const s of [-1, 1]) {
    const step = stride * s * power
    bend(b['thigh' + s], -0.36 * power + 0.75 * step - 2.9 * crouch)
    bend(b['shin' + s], 0.11 * power + Math.max(0, 0.95 * step) + 5.77 * crouch)
    bend(b['foot' + s], -2.85 * crouch)
    bend(
      b['arm' + s],
      -0.74 * step - 1.61 * reach,
      0,
      s * (stumble ? 1.2 : 0.05 + 0.18 * reach + 0.7 * recoil),
    )
    bend(b['fore' + s], -1.12 * power - 0.25 * reach)
  }
  if (c.state === 'dive' || c.state === 'aim') dive(b, c, t)
  if (rise) standUp(b, rise)
  if (holding) {
    // Solve in the shoulder plane for a point on either flank.
    root.updateMatrixWorld(true)
    for (const s of [-1, 1]) {
      const arm = b['arm' + s],
        fore = b['fore' + s]
      vec.set(
        p.x + 0.218 * s * Math.cos(c.yaw),
        0.52,
        p.z - 0.218 * s * Math.sin(c.yaw),
      )
      b.chest.worldToLocal(vec).sub(arm.position)
      const flex = Math.acos(
        clamp(
          (vec.lengthSq() - 0.304 ** 2 - 0.346 ** 2) / (0.608 * 0.346),
          -1,
          1,
        ),
      )
      bend(
        arm,
        Math.atan2(-vec.z, -vec.y) +
          Math.atan2(0.346 * Math.sin(flex), 0.304 + 0.346 * Math.cos(flex)),
        0,
        clamp(vec.x * 1.7, -0.44, 0.44),
      )
      bend(fore, -flex)
    }
  }
  if (holding && c.timer > 2.47) dive(b, c, t)
  if (!falling || !strength) return
  const pelvis = falling.parts.pelvis
  vec.lerpVectors(pelvis.oldP, pelvis.p, t)
  if (c.state === 'rise') {
    vec.x = root.position.x
    vec.z = root.position.z
  }
  root.position.lerp(vec, strength)
  b.pelvis.position.y *= 1 - strength
  root.rotation.y = 0
  for (const name in falling.parts) {
    const part = falling.parts[name]
    const par = falling.parts[part.parent]
    rotation.slerpQuaternions(part.oldQ, part.q, t)
    if (par)
      rotation.premultiply(parent.slerpQuaternions(par.oldQ, par.q, t).invert())
    if (!par)
      b[name].quaternion.premultiply(
        parent.setFromAxisAngle(vec.set(0, 1, 0), c.yaw),
      )
    b[name].quaternion.slerp(rotation, strength)
  }
}
