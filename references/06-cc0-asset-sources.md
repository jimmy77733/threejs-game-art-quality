# CC0 素材來源與 AI 素材插件

一句話結論：程序化幾何負責骨架與風格統一，CC0 素材負責高頻真實細節（PBR 貼圖、貼花、道具模型）。用素材時記錄來源、授權與素材 ID，只取需要的件並壓縮，否則首載體積與風格漂移會吃掉好處。

## 安全來源（可放進公開 repo 網頁遊戲）

| 來源 | 內容 | 授權 | 適合 |
|---|---|---|---|
| Poly Haven | HDRI 天空、PBR 貼圖、模型 | CC0 | 寫實場景光照與表面（Tokyo Platform 的貼圖與天空來源） |
| Kenney | 低多邊形模型包、UI、音效 | CC0 | 卡通/玩具風快速原型 |
| OpenGameArt | 模型、貼圖、音效（逐件看） | 多為 CC0/CC-BY，逐件確認 | 補特定道具 |
| game-icons.net | 圖示 | CC-BY（需標出處） | HUD/技能圖示 |
| pixelfx.io | 粒子特效 | MIT（附出處） | 花俏特效 |
| itch.io 免費包 | 各類素材包 | 逐包確認 | 特定主題包 |
| Free Game 3D Assets | 見下節 | CC0（AI 生成，平台需申報） | PBR、貼花、道具、MatCap、Skybox |

不要把檔案放進公開 repo 的：爱给网、Unity Asset Store 等授權不允許再散布的來源——只能參考風格，不能拿檔案。

## Free Game 3D Assets 插件分析

來源：X 貼文 https://x.com/che0dan/status/2131754586113528145 （2026-12-12，韓文推薦）；官網 https://3d.freegameui.net/ ；repo `Yu-Rin-Chi2/free-game-3dassets-plugin`（MIT，查閱時約 26 stars、3 commits）。以下數量為查閱當下官網數字，持續新增中。

### 是什麼

日本開發者的 CC0 素材庫，加上一套給 AI agent 的 skill（`find-game-3d-assets`）與 CLI（`freegame3d`，Node 18+、免 API key、免註冊）。

- 規模：查閱時 2,681 件——3D 模型 554、PBR 材質 622、貼花（Decal）1,259、MatCap 142、Skybox 104（貼文時為 2,625 件）。
- 格式：模型 GLB/FBX/OBJ；PBR 為貼圖套組（BaseColor、Normal、Roughness、AO 等）；Decal、MatCap、Skybox 為 PNG。網站可逐件 3D 預覽後下載。
- 搜尋：日文、英文關鍵字加分類與標籤；中文需求先翻成英文或日文關鍵字。
- 姊妹站 Free Game UI Assets 提供 2D UI 素材，同為 CC0。

### 授權

- 素材 CC0 1.0：可商用、可修改、可作為作品的一部分再散布、免標示、免註冊、無下載上限。
- 官網有兩項「請求」（非法律義務）：不要把未修改的素材本身當素材包販售；不要冒稱自己製作並上架到其他素材網站。
- 素材為 AI 生成：上 Steam、App Store、Google Play 等平台時，依平台規則申報 AI 生成內容。CC0 不免除平台申報義務。
- repo 程式碼為 MIT。

### 真正的價值：skill 的知識層

它不只是下載器。skill 的 references 教 agent 素材的結構與引擎整合方式，避免常見錯誤：

- 單位：1 unit = 1 m，`size_m` 是實寸（公尺）。
- 色空間：線性工作流。只有 BaseColor、Decal、MatCap、Skybox 是 sRGB；Normal、Roughness、Metalness、AO 要關 sRGB。
- PBR 材質：2048×2048 無縫平鋪，一張覆蓋 `size_m` 公尺，repeat = 1 ÷ `size_m`。
- 模型：GLB 貼圖已內嵌，可直接載入；FBX 套件要依 manifest 組材質。
- Decal：透明 PNG，投影到表面使用，`size_m` 是貼附大小。
- Skybox：4096×2048 等距柱狀 LDR 圖。只當背景，不提供照明，燈光要另外放；不能當 HDRI/IBL 用。
- 流程防呆：先給候選、大檔（約 50 MB 以上）先確認、問保存目錄、不覆寫既有檔案、下載以 API 宣告的大小與 sha256 驗證、建議在專案留素材 ID 清單供日後替換。目錄索引自動更新，新增素材不用重裝。

寫自己的素材 skill 或整合流程時，這套「素材結構知識＋防呆流程」比下載功能更值得抄。

### 優點

- 補齊程序化短板：真 PBR 貼圖、道具模型、貼花（血漬、裂紋、招牌、污漬）、MatCap（快速風格化質感）、Skybox，正是寫實場景的高頻細節來源，且 CC0 可進公開 repo。
- agent 原生：自然語言描述需求，agent 搜尋、挑選、存進專案，省下硬生成幾何的 token 與時間。
- Decal 佔近半：破損、老化、敘事細節的性價比最高，一張貼花勝過改幾何。
- 數量大且持續新增，目錄自動更新。

### 代價與風險

