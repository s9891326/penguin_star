import { useEffect, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { EventBus, Events } from '../bridge/EventBus'
import type { Command } from '../game/systems/commandState'
import { stickDirections, touch } from '../game/systems/touch'
import { useSettingsStore } from '../store/settingsStore'

const DIRECTIONS = ['left', 'right', 'up', 'down'] as const

/** 虛擬搖桿：以底座中心算位移，手指滑出底座也持續追蹤。 */
function Stick() {
  const [knob, setKnob] = useState({ x: 0, y: 0 })

  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const box = e.currentTarget.getBoundingClientRect()
    let x = (e.clientX - box.left) / (box.width / 2) - 1
    let y = (e.clientY - box.top) / (box.height / 2) - 1
    const len = Math.max(1, Math.hypot(x, y))
    x /= len
    y /= len
    const on = stickDirections(x, y)
    for (const c of DIRECTIONS) touch.set(c, on[c])
    setKnob({ x, y })
  }
  const release = () => {
    for (const c of DIRECTIONS) touch.set(c, false)
    setKnob({ x: 0, y: 0 })
  }

  return (
    <div
      className="touch-stick"
      aria-label="移動搖桿"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        move(e)
      }}
      onPointerMove={move}
      onLostPointerCapture={release}
    >
      <i style={{ translate: `${knob.x * 55}% ${knob.y * 55}%` }} />
    </div>
  )
}

/** 按住型按鈕。用 div 而不是 button，才不會觸發選單音效。 */
function Pad({ command, label }: { command: Command; label: string }) {
  return (
    <div
      role="button"
      className={`touch-pad ${command}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        touch.set(command, true)
      }}
      onLostPointerCapture={() => touch.set(command, false)}
    >
      {label}
    </div>
  )
}

/** 觸控操作疊層：暫停時收起來。 */
export function TouchControls() {
  const [paused, setPaused] = useState(false)
  const opacity = useSettingsStore((s) => s.touchOpacity)
  const scale = useSettingsStore((s) => s.touchScale)
  const inset = useSettingsStore((s) => s.touchInset)

  useEffect(() => {
    const onPause = (p: boolean) => {
      touch.reset()
      setPaused(p)
    }
    EventBus.on(Events.PauseChanged, onPause)
    return () => {
      EventBus.off(Events.PauseChanged, onPause)
      touch.reset()
    }
  }, [])

  if (paused) return null

  const style = {
    '--touch-opacity': opacity,
    '--touch-scale': scale,
    '--touch-inset': `${inset}px`,
  } as CSSProperties

  return (
    <div className="touch-controls" style={style} onContextMenu={(e) => e.preventDefault()}>
      <Stick />
      <Pad command="jump" label="跳" />
      <Pad command="action" label="動作" />
      <Pad command="drop" label="丟帽" />
      <Pad command="pause" label="暫停" />
    </div>
  )
}
