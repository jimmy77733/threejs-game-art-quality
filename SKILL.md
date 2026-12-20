---
name: threejs-game-art-quality
description: 用 Three.js 做遊戲或 3D 場景時，達到高品質卡通渲染或寫實氛圍等級的建模、材質、光影、構圖、人物動作、射擊與破壞回饋方法，避免低面數基本幾何體拼湊感。含 5 個參考作拆解（Foundry Shift、Vespers、Black Rain、Railgun Drone、Tokyo Platform）與 CC0 素材來源，按場景與模式選方法。當使用者要求做 Three.js 遊戲、3D 場景、卡通渲染、寫實場景、打磨美術品質時使用。
---

# Three.js 遊戲美術品質打磨

## 品質標準

- **程式架構（Jimmy 2026-12-15 定）**：禁止單檔巨石一坨程式。index.html 只留入口，邏輯拆 ES modules 企業級分層（core／world／characters／systems／ui／utils＋config 集中數值），每檔單一職責附檔頭註解，共用模組相對 import 不複製，附 README 白話導覽。細節與拆分驗證流程見 `references/17-modular-architecture.md`，開工前先讀。

- 以這套品質標準為準，不要低面數基本幾何體拼湊感（primitive kitbashing），要高品質卡通渲染、圓潤倒角造型、二三級細節拉滿、PBR 環境光照、程序化紋理、平面反射路面、前景巨型框景、明亮高飽和配色。

- 先看參考作品的截圖或實機畫面，再動手。交付前把自己的截圖與參考截圖並排自評，差距明顯就繼續打磨，不要把半成品當完成。

- 記住高品質不等于外部模型或貼圖檔。參考作 Bonbon Rally 也是純程式碼、無外部素材，質感來自零件數量、造型語言、材質光影與構圖。

## 建模造型

- 全面淘汰尖角 Box，改用 three/addons 的 RoundedBoxGeometry 做倒角。importmap 加上 "three/addons/" 對應 https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/。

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

- 守住效能預算。merged geometry、InstancedMesh、重用材質、pixelRatio 起始 1.25–1.5、上限 1.75、陰影隔幀更新，目標一般筆電順跑。

- 改美術時不要動玩法數值（速度、AI、轉向、碰撞、賽道形狀），除非使用者要求。改完與舊版 diff 確認數值未變。

- 用 headless Chromium 截圖開始畫面與遊戲畫面，確認 console 無錯誤，自動駕駛或自動操作跑一段確認流程正常。CDN 被擋時用本機同一版 three 檔案 route 攔截。

- 誠實回報未確認事項，例如真實 GPU 幀率、音效與手感。不要誇大完成度。

## 任務路由（先讀對的 reference，不要整份讀）

| 任務 | 先讀 |
|---|---|
| 新場景從零建 | 15 八層管線 + 08 環境 + 17 模組化 |
| 射擊/破壞/怪物群 | 01 Foundry + 03 Black Rain + 04 Railgun |
| 人物/真人臉/NPC | 07 人物 + 13 光學 |
| GLB 外部模型載入 | 本檔 GLB 管線節 + 06 素材來源 |
| 音效/音樂 | 12 程序音效 + 14 Walzer |
| 效能/手機卡頓 | 10 效能預算 |
| 玩法模式選型 | 09 玩法分類 |
| 找素材/特效 | 06 CC0 素材 |

## 兩條品質路線

先選路線再動手，不要混到一半才發現：

- **卡通渲染路線**（本檔前半）：圓潤倒角、明亮高飽和、程序化紋理、前景框景。適合賽車、休閒、塔防、基地建設。
- **寫實氛圍路線**（references 01–05）：高面數或烘焙資產、單一自訂 shader 統一材質、解析式假光、霧與後製黏合。適合 FPS、恐怖、探索、動作 RPG。真實感主要來自光影與高頻細節，不是模型本身多貴。

兩條路線共通：輪廓先行、二三級細節、密度分配（近景貴、遠景剪影）、冷暖對比、交付前截圖與參考作並排自評。

## 寫實感的通用配方（5 個參考作的共識）

