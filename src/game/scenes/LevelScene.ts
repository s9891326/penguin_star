import Phaser from 'phaser'
import { EventBus, Events } from '../../bridge/EventBus'
import { useAppStore } from '../../store/appStore'
import { seatStatus, useSessionStore } from '../../store/sessionStore'
import { canCoop, characterOf } from '../../store/progressLogic'
import { selectActiveSlot, useProgressStore } from '../../store/progressStore'
import { useSettingsStore } from '../../store/settingsStore'
import type { HatState } from '../abilities/hatState'
import { getAbility } from '../abilities/registry'
import { BOSS_ART, BOSS_TEX } from '../art/bossArt'
import { ART_SCALE } from '../art/artScale'
import { ENEMY_ART } from '../art/enemyArt'
import { createForestTextures, W3_ITEM_ART } from '../art/forestArt'
import { createFxTextures, FX, FX_SIZE } from '../art/fxTextures'
import {
  BG_LAYERS,
  bgKey,
  bgPath,
  bgSet,
  FLAG_ART,
  SHARD_PATH,
  SHARD_TEX,
  TILESET_PATH,
  tilesetKey,
  W2_ITEM_ART,
  tilesetPath,
} from '../art/levelArt'
import { texKey } from '../art/penguinParts'
import { buildTerrain, terrainBodyColor } from '../art/terrain'
import { loadPenguinTextures } from '../art/textureFactory'
import { TILE_SIZE, TILESET_KEY } from '../art/tiles'
import { GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE, SCREEN_X, SCREEN_Y, setupCamera } from '../view'
import type { BossBase, BossContext } from '../entities/bosses/BossBase'
import { createBoss } from '../entities/bosses'
import { MirrorZone } from '../entities/MirrorZone'
import { Collectible } from '../entities/Collectible'
import { Darkness, Lantern, WindZone } from '../entities/forestObjects'
import { CurrentZone, TideZone } from '../entities/oceanObjects'
import type { Enemy } from '../entities/enemies/Enemy'
import { createEnemy } from '../entities/enemies'
import { HatPickup } from '../entities/HatPickup'
import { IceBlock } from '../entities/IceBlock'
import { IceWall } from '../entities/IceWall'
import { GearPlatform, TimeGate, TimeSwitch } from '../entities/clockObjects'
import { MineCart } from '../entities/MineCart'
import { Barrier, Fan, FAN_LIFT, PowerSwitch, RockFall } from '../entities/mechanisms'
import { BODY_H, BODY_W, Player } from '../entities/Player'
import { isGround } from '../entities/enemies/enemyLogic'
import { overlaps } from '../entities/playerLogic'
import type { Rect } from '../entities/playerLogic'
import { tuning } from '../entities/playerTuning'
import type { HitTarget, PlayerLink } from '../entities/targets'
import { Water } from '../entities/Water'
import { DEFAULT_SPAWN, mapBackground, mapTileset, parseTiledMap, tileGrid } from '../levels/tiled'
import type { BossKind, LevelData, LevelItem, TiledMap } from '../levels/tiled'
import { sfx } from '../systems/audio'
import { FollowCamera } from '../systems/camera'
import { markAbilitySeen } from '../systems/codex'
import {
  COOP_KEYS,
  coopFocus,
  DOWN_TIME,
  edgeBlock,
  FLY_TIME,
  offView,
  STRAY_TIME,
} from '../systems/coop'
import type { SeatIndex } from '../systems/coop'
import { DamageSystem } from '../systems/damage'
import { burst, shockRing, snowfall } from '../systems/fx'
import { formatHint, markHintSeen, shouldShowHint } from '../systems/hints'
import { GameInput } from '../systems/input'
import { isTouchDevice } from '../systems/touch'
import { LIGHT, playerLight, WIND_SPEED } from '../systems/forest'
import { BOSS_RUSH_ID, RUSH_FIGHTS, RUSH_HEAL } from '../systems/bossRush'
import { resetRun, respawnPoint, run } from '../systems/levelRun'
import { levelTrack, playTrack } from '../systems/music'
import type { InterludeData, LevelResultData } from '../systems/levelRun'

const FISH_HEAL = 1
const DEATH_TIME = 1.3
const FALL_DEATH_TIME = 0.5
const FINISH_TIME = 1.6
const FADE_MS = 250
/** 撿到極光碎片的判定半徑 */
const AURORA_REACH = 14
/** 打倒這些 BOSS 不掉碎片，而是播劇情、接下一段（W6 最終章） */
const INTERLUDES: Partial<Record<BossKind, InterludeData>> = {
  baronTusk: { story: 'w6_baron', next: 'w6_final' },
  mistSpirit: { story: 'w6_ride', next: null },
}
const BASE = import.meta.env.BASE_URL
const GRADIENT_KEY = 'bg-gradient'

/** 圖層深度：水在玩家前面。圖層規範見 docs/LEVEL_GUIDE.md。 */
const DECOR_DEPTH = 0
const TERRAIN_DEPTH = 1
/** 可能比畫面窄的房間：岩壁往左右多畫幾格；再外面（超寬螢幕）和比畫面矮的房間補平塗的岩層 */
const SIDE_COLS = 16
const SIDE_ROCK = 1000
const WATER_DEPTH = 10

/** 掉幀時一次最多推進這麼久（毫秒），避免一步跨太遠穿過地形 */
const MAX_STEP_MS = 34
/** 兩次命中停頓至少間隔這麼久（秒）：持續型技能（火焰、旋風）才不會讓畫面一直卡住 */
const HIT_STOP_GAP = 0.35

/** 門畫出來的大小（地圖上的門物件仍是 24×32，以底邊中心對齊放大），要比企鵝（含帽子約 54 高）大 */
const DOOR_W = 52
const DOOR_H = 56
/** 門的實際範圍：畫面與可進門的判定都用這個 */
const doorArea = (r: Rect): Rect => ({
  x: r.x + r.w / 2 - DOOR_W / 2,
  y: r.y + r.h - DOOR_H,
  w: DOOR_W,
  h: DOOR_H,
})
/** 各背景的天空漸層（缺視差圖時看得到）、右上角陽光與底部薄霧的顏色。 */
const SKY: Record<
  string,
  { top: string; mid?: string; bottom: string; sun: number; haze: number }
> = {
  snow: { top: '#8fc7ee', bottom: '#eaf5fc', sun: 0xfffaea, haze: 0xe8f5ff },
  desert: { top: '#6cc0e8', mid: '#ffe3b0', bottom: '#f7b27a', sun: 0xfffaea, haze: 0xffe2b8 },
  forest: { top: '#2e5f7a', mid: '#6fc9a4', bottom: '#d3f2cf', sun: 0xc8ffe6, haze: 0xcdf5df },
  reef: { top: '#1f6fa8', mid: '#4fb3c9', bottom: '#bfeef0', sun: 0xd8f4ff, haze: 0xbfeef0 },
  tower: { top: '#5a4f9a', mid: '#a98fd6', bottom: '#f6dff0', sun: 0xfff0c8, haze: 0xf6dff0 },
  shadow: { top: '#120d2a', mid: '#2e2458', bottom: '#5b4a94', sun: 0x9a86e0, haze: 0x5b4a94 },
  fortress: { top: '#1f2440', mid: '#4a4f78', bottom: '#8d86a8', sun: 0xbfd0ff, haze: 0x9a96bc },
}
const mapKey = (level: string) => `level-${level}`

export interface LevelInit {
  /** 關卡檔名（public/levels/<名稱>.tmj）；沒給就讀網址的 ?level=，再沒有就是 test */
  level?: string
  /** 出生點（player_start 的名稱） */
  spawn?: string
  /** 從門過來：保留殘機、血量、星星與進度，不重置 */
  carry?: boolean
}

/** 一位玩家：單人只有一個，雙人模式有兩個 */
interface Seat {
  index: SeatIndex
  player: Player
  input: GameInput
  damage: DamageSystem
  /** 不在場上（倒下、變成泡泡飛回隊友身邊）：剩幾秒、從哪裡飛；null = 在場上 */
  away: { left: number; x: number; y: number } | null
  /** 上一幀的 x（畫面邊緣擋人用） */
  prevX: number
  /** 離開畫面或被邊緣擋住多久了 */
  stray: number
}

