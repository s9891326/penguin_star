import Phaser from 'phaser'
import './abilityHats' // 註冊能力帽造型（須在產生貼圖前）
import { FX_PALETTE, FX_VARIANTS, getPartArt, paletteVariants, texKey } from './penguinParts'
import { PALETTES, PALETTE_IDS } from './palettes'
import type { PartArt } from './penguinParts'

/** SVG 以此倍率點陣化，rig 內每個部件再縮回 1/TEXTURE_SCALE，放大時才不會糊。 */
export const TEXTURE_SCALE = 3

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

/** 把所有企鵝部件（兩套調色盤 + 特效）轉成 Phaser 貼圖；已存在的不重做。 */
export async function loadPenguinTextures(textures: Phaser.Textures.TextureManager) {
  const jobs: Promise<void>[] = []
  const add = (key: string, art: PartArt | null) => {
    if (!art || textures.exists(key)) return
    jobs.push(
      toImage(art).then((img) => {
        // 載入途中遊戲可能已被銷毀（React StrictMode 會重建一次）
        if (!textures.game || textures.exists(key)) return
        textures.addImage(key, img)
        textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR)
      }),
    )
  }

  for (const id of PALETTE_IDS) {
    const palette = PALETTES[id]
    for (const { part, variant } of paletteVariants(palette)) {
      add(texKey(id, part, variant), getPartArt(palette, part, variant))
    }
  }
  for (const { part, variant } of FX_VARIANTS) {
    add(texKey(FX_PALETTE, part, variant), getPartArt(PALETTES.blue, part, variant))
  }
  await Promise.all(jobs)
}
