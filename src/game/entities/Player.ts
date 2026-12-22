import { useSettingsStore } from '../../store/settingsStore'
import Phaser from 'phaser'
import * as hatState from '../abilities/hatState'
import { getAbility } from '../abilities/registry'
import { newRuntime } from '../abilities/types'
import type { Ability, AbilityHost, AbilityId, ProjectileSpec } from '../abilities/types'
import { ACTIONS } from '../art/animations'
import type { ActionName } from '../art/animations'
import type { PaletteId } from '../art/palettes'
import { PenguinRig } from '../art/PenguinRig'
import { DEFAULT_HAT } from '../art/penguinParts'
import { sfx } from '../systems/audio'
import type { SfxName } from '../systems/sounds'
import { burst, dust, shockRing, transformFx } from '../systems/fx'
import { CHARACTERS } from './characters'
import type { Character } from './characters'
import type { CharacterId } from '../../store/progressLogic'
import type { GameInput } from '../systems/input'
import { Lasso } from '../systems/lasso'
import { vineAt } from '../systems/forest'
import { ringInReach, startSwing, stepSwing, swingPosition, swingVelocity } from '../systems/swing'
import type { Swing, SwingParams } from '../systems/swing'
import { approach, overlaps, pointInRects } from './playerLogic'
import type { Geometry, Rect } from './playerLogic'
import { tuning } from './playerTuning'
import { PlayerProjectile } from './PlayerProjectile'
import { StarBullet } from './StarBullet'
import { NO_LINK } from './targets'
import type { Grabbable, HitTarget, PlayerLink } from './targets'

export type PlayerState =
  'idle' | 'walk' | 'run' | 'jump' | 'fall' | 'flap' | 'crouch' | 'slide' | 'swim' | 'hurt'

export const BODY_W = 18
export const BODY_H = 30
export const CROUCH_H = 18
const RIG_SCALE = 0.75
/** 跑步時每隔幾秒揚起一團煙塵 */
const RUN_DUST_INTERVAL = 0.16
/** 影子衝刺每隔幾秒留下一個殘影 */
const GHOST_INTERVAL = 0.045

/**
 * 玩家：Arcade 碰撞盒（Zone）+ PenguinRig 外觀。重力由自己施加（才能在水中、受傷時改變）。
 * Zone 以「站立」尺寸建立、腳底固定；蹲下/滑行只縮短碰撞盒高度（offset.y 補回）。
 */
export class Player implements AbilityHost {
  readonly scene: Phaser.Scene
  readonly zone: Phaser.GameObjects.Zone
  readonly rig: PenguinRig
  readonly character: Character
  readonly palette: PaletteId
  /** 事件：hatLost({abilityId,x,y,facing,kept})（kept = 自己丟的）、abilityChanged(id|null)、hatState(state) */
  readonly events = new Phaser.Events.EventEmitter()
  state: PlayerState = 'idle'
  facing: 1 | -1 = 1
  onIce = false
  hat: hatState.HatState = hatState.HAT_NONE

  private input: GameInput
  private link: PlayerLink
  private lasso = new Lasso<Grabbable>()
  /** 掛在勾環上盪的時候（W2）；null = 沒在盪 */
  private swing: Swing | null = null
  private swingTime = 0
  /** 抓著藤蔓爬的時候（W3）；vineCooldown = 放手後這段時間內不會再抓 */
  private climbing = false
  private vineCooldown = 0
  private rope: Phaser.GameObjects.Graphics
  private abilityRt = newRuntime()
  /** 動作動畫覆蓋（套索、吸收、歡呼…）：依序播放，第一個是目前的 */
  private overrides: { name: ActionName; left: number }[] = []
  private dashTime = 0
  /** 這一幀的垂直速度上限（limitVy；用掉後在 finish() 清掉） */
  private vyLimit = Infinity
  private shieldOn = false
  private shieldView: Phaser.GameObjects.Graphics
  private dashVx = 0
  private geo: Geometry
  private body: Phaser.Physics.Arcade.Body
  private coyote = 0
  private buffer = 0
  private runTime = 0
  private lastDir = 0
  private flapsLeft = 0
  private flapAnim = 0
  private hurtTime = 0
  private dropTimer = 0
  private jumping = false
  private sliding = false
  /** 影子衝刺：剩餘時間、冷卻、下一個殘影 */
  private shadowLeft = 0
  private shadowCooldown = 0
  private ghostTimer = 0
  private crouched = false
  private wasOnFloor = false
  private onOneWayOnly = false
  private dead = false
  /** 技能鍵緩衝：冷卻快結束、動作快做完時按下也會接著發動 */
  private actionBuffer = 0
  /** 動畫要從頭播（連續使用同一招時） */
  private restartAnim = false
  /** 身體的伸縮彈性：正 = 拉長（起跳）、負 = 壓扁（落地），會彈回 0 */
  private stretch = 0
  private stretchV = 0
  private spinTime = 0
  private dustTimer = 0
  private fallSpeed = 0

