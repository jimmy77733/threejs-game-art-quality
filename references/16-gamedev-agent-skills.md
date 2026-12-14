# awesome-gamedev-agent-skills 分析：可補進本 skill 的缺口

## 來源與證據

- Repo：gamedev-skills/awesome-gamedev-agent-skills（Abhishek Barali），Apache-2.0，
  約 15k stars（查閱時）。網站 gamedev-skills.github.io 由 SKILL.md 自動產生。
- 本文件依據：README 全文、router SKILL.md、與我們相關的九份 SKILL.md 全文
  （threejs-scene-setup、threejs-gltf-loading、threejs-materials-lighting、
  create-game-assets、game-feel、shader-programming、camera-systems、
  performance-optimization、level-design）。未安裝、未實測其程式碼。
- 對方宣稱（未獨立驗證）：79 skills／12 引擎、版本釘選（three.js r187，
  2026-11-11 查核）、10/12 引擎範例在真工具鏈跑過或編譯過、
  366 個 blind test prompt 路由正確率 98.7%。數字屬作者自述，引用時標明。

## 它是什麼

- **router + 79 skills**：使用者只描述要做什麼，router 偵測引擎（專案指紋：
  project.godot、*.uproject、package.json 的 three 等）＋分類任務
  （discipline 概念／genre 類型／workflow 流程），只載入對應的 2–3 份 skill。
- **引擎獨占、概念疊加**：一次只選一個引擎的 skill set，discipline 與 genre
  疊加其上；組成順序固定：引擎基礎 → 概念 → 類型膠水 → 流程。
- **漸進揭露**：預載只有 name＋description，選中才讀全文，references 按需讀；
  任務轉向就 re-route。明確警告「為了保險全載」會塞爆 context 並降低選取準確率。
- **版本釘選紀律**：每份 skill 標明對應引擎版本與查核日期，範例在真工具鏈驗證，
  gotchas 多為版本陷阱（廢棄 API、預設值變更）。這是它最值得學的工程紀律。
- **每份 skill 結尾有 Verify**：headless 檢查、探針表達式、預期輸出，
  不是「寫完就好」，而是「跑這個、看到這個數字才算好」。
- 分類：引擎 50（Godot 16、Unity 9、Unreal 6、Web 6、其他 12、Ebitengine 1）、
  disciplines 15、genres 9、workflows 5。與我們直接相關的是 Web 三份＋
  disciplines 六份，其餘引擎與我們無關。

## 逐份相關 skill 重點（只寫我們缺的）

### threejs-scene-setup（r187）
- 我們 SKILL.md 還寫 three@0.160.0 的 importmap，他們已釘 r187。
  r183 起 `THREE.Clock` 廢棄改 `THREE.Timer`；Timer 在分頁隱藏回來時
  傳入 loop timestamp 會產生負 delta，要無參數 `update()`＋clamp 0.1s。
- **WebGPURenderer 選型規則**：預設 WebGL；需要 TSL node material 或 compute
  才切 WebGPU（有 WebGL2 fallback）。代價：自訂 GLSL（ShaderMaterial、
  onBeforeCompile）與 EffectComposer pass 不相容，要移植 TSL／RenderPipeline。
  我們大量用 onBeforeCompile 與自製後製，結論是現階段留在 WebGL，
  但要有這條判斷規則寫下來。
- 狀態與視覺分離：game state 放 plain object，每幀複製到 mesh，
  狀態可存檔、可無 GPU 測試。
- Verify 做法：headless smoke test 查 drawCalls>0、canvas 非 0、
  並用 forceContextLoss／Restore 測 GPU context 遺失後能否恢復。
- pixelRatio 起始預算 1.25–1.5（我們寫 1.75 上限，偏高；2x 螢幕 cap 2 等於沒 cap）。

### threejs-gltf-loading
- 我們只有「GLB 外部模型換材質」一句，缺整條載入管線：
  先 `gltf-transform inspect` 看 extensions，再決定掛哪個 decoder。
