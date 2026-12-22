import { audio } from './audio'

/** 曲目（public/audio/bgm/<檔名>.ogg），來源與授權見 CREDITS.md */
export const TRACKS = {
  title: 'title-screen',
  map: '4-stage-select',
  snow: 'level-1',
  desert: 'level-2',
  forest: 'level-3',
  fortress: '1-stage-1',
  boss: '3-boss-fight',
  final: '2-stage-2',
  ending: 'ending',
} as const

export type TrackName = keyof typeof TRACKS

/** W1–W7 的關卡曲（W4、W5 沿用 W1、W2 的，W7 沿用最終射擊戰的） */
const WORLD_TRACKS: TrackName[] = [
  'snow',
  'desert',
  'forest',
  'snow',
  'desert',
  'fortress',
  'final',
]

/** 這張地圖該放哪首：大 BOSS 房放 BOSS 曲（小頭目沿用關卡曲），其他看檔名的世界編號。 */
export function levelTrack(level: string, bigBoss: boolean): TrackName {
  if (bigBoss) return 'boss'
  return WORLD_TRACKS[Number(/^w(\d)/.exec(level)?.[1]) - 1] ?? 'snow'
}

export const playTrack = (name: TrackName) =>
  void audio.playBgm(`${import.meta.env.BASE_URL}audio/bgm/${TRACKS[name]}.ogg`)