  constructor(
    scene: Phaser.Scene,
    x: number,
    feetY: number,
    input: GameInput,
    geo: Geometry,
    character: CharacterId = 'blue',
    link: PlayerLink = NO_LINK,
  ) {
    this.scene = scene
    this.input = input
    this.geo = geo
    this.link = link
    this.character = CHARACTERS[character]
    this.palette = this.character.palette
    this.zone = scene.add.zone(x, feetY - BODY_H / 2, BODY_W, BODY_H)
    scene.physics.add.existing(this.zone)
    this.body = this.zone.body as Phaser.Physics.Arcade.Body
    this.body.setAllowGravity(false)
    this.body.setCollideWorldBounds(true)
    this.rig = new PenguinRig(scene, x, feetY, this.palette).setScale(RIG_SCALE).setDepth(5)
    this.rope = scene.add.graphics().setDepth(6)
    this.shieldView = scene.add.graphics().setDepth(6)
    this.syncRig()
  }

  // ───────────── AbilityHost ─────────────

  get x() {
    return this.body.center.x
  }

  get y() {
    return this.body.center.y
  }

  targets(): HitTarget[] {
    return this.link.targets()
  }

  dash(vx: number, seconds: number) {
    this.dashVx = vx
    this.dashTime = seconds
    this.sliding = false
    this.jumping = false
  }

  limitVy(maxVy: number) {
    this.vyLimit = Math.min(this.vyLimit, maxVy)
  }

  raiseShield() {
    this.shieldOn = true
  }

  /** 被風、水流帶著走：位移 (dx, dy)，外觀同步。 */
  nudge(dx: number, dy = 0) {
    // 只改 body：幀末 postUpdate 會把 body 這一幀的位移加到 zone，兩邊都改就會推成兩倍
    this.body.position.x += dx
    this.body.position.y += dy
    this.body.updateCenter()
    this.syncRig()
  }

  /** 雙人模式：被畫面邊緣擋住，中心退回 x 並停下。 */
  stopAt(x: number) {
    this.nudge(x - this.x)
    this.body.velocity.x = 0
  }

  /** 碰撞盒的範圍。 */
  bounds(): Rect {
    const b = this.body
    return { x: b.position.x, y: b.position.y, w: b.width, h: b.height }
  }

  /** 蹲著或滑行中（頭上可能沒有站立的空間）。 */
  get isCrouched() {
    return this.crouched
  }

  /** 正掛在勾環上盪嗎？ */
  get swinging() {
    return this.swing !== null
  }

  /** 影子衝刺中不會受傷。 */
  get invincible() {
    return this.sliding && this.character.special === 'shadowDash'
  }

  /** 雨傘舉著嗎？（落石、從上方來的彈會被擋住） */
  get shielded() {
    return this.shieldOn
  }

  launch(spec: ProjectileSpec) {
    new PlayerProjectile(this.scene, spec, this.link, this.geo.solids)
  }

  /** 開發 / 測試用：直接換上某個能力（null = 拿掉）。 */
  giveAbility(id: AbilityId | null) {
    if (this.dead) return
    this.setHat(id && getAbility(id) ? { kind: 'ability', abilityId: id } : hatState.HAT_NONE)
  }

  /** 能力帽被搶走（最終 BOSS 的觸手）：換回牛仔帽，回傳被搶的能力；本來就沒有回 null。 */
  stealAbility(): AbilityId | null {
    if (this.dead || this.hat.kind !== 'ability') return null
    const { abilityId } = this.hat
    this.cancelActions()
    this.setHat(hatState.HAT_NONE)
    return abilityId
  }

  get ability(): Ability | null {
    return this.hat.kind === 'ability' ? getAbility(this.hat.abilityId) : null
  }

  /** 撿回彈飛的能力帽；帽子鼓鼓時撿不了（回傳 false）。cheer = false 時不播歡呼（過門帶著能力進場用）。 */
  collectHat(abilityId: AbilityId, cheer = true): boolean {
    if (this.hat.kind === 'full' || !getAbility(abilityId)) return false
    this.setHat(hatState.recover(this.hat, abilityId))
    if (cheer) this.queueAnim('cheer', 0.7)
    return true
  }

  /** 穿越單向平台期間回傳 true（給 collider 的 processCallback 用）。 */
  get dropping() {
    return this.dropTimer > 0
  }

  get feetY() {
    return this.body.bottom
  }

  get velocity() {
    return this.body.velocity
  }

  /** 踩著地面；在水裡也算（能力在水中照地面的規則用）。 */
  get isOnFloor() {
    return this.state === 'swim' || this.grounded
  }

  private get grounded() {
    return this.body.blocked.down || this.body.touching.down
  }

  /** 死亡：停住、關掉碰撞（敵人不再碰到）、播 dead 動畫；respawn() 才會復活。 */
  die() {
    if (this.dead) return
    this.cancelActions()
    this.setHat(hatState.HAT_NONE)
    this.shieldOn = false
    this.dead = true
    this.state = 'hurt'
    this.body.setVelocity(0, 0)
    this.body.enable = false
    this.rig.play('dead')
    sfx('death')
  }

  /** 通關：停住、關掉碰撞，播 victory；respawn() 才會恢復。 */
  celebrate() {
    if (this.dead) return
    this.cancelActions()
    this.dead = true
    this.state = 'idle'
    this.body.setVelocity(0, 0)
    this.body.enable = false
    this.rig.play('victory')
  }

  respawn(x: number, feetY: number) {
    this.setHat(hatState.HAT_NONE)
    this.warp(x, feetY)
  }

  /** 雙人模式：變成泡泡時先停住、關掉碰撞（帽子留著）；warp() 才會恢復。 */
  park() {
    this.cancelActions()
    this.shieldOn = false
    this.drawShield()
    this.dead = true
    this.body.setVelocity(0, 0)
    this.body.enable = false
  }

