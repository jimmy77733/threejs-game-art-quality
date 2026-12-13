# Railgun Drone：GLB 換材質雙風格、ink 描邊與夜間假光

來源：https://railgun-drone-game.vercel.app/ （Laser Drone vs. Spider Swarm）
拆解依據：本機鏡像程式碼（`js/*.js`、`assets/*.json`，GLB 僅盤點檔名/大小與載入方式，未解析二進位）＋雲端瀏覽器實玩畫面觀察。
標記：(證實)=程式碼/JSON/畫面直接可見；(推測)=由命名、註解或數值推論，未實跑驗證。下文未特別標記者多為證實，推測與缺口會明說。

一句話結論：**離線烘焙的 GLB 資產只當幾何與貼圖來源，材質整套換掉，同一批 mesh 同時服務白天 ink 漫畫風與夜間寫實風（N 鍵切換，預設夜間）**；真實感不靠 PBR，靠冷暖對比、濕反射條紋、體積光霧與噪聲磨損，ink 感靠後處理描邊加烘焙墨色貼圖。

## 畫面觀察

- 一點透視大道舞台：濕街向中央消失點延伸，遠景拱門/尖塔剪影，左右高架桁架與混凝土高架、路燈排退入霧，前景鏽車框景；敵人由中央霧、兩側廢墟、高架與路燈方向湧入。
- 無人機：膠囊大頭＋方盒軀幹鉚釘、一黃一青燈、X 形四導管風扇、電池箱與天線，玩具模型感；蜘蛛攀附貼機身，滿 3 隻拖墜。
- 蜘蛛：圓角方盒身、巨大單眼紅光（全畫面最飽和 accent）、關節盤、分節爪足；遠看只剩紅眼光點，壓迫感來自數量加紅眼。
- 夜間：近黑藍灰，鈉燈琥珀光錐穿霧，濕瀝青破碎鏡面反光拉長高光，紅眼在路面留倒影，細雨，前景水窪 specular 閃爍；暗部幾乎全黑，靠燈、紅眼與機身燈做視覺錨點。
- 白天墨線：同幾何同構圖，白紙石墨素描，粗輪廓加交叉排線加灰階紋理，光暈、雨反光與霧體積感消失，反而暴露模型結構。結論：同一場景的材質/光影開關，夜間靠光影掩蓋低面數。
- HUD：右上半透明面板、四角取景框，準星青白（夜）/墨黑（白天）隨模式換色。
- **未捕捉到雷射光束本體與命中特效**：實玩多局每局約 10 秒即被攀附拖下，KILLS 為 0，截圖未拍到光束顏色、粗細與命中回饋；音效與後期波次亦未驗證。以下射擊效果全以程式碼拆解為準，不要當畫面證實。

## 做法拆解

### 1. GLB 換材質雙風格（核心架構）

資產盤點：環境 `crab-dystopia-env.glb` 5.52MB、無人機 3.10MB（skinned）、蜘蛛 1.87MB（27 骨、7 clips、LOD 6,368 tris，源模型 59,082 tris，rig-meta 註記）、gibs 1.32MB（10 種部件）；`main.js` 頂層 `Promise.all` 一次並行載 3 JSON＋4 GLB＋2 JPG，全載完才建場景，無串流。

- GLB 只當幾何＋貼圖，材質全換：白天降級 `MeshLambertMaterial({map})`，無 map 者 `MeshBasicMaterial`；夜間換自寫 ShaderMaterial，只取貼圖 R 通道當墨色/反射率 `paint = texture.r`。
- 貼圖近灰階墨稿，所以只取 R 通道就夠；彩色遊戲不能直接套這招。(推測：由程式只取 map 與 R 通道反推貼圖性質)
- 夜間 `createNight().bind()` 依 kind 分 ROAD/STREET/WRECKAGE/DRONE/SPIDER/DEBRIS/WINDOW，`setEnabled()` 批量 swap，兩套材質都保留，切換即時。
- 程序化只做殘骸層、路面、特效、雨霧天空與全部夜間 shader；主體造型與烘焙質感來自離線建模（Blender，rig-meta 有座標對應公式）。

