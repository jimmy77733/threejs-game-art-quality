# Tokyo Platform 真實感拆解：烘焙光場 + 程序建造的月台

來源：站台 https://norio.github.io/tokyo-platform/ ｜ repo https://github.com/norio/tokyo-platform
拆解依據：repo 原始碼（`src/*.ts` 約 52 檔 9,500 行、`scripts/bake*`、`scripts/textures.py`）+ 雲端瀏覽器實玩畫面觀察（2026-12-13）。標「證實」= 程式碼或畫面直接可見；「推測」= 由結構推論、未實測。

使用方式：做固定時刻、靜態、線性或半戶外場景（車站、月台、走廊、廢墟、淹水場景）前先讀本檔；
需要動態日夜、可破壞或開放世界時，本檔只有 batch 合併、Canvas 貼圖、後處理三節適用，其餘勿硬套。
數值皆為原作實測值，移植時依場景尺度等比調整，不要原樣複製座標常數。

**一句話結論**：真實感不是高面數模型，而是四層疊加——(1) 固定時刻離線路徑追蹤烘焙的 3D 探針光場 GI + 一盞 8K 靜態陰影太陽；(2) CC0 掃描 PBR 貼圖壓成桌面原生 BC KTX2；(3) 世界座標 shader 微細節（磚縫/磨損/鏽蝕/苔蘚）補幾何沒有的細節；(4) HDR 後處理鏈 + 水面 SSR/planar 雙路徑。場景全程序化建造、無 glTF、無人物（證實）。

## 畫面觀察（2026 vs 2126）

### 2026：黃昏月台
- 高架島式月台：中央鋼柱列 + 斜撐橫樑 + 波浪屋頂 + 日光燈/電纜槽/吊牌，透視強烈收束、柱列形成節奏；一側中央線電車（不鏽鋼 + 朱紅帶），一側月台門。
- 近景密度來自「資訊」：站名牌、鄰站、線名、出口牌、電子發車牌、時鐘皆可讀；販賣機罐裝可辨、長椅、回收桶、透明傘、海報、滅火器、緊急按鈕、警告貼紙。地面伸縮縫/排水蓋/污漬/磨耗、黃導盲磚、排隊箭頭、紅乘車標示齊全。
- 材質分明：塗裝鋼帶鏽刮痕、月台門金屬+玻璃+紅帶、列車拉絲+深窗（見座椅吊環剪影）、販賣機烤漆+發光窗。中遠景平塗立面+規則窗格，靠夕陽色調統一、不突兀。
- 光：17:24 低夕陽斜射、蜂蜜金橙，天空桃粉→淡藍空氣透視 + 輕 bloom；長影對角橫切、軟邊暖棕非死黑；屋頂下藍灰涼影 + 日光燈冷白 = 冷暖對比；地面 sheen 拉長高光，車窗/門玻璃反射金天。
- 全場無人 + 準時運作的發車牌 = liminal space 夢境感。寫實但高度美化（新海誠式背景 + 攝影測量混合感）。

### 2126：百年後同一月台
- 骨架不變、表皮全變：柱列/月台門/販賣機/站名牌位置一一對應，觀者可逐項對照「同一物件的命運」——全作最有力的美術設計。
- 屋頂破損裸桁架、陽光灌入；吊牌傾斜褪色；植被接管（藤/草/苔/樹穿屋頂）；軌道淹成池塘（蘆葦/睡蓮）；道具遺跡化逐項具體（販賣機鏽破、長椅腐倒、門玻璃碎、鋪面龜裂被根撐開）。
- 光：盛夏正午蔚藍白雲、冷白光；樹冠斑駁光取代幾何長影；積水精確鏡射藍天/雲/傾斜站名牌/桁架——反射是全場最「貴」的效果。
- 色彩敘事：金橙+藍灰（人造秩序/黃昏/懷舊）→ 綠+藍+白（自然秩序/正午/重生）；密度來源由資訊換成生態，密度相當、只換主角。氛圍明亮療癒，非恐怖末日。
- 按 T 切年不是跳切：年份滾動 + 半透明溶解 morph 數秒，轉換本身就是敘事手法。
- 未驗證：月台兩端/樓梯站房/對向月台近景/車廂內/動物動態/音效（自動化無法長按 WASD，以出生點環視為主）。