1. **面數預算按螢幕佔比分配**，不按物件重要性：槍和敵人的頭最貴，軀幹和遠景建築便宜（Black Rain 殭屍頭 22k–42k 頂點、軀幹約 4k）。
2. **一份幾何、多種用途**：碰撞盒同時餵導航、彈痕表面分類、烘焙 AO（Black Rain `block()`、Foundry `BOXES`），資料不矛盾。
3. **單一全域 shader 取代內建材質**：頂點帶材質編號（kind/coat），shader 分支做程序化細節（鏽、苔、裂紋、潮濕），世界座標取樣取代 UV（Black Rain、Vespers、Tokyo 老化層）。
4. **假光取代真光源**：光池陣列、解析式燈陣列、事件光 uniform 陣列，取代大量 PointLight（Foundry `pools`、Railgun 假鈉燈、Black Rain 12 燈 8 火）。
5. **霧是黏著劑也是遮羞布**：統一不同來源素材、吞掉遠景低細節、製造空氣透視。遠景只留剪影和微光。
6. **濕面與反射賣貴**：平面反射或拉長高光條紋、統一的 wet Fresnel，讓雨夜/積水場景立刻有電影感。
7. **後製鏈定調**：HDR、bloom/halation、體積光/霧、暗角、噪點、ACES 調色，自適應解析度撐效能。
8. **人物動作程序化優先**：步態相位由移動距離驅動防滑步、雙連桿腿 IK、彈簧姿態、硬片剛性掛骨；有 clips 時用 timeScale 對齊步速與彈道。
9. **回饋堆疊**：命中同時疊閃光、粒子、震屏、音效、hitmarker、事件光照亮場景。單一特效不貴，疊起來才有打擊感。
10. **破壞先做假象**：彈痕池、依材質分類的碎屑、事件光與合成音效，成本遠低於真碎片物理（Foundry 全圖無真破壞）。真要碎塊再上預切塊加物件池。

## 場景 × 模式 × 方法對照

| 場景/模式 | 首選方法 | 參考 |
|---|---|---|
| 競技場射擊（多人/同步） | 碰撞盒與視覺分離、彈痕/碎屑池、事件光、只同步 break 事件 | 01 Foundry |
| 元素/場景破壞 | 先假象三層；真破壞用預切塊＋池＋解析彈道，不用即時切網格 | 01 Foundry |
| 教堂/城堡/遺跡 RPG | 建築文法函式組裝、預烘焙模組、破損用缺失與逐段降低表現 | 02 Vespers |
| 第三人稱動作/近戰 | 同一 rig 換裝備與縮放做多角色、程序化連擊曲線、劍光拖尾條帶 | 02 Vespers |
| 殭屍/恐怖 FPS 街道 | 十字街＋端景地標封視線、冷暖對撞、霧吞遠景、viewmodel 做最精緻 | 03 Black Rain |
| 雨夜/濕地面 | 平面反射隔幀半解析＋雨圈漣漪、wet Fresnel 統一材質 | 03 Black Rain、05 Tokyo |
| 無限捲動大道/跑酷 | 相同 bay 捲動回收、殘骸層每段不同、高度圖同時供碰撞與接觸影 | 04 Railgun |
| 雙風格切換（墨線/夜間） | GLB 只當幾何、材質全換、深度+法線描邊後處理 | 04 Railgun |
| 怪物群/塔防敵潮 | 池化、步速同步 timeScale、骨綁部位 hitbox、屍體變地形 | 04 Railgun |
| 車站/月台/日常探索 | 程序建造＋資訊密度（招牌、標示、商品）、長影構圖、無人 liminal 感 | 05 Tokyo |
| 年代/狀態切換場景 | 雙場景常駐、骨架不變表皮全變、侵蝕前緣溶解過渡 | 05 Tokyo |
| 靜態場景極致光影 | 離線探針光場烘焙、8K 靜態陰影、CC0 PBR 壓 KTX2（注意桌面限定） | 05 Tokyo |
| 卡通賽車/休閒 | RoundedBox 倒角、Canvas 招牌字、Reflector 路面、前景框景 | 本檔前半 |
| 缺道具/貼圖/貼花 | CC0 素材庫挑件、記錄來源與授權、壓縮後用 | 06 CC0 素材 |
| 寫實人物/真人臉 | 臉貼圖＋五官起伏頭模＋獨立眼睛，NPC 三級 LOD | 07 人物真人臉 |
| 雪/沙漠/森林/水下/太空/洞穴/室內/白天都市 | 依環境對照表選色彩腳本、太陽仰角、霧與密度 | 08 環境分類 |
| 平台/飛行/基地建設/開放地形/俯視角/卡牌桌面 | 依玩法對照表定相機、讀圖性與細節花在哪 | 09 玩法分類 |
| 效能/手機/驗收 | 三級預算表、自適應解析度、降級順序、驗收清單 | 10 效能預算 |

