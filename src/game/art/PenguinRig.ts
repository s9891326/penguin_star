import Phaser from 'phaser'
import { ACTIONS, blendPoses, sampleAction } from './animations'
import type { ActionName, FullPose, Poses } from './animations'
import type { PaletteId } from './palettes'
import { DEFAULT_HAT, FX_PALETTE, texKey } from './penguinParts'
import type { BeakKind, EyeKind, HatKey, PartKind } from './penguinParts'
import { TEXTURE_SCALE } from './textureFactory'

/**
 * 階層（座標原點＝腳底中央，y 往上為負）：
 *   rig(Container：玩家縮放) → flip(朝向) → root
 *     ├ torso（軸心＝身體底部）：wingR、body、belly、wingL、scarf、badge、face(blush/eyes/beak)、hat
 *     └ footL / footR / fx（腳畫在身體前面，腳趾才看得到）
 */

type V2 = { x: number; y: number }
const TORSO: V2 = { x: 0, y: -6 }
const FACE: V2 = { x: 3, y: -43 }

/** 各部件在 rig 座標的靜止位置（部件的 pivot 落在此處）與靜止旋轉（度）。 */
const REST = {
  body: { x: 0, y: -4 },
  belly: { x: 0, y: -7 },
  scarf: { x: 1, y: -32 },
  badge: { x: 9.9, y: -26.2 },
  wingL: { x: -13.5, y: -31 },
  wingR: { x: 15, y: -30.5 },
  footL: { x: -9.5, y: -5.2 },
  footR: { x: 8.5, y: -5.2 },
  blush: { x: 2.7, y: -40.6 },
  eyes: { x: 3, y: -44.8 },
  beak: { x: 4, y: -44.5 },
  hat: { x: -0.9, y: -56 },
  bulb: { x: -37, y: -50 },
  sparkleA: { x: -34, y: -22 },
  sparkleB: { x: 32, y: -58 },
  sparkleC: { x: 36, y: -26 },
}
const REST_ROT = { wingL: 28, wingR: -22, hat: 0, badge: 0 }
const FX_PARTS = ['bulb', 'sparkleA', 'sparkleB', 'sparkleC'] as const

const DEG = Math.PI / 180
const S = 1 / TEXTURE_SCALE
/** 換動作時，從目前姿勢混合到新動作的時間（毫秒），不會瞬間跳一下 */
const BLEND_MS = 90
/** 帽子比身體略小，比例更接近參考圖 */
const HAT_SCALE = 0.85

const sub = (a: V2, b: V2): V2 => ({ x: a.x - b.x, y: a.y - b.y })

export class PenguinRig extends Phaser.GameObjects.Container {
  /** 動畫播放速度倍率 */
  speed = 1

  private paletteId: PaletteId
  private hatKey: HatKey = DEFAULT_HAT
  private action: ActionName = 'idle'
  private elapsed = 0
  /** 目前畫面上的姿勢，與換動作那一刻的姿勢（混合起點） */
  private shown?: Poses
  private blendFrom?: Poses
  private blendLeft = 0
  private onComplete?: () => void
  private hatBulge = false

  private flip: Phaser.GameObjects.Container
  private rootC: Phaser.GameObjects.Container
  private torsoC: Phaser.GameObjects.Container
  private faceC: Phaser.GameObjects.Container
  private imgs = {} as Record<string, Phaser.GameObjects.Image>
  private eyeKind: EyeKind = 'open'
  private beakKind: BeakKind = 'closed'

  constructor(scene: Phaser.Scene, x: number, y: number, palette: PaletteId = 'blue') {
    super(scene, x, y)
    this.paletteId = palette

    this.flip = new Phaser.GameObjects.Container(scene)
    this.rootC = new Phaser.GameObjects.Container(scene)
    this.torsoC = new Phaser.GameObjects.Container(scene, TORSO.x, TORSO.y)
    this.faceC = new Phaser.GameObjects.Container(scene, FACE.x - TORSO.x, FACE.y - TORSO.y)
    this.add(this.flip)
    this.flip.add(this.rootC)

    const mk = (id: string, at: V2, parent: Phaser.GameObjects.Container, pivot: V2) => {
      const img = new Phaser.GameObjects.Image(scene, at.x - pivot.x, at.y - pivot.y, '__DEFAULT')
      img.setScale(S)
      this.imgs[id] = img
      parent.add(img)
      return img
    }

    // 繪製順序 = 加入順序
    this.rootC.add(this.torsoC)
    mk('footL', REST.footL, this.rootC, { x: 0, y: 0 })
    mk('footR', REST.footR, this.rootC, { x: 0, y: 0 }).setFlipX(true)
    // 遠側的翅膀畫在身體後面，只露出外緣（和對話立繪一樣）
    mk('wingR', REST.wingR, this.torsoC, TORSO).setFlipX(true)
    mk('body', REST.body, this.torsoC, TORSO)
    mk('belly', REST.belly, this.torsoC, TORSO)
    mk('wingL', REST.wingL, this.torsoC, TORSO)
    mk('scarf', REST.scarf, this.torsoC, TORSO)
    mk('badge', REST.badge, this.torsoC, TORSO).setRotation(REST_ROT.badge * DEG)
    this.torsoC.add(this.faceC)
    mk('blush', REST.blush, this.faceC, FACE)
    mk('eyes', REST.eyes, this.faceC, FACE)
    mk('beak', REST.beak, this.faceC, FACE)
    mk('hat', REST.hat, this.torsoC, TORSO)
    for (const id of FX_PARTS) {
      const part: PartKind = id === 'bulb' ? 'bulb' : 'sparkle'
      const img = mk(id, REST[id], this.rootC, { x: 0, y: 0 })
      img.setTexture(texKey(FX_PALETTE, part))
      img.setAlpha(0)
    }

    this.applyTextures()
    this.play('idle')
    scene.add.existing(this)
  }

