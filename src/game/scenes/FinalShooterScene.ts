import Phaser from 'phaser'
import { EventBus, Events } from '../../bridge/EventBus'
import { useSessionStore } from '../../store/sessionStore'
import { useSettingsStore } from '../../store/settingsStore'
import { ART_SCALE } from '../art/artScale'
import { createFxTextures, FX, FX_SIZE } from '../art/fxTextures'
import { PenguinRig } from '../art/PenguinRig'
import { loadPenguinTextures } from '../art/textureFactory'
import { bossPhase, dartAngles } from '../entities/bosses/bossLogic'
import { sfx } from '../systems/audio'
import { burst } from '../systems/fx'
import { DamageSystem } from '../systems/damage'
import { GameInput } from '../systems/input'
import { acquireImage, releaseImage } from '../systems/pool'
import { RUSH_FIGHTS } from '../systems/bossRush'
import { run } from '../systems/levelRun'
import { playTrack } from '../systems/music'
import type { LevelResultData } from '../systems/levelRun'
import {
  CORE_MAX_HP,
  CORE_PHASES,
  coreOpen,
  moveShip,
  nextCoreAttack,
  SHELL,
  SHOT_GAP,
} from '../systems/shooter'
import type { CoreAttack } from '../systems/shooter'
import { GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE, setupCamera } from '../view'

const BASE = import.meta.env.BASE_URL
const ART: [key: string, path: string][] = [
  ['shooter-meteor', 'art/items/meteor.png'],
  ['shooter-closed', 'art/enemies/crystal_closed.png'],
  ['shooter-open', 'art/enemies/crystal_open.png'],
  ['shooter-rock', 'art/enemies/fog_rock.png'],
  ['shooter-shot', 'art/items/star.png'],
]
/** 水晶離畫面右緣的距離 */
const CORE_RIGHT = 95
const SHOT_SPEED = 430
/** 打水晶的判定半徑、玩家自己的判定半徑（刻意小一點，閃彈比較寬容） */
const CORE_RADIUS = 40
const SHIP_RADIUS = 9
const ROCK_HP = 2
/** 彈牆：上下間隔、缺口半徑（像素） */
const WALL_STEP = 26
const WALL_GAP = 48
/** 螺旋：幾顆、隔幾毫秒一顆 */
const SPIRAL_SHOTS = 14
const SPIRAL_MS = 90
/** 被擊落到重新開始這一段的毫秒數 */
const DEATH_MS = 700

interface Body {
  view: Phaser.GameObjects.Image
  vx: number
  vy: number
  r: number
  /** 只有隕石打得掉 */
  hp?: number
}

/**
 * 最終戰第二階段：騎著流星橫向飛行射擊，打碎黑霧水晶的核心。
 * 方向鍵飛行、按住動作鍵或跳躍鍵連射；水晶外殼打開露出核心時才打得傷。
 * 血量、殘機沿用 sessionStore；輸了就從這一段重打。
 */
export class FinalShooterScene extends Phaser.Scene {
  private gameInput!: GameInput
  private rig?: PenguinRig
  private meteor?: Phaser.GameObjects.Image
  private ship?: Phaser.GameObjects.Container
  private core!: Phaser.GameObjects.Image
  private damageSystem?: DamageSystem
  private shots: Body[] = []
  private hazards: Body[] = []
  private backdrop: { view: Phaser.GameObjects.Image; speed: number }[] = []
  private hp = CORE_MAX_HP
  private time_ = 0
  private shotWait = 0
  private attackWait = 2
  private attack: CoreAttack = nextCoreAttack(null)
  private trail = 0
  private done = false
  private gone = false

  constructor() {
    super('FinalShooterScene')
  }

  init() {
    this.rig = undefined
    this.ship = undefined
    this.damageSystem = undefined
    this.shots = []
    this.hazards = []
    this.backdrop = []
    this.hp = CORE_MAX_HP
    this.time_ = 0
    this.shotWait = 0
    this.attackWait = 2
    this.attack = nextCoreAttack(null)
    this.done = false
    this.gone = false
    useSessionStore.getState().setHint(null)
  }

  preload() {
    for (const [key, path] of ART)
      if (!this.textures.exists(key)) this.load.image(key, `${BASE}${path}`)
  }