## 做法拆解

### 1. 程序建造（無模型資產管線）
- 入口 `src/model.ts: buildModel()` 依序 deck→canopy→rails→city→station，穿插 `yieldPage()` 防載入凍結；建造時同步登記碰撞盒。
- 基礎零件 `src/parts.ts`：`box()` 共用單位 BoxGeometry 縮放；`slab()` RoundedBoxGeometry（segments=1）依尺寸快取——倒角只給看得見的邊；`rod()` 共用單位圓柱兩點定義（欄杆/管線）；`ball()` 低面數球 12×8；`paint(color,rough,metal,emissive)` 材質依參數快取共用（batch 合併前提）；`label()` Canvas 2D 畫招牌→CanvasTexture（sRGB、anisotropy 8，glow 時兼 emissiveMap）；`random(seed)` 固定種子 LCG 讓散佈可重現、bake 與執行期同一場景。
- 細節手法：導盲磚凸點 InstancedMesh 分段成列（每列 40×25）避免包圍球永不剔除；地面標字 Canvas 畫完用 destination-out 隨機擦除做磨損；架線做真實幾何（接觸線水平、之字偏移、吊線跟承力索垂度）；座椅以封閉側面輪廓掃掠成淺碗形；遠景城市「一棟一盒」+ Canvas 立面 atlas（一 tile 一 bay，albedo/ORM/emissive 共用 UV，亮燈 6%）；列車內部幾何在染色滑門窗後延續、非空殼。
- 優點：體積小、可參數化、年代變體共用幾何。代價：每件道具都要寫程式；複雜有機造型（人物）不在舒適區。

### 2. 探針光場烘焙（真實感核心，最值得學）
- 產物：`public/daylight.bin` / `afterlight.bin` 各 4.0MB；`Uint16Array` half-float，長度 = cells×24，載入成 `Data3DTexture`（寬 = cells.x×6）。每探針存 6 方向 lobe（±X/±Y/±Z）× RGBA。
- 網格 `src/daylight.ts`：`cells=(32,12,224)`、`origin=(-7.75,-0.75,-55.75)`、`pitch=0.5m`，覆蓋約 16×6×112m——只鋪玩家活動帶，不是全場景。先量體積：探針數 ×24×2 bytes。
- 烘焙器 `scripts/bake.mjs` + `bake.ts`：Vite + Playwright headless Chrome（`--enable-gpu`）在瀏覽器 GPU 上跑，非 Blender/CPU。`geometryOf()` 只收不透明無 alphaTest mesh，略過 InstancedMesh/玻璃/葉片/次公分配件；每三角形 albedo = 材質色×貼圖平均色（Canvas 縮 1×1）×頂點色，emissive 存 alpha；`three-mesh-bvh`（devDependency，不進 runtime）加速求交。
- 路徑追蹤：每探針 384 條 Fibonacci 方向、最多 3 反彈：天空 HDR 輻射（clamp 3.2）+ 太陽直射可見性 + emissive 命中 + albedo 衰減；2126 加淹水消光；探針埋在幾何內的第一反彈背面近距命中丟棄防污染。`integrate()` 依 |方向分量| 加權分進 6 個 clamped cosine lobe 轉 half-float。每 pass 384 探針，共 86,016 探針 → 224 pass（推算）。烘焙用原始 HDR/JPG 不用 KTX2，避免 BC 誤差進光場。
- 執行期 `src/materials.ts: lightField/diffuseRadiance(pos,n)`：沿法線偏移 0.185m 防漏光，三 lobe 依 n² 加權混合（簡化 irradiance volume，無可見性項）；`stationLight()` 探針範圍外平滑過渡到解析環境色防硬切。注入：`lightMaterials()` 用 `onBeforeCompile` 改寫所有 MeshStandardMaterial，在 `lights_fragment_maps` 後把 `iblIrradiance` 換成探針光場（2126 ×1.28）——用烘焙 GI 取代內建 IBL 漫反射，保留直射/陰影/高光。
- 動態物假陰影 `passingShadow`：靜態 shadow map 不含移動列車，shader 內解析式盒體求交投影到軌道/對面月台。
- 太陽 `src/illumination.ts: illuminate()`：每年代一盞 DirectionalLight，顏色即輻射功率（2026 `solarPower=(15.8,9.18,4.77)` 暖橘、2126 `summerPower=(9.6,9.26,8.12)` 近白）；方向與天空 HDR 太陽盤、探針烘焙、水面共用同一常數——**光源方向全域單一真相**是便宜的真實感關鍵。Shadow map 寬 min(8192, maxTextureSize)、高一半、PCF、`autoUpdate=false` 只渲一次，渲完釋放 color 只留 depth（給體積光/塵埃/水面取樣），normalBias 0.008、radius 1.58。
- 反射探針：啟動時月台中央 CubeCamera 拍 384px（含 emissive 與烘焙反彈）→ PMREM 256px，`environmentIntensity=0.88`，主要供玻璃/拉絲金屬鏡面反射（推測，依注入點判斷）。

