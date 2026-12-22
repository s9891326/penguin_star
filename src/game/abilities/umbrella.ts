import type { Ability } from './types'

/** 撐傘時的下落速度上限（px/s）。 */
const GLIDE_FALL = 42

/** 雨傘帽：按住舉傘，擋住上方落下的石頭與彈，在空中還能緩降。 */
export const umbrella: Ability = {
  id: 'umbrella',
  name: '雨傘帽',
  description: '舉起雨傘擋住從頭頂落下的石頭和攻擊，在空中撐傘能緩緩降落。',
  controls: '按住 X 舉傘；空中按住 X 緩降',
  hatKey: 'umbrella',
  color: 0x4f8fd6,
  holdAnim: 'guard',
  cooldown: 0.1,
  damage: 0,

  onHold(host) {
    host.raiseShield()
    if (!host.isOnFloor) host.limitVy(GLIDE_FALL)
  },
}
