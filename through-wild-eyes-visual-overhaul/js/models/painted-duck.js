import { coverts, foldHand, attention } from '../ronin-wildlife/anatomy.js?v=cef81f33b3';
import { stepCycle } from '../ronin-wildlife/contact.js?v=cef81f33b3';
import * as THREE from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { wildlifeMesh } from './coat.js?v=cef81f33b3';
// Original Pacific black duck. Paint the feather edges, eye stripe and crown
// on the curved surfaces. Share one atlas between the swimmers and playable rig.
function duckCoat(kit) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const c = canvas.getContext("2d");
  c.scale(512 / 1254, 512 / 1254);
  const grad = c.createLinearGradient(0, 0, 0, 760);
  grad.addColorStop(0, "#302925");
  grad.addColorStop(0.55, "#564337");
  grad.addColorStop(1, "#9a7c5d");
  c.fillStyle = grad;
  c.fillRect(0, 0, 1254, 780);
  let seed = 6382;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 12; i >= 0; i--)
    for (let j = -1; j < 14; j++) {
      const x = i * 109 + rand() * 25,
        y = 58 * j + 29 * (i % 2) + rand() * 8;
      c.beginPath();
      c.moveTo(x - 75, y - 28);
      c.bezierCurveTo(x + 32, y - 46, x + 72, y - 22, x + 99, y);
      c.bezierCurveTo(x + 65, y + 27, x + 12, y + 40, x - 75, y + 28);
      const f = c.createLinearGradient(x - 40, 0, x + 92, 0);
      f.addColorStop(0, "#302921");
      f.addColorStop(0.9, rand() < 0.4 ? "#58483b" : "#493b31");
      f.addColorStop(1, "#79634b");
      c.fillStyle = f;
      c.globalAlpha = 0.94 - y * 0.00032;
      c.fill();
      c.strokeStyle = rand() < 0.5 ? "#d3b68d" : "#ead9b3";
      c.lineWidth = 3.5 + rand() * 4;
      c.stroke();
      c.strokeStyle = "#d8bb873b";
      c.lineWidth = 1.4;
      for (let k = -10; k <= 10; k++) {
        const px = x + 7 * k;
        for (const side of [-1, 1]) {
          c.beginPath();
          c.moveTo(px - 12, y);
          c.quadraticCurveTo(px, y + side * 12, px + 22, y + side * (19 - k * 0.6));
          c.stroke();
        }
      }
      c.lineWidth = 1.8;
      c.strokeStyle = "#9c8265";
      c.beginPath();
      c.moveTo(x - 30, y);
      c.lineTo(x + 88, y);
      c.stroke();
    }
  c.globalAlpha = 1;
  c.fillStyle = "#dbc398";
  c.fillRect(0, 775, 1254, 480);
  function stripe(top, bottom, hue) {
    c.fillStyle = hue;
    c.beginPath();
    for (let i = 0; i <= 80; i++) c.lineTo(i * 16, top(i / 80) + rand() * 5);
    for (let i = 80; i >= 0; i--) c.lineTo(i * 16, bottom(i / 80) + rand() * 5);
    c.fill();
  }
  stripe(
    () => 770,
    (x) => 915 - 44 * Math.sin(3.6 * x) + 27 * x,
    "#332923",
  );
  stripe(
    (x) => 982 - 24 * x,
    (x) => 1024 - 20 * x - 13 * Math.sin(4 * x),
    "#332822",
  );
  stripe(
    (x) => 1054 + 21 * x,
    (x) => 1080 + 35 * x,
    "#755039",
  );
  // Fine mottling and short shafts. The seed is independent of the simulation.
  for (let i = 0; i < 19000; i++) {
    c.fillStyle = rand() > 0.5 ? "#291f1d38" : "#fff1cb25";
    c.fillRect(rand() * 1254, rand() * 1254, rand() * 12 + 2, 2);
  }
  const mat = kit.material.clone(),
    texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 2;
  mat.uniforms.atlas.value = texture;
  mat.uniforms.ready.value = 1;
  mat.uniforms.directLight = kit.material.uniforms.directLight;
  mat.uniforms.sunDirection = kit.material.uniforms.sunDirection;
  mat.uniforms.skyPhase = kit.material.uniforms.skyPhase;
  return mat;
}

