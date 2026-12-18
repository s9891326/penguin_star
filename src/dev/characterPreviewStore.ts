import { create } from 'zustand'
import type { ActionName } from '../game/art/animations'
import type { PaletteId } from '../game/art/palettes'
import type { HatKey } from '../game/art/penguinParts'

interface CharacterPreviewState {
  palette: PaletteId
  action: ActionName
  hat: HatKey
  /** 0 = 定格（可用 progress 拖曳） */
  speed: number
  zoom: number
  facing: 'left' | 'right'
  autoReplay: boolean
  /** 定格時的位置 0~1 */
  progress: number
  /** 每按一次「重播」就 +1 */
  replay: number
}

export const useCharacterPreview = create<CharacterPreviewState>()(() => ({
  palette: 'blue',
  action: 'idle',
  hat: 'cowboy',
  speed: 1,
  zoom: 3,
  facing: 'right',
  autoReplay: true,
  progress: 0,
  replay: 0,
}))
