/** 可操作角色的資料（GDD §4.6）。純資料，不依賴 Phaser。 */
import type { PaletteId } from '../art/palettes'
import type { CharacterId } from '../../store/progressLogic'

export interface Character {
  id: CharacterId
  name: string
  palette: PaletteId
  /** 走 / 跑 / 游的速度倍率 */
  speedMul: number
  /** 拍翅次數比 tuning.flapMax 多 / 少幾下 */
  flapDelta: number
  maxHp: number
  lassoRangeMul: number
  /** 套索拉回 / 收回的速度倍率 */
  lassoReturnMul: number
  /** 跑動中按 ↓ 的專屬動作 */
  special: 'bellySlide' | 'shadowDash'
  /** 選角畫面的一句說明 */
  blurb: string
}

export const CHARACTERS: Record<CharacterId, Character> = {
  blue: {
    id: 'blue',
    name: '藍企鵝',
    palette: 'blue',
    speedMul: 1,
    flapDelta: 0,
    maxHp: 6,
    lassoRangeMul: 1,
    lassoReturnMul: 1,
    special: 'bellySlide',
    blurb: '拍翅 5 次 · 血量 6 · 腹部滑行',
  },
  black: {
    id: 'black',
    name: '黑企鵝',
    palette: 'black',
    speedMul: 1.2,
    flapDelta: -2,
    maxHp: 5,
    lassoRangeMul: 0.75,
    lassoReturnMul: 1.35,
    special: 'shadowDash',
    blurb: '速度快 · 拍翅 3 次 · 血量 5 · 影子衝刺（無敵）',
  },
}
