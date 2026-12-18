import Phaser from 'phaser'
import { EventBus, Events } from '../../bridge/EventBus'
import type { HatState } from '../abilities/hatState'
import { getAbility } from '../abilities/registry'
import { createEnemyTextures } from '../art/enemyArt'
import { texKey } from '../art/penguinParts'
import { loadPenguinTextures } from '../art/textureFactory'
import { createTilesetTexture, TILE_SIZE, TILESET_KEY } from '../art/tiles'
import { Collectible } from '../entities/Collectible'
import type { CollectibleKind } from '../entities/Collectible'
import type { Enemy, EnemyContext } from '../entities/enemies/Enemy'
import { createEnemy } from '../entities/enemies/w1'
import type { W1Kind } from '../entities/enemies/w1'
import { HatPickup } from '../entities/HatPickup'
import { IceBlock } from '../entities/IceBlock'
import { Player } from '../entities/Player'
import { overlaps } from '../entities/playerLogic'
import type { Rect } from '../entities/playerLogic'
import { tuning } from '../entities/playerTuning'
import type { PlayerLink } from '../entities/targets'
import { buildTestLevel } from '../levels/testLevel'
import type { LevelData } from '../levels/testLevel'
import { DamageSystem } from '../systems/damage'
import { GameInput } from '../systems/input'
import { useSessionStore } from '../../store/sessionStore'
import { useSettingsStore } from '../../store/settingsStore'

const HELP =
  '←→ 移動　Z/空白 跳（空中再按=拍翅）　↓ 蹲／跑動中按=滑行　Esc/P 暫停　H 受傷　R 重來\n' +
  'X 甩套索　鼓帽時 X 吐星星、↓ 吸收　有能力時 X 使用、C 丟棄　被打到會掉帽子，撿回來'

/** 敵人擺放：x 為中心、腳踩地面（跳跳魚的 feetY 是水中潛伏點）。 */
const ENEMIES: { kind: W1Kind; x: number; feetY?: number }[] = [
  { kind: 'seal', x: 150 },
  { kind: 'fireChick', x: 230 },
  { kind: 'snowSprite', x: 310 },
  { kind: 'fireChick', x: 390 },
  { kind: 'jumpFish', x: 1230, feetY: 440 },
  { kind: 'jumpFish', x: 1310, feetY: 440 },
  { kind: 'seal', x: 1500 },
]

/** 收集品擺放（中心座標）。 */
const ITEMS: { kind: CollectibleKind; x: number; y: number }[] = [
  ...[100, 116, 132].map((x) => ({ kind: 'star' as const, x, y: 364 })),
  ...[204, 224, 244].map((x) => ({ kind: 'star' as const, x, y: 316 })),
  { kind: 'fish', x: 270, y: 316 },
  ...[1020, 1048, 1076, 1104].map((x, i) => ({
    kind: 'star' as const,
    x,
    y: i === 1 || i === 2 ? 322 : 336,
  })),
  { kind: 'fish', x: 1140, y: 364 },
]

const FISH_HEAL = 2
const DEATH_TIME = 1.3
const FALL_DEATH_TIME = 0.5

/** P2–P4 測試關卡：地面、單向平台、斜坡、冰面、深淵、水池、高牆、垂直塔，加上 W1 敵人與收集品。 */
export class TestLevelScene extends Phaser.Scene {
  private level!: LevelData
  private player?: Player
  private gameInput!: GameInput
  private keyR!: Phaser.Input.Keyboard.Key
  private keyH!: Phaser.Input.Keyboard.Key
  private gone = false

  private enemies: Enemy[] = []
  private blocks: IceBlock[] = []
  private pickups: HatPickup[] = []
  private collectibles: Collectible[] = []
  private enemyGroup!: Phaser.Physics.Arcade.Group
  private iceGroup!: Phaser.Physics.Arcade.Group
  private pickupGroup!: Phaser.Physics.Arcade.Group
  private enemyCtx!: EnemyContext
  private damage?: DamageSystem
  /** > 0 = 死亡演出中（世界凍結），歸零後重生 */
  private dyingTimer = 0

