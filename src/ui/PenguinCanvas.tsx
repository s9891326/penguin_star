import Phaser from 'phaser'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { PenguinShowcaseScene } from '../game/scenes/PenguinShowcaseScene'
import type { PenguinLook } from '../game/scenes/PenguinShowcaseScene'

/** 小型 Phaser 畫布，顯示一隻播放 action 的企鵝（用 CSS 決定顯示大小）。 */
export function PenguinCanvas({
  action,
  facing = 'right',
  palette,
  className,
}: Partial<PenguinLook> & { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<PenguinShowcaseScene | null>(null)
  const lookRef = useRef<PenguinLook>({ action: action ?? 'idle', facing, palette })

  useLayoutEffect(() => {
    const scene = new PenguinShowcaseScene(lookRef.current)
    sceneRef.current = scene
    const game = new Phaser.Game({
      type: Phaser.CANVAS, // 只畫一隻企鵝，不占用瀏覽器有限的 WebGL 畫布
      parent: hostRef.current!,
      width: 400,
      height: 400,
      transparent: true,
      banner: false,
      audio: { noAudio: true },
      scene,
    })
    return () => {
      sceneRef.current = null
      game.destroy(true)
    }
  }, [])

  useEffect(() => {
    lookRef.current = { action: action ?? 'idle', facing, palette }
    sceneRef.current?.setLook(lookRef.current)
  }, [action, facing, palette])

  return <div ref={hostRef} className={`penguin-canvas ${className ?? ''}`} />
}