### 3. KTX2 貼圖管線（桌面原生 BC，零轉碼）
- 離線 `scripts/textures.py`：KTX-Software CLI + ispc_texcomp + Pillow/numpy。顏色 BC7 sRGB、alpha 塞 roughness（`_rough_` G 通道）或 AO；法線 BC5（只存 XY）；天空 HDR BC6H 只存 1 mip（shader 明確 LOD 0）。mip 自行生成：顏色 linear 平均、alpha/法線保持線性；垂直翻轉預先做進像素；zstd level 14 傳輸壓縮。產物 15 檔約 50MB（2K 表面 4–5.3MB、1K 1.2–1.4MB、天空 summer 7.2MB）。
- 執行期 `src/ktx.ts`：不用 KTX2Loader/Basis，自寫解析（ktx-parse）+ ZSTD 解壓直接建 CompressedTexture，無 RGBA 中繼、無 runtime mip。`concrete()` 同圖兼 map 與 roughnessMap，shader 偵測後直接用 `sampledDiffuseColor.a` 省取樣；`paving()` UV 以公尺依世界座標鋪設、多段地面紋理連續不斷縫。anisotropy 8。
- ⚠️ 硬體門檻：啟動檢查 `EXT_texture_compression_bptc` + `EXT_texture_compression_rgtc`，缺了直接 throw——放棄行動裝置換零轉碼與品質。BC7/BC6H 多數行動 GPU 不支援（推測為桌面限定主因）。

### 4. Batch 合併與可見性（效能骨架）
- `src/batch.ts: batchScene()`：無貼圖純色漆面（無 map/emissive/transparent/vertexColors/normalMap 等）全併成一個 `paint` 批次——顏色進頂點色（Uint16 正規化），roughness/metalness 量化 0.1 步進塞進未使用 UV 通道（Uint8），shader 以 `flat varying` 還原。光漆面車站上百萬頂點仍是一個 draw call；CPU 合併分段 yield 防卡。法線 Int16、索引依頂點數選 Uint16/32、鏡像自動翻繞序。InstancedMesh/多材質不合併。
- `src/visibility.ts: sectionStation()`：大 mesh（索引 >24,000）不切幾何只重排索引，依空間格（128 列×10 欄）排序三角形共享頂點緩衝，每欄子 mesh 以連續 drawRange 表示可見性；每幀 frustum 對 span 包圍盒二分裁剪。renderOrder 人工分層（地面 -3、漆面 -2/水下 1、植被 2、遠景 3）先畫遮擋者減 overdraw。導盲磚依螢幕尺寸切 10/6/4 邊 LOD。剔除在靜態陰影與反射探針拍完後才啟用，否則鏡中缺畫面外物件。
- 其他：`reversedDepthBuffer:true`（近平面 0.045m 仍不 z-fight）、要求 `EXT_color_buffer_float`、FOV 依 aspect 52–67、載入後預編譯雙年代 shader；解析度上限 min(1.6, DPR, √(3.5M 像素))，反射/光束/模糊 0.75/0.54/0.5 倍；靜態矩陣全凍結。

