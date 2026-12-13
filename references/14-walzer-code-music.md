# 14 Walzer：歌曲即程式碼（code music / 適應式音樂引擎）

## 來源與證據

- 專案：Walzer（DominikScholz/walzer，npm 套件 `walzerjs`），自稱「audio 的 three.js」。
- 本篇依據 2026-12-13 取得的 README 與語言參考 API.md（584 行）全文閱讀；授權結論已查證（見下「授權紅線」）。
- 未親自實測：編輯器聽感、WASM 引擎實際音質、取樣載入速度、手機瀏覽器表現皆**未確認**，以下參數與體積數字為文件宣稱值。
- 文件自己警告：早期階段，語言（函式名、參數、字串記法）隨時會變；agent 每次寫歌前必須查所用版本的最新 docs，不可憑記憶或類似語言（Tidal/Strudel）的經驗寫。

## 它是什麼

- **一首歌 = 幾行 JavaScript**：音符寫在短字串裡，音色與效果用一般方法呼叫，不用 DAW、不用大音檔。
- **編譯成 JSON score**：歌曲先展開成純音符清單，再編譯成無 JS 的 JSON 樂譜；agent 可以讀 score 檢查小節數、每軌音符數、warnings。
- **Rust/WASM 引擎約 350 KB gzip**：瀏覽器走 AudioWorklet 裡的 WASM，native 走 Rust crate / C library；兩邊同一份 Rust 程式、渲染出同樣的聲音，所以離線驗證的 WAV 就是遊戲裡聽到的。
- **AI-first 設計**：假設寫歌的是 agent——錯誤快速失敗並給行號（如 `Line 3: sound(...).revreb is not a function`）、函式與參數全是完整單字（無單字母縮寫）、可從命令列渲染 WAV 自我驗證。
- 迴圈無縫：音符、echo、reverb 尾巴跨越 loop 邊界延續，不切斷。
- 定位是第三條路：不像塞大 MP3，也不像陽春 General MIDI 合成，而是「短文字 + 小引擎 + 取樣樂器 + 錄音室效果（filter/reverb/sidechain）即時渲染」。

最小範例（文件原例，短引）：

```js
import { chord, note, song, sound } from "walzerjs";

const kick = sound("bd*4");
const bass = note("c2 ~ g1 ~").sound("bass").gain(0.2).duck(0.4);
const keys = chord("<Cm7 Abmaj7>").voicing().sound("keys").gain(0.06).room(0.3)
  .during("2-4 6-8");

export default song(
  { title: "Eight bars", bpm: 104, bars: 8 },
  { kick, bass, 0.5: { keys } },
);
```

## 核心機制拆解

### 1. mini-notation（字串記法）

- 一個字串 = 一小節的步進：空白分步、等分小節；`~` 休止；`[a b]` 群組佔一步；`<a b>` 每小節輪一個；`[a, b]` 同時；`[a|b]` 每小節隨機挑一。
- 修飾符：`a*2` 一步內兩次、`a/2` 拉長兩輪、`a@3` 三倍長、`a!3` 重複三步、`a?.2` 20% 機率省略、`a(3,8)` 歐幾里得節奏（3 下均勻散在 8 步）、`name:2` 取樣變體。
- 記法源自 Tidal Cycles 的 mini-notation，但 Walzer 是自己的 reader，別的環境的程式碼不能直接跑；括號可巢狀，拿不準就全加括號。
- 關鍵簡化：**沒有 pattern engine**。字串逐小節展開成音符清單，每個設定在音符開始那一刻讀一次值（`.lpf("400 800")`、`.pan(rand)` 都是逐音符取值），心智模型單純、結果可預測。

### 2. part 方法鏈

- 四個起手式：`note("c3 e3 g3")` 音高、`sound("kick ~ snare ~")` 無音高取樣、`degree("0 2 4")` 音階級數、`chord("<Dm7 G7>")` 和弦符號；`stack()` 把多個 part 疊成一軌。
- part 不可變：每個方法回傳新 part，同一常數可給多軌共用。
- 方法分四類：
  - 時間：`.fast()` / `.slow()` / `.late()` / `.swing()` / `.nudge()`（微偏移去機械感）/ `.during()`
  - 節奏：`.struct("x ~ x x")` 套節奏型、`.arp()` 琶音、`.mask()`、`.every(n, fn)` 每 n 小節變奏、`.off()` / `.superimpose()` 疊變化副本
  - 音高：`.scale()`、`.voicing()`、`.inversion()`、`.transpose()`、`.rootNotes()`
  - 音色：`.sound()`、`.lpf()` / `.hpf()` / `.bpf()`（含包絡）、`.adsr()`、FM、失真、phaser、chorus、`.delay()`、`.room()`（reverb）、`.pan()`、`.duck()`
