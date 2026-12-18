import Phaser from 'phaser'
import { useLayoutEffect, useRef } from 'react'
import { createConfig } from './config'

/** 掛載 Phaser；cleanup 時銷毀，避免 React StrictMode 重複建立。 */
export function PhaserGame({ scenes }: { scenes?: Phaser.Types.Scenes.SceneType[] }) {
  const containerRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const game = new Phaser.Game(createConfig(containerRef.current!, scenes))
    return () => game.destroy(true)
  }, [scenes])

  return <div ref={containerRef} className="phaser-container" />
}
