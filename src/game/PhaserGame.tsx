import Phaser from 'phaser'
import { useLayoutEffect, useRef } from 'react'
import { createConfig } from './config'

/** 掛載 Phaser；cleanup 時銷毀，避免 React StrictMode 重複建立。 */
export function PhaserGame({ scenes }: { scenes?: Phaser.Types.Scenes.SceneType[] }) {
  const containerRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const game = new Phaser.Game(createConfig(containerRef.current!, scenes))
    // Phaser 銷毀時不會釋放 WebGL 畫布；累積到 16 個時 Chrome 會強制關掉最舊的，畫面就卡死
    game.events.once(Phaser.Core.Events.DESTROY, () => {
      const { renderer } = game
      if (renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)
        renderer.gl.getExtension('WEBGL_lose_context')?.loseContext()
    })
    return () => game.destroy(true)
  }, [scenes])

  return <div ref={containerRef} className="phaser-container" />
}