  constructor() {
    super('TestLevelScene')
  }

  create() {
    this.cameras.main.setBackgroundColor('#cfe6f7')
    this.level = buildTestLevel()
    this.gameInput = new GameInput(this)
    this.keyR = this.input.keyboard!.addKey('R')
    this.keyH = this.input.keyboard!.addKey('H')
    useSessionStore.getState().reset()

    EventBus.on(Events.ResumeRequest, this.resume, this)
    EventBus.on(Events.RestartRequest, this.onRestartRequest, this)
    const cleanup = () => {
      this.gone = true
      EventBus.off(Events.ResumeRequest, this.resume, this)
      EventBus.off(Events.RestartRequest, this.onRestartRequest, this)
    }
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup)
    this.events.once(Phaser.Scenes.Events.DESTROY, cleanup)

    createTilesetTexture(this.textures)
    createEnemyTextures(this.textures)
    this.buildTiles()
    const text = { fontFamily: 'sans-serif', fontSize: '10px', color: '#3a2a20' }
    this.add.text(8, 54, HELP, text).setScrollFactor(0).setDepth(20)

    void loadPenguinTextures(this.textures).then(() => {
      if (!this.gone) this.buildPlayer()
    })
  }

  update(_time: number, delta: number) {
    const player = this.player
    if (!player) return
    const dt = Math.min(delta, 50) / 1000
    this.gameInput.update()

    if (this.dyingTimer > 0) {
      this.dyingTimer -= dt
      if (this.dyingTimer <= 0) this.finishDeath()
      return
    }
    if (this.gameInput.justPressed('pause')) {
      this.scene.pause()
      EventBus.emit(Events.PauseChanged, true)
      return
    }

    if (Phaser.Input.Keyboard.JustDown(this.keyR)) this.restartLevel()
    if (Phaser.Input.Keyboard.JustDown(this.keyH)) this.damage?.tryHit(player.facing === 1 ? -1 : 1)

    player.update(delta)
    this.damage?.update(dt)
    if (player.feetY > this.level.height + 48) this.startDeath(true) // 掉進深淵

    this.updateWorld(dt)
    this.updateCombat()

    const cam = this.cameras.main
    const lookX = -player.facing * tuning.lookAhead
    cam.followOffset.x += (lookX - cam.followOffset.x) * 0.06
    cam.setDeadzone(tuning.deadzoneW, tuning.deadzoneH)
    cam.setLerp(tuning.cameraLerpX, tuning.cameraLerpY)
  }

  // ───────────── 暫停 / 重來 ─────────────

  private resume() {
    this.scene.resume()
    EventBus.emit(Events.PauseChanged, false)
  }

  private onRestartRequest() {
    this.restartLevel()
    this.resume()
  }

  /** 全部重來：血量、殘機、星星都回到初始，玩家與敵人回到起點。 */
  private restartLevel() {
    useSessionStore.getState().reset()
    this.respawn()
  }

  // ───────────── 戰鬥 ─────────────

  private playerBounds(): Rect | null {
    const b = this.player?.zone.body as Phaser.Physics.Arcade.Body | undefined
    return b ? { x: b.position.x, y: b.position.y, w: b.width, h: b.height } : null
  }

  private hurtPlayer(knockDir: 1 | -1) {
    if (this.dyingTimer <= 0) this.damage?.tryHit(knockDir)
  }

  private onPlayerHit() {
    useSessionStore.getState().takeDamage(1)
    if (useSettingsStore.getState().screenShake) this.cameras.main.shake(120, 0.004)
    if (useSessionStore.getState().hp <= 0) this.startDeath(false)
  }

  /** 血量歸零或掉進深淵：扣一條命，播死亡演出（凍結世界），時間到才重生。 */
  private startDeath(fell: boolean) {
    if (this.dyingTimer > 0 || !this.player) return
    useSessionStore.getState().loseLife()
    this.damage?.reset()
    this.player.die()
    this.dyingTimer = fell ? FALL_DEATH_TIME : DEATH_TIME
  }

  private finishDeath() {
    const session = useSessionStore.getState()
    if (session.gameOver) session.reset() // 殘機用完：整場重來
    this.respawn()
  }

  /** 敵人碰到玩家受傷、玩家碰到收集品。 */
  private updateCombat() {
    const pb = this.playerBounds()
    if (!pb || this.dyingTimer > 0) return
    for (const e of this.enemies) {
      const eb = e.bounds()
      if (e.harmful && overlaps(pb, eb))
        this.hurtPlayer(pb.x + pb.w / 2 >= eb.x + eb.w / 2 ? 1 : -1)
    }
    for (const c of this.collectibles) {
      if (!c.alive || !overlaps(pb, c.bounds())) continue
      const session = useSessionStore.getState()
      if (c.kind === 'star') session.addStars(1)
      else session.heal(FISH_HEAL)
      c.collect()
    }
  }

  private respawn() {
    this.dyingTimer = 0
    this.player?.respawn(this.level.start.x, this.level.start.y)
    this.damage?.reset()
    this.cameras.main.followOffset.x = 0
    for (const b of this.blocks) b.destroy()
    for (const p of this.pickups) p.destroy()
    this.blocks = []
    this.pickups = []
    this.spawnEnemies()
    this.spawnCollectibles()
  }

  private updateWorld(dt: number) {
    for (const e of this.enemies) e.update(dt)
    for (const b of this.blocks) b.update(dt)
    for (const p of this.pickups) p.update(dt)

    // 滑行中的冰塊撞傷敵人
    for (const b of this.blocks) {
      if (!b.alive || !b.sliding) continue
      const rect = b.bounds()
      for (const e of this.enemies) {
        if (e.alive && overlaps(rect, e.bounds())) e.damage(2, b.velocityX > 0 ? 1 : -1)
      }
    }

    this.enemies = this.enemies.filter((e) => e.alive)
    this.blocks = this.blocks.filter((b) => b.alive)
    this.pickups = this.pickups.filter((p) => p.alive)
    this.collectibles = this.collectibles.filter((c) => c.alive)
  }

  private buildTiles() {
    const { terrain, water, width, height } = this.level
    const layerOf = (data: number[][]) => {
      const map = this.make.tilemap({ data, tileWidth: TILE_SIZE, tileHeight: TILE_SIZE })
      const tileset = map.addTilesetImage(TILESET_KEY, TILESET_KEY, TILE_SIZE, TILE_SIZE, 0, 0)!
      return map.createLayer(0, tileset, 0, 0)!
    }
    layerOf(terrain).setDepth(1)
    layerOf(water).setDepth(10) // 水在玩家前面

    this.physics.world.setBounds(0, 0, width, height, true, true, true, false)
    this.cameras.main.setBounds(0, 0, width, height)
  }

  private buildPlayer() {
    const { geometry, start } = this.level
    const rect = (x: number, y: number, w: number, h: number) => {
      const r = this.add.rectangle(x + w / 2, y + h / 2, w, h).setVisible(false)
      this.physics.add.existing(r, true)
      return r
    }
    const solids = this.add.group()
    for (const s of geometry.solids) solids.add(rect(s.x, s.y, s.w, s.h))
    const oneWays = this.add.group()
    for (const o of geometry.oneWays) {
      const r = rect(o.x, o.y, o.w, o.h)
      const body = r.body as Phaser.Physics.Arcade.StaticBody
      body.checkCollision.down = false
      body.checkCollision.left = false
      body.checkCollision.right = false
      oneWays.add(r)
    }

    this.enemyGroup = this.physics.add.group()
    this.iceGroup = this.physics.add.group()
    this.pickupGroup = this.physics.add.group()
    this.enemyCtx = {
      scene: this,
      group: this.enemyGroup,
      geo: geometry,
      playerBounds: () => this.playerBounds(),
      hurtPlayer: (dir) => this.hurtPlayer(dir),
      onFreeze: (bounds) => this.blocks.push(new IceBlock(this, bounds, this.iceGroup)),
      onDrop: (x, y, kind) => this.collectibles.push(new Collectible(this, x, y, kind)),
    }

    const link: PlayerLink = {
      grabbables: () => this.enemies.filter((e) => e.alive),
      targets: () => this.enemies.filter((e) => e.alive),
    }
    const player = new Player(this, start.x, start.y, this.gameInput, geometry, 'blue', link)
    this.player = player
    this.damage = new DamageSystem(player, () => this.onPlayerHit())
    this.physics.add.collider(player.zone, solids)
    this.physics.add.collider(player.zone, oneWays, undefined, () => !player.dropping)

    this.physics.add.collider(this.enemyGroup, solids)
    this.physics.add.collider(this.iceGroup, solids)
    this.physics.add.collider(this.pickupGroup, solids)
    this.physics.add.collider(this.pickupGroup, oneWays)
    this.physics.add.collider(this.enemyGroup, this.iceGroup)
    this.physics.add.collider(
      player.zone,
      this.iceGroup,
      (_p, block) => this.kickBlock(block),
      (_p, block) => this.lockBlock(block, true),
    )
    this.physics.add.overlap(player.zone, this.pickupGroup, (_p, img) => this.collectPickup(img))

    player.events.on(
      'hatLost',
      (e: { abilityId: string; x: number; y: number; facing: 1 | -1 }) => {
        const ability = getAbility(e.abilityId)
        if (!ability) return
        const key = texKey(player.palette, 'hat', ability.hatKey)
        this.pickups.push(
          new HatPickup(this, e.x, e.y, e.abilityId, key, -e.facing * 70, this.pickupGroup),
        )
      },
    )
    player.events.on('abilityChanged', (id: string | null) =>
      useSessionStore.getState().setAbility(id, id ? (getAbility(id)?.name ?? null) : null),
    )
    player.events.on('hatState', (s: HatState) =>
      useSessionStore.getState().setHatFull(s.kind === 'full'),
    )

    const cam = this.cameras.main
    cam.startFollow(player.zone, true, tuning.cameraLerpX, tuning.cameraLerpY)
    cam.setFollowOffset(0, 0)

    this.spawnEnemies()
    this.spawnCollectibles()

    // 開發用：讓瀏覽器主控台 / 驗證腳本讀得到玩家與場景
    if (import.meta.env.DEV)
      Object.assign(window, { __player: player, __scene: this, __session: useSessionStore })
  }

  private spawnEnemies() {
    for (const e of this.enemies) e.destroy()
    this.enemies = ENEMIES.map(({ kind, x, feetY }) =>
      createEnemy(kind, this.enemyCtx, x, feetY ?? this.level.start.y),
    )
  }

  private spawnCollectibles() {
    for (const c of this.collectibles) c.destroy()
    this.collectibles = ITEMS.map(({ kind, x, y }) => new Collectible(this, x, y, kind))
  }

  /** 玩家從側面走 / 跑 / 滑撞到冰塊 → 把它踢出去。 */
  private lockBlock(obj: unknown, on: boolean) {
    const block = (obj as Phaser.GameObjects.GameObject).getData('ice') as IceBlock | undefined
    block?.lock(on)
    return true
  }

  private kickBlock(obj: unknown) {
    this.lockBlock(obj, false)
    const player = this.player
    const block = (obj as Phaser.GameObjects.GameObject).getData('ice') as IceBlock | undefined
    if (!player || !block || !['walk', 'run', 'slide'].includes(player.state)) return
    const body = player.zone.body as Phaser.Physics.Arcade.Body
    if (body.touching.right) block.kick(1)
    else if (body.touching.left) block.kick(-1)
  }

  private collectPickup(obj: unknown) {
    const pickup = (obj as Phaser.GameObjects.GameObject).getData('pickup') as HatPickup | undefined
    if (pickup?.ready && this.player?.collectHat(pickup.abilityId)) pickup.destroy()
  }
}
