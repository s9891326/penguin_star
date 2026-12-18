import { useState } from 'react'
import { replayableStories, SCRIPT_TITLES } from '../story'
import { selectActiveSlot, useProgressStore } from '../store/progressStore'
import { CutscenePlayer } from './CutscenePlayer'

/** 劇情回顧：列出這個存檔看過的劇情，點一下重看。 */
export function StoryReplay({ onClose }: { onClose(): void }) {
  const slot = useProgressStore(selectActiveSlot)
  const [playing, setPlaying] = useState<string | null>(null)
  const seen = replayableStories(slot)

  if (playing) return <CutscenePlayer scriptId={playing} onDone={() => setPlaying(null)} />
  return (
    <div className="pause-menu">
      <div className="pause-card">
        <h2>劇情回顧</h2>
        {seen.length === 0 && <span>還沒有看過的劇情</span>}
        {seen.map((id) => (
          <button key={id} onClick={() => setPlaying(id)}>
            {SCRIPT_TITLES[id] ?? id}
          </button>
        ))}
        <button onClick={onClose}>返回</button>
      </div>
    </div>
  )
}
