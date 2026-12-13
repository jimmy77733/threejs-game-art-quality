# 12 — 程序化音效與音樂（WebAudio）

網頁遊戲音效的目標和美術一樣：回饋堆疊、零首載、風格統一。Black Rain 全音效 WebAudio 程序合成＋街道 convolver 殘響、Foundry 用 Web Worker 預渲染音效變體，都是「不帶音檔」的實證。本檔參數多為經驗值，交付前要實際戴耳機聽過，不要只看程式。

## 三條路線

| 路線 | 做法 | 優點 | 代價 | 適合 |
|---|---|---|---|---|
| A 程序合成 | 播放當下用振盪器＋噪聲＋濾波即時合成 | 零首載、可隨參數變化（距離、材質、強度）、無授權問題 | 音色天花板低，真實槍械/人聲做不像；每發都要建節點 | 射擊、命中、UI、環境音、jam |
| B 預渲染變體 | 開局用 OfflineAudioContext 或 Web Worker 把合成配方渲染成多個變體 AudioBuffer，播放時挑一個 | 播放成本低、變體避免機關槍式重複感、可離線加殘響 | 開局渲染時間與記憶體；變體數有限 | 高頻音效（槍聲、腳步、命中） |
| C 外部音檔 | CC0/授權音檔（見 reference 06 紀律） | 真實感上限最高 | 首載體積、授權記錄、風格拼貼 | 主題音樂、環境錄音、關鍵演出 |

實務混搭：高頻回饋走 B、環境與音樂走 A、主題曲走 C。先 A 打通，聽感不夠再升級，不要一開始就背音檔體積。

## WebAudio 基本架構

- **解鎖時機**：瀏覽器要求使用者手勢才能啟動 AudioContext。做法：第一次 click/keydown/touch 時建立或 `resume()`，並播放一個無聲 buffer 確認解鎖；開始畫面放「點擊開始」同時當解鎖點，不要等第一次開槍才發現沒聲音。
- **訊號鏈**：`source → gain（單音）→ panner（空間）→ bus（sfx/music/ambient 分軌）→ master gain → limiter（DynamicsCompressor）→ destination`。分軌讓設定頁能分開調音量，也方便適應式音樂 ducking（爆炸時音樂自動壓低）。
- **Limiter 防爆音**：master 前掛 DynamicsCompressor，threshold 約 -12 dB、ratio 12 以上（經驗值），避免多音疊加削波。單音 gain 預留 headroom，不要每個音都 1.0。
- **共用噪聲 buffer**：開局生成一塊 1–2 秒白噪聲 AudioBuffer 全域共用，播放時用不同 offset/rate 取樣，不要每發重新生成。
- **節點回收**：一次性節點播完要 `disconnect()`，用 `onended` 清理；高頻音效走池化（見效能段）。

## 合成配方表

通用骨架：**瞬態（transient）＋本體＋尾巴**。瞬態用短噪聲爆發或方波 click，本體決定音色，尾巴用濾波掃頻＋指數衰減包絡。以下參數為起始經驗值，依遊戲尺度微調。