### 2. ink 描邊後處理（`render.js:createRenderer`）

三 pass：陰影 → tones（正常渲染到 RT）→ edges（`scene.overrideMaterial = MeshNormalMaterial`＋DepthTexture，floor/FX 用 layer 排除）→ 全螢幕 quad 合成。

- 雙邊偵測：深度二階差分 `depthStepAt()` 抓輪廓邊，法線夾角＋alpha 差 `creaseAt()` 抓形體折線；起始閾值約深度 0.035~0.09、折線 0.22~0.42。
- 線寬隨距離縮放 `scaleByDistance`（以無人機距離為 refDist，clamp 0.22~1.25），近粗遠細如鋼筆；雙半徑取樣插值讓線寬連續。墨色是原色乘暗 `colour *= 1 - ink*tone.a`，不塗黑，保留色相。
- 霧寫 alpha：改寫 `THREE.ShaderChunk.fog_*`，霧化依世界 z（前方 smoothstep 34→168 平方曲線），可見度寫進 alpha；合成時霧區透出圓柱全景天際線圖（半徑 900、張角 44°，`skylineAt()`），描邊乘 alpha 自然淡出。霧色=紙白 `#fbfaf6`，場景像畫在紙上消失。
- 光照極簡：DirectionalLight 2.3 暖白＋HemisphereLight 1.75，Lambert、無 PBR、無環境貼圖；質感全靠烘焙貼圖墨色排線。
- 效能取捨寫死：MSAA 關（samples 0，描邊定義輪廓不需要）、DPR 上限 1.5、自適應 renderScale（平均幀 >19ms 降至最低 0.75、<17.2ms 回升）、陰影圖 1024 且 shadow camera 緊貼可見大道（x±46、z -118..22）保 texel 密度。

### 3. 夜間假光（`night.js`＋`night-lights/weather/combat.js`）

一個共用 shader＋`#ifdef` 分支，uniforms 全域共享（燈、scroll、時間、雷射原點/軸/落點）。光源全解析式，無 PointLight。

- 假鈉燈陣列：4 盞燈座標硬編碼（`fixtures`，左右錯位），shader 算錐形光池＋Lambert＋高光 gleam（`lightSurface()`），以 bay 為週期 `closestLamp()` 找最近一盞，高架下衰減 0.07 模擬遮擋；月光 DirectionalLight（陰影 1536）只供 shadow mask。
- 燈斷路器閃爍：`lamp-cycle.js` 16 秒週期三段斷電 110/550/140ms，同步表面光、光束、雨與電火花，`onCut` 回呼觸發音效。
- 材質重建：基底藍灰梯度（依 n.y、rim、diffuse）＋刮痕噪聲（weather 貼圖 b 通道）＋冷 rim＋Blinn glint；無貼圖面當 WINDOW 程序生成亮窗格（hash 機率＋窗框）；牆面 patina/fleck 噪聲、高架下漏光、濕屋頂、橋面唇邊光；無人機 LED 座標硬編碼判距。
- 濕路面不用反射探針：`wetSurface.reflection()` 把光源沿鏡面反射射線投影到路面，依粗糙度拉長成條紋；`wetness()` 噪聲分水窪/石粒/粗糙度。鈉燈、雷射落點、蜘蛛紅眼都在路面拉倒影條紋，接觸陰影貼圖壓暗車下路面。
- 大氣：`weatherMap()` 程序化 512² RGBA 噪聲（四通道存雲/浮雕/細粒/隨機）；天空 shader 風捲雲 domain warp＋天際線墨密度壓暗；蒸氣 32 個 instanced billboard、雨 14,500 instanced 小片（近燈變鈉色）、燈光束 instanced 切片 billboard。
- 後處理 `createFinish`：帶深度 RT → 沿視線 12 步積分雷射體積散射（`beamAt` 錐體、jitter 去環紋）→ 1/4 解析度 bloom（8 方向雙半徑）→ 暗角、依亮度調色（藍鋼/橙鈉分離）、高光 roll-off、噪點 dither。
- 真實感配方：冷暖對比（鈉橙 vs 月藍/雷射青）＋濕反射條紋＋體積光霧＋噪聲磨損＋陰影＋bloom/調色，每項便宜可控。

