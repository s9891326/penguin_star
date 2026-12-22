import { useSessionStore } from '../store/sessionStore'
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

/** 遊戲中的 HUD：左下頭像 + 血條 + 能力帽、左上殘機與星星。放在 .game-frame 裡。 */
export function HUD() {
  const hp = useSessionStore((s) => s.hp)
  const maxHp = useSessionStore((s) => s.maxHp)
  const character = useSessionStore((s) => s.character)
  const lives = useSessionStore((s) => s.lives)
  const stars = useSessionStore((s) => s.stars)
  const abilityId = useSessionStore((s) => s.abilityId)
  const abilityName = useSessionStore((s) => s.abilityName)
  const hatFull = useSessionStore((s) => s.hatFull)
  const gameOver = useSessionStore((s) => s.gameOver)
  const boss = useSessionStore((s) => s.boss)
  const hint = useSessionStore((s) => s.hint)
  const timeLeft = useSessionStore((s) => s.timeLeft)

  const hatName = abilityName ?? (hatFull ? '鼓鼓的帽子' : '牛仔帽')
  const hatImage = abilityId
    ? `${character === 'blue' ? 'shared' : character}_hat_${abilityId}`
    : `${character}_hat_cowboy`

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
      </div>
      <div className="hud-player">
        <div className="hud-portrait">
          <img src={`${ART}/penguin/${hatImage}.png`} alt="" />
        </div>
        <div className="hud-status">
          <span className="hud-name">{hatName}</span>
          <div className="hud-hp" aria-label={`血量 ${hp}`}>
            {Array.from({ length: maxHp }, (_, i) => (
              <span key={i} className={i < hp ? (hp <= 2 ? 'low' : 'on') : ''} />
            ))}
          </div>
        </div>
      </div>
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