### 5. 水面 SSR vs planar（全螢幕 pass，非 mesh）
- 兩層水：軌道 `trackLevel=-0.5`、水窪 `puddleLevel=0.008`。`optics.ts` water quad + `water.ts: shallows` 用 depth 重建世界座標判斷水下/水窪遮罩再合成。2126 按 F 切換，預設 SSR。
- SSR `screenReflection()`：40 步步進（步長漸增至約 59m）、穿越二分細化 5 次、厚度門檻隨距離放寬、剪影深度跳躍拒絕防前景拉糊；螢幕外破洞由 PMREM 探針（LOD 0.95）兜底。免額外場景渲染、含動態物，但掠射角易拉伸（取捨為推測）。
- Planar `reflectionView()` + `reflectionBounds.ts`：兩面鏡各渲一次（鏡像相機，track 0.75×、puddle 0.54× 解析度），`reflectionFloor` uniform 讓材質 discard 水位以下像素等效 clipping plane；預切反射矩形（軌道每 3m 一段 + 水窪掃描 pool 矩形），每幀投影算螢幕範圍設 scissor 只渲那塊，邊界依波浪斜率外擴——**planar 成本可控的關鍵**。SSR 模式不分配鏡面 target。資訊完整視差正確（低水位鏡看得到擋土牆/車底，SSR 做不到），但每鏡一次場景渲染、反射不含後處理。
- 水體合成：Fresnel（F0≈0.024、冪 4.7）、折射拒絕跨水線取樣、Beer-Lambert 消光 `(0.66,0.28,0.19)` 染青綠、太陽高光雙瓣（pow 1860+140）、距離霧混色。焦散 `ripples.ts: waveTexture()` CPU 26 組正弦波合成 384² 可平鋪（RG 斜率、B 焦散），雙層漂移相乘，調制水底 albedo 不疊白光。腳步漣漪 `splash()` 6 衝量環形緩衝，CPU/GPU 共用 `waterMargin()` 水窪形狀函數——踩的與看的一致。

### 6. 年代切換與世界座標老化 shader
- 雙場景常駐：`scene`（2026）與 `later`（2126）各自太陽/天空/探針/PMREM/塵埃，切換不載入不重建；代價雙倍記憶體與預編譯（推測）。
- `futureModel(raw)` 不重建：在同一 raw 幾何上 `damageRoof→afterStation→afterRails→afterCity→reclaim` 拆移改造再 batch，克隆材質熄滅 emissive（強 emissive 壓至 3.8%）。先凍結現代幾何、廢墟版再拆——無縫對位前提，步行空間相同。
- T 鍵 `transit.travel()`：`transit.age` 3.35 秒平滑 0↔1，過渡期同幀渲兩世界到 present/ruins target，`chronology.ts: timeFront` 合成：侵蝕雜訊不規則前緣、alpha 存視距讓遠景先變近景後變、前緣橘輝光+色散。靜止時只渲一世界。另有列車觸發 14.65 秒日蝕穿越事件（`transit.advance()`，天空/材質/霧/鏡頭共享 `transit.field` uniform，列車時鐘與真實時間分離）。`?year=2126` 直接從未來開始。
- 老化不靠新貼圖：`patina.ts: agedSurface` 世界座標 triplanar（依主導法線軸選投影面），程序化 `decayMap()` 1024²（分支裂紋+8 階 value noise，R 風化/G 裂縫/B 隨機）驅動褪色、掉漆露鏽（rusty_metal_04）、苔蘚（concrete_moss）、落葉堆（forest_floor）、水線生長；法線螢幕梯度擾動，rough/metal 同步改。老化依高度/朝向/水線自動分佈，不用新 UV。
- 微細節同理：`pavingDetail` 磚縫/倒角依 `fwidth` 過濾到像素尺度（遠不閃、近毫米縫）、每磚隨機色差；`scuffMap()` Canvas 2048² 拖痕/刮痕/腳印；`agedMetal` 污漬鏽蝕基部積垢。幾何是盒子，表面不是。
- 後處理 `optics.ts`：4x MSAA HDR frame + float depth、體積光束（shadow map 32 步 raymarch）、接觸陰影 SSAO（18 tap，僅 2026）、5 級 bloom（threshold 0.69）、運動模糊（深度重投影）、鏡頭畸變/色差/暗角/星芒鬼影、自訂 filmic `shoulder()` 高光去飽和 + 分年代調色 + 顆粒，曝光 1.08/1.15。天空 `skyDome` 重映射太陽對齊光源，HDR 只供雲形結構。塵埃 `dust.ts` 2300 顆僅朝太陽前向散射亮起且取樣 shadow 被遮擋——低成本空氣感。

