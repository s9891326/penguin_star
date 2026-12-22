import type Phaser from 'phaser'

/** 遊戲世界看得到的範圍（關卡、手感數值都以這個座標系設計）。高度固定；寬度最少 640，視窗比 16:9 寬就跟著變寬（見 fitView） */
export let GAME_WIDTH = 640
export const GAME_HEIGHT = 360
/** 每 1 單位畫成幾個像素：畫布高 1080（16:9 時寬 1920），鏡頭放大 3 倍 */
export const RENDER_SCALE = 3

/** setScrollFactor(0) 的物件，畫面左上角在這個座標（鏡頭以畫面中心放大） */
export let SCREEN_X = (GAME_WIDTH * (RENDER_SCALE - 1)) / 2
export const SCREEN_Y = (GAME_HEIGHT * (RENDER_SCALE - 1)) / 2

/** 依畫布容器的長寬決定視野寬度，左右不留黑邊。 */
export function fitView(width: number, height: number) {
  const pixels = Math.round((GAME_HEIGHT * RENDER_SCALE * width) / height)
  GAME_WIDTH = Math.max(640, pixels / RENDER_SCALE)
  SCREEN_X = (GAME_WIDTH * (RENDER_SCALE - 1)) / 2
}

/** 鏡頭放大到高解析畫布，並讓世界座標 (cx, cy) 在畫面中央（預設＝看到 0,0 ~ 640,360）。 */
export function setupCamera(
  cam: Phaser.Cameras.Scene2D.Camera,
  cx = GAME_WIDTH / 2,
  cy = GAME_HEIGHT / 2,
) {
  return cam.setZoom(RENDER_SCALE).centerOn(cx, cy)
}