- 參數可吃數字、記法字串、signal（`sine` / `saw` / `rand` / `perlin` / `curve([...])`，一小節一輪，可 `.range()` / `.slow()` / `.exp()`）——濾波器慢慢打開、hat 隨機聲像都是一行。

### 3. 和聲 voicing

- 和弦進行只寫一次字串，bass（`.rootNotes(2)`）、keys（`.voicing()`）、琶音（`.voicing().arp(...)`）全部跟著走，改進行只改一處。
- `.voicing()` 四種：`full`（根音低置＋上方三聲部，預設）、`rootless`（無根音、自動補 9/13 度，爵士鋼琴式）、`drop2`、`close`；`.anchor("c5")` 定錨點、`.mode()` 定相對位置。
- 每個和弦取離前一個最近的 voicing，聲部小步移動（voice leading）；迴圈裡第一個和弦接最後一個，不跳。
- 音階用 Tonal 字典（110 種，MIT），`degree()` + `.scale("E4:minor")` 寫旋律永遠不跑調，適合 agent 生成主旋律。

### 4. intensity 分層（適應式音樂的核心）

- `song()` 第二參數裡，數字 key 是強度門檻：`{ pad, 0.35: { kick, snare }, 0.75: { lead } }`。
- 遊戲執行期呼叫 `player.setIntensity(0..1)`，達到門檻的層淡入、跌破淡出；**靜音的層照樣走時間**，淡入時節奏對齊，不會從頭開始。
- 這正是遊戲要的 vertical layering（垂直分層）：同一首歌、同一進行，靠層數表現平靜→緊張→戰鬥，不切歌、無接縫。
- 另有 `setTrackLevel(name, level)` 單軌控制、`update(song)` 下一小節換歌不停播。

### 5. during 段落（horizontal 段落編排）

- `.during("2-4 6-8")` 指定軌道在 loop 的哪些小節出聲（從 0 起、尾端不含、可小數）；空缺期間照樣數小節，`<…>` 輪替保持對齊，尾音與 echo 穿過空缺。
- 用途：intro 只進 pad、主歌加 bass、副歌全進——段落感寫在 loop 裡；要段落換內容就另一 part 配自己的 `.during()` 再 `stack()`。

### 6. ducking（sidechain 閃避）

- `.duck(amount, release, by)`：kick（`bd`、`kick…` 或名為 kick 的軌）一響，該軌音量下壓、release 秒內恢復，house/trance 的 pumping 感一行搞定。
- 遊戲用途：bass/pad 閃 kick 讓低頻乾淨；也可指定 `by` 讓音樂閃避重要 SFX 或語音（未實測，屬文件機制推論）。

### 7. seed 隨機

- `song({ seed })` 固定所有隨機選擇（`?`、`|`、`rand`、`.prob()`、`.humanize()`）：同一首歌每次播放完全一樣，編譯 deterministic。
- 比較版本時保持 seed 不變，差異才可歸因；文件明說歌曲裡避免 `Math.random()` / `Date.now()`。
- `.humanize(amount)` 隨機微調 velocity、`.nudge(rand.range(0, 0.01))` 微調時機，去掉機器感但可重現。

### 8. master limiter 與輸出級

- `master` 選項：`gain`、`dc`（5 Hz 高通）、`limiter`（`"soft"` / `"hard"` / `"none"`）、`ceiling`（dBFS）、可選 `compressor`（threshold/ratio/knee/attack/release/makeup）。
- 層數隨 intensity 增加時總音量會漲，limiter 是防爆音的最後防線；要乾淨輸出可全關。
- 限制：loop 最多 1024 小節、32 軌、16 bus、100,000 音符；polyphony 1–256。

### 9. agent 工作流（render WAV 驗證）

1. 每次先讀所用版本的 API.md 與 CHANGELOG，不憑記憶寫。
2. 從範例起步：一軌一常數、註解每軌做什麼、和弦進行只寫一次。
3. 編譯檢查：`evaluate()` + `compileProgram()` 讀 score，確認小節數、每軌音符數、零 warnings（未知音色會警告並以 sine 代替，要當錯誤處理）。
4. 渲染聽：`npm run render -- song.music.js --wasm` 出 WAV；`--intensity=0.2 / 0.95` 分別驗低/高層；取樣載不到會停下來報名字（`--fetch-samples` 補抓、`--allow-missing` 跳過）。
5. 查電平（不削波、RMS 接近範例）與 loop 接縫（無空隙、無 click）；native renderer 可渲染多圈專查 wrap。
- 這套「寫 → 編譯 → 渲染 → 量測」的閉環，跟我們 skill 的截圖自評是同一個思路：agent 不用耳朵也能驗證音樂。

