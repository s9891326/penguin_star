import { lazy, Suspense, useEffect, useState } from 'react'
import { EventBus, Events } from './bridge/EventBus'
import { PhaserGame } from './game/PhaserGame'
import './index.css'

const CharacterPreview = lazy(() => import('./dev/CharacterPreview'))
const TuningPanel = lazy(() => import('./dev/TuningPanel'))

export default function App() {
  const dev = new URLSearchParams(location.search).get('dev')
  if (dev === 'character' || dev === 'tuning') {
    const Page = dev === 'character' ? CharacterPreview : TuningPanel
    return (
      <Suspense fallback={null}>
        <Page />
      </Suspense>
    )
  }
  return <Game />
}

function Game() {
  const [received, setReceived] = useState<string | null>(null)

  useEffect(() => {
    const onColorChanged = (color: string) => setReceived(color)
    EventBus.on(Events.ColorChanged, onColorChanged)
    return () => {
      EventBus.off(Events.ColorChanged, onColorChanged)
    }
  }, [])

  return (
    <div className="app">
      <PhaserGame />
      <div className="overlay">
        <button onClick={() => EventBus.emit(Events.ChangeColor)}>改變文字顏色</button>
        {received && <span className="ack">收到 {received}</span>}
      </div>
    </div>
  )
}