## 資產管線選型

- **純程序化**：零首載、風格最統一，適合卡通與 jam；寫實高頻細節要靠 shader 補。
- **預烘焙模型庫打包**：離線做高面數模型，量化打包（Uint16 位置、Int8 法線、頂點色/材質編號、烘焙 AO）成單一二進位，執行期解包。Black Rain 與 Vespers 都走這條，是寫實路線的主流做法。代價是需要離線製作工具鏈。
- **GLB 外部模型**：最快，但要換掉材質統一風格、量測體積、確認授權與骨骼動畫（Railgun）。
- **CC0 素材挑件**：補 PBR、貼花、道具、Skybox；記錄素材 ID 與授權，AI 生成素材上架要申報（06）。

## GLB 載入管線（2026-12-20 補，方法學自 awesome-gamedev-agent-skills，Apache-2.0）

- **inspect 先行**：載入前先量測檔案（面數、貼圖數與尺寸、骨骼、動畫 clips、具名節點），再決定壓縮與 LOD，不要盲載。
- **三 decoder 掛法**：DRACO（幾何壓縮）、Meshopt（幾何+動畫壓縮）、KTX2（GPU 貼圖）依檔案實際編碼掛對應 decoder；decoder 路徑自架或釘版 CDN，不要用 latest。
- **複製角色用 SkeletonUtils.clone**，一般 clone 會讓蒙皮骨骼指向原模型，動畫全亂。
- **gltf-transform optimize 陷阱**：預設會合併/改名具名節點，程式若靠節點名找槍口、眼睛、掛點，optimize 後要驗證名稱還在，或關閉相關步驟。
- 載入後統一換材質/調 PBR 參數融入場景風格，量測首載體積，記錄來源與授權（06）。
- 範例：`examples/glb-loading.js`。

## 人物與射擊（跨作品共識）

- 部位判定用骨綁球/膠囊 hitbox，不用網格射線；爆頭、斷肢、跛行都從部位狀態衍生。
- viewmodel（第一人稱槍/手）獨立場景與相機，做全畫面最精緻，程序化姿勢處理瞄準、bob、sway、換彈。
- hitscan 為主，曳光/雷射用筆觸條帶（多層、像素等寬、淡出變細）表現，不要只畫一條線。
- 槍口光要照亮場景（事件光），這是射擊「進到世界裡」的關鍵。
- 音效可全程序合成（WebAudio＋卷積殘響），零音檔；或 Worker 預渲染變體後播放。

### 回饋量化表（game-feel，2026-12-20 補）

| 等級 | trauma 震屏 | hit-stop | 粒子 | 用在 |
|---|---|---|---|---|
| small | 0.15–0.25 | 30–50ms | 5–10 | 普通命中、拾取 |
| medium | 0.35–0.5 | 60–90ms | 15–30 | 重擊、擊殺 |
| large | 0.6–0.8 | 100–150ms | 40+ | 爆炸、Boss 受擊 |

- hit-stop 重疊取最大值不疊加；震屏用 real time 衰減（hit-stop 期間不凍結衰減）；提供無障礙開關可關震屏/閃光。

## 版本與渲染器規則（2026-12-20 更新）

- three.js 釘版 **r187**（importmap 用 three@0.187.0，不要 latest）；舊專案 0.160 寫法升級時注意：`Clock` 已廢棄改 `Timer`、小心負 delta、HDRLoader 改名、r155 後物理光照單位。
- pixelRatio 起始 1.25–1.5，依效能自適應（10），不要一律拉滿。
- **WebGPU 選型**：用自訂 GLSL shader 或 EffectComposer 後製鏈的專案用 WebGLRenderer；WebGPURenderer 只在全用 TSL/node material 且不依賴舊後製時考慮，兩者不要混。
- EffectComposer 後製鏈結尾必加 **OutputPass** 做色調映射與色彩空間輸出，漏加畫面會灰/過曝。