### 10. 編輯器與即時迭代

- 瀏覽器編輯器：改程式下一小節接手、不停播；正在響的音符即時高亮、記法字串 hover 說明、時間軸 clip 可拖、gain 滑桿會回寫程式碼。
- 編輯器在 sandbox 編譯歌曲（無網路），別人傳來的歌曲程式可安全試聽；Node 端 `evaluate()` 不是 sandbox，只跑信任的程式。
- 對 agent 的意義：人用編輯器聽感微調、agent 用 CLI 渲染驗證，兩邊聽到的是同一引擎同一聲音，不會「編輯器好聽、遊戲裡變樣」。
- signals 細節：`perlin` 每小節換一個平滑層級，適合 pad gain、filter 的慢漂移；`curve([300, 600, 2400]).slow(4)` 做八小節濾波器開啟；`.exp()` 用等比刻度，符合音高與截止頻率的聽感。

## 與 reference 12（程序化音效）的分工

| 面向 | 12 程序化音效（WebAudio 合成） | 14 Walzer（code music） |
| --- | --- | --- |
| 負責 | SFX：槍聲、爆炸、命中、腳步、UI、環境音 | 音樂：BGM、適應式分層、段落、和聲 |
| 聲音來源 | 即時合成，零音檔 | 取樣樂器＋合成器＋效果，引擎渲染 |
| 時間模型 | 事件觸發、一次性 | 小節網格、loop、intensity 連續控制 |
| 空間感 | PannerNode、遮擋低通、程序殘響 | bus delay/reverb、pan、ducking |
| 體積 | 幾 KB 程式碼 | WASM 約 350 KB gzip＋取樣 0.5–8 MB |
| 驗證 | 聽感與 voice 上限 | 編譯 score＋渲染 WAV 量測 |

- 兩者互補不重疊：SFX 繼續用 12 的合成（即時、零載入、跟遊戲事件同幀）；BGM 用 Walzer（和聲與編曲不是合成配方能取代的）。
- 銜接點：共用 master limiter 概念防爆音；音樂 duck 閃避重要 SFX；兩邊 reverb 參數對齊同一空間（街道/室內），避免音樂和音效不在同一個世界。
- 若遊戲只要氛圍 drone 或極簡 loop，12 的適應式分層就夠，不必引入引擎；需要真和弦進行、鼓組、樂器質感才上 Walzer。

## 遊戲套用

### 適應式音樂實作步驟

1. 先定進行與速度：4–8 小節 loop、一個和弦進行字串貫穿所有軌。
2. 分三層寫：底層 pad/bass（常駐）、中層 kick/snare/hats（0.3–0.4）、上層 lead/arp/打擊（0.7–0.8）；每層單獨聽都成立、疊起來不打架。
3. 用 `.during()` 做段落呼吸：例如 lead 只在 loop 後半進，避免全程滿編疲勞。
4. 渲染 `--intensity` 低/中/高三版 WAV，查電平與接縫，再進遊戲。
5. 遊戲端：使用者手勢（點擊開始）後 `play(song, { intensity: 0.3, base })`，狀態變化只改 intensity，不切歌。
6. intensity 平滑：遊戲邏輯給目標值，JS 端每幀或每 100 ms 緩動趨近，避免門檻附近抖動反覆淡入淡出（引擎淡入淡出速度未確認，先自做平滑）。

### intensity 對應戰鬥狀態（經驗對照，未實測）

| 遊戲狀態 | intensity | 進來的層 |
| --- | --- | --- |
| 探索／安全區 | 0.1–0.3 | pad、稀疏 keys |
| 接近敵人／警戒 | 0.4–0.6 | ＋bass 脈動、hats |
| 戰鬥 | 0.75–0.9 | ＋kick/snare、lead |
| Boss／高潮 | 0.95–1.0 | ＋arp、打擊、riser（`.during` 限段落） |
| 結算／死亡 | 降回 0.1 或 `update()` 換歌 | 只剩 pad 尾音 |

- 連續值也可以映射血量、敵人數、剩餘時間，音樂跟著壓力走；門檻間距拉開（0.35 / 0.75）比密門檻好聽。

### 單檔遊戲整合注意