  create() {
    setupCamera(this.cameras.main).setBackgroundColor('#141b3c')
    createFxTextures(this.textures)
    playTrack('final')
    this.gameInput = new GameInput(this, run.coop ? 0 : null) // 雙人模式這一段由 1P 操作
    useSessionStore.setState({ p2: null })
    useSessionStore.getState().setHatFull(false)
    useSessionStore.getState().setAbility(null, null)
    this.buildBackdrop()
    this.core = this.add
      .image(GAME_WIDTH - CORE_RIGHT, GAME_HEIGHT / 2, 'shooter-closed')
      .setScale(1 / ART_SCALE)
      .setDepth(3)
    this.publish(true)
    this.time.delayedCall(2000, () => this.publish(false))

    this.scale.on(Phaser.Scale.Events.RESIZE, this.onResize, this)
    EventBus.on(Events.ResumeRequest, this.resume, this)
    EventBus.on(Events.RestartRequest, this.restartRun, this)
    const cleanup = () => {
      this.gone = true
      this.scale.off(Phaser.Scale.Events.RESIZE, this.onResize, this)
      useSessionStore.getState().setBoss(null)
      EventBus.off(Events.ResumeRequest, this.resume, this)
      EventBus.off(Events.RestartRequest, this.restartRun, this)
    }
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup)
    this.events.once(Phaser.Scenes.Events.DESTROY, cleanup)

