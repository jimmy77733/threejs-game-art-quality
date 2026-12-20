# 範例程式片段

可直接複製進專案改的起點，不是完整遊戲。每個檔案開頭註明來源概念與用法。

| 檔案 | 用途 | 概念來源 |
|---|---|---|
| `light-pool.js` | 假光池 uniform 陣列，取代大量 PointLight | Foundry pools、Black Rain 燈陣列、Railgun 假鈉燈 |
| `impact-feedback-pool.js` | 彈痕池＋依材質碎屑＋事件光，破壞假象 | Foundry Shift |
| `ink-outline-pass.js` | 深度+法線墨線描邊合成 shader | Railgun 白天 ink 模式 |
| `adaptive-resolution.js` | 幀時間量測自動降/升 pixelRatio | Black Rain、Vespers、Railgun 品質分級 |
| `canvas-sign-texture.js` | Canvas 招牌大字紋理（描邊、漸層、邊框螺絲） | 卡通路線招牌做法 |
| `procedural-sfx.js` | WebAudio 程序化音效合成（槍聲/爆炸/命中/拾取，零音檔） | Black Rain、Foundry |

使用原則：複製後依專案尺度調參數（半徑、閾值、池子大小），並在交付前截圖驗證效果，不要盲套數值。

| `glb-loading.js` | GLB 載入管線（inspect、三 decoder、SkeletonUtils.clone） | awesome-gamedev-agent-skills |
