import { CHARACTERS } from '../game/entities/characters'
import { characterOf } from '../store/progressLogic'
import type { CharacterId, SaveSlot } from '../store/progressLogic'
import { useProgressStore } from '../store/progressStore'
import { PenguinCanvas } from './PenguinCanvas'

/** 選擇警長：兩張角色卡；還沒解鎖的只看得到剪影。改的是指定存檔欄位。 */
export function CharacterPicker({
  slot,
  index,
  onBack,
}: {
  slot: SaveSlot | null
  index: number | null
  onBack(): void
}) {
  const current = characterOf(slot)
  const unlocked = (id: CharacterId) => id === 'blue' || !!slot?.unlockedCharacters.includes(id)

  return (
    <div className="character-picker">
      <h2>選擇警長</h2>
      <div className="character-cards">
        {Object.values(CHARACTERS).map((c) => {
          const open = unlocked(c.id)
          return (
            <button
              key={c.id}
              className={`character-card ${open ? '' : 'locked'}`}
              disabled={!open}
              aria-pressed={c.id === current}
              onClick={() => {
                if (index !== null) useProgressStore.getState().selectCharacter(c.id, index)
              }}
            >
              <PenguinCanvas
                palette={c.palette}
                action={c.id === current ? 'cheer' : 'idle'}
                className="character-art"
              />
              <b>{open ? c.name : '???'}</b>
              <small>{open ? c.blurb : '打倒最終 BOSS 後解鎖'}</small>
            </button>
          )
        })}
      </div>
      <button onClick={onBack}>返回</button>
    </div>
  )
}
