import Phaser from 'phaser'
import './abilityHats' // 註冊能力帽造型（須在產生貼圖前）
import { geminiPartFile, PART_LAYOUT, PENGUIN_ART_DIR } from './geminiParts'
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

/** 把 Gemini 圖縮成 PART_LAYOUT 指定的大小。 */
async function geminiCanvas(file: string): Promise<HTMLCanvasElement | null> {
  const png = await loadPng(file)
  if (!png) return null
  const { w, sy = 1 } = PART_LAYOUT[file]
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * TEXTURE_SCALE)
  canvas.height = Math.round(((w * png.naturalHeight) / png.naturalWidth) * sy * TEXTURE_SCALE)
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(png, 0, 0, canvas.width, canvas.height)
  return canvas
}

const svgPivot = (art: PartArt) => ({ px: art.pivotX / art.w, py: art.pivotY / art.h })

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
      const file = geminiPartFile(paletteId, part, variant)
      const canvas = file ? await geminiCanvas(file) : null
      const fallback = canvas ? null : await toImage(art)
      // 載入途中遊戲可能已被銷毀（React StrictMode 會重建一次）
      if (!textures.game || textures.exists(key)) return canvas !== null
      if (canvas) textures.addCanvas(key, canvas)
      else textures.addImage(key, fallback!)
      textures.get(key)?.setFilter(Phaser.Textures.FilterMode.LINEAR)
      setPivot(textures, key, file && canvas ? PART_LAYOUT[file] : svgPivot(art))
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
            setPivot(textures, key, svgPivot(art))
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
