import { lazy, Suspense, useEffect, useState } from 'react'
import { EventBus, Events } from './bridge/EventBus'
import { PhaserGame } from './game/PhaserGame'
import { playTrack } from './game/systems/music'
import { useAppStore } from './store/appStore'
import { LevelScreen } from './ui/LevelScreen'
import { Preloader } from './ui/Preloader'
import { RotatePrompt } from './ui/RotatePrompt'
import { SaveSlots } from './ui/SaveSlots'
import { TitleScreen } from './ui/TitleScreen'
import { WorldMap } from './ui/WorldMap'
import './index.css'

const CharacterPreview = lazy(() => import('./dev/CharacterPreview'))
const TuningPanel = lazy(() => import('./dev/TuningPanel'))
const StoryPreview = lazy(() => import('./dev/StoryPreview'))
const AbilityPlayground = lazy(() => import('./dev/AbilityPlayground'))

export default function App() {
  const dev = new URLSearchParams(location.search).get('dev')
  if (dev === 'character' || dev === 'tuning' || dev === 'story' || dev === 'abilities') {
    const Page =
      dev === 'character'
        ? CharacterPreview
        : dev === 'story'
          ? StoryPreview
          : dev === 'abilities'
            ? AbilityPlayground
            : TuningPanel
    return (
      <Suspense fallback={null}>
        <Page />
      </Suspense>
    )
  }
  if (dev === 'boot') return <Game />
  return (
    <>
      <Preloader>
        <Screens />
      </Preloader>
      <RotatePrompt />
    </>
  )
}

/** 正式流程：標題 → 選存檔 → 世界地圖 → 關卡 → 結算 → 世界地圖 */
function Screens() {
  const screen = useAppStore((s) => s.screen)
  // 地圖和關卡各自選曲
  useEffect(() => {
    if (screen === 'title' || screen === 'slots') playTrack('title')
  }, [screen])
  switch (screen) {
    case 'slots':
      return <SaveSlots />
    case 'map':
      return <WorldMap />
    case 'level':
      return <LevelScreen />
    default:
      return <TitleScreen />
  }
}

/** ?dev=boot：P0 的 React ↔ Phaser EventBus 範例 */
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