  /** 移到 (x, 腳底 feetY) 並恢復行動，帽子留著。 */
  warp(x: number, feetY: number) {
    this.dead = false
    this.body.enable = true
    this.cancelActions()
    this.setCrouched(false)
    this.body.reset(x, feetY - BODY_H / 2)
    this.state = 'idle'
    this.sliding = false
    this.jumping = false
    this.hurtTime = 0
    this.flapAnim = 0
    this.coyote = 0
    this.buffer = 0
    this.actionBuffer = 0
    this.stretch = 0
    this.stretchV = 0
    this.shadowCooldown = 0
    this.runTime = 0
    this.flapsLeft = this.flapCap
    this.facing = 1
    this.rig.play('idle')
    this.syncRig()
  }

  /** 受傷：進入硬直並擊退（knockDir = 被推的方向，+1 往右）。 */
  hurt(knockDir: 1 | -1) {
    if (this.state === 'hurt') return
    this.cancelActions()
    // 能力帽彈飛：先記下位置再換回牛仔帽
    const { state, lost } = hatState.hurt(this.hat)
    if (lost) this.loseHat(lost, false)
    this.setHat(state)
    this.sliding = false
    if (this.crouched && this.canStand()) this.setCrouched(false)
    this.state = 'hurt'
    this.hurtTime = tuning.hurtTime
    this.body.velocity.x = knockDir * tuning.knockbackX
    this.body.velocity.y = -tuning.knockbackY
    this.jumping = false
    this.play('hurt')
    sfx('hurt')
  }

