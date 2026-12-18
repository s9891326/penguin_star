import type Phaser from 'phaser'

/** 遊戲世界看得到的範圍（關卡、手感數值都以這個座標系設計） */
export const GAME_WIDTH = 640
export const GAME_HEIGHT = 360
/** 每 1 單位畫成幾個像素：畫布是 1920×1080，鏡頭放大 3 倍 */
export const RENDER_SCALE = 3

/** setScrollFactor(0) 的物件，畫面左上角在這個座標（鏡頭以畫面中心放大） */
export const SCREEN_X = (GAME_WIDTH * (RENDER_SCALE - 1)) / 2
export const SCREEN_Y = (GAME_HEIGHT * (RENDER_SCALE - 1)) / 2

/** 鏡頭放大到高解析畫布，並讓世界座標 (cx, cy) 在畫面中央（預設＝看到 0,0 ~ 640,360）。 */
export function setupCamera(
  cam: Phaser.Cameras.Scene2D.Camera,
  cx = GAME_WIDTH / 2,
  cy = GAME_HEIGHT / 2,
) {
  return cam.setZoom(RENDER_SCALE).centerOn(cx, cy)
}