### 4. 無限大道 bay 回收（`street.js`/`wreckage.js`）

- `config.js`：`TILE=64, TILE_COUNT=4, LOOP=256, RETREAT_SPEED=4.5`。玩家不前進，街道 4.5u/s 後退，bay 中心 `euclideanModulo` 包回迴圈，霧（z -34→-168）遮回收點。
- 座標雙軌：地面座標 `gz = worldZ + scroll`，蜘蛛/屍體/gib/殘骸活在 gz 空間跟街道退，渲染 `z = gz - scroll`；無限捲動加持久屍堆不用搬物件。
- 環境 GLB 合併：遍歷 mesh 烘 `matrixWorld` 進 geometry，依（外觀 key、castShadow）分組自寫 `mergeGeometries()`，每組一個 `InstancedMesh(count=4)` 只差 z 平移；霧外 bay 不給 instance。註解稱 draw call 降約 3.8 倍。
- 陰影分級：`NO_CAST_SHADOW` 低矮/遠景（遠景結構、路緣、瓦礫）只接收不投射。
- 可行走表面離線烘焙：`street-surfaces.json` 73×65 高度圖（1u 格）＋表面代碼，三層甲板 ground/subway（軌面 y=21.55）/viaduct（橋面 26.5）；射線不用 mesh raycast，`rayHit()` 步進 0.7~1.0u＋二分精修 7 次查高度圖/盒體。
- 殘骸層每 bay 不同打破重複：種子亂數 `seeded(421)`，原語 `block/rock/spill/bike/overturnedCar`（複用 env 車幾何逐頂點 crush 變形）/`cybertruck`（全程序化皮卡）；材質編碼把 tone 寫 vertex color、`(tone, metal)` 寫 UV 兩通道供夜間 shader 分支，一份幾何兩套外觀。
- 視覺=碰撞一條龍：`roadSurface().stamp()` 把殘骸三角形光柵化成 0.5u 高度場（96×512），供站立/射線、`buildClearance()` 無人機最低飛行高度、`contactMap()` 接觸陰影貼圖。
- 路面單張 Plane（170×296）自寫 shader，asphalt 世界座標取樣、scroll 以 `mod(scroll, TILE)` 平移永不跳格，放 `FLOOR_LAYER=1` 不進描邊 pass。

### 5. 無人機程序姿態（`drone.js`，無 clips）

- 骨骼命名即功能：`gimbal_ul/ur/ll/lr`、`rotor_*`（對角反轉 28rad/s×rpm）、`head`、`gun_turret`、`upper_arm/forearm/hand.L/R`；擬人機體雙手握砲塔握把。
- 雙關節手臂 IK：`reach()` 餘弦定理兩段 IK 追蹤握把；`gripsReachable()` 檢查可達，砲塔轉角不可達就二分回退 7 次，瞄準受手臂長度約束（左右不對稱 0.3/0.19）。
- 槍口自動偵測 `findMuzzle()`：掃頂點 skin weight 找歸屬 gun_turret 的點，取最前端面上下兩群質心=雙槍口，換模型不用手填座標。
- 手感靠彈簧群：`Spring` 類 17 個彈簧（pitch/roll/recoil/gimbal/sway/kick/slide/glance/lean/bow/nod…），240Hz 子步進；機身 bank、雲台反傾、頭 glance/lean/bow、閒置呼吸多週期正弦；rpm 依爬升/下降/橫移 1.35/0.8/1.08。
- 瞄準分工：機身吃 80% yaw/70% pitch（有上限），砲塔補 remainder；`pose()` 每幀 resetPose 後依序套雲台→旋翼→頭→砲塔→IK。被掛載依 `LOAD` 表砍推力加下沉傾斜，3 隻掛滿墜落。

