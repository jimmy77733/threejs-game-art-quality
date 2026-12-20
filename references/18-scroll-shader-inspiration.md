# Scrolltide／React Bits 背景 shader 靈感（2026-12-20 公開頁實查）

> 來源：scrolltide.co（203 模板＋121 元件＋277 shader 提示詞，多數付費，只看公開免費範例）、reactbits.dev 背景類（Gradient Waves 等，MIT＋Commons Clause）。
> 歸屬分工：宣傳頁/App UI 模式在 iOS Playbook（references/07-art-media/design-sources-20261220.md，含可預覽組件板）；本檔只收對 Three.js 場景有用的氛圍與分鏡手法。
> 紅線：不繞付費牆、不複製付費提示詞原文；學分鏡結構與參數詞彙，shader 自己寫。

## 可吸收手法
- **捲動當時間軸**：pin 住畫面，用捲動進度（scrub）驅動相機 dolly、遮罩揭示、文字逐行出現；做遊戲宣傳頁或 Web 場景導覽時，進度 0–1 對應一個鏡頭段落，一屏只講一件事。手感來自 Lenis 慣性捲動＋GSAP ScrollTrigger scrub 的阻尼，不要線性直連。
- **shader 只當氛圍層**：背景波浪/漸層/噪聲場以 3–5 個物理感參數控制（amplitude、speed、lightAngle、waveColor），前景主體與 HUD 永遠在上層且對比足夠。參數命名用物理詞彙，預設組先給 4–5 組情緒（Ocean/Dune/Dusk/Silk/Aurora 式命名）再微調。
- **提示詞分鏡寫法**（免費範例結構）：角色/目標→技術棧→逐 section 分鏡→字體/色彩/素材→互動與響應式。給 agent 派場景任務時照此寫 brief，比形容詞堆疊穩定。
- **節制**：一個畫面一個主氛圍動效；shader 背景與粒子/反射同時開要算效能預算（見 10-performance-budgets-mobile.md）。

## 未確認
- Scrolltide 付費模板生成品質、3D 內容含在哪一檔（頁面文案不一致），購買前需再確認；no refunds。