    void loadPenguinTextures(this.textures).then(() => {
      if (!this.gone) this.buildShip()
    })
  }

  private onResize() {
    setupCamera(this.cameras.main)
    this.core.x = GAME_WIDTH - CORE_RIGHT
  }

  private buildShip() {
    this.meteor = this.add.image(0, 6, 'shooter-meteor').setScale(1 / ART_SCALE)
    this.rig = new PenguinRig(this, 0, 4, useSessionStore.getState().character).setScale(0.7)
    this.ship = this.add.container(80, GAME_HEIGHT / 2, [this.meteor, this.rig]).setDepth(5)
    this.damageSystem = new DamageSystem(
      { hurt: () => {}, rig: this.ship },
      () => this.onHit(),
      () => useSettingsStore.getState().reduceFlash,
    )
  }

  /** 星空與極光，往左捲動做出飛行的感覺。 */
  private buildBackdrop() {
    const glow = (x: number, y: number, w: number, color: number, speed: number) =>
      this.backdrop.push({
        view: this.add
          .image(x, y, FX.glow)
          .setScale(w / FX_SIZE, w / 5 / FX_SIZE)
          .setTint(color)
          .setAlpha(0.45),
        speed,
      })
    glow(120, 90, 520, 0x5fd9a8, 14)
    glow(470, 160, 460, 0xd9a0f0, 20)
    glow(300, 300, 560, 0x4fb3e8, 26)
    for (let i = 0; i < 70; i++) {
      const near = Math.random()
      this.backdrop.push({
        view: this.add
          .image(Math.random() * GAME_WIDTH, Math.random() * GAME_HEIGHT, FX.dot)
          .setScale((1.2 + near * 2.4) / FX_SIZE)
          .setAlpha(0.35 + near * 0.6),
        speed: 30 + near * 160,
      })
    }
  }

  update(_time: number, rawDelta: number) {
    const dt = Math.min(rawDelta, 34) / 1000
    for (const { view, speed } of this.backdrop) {
      view.x -= speed * dt
      if (view.x < -view.displayWidth / 2) view.x = GAME_WIDTH + view.displayWidth / 2
    }
    this.gameInput.update()
    const ship = this.ship
    if (!ship || this.done) return
    if (this.gameInput.justPressed('pause')) {
      this.scene.pause()
      EventBus.emit(Events.PauseChanged, true)
      return
    }
    run.elapsed += dt
    this.time_ += dt

    this.fly(ship, dt)
    this.updateCore(dt)
    this.updateShots(dt)
    this.updateHazards(ship, dt)
    this.damageSystem?.update(dt)
  }

  private fly(ship: Phaser.GameObjects.Container, dt: number) {
    const axis = (neg: 'left' | 'up', pos: 'right' | 'down') =>
      Number(this.gameInput.isDown(pos)) - Number(this.gameInput.isDown(neg))
    const at = moveShip(ship, axis('left', 'right'), axis('up', 'down'), dt)
    ship.setPosition(at.x, at.y)
    this.trail -= dt
    if (this.trail <= 0) {
      this.trail = 0.05
      burst(this, at.x - 26, at.y + 10, { count: 1, colors: [0x9ff0d0, 0xffd96b], spread: 10 })
    }
    this.shotWait -= dt
    if (this.shotWait <= 0 && (this.gameInput.isDown('action') || this.gameInput.isDown('jump'))) {
      this.shotWait = SHOT_GAP
      sfx('spit')
      this.shots.push({
        view: acquireImage(this, at.x + 24, at.y - 8, 'shooter-shot')
          .setScale(1 / ART_SCALE)
          .setDepth(4),
        vx: SHOT_SPEED,
        vy: 0,
        r: 7,
      })
    }
  }

  private updateCore(dt: number) {
    const open = coreOpen(this.time_, this.hp)
    this.core.setTexture(open ? 'shooter-open' : 'shooter-closed')
    const phase = bossPhase(this.hp, CORE_MAX_HP)
    this.core.y = GAME_HEIGHT / 2 + Math.sin(this.time_ * (phase === 1 ? 0.9 : 1.5)) * 105
    this.attackWait -= dt
    if (this.attackWait > 0) return
    this.attackWait = SHELL[phase].rest
    this.fire(CORE_PHASES[phase])
    this.attack = nextCoreAttack(this.attack)
  }

  private fire(cfg: { spread: number; ring: number; rocks: number }) {
    const { x, y } = this.core
    const bullet = (angle: number, speed: number, fromY = y) =>
      this.hazards.push({
        view: acquireImage(this, x - 30, fromY, FX.dot)
          .setScale(11 / FX_SIZE)
          .setTint(0xd070ff)
          .setDepth(4),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 5,
      })
    if (this.attack === 'spread') {
      const ship = this.ship!
      for (const a of dartAngles(Math.atan2(ship.y - y, ship.x - x + 30), cfg.spread, 0.8))
        bullet(a, 150)
    } else if (this.attack === 'ring') {
      const offset = Math.random()
      for (let i = 0; i < cfg.ring; i++) bullet(offset + (i / cfg.ring) * Math.PI * 2, 100)
    } else if (this.attack === 'wall') {
      // 一整排往左推進，缺口開在現在位置附近
      const gap = Phaser.Math.Clamp(
        this.ship!.y + (Math.random() - 0.5) * 160,
        WALL_GAP,
        GAME_HEIGHT - WALL_GAP,
      )
      for (let wy = 10; wy < GAME_HEIGHT; wy += WALL_STEP)
        if (Math.abs(wy - gap) > WALL_GAP) bullet(Math.PI, 110, wy)
    } else if (this.attack === 'spiral') {
      for (let i = 0; i < SPIRAL_SHOTS; i++)
        this.time.delayedCall(i * SPIRAL_MS, () => {
          if (!this.done) bullet(Math.PI / 2 + (i / SPIRAL_SHOTS) * Math.PI, 120, this.core.y)
        })
    } else {
      for (let i = 0; i < cfg.rocks; i++)
        this.hazards.push({
          view: acquireImage(
            this,
            GAME_WIDTH + 30 + i * 60,
            50 + Math.random() * 260,
            'shooter-rock',
          )
            .setScale(1 / ART_SCALE)
            .setDepth(4),
          vx: -90 - Math.random() * 50,
          vy: 0,
          r: 14,
          hp: ROCK_HP,
        })
    }
  }

  private updateShots(dt: number) {
    this.shots = this.shots.filter((s) => {
      s.view.x += s.vx * dt
      s.view.angle += 400 * dt
      let spent = s.view.x > GAME_WIDTH + 10
      const rock = this.hazards.find(
        (h) => h.hp && Math.hypot(h.view.x - s.view.x, h.view.y - s.view.y) < h.r + s.r,
      )
      if (rock) {
        spent = true
        rock.hp! -= 1
        burst(this, s.view.x, s.view.y, { count: 4, colors: [0xd9b0ff, 0xffffff], spread: 16 })
        if (rock.hp === 0) {
          this.hazards.splice(this.hazards.indexOf(rock), 1)
          releaseImage(rock.view)
        }
      } else if (Math.hypot(this.core.x - s.view.x, this.core.y - s.view.y) < CORE_RADIUS) {
        spent = true
        this.hitCore(s.view.x, s.view.y)
      }
      if (spent) releaseImage(s.view)
      return !spent
    })
  }

  /** 外殼合上時彈開；打開時扣血。 */
  private hitCore(x: number, y: number) {
    if (this.done) return
    if (!coreOpen(this.time_, this.hp)) {
      burst(this, x, y, { count: 2, colors: [0x8d86a8], spread: 14 })
      return
    }
    this.hp -= 1
    sfx('bossHit')
    burst(this, x, y, { count: 5, colors: [0xfff3b0, 0xffffff], spread: 24, star: true })
    this.publish(false)
    if (this.hp <= 0) this.win()
  }

  private updateHazards(ship: Phaser.GameObjects.Container, dt: number) {
    const kept: Body[] = []
    for (const h of this.hazards) {
      h.view.x += h.vx * dt
      h.view.y += h.vy * dt
      if (h.hp) h.view.angle -= 90 * dt
      const hit = Math.hypot(h.view.x - ship.x, h.view.y - ship.y + 8) < h.r + SHIP_RADIUS
      if (hit) this.damageSystem?.tryHit(-1)
      const gone = (hit && !h.hp) || h.view.x < -40 || h.view.y < -40 || h.view.y > GAME_HEIGHT + 40
      if (gone) releaseImage(h.view)
      else kept.push(h)
      if (this.done) return
    }
    this.hazards = kept
  }

  private onHit() {
    const session = useSessionStore.getState()
    run.hurt = true
    session.takeDamage(1)
    sfx(useSessionStore.getState().hp > 0 ? 'hurt' : 'death')
    if (useSettingsStore.getState().screenShake)
      this.cameras.main.shake(120, 0.004 / RENDER_SCALE ** 2)
    if (useSessionStore.getState().hp > 0) return
    session.loseLife()
    // 殘機用完：數值重來；不管哪一種都從這一段重打（BOSS 連戰則直接結算）
    const { gameOver } = useSessionStore.getState()
    if (gameOver) session.reset()
    this.done = true
    if (run.timeTrial) run.elapsed += DEATH_MS / 1000 // 計時挑戰：死亡演出也算時間
    this.cameras.main.fadeOut(600, 0, 0, 0)
    this.time.delayedCall(DEATH_MS, () => {
      if (gameOver && run.rush !== null) this.emitResult(run.rush)
      else this.scene.restart()
    })
  }

  private win() {
    this.done = true
    sfx('bossBoom')
    useSessionStore.getState().setBoss(null)
    for (const h of this.hazards) releaseImage(h.view)
    this.hazards = []
    this.core.setVisible(false)
    for (let i = 0; i < 8; i++)
      this.time.delayedCall(i * 150, () =>
        burst(
          this,
          this.core.x + (Math.random() - 0.5) * 70,
          this.core.y + (Math.random() - 0.5) * 100,
          { count: 14, colors: [0x9ff0d0, 0xffd96b, 0xd9b0ff], spread: 60, star: true, life: 0.7 },
        ),
      )
    this.time.delayedCall(1800, () =>
      this.emitResult(run.rush === null ? undefined : RUSH_FIGHTS.length),
    )
  }

  /** rush = BOSS 連戰打倒了幾隻；不是連戰就不給 */
  private emitResult(rush?: number) {
    const result: LevelResultData = {
      stars: run.stars,
      shards: [],
      time: run.elapsed,
      final: rush === undefined,
      coop: run.coop,
      timeTrial: run.timeTrial,
      rush,
      flawless: !run.hurt,
    }
    EventBus.emit(Events.LevelComplete, result)
  }

  private publish(banner: boolean) {
    if (this.done) return
    useSessionStore
      .getState()
      .setBoss({ name: '黑霧水晶', hp: this.hp, maxHp: CORE_MAX_HP, banner })
  }

  private resume() {
    this.scene.resume()
    EventBus.emit(Events.PauseChanged, false)
  }

  /** 暫停選單「重新開始」／結算「再玩一次」：回到這一輪的第一張地圖。 */
  private restartRun() {
    if (this.scene.isPaused()) this.resume()
    this.scene.start('LevelScene', { level: run.entryLevel })
  }
}