### 6. 蜘蛛 clips 與部位判定（`swarm.js`）

- 池化 42 隻（`SPIDER.maxLive`），`SkeletonUtils.clone`＋各自 AnimationMixer，共用一份 Lambert 材質，scale 0.8；出生隨機 clip 相位避免同步。
- 7 clips 附 metadata（`clips.json`）：Walk 1.8s、strideSpeed 1.27，`animate()` 以實際速度/strideSpeed 算 timeScale（clamp 0.7~5.5）腳不滑步；斷腿加跛行調制與 wobble。
- 跳躍對齊：`startLeap()` 用 clip launch/land 時間反推 timeScale，讓 clip 空中段等於遊戲彈道時間；遊戲自算拋物線，clip root 位移壓回 rest 防雙重位移；撲向無人機空中 homing 修正落點。
- 地形貼合：表面高度差分算地面法線，pitch/roll slerp 貼斜面/屍堆；台階 >2.3u 自動跳上，三層 deck 間移動；分離力＋硬性非重疊求解器（最多 6 pass）。
- 部位 hitbox 不用 mesh：眼/身/骨盆三球綁骨＋每腿兩段膠囊，`boxesOf()` 由即時骨骼矩陣算；precision 模式眼/腿優先於軀幹（slop 1.0u）獎勵精準。
- 受擊分級：眼命中 `explode()` 拆 10 gib 飛散；腿命中 `detachLeg()` 骨 scale 0.001 隱藏＋飛出 gib 腿、速度 ×0.55，斷第二腿倒地；軀幹 3 發 `topple()`。
- 屍體變地形：10 gib 部件依骨骼位置轉靜態部件組，0.5s slerp 翻倒，`stamp()` 光柵化 0.5u 高度圖，後來蜘蛛爬屍堆、射線被屍堆擋；屍體上限 28、gib 120，gib 共用 10 個 InstancedMesh 至多 10 draw call/pass。
- 效能降級：霧中 z<-85 骨骼動畫半幀率交錯、z<-75 不投陰影、hitbox 每幀至多算一次。

### 7. 射擊筆觸（`main.js`＋`render.js:createStrokes`，畫面未驗證）

- 名義 railgun、實作雙管 hitscan 雷射：`LASER={range:240, pulseLife:0.19, glowColor:'#00b8ff'}`，cooldown 0.14s；雙管各一射線先都 raycast 再結算、算一發去重，光束收斂到準星點，視覺對準優先於平行。
- 筆觸渲染：每幀重建相機朝向三角帶，三層預分配 BufferGeometry（24,000 三角上限/層，DynamicDrawUsage）：ink、paper、laserGlow（青加色、顏色 ×3 觸發 bloom）。光束三層疊墨 6px→青光 4.2px→紙白芯 2px，`penWidth()` 換算螢幕像素等效，淡出靠變細如筆鋒；放 FX_LAYER 不進描邊。
- 星爆 `starburst()`：槍口閃光、命中火花、眼爆都是放射錐形筆觸，種子亂數讓形狀存續期不抖；夜間更密（32+19 條）偏青白，白天偏墨，尺寸隨部位（爆炸 5.5）。
- 後座全鏈：`drone.fire()` 同時觸發砲塔 kick、slide、機身 recoil pitch、頭 nod、雲台/rpm flare、機身推退加連射爬升；彈簧 `give` 讓連射回彈變軟。手感來自多小彈簧疊加，非單一動畫。
- 夜間光照回饋：`night.lightBeam(end, fade)` 寫 uniforms，表面 shader `pulse()` 在光束線段與落點加青光，後處理體積散射讓光束在霧中有光柱；白天無此回饋靠墨色筆觸。