### 7. 真實感來源排序（機制證實、排序推測）
1. 烘焙 GI 探針光場：雨棚下、柱後、軌道溝的間接光顏色與遮蔽，空間變化是照片感主因。
2. 單一太陽真相 + 8K 靜態陰影：天空、直射、烘焙、水面高光方向全一致，長影軟邊暖棕。
3. 掃描 PBR + 世界座標微細節：幾何是盒子但表面有磚縫、磨損、鏽蝕、苔蘚的毫米級訊息。
4. HDR 後處理鏈：光束、接觸陰影、bloom、filmic shoulder 把高光壓成攝影感而非遊戲感。
5. 天空自訂合成 `skyDome`：重映射太陽位置對齊光源，黃昏漸層與夏季藍天分離調色，HDR 只供雲形/亮度結構，不直接貼全景。
6. 空氣感：2300 顆塵埃前向散射 + FogExp2 依年代/夜幕調色調密度，遠端被金光或霧吞沒。
7. 生活痕跡密度：近景每公尺都有可辨識物件（招牌、海報、販賣機、時刻表、空調格柵、水塔天線），遠景立面貼圖維持密度。
8. 水與植被物理一致性：同一水窪函數供腳步聲/漣漪/遮罩；葉片透射散射 `leafScattering` 逆光透亮；睡蓮真 3D 造型掠射角與鏡中不穿幫。
反例：把這套搬到動態日夜或可破壞場景，排序前兩名立刻失效，剩下只是普通 PBR 場景。先確認場景性質再投資烘焙。

### 8. 密度分配原則（由畫面觀察歸納）
- 近景（0–5m）給可讀資訊：文字、標示、商品、貼紙、磨損——玩家會湊近看，解析度與正確性都要夠。
- 中景（5–30m）給材質分工與節奏：柱列、門框、長椅、販賣機的材質對比與重複節奏撐構圖。
- 遠景（30m+）給剪影與色調：平塗立面、規則窗格、樹貼圖，靠夕陽/霧統一，不浪費面數。
- 雙狀態場景兩邊密度總量相當、來源互換（資訊↔生態），切換時畫面不空、不爆。
- 無人 + 運作中的設備（發車牌、停靠列車）製造 liminal 感，零角色成本換氛圍；但需要角色的遊戲不能這樣偷。
- 影子當構圖主角：低太陽長影對角橫切地面，比多放道具更便宜地製造深度與時間感。

## 優點
- 即時成本近乎零的真 GI：雨棚下/柱後/軌道溝的間接光顏色與遮蔽是「照片感」主因，hemisphere/ambient 給不出。
- 靜態陰影敢開 8192×4096（只渲一次）；單一太陽真相讓天空/直射/烘焙/水面全一致，零成本一致性。
- 瀏覽器內烘焙免 Blender 管線；程序建造 + batch 讓上百萬頂點一個 draw call；Canvas 貼圖零外部素材可參數化做磨損。
- 雙年代共用幾何對位、老化 shader 免新貼圖；SSR/planar 可切換比對，選擇權交玩家等於承認兩者各有破綻。
- 授權友善：程式碼 MIT、素材 CC0（見代價節），可直接借並保留聲明。