- **DRACO／Meshopt／KTX2 三 decoder 標準掛法**：r185 起 DRACOLoader 與
  KTX2Loader 自帶 decoder 路徑；KTX2 要 `detectSupport(renderer)`；
  一個 loader 全域共用，decoder 與 worker 只建一次。
- 動畫：一個 root 一個 AnimationMixer、crossFade 標準寫法（reset→play→
  crossFadeTo）、`SkeletonUtils.clone` 才能複製蒙皮角色（一般 clone 共用骨架）。
- `gltf-transform optimize` 陷阱：預設 flatten／join／instance 會把具名節點
  （Wheel_FL、門、socket）合併掉，程式就找不到；要加
  `--flatten false --join-named false --instance false`，marker 節點還要
  `--join false --prune false`。這條對 Rocketbox 人物與車輛類模型直接有用。
- 模型看不見的排查順序：PBR 無光、單位差 100 倍（cm 匯出）、先印 bounding box。

### threejs-materials-lighting
- 與我們重疊最多，但補了版本陷阱：r155 物理光照預設（舊教學強度全太暗，
  key light 起始 2–3）、r180 RGBELoader 改名 HDRLoader、r182 PCFShadowMap
  已柔化（PCFSoft 只會警告 fallback）、r187 PMREM 重建 IBL 微變。
- **EffectComposer 結尾要加 OutputPass**，否則 tone mapping 與 sRGB 轉換
  不執行、畫面變暗變灰——我們後製鏈文件沒明寫這條。
- 陰影三開關檢查（renderer／light／mesh）＋ shadow camera 貼合遊玩區、
  大場景移動光源跟玩家而非放大 frustum。
- 探針驗證：遍歷 scene 列燈光、castShadow 數量、color map 未標 sRGB 清單。

### create-game-assets
- 我們 06 是「去哪找素材」，他們是「怎麼產出一批一致的素材」：
  鎖技術框（引擎、視角、原生尺寸）→ 命名視覺系統（形狀語言、輪廓優先、
  明度結構）→ asset manifest 清單 → 先批准一個 hero 視覺目標 →
  以它為參考成批生產 family → 確定性正規化（裁切、尺寸、錨點、命名、壓縮）
  → 引擎原生匯入設定 → 在遊戲內原生解析度驗證 → 記錄來源與授權。
- QA 閘門：一致性（色票角色、線條、光向）、玩法可讀性（原生解析度、
  動態中輪廓清楚）、技術契合（尺寸、alpha、錨點、色彩空間）、
  動畫不漂移、3D 的 pivot／normals／UV／rig／碰撞代理、權利紀錄。
- AI 生成素材陷阱：假透明（棋盤格畫進圖）、去背光暈、偽像素畫
  （離格像素與混合色）、sprite sheet 格線漂移、角色跨批漂移、
  atlas 邊緣滲色要 pad 1–2px、生成文字變近似字＋商標風險、
  Steam AI 內容申報。我們生成素材（多少貨、FATERO）正需要這份清單。

### game-feel
- 我們有「回饋堆疊」原則，他們有量化分級表：
  small（trauma 0.10–0.20、無 hit-stop、0–4 粒子：腳步、撿幣）、
  medium（0.30–0.50、hit-stop 0.04–0.06s、6–12 粒子＋閃光：普攻命中、落地）、
  large（0.70–1.00、0.10–0.15s、20–40 粒子＋閃光縮放傷害數字：暴擊、Boss、死亡）。
- trauma 模型：shake = trauma²，輕擊幾乎不動、重擊才有感；
  用 noise／疊加正弦衰減，不要每幀隨機偏移（像靜電噪訊）；
  搖 camera offset 不搖 body（不影響碰撞與瞄準）；
  衰減用 real time，hit-stop 期間不凍結在偏心位置。
- hit-stop 重疊處理：只有最新一次呼叫負責恢復時間，
  恢復計時器必須忽略 time scale；UI tween 不跟著慢；
  連續多段攻擊只在命中點觸發一次。
- squash & stretch 保持面積大致守恆；無障礙開關（shake 0–100%、
  減少閃爍、減少鏡頭運動）；閃爍上限每秒三次（光敏）。