## 優點

- 一份資產兩種風格：換材質不換幾何，晝夜/漫畫/寫實切換即時，資產成本不翻倍。
- 無 PBR、多光源與反射探針，氛圍全靠便宜可控的解析式假光與後處理，WebGL 效能可預測。
- 描邊後處理不改模型、不加幾何，輪廓加內部折線都有，還能關 MSAA 省頻寬。
- bay 回收加合併 InstancedMesh 加霧遮回收點，draw call 與記憶體固定，線性無限場景骨架乾淨。
- 高度圖/高度場統一站立、射線、飛行下限與接觸影，散布物與屍體自動變玩法地形，不用物理引擎。
- 程序姿態加 IK 加自動槍口偵測，載具主角反應即時、手感可調，換模型少手填座標。
- clips 附 stride/launch/land metadata，步態不滑、跳躍姿態與落點精準對齊。
- 部位判定獎勵精準射擊，gib 與屍堆讓戰場隨擊殺演化，很有戲。

## 代價與風險

- 需離線建模加烘焙管線（Blender）；貼圖近灰階，彩色遊戲套 R 通道法會丟色。
- 描邊多一 pass 全場景重繪（normal override），細小幾何易噪，透明物體與 alpha 通道被霧佔用需小心分 layer。
- 硬編碼座標遍地：燈位、LED 位、漏光區、車道範圍、anchor 比例，換場景或模型要逐一重調，無資料驅動層。
- 資產改版要重烘高度圖與 rig metadata；高度圖表達不了懸空、洞穴與真三維結構。
- 42 隻 skinned 蜘蛛各一 mixer 加 draw call（白天 ×3 pass）是效能上限，更多敵人需骨骼貼圖 instancing，本作未做。
- 資產總量約 13MB 首載全並行無分段進度，弱網體驗差；白天 Lambert 近距離顯平，靠描邊、霧與越肩距離掩蓋，第一人稱近看不適用。
- 調參量大：17 彈簧、夜間 shader 常數、IK 邊界都要防爆與逐項調。

## 適用場景與模式

| 模式 | 適用場景 | 優點 | 代價 |
|---|---|---|---|
| GLB 換材質雙風格 | 晝夜切換、漫畫/寫實對照、效能敏感 | 一份資產兩風格、無 PBR 成本 | 需烘焙管線、貼圖近灰階 |
| ink 描邊後處理 | 漫畫/手繪風任何 3D 遊戲 | 不改模型、輪廓加折線、可關 MSAA | 多一 pass、細幾何易噪 |
| 霧寫 alpha＋全景填霧 | 無限捲動、遠景省幾何、紙面感 | 遠景零幾何、回收點隱藏 | alpha 被佔、色調要匹配 |
| bay 回收＋InstancedMesh | 跑酷、塔防大道、載具前進 | draw call 極低、記憶體固定 | 場景重複、只適合直線 |
| 烘焙高度圖＋步進射線 | 敵人走地形、多層甲板、命中環境 | 不用物理/mesh raycast | 改版重烘、無懸空結構 |
| 程序殘骸 stamp 高度場 | 廢墟、戰場、路障散布 | 每 bay 不同、自動可站可擋彈 | 建模程式碼量大 |
| UV 編碼材質參數 | 程序幾何多材質分區 | 零額外貼圖、雙風格共用 | 語意隱晦、與真 UV 衝突 |
| 骨骼程序姿態＋IK | 無人機、機甲、砲塔、載具主角 | 即時反應、手感可調 | 調參大、需骨骼命名規範 |
| clips 步速同步＋跳躍對齊 | 怪物、動物、敵人群 | 不滑步、落點精準 | 需 clip metadata、壓 root motion |
| 部位 hitbox＋gib 池 | 射擊敵人、斷肢爆頭 | 精準有回報、不用 mesh 碰撞 | 需 rig metadata 工具 |
| 屍體變地形 | 蟲群、殭屍塔防、屍堆玩法 | 戰場隨擊殺演化 | 實作鏈長、姿態單一 |
| 筆觸特效 | 漫畫風射擊、雷射、火花爆炸 | 與 ink 一致、無貼圖粒子 | 每幀 CPU 重建、寫實風不適用 |
| 夜間解析式假光 | 夜街、雨夜、霓虹、恐怖 | 無多光源、反射條紋以假亂真 | 常數綁場景、shader 量大 |
| 自適應解析度＋霧中降級 | 手機、低階 WebGL | 保幀率、降級不可見 | 需幀時監控與遲滯防抖 |