/** 讀 Tiled 地圖（.tmj）玩的關卡：地形碰撞、敵人、收集品、門、檢查點、終點都由地圖決定。 */
export class LevelScene extends Phaser.Scene {
  private levelName = 'test'
  private spawnName = DEFAULT_SPAWN
  private carry = false
  private level!: LevelData
  /** 進入這張地圖的出生點（腳底中央） */
  private entry = { x: 0, y: 0 }
  /** 玩家們；圖還沒載入完是空的 */
  private seats: Seat[] = []
  private inputs: GameInput[] = []
  /** 雙人模式的泡泡 */
  private bubbles?: Phaser.GameObjects.Graphics
  private keyR!: Phaser.Input.Keyboard.Key
  private keyH!: Phaser.Input.Keyboard.Key
  private gone = false

  private enemies: Enemy[] = []
  private blocks: IceBlock[] = []
  private pickups: HatPickup[] = []
  private collectibles: Collectible[] = []
  private itemMeta = new Map<Collectible, LevelItem>()
  private checkpointViews = new Map<
    number,
    { view: Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle; x: number; y: number }
  >()
  private doorViews: {
    view: Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle
    rect: Rect
  }[] = []
  /** 站在開著的門前時，門上方的「按 ↑ 進入」箭頭 */
  private doorPrompt?: Phaser.GameObjects.Text
  private parallax: { sprites: Phaser.GameObjects.Image[]; width: number; factor: number }[] = []
  private follow!: FollowCamera
  private water?: Water
  private enemyGroup!: Phaser.Physics.Arcade.Group
  private iceGroup!: Phaser.Physics.Arcade.Group
  private pickupGroup!: Phaser.Physics.Arcade.Group
  private enemyCtx!: BossContext
  private iceWalls: IceWall[] = []
  private barriers: Barrier[] = []
  private switches: PowerSwitch[] = []
  private fans: Fan[] = []
  private rockFalls: RockFall[] = []
  private carts: MineCart[] = []
  private gears: GearPlatform[] = []
  private timeSwitches: TimeSwitch[] = []
  private timeGates: TimeGate[] = []
  /** 關卡經過的秒數（齒輪平台的位置由它決定） */
  private clockTime = 0
  private winds: WindZone[] = []
  private tides: TideZone[] = []
  private currents: CurrentZone[] = []
  private lanterns: Lantern[] = []
  private mirrorZones: MirrorZone[] = []
  /** 每隻企鵝頭上的「左右對調中」記號 */
  private mirrorMarks: Phaser.GameObjects.Text[] = []
  /** 限時房間剩幾秒 */
  private timeLeft = 0
  private darkness?: Darkness
  /** 貼在畫面上的背景與雪花：畫面寬度改變時整組重建 */
  private backdrop: Phaser.GameObjects.GameObject[] = []
  private boss?: BossBase
  /** 重生後重打 BOSS 時縮短入場演出 */
  private bossAttempts = 0
  private bossDefeated = false
  private aurora?: { x: number; y: number; view: Phaser.GameObjects.Image }
  /** 命中停頓：> 0 = 世界凍結中（秒） */
  private hitStopLeft = 0
  private hitStopGap = 0
  /** 正站在哪個教學提示區（id）、這個提示有沒有真的顯示出來 */
  private hintId: string | null = null
  private hintShown = false
  /** > 0 = 死亡演出中（世界凍結），歸零後重生 */
  private dyingTimer = 0
  /** 踩到終點：播 victory，時間到送出結算 */
  private finishing = false
  private finishTimer = 0
  /** 正在過門（淡出中） */
  private transitioning = false

  constructor() {
    super('LevelScene')
  }

  init(data: LevelInit) {
    this.levelName =
      data.level ??
      useAppStore.getState().levelFile ??
      new URLSearchParams(location.search).get('level') ??
      'test'
    this.spawnName = data.spawn ?? DEFAULT_SPAWN
    this.carry = data.carry ?? false
    // 場景重啟時 class 欄位不會重來，這裡全部歸零
    this.seats = []
    this.inputs = []
    this.bubbles = undefined
    this.gone = false
    this.enemies = []
    this.blocks = []
    this.pickups = []
    this.collectibles = []
    this.itemMeta = new Map()
    this.checkpointViews = new Map()
    this.doorViews = []
    this.doorPrompt = undefined
    this.parallax = []
    this.backdrop = []
    this.iceWalls = []
    this.barriers = []
    this.switches = []
    this.fans = []
    this.rockFalls = []
    this.carts = []
    this.gears = []
    this.timeSwitches = []
    this.timeGates = []
    this.clockTime = 0
    this.winds = []
    this.tides = []
    this.currents = []
    this.lanterns = []
    this.mirrorZones = []
    this.mirrorMarks = []
    this.darkness = undefined
    this.boss = undefined
    this.bossAttempts = 0
    this.bossDefeated = false
    this.aurora = undefined
    this.hitStopLeft = 0
    this.hitStopGap = 0
    this.hintId = null
    this.hintShown = false
    useSessionStore.getState().setBoss(null)
    useSessionStore.getState().setHint(null)
    this.dyingTimer = 0
    this.finishing = false
    this.finishTimer = 0
    this.transitioning = false
  }

  preload() {
    const onProgress = (v: number) => EventBus.emit(Events.LevelLoading, v)
    this.load.on('progress', onProgress)
    this.load.once('complete', () => this.load.off('progress', onProgress))

    const key = mapKey(this.levelName)
    const queueBackground = () => {
      const data = this.cache.tilemap.get(key)?.data as TiledMap | undefined
      if (!data) return
      const tilesetName = mapTileset(data)
      if (!this.textures.exists(tilesetKey(tilesetName)))
        this.load.image(tilesetKey(tilesetName), `${BASE}${tilesetPath(tilesetName)}`)
      const set = bgSet(this.levelName, mapBackground(data))
      for (const { name } of BG_LAYERS) {
        const k = bgKey(set, name)
        if (!this.textures.exists(k)) this.load.image(k, `${BASE}${bgPath(set, name)}`)
      }
    }

    if (this.cache.tilemap.exists(key)) queueBackground()
    else {
      this.load.once(`filecomplete-tilemapJSON-${key}`, queueBackground)
      this.load.tilemapTiledJSON(key, `${BASE}levels/${this.levelName}.tmj`)
    }

    // 圖還沒放進去時載入會失敗，下面會改用單色佔位
    const images: [string, string][] = [
      [TILESET_KEY, TILESET_PATH],
      [SHARD_TEX, SHARD_PATH],
      ...Object.values(FLAG_ART).map((a): [string, string] => [a.key, a.path]),
      ...Object.values(W2_ITEM_ART).map((a): [string, string] => [a.key, a.path]),
      ...Object.values(W3_ITEM_ART).map((a): [string, string] => [a.key, a.path]),
      ...ENEMY_ART,
      ...BOSS_ART,
    ]
    for (const [k, path] of images)
      if (!this.textures.exists(k)) this.load.image(k, `${BASE}${path}`)
  }