## 代價與風險
- ⚠️ **KTX2 桌面限定**：`ktx.ts` 硬性要求 BPTC/RGTC，缺了直接 throw，iPhone/行動瀏覽器會啟動失敗。目標含行動裝置必須改 Basis/ETC2/ASTC，不可照抄門檻。貼圖 50MB + 探針 8MB 首載慢，需載入畫面分段 yield；KTX 工具鏈（KTX-Software + ispc_texcomp）repo 未含，`.cache/texture-tools` 取得方式未說明（未確認）。
- 真實感綁死「固定時刻 + 靜態場景 + 線性長廊」：動態日夜、可破壞場景、開放世界大範圍會讓探針烘焙與靜態陰影失效或成本爆炸（推測）。場景/光照一改要重烘；探針覆蓋範圍須先規劃。
- 雙場景雙倍記憶體/預編譯、過渡期雙倍渲染；HDR target + float depth 要求、後處理每 pass 要調參，行動裝置吃力。
- Shader 常數多寫死 Kōenji 座標（水位/月台寬/探針範圍/燈管位置），移植必須參數化。人物/有機造型不在程序建造舒適區。
- 授權：程式碼 MIT（Copyright 2026 norio）借用須保留版權/授權聲明；素材 CC0（Poly Haven 天空與表面、Wikimedia 海報、Freesound 水窪聲，`CREDITS.md`）可商用免署名，但建議比照記錄來源。站名/標誌商標意象不在 CC0 範圍，推測不可直接複製到公開作品（未查證，保守處理）——學排版密度即可。
- 未確認：實測 FPS/載入時間（效能判斷由結構推測）；`scripts/profile.mjs`/`capture.mjs`/`return.mjs` 未細讀；音訊與步行物理未拆解。

## 適用場景與模式

| 方法 | 適用場景/模式 | 優點 | 代價 |
|---|---|---|---|
| 探針光場 bake | 固定時刻室內/半戶外探索、車站/月台/廢墟、淹沒月台類 FPS | 即時零成本真 GI、瀏覽器內烘焙 | 改光重烘、覆蓋先規劃、需 GPU Chrome+BVH |
| 單一太陽 + 8K 靜態陰影 | 任何固定時刻靜態場景、黃昏/正午定格 | 一致性免費、陰影敢開最大 | 動態日夜失效 |
| KTX2 BC 管線 | 桌面優先 Three.js、GitHub Pages 大場景 | 零轉碼、VRAM 省 4–8 倍、alpha 塞 roughness | 放棄行動 GPU、工具鏈自備、檔案大 |
| paint batch 合併 | 程序化盒子建造：城市/基地/室內 | 百萬頂點一 draw call | 只限無貼圖純色、量化 0.1、合併後不可動 |
| 索引排序 drawRange 剔除 | 線性長場景：月台/走廊/街道/峽谷 | 不切幾何共享緩衝、4m 級粒度 | 實作複雜、與反射 scissor 耦合 |
| SSR+探針兜底 / planar+scissor | 淹水/水窪/濕地面/冰面 | 雙路徑可切換、planar 成本被 scissor 壓住 | 需 depth 重建基礎建設 |
| 世界座標老化 shader | 廢墟/末世變體、雙年代、恐怖場景 | 免新貼圖/UV、依高度朝向水線分佈 | 常數寫死場景、移植要改 |
| 雙場景 + timeFront 合成 | 年代/季節/夢境切換、回憶閃回 | 過渡是畫面事件、靜止零額外成本 | 雙倍記憶體、過渡雙倍渲染 |
| Canvas 程序貼圖 | 招牌/海報/立面/磨損/葉 atlas | 零素材、參數化、可擦除做舊 | Canvas 繪圖程式碼量大、字體依系統 |
| 塵埃前向散射 | 黃昏/逆光/室內光束 | 2300 點極低成本空氣感 | 需 shadow depth 取樣配合 |
| HDR 後處理鏈 | 要電影感的任何作品 | 光束/接觸陰影/bloom/鏡頭一包 | HDR+float depth、逐 pass 調參 |

