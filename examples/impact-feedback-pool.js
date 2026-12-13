// 命中回饋池：彈痕 + 依材質碎屑 + 事件光，破壞假象的核心
// 來源概念：Foundry Shift（彈痕池 48、爆發池 24、表面分類、事件光 5 盞）
// 純邏輯版（不綁 three 版本）：呼叫端提供 spawnDecal / spawnDebris / spawnFlash 實作
// 表面分類：concrete 碎屑灰、metal 火花、wood 木屑、water 水花、flesh 血霧

export const SURFACE_FX = {
  concrete: { debris: 'dust', color: 0x9a958c, count: 10, decal: 'chip' },
  metal: { debris: 'spark', color: 0xffc266, count: 14, decal: 'scorch' },
  wood: { debris: 'splinter', color: 0xb08954, count: 12, decal: 'hole' },
  water: { debris: 'splash', color: 0xbfe3ff, count: 16, decal: null },
  glass: { debris: 'shard', color: 0xd8f4ff, count: 18, decal: 'crack' },
  flesh: { debris: 'blood', color: 0x8f1d1d, count: 12, decal: null },
};

export class ImpactPool {
  constructor({ decalLimit = 48, decalLife = 5, eventLightLimit = 5, hooks }) {
    this.decalLimit = decalLimit;
    this.decalLife = decalLife; // 秒
    this.eventLightLimit = eventLightLimit;
    this.hooks = hooks; // {spawnDecal, spawnDebris, spawnFlash, removeDecal}
    this.decals = []; // {handle, born}
    this.eventLights = []; // {pos, color, born, life}
  }

  // hit: {point:{x,y,z}, normal:{x,y,z}, surface:'concrete'|...}
  hit(hit, now) {
    const fx = SURFACE_FX[hit.surface] ?? SURFACE_FX.concrete;
    if (fx.decal) {
      const handle = this.hooks.spawnDecal(hit.point, hit.normal, fx.decal);
      this.decals.push({ handle, born: now });
      while (this.decals.length > this.decalLimit) {
        this.hooks.removeDecal(this.decals.shift().handle);
      }
    }
    this.hooks.spawnDebris(hit.point, hit.normal, fx);
    this.flash(hit.point, fx.color, now, 0.12);
  }

  // 破壞/爆炸瞬間：閃光 + 大量碎屑 + 事件光照亮地面（不用真碎片）
  breakBurst(point, color, now) {
    this.hooks.spawnDebris(point, { x: 0, y: 1, z: 0 }, { debris: 'spark', color, count: 20 });
    this.flash(point, color, now, 0.35);
  }

  flash(point, color, now, life) {
    this.hooks.spawnFlash?.(point, color, life);
    this.eventLights.push({ pos: point, color, born: now, life });
    if (this.eventLights.length > this.eventLightLimit) this.eventLights.shift();
  }

  // 每幀呼叫：清過期彈痕，回傳目前事件光（餵給 light-pool 的 uniform）
  update(now) {
    while (this.decals.length && now - this.decals[0].born > this.decalLife) {
      this.hooks.removeDecal(this.decals.shift().handle);
    }
    this.eventLights = this.eventLights.filter((l) => now - l.born < l.life);
    return this.eventLights.map((l) => ({
      x: l.pos.x, z: l.pos.z,
      radius: 6, intensity: 1 - (now - l.born) / l.life,
      color: [((l.color >> 16) & 255) / 255, ((l.color >> 8) & 255) / 255, (l.color & 255) / 255],
    }));
  }
}
