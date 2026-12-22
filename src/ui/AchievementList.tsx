import { ACHIEVEMENTS, isEarned } from '../store/achievements'
import type { SaveSlot } from '../store/progressLogic'

/** 成就清單（世界地圖）：達成的亮起，其餘顯示條件與進度。 */
export function AchievementList({ slot, onClose }: { slot: SaveSlot; onClose(): void }) {
  const count = ACHIEVEMENTS.filter((a) => isEarned(a, slot)).length
  return (
    <div className="pause-menu">
      <div className="pause-card achievement-card">
        <h2>成就</h2>
        <p className="codex-count">
          已達成 {count} / {ACHIEVEMENTS.length}
        </p>
        <ul className="codex-list">
          {ACHIEVEMENTS.map((a) => {
            const earned = isEarned(a, slot)
            const [have, need] = a.progress?.(slot) ?? [0, 1]
            return (
              <li key={a.id} className={earned ? '' : 'locked'}>
                <b>
                  {earned ? '★' : '☆'} {a.name}
                </b>
                <span>
                  {a.goal}
                  {!earned && need > 1 && `（${have} / ${need}）`}
                </span>
              </li>
            )
          })}
        </ul>
        <button onClick={onClose}>返回</button>
      </div>
    </div>
  )
}
