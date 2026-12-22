import { useEffect, useRef } from 'react'
import type { SeatIndex } from '../game/systems/coop'
import { BOSS_RUSH_ID, RUSH_FIGHTS } from '../game/systems/bossRush'
import { formatTime, run } from '../game/systems/levelRun'
import { useAppStore } from '../store/appStore'
import { boardKey, useLeaderboardStore } from '../store/leaderboardStore'
import { seatStatus, useSessionStore } from '../store/sessionStore'
import type { BossInfo } from '../store/sessionStore'

const ART = `${import.meta.env.BASE_URL}art`

/** BOSS 戰：上方血條；入場演出時中間顯示大名字。 */
function BossBar({ boss }: { boss: BossInfo }) {
  return (
    <>
      {boss.banner && <div className="boss-banner">{boss.name}</div>}
      <div className="boss-bar" aria-label={`${boss.name} 血量 ${boss.hp} / ${boss.maxHp}`}>
        <span className="boss-name">{boss.name}</span>
        <div className="boss-track">
          <div className="boss-fill" style={{ width: `${(boss.hp / boss.maxHp) * 100}%` }} />
        </div>
      </div>
    </>
  )
}

/** 一位玩家的能力帽與血條：1P 在左下、2P 在右下。 */
function PlayerPanel({ who, coop }: { who: SeatIndex; coop: boolean }) {
  const { hp, maxHp, character, abilityId, abilityName, hatFull } = useSessionStore((s) =>
    seatStatus(s, who),
  )
  const hatName = abilityName ?? (hatFull ? '鼓鼓的帽子' : '牛仔帽')
  const hatImage = abilityId
    ? `${character === 'blue' ? 'shared' : character}_hat_${abilityId}`
    : `${character}_hat_cowboy`

  return (
    <div className={who === 1 ? 'hud-player p2' : 'hud-player'}>
      <div className="hud-portrait">
        <img src={`${ART}/penguin/${hatImage}.png`} alt="" />
      </div>
      <div className="hud-status">
        <span className="hud-name">
          {coop && `${who + 1}P `}
          {hatName}
        </span>
        <div className="hud-hp" aria-label={`${coop ? `${who + 1}P ` : ''}血量 ${hp}`}>
          {Array.from({ length: maxHp }, (_, i) => (
            <span key={i} className={i < hp ? (hp <= 2 ? 'low' : 'on') : ''} />
          ))}
        </div>
      </div>
    </div>
  )
}

/** 計時挑戰與 BOSS 連戰（多顯示第幾場）的碼錶：每一幀直接寫文字，不觸發 React 重繪。 */
function TrialClock({ levelId }: { levelId: string }) {
  const character = useSessionStore((s) => s.character)
  const best = useLeaderboardStore((s) => s.boards[boardKey(levelId, character)]?.[0])
  const text = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let raf = 0
    const tick = () => {
      const fight = run.rush === null ? '' : `第 ${run.rush + 1} / ${RUSH_FIGHTS.length} 場 `
      if (text.current) text.current.textContent = fight + formatTime(run.elapsed)
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div className="hud-trial">
      <span ref={text} />
      {best && <small>第一名 {formatTime(best.time)}</small>}
    </div>
  )
}

/** 遊戲中的 HUD：左下頭像 + 血條 + 能力帽、左上殘機與星星。放在 .game-frame 裡。 */
export function HUD() {
  const character = useSessionStore((s) => s.character)
  const lives = useSessionStore((s) => s.lives)
  const stars = useSessionStore((s) => s.stars)
  const coop = useSessionStore((s) => s.p2 !== null)
  const gameOver = useSessionStore((s) => s.gameOver)
  const boss = useSessionStore((s) => s.boss)
  const hint = useSessionStore((s) => s.hint)
  const timeLeft = useSessionStore((s) => s.timeLeft)
  const trialLevel = useAppStore((s) =>
    s.timeTrial || s.levelId === BOSS_RUSH_ID ? s.levelId : null,
  )

  return (
    <div className="hud">
      <div className="hud-counts">
        <div className="hud-count" aria-label={`殘機 ${lives}`}>
          <img src={`${ART}/portraits/${character}_normal.png`} alt="" className="hud-life" />
          <span>{lives}</span>
        </div>
        <div className="hud-count" aria-label={`星星 ${stars}`}>
          <img src={`${ART}/items/star.png`} alt="" />
          <span>{stars}</span>
        </div>
        {trialLevel && <TrialClock levelId={trialLevel} />}
      </div>
      <PlayerPanel who={0} coop={coop} />
      {coop && <PlayerPanel who={1} coop />}
      {boss && <BossBar boss={boss} />}
      {timeLeft !== null && (
        <div
          className={timeLeft <= 10 ? 'hud-timer low' : 'hud-timer'}
          aria-label={`剩餘 ${timeLeft} 秒`}
        >
          ⏱ {timeLeft}
        </div>
      )}
      {hint && !boss && <div className="hint-bubble">{hint}</div>}
      {gameOver && <div className="hud-gameover">GAME OVER</div>}
    </div>
  )
}