  create() {
    const raw = this.cache.tilemap.get(mapKey(this.levelName)) as { data: TiledMap } | undefined
    if (!raw)
      throw new Error(`找不到關卡「${this.levelName}」（public/levels/${this.levelName}.tmj）`)
    this.level = parseTiledMap(raw.data, this.levelName)
    this.entry =
      this.level.spawns[this.spawnName] ??
      this.level.spawns[DEFAULT_SPAWN] ??
      Object.values(this.level.spawns)[0]

    playTrack(levelTrack(this.levelName, this.level.boss?.mid === false))

    const session = useSessionStore.getState()
    if (this.carry) {
      // 過門後帽子裡的東西不會跟過來
      session.setHatFull(false, 0)
      session.setHatFull(false, 1)
      this.cameras.main.fadeIn(FADE_MS, 0, 0, 0)
    } else {
      const slot = selectActiveSlot(useProgressStore.getState())
      const { coop, timeTrial, levelId } = useAppStore.getState()
      const rush = levelId === BOSS_RUSH_ID
      // 連戰只限單人，計時規則和計時挑戰相同
      resetRun(this.levelName, coop && canCoop(slot) && !rush, timeTrial || rush, rush)
      session.reset(characterOf(slot), run.coop)
    }
    // 打倒過的小頭目，這一輪再進房間不會重來
    this.bossDefeated = this.level.boss !== null && run.collected.has(this.level.boss.key)

    this.buildFollow(this.entry.x, this.entry.y)
    setupCamera(this.cameras.main).setBackgroundColor('#cfe6f7')
    this.applyCamera()
    this.inputs = run.coop
      ? [new GameInput(this, 0), new GameInput(this, 1)]
      : [new GameInput(this)]
    this.keyR = this.input.keyboard!.addKey('R')
    this.keyH = this.input.keyboard!.addKey('H')

    EventBus.on(Events.ResumeRequest, this.resume, this)
    EventBus.on(Events.RestartRequest, this.onRestartRequest, this)
    EventBus.on(Events.GiveAbility, this.onGiveAbility, this)
    EventBus.on(Events.InterludeDone, this.onInterludeDone, this)
    const cleanup = () => {
      this.gone = true
      this.scale.off(Phaser.Scale.Events.RESIZE, this.onResize, this)
      useSessionStore.getState().setBoss(null)
      useSessionStore.getState().setHint(null)
      useSessionStore.getState().setTimeLeft(null)
      EventBus.off(Events.ResumeRequest, this.resume, this)
      EventBus.off(Events.RestartRequest, this.onRestartRequest, this)
      EventBus.off(Events.GiveAbility, this.onGiveAbility, this)
      EventBus.off(Events.InterludeDone, this.onInterludeDone, this)
    }
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup)
    this.events.once(Phaser.Scenes.Events.DESTROY, cleanup)

    createForestTextures(this.textures)
    createFxTextures(this.textures)
    this.buildBackground()
    this.scale.on(Phaser.Scale.Events.RESIZE, this.onResize, this)
    this.buildTiles(raw.data)
    this.buildMarkers()
    this.updateParallax()