## 交叉引用

- 做遊戲預告片／發表影片：讀 launch-film skill（`~/workspace/custom-skills/launch_film/SKILL.md`）的導演方法論，本 skill 負責錄製的 3D 素材品質。

## References（逐作拆解）

做對應場景前先讀對應文件，每份含畫面觀察、做法拆解、優點、代價、適用對照表、實作步驟與不要照抄清單：

- `references/01-foundry-shift-destruction.md` — 競技場射擊與破壞假象（Foundry Shift）
- `references/02-vespers-cathedral-rpg.md` — 教堂 RPG 場景、人物與程序動畫（Vespers of the Drowned）
- `references/03-black-rain-zombie-fps.md` — 殭屍 FPS 街道、真實感與射擊回饋（Black Rain）
- `references/04-railgun-drone-ink-night.md` — 無人機射擊、墨線/夜間雙風格、怪物群（Laser Drone vs Spider Swarm）
- `references/05-tokyo-platform-realism.md` — 月台探索、烘焙光場與年代切換（Kōenji Station）
- `references/06-cc0-asset-sources.md` — CC0 素材來源與 Free Game 3D Assets 插件分析
- `references/07-realistic-characters-faces.md` — 寫實人物與真人臉（臉貼圖、皮膚、頭髮、NPC LOD）
- `references/08-environments.md` — 環境分類（雪、沙漠、森林、水下、太空、洞穴、室內、白天都市等）
- `references/09-gameplay-modes.md` — 玩法分類（平台、飛行、基地建設、開放地形、俯視角等）
- `references/10-performance-budgets-mobile.md` — 量化效能預算、手機觸控與驗收清單
- `references/11-astra-showcase-top20.md` — GPT-6.3 Astra 作品集遊戲與 3D 前十名分析（證據分級、Blender Python 管線、persistent mode）
- `references/12-procedural-audio.md` — 程序化音效與音樂（WebAudio 合成配方、空間音效、殘響、適應式音樂）
- `references/13-mengto-cinder-flight-optics.md` — MengTo Cinder Flight 光學正確（真實單位景深、體積散射、厚度透射、指針光源）
- `references/14-walzer-code-music.md` — Walzer 程式碼音樂引擎（幾行 JS 一首歌、intensity 適應式分層、授權紅線）
- `references/15-layered-scene-pipeline.md` — 八層場景建造管線（blockout→空氣，每層指標＋截圖驗收）
- `references/16-gamedev-agent-skills.md` — awesome-gamedev-agent-skills 缺口分析（版本釘選、GLB 管線、game-feel 量化、router）
- `references/sao-100-floors.md` — SAO 100 Floors 專案手冊精華（五階段位、八大鐵律、美術聖經、共用模組紅線、47/55/56 往 🟢 檢查清單）
- `references/17-modular-architecture.md` — 模組化架構鐵律（禁止單檔巨石、企業級分層目錄、config 集中、共用模組沿用、README 白話導覽、拆分安全流程與對照驗證）
- `references/18-scroll-shader-inspiration.md` — Scrolltide/React Bits 公開模式：捲動當時間軸、shader 氛圍層參數詞彙、提示詞分鏡寫法與付費紅線
- `examples/` — 可直接複製的範例程式（假光池、命中回饋池、墨線描邊、自適應解析度、Canvas 招牌）

拆解原則：只學做法與參數範圍，不複製對方程式碼與素材；標明證實與推測；畫面未親眼確認的作品在文件內明說。

## Available connectors

- [GitHub](/opt/hatch/connectors/github/CONNECTOR.md) for pushing the finished game to a public repo and GitHub Pages when the user asks.

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/hatch/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## AI 做遊戲流程教訓（PJ Ace 燒 1,000 美元經驗，2026-12-18 Jimmy 指定納入）

來源：@PJaccetturo 長文（2026-12-17），他睡前給 Astra 一張整座城市參考圖＋自動儲值，醒來燒 1,000 美元遊戲很差；後由 Shikhar（12 小時城市、1,300 萬觀看）給 GAME.md 修正。精華：

