import Phaser from 'phaser'
import './abilityHats' // 註冊能力帽造型（須在產生貼圖前）
import { fitInto, geminiPartFile, PART_ANCHOR, PENGUIN_ART_DIR, REF_VARIANT } from './geminiParts'
import type { Box } from './geminiParts'
import { FX_PALETTE, FX_VARIANTS, getPartArt, paletteVariants, texKey } from './penguinParts'
import { PALETTES, PALETTE_IDS } from './palettes'
import type { Palette, PaletteId } from './palettes'
import type { PartArt, PartKind } from './penguinParts'

/** SVG 以此倍率點陣化，rig 內每個部件再縮回 1/TEXTURE_SCALE，放大時才不會糊。 */
export const TEXTURE_SCALE = 3

const BASE = import.meta.env.BASE_URL

type PaletteKey = PaletteId | typeof FX_PALETTE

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

/** 載入 Gemini 部件圖；檔案不存在（開發伺服器會回傳 index.html）或不是圖就回 null。 */
function loadPng(file: string): Promise<HTMLImageElement | null> {
  const img = new Image()
  return new Promise((resolve) => {
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = `${BASE}${PENGUIN_ART_DIR}/${file}.png`
  })
}

/** SVG 版輪廓（有內容的像素範圍），單位是部件框座標。Gemini 圖要對齊到這個範圍。 */
async function contentBox(art: PartArt): Promise<Box> {
  const img = await toImage(art)
  const w = art.w * TEXTURE_SCALE
  const h = art.h * TEXTURE_SCALE
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0, w, h)
  const data = ctx.getImageData(0, 0, w, h).data
  let x0 = w
  let y0 = h
  let x1 = -1
  let y1 = -1
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] < 16) continue
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
  }
  if (x1 < 0) return { x: 0, y: 0, w: art.w, h: art.h }
  const s = TEXTURE_SCALE
  return { x: x0 / s, y: y0 / s, w: (x1 - x0 + 1) / s, h: (y1 - y0 + 1) / s }
}

/** 把 Gemini 圖貼進與 SVG 版同樣大小的畫布，位置與大小對齊 SVG 版的輪廓，rig 的軸心與動作數值都不用改。 */
async function geminiCanvas(
  paletteId: PaletteKey,
  palette: Palette,
  part: PartKind,
  variant: string,
  art: PartArt,
): Promise<HTMLCanvasElement | null> {
  const file = geminiPartFile(paletteId, part, variant)
  if (!file) return null
  const png = await loadPng(file)
  if (!png) return null

  const refVariant = REF_VARIANT[part]
  const refArt = refVariant ? (getPartArt(palette, part, refVariant) ?? art) : art
  const target = await contentBox(refArt)
  // 身體要和臉罩、眼、喙的固定位置對齊，所以拉伸填滿輪廓，不等比縮放
  const dest =
    part === 'body'
      ? target
      : fitInto({ w: png.naturalWidth, h: png.naturalHeight }, target, PART_ANCHOR[part])

  const canvas = document.createElement('canvas')
  canvas.width = art.w * TEXTURE_SCALE
  canvas.height = art.h * TEXTURE_SCALE
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  const s = TEXTURE_SCALE
  ctx.drawImage(png, dest.x * s, dest.y * s, dest.w * s, dest.h * s)
  return canvas
}

/** 肚子併在 Gemini 的身體圖裡，這時 belly 部件換成完全透明的 1×1。 */
function blankCanvas() {
  const canvas = document.createElement('canvas')
  canvas.width = 1
  canvas.height = 1
  return canvas
}

/**
 * 把所有企鵝部件（兩套調色盤 + 特效）轉成 Phaser 貼圖；已存在的不重做。
 * 每個部件優先用 Gemini 圖（public/art/penguin/），缺圖就用 SVG 版。
 */
export async function loadPenguinTextures(textures: Phaser.Textures.TextureManager) {
  const jobs: Promise<unknown>[] = []

  /** 回傳「這個部件用了 Gemini 圖嗎」；貼圖已存在或沒有這個部件時回傳 null。 */
  const add = (
    paletteId: PaletteKey,
    palette: Palette,
    part: PartKind,
    variant: string,
  ): Promise<boolean> | null => {
    const key = texKey(paletteId, part, variant)
    const art = getPartArt(palette, part, variant)
    if (!art || textures.exists(key)) return null
    const job = (async () => {
      const canvas = await geminiCanvas(paletteId, palette, part, variant, art)
      // 載入途中遊戲可能已被銷毀（React StrictMode 會重建一次）
      if (!textures.game || textures.exists(key)) return canvas !== null
      if (canvas) textures.addCanvas(key, canvas)
      else textures.addImage(key, await toImage(art))
      textures.get(key)?.setFilter(Phaser.Textures.FilterMode.LINEAR)
      return canvas !== null
    })()
    jobs.push(job)
    return job
  }

  for (const id of PALETTE_IDS) {
    const palette = PALETTES[id]
    const body = add(id, palette, 'body', 'default')
    for (const { part, variant } of paletteVariants(palette)) {
      if (part === 'body') continue
      if (part === 'belly' && body) {
        const key = texKey(id, 'belly', 'default')
        const art = getPartArt(palette, 'belly')!
        jobs.push(
          body.then(async (usedGemini) => {
            if (!textures.game || textures.exists(key)) return
            if (usedGemini) textures.addCanvas(key, blankCanvas())
            else textures.addImage(key, await toImage(art))
            textures.get(key)?.setFilter(Phaser.Textures.FilterMode.LINEAR)
          }),
        )
        continue
      }
      add(id, palette, part, variant)
    }
  }
  for (const { part, variant } of FX_VARIANTS) {
    add(FX_PALETTE, PALETTES.blue, part, variant)
  }
  await Promise.all(jobs)
}
