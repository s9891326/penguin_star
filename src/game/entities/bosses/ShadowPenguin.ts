import type Phaser from 'phaser'
import type { ActionName } from '../../art/animations'
import { BOSS_TEX } from '../../art/bossArt'
import { ITEM_TEX } from '../../art/enemyArt'
import { PenguinRig } from '../../art/PenguinRig'
import { sfx } from '../../systems/audio'
import { burst } from '../../systems/fx'
import { Enemy } from '../enemies/Enemy'
import type { EnemyContext, EnemyDef } from '../enemies/Enemy'
import { EnemyProjectile } from '../enemies/EnemyProjectile'
import { approach } from '../playerLogic'
import { BossBase } from './BossBase'
import type { BossContext } from './BossBase'
import { AttackDeck, dartAngles, mirrored, SHADOW_MOVES, SHADOW_PHASES } from './bossLogic'
import type { Footprint, ShadowAttack } from './bossLogic'
import { SmallSnowball } from './SnowBear'

/** 碰撞盒和企鵝差不多；貼圖不會顯示（外觀是 PenguinRig），只是 Enemy 需要一張 */
const SHADOW: EnemyDef = {
  texture: BOSS_TEX.mistSpirit,
  w: 20,
  h: 32,
  hp: 999,
  speed: 0,
  grabbable: false,
  drop: 'star',
}
const CLONE: EnemyDef = { ...SHADOW, hp: 1, drop: 'fish' }
const DARK_STAR: EnemyDef = {
  texture: ITEM_TEX.star,
  w: 14,
  h: 14,
  hp: 1,
  speed: 50,
  grabbable: true,
  drop: 'star',
}

const MAX_HP = 34
const RIG_SCALE = 0.75
const TINT = 0x8a74e8
const WINDUP_TINT = 0xff8ad0
const STAR_TINT = 0x8a5ad8
const INTRO_TIME = 2.2
const QUICK_INTRO_TIME = 0.5
const WINDUP = { stars: 0.55, lasso: 0.7, dash: 0.7, slam: 0.6 }
const RECOVER = 0.6
const MAX_STARS = 3
const BOLT_SPEED = 110
const DASH_SPEED = 430
const WALL = 28 // 場地邊緣到身體中心
/** 重壓：起跳速度、重力 */
const SLAM_VELOCITY = 430
const SLAM_GRAVITY = 1000
const SHOCK = { radius: 7, color: 0x9a6ad8, stroke: 0x2b1c3f }
/** 影子套索：伸出去的長度與速度 */
const ROPE_RANGE = 190
const ROPE_SPEED = 420
const LOOP = 9
/** 分身比本體再慢多少秒；被打散後多久再出現 */
const CLONE_LAG = 0.7
const CLONE_RESPAWN = 9
const CLONE_FADE_IN = 0.8
/** 玩家腳印留多久（要比最長的延遲久） */
const HISTORY = 2.5
/** 腳印一幀跳這麼遠 = 換了一個玩家 */
const SWITCH_DIST = 60

/** 依移動量挑動作：在空中 / 走動 / 站著。 */
const moveAction = (dx: number, dy: number, grounded: boolean): ActionName =>
  grounded ? (Math.abs(dx) > 0.4 ? 'run' : 'idle') : dy < 0 ? 'jump' : 'fall'

function shadowRig(ctx: EnemyContext, x: number, feetY: number) {
  return new PenguinRig(ctx.scene, x, feetY).setTint(TINT).setScale(RIG_SCALE).setDepth(4)
}

class DarkStar extends SmallSnowball {
  constructor(ctx: EnemyContext, x: number, y: number) {
    super(ctx, x, y, DARK_STAR, [x - 400, x + 400])
    this.tint = STAR_TINT
  }
}

/** 分身：只會照著鏡像走，打一下就散。 */
class ShadowClone extends Enemy {
  private readonly rig: PenguinRig
  private age = 0

  constructor(ctx: EnemyContext, x: number, feetY: number) {
    super(ctx, x, feetY, CLONE, [x, x])
    this.body.setAllowGravity(false)
    this.sprite.setVisible(false)
    this.rig = shadowRig(ctx, x, feetY).setAlpha(0)
  }

  /** 剛出現、還沒成形時不傷人 */
  get harmful() {
    return this.alive && this.age >= CLONE_FADE_IN
  }

