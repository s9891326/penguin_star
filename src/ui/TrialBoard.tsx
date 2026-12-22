import { CHARACTERS } from '../game/entities/characters'
import { formatTime } from '../game/systems/levelRun'
import { boardKey, useLeaderboardStore } from '../store/leaderboardStore'
import type { CharacterId } from '../store/progressLogic'

interface Props {
  levelId: string
  character: CharacterId
  /** 要標亮的名次（剛跑出來的成績） */
  highlight?: number | null
  className?: string
}

/** 計時挑戰排行榜：某一關、某個角色的前 5 名。 */
export function TrialBoard({ levelId, character, highlight, className = '' }: Props) {
  const board = useLeaderboardStore((s) => s.boards[boardKey(levelId, character)])
  return (
    <div className={`trial-board ${className}`}>
      <b>排行榜 · {CHARACTERS[character].name}</b>
      {board?.length ? (
        <ol>
          {board.map((e, i) => (
            <li key={i} className={highlight === i + 1 ? 'new' : ''}>
              <span>{i + 1}</span>
              <b>{formatTime(e.time)}</b>
              <span>{new Date(e.at).toLocaleDateString('zh-TW')}</span>
            </li>
          ))}
        </ol>
      ) : (
        <span>還沒有紀錄</span>
      )}
    </div>
  )
}