| 音效 | 配方 | 參數範圍（經驗值） |
|---|---|---|
| 槍聲 | 噪聲爆發＋低通掃頻＋低頻正弦 thump | 噪聲 0.05–0.15 s，lowpass 6000→400 Hz 掃頻；thump 60–120 Hz、0.1 s；總長 0.15–0.4 s。步槍短脆、霰彈加長加低、狙擊加長尾殘響 |
| 爆炸 | 粉紅噪聲＋低通慢掃＋次低頻 | 噪聲 0.8–2.5 s，lowpass 3000→80 Hz；次低頻 30–60 Hz 正弦 0.5–1.5 s；起音加 0.01 s 噪聲瞬態。距離遠時只留低頻（見空間段） |
| 命中 hitmarker | 短促高頻 tick | 方波/三角波 1800–3200 Hz、0.03–0.06 s，快速衰減；爆頭升半音或加第二聲。音量小但穿透，不要蓋槍聲 |
| 受傷 | 低頻悶響＋噪聲 | 正弦 90–150 Hz 滑降、0.2 s，疊低通噪聲；配合畫面紅暈，不要只靠聲音 |
| 腳步 | 短噪聲＋帶通，依材質換頻段 | 0.05–0.12 s；木地板 bandpass 400–800 Hz、混凝土 800–2000 Hz、草地 lowpass 600 Hz＋沙沙長尾、水面加氣泡高頻。左右腳微調 pitch ±5%、音量隨速度 |
| UI 點擊/確認 | 正弦 blip | 點擊 600–900 Hz、0.04 s；確認雙音上行（如 660→990 Hz）；取消下行。音量比遊戲音低 6–10 dB |
| 拾取/金幣 | 雙音琶音 | 方波或三角波兩音（如 988→1319 Hz），各 0.06–0.1 s，帶一點高頻閃爍；連續拾取 pitch 階梯上升很有爽感 |
| 跳躍/落地 | 滑音/悶響 | 跳躍正弦 300→600 Hz 滑升 0.15 s；落地噪聲低通＋60–90 Hz thump，強度隨落下速度 |
| 引擎 | 鋸齒波＋低通，pitch 隨 RPM | 基頻 40–200 Hz 隨轉速，疊次諧波與噪聲風切；換檔 pitch 頓挫。長時間播放注意節點參數用 `setTargetAtTime` 平滑，避免 zipper noise |
| 風 | 粉紅噪聲＋低通＋LFO 掃頻 | lowpass 300–900 Hz 以 0.05–0.2 Hz LFO 擺動，音量隨高度/速度；陣風用隨機 gain 包絡 |
| 雨 | 白噪聲＋高通/帶通分層 | 近層 bandpass 2000–6000 Hz 細沙、遠層 lowpass 1200 Hz 悶響，兩層比例隨室內外切換；偶發滴答聲隨機觸發 |
| 水（河流/海浪） | 粉紅噪聲＋低通 LFO | 海浪 gain 以 6–10 s 週期起伏、濾波同步掃；河流穩定中頻＋隨機氣泡。涉水腳步另做 |
| 雷聲 | 噪聲長尾＋低通慢掃 | 起音裂響（高頻噪聲 0.05 s）＋本體 2–5 s 低通 400→60 Hz；閃電後延遲依距離（約 3 s/km，經驗值） |
| 傳送/魔法 | 滑音＋合唱感失諧 | 正弦/三角波 400→1600 Hz 滑升疊反向滑降，detune ±15 cents 兩層，尾巴加殘響 |

配方紀律：每個音效封裝成函式 `playX(intensity, position)`，參數（強度、距離、材質）進來決定音量/pitch/濾波，不要寫死一顆音到處播；同音效連播 pitch 隨機 ±3–8% 防重複感。

## 空間音效

- **PannerNode**：`panningModel: 'HRTF'` 耳機效果好但成本高，音源多時用 `'equalpower'`；`distanceModel: 'inverse'`、`refDistance` 依場景尺度（室內 1–3、開放場景 5–15，經驗值）、`maxDistance` 超過就靜音省效能。
- **Listener 跟相機**：每幀或相機移動時更新 listener 位置與朝向（`positionX` 等 AudioParam 用 `setTargetAtTime` 平滑），第一人稱尤其重要。
- **距離不只音量**：遠處聲音高頻先被吸收——距離越遠 lowpass 截止越低（經驗值：10 m 約 8 kHz、50 m 約 2 kHz、100 m 只剩低頻）。這比單純衰減更賣「遠」。
- **遮擋（occlusion）**：音源與玩家之間有牆時，加低通（截止 500–1500 Hz）＋音量壓低。射線檢測不要每幀全做，0.1–0.2 s 檢查一次或只查重要音源，參數平滑過渡避免跳變。
- **UI 音不空間化**：點擊、拾取、hitmarker 直接進 sfx bus，保證清楚；世界音才走 panner。

## 殘響（convolver）

- **程序脈衝響應**：生成一段指數衰減的立體聲噪聲 buffer 當 impulse response，長度決定空間大小（小房間 0.3–0.8 s、街道/大廳 1.5–3 s、教堂/洞穴 3–6 s，經驗值），衰減曲線 `exp(-t * k)`，左右聲道用不同噪聲種子製造寬度。
- **高頻衰減**：生成 IR 時逐段低通或讓後段噪聲振幅的高頻成分遞減，殘響才不刺耳；簡單做法是 IR 噪聲先過一次低通再衰減。
- **Send/return 架構**：各 bus 分一路 send 到 convolver 再回 master，send 量依音效與距離調整（遠處槍聲殘響比例高、近處乾聲為主）。Black Rain 的街道殘響就是這招，一支 convolver 黏合所有聲音。
- **成本**：convolver 是全域一支，不要每音一支；IR 越長成本越高，手機用短 IR 或關閉（見手機段）。

## 音樂