### shader-programming
- 我們 shader 經驗散在各 reference，他們是跨引擎基礎紀律：
  先命名 stage、光照數學只用一個空間（world 或 view）全轉換、
  優先 mix／step／smoothstep 而非 per-pixel branch、texture sample 數量是主成本。
- 效果配方：dissolve＋發光邊、fresnel rim、UV 捲動（frame-rate independent）。
- 檢查法：glslangValidator 先編譯、參數端點數值檢查（amount 0 與 1）、
  再請人在目標裝置看並回答具體問題。
- 陷阱：插值向量未正規化 dot 漂移、smoothstep 邊反轉是 undefined、
  discard 關閉 early-z 傷 tiled GPU、mobile mediump 時間抖動、
  outline 需要 sprite 預留透明邊。

### camera-systems
- 我們 09 有相機選型，缺跟隨手感參數：
  平滑用 `1-exp(-rate*dt)`（rate 約 5–12），禁止每幀固定 lerp 係數
  （FPS 不同手感不同）。
- **deadzone＋look-ahead**：目標在死區盒內鏡頭不動（範例半寬 48×32），
  超出只補溢出量；再朝移動方向預瞄 look_ahead 距離，方向翻轉要 easing 防甩。
- clamp 的是視野不是中心點；3D 分離 look 與 collision（pivot＋spring arm／
  射線拉近、探針半徑防穿牆）；pitch 夾角約 -80°～+45°；
  物理 tick 與 render 不同步造成 jitter，要插值；
  傳送／重生後硬切，不要平滑甩過整個關卡；
  shake 是疊加 offset，寫進 follow target 會跟平滑打架。

### performance-optimization
- 我們 10 有預算表，他們補量測方法論：先把抱怨變數字（60FPS=16.67ms）、
  量測前解 cap（VSync 藏 headroom）、release build 在目標硬體量、
  分 CPU／GPU 哪邊接近預算先修哪邊、一次修最大成本、
  同場景同機器量三次取 p95／p99、修完設 per-subsystem 預算防回歸。
- 陷阱：shader 首次出現的編譯卡頓要預熱、手機熱降頻
  （60FPS 兩分鐘後掉）、per-frame allocation 造成 GC 週期卡頓、
  原型還沒好玩就最佳化是浪費。

### level-design
- 我們 15 是建造管線，他們是關卡邏輯：
  **player metrics 從遊戲實測**（headless 跑真玩家量跳躍距離），
  不用公式推（理想弧線會高估或低估）。
- room graph＋gating 檢查：房間、出口、每出口需要什麼、每房間給什麼，
  用 (room, held keys) 狀態搜尋驗證目標可達，抓 soft-lock；
  互斥分支的鑰匙不可合併計算。
- pacing 當資料：beats 標 intensity 0–1，鋸齒上升、spike 前有休息，
  用檢查函式驗曲線；新機制先安全教學再考試；
  引導靠視線、地標、光，不是牆；one-way drop 要預告不可逆。
- critical path 與 golden path 分開；dress 最後做，
  幾何改動後重跑檢查——與我們 15 的八層順序互補：
  他們管「能不能玩、節奏對不對」，我們管「好不好看」。

## 缺口對照表

| 主題 | 我們有 | 他們有 | 該補什麼 |
|---|---|---|---|
| three 版本 | 0.160 importmap | 釘 r187＋版本陷阱 | 更新版本、Timer、廢棄清單 |
| WebGPU | 無 | 選型規則＋不相容清單 | 寫判斷規則，現階段留 WebGL |
| GLB 載入 | 一句換材質 | DRACO/Meshopt/KTX2 管線 | 整節載入＋optimize 陷阱 |
| 後製結尾 | 後製鏈定調 | OutputPass 必加 | 明寫進 03／SKILL |
| 素材生產 | 06 來源清單 | 一致性工作流＋QA 閘門 | manifest＋hero 目標＋QA 清單 |
| 打擊感 | 回饋堆疊原則 | trauma 分級量化表 | 分級表＋hit-stop 重疊規則 |
| 鏡頭跟隨 | 09 相機選型 | deadzone／look-ahead 參數 | 跟隨手感一節 |
| 效能量測 | 10 預算表 | 量測方法論 p95 | 解 cap、三次量測、預熱 |
| 關卡邏輯 | 15 建造順序 | metrics／gating／pacing | player metrics＋soft-lock 檢查 |
| shader 基礎 | 散在各 reference | 跨引擎紀律＋檢查法 | 空間統一、編譯先行 |
| skill 結構 | 單檔＋references 索引 | router＋漸進揭露＋Verify | 見下節啟發 |
| 美術品質 | 參考作拆解、光學、環境 | 較弱（通用） | 我們是強項，不用學 |

