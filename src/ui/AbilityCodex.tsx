import { allAbilities } from '../game/abilities/registry'
import { abilitySeen } from '../game/systems/codex'

/** 能力圖鑑（暫停選單內）：取得過的能力顯示說明與操作方式，沒取得過的是「？？？」。放在 .pause-card 裡。 */
export function AbilityCodex({ onBack }: { onBack: () => void }) {
  const abilities = allAbilities()
  const seen = abilities.filter((a) => abilitySeen(a.id)).length
  return (
    <>
      <h2>能力圖鑑</h2>
      <p className="codex-count">
        已取得 {seen} / {abilities.length}
      </p>
      <ul className="codex-list">
        {abilities.map((a) =>
          abilitySeen(a.id) ? (
            <li key={a.id}>
              <b>{a.name}</b>
              <span>{a.description}</span>
              <small>操作：{a.controls}</small>
            </li>
          ) : (
            <li key={a.id} className="locked">
              <b>？？？</b>
              <span>套住帶著能力的敵人再按 ↓ 吸收，就能取得。</span>
            </li>
          ),
        )}
      </ul>
      <button onClick={onBack}>返回</button>
    </>
  )
}
