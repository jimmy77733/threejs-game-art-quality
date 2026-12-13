# Three.js 遊戲美術品質打磨 Skill

給 AI agent 使用的技能包：用 Three.js 做遊戲或 3D 場景時，達到高品質卡通渲染等級，避免低面數基本幾何體拼湊感。

品質標準一句話：**高品質卡通渲染、圓潤倒角造型、二三級細節拉滿、PBR 環境光照、程序化紋理、平面反射路面、前景巨型框景、明亮高飽和配色，不要低面數基本幾何體拼湊感。**

## 內容

- `SKILL.md` — 技能本體（含 YAML frontmatter，Claude Code / Codex 等支援 Agent Skills 的工具可直接讀）
- `skill.yaml` — Muse 自訂技能的描述檔（與 SKILL.md 放在同一資料夾使用）

## 安裝方式

### Claude Code

```bash
git clone https://github.com/jimmy77733/threejs-game-art-quality.git ~/.claude/skills/threejs-game-art-quality
```

### Codex / 其他支援 Agent Skills 的 agent

把整個 repo clone 或複製到該 agent 的 skills 目錄，確保 `SKILL.md` 在技能資料夾根目錄。

### Muse

把 `SKILL.md` 與 `skill.yaml` 放到 `~/workspace/custom-skills/threejs_game_art_quality/`。

### 其他 agent（不支援技能格式）

直接把 `SKILL.md` 全文貼進系統提示或專案指令（例如 AGENTS.md / CLAUDE.md）即可。

## 方法重點

- 造型：RoundedBox 倒角、Lathe/Tube/Extrude 有機造型、平滑著色、二三級細節、merged geometry + 頂點色、InstancedMesh
- 紋理：CanvasTexture 程序化生成招牌字、車號牌、格紋、花紋
- 光影：PMREM 環境光照、PBR 材質分級、clearcoat 車漆、ACES 色調映射、緊湊跟隨陰影
- 路面：Reflector 平面反射 + 自訂 shader 扭曲
- 構圖：前景巨型框景、地標、色彩腳本、明亮高飽和
- 驗證：截圖與參考作並排自評，差距明顯就繼續打磨

## 授權

MIT
