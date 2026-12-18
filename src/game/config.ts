import Phaser from 'phaser'
import { BootScene } from './scenes/BootScene'
import { GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE } from './view'

export function createConfig(
  parent: HTMLElement,
  scene: Phaser.Types.Scenes.SceneType[] = [BootScene],
): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH * RENDER_SCALE,
    height: GAME_HEIGHT * RENDER_SCALE,
    backgroundColor: '#1b2a4a',
    antialias: true,
    input: { gamepad: true },
    physics: {
      default: 'arcade',
      // 物理由 LevelScene 每個畫面推進一次（customUpdate）：固定 60Hz 會和螢幕更新率錯開，移動一頓一頓
      arcade: { gravity: { x: 0, y: 900 }, debug: false, fixedStep: false, customUpdate: true },
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene,
  }
}