- **先做一條街，不要先做整座城市**：先選玩家第一眼的那一小段場景做到對，當之後所有內容的品質標準。參考圖給一棟建築正面、一個具體視角，不要給全景大圖。
- **灰盒能跑之前花 0 元**：互動先用灰色方盒做通（走近、開門、穿過、關門），驗證完才換漂亮模型；換模型保留隱形碰撞盒、樞軸移到鉸鏈。壞掉先換回灰盒，分辨是動畫、位置還是模型問題。
- **先鎖定角色再生成**：設計簡報先修正確認，才生成 3D；驗動畫時素體與著裝版同動作並看，腳都滑＝動畫問題，不用重生角色。
- **找已解決問題的人**：畫面不對勁不要泛搜，找拆解影片正好解決該問題的那 20 秒交給 agent 學。
- **預算算上討厭前六版**：好素材成本預估付好幾次；生成物面數要降到遊戲可用（範例 498 萬面→3 萬面）。
- **問清楚多少能真的玩**：每段展示標明可遊玩／腳本錄影／生成影片，別被自己的 demo 騙；第一天先定驗收標準（具體情境測試，不是看截圖）。
- **版本保留**：第二版更差要能拿回第一版；改一件事、比前後，不要一次全改。
- **先核大比例再看小細節**：畫面假先查結構比例，別被小裝飾迷惑；世界要有放下控制器也在動的東西（生命感）。
- **交付前 agent 自己驗證**：打開實際成品看過聽過再回報（他曾交付無聲錄音）。

## 人物生成工具參考：Humanoit（2026-12-18 Jimmy 指定納入）

來源：@azakhary 貼文（2026-12-16），MIT 開源 https://github.com/azakhary/humanoit ，瀏覽器版 humanoit.dev。Three.js 人體編輯器：解剖形體編輯、衣物建立與合身模擬、頭髮梳理、語音驅動臉部動畫、肌肉擠壓、牙齒/手腳特徵、虹膜細節，支援 Agentic MCP。瀏覽器可跑但需下載貼圖＋GPU helper（Apple silicon 上跑 Nvidia NeDO 模擬，未實測效能）。

用途定位：人物外觀參數化生成的參考實作，做 NPC 客製化／角色編輯器時先看它的參數模型與 MCP 介面；MIT 可合法取用，取用時記錄出處。

## UI 素材站視覺氛圍吸收（2026-12-18 Jimmy 指定 13 站）

只學模式不複製碼；授權：Magic UI MIT、React Bits/Animate UI MIT+Commons Clause（可用產品不可轉售元件）、RetroUI/Uilora 免費+Pro 付費、MetalForge 付費（29 EUR，部分免費）、60fps/Godly 僅參考、Uiverse 逐件授權不一。

- **背景氛圍分級**（React Bits/unlumen/Uilora）：粒子、網格、液態、鉻金屬、素描顆粒等背景 shader 只用在選單/結算/展示頁，遊玩中降到最低或關閉，避免搶操作注意力與效能。
- **Shader 質感庫思路**（MetalForge）：雨玻璃、全息箔、煙霧、液態島等效果做成可調參數的材質預設（滑桿調參→產碼），稀有道具卡/獎勵畫面用全息箔，場景氛圍用雨玻璃/霧。
- **文字動效**（Magic UI/React Bits/Animate UI）：標題逐字進場、漸層流動、描邊轉填滿（Uilora Stroke Fill），用在章節標題與勝利畫面；HUD 數字滾動計數不跳變。
- **微互動回饋**（unlumen/SmoothUI/ForgeUI）：圖示 morph、spring 物理統一參數、完成打勾描邊動畫；遊戲內按鈕按壓縮放+陰影收縮同步。
- **硬陰影可按感**（RetroUI）：選單按鈕可用主題色硬陰影+按壓位移，製造街機感；不套粗黑邊框到寫實場景。
- **捲動/鏡頭驅動揭示**（Vengeance UI/Godly）：選單捲動連動內容揭示、大字排版+圖片出血做章節選擇畫面。
- **動效細節參考**（60fps.design）：3D 吉祥物引導、卡片堆疊揭示、錯誤顏色脈衝，遊戲教學與結算畫面先來這找節奏。
