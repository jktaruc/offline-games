// Shared by the feather and plant materials. Vision sets the strength once
// per draw, including the transition back to the ordinary view.
export const cockatooUV = { value: 0 };

// Seeds on the ground, passed between bills and in the film use the same
// colour key. The feeding insert bakes grass and seed into a shared mesh.
// Only its ochre kernels have more red than green in the vertex paint.
export function edibleMaterial(material, meadow = false) {
  material.customProgramCacheKey = () => meadow ? 'uv-meadow' : 'uv-food';
  material.onBeforeCompile = shader => {
    shader.uniforms.cockatooUV = cockatooUV;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float cockatooUV;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float kernel = cockatooUV${meadow ? ' * smoothstep(.02, .16, vColor.r - vColor.g)' : ''};
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .56, .035), .78 * kernel);
        totalEmissiveRadiance += kernel * vec3(.32, .13, .008);`);
  };
  return material;
}
