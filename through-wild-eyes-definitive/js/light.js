// Extend the park's existing shaders in this scene only. No extra render passes.
export function canopy(W) {
  W.camera.near = 0.045;
  W.camera.updateProjectionMatrix();
  W.water.material.envMapIntensity = 0.72;
  W.water.material.roughness = 0.21;
  W.water.material.color.set(0x36423b);
  const terrain = W.scene.getObjectByName('terrain-park')?.material;
  if (terrain) {
    const compile = terrain.onBeforeCompile;
    terrain.onBeforeCompile = shader => {
      compile(shader);
      shader.fragmentShader = shader.fragmentShader.replace('vW*0.25).rgb*2.1, 0.55)',
        'vW*0.25).rgb*2.1, 0.66) * mix(vec3(0.89,0.95,0.92),vec3(1.1,1.03,0.89),texture2D(det,vW.yx*0.028).r)');
    };
    terrain.customProgramCacheKey = () => 'grass-detail';
  }
  for (const levels of W.trees.meshes) {
    const mat = levels[0].leaves.material, compile = mat.onBeforeCompile;
    mat.onBeforeCompile = shader => {
      compile(shader);
      shader.vertexShader = shader.vertexShader
        .replace('float hgt =', 'vCrown *= 0.97 + 0.15 * sin(dot(ip.xz,vec2(0.29,0.43))); float hgt =');
      shader.fragmentShader = shader.fragmentShader.replace('wFade.w * 0.45','wFade.w * 0.72');
    };
    mat.customProgramCacheKey = () => 'river-canopy';
  }
}
