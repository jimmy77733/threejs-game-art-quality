// 自適應解析度：量測幀時間，慢了降 pixelRatio，快了慢慢升回
// 來源概念：Black Rain / Vespers / Railgun 的品質分級與慢幀自動降級
// 降級順序原則：先降解析度，再關後製，最後才減物件（見 references/10）

export class AdaptiveResolution {
  constructor(renderer, { maxRatio = 1.75, minRatio = 0.6, targetMs = 16.7 } = {}) {
    this.renderer = renderer;
    this.maxRatio = Math.min(window.devicePixelRatio || 1, maxRatio);
    this.minRatio = minRatio;
    this.targetMs = targetMs;
    this.ratio = this.maxRatio;
    this.ema = targetMs; // 幀時間指數移動平均
    this.cooldown = 0;
    this.apply();
  }

  apply() {
    this.renderer.setPixelRatio(this.ratio);
  }

  // 每幀呼叫，傳入本幀毫秒數；回傳目前 ratio
  frame(dtMs) {
    this.ema = this.ema * 0.95 + dtMs * 0.05;
    if (this.cooldown > 0) { this.cooldown--; return this.ratio; }
    if (this.ema > this.targetMs * 1.25 && this.ratio > this.minRatio) {
      this.ratio = Math.max(this.minRatio, this.ratio * 0.85);
      this.apply();
      this.cooldown = 60; // 降完等 60 幀再評估，避免震盪
    } else if (this.ema < this.targetMs * 0.7 && this.ratio < this.maxRatio) {
      this.ratio = Math.min(this.maxRatio, this.ratio * 1.1);
      this.apply();
      this.cooldown = 180; // 升回要保守
    }
    return this.ratio;
  }
}