    // 物理改由 update() 推進（見 config.ts 的 customUpdate）
    const syncBodies = () => this.physics.world.postUpdate()
    const pose = () => this.enemies.forEach((e) => e.beginPose())
    const unpose = () => this.enemies.forEach((e) => e.endPose())
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, syncBodies)
    this.events.on(Phaser.Scenes.Events.PRE_RENDER, pose)
    this.events.on(Phaser.Scenes.Events.RENDER, unpose)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.POST_UPDATE, syncBodies)
      this.events.off(Phaser.Scenes.Events.PRE_RENDER, pose)
      this.events.off(Phaser.Scenes.Events.RENDER, unpose)
    })

    void loadPenguinTextures(this.textures).then(() => {
      if (this.gone) return
      this.buildPlayers()
      this.resetTimer()
      EventBus.emit(Events.LevelLoading, null)
    })
  }

  update(time: number, rawDelta: number) {
    if (this.seats.length === 0) return
    const delta = Math.min(rawDelta, MAX_STEP_MS)
    const dt = delta / 1000
    this.water?.update(dt)
    if (this.hitStopLeft > 0) {
      // 命中停頓：世界凍結一下（輸入不取樣，按鍵不會漏掉）
      this.hitStopLeft -= delta / 1000
      if (this.hitStopLeft <= 0) this.physics.world.resume()
      return
    }
    this.hitStopGap = Math.max(0, this.hitStopGap - dt)
    this.physics.world.update(time, delta)
    for (const i of this.inputs) i.update()

    if (this.transitioning) return
    if (this.finishing) {
      if (this.finishTimer > 0) {
        this.finishTimer -= dt
        if (this.finishTimer <= 0) this.emitResult()
      }
      return
    }
    if (this.dyingTimer > 0) {
      if (run.timeTrial) run.elapsed += dt
      this.dyingTimer -= dt
      if (this.dyingTimer <= 0) this.finishDeath()
      return
    }
    if (this.inputs.some((i) => i.justPressed('pause'))) {
      this.scene.pause()
      EventBus.emit(Events.PauseChanged, true)
      return
    }

    // 雙人時不收 R / H：就在 2P 的按鍵旁邊，太容易誤按
    if (!run.coop) {
      const [{ player, damage }] = this.seats
      if (Phaser.Input.Keyboard.JustDown(this.keyR)) return this.restartRun()
      if (Phaser.Input.Keyboard.JustDown(this.keyH)) damage.tryHit(player.facing === 1 ? -1 : 1)
    }

    run.elapsed += dt
    if (run.coop) this.updateCoop(dt)
    for (const seat of this.active()) {
      const { player } = seat
      player.update(delta)
      // 給冒煙測試（e2e/）讀位置用，正式版不會有
      if (import.meta.env.DEV)
        document.body.dataset[seat.index === 0 ? 'penguin' : 'penguin2'] =
          `${Math.round(player.x)},${Math.round(player.feetY)}`
      seat.damage.update(dt)
      if (player.feetY > this.level.height + 48) this.knockOut(seat, true) // 掉進深淵
    }

    this.updateWorld(dt)
    if (this.transitioning) return // 連戰：剛打倒 BOSS，等著換場
    this.updateMirror(dt)
    this.updateTimer(dt)
    this.updateCombat()
    this.updateTriggers()
    this.updateHints()

    const focus = this.focus()
    this.follow.update(dt, focus.x, focus.y, {
      halfW: run.coop ? 0 : tuning.cameraHalfW, // 雙人要讓中點留在正中央，兩人才都在畫面裡
      halfH: tuning.cameraHalfH,
      follow: tuning.cameraFollow,
    })
    this.applyCamera()
    this.updateParallax()
    this.updateDarkness()
  }

  // ───────────── 雙人合作 ─────────────

  /** 在場上的玩家（沒有倒下、也沒有在泡泡裡）。 */
  private active() {
    return this.seats.filter((s) => !s.away)
  }

  private focus() {
    const [a, b] = this.active().map((s) => s.player)
    return a && b ? coopFocus(a, b, GAME_HEIGHT) : (a ?? this.seats[0].player)
  }

  /** 畫面邊緣擋人；離開畫面或一直頂著邊緣就飛回隊友身邊；倒下的時間到就復活。 */
  private updateCoop(dt: number) {
    for (const seat of this.active()) {
      const { player } = seat
      const x = edgeBlock(seat.prevX, player.x, this.follow.x, GAME_WIDTH, this.level.width)
      const blocked = x !== player.x
      if (blocked) player.stopAt(x)
      seat.prevX = x
      const stray = blocked || offView(player, this.follow, GAME_WIDTH, GAME_HEIGHT)
      seat.stray = stray ? seat.stray + dt : 0
      if (seat.stray < STRAY_TIME || this.active().length < 2) continue
      seat.away = { left: FLY_TIME, x: player.x, y: player.y }
      player.park()
      sfx('flap')
    }

    const g = this.bubbles?.clear()
    for (const seat of this.seats) {
      const mate = this.active()[0]?.player
      if (!seat.away || !mate) continue
      const { away, player } = seat
      away.left -= dt
      if (away.left > FLY_TIME) continue // 還在播倒下的動畫
      // 隊友蹲在矮洞裡、或人在半空中（最多多等 2 秒）就先跟著
      if (away.left <= 0 && !mate.isCrouched && (mate.isOnFloor || away.left < -2)) {
        this.comeBack(seat, mate)
        continue
      }
      const t = Math.min(1, 1 - away.left / FLY_TIME)
      const x = away.x + (mate.x - away.x) * t
      const y = away.y + (mate.y - 34 * Math.min(1, t * 2) - away.y) * t
      if (player.rig.currentAction !== 'flap') player.rig.play('flap')
      player.rig.setPosition(x, y + BODY_H / 2)
      g?.fillStyle(0xd8f4ff, 0.35).fillCircle(x, y, 26)
      g?.lineStyle(2, 0xffffff, 0.9).strokeCircle(x, y, 26)
    }
  }

  /** 泡泡破掉，在隊友旁邊站好，短暫無敵。 */
  private comeBack(seat: Seat, mate: Player) {
    const x = this.besideX(mate.x, mate.feetY)
    seat.away = null
    seat.stray = 0
    seat.prevX = x
    seat.player.warp(x, mate.feetY)
    seat.damage.protect()
    burst(this, x, mate.y, { count: 8, colors: [0xffffff, 0xd8f4ff], spread: 26 })
  }

  /** 旁邊站得下就站旁邊，不然就疊在同一個位置。 */
  private besideX(x: number, feetY: number) {
    const { geometry } = this.level
    const ok = [x - 24, x + 24].find((nx) => {
      const box = { x: nx - BODY_W / 2, y: feetY - BODY_H, w: BODY_W, h: BODY_H - 1 }
      return (
        nx > BODY_W &&
        nx < this.level.width - BODY_W &&
        isGround(geometry, nx, feetY + 2) &&
        !geometry.solids.some((s) => overlaps(box, s))
      )
    })
    return ok ?? x
  }

  /** 反轉區：站在裡面時左右鍵對調，頭上掛著記號。 */
  private updateMirror(dt: number) {
    if (this.mirrorZones.length === 0) return
    for (const z of this.mirrorZones) z.update(dt)
    for (const { index, player, input, away } of this.seats) {
      const pb = player.bounds()
      const inside = !away && this.mirrorZones.some((z) => overlaps(pb, z.rect))
      if (inside !== input.mirrored) sfx('mirror')
      input.mirrored = inside
      this.mirrorMarks[index].setPosition(pb.x + pb.w / 2, pb.y - 26).setVisible(inside)
    }
  }

  /** 限時房間：回到入口、重新倒數。 */
  private resetTimer() {
    this.timeLeft = this.level.timeLimit
    useSessionStore.getState().setTimeLeft(this.timeLeft > 0 ? this.timeLeft : null)
  }

  /** 限時房間的倒數（暫停、死亡演出、過門時不會跑）；時間到扣一條命。 */
  private updateTimer(dt: number) {
    if (this.timeLeft <= 0 || this.dyingTimer > 0) return
    const before = Math.ceil(this.timeLeft)
    this.timeLeft = Math.max(0, this.timeLeft - dt)
    const now = Math.ceil(this.timeLeft)
    if (now === before) return
    useSessionStore.getState().setTimeLeft(now)
    if (now <= 5) sfx('tick')
    if (now === 0) {
      run.hurt = true
      useSessionStore.getState().loseLife()
      this.startDeath(false)
    }
  }

  private buildFollow(x: number, y: number) {
    this.follow = new FollowCamera({
      viewW: GAME_WIDTH,
      viewH: GAME_HEIGHT,
      levelW: this.level.width,
      levelH: this.level.height,
    })
    this.follow.snap(x, y)
  }

  /** 視窗大小改變：貼在畫面上的東西照新的寬度重建（暫停中也要，所以不等 update）。 */
  private onResize() {
    this.tweens.killTweensOf(this.backdrop)
    for (const o of this.backdrop) o.destroy()
    this.backdrop = []
    this.parallax = []
    this.buildBackground()
    if (this.darkness) {
      this.darkness.destroy()
      this.darkness = new Darkness(this, this.level.dark)
    }
    this.buildFollow(this.follow.x, this.follow.y)
    this.applyCamera()
    this.updateParallax()
    this.updateDarkness()
  }

  private applyCamera() {
    // BOSS 場地是一個畫面大：鏡頭固定在場地底部，不跟著玩家捲動
    if (this.level.boss) this.follow.snap(GAME_WIDTH / 2, this.level.height)
    this.cameras.main.centerOn(this.follow.x, this.follow.y)
  }

  // ───────────── 暫停 / 重來 ─────────────

  private resume() {
    this.scene.resume()
    EventBus.emit(Events.PauseChanged, false)
  }

  /** 開發頁（?dev=abilities）按鈕：直接換上能力。 */
  private onGiveAbility(id: string | null) {
    this.seats[0]?.player.giveAbility(id)
  }

  /** 中途劇情播完：換到下一張地圖，或進流星射擊戰。 */
  private onInterludeDone({ next }: InterludeData) {
    this.scene.resume()
    if (next) this.scene.restart({ level: next, carry: true })
    else this.scene.start('FinalShooterScene')
  }

  private onRestartRequest() {
    this.resume()
    this.restartRun()
  }

  /** 全部重來：回到這一輪的第一張地圖，血量、殘機、星星、檢查點、收集品都重置。 */
  private restartRun() {
    this.scene.restart({ level: run.entryLevel })
  }

  // ───────────── 戰鬥 ─────────────

  private hurtSeat(seat: Seat, knockDir: 1 | -1) {
    if (this.dyingTimer <= 0 && !seat.away) seat.damage.tryHit(knockDir)
  }

  /** 命中停頓：讓世界凍結 ms 毫秒（打擊感）。 */
  private hitStop(ms: number) {
    if (this.hitStopLeft <= 0) {
      if (this.hitStopGap > 0) return
      this.physics.world.pause()
    }
    this.hitStopGap = HIT_STOP_GAP
    this.hitStopLeft = Math.max(this.hitStopLeft, ms / 1000)
  }

  private shake(ms: number, intensity: number) {
    // Phaser 的晃動量會乘上畫布寬度與鏡頭倍率，各除一次才是世界座標的幅度
    if (useSettingsStore.getState().screenShake)
      this.cameras.main.shake(ms, intensity / RENDER_SCALE ** 2)
  }

  private onPlayerHit(seat: Seat) {
    run.hurt = true
    useSessionStore.getState().takeDamage(1, seat.index)
    this.shake(120, 0.004)
    this.hitStop(70)
    const p = seat.player.zone
    burst(this, p.x, p.y, { count: 6, colors: [0xffffff, 0xf2704a], spread: 24 })
    if (seatStatus(useSessionStore.getState(), seat.index).hp <= 0) this.knockOut(seat, false)
  }

  /** 血量歸零或掉進深淵：扣一條命。隊友還在場上就等著復活，否則整隊回檢查點。 */
  private knockOut(seat: Seat, fell: boolean) {
    if (this.dyingTimer > 0 || seat.away) return
    run.hurt = true
    useSessionStore.getState().loseLife(seat.index)
    if (this.active().length < 2 || useSessionStore.getState().gameOver)
      return this.startDeath(fell)
    seat.damage.reset()
    seat.player.die()
    const { x, y } = seat.player
    seat.away = { left: DOWN_TIME, x, y }
  }

  /** 所有人都倒下（命已經扣過）：播死亡演出（凍結世界），時間到才重生。 */
  private startDeath(fell: boolean) {
    if (this.dyingTimer > 0) return
    this.clearHint()
    for (const { damage, player } of this.seats) {
      damage.reset()
      player.die()
    }
    this.dyingTimer = fell ? FALL_DEATH_TIME : DEATH_TIME
  }

  private finishDeath() {
    const session = useSessionStore.getState()
    if (session.gameOver && run.rush !== null) {
      // 連戰的命用完：停在這裡結算
      session.reset()
      this.finishing = true
      return this.emitResult()
    }
    if (session.gameOver) {
      // 殘機用完：數值重來，但留在檢查點
      session.reset()
      run.collected.clear()
      run.stars = 0
    }
    this.respawn()
  }

  /** 敵人碰到玩家受傷、玩家碰到收集品。 */
  private updateCombat() {
    for (const seat of this.active()) if (this.dyingTimer <= 0) this.combatOf(seat)
  }

  private combatOf(seat: Seat) {
    const pb = seat.player.bounds()
    for (const e of this.enemies) {
      const eb = e.bounds()
      if (e.harmful && overlaps(pb, eb))
        this.hurtSeat(seat, pb.x + pb.w / 2 >= eb.x + eb.w / 2 ? 1 : -1)
    }
    const aurora = this.aurora
    if (
      aurora &&
      overlaps(pb, {
        x: aurora.x - AURORA_REACH,
        y: aurora.y - AURORA_REACH,
        w: AURORA_REACH * 2,
        h: AURORA_REACH * 2,
      })
    ) {
      this.aurora = undefined
      aurora.view.destroy()
      sfx('shard')
      burst(this, aurora.x, aurora.y, {
        count: 14,
        colors: [0x9ff0d0, 0xffffff, 0xffd96b],
        spread: 44,
        star: true,
        life: 0.6,
      })
      this.startFinish()
    }
    for (const c of this.collectibles) {
      if (!c.alive || !overlaps(pb, c.bounds())) continue
      const session = useSessionStore.getState()
      const meta = this.itemMeta.get(c)
      if (meta) run.collected.add(meta.key)
      if (c.kind === 'star') {
        session.addStars(1)
        run.stars++
      } else if (c.kind === 'fish') session.heal(FISH_HEAL, seat.index)
      else if (meta?.index) session.collectShard(meta.index)
      c.collect()
    }
  }

  // ───────────── 檢查點 / 門 / 終點 ─────────────

  private updateTriggers() {
    if (this.dyingTimer > 0) return
    this.doorPrompt?.setVisible(false)
    for (const { player, input } of this.active()) {
      const pb = player.bounds()
      for (const cp of this.level.checkpoints)
        if (overlaps(pb, cp.rect)) this.activateCheckpoint(cp.id)
      if (this.level.goals.some((g) => overlaps(pb, g))) return this.startFinish()

      const door = this.doorsLocked
        ? undefined
        : this.level.doors.find((d) => overlaps(pb, doorArea(d.rect)))
      if (!door || !player.isOnFloor) continue
      this.doorPrompt
        ?.setVisible(true)
        .setPosition(door.rect.x + door.rect.w / 2, doorArea(door.rect).y - 10)
      if (input.justPressed('up')) return this.enterDoor(door.target, door.spawn)
    }
  }

  /** 小頭目還沒倒下：房裡的門都打不開。 */
  private get doorsLocked() {
    return this.level.boss?.mid === true && !this.bossDefeated
  }

  private activateCheckpoint(id: number) {
    const cp = this.checkpointViews.get(id)
    if (
      !cp ||
      (run.checkpoint?.level === this.levelName &&
        run.checkpoint.x === cp.x &&
        run.checkpoint.y === cp.y)
    )
      return
    run.checkpoint = { level: this.levelName, x: cp.x, y: cp.y }
    this.checkpointViews.forEach((v) => v.view.setAlpha(0.55))
    cp.view.setAlpha(1)
    sfx('checkpoint')
  }

  /** 開關啟動：記進這一輪的進度，並打開同 id 的閘門。 */
  private onSwitch(sw: PowerSwitch) {
    run.collected.add(sw.key)
    for (const b of this.barriers) if (b.kind === 'gate' && b.id === sw.id) b.open()
  }

  private enterDoor(target: string, spawn: string) {
    this.transitioning = true
    sfx('door')
    const cam = this.cameras.main
    cam.fadeOut(FADE_MS, 0, 0, 0)
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      if (!this.gone) this.scene.restart({ level: target, spawn, carry: true })
    })
  }

  private startFinish() {
    if (this.finishing) return
    this.clearHint()
    this.finishing = true
    this.finishTimer = FINISH_TIME
    // 倒下的隊友也一起過關
    const mate = this.active()[0]?.player
    for (const s of this.seats) if (s.away && mate) this.comeBack(s, mate)
    this.bubbles?.clear()
    for (const { damage, player } of this.seats) {
      if (run.coop) damage.reset()
      player.celebrate()
    }
  }

  /** 隱藏 BOSS 的房間：獎勵是暗星徽章，不是極光碎片 */
  private get hiddenBoss() {
    return this.level.boss?.kind === 'shadowPenguin'
  }

  private emitResult() {
    const result: LevelResultData = {
      stars: run.stars,
      shards: [...useSessionStore.getState().shards].sort(),
      time: run.elapsed,
      aurora: this.level.boss?.mid === false && !this.hiddenBoss,
      darkBadge: this.hiddenBoss,
      coop: run.coop,
      timeTrial: run.timeTrial,
      rush: run.rush ?? undefined,
      flawless: !run.hurt,
    }
    EventBus.emit(Events.LevelComplete, result)
  }

  private respawn() {
    this.dyingTimer = 0
    const at = respawnPoint(run.checkpoint, this.levelName, this.entry)
    this.bubbles?.clear()
    for (const seat of this.seats) {
      const x = seat.index === 0 ? at.x : this.besideX(at.x, at.y)
      seat.player.respawn(x, at.y)
      seat.damage.reset()
      seat.away = null
      seat.stray = 0
      seat.prevX = x
      if (run.coop) useSessionStore.getState().heal(Infinity, seat.index)
    }
    this.resetTimer()
    this.follow.snap(at.x, at.y) // 直接切到重生點，不要整個畫面捲過去
    this.applyCamera()
    this.updateParallax()
    this.cameras.main.fadeIn(FADE_MS, 255, 255, 255)
    for (const b of this.blocks) b.destroy()
    for (const p of this.pickups) p.destroy()
    this.blocks = []
    this.pickups = []
    for (const c of this.carts) c.reset()
    for (const s of this.timeSwitches) s.reset()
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

    for (const w of this.iceWalls) if (!w.alive) run.collected.add(w.key) // 燒掉的冰牆這一輪不再出現
    this.iceWalls = this.iceWalls.filter((w) => w.alive)
    for (const b of this.barriers) if (!b.alive && b.kind !== 'gate') run.collected.add(b.key)
    this.barriers = this.barriers.filter((b) => b.alive)
    for (const f of this.fans) f.update(dt)
    for (const r of this.rockFalls) r.update(dt)
    const players = this.active().map(({ player }) => ({ player, pb: player.bounds() }))
    for (const c of this.carts) {
      c.update(
        dt,
        players.some(({ pb }) => c.carries(pb)),
      ) // 站在車上的人由 Arcade 的摩擦力帶著走
    }
    for (const { player, pb } of players)
      if (this.fans.some((f) => f.lifts(pb))) player.limitVy(-FAN_LIFT)
    this.clockTime += dt
    for (const g of this.gears) g.update(dt, this.clockTime)
    for (const s of this.timeSwitches) {
      if (players.some(({ pb }) => overlaps(pb, s.bounds()))) s.press()
      s.update(dt)
    }
    for (const g of this.timeGates)
      g.update(
        Math.max(0, ...this.timeSwitches.filter((s) => s.id === g.id).map((s) => s.left)),
        players.map(({ pb }) => pb),
      )
    for (const t of this.tides) t.update(dt)
    for (const c of this.currents) {
      c.update(dt)
      for (const { player, pb } of players)
        if (c.pushes(pb, this.level.geometry.water)) {
          const { dx, dy } = c.step(dt)
          player.nudge(dx, dy) // 水流把水中的玩家往一個方向推
        }
    }
    for (const w of this.winds) {
      w.update(dt)
      for (const { player, pb } of players) if (w.pushes(pb)) player.nudge(w.dir * WIND_SPEED * dt) // 陣風把玩家往一邊推
    }
    for (const l of this.lanterns)
      if (!l.lit && players.some(({ pb }) => overlaps(pb, l.bounds()))) {
        l.light()
        run.collected.add(l.key)
      }
    this.enemies = this.enemies.filter((e) => e.alive)
    this.blocks = this.blocks.filter((b) => b.alive)
    this.pickups = this.pickups.filter((p) => p.alive)
    this.collectibles = this.collectibles.filter((c) => c.alive)
  }

  // ───────────── 場景建構 ─────────────

  /** 背景：單色漸層打底；視差圖（art/bg/<組名>_far|mid|near.png）有放才疊上去。 */
  private buildBackground() {
    if (this.level.indoor) {
      // 洞壁：比地形暗很多的同色系，看得出是挖空的
      const wall = Phaser.Display.Color.IntegerToColor(terrainBodyColor(this.level.tileset))
      const back = this.add
        .rectangle(
          SCREEN_X,
          SCREEN_Y,
          GAME_WIDTH,
          GAME_HEIGHT,
          wall.darken(this.level.tileset === 'shadow' ? 22 : 45).color,
        )
        .setOrigin(0)
        .setScrollFactor(0)
        .setDepth(-20)
      this.backdrop.push(back)
      return
    }
    const sky = SKY[this.level.background] ?? SKY.snow
    const gradient = `${GRADIENT_KEY}-${this.level.background}`
    const height = GAME_HEIGHT
    if (!this.textures.exists(gradient)) {
      // 視差圖缺檔時的漸層後備
      const canvas = this.textures.createCanvas(gradient, 1, height)!
      const ctx = canvas.getContext()
      const fill = ctx.createLinearGradient(0, 0, 0, height)
      fill.addColorStop(0, sky.top)
      if (sky.mid) fill.addColorStop(0.55, sky.mid)
      fill.addColorStop(1, sky.bottom)
      ctx.fillStyle = fill
      ctx.fillRect(0, 0, 1, height)
      canvas.refresh()
    }
    const base = this.add
      .image(SCREEN_X, SCREEN_Y, gradient)
      .setOrigin(0)
      .setDisplaySize(GAME_WIDTH, height)
      .setScrollFactor(0)
      .setDepth(-20)
    this.backdrop.push(base)

    BG_LAYERS.forEach(({ name, factor }, i) => {
      const key = bgKey(bgSet(this.levelName, this.level.background), name)
      if (!this.textures.exists(key)) return
      // 幾張接著放、循環使用（圖左右可無縫相接），要多一張才捲得過去
      const { width, height } = this.textures.get(key).getSourceImage()
      const copies = Math.ceil(GAME_WIDTH / ((width * GAME_HEIGHT) / height)) + 1
      const sprites = Array.from({ length: copies }, () => {
        const img = this.add.image(0, SCREEN_Y, key).setOrigin(0).setScrollFactor(0)
        return img.setScale(GAME_HEIGHT / img.height).setDepth(-10 + i)
      })
      this.backdrop.push(...sprites)
      this.parallax.push({ sprites, width: sprites[0].displayWidth, factor })
    })
    // 右上角的陽光，以及底部的一層薄霧：讓背景退後、前面的角色和地形跳出來
    const glow = (x: number, y: number, size: number, color: number, alpha: number, ratio = 1) => {
      const img = this.add
        .image(SCREEN_X + x, SCREEN_Y + y, FX.glow)
        .setScale(size / FX_SIZE, (size / FX_SIZE) * ratio)
        .setTint(color)
        .setAlpha(alpha)
        .setScrollFactor(0)
        .setDepth(-6)
      this.backdrop.push(img)
    }
    glow(GAME_WIDTH * 0.86, 10, 620, sky.sun, 0.6)
    const wide = GAME_WIDTH / 640
    glow(GAME_WIDTH / 2, GAME_HEIGHT, 1300 * wide, sky.haze, 0.7, 0.32 / wide)
    if (this.level.background === 'snow') this.backdrop.push(...snowfall(this))
  }

  /** 黑暗的關卡：每幀重畫遮罩，光圈跟著玩家（火焰帽更亮）與亮著的燈籠。 */
  private updateDarkness() {
    if (!this.darkness) return
    const lights = this.lanterns
      .filter((l) => l.lit)
      .map((l) => ({ x: l.x, y: l.y, r: LIGHT.lantern }))
    for (const { player } of this.seats)
      lights.push({ x: player.x, y: player.y, r: playerLight(player.ability?.id ?? null) })
    this.darkness.update(
      { x: this.follow.x - GAME_WIDTH / 2, y: this.follow.y - GAME_HEIGHT / 2 },
      lights,
    )
  }

  private updateParallax() {
    const left = this.follow.x - GAME_WIDTH / 2
    for (const { sprites, width, factor } of this.parallax) {
      const x = SCREEN_X - Phaser.Math.Wrap(left * factor, 0, width)
      sprites.forEach((s, i) => (s.x = x + i * width))
    }
  }

  private buildTiles(tiled: TiledMap) {
    const { width, height } = this.level
    const grids = {
      ground: tileGrid(tiled, 'ground'),
      ice: tileGrid(tiled, 'ice'),
      oneway: tileGrid(tiled, 'oneway'),
    }
    // 比畫面小的房間：四周補成岩層，看起來像挖在地底的小洞
    const mx = SIDE_ROCK
    const my = Math.max(0, (GAME_HEIGHT - height) / 2)
    const rock = terrainBodyColor(this.level.tileset)
    const fill = (x: number, y: number, w: number, h: number) =>
      w > 0 && h > 0 && this.add.rectangle(x, y, w, h, rock).setOrigin(0).setDepth(TERRAIN_DEPTH)
    fill(-mx, -my, width + mx * 2, my)
    fill(-mx, height, width + mx * 2, my)
    fill(-mx, 0, mx, height)
    fill(width, 0, mx, height)

    const free = buildTerrain(
      this,
      (layer, c, r) => grids[layer][r]?.[c] ?? -1,
      tiled.width,
      tiled.height,
      this.level.tileset,
      TERRAIN_DEPTH,
      width < SIDE_ROCK && my === 0 ? SIDE_COLS : 0,
    )
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, free)
    // 潮汐區的水體先放進 geo.water，Water 才畫得到、玩家才游得進去
    this.tides = this.level.tides.map(
      (t) => new TideZone(this, this.level.geometry.water, t.rect, t.drop, t.phase),
    )
    this.water = new Water(this, this.level.geometry.water, WATER_DEPTH)
    this.water.update(0)

    this.physics.world.setBounds(0, 0, width, height, true, true, true, false)

    // decor 圖層仍然用圖塊集
    const map = this.make.tilemap({ key: mapKey(this.levelName) })
    const tilesetName = this.level.tileset
    const tileset = map.addTilesetImage(
      map.tilesets[0].name,
      tilesetKey(tilesetName),
      TILE_SIZE,
      TILE_SIZE,
      0,
      0,
    )
    if (!tileset) throw new Error(`圖塊集圖片沒載入（public/${tilesetPath(tilesetName)}）`)
    if (map.getLayer('decor')) map.createLayer('decor', tileset)!.setDepth(DECOR_DEPTH)
  }

  /** 門、檢查點、終點旗：有圖就用圖（腳底對齊物件底邊），沒有就畫半透明色塊。 */
  private buildMarkers() {
    const marker = (art: { key: string }, rect: Rect, color: number, alpha: number) => {
      if (this.textures.exists(art.key))
        return this.add
          .image(rect.x + rect.w / 2, rect.y + rect.h, art.key)
          .setOrigin(0.5, 1)
          .setScale(1 / ART_SCALE)
          .setDepth(2)
          .setAlpha(alpha)
      // TODO: 換成 Gemini 圖（見 docs/ART_PROMPTS.md）
      return this.add
        .rectangle(rect.x + rect.w / 2, rect.y + rect.h / 2, rect.w, rect.h, color)
        .setStrokeStyle(2, 0x3a2a20)
        .setDepth(2)
        .setAlpha(alpha)
    }

    for (const r of this.level.rings) {
      // 圖 20×28：環在上半，物件座標 = 環心
      if (this.textures.exists(W2_ITEM_ART.ring.key)) {
        this.add
          .image(r.x, r.y, W2_ITEM_ART.ring.key)
          .setOrigin(0.5, 0.36)
          .setScale(1 / ART_SCALE)
          .setDepth(3)
        continue
      }
      // 缺圖後備
      const g = this.add.graphics().setDepth(3)
      g.lineStyle(3, 0x3a2a20, 1)
      g.strokeCircle(r.x, r.y, 7)
      g.lineStyle(2, 0xffd96b, 1)
      g.strokeCircle(r.x, r.y, 7)
      g.fillStyle(0x7d7d8a, 1)
      g.fillRect(r.x - 2, r.y - 14, 4, 8)
    }

    for (const v of this.level.vines)
      this.add
        .tileSprite(v.x + v.w / 2, v.y + v.h / 2, v.w, v.h, W3_ITEM_ART.vine.key)
        .setTileScale(1 / ART_SCALE)
        .setDepth(3)

    const text = (x: number, y: number, s: string) =>
      this.add
        .text(x, y, s, {
          fontFamily: 'sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#fff6dc',
          stroke: '#3a2a20',
          strokeThickness: 4,
        })
        .setOrigin(0.5, 1)
        .setResolution(RENDER_SCALE)
        .setDepth(3)
    for (const { rect: doorRect, label } of this.level.doors) {
      const rect = doorArea(doorRect)
      const view = marker(FLAG_ART.door, rect, 0x6b4226, this.doorsLocked ? 0.35 : 1)
      // 圖上門板下緣比兩側雪堆高 2px：往下沉，門才貼地
      if (view instanceof Phaser.GameObjects.Image) view.setDisplaySize(DOOR_W, DOOR_H).y += 2
      this.doorViews.push({ view, rect })
      if (label) text(rect.x + rect.w / 2, rect.y - 24, label)
    }
    this.doorPrompt = text(0, 0, '▲').setVisible(false)
    this.mirrorZones = this.level.mirrorZones.map((r) => new MirrorZone(this, r))
    this.mirrorMarks = this.inputs.map(() => text(0, 0, '⇄').setVisible(false).setDepth(9))
    for (const g of this.level.goals) marker(FLAG_ART.goal, g, 0xffd96b, 1)
    for (const { id, rect } of this.level.checkpoints) {
      const x = rect.x + rect.w / 2
      const y = rect.y + rect.h
      const active =
        run.checkpoint?.level === this.levelName && run.checkpoint.x === x && run.checkpoint.y === y
      this.checkpointViews.set(id, {
        view: marker(FLAG_ART.checkpoint, rect, 0xf2704a, active ? 1 : 0.55),
        x,
        y,
      })
    }
  }

  private buildPlayers() {
    const { geometry } = this.level
    const rect = (x: number, y: number, w: number, h: number) => {
      const r = this.add.rectangle(x + w / 2, y + h / 2, w, h).setVisible(false)
      this.physics.add.existing(r, true)
      return r
    }
    const solids = this.add.group()
    for (const s of geometry.solids) solids.add(rect(s.x, s.y, s.w, s.h))
    this.iceWalls = this.level.iceWalls
      .filter((w) => !run.collected.has(w.key))
      .map((w) => new IceWall(this, w.key, w.rect, geometry, solids))
    // P9 機關：打開過的開關這一輪一直算數（過門回來閘門還是開著）
    const opened = new Set(
      this.level.switches.filter((s) => run.collected.has(s.key)).map((s) => s.id),
    )
    this.barriers = [
      ...this.level.barriers
        .filter((b) => !run.collected.has(b.key))
        .map((b) => new Barrier(this, b.key, b.rect, b.kind, geometry, solids)),
      ...this.level.gates
        .filter((g) => !opened.has(g.id))
        .map((g) => new Barrier(this, g.key, g.rect, 'gate', geometry, solids, g.id)),
    ]
    this.switches = this.level.switches.map(
      (s) => new PowerSwitch(this, s, opened.has(s.id), (sw) => this.onSwitch(sw)),
    )
    this.fans = this.level.fans.map((f) => new Fan(this, f.rect))
    this.currents = this.level.currents.map((c) => new CurrentZone(this, c.rect, c.dx, c.dy))
    this.winds = this.level.winds.map((w, i) => new WindZone(this, w.rect, w.dir, i))
    this.lanterns = this.level.lanterns.map(
      (l) => new Lantern(this, l.key, l.x, l.y, run.collected.has(l.key)),
    )
    if (this.level.dark > 0) this.darkness = new Darkness(this, this.level.dark)
    const oneWays = this.add.group()
    for (const o of geometry.oneWays) {
      const r = rect(o.x, o.y, o.w, o.h)
      const body = r.body as Phaser.Physics.Arcade.StaticBody
      body.checkCollision.down = false
      body.checkCollision.left = false
      body.checkCollision.right = false
      oneWays.add(r)
    }
    this.carts = this.level.carts.map((c) => new MineCart(this, c, oneWays))
    this.gears = this.level.gears.map((g) => new GearPlatform(this, g, oneWays))
    this.timeSwitches = this.level.timeSwitches.map((s) => new TimeSwitch(this, s))
    this.timeGates = this.level.timeGates.map((g) => new TimeGate(this, g, geometry, solids))

    this.enemyGroup = this.physics.add.group()
    this.iceGroup = this.physics.add.group()
    this.pickupGroup = this.physics.add.group()
    this.enemyCtx = {
      scene: this,
      group: this.enemyGroup,
      geo: geometry,
      nearestPlayer: (from) => {
        const dist = (p: Player) => (p.x - from.x) ** 2 + (p.y - from.y) ** 2
        const players = this.active().map((s) => s.player)
        return players.sort((a, b) => dist(a) - dist(b))[0]?.bounds() ?? null
      },
      leadPlayer: () => this.active()[0]?.player.bounds() ?? null,
      playersIn: (box) =>
        this.active()
          .filter((s) => overlaps(box, s.player.bounds()))
          .map((s) => ({
            bounds: s.player.bounds(),
            shielded: s.player.shielded,
            hurt: (dir) => this.hurtSeat(s, dir),
            stealAbility: () => s.player.stealAbility(),
          })),
      onFreeze: (bounds, texture, flipX) =>
        this.blocks.push(new IceBlock(this, bounds, this.iceGroup, texture, flipX)),
      onDrop: (x, y, kind) => this.collectibles.push(new Collectible(this, x, y, kind)),
      impact: (x, y, power) => {
        this.hitStop(power === 'big' ? 80 : 35)
        shockRing(this, x, y, power === 'big' ? 34 : 22, 0xfff3b0)
        burst(this, x, y, {
          count: power === 'big' ? 8 : 4,
          colors: [0xfff3b0, 0xffffff],
          star: true,
          spread: 22,
        })
      },
      addEnemy: (e) => this.enemies.push(e),
      shake: (ms, intensity) => this.shake(ms, intensity),
      arena: {
        x: 0,
        y: this.level.height - GAME_HEIGHT,
        w: this.level.width,
        h: GAME_HEIGHT,
      },
      onDefeated: (x) => this.onBossDefeated(x),
      dropHat: (abilityId, x, y, vx) => this.dropHat(abilityId, x, y, vx),
    }

    this.rockFalls = this.level.rockFalls.map((r) => new RockFall(this.enemyCtx, r.rect))

    const link: PlayerLink = {
      grabbables: () => this.enemies.filter((e) => e.alive),
      targets: (): HitTarget[] => [
        ...this.enemies.filter((e) => e.alive),
        ...this.iceWalls.filter((w) => w.alive),
        ...this.barriers,
        ...this.switches,
        ...this.fans,
      ],
      rings: () => this.level.rings,
      vines: () => this.level.vines,
    }
    this.physics.add.collider(this.enemyGroup, solids)
    this.physics.add.collider(this.iceGroup, solids)
    this.physics.add.collider(this.pickupGroup, solids)
    this.physics.add.collider(this.pickupGroup, oneWays)
    this.physics.add.collider(this.enemyGroup, this.iceGroup)
    this.seats = this.inputs.map((_, i) => this.buildSeat(i as SeatIndex, link, solids, oneWays))
    if (run.coop) this.bubbles = this.add.graphics().setDepth(7)

    this.spawnEnemies()
    this.spawnCollectibles()

    // 開發用：讓瀏覽器主控台 / 驗證腳本讀得到玩家與場景
    if (import.meta.env.DEV)
      Object.assign(window, {
        __player: this.seats[0].player,
        __scene: this,
        __session: useSessionStore,
        __run: run,
      })
  }

  /** 建立一位玩家：碰撞、受傷、帽子狀態都接到自己的座位。 */
  private buildSeat(
    index: SeatIndex,
    link: PlayerLink,
    solids: Phaser.GameObjects.Group,
    oneWays: Phaser.GameObjects.Group,
  ): Seat {
    const x = index === 0 ? this.entry.x : this.besideX(this.entry.x, this.entry.y)
    const { character, abilityId } = seatStatus(useSessionStore.getState(), index)
    const input = this.inputs[index]
    const player = new Player(this, x, this.entry.y, input, this.level.geometry, character, link)
    const damage = new DamageSystem(
      player,
      () => this.onPlayerHit(seat),
      () => useSettingsStore.getState().reduceFlash,
    )
    const seat: Seat = { index, player, input, damage, away: null, prevX: x, stray: 0 }

    this.physics.add.collider(player.zone, solids)
    this.physics.add.collider(player.zone, oneWays, undefined, () => !player.dropping)
    this.physics.add.collider(
      player.zone,
      this.iceGroup,
      (_p, block) => this.kickBlock(player, block),
      (_p, block) => this.lockBlock(block, true),
    )
    this.physics.add.overlap(player.zone, this.pickupGroup, (_p, img) =>
      this.collectPickup(player, img),
    )

    player.events.on(
      'hatLost',
      (e: { abilityId: string; x: number; y: number; facing: 1 | -1; kept: boolean }) =>
        this.dropHat(e.abilityId, e.x, e.y, -e.facing * (e.kept ? 110 : 70), player, e.kept),
    )
    player.events.on('abilityChanged', (id: string | null) => {
      useSessionStore.getState().setAbility(id, id ? (getAbility(id)?.name ?? null) : null, index)
      if (id) markAbilitySeen(id)
    })
    player.events.on('hatState', (s: HatState) =>
      useSessionStore.getState().setHatFull(s.kind === 'full', index),
    )

    // 過門時能力帽跟著走（session 裡記著；新的 Player 要重新戴上）
    if (this.carry && abilityId) player.collectHat(abilityId, false)
    return seat
  }

  /** 掉出一頂可以撿回來的能力帽（配色跟著原本戴的人）。 */
  private dropHat(
    abilityId: string,
    x: number,
    y: number,
    vx: number,
    owner: Player | undefined = this.seats[0]?.player,
    kept = false,
  ) {
    const ability = getAbility(abilityId)
    if (!ability || !owner) return
    const key = texKey(owner.palette, 'hat', ability.hatKey)
    this.pickups.push(new HatPickup(this, x, y, abilityId, key, vx, this.pickupGroup, kept))
  }

  private spawnEnemies() {
    for (const e of this.enemies) e.destroy()
    this.enemies = this.level.enemies.map(({ kind, x, feetY, elite, shadow }) => {
      const enemy = createEnemy(kind, this.enemyCtx, x, feetY)
      if (elite) enemy.makeElite()
      if (shadow) enemy.makeShadow()
      return enemy
    })
    const spec = this.level.boss
    if (spec && !this.bossDefeated) {
      this.boss = createBoss(spec.kind, this.enemyCtx, spec.x, spec.feetY, this.bossAttempts++ > 0)
      this.enemies.push(this.boss)
    }
  }

  /** BOSS 演出結束：掉出極光碎片（隱藏 BOSS 是暗星徽章），撿起來就過關。 */
  private onBossDefeated(x: number) {
    this.bossDefeated = true
    this.boss = undefined
    useSessionStore.getState().setBoss(null)
    if (this.level.boss?.mid) return this.unlockDoors(this.level.boss.key)
    if (run.rush !== null) return this.nextFight(run.rush + 1)
    const interlude = this.level.boss && INTERLUDES[this.level.boss.kind]
    if (interlude) {
      // 中途劇情是藍企鵝的故事；用黑企鵝重玩、或計時挑戰時直接接下一段
      if (run.timeTrial || (!run.coop && this.seats[0].player.palette === 'black'))
        return this.onInterludeDone(interlude)
      this.clearHint()
      this.scene.pause()
      EventBus.emit(Events.Interlude, interlude)
      return
    }
    // 掉在地面上（站著就撿得到）
    const y = (this.level.boss?.feetY ?? 0) - 18
    const view = this.add
      .image(x, y, this.hiddenBoss ? BOSS_TEX.darkBadge : BOSS_TEX.aurora)
      .setDepth(5)
      .setScale(1 / ART_SCALE)
    this.tweens.add({
      targets: view,
      y: view.y - 6,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    })
    this.aurora = { x, y, view }
  }

  /** BOSS 連戰：補一點血，淡出後接下一場。 */
  private nextFight(index: number) {
    if (useSessionStore.getState().gameOver) return // 同一幀用完最後一條命
    run.rush = index
    useSessionStore.getState().heal(RUSH_HEAL)
    const level = RUSH_FIGHTS[index]
    this.transitioning = true
    const cam = this.cameras.main
    cam.fadeOut(FADE_MS, 0, 0, 0)
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      if (this.gone) return
      if (level) this.scene.restart({ level, carry: true })
      else this.scene.start('FinalShooterScene')
    })
  }

  /** 小頭目倒下：記進這一輪的進度，房裡的門打開。 */
  private unlockDoors(bossKey: string) {
    run.collected.add(bossKey)
    for (const { view, rect } of this.doorViews) {
      view.setAlpha(1)
      burst(this, rect.x + rect.w / 2, rect.y + rect.h / 2, {
        count: 12,
        colors: [0xffd96b, 0xffffff],
        spread: 34,
        star: true,
      })
    }
  }

  /** 收起目前的教學提示（過關、死亡時）；顯示過的記成看過。 */
  private clearHint() {
    if (this.hintId && this.hintShown) markHintSeen(this.hintId)
    this.hintId = null
    this.hintShown = false
    useSessionStore.getState().setHint(null)
  }

  /** 站進教學提示區就顯示提示（只有第一次，離開時記成看過）。 */
  private updateHints() {
    let reader: SeatIndex = 0
    const zone = this.level.hints.find((h) => {
      const seat = this.active().find((s) => overlaps(s.player.bounds(), h.rect))
      if (seat) reader = seat.index
      return seat !== undefined
    })
    const id = zone?.id ?? null
    if (id === this.hintId) return
    if (this.hintId && this.hintShown) markHintSeen(this.hintId)
    this.hintId = id
    this.hintShown = zone !== undefined && shouldShowHint(zone.id)
    useSessionStore
      .getState()
      .setHint(
        zone && this.hintShown
          ? formatHint(
              zone.text,
              run.coop ? COOP_KEYS[reader] : useSettingsStore.getState().keys,
              isTouchDevice(),
            )
          : null,
      )
  }

  /** 地圖上的收集品；這一輪已收走的不會再出現。 */
  private spawnCollectibles() {
    for (const c of this.collectibles) c.destroy()
    this.itemMeta.clear()
    this.collectibles = []
    for (const item of this.level.items) {
      if (run.collected.has(item.key)) continue
      const c = new Collectible(this, item.x, item.y, item.kind)
      this.itemMeta.set(c, item)
      this.collectibles.push(c)
    }
  }

  /** 玩家從側面走 / 跑 / 滑撞到冰塊 → 把它踢出去。 */
  private lockBlock(obj: unknown, on: boolean) {
    const block = (obj as Phaser.GameObjects.GameObject).getData('ice') as IceBlock | undefined
    block?.lock(on)
    return true
  }

  private kickBlock(player: Player, obj: unknown) {
    this.lockBlock(obj, false)
    const block = (obj as Phaser.GameObjects.GameObject).getData('ice') as IceBlock | undefined
    if (!block || !['walk', 'run', 'slide'].includes(player.state)) return
    const body = player.zone.body as Phaser.Physics.Arcade.Body
    if (body.touching.right) block.kick(1)
    else if (body.touching.left) block.kick(-1)
  }

  private collectPickup(player: Player, obj: unknown) {
    const pickup = (obj as Phaser.GameObjects.GameObject).getData('pickup') as HatPickup | undefined
    if (!pickup) return
    pickup.touch()
    // 自己丟在地上的不會跟頭上的能力互換，空著頭才撿
    if (pickup.kept && player.ability) return
    if (pickup.ready && player.collectHat(pickup.abilityId)) pickup.destroy()
  }
}
