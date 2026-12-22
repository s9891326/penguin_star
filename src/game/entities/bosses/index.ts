import type { BossKind } from '../../levels/tiled'
import { AnglerKing } from './AnglerKing'
import { BaronTusk } from './BaronTusk'
import type { BossBase, BossContext } from './BossBase'
import { MechanicalCuckoo } from './MechanicalCuckoo'
import { MistSpirit } from './MistSpirit'
import { OwlMagician } from './OwlMagician'
import { Rattlesnake } from './Rattlesnake'
import { ShadowPenguin } from './ShadowPenguin'
import { SnowBear } from './SnowBear'
import { SpriteCaptain } from './SpriteCaptain'

/** 依種類生成 BOSS。x = 中心、feetY = 腳底；quick = 重生後的重打，入場演出縮短。 */
export function createBoss(
  kind: BossKind,
  ctx: BossContext,
  x: number,
  feetY: number,
  quick: boolean,
): BossBase {
  switch (kind) {
    case 'snowBear':
      return new SnowBear(ctx, x, feetY, quick)
    case 'rattlesnake':
      return new Rattlesnake(ctx, x, feetY, quick)
    case 'owlMagician':
      return new OwlMagician(ctx, x, feetY, quick)
    case 'anglerKing':
      return new AnglerKing(ctx, x, feetY, quick)
    case 'mechanicalCuckoo':
      return new MechanicalCuckoo(ctx, x, feetY, quick)
    case 'baronTusk':
      return new BaronTusk(ctx, x, feetY, quick)
    case 'mistSpirit':
      return new MistSpirit(ctx, x, feetY, quick)
    case 'shadowPenguin':
      return new ShadowPenguin(ctx, x, feetY, quick)
    case 'spriteCaptain':
    case 'cactusCaptain':
    case 'beaverCaptain':
    case 'urchinCaptain':
    case 'clockCaptain':
    case 'shadowCaptain':
      return new SpriteCaptain(ctx, kind, x, feetY, quick)
  }
}