  protected behave() {}

  follow(dt: number, to: { x: number; feetY: number }, floorY: number) {
    this.age += dt
    const [dx, dy] = [to.x - this.rig.x, to.feetY - this.rig.y]
    this.place(to.x, to.feetY)
    this.rig.setPosition(to.x, to.feetY).setAlpha(0.55 * Math.min(1, this.age / CLONE_FADE_IN))
    if (Math.abs(dx) > 0.4) this.rig.setFacing(dx > 0 ? 'right' : 'left')
    const action = moveAction(dx, dy, Math.abs(dy) < 0.5 || to.feetY >= floorY - 1)
    if (this.rig.currentAction !== action) this.rig.play(action)
  }

  freeze() {
    this.damage(1, 1)
  }

  destroy() {
    if (this.alive) this.rig.destroy()
    super.destroy()
  }
}

const WINDUP_POSE: Record<ShadowAttack, ActionName> = {
  stars: 'hatFull',
  lasso: 'aim',
  dash: 'crouch',
  slam: 'crouch',
}

type State = 'intro' | 'mirror' | 'windup' | 'rope' | 'dash' | 'slam' | 'recover'

/**
 * 暗影藍企鵝（W7 隱藏 BOSS）。平常在場地另一側左右相反地重演玩家剛才的移動，碰到會受傷；
 * 隔一陣子停下來出招：吐黑星（可以套住吐回去）、影子套索（搶走能力帽，打中牠就掉回來）、
 * 影子衝刺（地上先有預告線，跳過去）。血量剩一半：延遲變短、黑星變多並多一組彈、
 * 會跳起來重壓震出兩道影子，還會叫出一個只會鏡像移動的分身。
 */
export class ShadowPenguin extends BossBase {
  private state: State = 'intro'
  private timer: number
  private attack: ShadowAttack = 'stars'
  private readonly deck = new AttackDeck(SHADOW_MOVES)
  private now = 0
  private history: Footprint[] = []
  private stars: Enemy[] = []
  private clone: ShadowClone | null = null
  private cloneTimer = 0
  private stolen: string | null = null
  private rope = 0
  /** 重壓時的速度 */
  private slamVx = 0
  private slamVy = 0
  private ropeBack = false
  private ropeHit = false
  private x: number
  private feetY: number
  private readonly floorY: number
  private readonly rig: PenguinRig
  private readonly gfx: Phaser.GameObjects.Graphics

  constructor(ctx: BossContext, x: number, feetY: number, quick: boolean) {
    super(ctx, x, feetY, SHADOW, { name: '暗影藍企鵝', maxHp: MAX_HP })
    this.x = x
    this.feetY = this.floorY = feetY
    this.timer = quick ? QUICK_INTRO_TIME : INTRO_TIME
    this.body.setAllowGravity(false)
    this.sprite.setVisible(false).setAlpha(0)
    this.rig = shadowRig(ctx, x, feetY).setFacing('left').setAlpha(0)
    this.gfx = ctx.scene.add.graphics().setDepth(5)
  }

  update(dt: number) {
    super.update(dt)
    if (this.alive) this.rig.setAlpha(this.sprite.alpha) // 入場淡入、擊敗時閃爍
  }

  protected tick(dt: number) {
    this.timer -= dt
    this.now += dt
    this.stars = this.stars.filter((s) => s.alive)
    this.record()
    this.tickClone(dt)

    switch (this.state) {
      case 'intro':
        this.sprite.setAlpha(Math.min(1, this.now / 0.4))
        if (this.timer > 0) break
        this.sprite.setAlpha(1)
        this.endIntro()
        this.enter('mirror', SHADOW_PHASES[this.phase].mirror)
        break
      case 'mirror':
        this.follow(dt)
        if (this.timer > 0) break
        this.attack = this.deck.next(this.phase)
        this.rig.setTint(WINDUP_TINT) // 預告：要出招了
        this.rig.play(WINDUP_POSE[this.attack])
        if (this.attack === 'dash') this.markLine(this.floorY - 4)
        this.enter('windup', WINDUP[this.attack])
        break
      case 'windup':
        this.land(dt)
        this.facePlayer()
        if (this.timer <= 0) this.fire()
        break
      case 'rope':
        this.tickRope(dt)
        break
      case 'dash':
        this.tickDash(dt)
        break
      case 'slam':
        this.tickSlam(dt)
        break
      case 'recover':
        this.land(dt)
        if (this.timer <= 0) this.enter('mirror', SHADOW_PHASES[this.phase].mirror)
        break
    }
    this.place(this.x, this.feetY)
    this.rig.setPosition(this.x, this.feetY).setFacing(this.dir > 0 ? 'right' : 'left')
  }