## 實作步驟清單

先做三件（性價比最高）：

1. 描邊後處理（半天可驗證）：場景渲到 RT（samples 0）；`overrideMaterial=MeshNormalMaterial` 渲第二 RT 加 DepthTexture，地面/FX 用 layer 排除。
2. 合成 quad：深度轉 closeness，十字取樣二階差分抓輪廓、法線 dot 差抓折線，閾值先用深度 0.035~0.09、折線 0.22~0.42 再調。
3. 線寬半徑 = DPR×weight×clamp(refDist×closeness, 0.22, 1.25)，雙半徑插值；墨色乘暗不塗黑；霧 alpha 乘進描邊強度。
4. 無限街道骨架（1~2 天）：做一個 64u bay，材質依外觀分組合併，`InstancedMesh×4`，scroll 後退加 modulo 回收，霧遮回收點。
5. 離線或啟動時由 bay 幾何光柵化高度圖加表面代碼存 JSON；敵人 y 查高度圖，射線步進加二分精修。
6. 每 bay 疊種子亂數程序殘骸打破重複，殘骸 stamp 進高度場，接觸影由高度場生成。
7. 怪物群（已有 rigged GLB 時約 1 天）：clips 附 strideSpeed、launch/land metadata；池化 clone 加 mixer，timeScale=速度/stride。
8. 跳躍由遊戲算彈道，clip timeScale=clip 空中時長/彈道時長，root 位移壓回 rest。
9. hitbox 綁骨球/膠囊，部位分級傷害（弱點爆、斷肢、軀幹累計），gib 用同部件 instanced 池。
10. 夜間氛圍（進階，2~3 天調參）：先做假燈陣列加濕路面反射條紋加 bloom/調色後處理，體積散射與雨蒸氣後加；常數集中 config。
11. 雙風格 swap：新 mesh 一律走 bind 註冊 kind，day/night 材質都保留，`setEnabled()` 批量切換。
12. 驗證：截圖對照白天/夜間同構圖，檢查描邊遠近粗細、霧區天際線、濕反射條紋、步態滑步與跳躍落點；量測幀時確認自適應解析度不抖。

## 不要照抄

- 不要照抄硬編碼座標與手調常數（燈位、LED、漏光、車道）：先抽成資料表或由場景節點位置生成，否則換場景全重調。
- 不要照抄遺留參數與原型痕跡：`config.js` 未用 boltSpeed/boltLife/trail、未用 Patrol clip、debug API，借架構時先清。
- 不要把 R 通道法套到彩色貼圖，也不要在第一人稱近距離用白天 Lambert 硬撐質感。
- 不要學首載全並行無進度：13MB 資產要分段載入、進度顯示與失敗重試。
- 不要直接複製其 GLB、貼圖或程式碼資產進公開 repo；本文件只借方法，資產授權未確認。
- 不要為了屍堆先做全鏈：先驗證部位判定與 gib 池，屍體 stamp 是最後加的戲劇層。
