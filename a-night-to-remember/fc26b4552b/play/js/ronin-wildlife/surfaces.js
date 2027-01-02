// Three shared, seamless 128² linear detail maps. RGB channels store
// pigment, micro-height and roughness. No external texture or UV seams.
import * as T from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';
const maps = new Map();
function detail(kind) {
  if (maps.has(kind)) return maps.get(kind);
  const n = 128,
    data = new Uint8Array(n * n * 4);
  const { sin, cos, PI, floor, min, max, abs } = Math;
  const clamp = (x) => max(0, min(1, x));
  let seed = 171;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const strands = Array.from({ length: n }, () => rand());
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = 4 * (x + n * y),
        noise = rand() - 0.5;
      let pigment, h, rough;
      if (kind === 'fur') {
        const u = x + 1.7 * sin((y * 2 * PI) / n) + 0.8 * sin(((x + y) * 4 * PI) / n);
        const strand = strands[floor(u + n) % n] * 0.7 + strands[floor(u / 3 + n) % n] * 0.3;
        h = clamp(0.2 + 0.65 * strand + 0.21 * noise + 0.08 * cos(y * 0.49 + u));
        // Encode the highlight headroom in the same eight bits.
        pigment = (0.61 + 0.62 * h) / 1.23;
        rough = 0.91 + 0.08 * strand;
      } else {
        const feather = kind === 'feather';
        const rows = feather ? 4 : 8,
          cols = feather ? 6 : 8;
        const row = (y * rows) / n,
          col = (x * cols) / n + 0.5 * (floor(row) % 2);
        const u = col - floor(col) - 0.5,
          v = row - floor(row);
        if (feather) {
          const arc = v + 0.43 * u * u * 4;
          const edge = Math.exp(-((arc - 1) ** 2) * 120);
          const shaft = Math.exp(-u * u * 2300);
          const barb = sin(36 * (v - abs(u) * 0.72));
          h = 0.48 + 0.13 * shaft - 0.29 * edge + 0.1 * barb + 0.065 * noise;
          pigment = 0.88 - 0.21 * edge + 0.08 * shaft + 0.035 * barb + 0.08 * noise;
          rough = 0.91 + 0.09 * edge;
        } else {
          const d = max(abs(u) * 2, abs(v - 0.5) * 1.6 + abs(u) * 0.72);
          h = clamp((1 - d) * 3.9) * (0.85 - 0.33 * d) + noise * 0.12;
          pigment = 0.61 + 0.39 * h + 0.08 * noise;
          rough = 0.98 - 0.29 * h;
        }
      }
      data[i] = 255 * clamp(pigment);
      data[i + 1] = 255 * clamp(h);
      data[i + 2] = 255 * clamp(rough);
      data[i + 3] = 255;
    }
  const texture = new T.DataTexture(data, n, n);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  maps.set(kind, texture);
  return texture;
}

// Local-space projections follow each articulated joint. Derivatives of the
// height channel perturb the standard material normal before the light loop.
export function surfaceDetail(material, kind, period) {
  const texture = detail(kind);
  material.customProgramCacheKey = () => 'wildlife-detail-v1';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.hideMap = { value: texture };
    shader.uniforms.hidePeriod = { value: period };
    shader.vertexShader =
      'varying vec3 hideP, hideN;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      hideP=position; hideN=normal;
    `,
      );
    shader.fragmentShader =
      'uniform sampler2D hideMap; uniform float hidePeriod; varying vec3 hideP, hideN;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec3 w=hideN*hideN;
        w=w*w/max(.00001,dot(w,w));
        vec3 p=hideP/hidePeriod;
        vec3 layer=texture2D(hideMap,p.yz).rgb*w.x + texture2D(hideMap,p.xz).rgb*w.y
          + texture2D(hideMap,vec2(p.x,-p.y)).rgb*w.z;
        diffuseColor.rgb*=layer.r*${kind === 'fur' ? '1.33455' : '1.085'};
      `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        #include <normal_fragment_maps>
        vec3 gx=dFdx(vViewPosition), gy=dFdy(vViewPosition);
        vec3 bump=gx*inversesqrt(max(dot(gx,gx),1e-15))*dFdx(layer.g)
                 +gy*inversesqrt(max(dot(gy,gy),1e-15))*dFdy(layer.g);
        normal=normalize(normal+.92*bump);
        roughnessFactor*=layer.b;
      `,
        );
  };
}
