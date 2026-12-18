import '../art/abilityHats' // 確保每個能力的 hatKey 都已註冊造型
import { bomb } from './bomb'
import { fire } from './fire'
import { hardhat } from './hardhat'
import { ice } from './ice'
import { sharpshooter } from './sharpshooter'
import { thunder } from './thunder'
import { umbrella } from './umbrella'
import { whirlwind } from './whirlwind'
import type { Ability, AbilityId } from './types'

const abilities = new Map<AbilityId, Ability>()

/** 註冊能力。新增能力：寫一個檔案、在下面呼叫一次即可。 */
export function registerAbility(a: Ability) {
  abilities.set(a.id, a)
}

export function getAbility(id: AbilityId | null | undefined): Ability | null {
  return (id && abilities.get(id)) || null
}

export function allAbilities(): Ability[] {
  return [...abilities.values()]
}

registerAbility(fire)
registerAbility(ice)
registerAbility(thunder)
registerAbility(sharpshooter)
registerAbility(whirlwind)
registerAbility(hardhat)
registerAbility(bomb)
registerAbility(umbrella)