  damage(amount: number) {
    const before = this.bossHp
    super.damage(amount)
    if (this.bossHp === before) return
    this.rig.setTint(0xffffff, true)
    this.bossCtx.scene.time.delayedCall(90, () => {
      if (this.alive) this.rig.setTint(this.state === 'windup' ? WINDUP_TINT : TINT)
    })
    if (this.stolen) {
      this.bossCtx.dropHat(this.stolen, this.x, this.feetY - 24, -this.dir * 80)
      this.stolen = null
    }
  }

  protected onPhase() {
    this.cloneTimer = 0
  }

  protected onDefeat() {
    this.clearAttacks()
    this.rig.play('dead')
  }

  destroy() {
    if (this.alive) {
      this.clearAttacks()
      this.rig.destroy()
      this.gfx.destroy()
    }
    super.destroy()
  }

  private clearAttacks() {
    for (const s of this.stars) s.destroy()
    this.stars = []
    this.clone?.destroy()
    this.clone = null
    this.gfx.clear()
  }

  private enter(state: State, time: number) {
    this.state = state
    this.timer = time
  }

  // ───────────── 鏡像 ─────────────

  private record() {
    const p = this.bossCtx.leadPlayer()
    if (p) {
      const at = { t: this.now, x: p.x + p.w / 2, feetY: p.y + p.h }
      const last = this.history[this.history.length - 1]
      if (last && Math.hypot(at.x - last.x, at.feetY - last.feetY) > SWITCH_DIST) {
        // 雙人模式換了模仿對象：重新記腳印，分身先散掉（不然會瞬移過去撞人）
        this.history = []
        this.clone?.destroy()
      }
      this.history.push(at)
    }
    while (this.history.length > 1 && this.history[0].t < this.now - HISTORY) this.history.shift()
  }

  /** 朝「延遲後的鏡像位置」移動；出招後離太遠時用有限的速度追回去，不會瞬移。 */
  private follow(dt: number) {
    if (this.history.length === 0) return
    const { delay, speed } = SHADOW_PHASES[this.phase]
    const to = mirrored(this.history, this.now, delay, this.bossCtx.arena)
    const x = approach(this.x, to.x, speed * dt)
    const feetY = Math.min(this.floorY, approach(this.feetY, to.feetY, speed * 1.4 * dt))
    const [dx, dy] = [x - this.x, feetY - this.feetY]
    this.x = x
    this.feetY = feetY
    if (Math.abs(dx) > 0.4) this.dir = dx > 0 ? 1 : -1
    else this.facePlayer()
    const action = moveAction(dx, dy, Math.abs(dy) < 0.5)
    if (this.rig.currentAction !== action) this.rig.play(action)
  }

  /** 出招時落回地面。 */
  private land(dt: number) {
    this.feetY = approach(this.feetY, this.floorY, 320 * dt)
  }

  private facePlayer() {
    const p = this.bossCtx.nearestPlayer(this.body.center)
    if (p) this.dir = p.x + p.w / 2 > this.x ? 1 : -1
  }

  private tickClone(dt: number) {
    if (!SHADOW_PHASES[this.phase].clone || this.history.length === 0) return
    const lag = SHADOW_PHASES[this.phase].delay + CLONE_LAG
    const to = mirrored(this.history, this.now, lag, this.bossCtx.arena)
    if (this.clone?.alive) return this.clone.follow(dt, to, this.floorY)
    if (this.clone) {
      this.clone = null
      this.cloneTimer = CLONE_RESPAWN
    }
    this.cloneTimer -= dt
    if (this.cloneTimer > 0) return
    this.clone = new ShadowClone(this.bossCtx, to.x, to.feetY)
    this.bossCtx.addEnemy(this.clone)
  }

  // ───────────── 招式 ─────────────