  update(delta: number) {
    if (this.dead) return
    const dt = Math.min(delta, 50) / 1000
    const t = tuning
    const b = this.body
    const inp = this.input
    const dir = (inp.isDown('right') ? 1 : 0) - (inp.isDown('left') ? 1 : 0)
    let onFloor = this.grounded
    const inWater = pointInRects(b.center.x, b.center.y, this.geo.water)
    this.shieldOn = false

    this.probeGround(onFloor)
    const head = this.overrides[0]
    if (head && (head.left -= dt) <= 0) this.overrides.shift()
    this.actionBuffer = inp.justPressed('action')
      ? t.actionBuffer
      : Math.max(0, this.actionBuffer - dt)
    this.updateBounce(dt, onFloor)

    // ───────── 受傷硬直 ─────────
    if (this.state === 'hurt') {
      this.hurtTime -= dt
      b.velocity.x = approach(b.velocity.x, 0, t.airDecel * dt)
      b.velocity.y = Math.min(b.velocity.y + t.gravity * dt, t.maxFall)
      if (this.hurtTime <= 0) this.state = onFloor ? 'idle' : 'fall'
      this.finish(onFloor)
      return
    }

    // ───────── 游泳 ─────────
    if (inWater) {
      this.swing = null
      this.climbing = false
      this.dashTime = 0
      this.updateSwim(dt, dir)
      this.updateActions(dt)
      this.finish(false)
      return
    }
    if (this.state === 'swim') {
      // 出水：往上游的話跳出水面
      if (b.velocity.y < 0) b.velocity.y = Math.min(b.velocity.y, -t.swimExitHop)
      this.coyote = t.coyoteTime
      this.state = 'fall'
    }

    // ───────── 盪勾環 ─────────
    if (this.swing) {
      this.updateSwing(dt, dir)
      return
    }

    // ───────── 爬藤蔓 ─────────
    this.vineCooldown = Math.max(0, this.vineCooldown - dt)
    if (this.climbing || (this.vineCooldown <= 0 && inp.isDown('up') && this.canGrabVine())) {
      if (this.updateClimb(dir)) return
    }

    // ───────── 計時器 ─────────
    this.coyote = onFloor ? t.coyoteTime : Math.max(0, this.coyote - dt)
    this.buffer = inp.justPressed('jump') ? t.jumpBuffer : Math.max(0, this.buffer - dt)
    this.dropTimer = Math.max(0, this.dropTimer - dt)
    this.flapAnim = Math.max(0, this.flapAnim - dt)
    this.shadowCooldown = Math.max(0, this.shadowCooldown - dt)
    if (onFloor) this.flapsLeft = this.flapCap

    // ───────── 套索 / 帽子 / 能力 ─────────
    this.updateActions(dt)
    if (this.dashTime > 0) {
      this.dashTime -= dt
      b.velocity.x = this.dashVx
      b.velocity.y = 0
      if (this.dashTime <= 0) b.velocity.x = this.dashVx * 0.65
      this.state = 'fall'
      this.finish(false)
      return
    }
    const canDuck = this.hat.kind !== 'full' // 帽子鼓鼓時不能蹲 / 滑行（↓ 是吸收）

    // 下坡貼地：剛離開地面、沒有向上速度時，把腳吸回 snapDown 內的地面
    if (this.wasOnFloor && !onFloor && b.velocity.y >= 0 && !this.jumping && this.snapDown()) {
      onFloor = true
      this.probeGround(true)
      this.coyote = t.coyoteTime
    }

    // ───────── 滑行 / 影子衝刺 / 蹲下 ─────────
    const shadow = this.character.special === 'shadowDash'
    if (
      onFloor &&
      canDuck &&
      inp.justPressed('down') &&
      !this.sliding &&
      !(shadow && this.shadowCooldown > 0) &&
      Math.abs(b.velocity.x) >= t.slideMinSpeed * this.character.speedMul
    ) {
      this.sliding = true
      this.facing = b.velocity.x > 0 ? 1 : -1
      sfx('slide')
      if (shadow) {
        this.shadowLeft = t.shadowDashTime
        this.shadowCooldown = t.shadowDashCooldown
        this.ghostTimer = 0
      }
      const speed = shadow ? t.shadowDashSpeed : t.slideSpeed
      b.velocity.x = this.facing * speed * (this.onIce ? t.iceSlideBoost : 1)
      this.setCrouched(true)
    }
    if (this.sliding && shadow) {
      this.shadowLeft -= dt
      b.velocity.x = this.facing * t.shadowDashSpeed
      if ((this.ghostTimer -= dt) <= 0) {
        this.ghostTimer = GHOST_INTERVAL
        this.leaveGhost()
      }
      if (!onFloor || this.shadowLeft <= 0) {
        this.sliding = false
        b.velocity.x = this.facing * t.walkSpeed * this.character.speedMul
      }
    } else if (this.sliding) {
      b.velocity.x = approach(b.velocity.x, 0, (this.onIce ? t.iceSlideDecel : t.slideDecel) * dt)
      if (!onFloor || Math.abs(b.velocity.x) < t.slideEndSpeed) this.sliding = false
    }

    const wantCrouch = onFloor && canDuck && inp.isDown('down') && !this.sliding
    if (wantCrouch) this.setCrouched(true)
    else if (!this.sliding && this.crouched && this.canStand()) this.setCrouched(false)

    // ───────── 水平移動 ─────────
    if (!this.sliding) {
      if (dir !== 0 && !this.crouched && !this.lasso.active) this.facing = dir as 1 | -1
      // 換方向不歸零：跑步中轉身還是跑，不會突然變慢
      if (dir === 0) this.runTime = 0
      else this.runTime += dt

      const full = this.hat.kind === 'full' ? t.hatFullSpeedMul : 1
      const base = this.runTime >= t.runAfter ? t.runSpeed : t.walkSpeed
      const maxV = base * full * this.character.speedMul
      const accel = onFloor ? (this.onIce ? t.iceAccel : t.groundAccel) : t.airAccel
      const decel = onFloor ? (this.onIce ? t.iceDecel : t.groundDecel) : t.airDecel
      const vx = b.velocity.x
      if (this.crouched || dir === 0) {
        b.velocity.x = approach(vx, 0, decel * dt)
      } else {
        const braking = Math.sign(vx) === -dir
        const brake = onFloor && !this.onIce ? t.turnDecel : Math.max(accel, decel)
        b.velocity.x = approach(vx, dir * maxV, (braking ? brake : accel) * dt)
        if (dir !== this.lastDir && onFloor && Math.abs(vx) > t.walkSpeed)
          dust(this.scene, this.x, b.bottom, dir === 1 ? -1 : 1, 11) // 急轉身揚起煙塵
      }
    }
    this.lastDir = dir

    // ───────── 跳躍 / 穿平台 / 拍翅 ─────────
    let jumpedNow = false
    if (this.buffer > 0 && this.coyote > 0) {
      if (this.onOneWayOnly && inp.isDown('down') && inp.justPressed('jump')) {
        this.dropTimer = t.dropTime
        this.buffer = 0
        this.coyote = 0
      } else if (!this.crouched || this.canStand()) {
        this.setCrouched(false)
        this.sliding = false
        b.velocity.y = -t.jumpVelocity
        this.jumping = true
        this.buffer = 0
        this.coyote = 0
        jumpedNow = true
        sfx('jump')
        this.stretchV = 3.2
        dust(this.scene, this.x, b.bottom, 0, 8)
      }
    } else if (inp.justPressed('jump') && !onFloor && this.flapsLeft > 0) {
      b.velocity.y = -t.flapVelocity
      this.flapsLeft--
      sfx('flap')
      this.flapAnim = t.flapAnimTime
      this.jumping = false
      this.stretchV = 2
      dust(this.scene, this.x, b.bottom + 2, 0, 7)
    }

    if (this.jumping) {
      if (b.velocity.y >= 0) this.jumping = false
      else if (!inp.isDown('jump')) {
        b.velocity.y *= t.jumpCut
        this.jumping = false
      }
    }

    const gravity = t.gravity * (b.velocity.y > 0 ? t.fallGravityMul : 1)
    b.velocity.y = Math.min(b.velocity.y + gravity * dt, t.maxFall, this.vyLimit)

    // ───────── 狀態與動畫 ─────────
    const airborne = !onFloor || jumpedNow
    if (this.sliding) this.state = 'slide'
    else if (this.flapAnim > 0 && airborne) this.state = 'flap'
    else if (airborne) this.state = b.velocity.y < 0 ? 'jump' : 'fall'
    else if (this.crouched) this.state = 'crouch'
    else if (Math.abs(b.velocity.x) > 8 || dir !== 0) {
      this.state =
        this.runTime >= t.runAfter &&
        Math.abs(b.velocity.x) > t.walkSpeed * this.character.speedMul * 1.05
          ? 'run'
          : 'walk'
    } else this.state = 'idle'

    this.finish(onFloor)
  }

  // ───────────── 內部 ─────────────

