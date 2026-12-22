import Phaser from 'phaser'
import { useLayoutEffect, useRef } from 'react'
import { createConfig } from './config'
import { fitView, GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE } from './view'

/** 掛載 Phaser；cleanup 時銷毀，避免 React StrictMode 重複建立。 */
export function PhaserGame({ scenes }: { scenes?: Phaser.Types.Scenes.SceneType[] }) {
  const containerRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const container = containerRef.current!
    fitView(container.clientWidth, container.clientHeight)
    const game = new Phaser.Game(createConfig(container, scenes))
    // 視窗大小改變（含切換全螢幕）：視野跟著變寬或變窄，場景收到 RESIZE 後重排
    const observer = new ResizeObserver(() => {
      if (!container.clientHeight) return
      const before = GAME_WIDTH
      fitView(container.clientWidth, container.clientHeight)
      if (GAME_WIDTH !== before)
        game.scale.setGameSize(GAME_WIDTH * RENDER_SCALE, GAME_HEIGHT * RENDER_SCALE)
    })
    observer.observe(container)
    // Phaser 銷毀時不會釋放 WebGL 畫布；累積到 16 個時 Chrome 會強制關掉最舊的，畫面就卡死
    game.events.once(Phaser.Core.Events.DESTROY, () => {
      const { renderer } = game
      if (renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)
        renderer.gl.getExtension('WEBGL_lose_context')?.loseContext()
    })
    return () => {
      observer.disconnect()
      game.destroy(true)
    }
  }, [scenes])

  return <div ref={containerRef} className="phaser-container" />
}
