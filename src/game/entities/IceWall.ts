import type Phaser from 'phaser'
import { TILESET_KEY } from '../art/tiles'
import { burst } from '../systems/fx'
import type { Geometry, Rect, SolidRect } from './playerLogic'
import type { HitTarget } from './targets'

const TILE = 16
/** 火焰每 0.2 秒燒一下，3 下（約 0.6 秒）融化。 */
const BURNS_TO_MELT = 3
const ICE_FRAME = 'ice-wall'
const ICE_TILE_X = 3 * TILE // 圖塊集第 3 格：冰面（內部）

/**
 * 冰牆：擋路的實心牆，只有火焰能融化它（HitTarget.burn）。
 * 一般傷害（星星子彈、冰息）打不壞它。融化後從碰撞幾何與物理群組中移除。
 */
export class IceWall implements HitTarget {
  alive = true
  private heat = 0
  private readonly solid: SolidRect
  private readonly body: Phaser.GameObjects.Rectangle
  private readonly tiles: Phaser.GameObjects.Image[] = []
  private readonly scene: Phaser.Scene
  private readonly geo: Geometry
  private readonly frame: Phaser.GameObjects.Rectangle
  /** 關卡內唯一的鍵（燒掉後同一輪不再出現） */
  readonly key: string
  private readonly rect: Rect

  constructor(
    scene: Phaser.Scene,
    key: string,
    rect: Rect,
    geo: Geometry,
    solids: Phaser.GameObjects.Group,
  ) {
    this.key = key
    this.rect = rect
    this.scene = scene
    this.geo = geo
    this.solid = { ...rect, surface: 'ice' }
    geo.solids.push(this.solid)

    this.body = scene.add.rectangle(rect.x + rect.w / 2, rect.y + rect.h / 2, rect.w, rect.h)
    this.body.setVisible(false)
    scene.physics.add.existing(this.body, true)
    solids.add(this.body)

    // 外觀：圖塊集的冰面圖塊 + 淡藍色調 + 白框（TODO: 換成 Gemini 的冰牆圖，見 docs/ART_PROMPTS.md §9）
    const tex = scene.textures.get(TILESET_KEY)
    if (!tex.has(ICE_FRAME)) tex.add(ICE_FRAME, 0, ICE_TILE_X, 0, TILE, TILE)
    for (let x = rect.x; x < rect.x + rect.w; x += TILE)
      for (let y = rect.y; y < rect.y + rect.h; y += TILE)
        this.tiles.push(
          scene.add.image(x, y, TILESET_KEY, ICE_FRAME).setOrigin(0).setTint(0xb5e6ff).setDepth(2),
        )
    this.frame = scene.add
      .rectangle(rect.x + rect.w / 2, rect.y + rect.h / 2, rect.w, rect.h)
      .setStrokeStyle(2, 0xffffff, 0.85)
      .setDepth(3)
  }

  bounds(): Rect {
    return this.rect
  }

  /** 一般傷害打不壞。 */
  damage() {}

  burn() {
    if (!this.alive) return
    this.heat++
    const left = 1 - this.heat / BURNS_TO_MELT
    for (const t of this.tiles) t.setAlpha(0.35 + left * 0.65)
    burst(this.scene, this.rect.x + this.rect.w / 2, this.rect.y + this.rect.h / 2, {
      count: 4,
      colors: [0xffffff, 0xd8f4ff],
      spread: 16,
      radius: 2,
    })
    if (this.heat >= BURNS_TO_MELT) this.melt()
  }

  private melt() {
    burst(this.scene, this.rect.x + this.rect.w / 2, this.rect.y + this.rect.h / 2, {
      count: 14,
      colors: [0xffffff, 0xd8f4ff, 0x9fd8f5],
      spread: 30,
      radius: 3,
      life: 0.5,
    })
    this.destroy()
  }

  destroy() {
    if (!this.alive) return
    this.alive = false
    const i = this.geo.solids.indexOf(this.solid)
    if (i >= 0) this.geo.solids.splice(i, 1)
    this.body.destroy()
    this.frame.destroy()
    for (const t of this.tiles) t.destroy()
  }
}
