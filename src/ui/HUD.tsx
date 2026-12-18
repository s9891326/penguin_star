import { MAX_HP, useSessionStore } from '../store/sessionStore'
import type { BossInfo } from '../store/sessionStore'

/** 能力帽圖示顏色（沒有對應的用牛仔帽的棕色）。 */
const HAT_COLORS: Record<string, string> = { fire: '#f2704a', ice: '#8fd3f4' }
const COWBOY = '#c98a55'

function FishIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 16" className={filled ? 'hud-fish' : 'hud-fish empty'}>
      <polygon points="17,8 23,2 23,14" />
      <ellipse cx="10" cy="8" rx="9" ry="6" />
      <circle cx="5.5" cy="6.5" r="1.2" className="eye" />
    </svg>
  )
}

function HatIcon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 24 16" className="hud-icon">
      <ellipse cx="12" cy="12.5" rx="11" ry="3" fill={color} />
      <path d="M6 12.5 Q6.5 3 12 3 Q17.5 3 18 12.5Z" fill={color} />
    </svg>
  )
}

/** BOSS 戰：下方血條；入場演出時中間顯示大名字。 */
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

/** 遊戲中的 HUD：左上血量（魚）+ 能力帽、右上殘機與星星。放在 .game-frame 裡。 */
export function HUD() {
  const hp = useSessionStore((s) => s.hp)
  const lives = useSessionStore((s) => s.lives)
  const stars = useSessionStore((s) => s.stars)
  const abilityId = useSessionStore((s) => s.abilityId)
  const abilityName = useSessionStore((s) => s.abilityName)
  const hatFull = useSessionStore((s) => s.hatFull)
  const gameOver = useSessionStore((s) => s.gameOver)
  const boss = useSessionStore((s) => s.boss)
  const hint = useSessionStore((s) => s.hint)

  const hatName = abilityName ?? (hatFull ? '鼓鼓的帽子' : '牛仔帽')
  const hatColor = (abilityId && HAT_COLORS[abilityId]) || COWBOY

  return (
    <div className="hud">
      <div className="hud-left">
        <div className="hud-hp" aria-label={`血量 ${hp}`}>
          {Array.from({ length: MAX_HP }, (_, i) => (
            <FishIcon key={i} filled={i < hp} />
          ))}
        </div>
        <div className="hud-hat">
          <HatIcon color={hatColor} />
          <span>{hatName}</span>
        </div>
      </div>
      <div className="hud-right">
        <div className="hud-count" aria-label={`殘機 ${lives}`}>
          <svg viewBox="0 0 16 16" className="hud-icon">
            <circle cx="8" cy="8" r="7" fill="#4a7fc1" stroke="#3a2a20" strokeWidth="1.5" />
            <ellipse cx="8" cy="10" rx="4" ry="4.5" fill="#fff" />
            <circle cx="6" cy="7" r="1" fill="#3a2a20" />
            <circle cx="10" cy="7" r="1" fill="#3a2a20" />
          </svg>
          <span>× {lives}</span>
        </div>
        <div className="hud-count" aria-label={`星星 ${stars}`}>
          <svg viewBox="0 0 16 16" className="hud-icon">
            <polygon
              points="8,1 10,6 15,6 11,9.5 12.5,15 8,11.8 3.5,15 5,9.5 1,6 6,6"
              fill="#ffd96b"
              stroke="#b8861b"
              strokeWidth="1.2"
            />
          </svg>
          <span>× {stars}</span>
        </div>
      </div>
      {boss && <BossBar boss={boss} />}
      {hint && !boss && <div className="hint-bubble">{hint}</div>}
      {gameOver && <div className="hud-gameover">GAME OVER</div>}
    </div>
  )
}