- **程序和弦進行**：用排程器（lookahead scheduling，`setInterval` 25 ms 檢查、提前 0.1 s 排音符）播放和弦進行＋琶音＋貝斯，音色用三角波/正弦＋低通＋殘響就夠氛圍。不要用 `setTimeout` 直接觸發音符，節奏會漂。
- **適應式分層（intensity）**：音樂拆層（底層 pad、節奏層、主旋律層、緊張層），依遊戲狀態（探索/戰鬥/Boss）交叉淡入淡出各層 gain；切換在小節邊界做，不要硬切。intensity 用 0–1 連續值，層 gain 依門檻平滑映射。
- **Ducking**：重要事件（爆炸、對話、受傷）時音樂 bus 短暫壓低 4–8 dB，0.1 s 壓下、0.5–1 s 恢復，sidechain 感就出來了。
- **主題曲**：程序音樂賣氛圍不賣記憶點，標題畫面或結算要記憶點就用 CC0 音檔（路線 C），遊戲內用程序分層。

## 效能與池化

- **同時發聲上限**：全域 voice 上限經驗值桌面 32–64、手機 16–32；超過時偷最舊或最不重要的 voice（依優先級：玩家槍聲/受傷 > 敵人 > 環境細節）。
- **節流**：同類音效最小間隔（腳步、命中、粒子爆裂等 30–80 ms，經驗值），怪物群同時命中不要疊 20 顆同音，合併成一顆加強版。
- **預渲染變體（路線 B）**：高頻音效開局渲染 4–8 個變體 buffer，播放只建 BufferSource＋gain，成本最低；Foundry 用 Worker 預渲染避免卡主執行緒，變體多時比照。
- **環境音用 loop buffer**：風/雨/水渲染 4–10 秒可循環 buffer（頭尾交叉淡化接縫），不要長時間跑即時濾波鏈。
- **距離剔除**：超過 maxDistance 的音源不建立節點；環境音源依玩家距離開關。

## 手機注意

- **iOS 解鎖**：AudioContext 必須在使用者手勢的同步呼叫鏈裡建立/resume，`touchend`/`click` 都可；解鎖後播放無聲 buffer 驗證。切到背景再回來 context 可能被 suspend，`visibilitychange` 時檢查並在下次手勢 resume。
- **靜音鍵**：iOS 靜音開關會讓 WebAudio 靜音（除非走媒體通道），這是系統行為不是 bug；設定頁提供音量控制與「無聲音請檢查靜音鍵」提示，不要假裝能繞過。
- **取樣率與延遲**：用預設 sampleRate，不要硬指定；`latencyHint: 'interactive'` 換低延遲，卡頓時改 `'balanced'`。
- **降級順序**：先關殘響或縮短 IR、再降 voice 上限、最後關環境層；音樂與關鍵回饋最後才動。

## 驗收清單

- [ ] 戴耳機完整玩一輪：開始、戰鬥、受傷、拾取、結算，每個事件都有聲音且不爆音、不刺耳
- [ ] 同音效連播 20 次不重複到煩（pitch/變體有變化），同時發聲到上限不卡頓
- [ ] 遠近測試：同一音源走遠，音量與高頻一起衰減；隔牆聲音變悶
- [ ] 殘響符合場景大小，室內外切換 send 量有變化
- [ ] 音樂分層切換在小節邊界、無硬切；爆炸時 ducking 有感
- [ ] 手機實測：首次點擊解鎖、背景切回恢復、靜音鍵提示正確（真機未測標未確認）
- [ ] 設定頁音量分軌有效，靜音真的全靜音
- [ ] console 無 AudioContext 警告殘留（未解鎖就播放的警告要清掉）

## 實作骨架（概念程式）