  private fire() {
    this.rig.setTint(TINT)
    switch (this.attack) {
      case 'stars':
        this.rig.play('spit')
        this.spitStars()
        this.enter('recover', RECOVER)
        break
      case 'lasso':
        this.rig.play('lasso')
        sfx('lassoThrow')
        this.rope = 0
        this.ropeBack = this.ropeHit = false
        this.enter('rope', 0)
        break
      case 'dash':
        this.clearMarks()
        this.rig.play('slide')
        sfx('slide')
        this.enter('dash', 0)
        break
      case 'slam': {
        this.rig.play('jump')
        sfx('jump')
        this.slamVx = this.playerDx() / ((2 * SLAM_VELOCITY) / SLAM_GRAVITY)
        this.slamVy = -SLAM_VELOCITY
        this.enter('slam', 0)
        break
      }
    }
  }

  /** 影子衝刺：貼著地面一路衝到牆邊。 */
  private tickDash(dt: number) {
    const { arena } = this.bossCtx
    this.feetY = this.floorY
    const edge = this.dir > 0 ? arena.x + arena.w - WALL : arena.x + WALL
    this.x = approach(this.x, edge, DASH_SPEED * dt)
    if (this.x === edge) this.enter('recover', RECOVER)
  }

  /** 重壓：跳到玩家頭上落下，著地震出兩道貼地的影子。 */
  private tickSlam(dt: number) {
    const { arena } = this.bossCtx
    this.x = Math.max(arena.x + WALL, Math.min(arena.x + arena.w - WALL, this.x + this.slamVx * dt))
    this.slamVy += SLAM_GRAVITY * dt
    this.feetY += this.slamVy * dt
    if (this.feetY < this.floorY) return
    this.feetY = this.floorY
    this.rig.play('crouch')
    sfx('land')
    this.bossCtx.shake(250, 0.01)
    this.shockwaves(this.floorY, SHOCK)
    this.enter('recover', RECOVER + 0.3)
  }

  private spitStars() {
    sfx('spit')
    const [x, y] = [this.x + this.dir * 18, this.feetY - 22]
    for (let i = 0; i < SHADOW_PHASES[this.phase].stars && this.stars.length < MAX_STARS; i++) {
      const star = new DarkStar(this.bossCtx, x, y)
      star.launch(this.dir * (110 + i * 70), -200)
      this.bossCtx.addEnemy(star)
      this.stars.push(star)
    }
    const p = this.bossCtx.nearestPlayer(this.body.center)
    if (this.phase === 1 || !p) return
    const aim = Math.atan2(p.y + p.h / 2 - y, p.x + p.w / 2 - x)
    for (const a of dartAngles(aim, 3, 0.7))
      new EnemyProjectile(this.bossCtx, {
        x,
        y,
        vx: Math.cos(a) * BOLT_SPEED,
        vy: Math.sin(a) * BOLT_SPEED,
        gravity: 0,
        radius: 4,
        color: 0x9a6ad8,
        stroke: 0x2b1c3f,
        life: 4,
      })
  }

  /** 影子套索：貼著地面平平伸出去再收回來，跳起來就躲得過。 */
  private tickRope(dt: number) {
    this.rope += (this.ropeBack ? -1 : 1) * ROPE_SPEED * dt
    if (this.rope >= ROPE_RANGE) this.ropeBack = true
    const [hx, y] = [this.x + this.dir * 8, this.feetY - 18]
    const tip = hx + this.dir * Math.max(0, this.rope)
    const g = this.gfx.clear()
    if (this.rope <= 0) return this.enter('recover', RECOVER)
    g.lineStyle(4, 0x2b1c3f)
      .lineBetween(hx, y, tip, y)
      .strokeEllipse(tip, y, LOOP * 2, 24)
    g.lineStyle(2, 0xb58cff)
      .lineBetween(hx, y, tip, y)
      .strokeEllipse(tip, y, LOOP * 2, 24)

    const loop = { x: tip - LOOP, y: y - 11, w: LOOP * 2, h: 22 }
    const hit = this.bossCtx.playersIn(loop)[0]
    if (this.ropeHit || !hit) return
    const p = hit.bounds
    this.ropeHit = this.ropeBack = true
    const taken = hit.stealAbility()
    if (taken) {
      this.stolen = taken
      burst(this.bossCtx.scene, p.x + p.w / 2, p.y, {
        count: 10,
        colors: [0xb58cff, 0xffffff],
        spread: 30,
        star: true,
      })
    }
    hit.hurt(this.dir)
  }
}
