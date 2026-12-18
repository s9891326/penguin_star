import Phaser from 'phaser'
import { BootScene } from './scenes/BootScene'

export const GAME_WIDTH = 640
export const GAME_HEIGHT = 360

export function createConfig(
  parent: HTMLElement,
  scene: Phaser.Types.Scenes.SceneType[] = [BootScene],
): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#1b2a4a',
    pixelArt: true,
    roundPixels: true,
    input: { gamepad: true },
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 900 }, debug: false } },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene,
  }
}