## router 概念對我們 skill 結構的啟發

- 我們現在是「SKILL.md 全文＋references 索引，agent 自己挑」，
  他們證明 description 寫得好＋只載 2–3 份，選取正確率可以很高（自述 98.7%）。
- 可借：SKILL.md 開頭加一張「任務→讀哪幾份 reference」路由表
  （做 FPS 讀 03＋12＋game-feel 參數；做人物讀 07＋13；做場景讀 15＋08），
  並明說不要全讀 references。
- 可借：每份 reference 結尾加 Verify 段（跑什麼、看到什麼數字算過），
  我們 10 與 15 已有驗收清單，其餘可逐步補。
- 可借：版本釘選——SKILL.md 標明 three 版本與查核日期，
  升級時先查 migration guide 再改範例，不要默默換版。
- 不必借：79 份拆分與引擎偵測。我們只做 three.js，
  單一 skill＋references 的粒度剛好；拆太細反而讓美術判斷被切碎。

## 可加入清單（優先級）

### P0 直接補進現有文件
1. SKILL.md：three 版本更新至 r187 寫法（Timer 取代 Clock、pixelRatio 1.25–1.5 起始）、
   WebGPU 選型規則、OutputPass 結尾、任務→reference 路由表。
2. 新增 GLB 載入管線一節（可放 06 或新 reference）：
   inspect 先行、三 decoder 掛法、SkeletonUtils.clone、
   gltf-transform optimize 具名節點陷阱。
3. game-feel 量化表併入 SKILL 回饋堆疊或 09：
   trauma 分級、hit-stop 重疊、shake 用 real time 衰減、無障礙開關。

### P1 下次做遊戲時用
4. camera 跟隨參數（deadzone、look-ahead、exp 平滑、clamp 視野）併入 09。
5. create-game-assets 一致性流程併入 06：manifest、hero 目標先批准、
   QA 閘門、AI 生成陷阱清單。
6. level-design 三件套併入 15：player metrics 實測、room graph soft-lock 檢查、
   pacing beats 資料化。
7. performance 量測方法論併入 10：解 cap、p95、三次量測、shader 預熱。

### P2 有空再說
8. shader 基礎紀律整理成一節（空間統一、glslangValidator、端點檢查）。
9. 每份 reference 補 Verify 段與版本查核日期。
10. blind test 自己的路由表：丟十個任務描述，看 agent 選的 reference 對不對。

## 不要照抄

- **授權**：Apache-2.0，可用但要保留授權與 NOTICE 歸屬；
  我們只學方法與參數範圍，範例程式碼不整段複製進公開 repo，
  要引用就標來源與授權。
- **其他引擎無關**：Godot／Unity／Unreal／Roblox 等 50 份與我們無關，
  不要因為「完整」就搬；genres 與 workflows（Steam、itch 上架）同理，
  需要時再查原文。
- **不要安裝整包**：79 份 description 會塞爆 skill 清單預算
  （他們自己警告 Claude Code 上限是 context 1%），
  且 threejs 三份與我們 skill 觸發詞重疊，會互相搶路由；
  要裝也只裝 router＋web-engines bundle，並先確認不衝突。
- **宣稱數字打折**：98.7% 路由正確率與真引擎驗證是作者自述，
  方法可學，數字不引用為事實。
- **他們的美術深度不如我們**：materials-lighting 是正確性導向，
  沒有參考作拆解、光學、環境分類；不要用他們的通用寫法
  稀釋我們 01–15 的品質標準。