export function blackDuck(scene, swimmers = false) {
  const kit = wildlifeMesh(scene);
  const { T, group, section } = kit,
    { sin, cos, PI, sqrt } = Math;
  const root = swimmers ? new T.Group() : group(scene),
    body = group(root),
    neck = group(body, 0, 0.035, -0.115);
  root.name = "Pacific black duck";
  const head = group(neck, 0, 0.117, -0.037);
  // Bake the folded swimming pose into one lower-detail surface per age.
  // Keep the same contours, face stripes and paint as the playable rig.
  const line = swimmers ? () => {} : kit.line;
  const grid = swimmers ? swimGrid : kit.grid;
  function swimGrid(bone, rows, cols, color, kind, sample) {
    const offset = new T.Vector3();
    const part = bone.isObject3D ? body : bone;
    for (let joint = bone; joint !== part; joint = joint.parent) offset.add(joint.position);
    kit.grid(part, Math.max(2, Math.round(rows / 3)), Math.max(3, Math.round(cols / 3)), color, kind,
      (t, u) => {
        const point = sample(t, u);
        point[0] += offset.x;
        point[1] += offset.y;
        point[2] += offset.z;
        return point;
      });
  }
  // Stations describe fore-aft position, centre height and two radii.
  function loft(bone, stations, color, uv, rows = 24, cols = 32, kind = 0) {
    grid(bone, rows, cols, color, kind, (t, u) => {
      const [z, y, w, h] = section(stations, t);
      const a = u * PI * 2,
        v = Math.abs(2 * u - 1);
      return [
        Math.max(0.0002, w) * sin(a),
        y - Math.max(0.0002, h) * cos(a),
        z,
        ...(uv ? uv(t, v) : [null, null]),
        0.75 + 0.25 * (1 - v),
      ];
    });
  }
  const feathers = (t, v) => [12 + 1210 * t, 16 + 726 * v];
  loft(
    body,
    [
      [-0.194, 0.014, 0, 0],
      [-0.178, 0.016, 0.052, 0.052],
      [-0.127, 0.002, 0.082, 0.077],
      [-0.054, 0, 0.093, 0.083],
      [0.049, 0.002, 0.092, 0.076],
      [0.126, 0.012, 0.078, 0.056],
      [0.187, 0.025, 0.045, 0.032],
      [0.226, 0.045, 0.002, 0.001],
    ],
    0x59473b,
    feathers,
    32,
    40,
  );
  grid(neck, 22, 30, 0x604737, 0, (t, u) => {
    const [z, y, w, h] = section(
      [
        [0, -0.035, 0.061, 0.064],
        [0.002, 0.009, 0.066, 0.067],
        [-0.001, 0.046, 0.045, 0.044],
        [-0.01, 0.086, 0.038, 0.039],
        [-0.036, 0.12, 0.043, 0.04],
        [-0.04, 0.135, 0.026, 0.026],
      ],
      t,
    );
    const a = 2 * PI * u;
    return [
      w * sin(a),
      y,
      z + h * cos(a),
      35 + 1010 * Math.abs(2 * u - 1),
      445 * (1 - t) + 196,
      0.92,
    ];
  });
  loft(
    head,
    [
      [-0.074, -0.012, 0.001, 0.002],
      [-0.061, -0.003, 0.029, 0.03],
      [-0.035, 0.005, 0.044, 0.05],
      [-0.003, 0.009, 0.051, 0.054],
      [0.027, 0.004, 0.048, 0.05],
      [0.047, 0, 0.034, 0.037],
      [0.06, -0.007, 0.001, 0.001],
    ],
    0xb99466,
    (t, v) => [20 + t * 1210, 785 + 438 * v],
    30,
    36,
  );
  // Two mandibles with a rounded nail, a dark seam and paired nares.
  loft(
    head,
    [
      [-0.146, -0.023, 0.002, 0.001],
      [-0.143, -0.021, 0.018, 0.004],
      [-0.128, -0.019, 0.024, 0.008],
      [-0.091, -0.015, 0.021, 0.011],
      [-0.067, -0.01, 0.024, 0.018],
      [-0.052, -0.005, 0.026, 0.024],
      [-0.045, -0.008, 0.012, 0.011],
    ],
    0x505660,
    null,
    16,
    20,
    3,
  );
  loft(
    head,
    [
      [-0.144, -0.027, 0.003, 0.001],
      [-0.129, -0.028, 0.024, 0.004],
      [-0.087, -0.026, 0.021, 0.005],
      [-0.051, -0.022, 0.025, 0.009],
    ],
    0x2c2e32,
    null,
    10,
    18,
    3,
  );
  const eyes = group(head, 0, 0.017, -0.023);
  const folded = group(body),
    feet = [],
    wings = [];
  for (const side of [-1, 1]) {
    line(
      head,
      [
        [side * 0.012, -0.006, -0.098, 0.0006],
        [side * 0.013, -0.005, -0.093, 0.002],
        [side * 0.014, -0.005, -0.088, 0.0006],
      ],
      0x171719,
    );
    line(
      head,
      [
        [side * 0.024, -0.022, -0.055, 0.001],
        [side * 0.022, -0.025, -0.091, 0.0015],
        [side * 0.024, -0.026, -0.126, 0.001],
        [side * 0.015, -0.026, -0.143, 0.0005],
      ],
      0x161616,
    );
    for (const [r, h, x, col] of [
      [0.011, 0.003, 0.046, 0x6c5038],
      [0.0088, 0.005, 0.047, 0x211910],
      [0.0064, 0.005, 0.048, 0x100e0c],
    ])
      grid(eyes, 6, 20, col, 4, (t, u) => [
        side * (x + h * sqrt(1 - t * t)),
        r * t * sin(u * 2 * PI),
        r * t * cos(u * 2 * PI),
      ]);
    if (!swimmers) {
      // Nasal opening on each side of the maxilla.
      grid(head,5,8,0x201b15,3,(t,u)=>[
        side*(.021+.0018*sin(PI*t)*cos(2*PI*u)), -.012+.0024*sin(PI*t)*sin(2*PI*u), -.081+.012*t
      ]);
      for(let j=0;j<9;j++) grid(folded,8,4,0x483222,0,(t,u)=>{
        const a=(j+.5)/9, b=sin(PI*t)**.58;
        const e=(u-.5)*b;
        return [side*(.094-.023*a*a-.024*t*t+.003*sin(PI*u)),
          .015+.071*a+.018*e-.013*t,.012+.142*t-.073*a,170+690*t,58+54*j+42*e,.82+.27*b];
      });
    }
    // Scapulars wrap around the sides and end in narrow swept tips.
    grid(folded, 30, 18, 0x493a2a, 0, (t, u) => {
      const q = sin(t * PI) ** 0.61;
      return [
        side * (0.065 + 0.037 * q * sin(u * PI) - 0.031 * t * t - 0.028 * (1 - u)),
        0.054 + 0.008 * t + (u - 0.47) * 0.11 * q - 0.022 * sin(PI * t),
        -0.114 + 0.345 * t,
        25 + 1200 * t,
        24 + 498 * (1 - u),
        0.95,
      ];
    });
    grid(folded, 12, 3, 0x216c62, 3, (t, u) => [
      side * (0.095 - 0.03 * t + 0.002 * u),
      0.011 + 0.026 * t + 0.012 * u,
      0.061 + 0.109 * t,
    ]);
    if (swimmers) continue;
    // A separate hand joint flexes behind each mirrored forewing.
    const arm = group(body, side * 0.055, 0.038, -0.067),
      hand = group(arm, 0.205, 0, -0.006);
    arm.scale.x = side;
    wings.push({ arm, hand, side });
    grid(arm, 18, 12, 0x473b32, 0, (t, u) => [
      0.216 * t,
      0.022 * sin(u * PI) - 0.015 * t,
      0.008 + u * (0.192 - 0.045 * t) - 0.026 * sin(PI * t),
      20 + 1100 * u,
      25 + 565 * t,
    ]);
    for (let i = 0; i < 11; i++) {
      const r = i / 10;
      grid(arm, 8, 4, 0x302c28, 0, (t, u) => [
        0.018 + 0.179 * r + 0.038 * t + 0.019 * (u - 0.5),
        0.002 - 0.014 * r + 0.006 * sin(u * PI),
        0.092 + t * (0.11 - 0.045 * r),
        null,
        null,
        0.77 + 0.24 * u,
      ]);
    }
    for (const [z, w, hue] of [
      [0.099, 0.054, 0x176559],
      [0.149, 0.009, 0xe3d5be],
    ])
      grid(arm, 12, 3, hue, 3, (t, u) => [
        0.035 + 0.166 * t,
        0.024 - 0.017 * t,
        z - 0.032 * t + w * u,
      ]);
    for (let i = 0; i < 10; i++) {
      const r = i / 9;
      grid(hand, 14, 6, 0x3e3934, 0, (t, u) => {
        const width = (0.023 + 0.007 * r) * Math.pow(sin(t * PI), 0.54);
        return [
          0.236 * (1 - 0.56 * r * r) * t + 0.021 * sin(PI * t),
          -0.016 + 0.009 * sin(u * PI) + 0.018 * t * t,
          0.114 * r + 0.114 * t * r + (u - 0.5) * 2 * width - 0.035 * t + 0.014,
          null,
          null,
          0.63 + 0.33 * u + 0.11 * t,
        ];
      });
    }
    grid(hand, 14, 8, 0x514337, 0, (t, u) => [
      0.157 * t,
      0.009 * sin(u * PI) - 0.012,
      0.13 * (1 - t) * u - 0.012 * t,
      68 + 910 * t,
      52 + 431 * u,
    ]);
    const leg = group(body, side * 0.039, -0.036, 0.063);
    feet.push(leg);
    line(
      leg,
      [
        [0, 0.01, 0, 0.009],
        [0, -0.046, 0.019, 0.006],
        [0, -0.075, 0.009, 0.005],
      ],
      0x63513d,
    );
    grid(leg, 6, 8, 0x886747, 0, (t, u) => [
      (u - 0.5) * 0.064 * t,
      -0.074 - 0.005 * t,
      0.01 - t * (0.061 - 0.018 * Math.abs(2 * u - 1)),
    ]);
    for (const x of [-0.03, 0, 0.03])
      line(
        leg,
        [
          [0, -0.073, 0.011, 0.004],
          [x, -0.079, -0.05 + Math.abs(x) * 0.6, 0.0017],
        ],
        0x4d3b2e,
      );
  }
  for (let i = -5; i <= 5; i++) {
    grid(body, 10, 4, 0x453831, 0, (t, u) => [
      (i * 0.008 + 0.022 * (u - 0.5)) * (1 + 0.23 * t),
      0.031 + 0.038 * t - 0.0004 * i * i + 0.005 * sin(PI * u),
      0.159 + t * (0.102 - 0.0009 * i * i),
      null,
      null,
      0.72 + 0.3 * u,
    ]);
  }
  const material = scene.userData.duckMaterial ??= duckCoat(kit);
  if (swimmers) return { adult: kit.build(body).geometry, young: duckling().geometry, material };
  kit.finish();
  root.traverse((m) => {
    if (m.isMesh) m.material = material;
  });
  let spread = 0,
    drive = 0,
    beat = 0,
    paddle = 0;
  const step=stepCycle(.178,.022), scan=attention(['groom','stretch','resting','drink']);
  function pose(dt, t, rest, powered, flare, bank, pitch, first, grounded, water) {
    root.visible = !first;
    const { run = 0, dip = 0, speed = 0, turn = 0, splash = 0 } = water || {};
    const smooth = T.MathUtils.smoothstep;
    const goal = run > 0 ? smooth(run, 0, 0.28) : rest ? 0 : 1;
    spread += T.MathUtils.clamp(goal - spread, -dt * 3.9, dt * 3);
    drive = T.MathUtils.damp(drive, powered || run > 0 || flare > 0.05 ? 1 : 0, 12, dt);
    beat += dt * 23;
    paddle += dt * (3 + Math.abs(speed) * 5);
    // The inside foot brakes while the outside foot paddles. Ease the breast
    // back to the waterline after first contact without changing the collider.
    const rudder = turn * (1 - spread) * (1 - dip);
    const stroke = sin(beat) * drive,
      lift = rest ? 0 : 1;
    body.position.y =
      (grounded ? 0.135 : 0.017) +
      0.006 * sin(t * 3.25) +
      0.085 * spread * (run > 0 ? 0.6 + 0.4 * run : 1) +
      0.012 * run * sin(beat * 2) -
      0.062 * dip - 0.021 * splash * sin((1 - splash) * 8);
    body.rotation.set(
      pitch + 0.18 * run - 0.026 * stroke - 1.22 * dip,
      0,
      bank - 0.085 * rudder + 0.022 * (1 - spread) * sin(t * 3.7),
      "YXZ",
    );
    neck.rotation.x = -0.14 - 0.94 * spread - 0.19 * dip + 0.06 * cos(paddle) * (rest ? 1 : 0);
    head.rotation.set(
      -neck.rotation.x - 0.08 - 0.53 * dip,
      0.21 * sin(t * 1.79) * (1 - spread) - 0.16 * rudder,
      -bank * 0.54,
    );
    eyes.scale.y = 0.04 + 0.96 * smooth(Math.abs((t % 4.35) - 2.8), 0, 0.105);
    const f=scan({dt,time:t,mode:rest?(grounded?'ground':'swim'):'fly',feed:dip,
      walk:Math.abs(speed)>.12 ? speed : 0, look:water?.look, groom:water?.groom,
      stretch:water?.stretch, resting:water?.resting, drink:water?.drink});
    const opening=Math.max(spread,.63*f.stretch);
    coverts(folded, opening, f.groom*sin(15*t));
    body.rotation.x += .23 * f.stretch;
    neck.rotation.x -= .7 * f.drink;
    head.rotation.x -= .55 * f.drink;
    body.rotation.x -= .31 * f.drink;
    head.rotation.y += 2.31 * f.resting;
    head.rotation.x -= .64 * f.resting;
    neck.rotation.x += .48 * f.resting;
    for (const [i, { arm, hand, side }] of wings.entries()) {
      arm.rotation.set(
        0.13 * drive * cos(beat),
        side * (0.16 * opening - 1.35 * (1 - opening)),
        side * (0.13 + .54*f.stretch + 0.67 * stroke + 0.36 * flare),
        "YXZ",
      );
      hand.rotation.z = -0.11 + 0.53 * drive * sin(beat - 0.84);
      hand.rotation.y = -0.21 * drive * (1 - cos(beat)) - 0.22 * (1 - opening);
      foldHand(arm,hand,opening,side, .12+.71*drive*sin(beat-1.37)+.42*flare, (water?.wind||0)*.18*cos(6*t+side));
      feet[i].rotation.x =
        -(1.23 * lift * (1 - flare)) +
        side * (0.24 + 0.34 * Math.min(1, Math.abs(speed))) * (1 - 0.42 * rudder * side) * sin(paddle) * (1 - lift);
    }
    // Turn back to the scapulars and work the bill into the feather rows.
    head.rotation.y += f.yaw + 1.86*f.groom;
    head.rotation.x -= (.62 + .075*sin(13*t))*f.groom;
    eyes.scale.y=Math.min(eyes.scale.y,f.open);
    const sway=step(grounded ? speed*dt : 0,dt,feet,(foot,z,h)=>{
      const floor=water?.contact?.height?.(foot.position.x,z+.054)||0;
      foot.position.z=.063+z;
      foot.position.y=grounded ? .079-body.position.y+h+floor : -.036;
      if (grounded) foot.rotation.x=1.9*h;
    });
    if(grounded) body.rotation.z+=.071*sway;
    return stroke;
  }
  // Short bill, round cheeks and downy back, all in one draw per youngster.
  function duckling() {
    const part = {};
    loft(
      part,
      [
        [-0.087, 0.016, 0, 0],
        [-0.048, 0.016, 0.043, 0.042],
        [0.012, 0.012, 0.048, 0.043],
        [0.068, 0.018, 0.032, 0.026],
        [0.109, 0.037, 0, 0],
      ],
      0x705034,
      (t, v) => [12 + 810 * t, 48 + 660 * v],
      14,
      18,
    );
    loft(
      part,
      [
        [-0.09, 0.071, 0, 0],
        [-0.077, 0.074, 0.029, 0.031],
        [-0.052, 0.075, 0.037, 0.039],
        [-0.029, 0.072, 0.031, 0.033],
        [-0.014, 0.067, 0, 0],
      ],
      0xe3bd72,
      (t, v) => [30 + 1180 * t, 785 + 451 * v],
      14,
      20,
    );
    loft(
      part,
      [
        [-0.126, 0.063, 0, 0],
        [-0.117, 0.064, 0.015, 0.005],
        [-0.089, 0.067, 0.014, 0.008],
        [-0.078, 0.07, 0.015, 0.011],
      ],
      0x463832,
      null,
      8,
      12,
      3,
    );
    for (const side of [-1, 1])
      grid(part, 4, 12, 0x16110e, 4, (t, u) => [
        side * (0.034 + 0.004 * Math.sqrt(1 - t * t)),
        0.08 + 0.005 * t * sin(2 * PI * u),
        -0.064 + 0.005 * t * cos(2 * PI * u),
      ]);
    const chick = kit.build(part);
    chick.material = material;
    chick.name = "Duckling";
    return chick;
  }
  return { root, head, pose, duckling };
}
