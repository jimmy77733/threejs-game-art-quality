// 程序化音效合成：零音檔，WebAudio 即時合成
// 概念來源：Black Rain（全合成＋convolver 殘響）、Foundry（Worker 預渲染變體）
// 用法：const sfx = new ProceduralSFX(); 按鈕/首次點擊呼叫 sfx.unlock();
//       sfx.shoot(); sfx.explosion(); sfx.hit(); sfx.pickup(); sfx.click();

export class ProceduralSFX {
  constructor({ masterVolume = 0.5, maxVoices = 24 } = {}) {
    this.ctx = null;
    this.masterVolume = masterVolume;
    this.maxVoices = maxVoices;
    this.voices = 0;
  }

  unlock() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.masterVolume;
    // limiter 防多音效疊加爆音
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -12; comp.ratio.value = 12;
    this.master.connect(comp).connect(this.ctx.destination);
    // 程序脈衝響應殘響（街道/室內感）
    this.reverb = this.ctx.createConvolver();
    this.reverb.buffer = this.impulse(1.8, 2.5);
    this.reverbGain = this.ctx.createGain();
    this.reverbGain.gain.value = 0.25;
    this.reverb.connect(this.reverbGain).connect(this.master);
  }

  impulse(seconds, decay) {
    const rate = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(2, rate * seconds, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < d.length; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, decay);
      }
    }
    return buf;
  }

  noiseBuffer(seconds = 1) {
    if (this._noise) return this._noise;
    const rate = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, rate * seconds, rate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return (this._noise = buf);
  }

  // 通用發聲：source -> filter -> gain 包絡 -> master (+殘響送出)
  voice({ type = 'noise', freq = 1000, freqEnd = null, filterType = 'lowpass',
          q = 0.7, duration = 0.2, volume = 0.5, reverbSend = 0.3, wave = 'sine' }) {
    if (!this.ctx || this.voices >= this.maxVoices) return;
    const t = this.ctx.currentTime;
    let src;
    if (type === 'noise') {
      src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer();
      src.loop = true;
    } else {
      src = this.ctx.createOscillator();
      src.type = wave;
      src.frequency.setValueAtTime(freq, t);
      if (freqEnd) src.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + duration);
    }
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType; filter.Q.value = q;
    filter.frequency.setValueAtTime(freq, t);
    if (type === 'noise' && freqEnd) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t + duration);
    }
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    src.connect(filter).connect(gain).connect(this.master);
    if (reverbSend > 0) {
      const send = this.ctx.createGain();
      send.gain.value = reverbSend;
      gain.connect(send).connect(this.reverb);
    }
    this.voices++;
    src.onended = () => { this.voices--; };
    src.start(t); src.stop(t + duration + 0.05);
  }

  shoot() { // 槍聲：噪聲爆發 + 低頻 thump
    this.voice({ freq: 3500, freqEnd: 300, duration: 0.16, volume: 0.7 });
    this.voice({ type: 'osc', wave: 'triangle', freq: 150, freqEnd: 45, duration: 0.12, volume: 0.6, reverbSend: 0.1 });
  }
  explosion() {
    this.voice({ freq: 900, freqEnd: 60, duration: 0.9, volume: 0.9, reverbSend: 0.6 });
    this.voice({ type: 'osc', wave: 'sine', freq: 90, freqEnd: 30, duration: 0.8, volume: 0.8, reverbSend: 0.2 });
  }
  hit() { this.voice({ freq: 2000, freqEnd: 800, filterType: 'bandpass', q: 2, duration: 0.08, volume: 0.35 }); }
  pickup() {
    this.voice({ type: 'osc', wave: 'sine', freq: 880, freqEnd: 1320, duration: 0.14, volume: 0.3, reverbSend: 0.15 });
  }
  click() { this.voice({ type: 'osc', wave: 'square', freq: 1200, duration: 0.04, volume: 0.12, reverbSend: 0 }); }
  jump() { this.voice({ type: 'osc', wave: 'sine', freq: 300, freqEnd: 620, duration: 0.16, volume: 0.25, reverbSend: 0.1 }); }
  footstep() { this.voice({ freq: 500, freqEnd: 150, duration: 0.07, volume: 0.18, reverbSend: 0.2 }); }
}
