import { ACTION_NAMES } from '../game/art/animations'
import type { ActionName } from '../game/art/animations'
import { PALETTE_IDS } from '../game/art/palettes'
import { HAT_KEYS } from '../game/art/penguinParts'
import { PhaserGame } from '../game/PhaserGame'
import { useCharacterPreview } from './characterPreviewStore'
import { DevCharacterScene } from './DevCharacterScene'

const SCENES = [DevCharacterScene]

const ACTION_LABELS: Record<ActionName, string> = {
  idle: '待機',
  walk: '走路',
  run: '跑步',
  jump: '跳躍',
  fall: '下墜',
  flap: '拍翅',
  crouch: '蹲下',
  slide: '滑行',
  lasso: '套索',
  hatFull: '帽子鼓鼓',
  swallow: '吞下',
  spit: '吐星',
  hurt: '受傷',
  swim: '游泳',
  cheer: '歡呼',
  idea: '靈感',
  victory: '勝利',
  dead: '倒下',
  zap: '放電',
  aim: '瞄準',
  spin: '旋轉',
  smash: '重擊',
  throw: '投擲',
  guard: '撐傘',
}

const PALETTE_LABELS = { blue: '藍企鵝', black: '黑企鵝' }

const set = useCharacterPreview.setState

/** 開發預覽頁（?dev=character）：切換角色、動作、帽子、速度、放大倍率。 */
export default function CharacterPreview() {
  const s = useCharacterPreview()

  return (
    <div className="app">
      <PhaserGame scenes={SCENES} />
      <div className="dev-panel">
        <h3>角色預覽</h3>

        <div className="dev-row">
          {PALETTE_IDS.map((id) => (
            <button
              key={id}
              className={s.palette === id ? 'on' : ''}
              onClick={() => set({ palette: id })}
            >
              {PALETTE_LABELS[id]}
            </button>
          ))}
        </div>

        <div className="dev-grid">
          {ACTION_NAMES.map((a) => (
            <button
              key={a}
              className={s.action === a ? 'on' : ''}
              onClick={() => set((cur) => ({ action: a, replay: cur.replay + 1 }))}
            >
              {ACTION_LABELS[a]}
              <small>{a}</small>
            </button>
          ))}
        </div>

        <label>
          帽子
          <select value={s.hat} onChange={(e) => set({ hat: e.target.value })}>
            {HAT_KEYS.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          速度 ×{s.speed.toFixed(2)}
          <input
            type="range"
            min={0}
            max={2}
            step={0.05}
            value={s.speed}
            onChange={(e) => set({ speed: Number(e.target.value) })}
          />
        </label>
        <label className={s.speed === 0 ? '' : 'dim'}>
          定格位置 {Math.round(s.progress * 100)}%（速度 0 時）
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={s.progress}
            onChange={(e) => set({ progress: Number(e.target.value) })}
          />
        </label>
        <label>
          放大 ×{s.zoom}
          <input
            type="range"
            min={1}
            max={6}
            step={1}
            value={s.zoom}
            onChange={(e) => set({ zoom: Number(e.target.value) })}
          />
        </label>

        <div className="dev-row">
          <button onClick={() => set({ facing: s.facing === 'right' ? 'left' : 'right' })}>
            朝{s.facing === 'right' ? '右' : '左'}（點擊翻轉）
          </button>
          <button onClick={() => set((cur) => ({ replay: cur.replay + 1 }))}>重播</button>
        </div>
        <label className="dev-check">
          <input
            type="checkbox"
            checked={s.autoReplay}
            onChange={(e) => set({ autoReplay: e.target.checked })}
          />
          一次性動作自動重播
        </label>
      </div>
    </div>
  )
}
