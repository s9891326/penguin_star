import Phaser from 'phaser'
import { geminiPartFile, PART_LAYOUT, PENGUIN_ART_DIR } from './geminiParts'
import { FX_ART, FX_PALETTE, paletteVariants, texKey } from './penguinParts'
import { PALETTE_IDS } from './palettes'
import type { PartArt, PartKind } from './penguinParts'

/** SVG 以此倍率點陣化，rig 內每個部件再縮回 1/TEXTURE_SCALE，放大時才不會糊。 */
export const TEXTURE_SCALE = 4

const BASE = import.meta.env.BASE_URL

function toImage(art: PartArt): Promise<HTMLImageElement> {
  const sized = art.svg.replace(
    '<svg ',
    `<svg width="${art.w * TEXTURE_SCALE}" height="${art.h * TEXTURE_SCALE}" `,
  )
  const img = new Image()
  return new Promise((resolve, reject) => {
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('SVG 轉貼圖失敗'))
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sized)}`
  })
}

function loadPng(file: string): Promise<HTMLImageElement> {
  const img = new Image()
  return new Promise((resolve, reject) => {
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`企鵝部件圖載入失敗：${file}.png`))
    img.src = `${BASE}${PENGUIN_ART_DIR}/${file}.png`
  })
}

/** 把 Gemini 圖縮成 PART_LAYOUT 指定的大小。 */
async function geminiCanvas(file: string): Promise<HTMLCanvasElement> {
  const png = await loadPng(file)
  const { w, sy = 1 } = PART_LAYOUT[file]
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * TEXTURE_SCALE)
  canvas.height = Math.round(((w * png.naturalHeight) / png.naturalWidth) * sy * TEXTURE_SCALE)
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(png, 0, 0, canvas.width, canvas.height)
  return canvas
}

/** 軸心記在貼圖上，Image.setTexture 時 Phaser 會自動套成 origin。 */
function setPivot(
  textures: Phaser.Textures.TextureManager,
  key: string,
  { px, py }: { px: number; py: number },
) {
  const frame = textures.getFrame(key)
  frame.customPivot = true
  frame.pivotX = px
  frame.pivotY = py
}

/** 把所有企鵝部件（兩隻企鵝 + 特效）轉成 Phaser 貼圖；已存在的不重做。 */
export async function loadPenguinTextures(textures: Phaser.Textures.TextureManager) {
  const jobs: Promise<void>[] = []

  const add = (
    key: string,
    load: () => Promise<HTMLCanvasElement | HTMLImageElement>,
    pivot: { px: number; py: number },
  ) => {
    if (textures.exists(key)) return
    jobs.push(
      load().then((source) => {
        // 載入途中遊戲可能已被銷毀（React StrictMode 會重建一次）
        if (!textures.game || textures.exists(key)) return
        if (source instanceof HTMLCanvasElement) textures.addCanvas(key, source)
        else textures.addImage(key, source)
        textures.get(key)?.setFilter(Phaser.Textures.FilterMode.LINEAR)
        setPivot(textures, key, pivot)
      }),
    )
  }

  for (const id of PALETTE_IDS)
    for (const { part, variant } of paletteVariants(id)) {
      const file = geminiPartFile(id, part, variant)
      add(texKey(id, part, variant), () => geminiCanvas(file), PART_LAYOUT[file])
    }
  for (const [part, art] of Object.entries(FX_ART))
    add(texKey(FX_PALETTE, part as PartKind), () => toImage(art), {
      px: art.pivotX / art.w,
      py: art.pivotY / art.h,
    })
  await Promise.all(jobs)
}