  private updateSwim(dt: number, dir: number) {
    const t = tuning
    const b = this.body
    const inp = this.input
    if (this.sliding) this.sliding = false
    if (this.crouched && this.canStand()) this.setCrouched(false)
    this.state = 'swim'
    this.flapsLeft = this.flapCap
    this.jumping = false
    this.buffer = 0
    this.dropTimer = 0

    if (dir !== 0 && !this.lasso.active) this.facing = dir as 1 | -1
    b.velocity.x = approach(
      b.velocity.x,
      dir * t.swimSpeed * this.character.speedMul,
      t.swimAccel * dt,
    )
    const up = inp.isDown('up') || inp.isDown('jump')
    const targetY = up ? -t.swimUp : inp.isDown('down') ? t.swimDown : t.swimSink
    b.velocity.y = approach(b.velocity.y, targetY, t.swimAccel * dt)
  }

  /** 結尾共同處理：播動畫、同步外觀、記錄這幀是否在地面。 */
  private finish(onFloor: boolean) {
    this.wasOnFloor = onFloor
    this.vyLimit = Infinity
    const override = this.state === 'hurt' ? undefined : this.overrides[0]
    if (override) this.play(override.name)
    else this.play(this.state === 'idle' && this.hat.kind === 'full' ? 'hatFull' : this.state)
    this.syncRig()
    this.drawRope()
    this.drawShield()
  }

  // ───────────── 套索 / 帽子 / 能力 ─────────────

  /** 拍翅次數上限：帽子鼓鼓時變少。 */
  private get flapCap() {
    const max = Math.round(tuning.flapMax) + this.character.flapDelta
    return this.hat.kind === 'full' ? Math.min(max, Math.round(tuning.hatFullFlapMax)) : max
  }

  private queueAnim(name: ActionName, seconds: number) {
    this.overrides.push({ name, left: seconds })
  }

  /** 出招：立刻換成這個動作、從頭播（不排在前一招後面，連按才跟得上）。 */
  private startAnim(name: ActionName, seconds: number) {
    this.overrides = [{ name, left: seconds }]
    this.restartAnim = true
  }

  /** 起跳拉長、落地壓扁、跑步煙塵。 */
  private updateBounce(dt: number, onFloor: boolean) {
    const landed = onFloor && !this.wasOnFloor && this.fallSpeed > 120
    if (landed) {
      sfx('land')
      this.stretchV = -this.fallSpeed / 90
      dust(this.scene, this.x, this.body.bottom, 0, 7 + this.fallSpeed / 60)
    }
    this.fallSpeed = onFloor ? 0 : this.body.velocity.y
    // 阻尼彈簧
    this.stretchV += (-this.stretch * 420 - this.stretchV * 24) * dt
    this.stretch += this.stretchV * dt

    this.spinTime = this.overrides[0]?.name === 'spin' ? this.spinTime + dt : 0
    this.dustTimer -= dt
    const fast =
      onFloor && Math.abs(this.body.velocity.x) > tuning.walkSpeed * this.character.speedMul * 1.05
    if (fast && this.dustTimer <= 0) {
      this.dustTimer = this.sliding ? RUN_DUST_INTERVAL / 2 : RUN_DUST_INTERVAL
      dust(this.scene, this.x, this.body.bottom, this.body.velocity.x > 0 ? -1 : 1)
    }
  }

