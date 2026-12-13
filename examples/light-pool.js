// 假光池 (light pool)：用 uniform 陣列取代大量 PointLight
// 來源概念：Foundry Shift 的 pools、Black Rain 的燈/火 uniform 陣列、Railgun 假鈉燈
// 用法：把 GLSL 片段注入 MeshStandardMaterial.onBeforeCompile，或用在自訂 ShaderMaterial
// 每盞燈 = 位置(x,z) + 顏色 + 半徑 + 強度；fragment 以距離衰減疊加

export const MAX_POOL_LIGHTS = 24;

export function makeLightPoolUniforms() {
  return {
    uPoolPos: { value: Array.from({ length: MAX_POOL_LIGHTS }, () => [0, 0]) },
    uPoolColor: { value: Array.from({ length: MAX_POOL_LIGHTS }, () => [0, 0, 0]) },
    uPoolParams: { value: Array.from({ length: MAX_POOL_LIGHTS }, () => [1, 0]) }, // 半徑, 強度
    uPoolCount: { value: 0 },
  };
}

// lights: [{x, z, color:[r,g,b], radius, intensity}]
export function setLightPool(uniforms, lights) {
  const n = Math.min(lights.length, MAX_POOL_LIGHTS);
  for (let i = 0; i < n; i++) {
    const l = lights[i];
    uniforms.uPoolPos.value[i] = [l.x, l.z];
    uniforms.uPoolColor.value[i] = l.color;
    uniforms.uPoolParams.value[i] = [l.radius, l.intensity];
  }
  uniforms.uPoolCount.value = n;
}

export const lightPoolGLSL = /* glsl */ `
uniform vec2 uPoolPos[${MAX_POOL_LIGHTS}];
uniform vec3 uPoolColor[${MAX_POOL_LIGHTS}];
uniform vec2 uPoolParams[${MAX_POOL_LIGHTS}];
uniform int uPoolCount;
// worldPos: 世界座標；回傳要疊加到 diffuse 上的光色
vec3 poolLight(vec3 worldPos) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < ${MAX_POOL_LIGHTS}; i++) {
    if (i >= uPoolCount) break;
    float d = distance(worldPos.xz, uPoolPos[i]);
    float fall = clamp(1.0 - d / uPoolParams[i].x, 0.0, 1.0);
    sum += uPoolColor[i] * (fall * fall) * uPoolParams[i].y;
  }
  return sum;
}
`;

// 注入標準材質範例：
// material.onBeforeCompile = (shader) => {
//   Object.assign(shader.uniforms, poolUniforms);
//   shader.fragmentShader = lightPoolGLSL + shader.fragmentShader.replace(
//     '#include <opaque_fragment>',
//     'outgoingLight += poolLight(vWorldPosition) * diffuseColor.rgb;\n#include <opaque_fragment>'
//   );
// };
// 注意：需要 vWorldPosition varying，標準材質可用 worldPosition 在 vertex 傳遞，
// 或改用自訂 ShaderMaterial 直接呼叫 poolLight()。
