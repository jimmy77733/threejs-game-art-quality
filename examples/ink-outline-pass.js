// 墨線描邊後處理（概念實作）：深度二階差分抓輪廓 + 法線夾角抓折線
// 來源概念：Railgun 白天 ink 模式（tones + edges 兩張 RT 合成）
// 完整管線需要：場景渲到 RT（顏色+深度）、法線渲到 RT，再用本 shader 合成
// 本檔提供合成 shader 與參數，RT 建立依專案的 EffectComposer 或手寫 pass 而定

export const inkCompositeShader = {
  uniforms: {
    tColor: { value: null },   // 場景顏色（灰階化後當紙面調子）
    tDepth: { value: null },   // 深度
    tNormal: { value: null },  // 視空間法線
    uTexel: { value: [1 / 1280, 1 / 720] },
    uDepthThreshold: { value: 0.06 },  // Railgun 參考範圍 0.035~0.09（依場景尺度調）
    uNormalThreshold: { value: 0.32 }, // Railgun 參考範圍 0.22~0.42
    uInk: { value: [0.08, 0.08, 0.09] },
    uPaper: { value: [0.98, 0.97, 0.94] },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tColor, tDepth, tNormal;
    uniform vec2 uTexel;
    uniform float uDepthThreshold, uNormalThreshold;
    uniform vec3 uInk, uPaper;
    varying vec2 vUv;
    float depthAt(vec2 uv) { return texture2D(tDepth, uv).r; }
    void main() {
      float d = depthAt(vUv);
      // 深度二階差分：輪廓處深度跳變，左右/上下差的差很大
      float dx = abs(depthAt(vUv + vec2(uTexel.x, 0.0)) - d)
               + abs(depthAt(vUv - vec2(uTexel.x, 0.0)) - d);
      float dy = abs(depthAt(vUv + vec2(0.0, uTexel.y)) - d)
               + abs(depthAt(vUv - vec2(0.0, uTexel.y)) - d);
      float edgeDepth = step(uDepthThreshold, dx + dy);
      // 法線夾角：折線/稜邊
      vec3 n = texture2D(tNormal, vUv).xyz * 2.0 - 1.0;
      vec3 nx = texture2D(tNormal, vUv + vec2(uTexel.x, 0.0)).xyz * 2.0 - 1.0;
      vec3 ny = texture2D(tNormal, vUv + vec2(0.0, uTexel.y)).xyz * 2.0 - 1.0;
      float edgeNormal = step(uNormalThreshold, (1.0 - dot(n, nx)) + (1.0 - dot(n, ny)));
      float edge = max(edgeDepth, edgeNormal);
      // 紙面調子：場景亮度映射到紙色，墨線乘暗不塗死黑
      float lum = dot(texture2D(tColor, vUv).rgb, vec3(0.299, 0.587, 0.114));
      vec3 paper = uPaper * (0.55 + 0.45 * lum);
      gl_FragColor = vec4(mix(paper, uInk, edge * 0.92), 1.0);
    }
  `,
};

// 注意事項（Railgun 的取捨）：
// - 關 MSAA、DPR 上限 1.5，描邊在合成階段做，鋸齒靠紙紋與線寬隨距離縮放掩蓋
// - 霧要另外處理：把可見度寫進 alpha，霧區透出背景天際線，不要讓描邊穿霧
// - 線寬隨距離縮放並 clamp（參考 0.22~1.25），近粗遠細才像手繪