  /** 影子衝刺的殘影：同一個姿勢的半透明分身，很快淡掉。 */
  private leaveGhost() {
    if (useSettingsStore.getState().lowFx) return
    const ghost = new PenguinRig(this.scene, this.rig.x, this.rig.y, this.palette)
    ghost.setFacing(this.facing > 0 ? 'right' : 'left').play('slide')
    ghost.speed = 0
    ghost.setScale(RIG_SCALE).setDepth(4).setAlpha(0.45)
    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      duration: 220,
      onComplete: () => ghost.destroy(),
    })
  }

  /** 套索的出手點：胸口高度、面向方向一點點。 */
  private hand() {
    return { x: this.x + this.facing * 8, y: this.body.bottom - 20 }
  }

  /** 狀態轉換都走這裡：換帽子外觀、重設能力執行期狀態、發事件。 */
  private setHat(next: hatState.HatState) {
    const prevAbility = this.ability
    this.hat = next
    const ability = this.ability
    if (prevAbility !== ability) {
      if (prevAbility && this.abilityRt.holding) prevAbility.onRelease?.(this, this.abilityRt, true)
      this.abilityRt = newRuntime()
      this.rig.setHat(ability ? ability.hatKey : DEFAULT_HAT)
      this.events.emit('abilityChanged', ability?.id ?? null)
    }
    this.rig.setHatBulge(next.kind === 'full')
    this.events.emit('hatState', next)
  }

  /** 中斷進行中的套索 / 能力 / 衝刺 / 覆蓋動畫（受傷、爬藤蔓、重生）。 */
  private cancelActions() {
    this.swing = null
    this.climbing = false
    this.lasso.cancel()?.release()
    this.dashTime = 0
    this.overrides = []
    const ability = this.ability
    if (ability && this.abilityRt.holding) {
      this.abilityRt.holding = false
      ability.onRelease?.(this, this.abilityRt, true)
    }
    this.rope.clear()
  }

  private updateActions(dt: number) {
    const inp = this.input

    if (this.lasso.active) {
      this.stepLasso(dt)
      return
    }
    switch (this.hat.kind) {
      case 'none':
        if (this.actionBuffer > 0 && !this.sliding) {
          this.actionBuffer = 0
          this.throwLasso()
        }
        break
      case 'full':
        if (inp.justPressed('down')) this.swallow()
        else if (this.actionBuffer > 0) this.spit()
        break
      case 'ability':
        this.updateAbility(dt)
        if (inp.justPressed('drop')) this.discardHat()
        break
    }
  }

  private loseHat(abilityId: AbilityId, kept: boolean) {
    this.events.emit('hatLost', {
      abilityId,
      x: this.x,
      y: this.body.top,
      facing: this.facing,
      kept,
    })
  }

  /** C 丟帽：帽子往身後拋出去，留在地上。 */
  private discardHat() {
    const color = this.ability!.color
    const { state, lost } = hatState.discard(this.hat)
    this.loseHat(lost!, true)
    this.setHat(state)
    this.startAnim('throw', ACTIONS.throw.duration / 1000)
    sfx('lassoThrow')
    this.stretchV = 2
    const top = this.body.top
    shockRing(this.scene, this.x, top, 26, color)
    burst(this.scene, this.x, top, { count: 10, colors: [color, 0xffffff], star: true, spread: 34 })
  }

  private throwLasso() {
    const t = tuning
    const inWater = this.state === 'swim' // 水裡盪不起來
    const ring =
      !inWater &&
      ringInReach(
        this.link.rings(),
        this.hand(),
        this.facing,
        t.ringReachX,
        t.ringReachUp,
        t.ringReachDown,
      )
    if (ring) return this.grabRing(ring)
    this.lasso.start()
    sfx('lassoThrow')
    this.startAnim('lasso', 0.3)
  }

  private swingParams(): SwingParams {
    const t = tuning
    return {
      gravity: t.gravity,
      pump: t.swingPump,
      damping: t.swingDamping,
      maxAngle: t.swingMaxAngle,
      minLen: t.swingMinLen,
      maxLen: t.swingMaxLen,
    }
  }

  /** 套索甩上勾環：用目前的位置與速度當作鐘擺的起點。 */
  private grabRing(ring: { x: number; y: number }) {
    const b = this.body
    this.sliding = false
    this.jumping = false
    this.dashTime = 0
    if (this.crouched && this.canStand()) this.setCrouched(false)
    this.swing = startSwing(
      ring,
      { x: b.center.x, y: b.center.y },
      { x: b.velocity.x, y: b.velocity.y },
      this.swingParams(),
    )
    this.swingTime = 0
    sfx('lassoHit')
    this.startAnim('lasso', 0.3)
  }

  /** 盪的時候：← → 推擺，跳 / 套索鍵 / 撞到東西就鬆手飛出去。 */
  private updateSwing(dt: number, dir: number) {
    const swing = this.swing!
    const b = this.body
    const inp = this.input
    const release = inp.justPressed('jump') || inp.justPressed('action') || inp.justPressed('down')
    this.swingTime += dt
    // 腳踩著地面盪是正常的（只忽略下方）；撞牆 / 撞頭才鬆手，剛掛上的 0.15 秒先不算
    const bumped = this.swingTime > 0.15 && (b.blocked.left || b.blocked.right || b.blocked.up)
    if (release || bumped) {
      const v = swingVelocity(swing)
      this.swing = null
      if (inp.justPressed('jump')) sfx('jump')
      b.velocity.x = v.x
      b.velocity.y = v.y - (inp.justPressed('jump') ? tuning.swingReleaseHop : 0)
      this.flapsLeft = this.flapCap
      this.coyote = 0
      this.state = 'jump'
      this.finish(false)
      return
    }
    stepSwing(swing, dt, dir, this.swingParams())
    if (dir !== 0) this.facing = dir as 1 | -1
    // 朝圓弧上的目標位置前進（碰撞由 Arcade 處理，撞到就會鬆手）
    const target = swingPosition(swing)
    b.velocity.x = (target.x - b.center.x) / dt
    b.velocity.y = (target.y - b.center.y) / dt
    this.state = 'jump'
    this.finish(false)
  }

  /** 套索甩出去、衝刺中不能抓藤蔓。 */
  private canGrabVine() {
    return !this.lasso.active && this.dashTime <= 0
  }

  /**
   * 爬藤蔓：↑ ↓ 上下爬、← → 走開、跳 = 往旁邊或往上跳開；爬到頂端會自己翻上去。
   * 回傳 false 代表這一幀沒有（或不再）抓著藤蔓，照一般流程處理。
   */
  private updateClimb(dir: number): boolean {
    const t = tuning
    const b = this.body
    const inp = this.input
    const vine = vineAt(this.link.vines(), b.center.x, b.center.y)
    if (!vine) {
      this.climbing = false
      return false
    }
    if (!this.climbing) {
      this.cancelActions()
      this.sliding = false
      this.jumping = false
      if (this.crouched && this.canStand()) this.setCrouched(false)
      this.climbing = true
    }
    const leave = (vx: number, vy: number) => {
      this.climbing = false
      this.vineCooldown = 0.25
      b.velocity.x = vx
      b.velocity.y = vy
      this.flapsLeft = this.flapCap
      this.coyote = 0
      this.state = vy < 0 ? 'jump' : 'fall'
      this.finish(false)
      return true
    }
    const up = inp.isDown('up')
    const down = inp.isDown('down')
    if (inp.justPressed('jump')) {
      sfx('jump')
      return leave(dir * t.walkSpeed, -t.jumpVelocity * 0.85)
    }
    if (dir !== 0 && !up && !down) return leave(dir * t.walkSpeed * 0.6, 0) // 只按 ← → = 走開
    if (down && b.blocked.down) {
      this.climbing = false
      this.vineCooldown = 0.25
      return false
    }
    if (up && b.center.y < vine.y + 6) return leave(0, -t.jumpVelocity * t.climbHop) // 爬到頂：翻上去

    const vy = ((down ? 1 : 0) - (up ? 1 : 0)) * t.climbSpeed
    // 身體比一格寬：藤蔓貼著實心台時往空的那邊讓 2px，不然頭會卡在台子底下
    const mid = vine.x + vine.w / 2
    const fits = (x: number) =>
      !this.hitsSolid({ x: x - BODY_W / 2, y: b.position.y - 6, w: BODY_W, h: b.height + 6 })
    const x = [mid, mid - 2, mid + 2].find(fits) ?? mid
    b.velocity.x = Math.max(-120, Math.min(120, (x - b.center.x) * 14))
    b.velocity.y = vy
    this.flapsLeft = this.flapCap
    this.state = vy !== 0 ? 'flap' : 'idle'
    this.finish(false)
    return true
  }

  private stepLasso(dt: number) {
    const t = tuning
    const lasso = this.lasso
    const target = lasso.target
    const wasOut = lasso.phase === 'out'
    if (target && !target.alive) lasso.retract()

    const reached = lasso.len
    const { caught } = lasso.update(
      dt,
      {
        range: t.lassoRange * this.character.lassoRangeMul,
        outSpeed: t.lassoOutSpeed,
        pullSpeed: t.lassoPullSpeed * this.character.lassoReturnMul,
        backSpeed: t.lassoBackSpeed * this.character.lassoReturnMul,
      },
      (len) => this.probeGrab(reached, len),
      (len) => {
        const tip = this.tip(len)
        return pointInRects(tip.x, tip.y, this.geo.solids)
      },
    )
    if (wasOut && lasso.phase !== 'pull') this.whip(reached, lasso.len)
    if (wasOut && lasso.phase === 'pull') sfx('lassoHit')
    else if (wasOut && lasso.phase === 'back') sfx('lassoBack')
    if (lasso.target) {
      const tip = this.tip(lasso.len)
      lasso.target.hold(tip.x, tip.y)
    }
    if (caught) {
      caught.consume()
      sfx('hatIn')
      this.actionBuffer = 0 // 拉回途中連按的 X 不要馬上把它吐掉
      this.stretchV = -2.5
      burst(this.scene, this.x, this.body.top - 4, {
        count: 8,
        colors: [0xffd96b, 0xffffff],
        star: true,
      })
      this.setHat(hatState.grab(this.hat, caught.abilityId ?? null))
    }
  }

  private tip(len: number) {
    const hand = this.hand()
    return { x: hand.x + this.facing * len, y: hand.y }
  }

  /** 套索抽到抓不動的（BOSS、帶刺的怪）：扣一點血，繩子收回。 */
  private whip(from: number, to: number) {
    const box = this.sweep(from, to)
    const foe = this.link
      .grabbables()
      .find((g) => g.alive && g.lassoDamage && overlaps(box, g.bounds()))
    if (!foe) return
    foe.damage(foe.lassoDamage!, this.facing)
    this.lasso.retract()
  }

  /** 繩圈這一幀從 from 掃到 to 的範圍（甩得快也不會跳過中間的敵人）。 */
  private sweep(from: number, to: number): Rect {
    const a = this.tip(from)
    const b = this.tip(to)
    return {
      x: Math.min(a.x, b.x) - 8,
      y: a.y - 16,
      w: Math.abs(b.x - a.x) + 16,
      h: 32,
    }
  }

  private probeGrab(from: number, to: number): Grabbable | null {
    const box = this.sweep(from, to)
    return (
      this.link.grabbables().find((g) => g.alive && g.grabbable && overlaps(box, g.bounds())) ??
      null
    )
  }

  /** ↓ 吸收：帶能力就換帽子並歡呼，沒有能力就只是吃掉。 */
  private swallow() {
    const { state, gained } = hatState.swallow(this.hat)
    this.setHat(state)
    this.startAnim('swallow', 0.5)
    sfx('swallow')
    if (gained) {
      this.queueAnim('cheer', 0.9)
      this.transform()
    }
  }

  /** 變身演出：特效 + 身體彈一下 + 閃一下能力的顏色（「減少閃爍」時不閃）。 */
  private transform() {
    const { color } = this.ability!
    transformFx(this.scene, this.x, this.y, color)
    this.stretchV = 4
    if (useSettingsStore.getState().reduceFlash) return
    this.rig.setTint(0xffffff, true)
    this.scene.time.delayedCall(90, () => this.rig.setTint(color, true))
    this.scene.time.delayedCall(180, () => this.rig.setTint(0xffffff))
  }

  /** X 吐星星。 */
  private spit() {
    const { state } = hatState.spit(this.hat)
    this.actionBuffer = 0
    this.setHat(state)
    this.startAnim('spit', 0.38)
    sfx('spit')
    this.stretchV = 2
    const hand = this.hand()
    new StarBullet(
      this.scene,
      hand.x + this.facing * 8,
      hand.y,
      this.facing,
      this.link,
      this.geo.solids,
    )
  }

  private updateAbility(dt: number) {
    const ability = this.ability
    if (!ability) return
    const rt = this.abilityRt
    const inp = this.input
    rt.cooldownLeft = Math.max(0, rt.cooldownLeft - dt)

    if (!rt.holding && this.actionBuffer > 0 && rt.cooldownLeft <= 0) {
      this.actionBuffer = 0
      rt.holding = true
      rt.holdTime = 0
      const anim = ability.anim ?? (ability.holdAnim ? null : 'lasso')
      if (anim) this.startAnim(anim, ACTIONS[anim].duration / 1000)
      ability.onActivate?.(this, rt)
      if (!ability.releaseSfx) sfx(ability.id as SfxName)
    }
    if (rt.holding) {
      if (inp.isDown('action')) {
        rt.holdTime += dt
        if (ability.holdAnim) this.overrides = [{ name: ability.holdAnim, left: 0.1 }]
        ability.onHold?.(this, rt, dt)
        if (ability.loopSfx && !rt.data.dashed) sfx(ability.id as SfxName)
      } else {
        rt.holding = false
        ability.onRelease?.(this, rt, false)
        if (ability.releaseSfx) sfx(ability.id as SfxName)
        rt.cooldownLeft = ability.cooldown
      }
    }
    ability.update?.(this, rt, dt)
  }

  /** 舉傘：頭上一把紅色小傘。 */
  private drawShield() {
    const g = this.shieldView
    g.clear()
    if (!this.shieldOn) return
    const x = this.x
    const y = this.body.top - 8
    g.fillStyle(0xe2574c, 1)
    g.lineStyle(2, 0x3a2a20)
    g.beginPath()
    g.arc(x, y, 20, Math.PI, 0, false)
    g.closePath()
    g.fillPath()
    g.strokePath()
    g.lineBetween(x, y, x, y + 8)
  }

  private drawRope() {
    const g = this.rope
    g.clear()
    if (this.swing) {
      const hand = this.hand()
      g.lineStyle(2, 0xc98a55)
      g.lineBetween(hand.x, hand.y, this.swing.anchor.x, this.swing.anchor.y)
      return
    }
    if (!this.lasso.active) return
    const hand = this.hand()
    const tip = this.tip(this.lasso.len)
    // 甩出去時繩子帶一點波浪，拉直後變平
    const wave = this.lasso.phase === 'out' ? 5 : 2
    const pts = Array.from({ length: 13 }, (_, i) => {
      const s = i / 12
      return {
        x: hand.x + (tip.x - this.facing * 9 - hand.x) * s,
        y: hand.y + Math.sin(s * Math.PI * 3) * wave * (1 - s),
      }
    })
    g.lineStyle(4, 0x4a2c1c)
    g.strokePoints(pts)
    g.lineStyle(2, 0xe8b06a)
    g.strokePoints(pts)
    // 繩圈：深色描邊 + 亮色繩子
    g.lineStyle(4.5, 0x4a2c1c)
    g.strokeEllipse(tip.x, tip.y, 18, 26)
    g.lineStyle(2.4, 0xe8b06a)
    g.strokeEllipse(tip.x, tip.y, 18, 26)
  }

  private play(action: ActionName) {
    if (this.rig.currentAction !== action || this.restartAnim) this.rig.play(action)
    this.restartAnim = false
  }

  private syncRig() {
    const b = this.body
    this.rig.setPosition(b.position.x + b.halfWidth, b.position.y + b.height)
    this.rig.setFacing(this.facing > 0 ? 'right' : 'left')
    const s = Phaser.Math.Clamp(this.stretch, -0.28, 0.28)
    const turn = this.spinTime > 0 ? Math.cos(this.spinTime * 22) : 1 // 旋風：整隻轉圈
    this.rig.setScale(RIG_SCALE * (1 - s * 0.8) * turn, RIG_SCALE * (1 + s))
  }

  /** 偵測腳下是什麼：冰面、只有單向平台。 */
  private probeGround(onFloor: boolean) {
    this.onIce = false
    this.onOneWayOnly = false
    if (!onFloor) return
    const b = this.body
    const probe: Rect = { x: b.position.x + 1, y: b.bottom, w: b.width - 2, h: 2 }
    let solid = false
    for (const s of this.geo.solids) {
      if (!overlaps(probe, s)) continue
      solid = true
      if (s.surface === 'ice') this.onIce = true
    }
    if (!solid) this.onOneWayOnly = this.geo.oneWays.some((o) => overlaps(probe, o))
  }

  private hitsSolid(r: Rect) {
    return this.geo.solids.some((s) => overlaps(r, s))
  }

  /** 站起來的空間夠不夠（頭上沒有東西）。 */
  private canStand() {
    const b = this.body
    return !this.hitsSolid({ x: b.position.x, y: b.bottom - BODY_H, w: b.width, h: BODY_H })
  }

  private setCrouched(on: boolean) {
    if (on === this.crouched) return
    const b = this.body
    const h = on ? CROUCH_H : BODY_H
    this.crouched = on
    b.setSize(BODY_W, h, false)
    b.setOffset(0, BODY_H - h)
    // zone 不動、腳底不動：由 zone 重新推導碰撞盒位置，並讓 prev/prevFrame 跟上，避免 postUpdate 當成位移
    b.updateFromGameObject()
    b.prev.y = b.position.y
    b.prevFrame.y = b.position.y
  }

  /** 把腳吸回下方 snapDown 以內的地面；有吸到回傳 true。 */
  private snapDown() {
    const b = this.body
    const n = Math.round(tuning.snapDown)
    for (let d = 1; d <= n + 1; d++) {
      if (!this.hitsSolid({ x: b.position.x, y: b.position.y + d, w: b.width, h: b.height }))
        continue
      b.position.y += d - 1
      b.updateCenter()
      b.velocity.y = 0
      b.blocked.down = true
      return true
    }
    return false
  }
}