  // ───────────── 公開介面 ─────────────

  play(action: ActionName, opts: { onComplete?: () => void } = {}) {
    this.action = action
    this.elapsed = 0
    this.blendFrom = this.shown
    this.blendLeft = this.shown ? BLEND_MS : 0
    this.onComplete = opts.onComplete
    this.apply()
    return this
  }

  get currentAction() {
    return this.action
  }

  setFacing(dir: 'left' | 'right') {
    this.flip.scaleX = dir === 'left' ? -1 : 1
    return this
  }

  setHat(key: HatKey) {
    this.hatKey = key
    this.applyTextures()
    return this
  }

  /** 帽子鼓鼓（收著東西）：任何動作下帽子都撐大；hatFull / swallow / spit 自帶鼓起姿勢，不重複放大。 */
  setHatBulge(on: boolean) {
    this.hatBulge = on
    return this
  }

  /** 整隻染色（暗影企鵝）；眼睛保持原色，看起來像在發光。fill = 整片塗滿（受擊閃白）。 */
  setTint(color: number, fill = false) {
    for (const [id, img] of Object.entries(this.imgs))
      if (fill) img.setTintFill(color)
      else if (id === 'eyes') img.clearTint()
      else img.setTint(color)
    return this
  }

  setPalette(id: PaletteId) {
    this.paletteId = id
    this.applyTextures()
    return this
  }

  /** 定格到目前動作的某個位置（0~1），開發預覽用。 */
  seek(fraction: number) {
    this.elapsed = fraction * ACTIONS[this.action].duration
    this.blendLeft = 0
    this.apply()
    return this
  }

  preUpdate(_time: number, delta: number) {
    if (this.speed === 0) return
    this.elapsed += delta * this.speed
    this.blendLeft = Math.max(0, this.blendLeft - delta * this.speed)
    this.apply()
  }

  // ───────────── 內部 ─────────────

  private useTexture(id: string, part: PartKind, variant = 'default') {
    const img = this.imgs[id]
    const key = texKey(this.paletteId, part, variant)
    if (!this.scene.textures.exists(key)) {
      if (part === 'scarf') {
        img.setVisible(false) // 只有黑企鵝有領巾
        return
      }
      throw new Error(`企鵝貼圖尚未載入：${key}（請先 await loadPenguinTextures）`)
    }
    img.setTexture(key)
    img.setVisible(true)
  }

  private applyTextures() {
    this.useTexture('body', 'body')
    this.useTexture('belly', 'belly')
    this.useTexture('scarf', 'scarf')
    this.useTexture('badge', 'badge')
    this.useTexture('wingL', 'wing')
    this.useTexture('wingR', 'wing')
    this.useTexture('footL', 'foot')
    this.useTexture('footR', 'foot')
    this.useTexture('blush', 'blush')
    this.useTexture('hat', 'hat', this.hatKey)
    this.useTexture('eyes', 'eyes', this.eyeKind)
    this.useTexture('beak', 'beak', this.beakKind)
  }

  private place(
    c: Phaser.GameObjects.Components.Transform,
    rest: V2,
    rot: number,
    p: FullPose,
    base = 1,
  ) {
    c.setPosition(rest.x + p.x, rest.y + p.y)
    c.setRotation((rot + p.r) * DEG)
    c.setScale(base * p.sx, base * p.sy)
  }

  private apply() {
    const def = ACTIONS[this.action]
    const sample = sampleAction(def, this.elapsed)
    const P =
      this.blendFrom && this.blendLeft > 0
        ? blendPoses(this.blendFrom, sample.poses, 1 - this.blendLeft / BLEND_MS)
        : sample.poses
    this.shown = P

    this.place(this.rootC, { x: 0, y: 0 }, 0, P.root)
    this.place(this.torsoC, TORSO, 0, P.torso)
    this.place(this.faceC, sub(FACE, TORSO), 0, P.face)

    // 這三個部件在 torso 內，位置要扣掉 torso 軸心
    const bulge = this.hatBulge && !['hatFull', 'swallow', 'spit'].includes(this.action)
    const part = (id: 'wingL' | 'wingR' | 'hat', rot: number) => {
      const pose =
        id === 'hat' && bulge ? { ...P.hat, sx: P.hat.sx * 1.22, sy: P.hat.sy * 1.3 } : P[id]
      this.place(this.imgs[id], sub(REST[id], TORSO), rot, pose, id === 'hat' ? S * HAT_SCALE : S)
    }
    // 腳在 rootC 內（軸心 = rig 原點），其餘在 torso 內
    this.place(this.imgs.footL, REST.footL, 0, P.footL, S)
    this.place(this.imgs.footR, REST.footR, 0, P.footR, S)
    part('wingL', REST_ROT.wingL)
    part('wingR', REST_ROT.wingR)
    part('hat', REST_ROT.hat)

    for (const id of FX_PARTS) {
      const p = P[id]
      this.place(this.imgs[id], REST[id], 0, p, S)
      this.imgs[id].setAlpha(p.a)
    }

    if (sample.eyes !== this.eyeKind) {
      this.eyeKind = sample.eyes
      this.useTexture('eyes', 'eyes', this.eyeKind)
    }
    if (sample.beak !== this.beakKind) {
      this.beakKind = sample.beak
      this.useTexture('beak', 'beak', this.beakKind)
    }

    if (sample.finished && this.onComplete) {
      const done = this.onComplete
      this.onComplete = undefined
      done()
    }
  }
}