不適用：動態日夜循環、可破壞/可建造場景、開放世界、人物為主的場景、行動裝置優先（KTX2 與後處理都吃力）。

## 實作步驟清單
1. 先定時刻與太陽常數：一組 `sunDir/solarPower` 供天空/直射/烘焙/水面共用。改時刻=全重烘，先想清楚。
2. 程序建造 + paint 材質快取：parts 四件套（box/slab/rod/ball）+ `paint()`，建造同步登記碰撞；先剪影與密度，表面細節後補。近景資訊密度（招牌/標示/道具）優先於遠景面數。
3. batch 合併：場景定型後 `batchScene` 先壓 draw call 再談畫質；長場景再加索引排序剔除。
4. 靜態陰影一次渲 + PMREM 探針：`illuminate()` 簡化版（autoUpdate=false、CubeCamera 拍場景）。
5. 探針光場 bake：活動帶鋪 0.5m 網格（小場景可 1m），先算探針數×48 bytes；移植 BVH 路徑追蹤，384 方向可先降 128 試（推測品質可接受，未驗證）；`onBeforeCompile` 把 iblIrradiance 換成光場。
6. PBR 貼圖：Poly Haven CC0 下載 diff/nor/rough 並記錄來源；桌面走 KTX2 BC，行動改 Basis/ETC2/ASTC。
7. 世界座標細節 shader：地面磚縫/磨損 → 老化（agedSurface 思路），注入標準材質保留光照模型；常數全部參數化。
8. 後處理：HDR frame + bloom + filmic shoulder 先上；光束/接觸陰影/運動模糊依效能預算逐個加，解析度上限與分級解析度先設。
9. 水面：先 SSR + 探針兜底，有餘力加 planar + scissor 並給切換鍵比對；CPU/GPU 共用同一水窪形狀函數。
10. 雙年代（如需要）：共用幾何先凍結、變體在副本改造、雙場景常駐 + 前緣合成、預編譯兩邊 shader；骨架不變表皮全變，密度來源互換但總量相當。

## 不要照抄
- `ktx.ts` 桌面硬體門檻：含 iPhone/行動目標會直接啟動失敗（證實 throw）。
- 寫死座標的 shader 常數（水位、探針範圍、燈管位置）：Kōenji 專屬，移植必須參數化。
- 站名牌/招牌設計本身：商標意象風險（推測），學排版與密度即可；借 MIT 程式碼保留聲明、CC0 素材記錄來源。
- 50MB 貼圖 + 8MB 探針的載入體積原樣搬：先做載入畫面與分段 yield，行動版先降解析度/換格式。
- 為了真實感硬套固定時刻烘焙到需要動態光照的遊戲：先確認玩法不需要日夜/破壞/大範圍移動，否則整套失效。

## 驗證清單（套用後逐項檢查）
- [ ] 太陽方向在天空、直射光、探針烘焙、水面高光四處一致，截圖對照影子方向與太陽盤位置。
- [ ] 探針覆蓋玩家全部活動帶，邊界外過渡無硬切；柱後/棚下間接光有顏色變化而非均勻 ambient。
- [ ] 靜態陰影只渲一次且解析度夠，動態物有假陰影補丁不漂浮。
- [ ] draw call 數量與合併前對照；長場景剔除後反射鏡中不缺畫面外物件。
- [ ] 貼圖格式在目標裝置實測啟動（尤其行動 GPU），失敗時有降級路徑而非 throw。
- [ ] 世界座標細節遠處不閃爍（fwidth 過濾）、近處有毫米級縫與磨損；老化依高度/朝向/水線分佈合理。
- [ ] 水面 SSR 與 planar 同角度截圖比對：破洞、拉伸、視差各自可接受，切換鍵可用。
- [ ] 雙狀態切換過渡無載入卡頓（shader 預編譯），兩邊密度相當、骨架對位。
- [ ] 首載體積與載入畫面進度實測；CC0/MIT 來源與授權記錄齊全，商標意象已避開。
- [ ] 真實裝置 FPS 與截圖與參考作並排自評，未確認事項（音效、遠端區域、行動效能）明列不誇大。
