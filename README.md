# Three.js 遊戲美術品質打磨 Skill

給 AI agent 使用的技能包：用 Three.js 做遊戲或 3D 場景時，達到高品質卡通渲染或寫實氛圍等級，避免低面數基本幾何體拼湊感。含 5 個參考作的畫面與程式碼拆解，按場景與模式整理可用方法。

品質標準一句話：**高品質卡通渲染、圓潤倒角造型、二三級細節拉滿、PBR 環境光照、程序化紋理、平面反射路面、前景巨型框景、明亮高飽和配色，不要低面數基本幾何體拼湊感。**

## 內容

- `SKILL.md` — 技能本體（含 YAML frontmatter，Claude Code / Codex 等支援 Agent Skills 的工具可直接讀）
- `skill.yaml` — Muse 自訂技能的描述檔（與 SKILL.md 放在同一資料夾使用）
- `references/` — 逐作拆解文件，做對應場景前先讀：
  - `01-foundry-shift-destruction.md` — 競技場射擊與破壞假象（Foundry Shift）
  - `02-vespers-cathedral-rpg.md` — 教堂 RPG 場景、人物與程序動畫（Vespers of the Drowned）
  - `03-black-rain-zombie-fps.md` — 殭屍 FPS 街道、真實感與射擊回饋（Black Rain）
  - `04-railgun-drone-ink-night.md` — 無人機射擊、墨線/夜間雙風格、怪物群（Laser Drone vs Spider Swarm）
  - `05-tokyo-platform-realism.md` — 月台探索、烘焙光場與年代切換（Kōenji Station）
  - `06-cc0-asset-sources.md` — CC0 素材來源與 Free Game 3D Assets 插件分析
  - `07-realistic-characters-faces.md` — 寫實人物與真人臉
  - `08-environments.md` — 環境分類（雪/沙漠/森林/水下/太空/洞穴/室內/白天都市）
  - `09-gameplay-modes.md` — 玩法分類（平台/飛行/基地建設/開放地形/俯視角等）
  - `10-performance-budgets-mobile.md` — 量化效能預算、手機觸控與驗收清單
  - `11-astra-showcase-top20.md` — GPT-6.3 Astra 作品集遊戲與 3D 前十名分析
  - `12-procedural-audio.md` — 程序化音效與音樂
  - `13-mengto-cinder-flight-optics.md` — MengTo Cinder Flight 光學正確
  - `14-walzer-code-music.md` — Walzer 程式碼音樂引擎
  - `15-layered-scene-pipeline.md` — 八層場景建造管線
  - `16-gamedev-agent-skills.md` — awesome-gamedev-agent-skills 缺口分析
- `examples/` — 可直接複製的範例程式（假光池、命中回饋池、墨線描邊、自適應解析度、Canvas 招牌）

## 安裝方式

### Claude Code

```bash
git clone https://github.com/jimmy77733/threejs-game-art-quality.git ~/.claude/skills/threejs-game-art-quality
```

### Codex / 其他支援 Agent Skills 的 agent

把整個 repo clone 或複製到該 agent 的 skills 目錄，確保 `SKILL.md` 在技能資料夾根目錄。

### Muse

把 `SKILL.md`、`skill.yaml` 與 `references/` 放到 `~/workspace/custom-skills/threejs_game_art_quality/`。

### 其他 agent（不支援技能格式）

直接把 `SKILL.md` 全文貼進系統提示或專案指令（例如 AGENTS.md / CLAUDE.md）即可。

## 方法重點

- 造型：RoundedBox 倒角、Lathe/Tube/Extrude 有機造型、平滑著色、二三級細節、merged geometry + 頂點色、InstancedMesh
- 紋理：CanvasTexture 程序化生成招牌字、車號牌、格紋、花紋
- 光影：PMREM 環境光照、PBR 材質分級、clearcoat 車漆、ACES 色調映射、緊湊跟隨陰影
- 路面：Reflector 平面反射 + 自訂 shader 扭曲
- 構圖：前景巨型框景、地標、色彩腳本、明亮高飽和
- 驗證：截圖與參考作並排自評，差距明顯就繼續打磨
- 寫實路線：面數按螢幕佔比分配、單一 shader 材質編號、假光陣列、霧黏合、濕面反射、後製鏈
- 人物射擊：程序化步態與 IK、骨綁部位 hitbox、viewmodel 獨立場景、回饋堆疊、破壞先做假象
- 場景選型：SKILL.md 內有「場景 × 模式 × 方法」對照表，逐作細節在 references/

## 授權

MIT
