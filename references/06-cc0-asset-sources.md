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
