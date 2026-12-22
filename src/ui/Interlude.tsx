import { useEffect, useState } from 'react'
import { EventBus, Events } from '../bridge/EventBus'
import type { InterludeData } from '../game/systems/levelRun'
import { CutscenePlayer } from './CutscenePlayer'

/** 關卡中途的劇情（W6 最終章）：Phaser 暫停等在那裡，播完通知它接下一段。 */
export function Interlude() {
  const [data, setData] = useState<InterludeData | null>(null)

  useEffect(() => {
    EventBus.on(Events.Interlude, setData)
    return () => {
      EventBus.off(Events.Interlude, setData)
    }
  }, [])

  if (!data) return null
  return (
    <CutscenePlayer
      scriptId={data.story}
      onDone={() => {
        setData(null)
        EventBus.emit(Events.InterludeDone, data)
      }}
    />
  )
}