- AI 生成素材的風格一致性、拓撲、UV 品質未逐件驗證（未確認）。混用容易拼貼感，需要統一調色、粗糙度與霧效黏合。
- 檔案體積：2048 PBR 套組加 GLB，網頁遊戲首載成本高。只取需要的件，並壓縮（KTX2、WebP、Draco/meshopt）。
- Skybox 是 LDR：不能當環境照明，仍需 PMREM 或反射探針（見 05-tokyo-platform-realism.md）。
- MatCap 沒有真實光照方向：動態光源、多光源場景不合，適合固定視角或風格化場景。
- 供應鏈：repo 小而新，安裝 skill 等於讓 agent 執行第三方 CLI。安裝前先審 SKILL.md 與 CLI 原始碼，不要盲裝；目錄 API 的長期可用性未確認。
- 模型是否有骨骼與動畫未確認：人物、怪物類素材慎用，先驗證再排進計畫。

### 適用場景與模式

| 場景/模式 | 可用方法 | 注意 |
|---|---|---|
| FPS/TPS 街景、室內 | PBR 牆地、Decal 污漬裂紋海報、家具/車輛/商店街道具模型 | 統一調色與霧效黏合風格 |
| 探索、氛圍場景 | Skybox 打底、Decal 老化、MatCap 風格化道具 | Skybox 不供照明，另置燈與探針 |
| 卡通渲染 | MatCap 快速出質感 | 與明亮高飽和標準需挑選與調色 |
| 主角、怪物 | 不建議直接用 | 風格漂移、骨骼動畫未確認 |
| 極小首載的 jam 遊戲 | 只嚴格挑選少數件並壓縮 | 2048 貼圖套組很容易爆體積 |

## 使用素材的紀律

1. 每件素材記錄：名稱/ID、來源網站、授權、是否 AI 生成。放進專案的 CREDITS 或素材清單。
2. 只下載用得到的件；下載後壓縮並量測首載體積。
3. 色空間照規矩：BaseColor/Decal/MatCap/Skybox 設 sRGB，其餘線性。
4. 用統一的霧、調色、粗糙度範圍把不同來源的素材黏成一個世界。
5. 上架平台前確認 AI 生成內容申報要求。

## 00GameDevs — Three.js 特效/物件庫（2026-12-13 Jimmy 提供）

- 網站：https://00gamedevs.com/zh-TW/ ，作者 @00vchannel。2026-12-13 查閱：共 148 件，**特效 95、物件 52、Shader 1**，全部 **MIT 授權**、可免費商用與修改，匯出為 ES JavaScript 模組（three@0.187.0、WebGL2），免註冊、免 API key。
- 特效分類：投射物 10、鐳射光線 11、範圍特效 42、爆炸 16、龍卷風 4、煙霧 5、防禦 4、傳送 1、環境 1、畫面效果 1；法術系別火/冰/奧術/風暴/聖光/黑暗/自然/水/沙塵/星界等。每件標負載等級（輕量 57、標準 37、較高 1），網站可即時預覽、調參數、一鍵複製或下載。
- 物件 52 件：火焰巨龍、獸人戰將、哥布林、水彩樹/灌木、松樹、草叢花叢、岩石石拱門、木柵欄屋頂模組、桌椅箱桶、金幣寶石藥水寶箱、劍匕首斧錘槍弓法杖盾、能量槍/脈衝步槍/電漿刃、推進背包、控制台反應爐貨櫃艙門天線無人機掃描器電池資料核心維修機器人、五種砲塔（雙管機砲/雷射/磁軌/飛彈/電弧）、飛彈。塔防與基地建設可直接取砲塔與科幻道具。
- Shader 1 件：pixel-outline 像素描邊（3D 模型轉像素風＋卡通描邊，scene-renderer 型）。
- **對 agent 最友善的設計**：有 llms.txt 與兩段式目錄——先讀精簡索引 https://00gamedevs.com/ai/index.json（約 35 KB，含 kind/id/分類/負載/大小），再抓單件規格 https://00gamedevs.com/ai/assets/{kind}/{id}.json（含參數、預設值、依賴 addons、download.sha256、可直接用的 minimalSnippet）。整合指南有繁中版 https://00gamedevs.com/ai/integration.zh-TW.md 。
- 整合介面分三型：scene-object（group 加入場景＋每幀 update(delta)；注意 requiredRenderHook，有宣告的特效要用它的 render() 取代 renderer.render）、postprocess（接 EffectComposer）、scene-renderer（取代渲染管線）。未知型別不要猜，停下來查指南。
- 優點：特效花俏且現成（符合「特效要花俏」標準）、MIT 可進公開 repo、參數可調、負載分級有實測方法標示、agent 可程式化挑選與驗證 sha256。
- 代價與風險：單件特效 JS 約 628 KB（疑似內嵌共用 runtime，逐件下載會重複，多件使用前先檢查能否共用/去重，首載體積要量測）；綁 three@0.187.0，其他版本相容性未確認；WebGL2 基準，不宣稱 WebGPU；負載分級不是 FPS 保證，手機要實測；風格偏奇幻法術，寫實場景需調色收斂；下載後依指南回報 usage 是作者請求，是否回報由使用者決定，不自動執行外部 POST。
- 用法紀律：挑件先讀 index.json 篩選、抓單件規格核對 sha256、記錄 id 與授權進 CREDITS、實際跑遊戲驗證起始/命中/結束/重播/釋放，不要只憑編譯通過。

## Microsoft Rocketbox 真人角色庫

- https://github.com/microsoft/Microsoft-Rocketbox ：115 個真人角色、MIT 授權、完整骨骼與共用動畫。寫實人物路線 B 的首選來源，做法與體積經驗見 reference 07 末節。
