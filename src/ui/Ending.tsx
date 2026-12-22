import { useState } from 'react'
import { HIDDEN_WORLD, WORLDS } from '../game/levels/worlds'

const CREDITS: [role: string, names: string[]][] = [
  ['主角', ['藍企鵝', '黑企鵝警長']],
  ['夥伴與對手', ['海象男爵', '海盜小兵', '暗霧星靈']],
  ['旅程', WORLDS.filter((w) => w.id !== HIDDEN_WORLD).map((w) => w.name)],
  ['製作', ['企鵝之星製作團隊']],
  ['特別感謝', ['陪藍企鵝走到最後的你']],
]

/** 結局過場之後：可略過的片尾名單 → 「黑企鵝加入了！」。 */
export function Ending({ onDone }: { onDone(): void }) {
  const [joined, setJoined] = useState(false)

  if (joined)
    return (
      <div className="pause-menu">
        <div className="pause-card">
          <h2>黑企鵝加入了！</h2>
          <p>現在可以在標題畫面選擇警長</p>
          <button autoFocus onClick={onDone}>
            回到地圖
          </button>
        </div>
      </div>
    )

  return (
    <div className="credits">
      <div className="credits-roll" onAnimationEnd={() => setJoined(true)}>
        <h2>企鵝之星</h2>
        {CREDITS.map(([role, names]) => (
          <section key={role}>
            <h3>{role}</h3>
            {names.map((name) => (
              <p key={name}>{name}</p>
            ))}
          </section>
        ))}
      </div>
      <button className="cutscene-skip" autoFocus onClick={() => setJoined(true)}>
        略過
      </button>
    </div>
  )
}