```js
// 全域音訊管理器：解鎖、分軌、limiter、共用噪聲
class GameAudio {
  constructor() {
    this.ctx = null;
    this.voices = 0;
    this.maxVoices = 48; // 經驗值，手機降到 24
  }

  unlock() {
    if (this.ctx) { this.ctx.resume(); return; }
    const ctx = new (window.AudioContext || window.webkitAudioContext)({
      latencyHint: 'interactive',
    });
    this.ctx = ctx;

    this.master = ctx.createGain();
    this.master.gain.value = 0.9;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.2;
    this.master.connect(limiter).connect(ctx.destination);

    this.bus = {};
    for (const name of ['sfx', 'music', 'ambient']) {
      const g = ctx.createGain();
      g.connect(this.master);
      this.bus[name] = g;
    }

    // 殘響 send/return
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.makeImpulse(2.2, 2.5); // 秒、衰減係數
    const reverbGain = ctx.createGain();
    reverbGain.gain.value = 0.35;
    this.reverb.connect(reverbGain).connect(this.master);

    // 共用噪聲 buffer
    const len = ctx.sampleRate * 2;
    this.noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }

  makeImpulse(seconds, decay) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = last * 0.72 + white * 0.28; // 簡單低通，殘響不刺耳
        data[i] = last * Math.pow(1 - i / len, decay);
      }
    }
    return buffer;
  }

  noiseSource() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    return src;
  }

  // 範例：槍聲 = 噪聲爆發 + 低通掃頻 + 低頻 thump
  gunshot({ intensity = 1, position = null } = {}) {
    if (!this.ctx || this.voices >= this.maxVoices) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.value = 0.7 * intensity;
    this.route(out, position, 0.25); // 含空間與殘響 send

    const noise = this.noiseSource();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(6000, t);
    lp.frequency.exponentialRampToValueAtTime(400, t + 0.12);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(1, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    noise.connect(lp).connect(noiseGain).connect(out);
    noise.start(t, Math.random());
    noise.stop(t + 0.2);

    const thump = ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(110, t);
    thump.frequency.exponentialRampToValueAtTime(50, t + 0.1);
    const thumpGain = ctx.createGain();
    thumpGain.gain.setValueAtTime(0.8, t);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    thump.connect(thumpGain).connect(out);
    thump.start(t);
    thump.stop(t + 0.13);

    this.trackVoice(noise);
  }

  route(node, position, reverbSend = 0) {
    if (position) {
      const panner = this.ctx.createPanner();
      panner.panningModel = 'equalpower';
      panner.distanceModel = 'inverse';
      panner.refDistance = 4;
      panner.maxDistance = 120;
      panner.positionX.value = position.x;
      panner.positionY.value = position.y;
      panner.positionZ.value = position.z;
      node.connect(panner).connect(this.bus.sfx);
    } else {
      node.connect(this.bus.sfx);
    }
    if (reverbSend > 0) {
      const send = this.ctx.createGain();
      send.gain.value = reverbSend;
      node.connect(send).connect(this.reverb);
    }
  }

  trackVoice(source) {
    this.voices++;
    source.onended = () => { this.voices--; };
  }
}
```

骨架原則：所有音效函式只負責合成與參數，解鎖、分軌、空間、殘響、voice 上限集中在管理器；遊戲邏輯只呼叫 `audio.gunshot({ position })` 這類語意介面，不直接碰 AudioContext。

## 常見破功點

| 症狀 | 原因 | 修法 |
|---|---|---|
| 第一次開槍沒聲音、之後正常 | AudioContext 未在手勢裡解鎖 | 開始畫面點擊時 unlock，不要等遊戲事件 |
| 機關槍像打字機、很煩 | 同一顆音原樣重播 | pitch 隨機 ±3–8%、預渲染變體輪替 |
| 爆炸糊成一團、破音 | 多音疊加無 limiter、單音 gain 太大 | master limiter＋單音 headroom＋節流合併 |
| 遠處槍聲太清楚、不像遠 | 只衰減音量沒衰減高頻 | 距離連動 lowpass 截止 |
| 殘響像浴室、蓋住本體 | IR 太長或 send 太大 | 縮短 IR、send 依距離與音效分級 |
| 音樂節奏漂移 | 用 setTimeout 觸發音符 | lookahead 排程器提前排 |
| 長時間玩聲音越來越卡 | 節點未 disconnect、voice 無上限 | onended 清理＋voice 上限偷舊 |
| iOS 完全沒聲音 | 靜音鍵或 context 被 suspend | 手勢 resume＋設定頁提示，不繞系統 |
| 引擎/風聲有滋滋雜音 | 參數直接跳變（zipper noise） | setTargetAtTime 平滑所有連續參數 |

## 與美術的配合

- 命中回饋堆疊（reference 01、03）：閃光、粒子、震屏、hitmarker、事件光、**聲音**同時發生才有打擊感；聲音晚一幀就覺得鈍，觸發點與視覺事件同幀。
- 材質分類共用：彈痕碎屑依表面分類（混凝土/金屬/木/水），腳步與命中音用同一份分類表，資料不矛盾。
- 環境音跟場景走：雨夜街道（reference 03）雨聲＋遠雷＋霓虹電流嗡鳴；水下（reference 08）低通一切＋氣泡＋鯨歌式滑音；教堂（reference 02）長殘響＋風聲穿拱。換場景先換環境音層，比換模型便宜。
- 音量也是構圖：前景音（玩家動作）最清楚、中景（敵人、機關）定位用、背景（環境、音樂）墊底；三層音量拉開，場景就有深度。