- **base 路徑**：`play(song, { base: "/walzer/" })` 指向 `public/` 部署位置；正式版要把 `public/engine/`（worklet.js＋wasm）複製進網站靜態檔，並一併出貨 `LICENSE` 與 `THIRD_PARTY_NOTICES.txt`（WASM 含 ZzFX port 的 MIT 通知）。
- **取樣抓取 0.5–8 MB**：取樣不在 npm 套件裡，預設從 Walzer repo 以 pinned commit 抓（`AUDIO_URL`），只抓歌曲用到的檔案（範例約 0.5–8 MB 無損 FLAC；全部內建音色約 20 MB）；Cache Storage 快取，第二次造訪不重抓。
- **自架取樣**：設 `audio: base + "audio/"` 指向自己複製的 `public/audio/`，不依賴對方 repo 在線；正式出貨建議自架。
- **離線／單檔取捨**：
  - 純單檔 HTML（我們 jam 遊戲的慣例）塞不下 WASM＋取樣：要嘛改多檔部署（index＋engine/＋audio/），要嘛放棄 Walzer 用 12 的程序音樂。
  - 折衷：只用合成器音色（`sawtooth`、presets、`z_*`）避開取樣抓取，但 WASM 350 KB gzip 仍需外部檔案或 base64 內嵌（未確認官方支援內嵌，別假設可行）。
  - GitHub Pages 多檔沒問題：engine 與 audio 當靜態資產推上去即可，注意 repo 體積與首載時間。
- 載入體驗：`Player.load()` 先載、`onProgress` 顯示進度、開始按鈕同時解鎖 AudioContext；編輯器是先播前 4 秒已到齊的聲音、其餘小節線加入，遊戲可比照但未確認 API 是否直接支援。

## 授權紅線

已查證結論（2026-12-13）：

- **Walzer 本體 MIT**：程式碼、範例歌曲、自製音色可商用，保留授權聲明；出貨帶 `LICENSE`＋`THIRD_PARTY_NOTICES.txt`。
- **內建取樣多為 CC0 / Unlicense**：uzu-drumkit（Unlicense）、Sonic Pi 鼓與轉場（CC0）、VCSL 鋼琴/管弦打擊/豎琴等（CC0）、人聲音節（CC0）——可出貨。
- **FluidR3 MIT**：`warmPad`、`brassChord`、`brassLead` 與 on-demand 的 `gm_*` General MIDI 音源——可出貨，保留通知。
- **Dirt-Samples 與鼓機包無授權，不可出貨**：`samples('github:tidalcycles/dirt-samples')` 與 `.bank()` 鼓機包無整體授權，Walzer 不內建、不快取、只在歌曲 opt-in 時 runtime 抓；文件明說不要出貨使用它們的歌曲或匯出。我們一律不用，連試聽 demo 都避免養成依賴。
- 自載 `samples()` 包授權不明：編譯器警告、匯出警告、不進快取；只用自己確認過授權的來源，並記錄來源與授權（同 reference 06 的素材紀律）。
- Tonal 音階/voicing 套件 MIT；mini-notation 概念源自 Tidal Cycles，Walzer 實作是自己的，學方法不碰 Strudel/Tidal 原始碼（其 CONTRIBUTING 也明文禁止貢獻者讀）。

## 風險與不要照抄

- **早期階段、API 會變**：函式名、參數、記法符號都可能改版；鎖定版本、升級前讀 CHANGELOG 遷移說明，歌曲檔案跟引擎版本一起版控。
- **文件警告 agent 查最新 docs**：這是寫給 agent 的硬規則——每次寫歌先讀所用版本的 API.md，不要用訓練記憶裡的 Tidal/Strudel 寫法硬套，跑不起來還難查。
- **取樣預設從 repo 抓**：依賴對方 repo 與 pinned URL；正式出貨自架 `audio/`，並在離線/內網環境先驗證。
- 音質與效能未實測：350 KB、0.5–8 MB 為文件數字；AudioWorklet 在低階手機的 CPU 佔用、與 Three.js 渲染搶主執行緒的程度**未確認**，導入前在目標裝置實測幀率與爆音。
- 不要照抄：範例歌曲的旋律與編曲（學結構不抄歌）、Dirt-Samples 的音色名當設計依賴、把 intensity 門檻數字當普世常數（依編曲密度調）。
- 歌曲字串執行注意：`play()` 接受字串歌曲時用 `new Function` 執行，只餵自己信任的程式碼；玩家自製歌曲功能要走編輯器的 sandbox 路徑，不要直接 evaluate 外來字串。

## 驗收清單

- [ ] 歌曲編譯零 warnings，score 小節數與每軌音符數符合預期
- [ ] 低/中/高三種 intensity 各渲染一版 WAV，電平不削波、層次進出自然
- [ ] loop 接縫無空隙無 click（多圈渲染檢查 wrap）
- [ ] 遊戲狀態切換只改 intensity，門檻附近不抖動
- [ ] 取樣自架或確認 pinned URL 可用，首載體積與進度提示合理
- [ ] 只用 MIT/CC0/Unlicense 音色，`LICENSE` 與第三方通知隨出貨
- [ ] 目標裝置實測：幀率、爆音、AudioContext 解鎖、背景切換 resume
