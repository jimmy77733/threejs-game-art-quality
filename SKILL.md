---
name: threejs-game-art-quality
description: 用 Three.js 做遊戲或 3D 場景時，達到高品質卡通渲染等級的建模、材質、光影與構圖方法，避免低面數基本幾何體拼湊感。當使用者要求做 Three.js 遊戲、3D 場景、卡通渲染、打磨美術品質時使用。
---

# Three.js 遊戲美術品質打磨

## 品質標準

- 以這套品質標準為準，不要低面數基本幾何體拼湊感（primitive kitbashing），要高品質卡通渲染、圓潤倒角造型、二三級細節拉滿、PBR 環境光照、程序化紋理、平面反射路面、前景巨型框景、明亮高飽和配色。

- 先看參考作品的截圖或實機畫面，再動手。交付前把自己的截圖與參考截圖並排自評，差距明顯就繼續打磨，不要把半成品當完成。

- 記住高品質不等于外部模型或貼圖檔。參考作 Bonbon Rally 也是純程式碼、無外部素材，質感來自零件數量、造型語言、材質光影與構圖。

## 建模造型

- 全面淘汰尖角 Box，改用 three/addons 的 RoundedBoxGeometry 做倒角。importmap 加上 "three/addons/" 對應 https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/。

- 用 LatheGeometry 做旋轉體（塔、燈柱、雪人、冰淇淋），TubeGeometry 做彎管與拱門，ExtrudeGeometry 做招牌、旗幟、雪花等有輪廓的造型。

- 提高關鍵物件分段數（球體 24 到 32 段），使用平滑著色（smooth shading），先顧好輪廓（silhouette）再加細節。

- 每個物件加二級與三級細節（secondary 與 tertiary detail），例如飾條、鉚釘、窗框窗台、屋簷雪、糖霜或雪的滴落裙邊、輪拱、排氣管、尾翼支架、頭燈燈圈、招牌。

- 把多零件物件合併成 merged geometry 並用頂點色（vertex colors）上色，減少 draw call。重複物件用 InstancedMesh 並帶 instance color，護欄這類連續物細分段到數百段。

## 紋理與材質

- 用 CanvasTexture 程序化生成紋理，不要純色到底。招牌大字用 2048px 畫布多層描邊加漸層加弧形排版，車號牌、格紋旗、圍巾條紋、木紋磚紋、冰面裂紋、窗戶都這樣畫。

- 給紋理設 anisotropy 4 到 8。格紋旗這類布料做波浪頂點變形，不要一塊死平面。

- 用 PMREMGenerator 從漸層天加亮面場景烘出環境貼圖，設 scene.environment 與 environmentIntensity 約 0.4 到 0.6，讓所有物件吃到環境光照（IBL）。

- 材質分級使用 PBR 參數。塑膠玩具件 roughness 約 0.25 到 0.35，車漆用 MeshPhysicalMaterial 加 clearcoat 1，雪地 roughness 高但帶閃爍，冰晶用 emissive 或 transmission。

- 開 ACESFilmicToneMapping 並把曝光調到明亮。陰影相機緊湊跟隨玩家（範圍約正負 32），陰影貼圖 1536 左右，設 normalBias 避免 acne。

## 路面反射與特效

- 賽道或濕地面用 three/addons 的 Reflector 做平面反射（planar reflection），自訂 shader 加雜訊扭曲與色調，textureWidth 約 640，要能倒影出車、拱門與天空。

- 特效要花俏。漂移火花、加速尾焰與星塵拖尾、收集爆光粒子、飄雪或塵粒分層，速度感用 FOV 微調但不要改玩法數值。

## 構圖與配色

- 先定色彩腳本（color script），明亮高飽和，避免整片暗或死白。天空用漸層加蓬鬆雲（多球合併），地平線要有層次。

- 起跑區或主場景兩側放前景巨型框景道具（foreground framing），佔畫面邊緣製造深度。遠景放地標（landmark），例如城堡、燈塔、巨型雕像。

- 中景道具密度拉高且大小錯落，不要有空地。連續彩色雪丘或地形起伏填滿賽道兩側。

- HUD 用奶油白圓角面板加深色描邊加粉紅按鈕的糖果風（依主題換色），字體加粗描邊。標題不要擋住場景，招牌字放拱門上。

## 效能與驗證

- 守住效能預算。merged geometry、InstancedMesh、重用材質、pixelRatio 上限 1.75、陰影隔幀更新，目標一般筆電順跑。

- 改美術時不要動玩法數值（速度、AI、轉向、碰撞、賽道形狀），除非使用者要求。改完與舊版 diff 確認數值未變。

- 用 headless Chromium 截圖開始畫面與遊戲畫面，確認 console 無錯誤，自動駕駛或自動操作跑一段確認流程正常。CDN 被擋時用本機同一版 three 檔案 route 攔截。

- 誠實回報未確認事項，例如真實 GPU 幀率、音效與手感。不要誇大完成度。
