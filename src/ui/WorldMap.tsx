import { useEffect, useState } from 'react'
import {
  HIDDEN_WORLD,
  isPlayable,
  isUnlocked,
  LEVEL_NODES,
  MAIN_NODE_COUNT,
  NODE_POINTS,
  pointAt,
  stepPath,
  WORLDS,
  worldRegion,
} from '../game/levels/worlds'
import { sfx } from '../game/systems/audio'
import { formatTime } from '../game/systems/levelRun'
import { playTrack } from '../game/systems/music'
import { isTouchDevice } from '../game/systems/touch'
import { useAppStore } from '../store/appStore'
import { CHARACTERS } from '../game/entities/characters'
import {
  canCoop,
  characterOf,
  clearedBy,
  darkSideOpen,
  hasShard,
  isCleared,
  MAX_SHARDS,
  shardCount,
  totalShards,
} from '../store/progressLogic'
import { selectActiveSlot, useProgressStore } from '../store/progressStore'
import { blackStory, hasSeen, pendingStory } from '../story'
import { AchievementList } from './AchievementList'
import { CharacterPicker } from './CharacterPicker'
import { CoopKeys } from './CoopKeys'
import { CutscenePlayer } from './CutscenePlayer'
import { Ending } from './Ending'
import { PenguinCanvas } from './PenguinCanvas'
import { StoryReplay } from './StoryReplay'
import { TrialBoard } from './TrialBoard'

/** 企鵝在地圖上的走速（地圖寬度 = 100） */
const WALK_SPEED = 32
/** 地圖 16:9：算距離時 y 要縮成寬度的 9/16，走起來速度才一致 */
const METRIC_POINTS = NODE_POINTS.map((p) => ({ x: p.x, y: (p.y * 9) / 16 }))
const SHARD_SLOTS = [1, 2, 3]

interface Walker {
  /** 路線參數：整數 = 站在該節點 */
  p: number
  facing: 'left' | 'right'
}

/** 世界地圖：節點式路線，企鵝走到選取的節點，顯示通關狀態與警徽碎片。 */
export function WorldMap() {
  const slot = useProgressStore(selectActiveSlot)
  const mapAt = useAppStore((s) => s.mapAt)
  const mapTo = useAppStore((s) => s.mapTo)
  const [selected, setSelected] = useState(mapTo)
  const [walker, setWalker] = useState<Walker>({ p: mapAt, facing: 'right' })
  /** 正在播的劇情（新遊戲的序章、打倒 BOSS 後的通關劇情、暗面星開場），進地圖時檢查一次 */
  const [story, setStory] = useState<string | null>(() => pendingStory(slot, darkSideOpen(slot)))
  const [replaying, setReplaying] = useState(false)
  /** 結局過場播完，接片尾名單 */
  const [ending, setEnding] = useState(false)
  const [showAchievements, setShowAchievements] = useState(false)
  const [picking, setPicking] = useState(false)
  /** 黑企鵝的專屬台詞播完後要進的關卡 */
  const [pendingLevel, setPendingLevel] = useState<string | null>(null)
  const activeSlot = useProgressStore((s) => s.activeSlot)
  const character = characterOf(slot)
  const blackUnlocked = canCoop(slot)
  const coop = useAppStore((s) => s.coop) && blackUnlocked
  const timeTrial = useAppStore((s) => s.timeTrial)
  const busy = story !== null || replaying || ending || picking || showAchievements

  const cleared = (id: string) => isCleared(slot, id)
  const darkOpen = darkSideOpen(slot)
  /** 企鵝走過 W6 BOSS 就翻到地圖背面（暗面星） */
  const darkSide = walker.p > MAIN_NODE_COUNT - 0.5
  const onPage = (index: number) => index >= MAIN_NODE_COUNT === darkSide
  const arrived = walker.p === selected
  const node = LEVEL_NODES[selected]

  /** 計時挑戰只開放已經通關的關卡 */
  const canEnter = (index: number) =>
    isPlayable(index, cleared, darkOpen) && (!timeTrial || cleared(LEVEL_NODES[index].id))

  const enter = (index: number) => {
    if (!canEnter(index)) return
    const { id } = LEVEL_NODES[index]
    const lines = character === 'black' && !timeTrial ? blackStory(slot, id) : null
    if (!lines) return useAppStore.getState().startLevel(id)
    setPendingLevel(id)
    setStory(lines)
  }

  // 結局過場與片尾放結局曲，其餘是地圖曲
  const finale = story === 'ending' || ending
  useEffect(() => playTrack(finale ? 'ending' : 'map'), [finale])

  // 企鵝朝選取的節點走
  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(now - last, 50) / 1000
      last = now
      setWalker((w) => {
        if (w.p === selected) return w
        const p = stepPath(METRIC_POINTS, w.p, selected, WALK_SPEED * dt)
        const dx = pointAt(NODE_POINTS, p).x - pointAt(NODE_POINTS, w.p).x
        return { p, facing: Math.abs(dx) > 1e-6 ? (dx > 0 ? 'right' : 'left') : w.facing }
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [selected])

  // 鍵盤：←→ 選節點、Enter / Z / 空白 進入、Esc 返回
  useEffect(() => {
    if (busy) return
    const unlocked = (i: number) => isUnlocked(i, (id) => isCleared(slot, id), darkSideOpen(slot))
    const move = (dir: 1 | -1) => {
      const next = selected + dir
      if (next < 0 || next >= LEVEL_NODES.length || !unlocked(next)) return
      sfx('menuMove')
      setSelected(next)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') move(1)
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') move(-1)
      else if (e.key === 'Escape') useAppStore.getState().go('title')
      else if (e.key === 'Enter' || e.key.toLowerCase() === 'z' || e.key === ' ') {
        e.preventDefault()
        if (walker.p === selected && canEnter(selected)) {
          sfx('menuConfirm')
          enter(selected)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // enter、canEnter 只讀 slot 和 timeTrial 推得出的值
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slot, selected, walker.p, busy, timeTrial])

  const penguin = pointAt(NODE_POINTS, walker.p)
  const record = slot?.levels[node.id]
  const bestTime = record?.bestTime[character]
  const status = !isUnlocked(selected, cleared, darkOpen)
    ? '尚未解鎖'
    : node.file === null
      ? '這一關還在製作中'
      : cleared(node.id)
        ? '已通關'
        : timeTrial
          ? '先通關才能計時挑戰'
          : '還沒通關'

  return (
    <div className={darkSide ? 'screen-root map-bg dark' : 'screen-root map-bg'}>
      <div className="game-frame">
        <div className="screen map-screen">
          <div className="map-board">
            <svg className="map-svg" viewBox="0 0 160 90" aria-hidden="true">
              {WORLDS.filter((w) => (w.id === HIDDEN_WORLD) === darkSide).map((w) => {
                const r = worldRegion(w.id)
                return (
                  <g key={w.id}>
                    <text x={r.x * 1.6 + 4} y={r.y * 0.9 + 5} className="map-world-name">
                      W{w.id} {w.name}
                    </text>
                  </g>
                )
              })}
              {NODE_POINTS.slice(1).map((p, i) => {
                const a = NODE_POINTS[i]
                if (!onPage(i) || !onPage(i + 1)) return null
                return (
                  <line
                    key={i}
                    x1={a.x * 1.6}
                    y1={a.y * 0.9}
                    x2={p.x * 1.6}
                    y2={p.y * 0.9}
                    className={cleared(LEVEL_NODES[i].id) ? 'map-road done' : 'map-road'}
                  />
                )
              })}
            </svg>

            {LEVEL_NODES.map((n, i) => {
              if (!onPage(i)) return null
              const unlocked = isUnlocked(i, cleared, darkOpen)
              const cls = [
                'map-node',
                n.kind === 'boss' ? 'boss' : '',
                cleared(n.id) ? 'cleared' : '',
                unlocked ? '' : 'locked',
                n.file === null ? 'wip' : '',
                i === selected ? 'selected' : '',
              ]
              return (
                <button
                  key={n.id}
                  className={cls.filter(Boolean).join(' ')}
                  style={{ left: `${NODE_POINTS[i].x}%`, top: `${NODE_POINTS[i].y}%` }}
                  disabled={!unlocked}
                  aria-label={`${n.label} ${n.kind === 'boss' ? '' : `警徽碎片 ${shardCount(slot, n.id)} / 3`}`}
                  title={unlocked ? undefined : '先通關前一個關卡'}
                  onClick={() => (i === selected && arrived ? enter(i) : setSelected(i))}
                >
                  <b>{n.label}</b>
                  {blackUnlocked && clearedBy(slot, n.id, 'black') && (
                    <span className="map-black-mark" title="黑企鵝也通關了" />
                  )}
                  {n.kind === 'level' && (
                    <span className="map-shards">
                      {SHARD_SLOTS.map((s) => (
                        <i key={s} className={hasShard(slot, n.id, s) ? 'got' : ''}>
                          ★
                        </i>
                      ))}
                    </span>
                  )}
                </button>
              )
            })}

            <div
              className="map-penguin"
              style={{ left: `${penguin.x}%`, top: `${penguin.y}%` }}
              aria-hidden="true"
            >
              <PenguinCanvas
                action={arrived ? 'idle' : 'walk'}
                facing={walker.facing}
                palette={character}
              />
            </div>
          </div>

          <div className="map-info">
            <b>
              W{node.world} {WORLDS[node.world - 1].name} · {node.label}
              {node.kind === 'boss' ? `（${WORLDS[node.world - 1].boss}）` : ''}
            </b>
            <span>
              {status}
              {bestTime !== undefined && ` · 最佳 ${formatTime(bestTime)}`}
              {blackUnlocked && clearedBy(slot, node.id, 'black') && ' · 黑企鵝也通關了'}
            </span>
            <button disabled={!arrived || !canEnter(selected)} onClick={() => enter(selected)}>
              進入關卡
            </button>
          </div>
          <div className="map-top">
            <button onClick={() => useAppStore.getState().go('title')}>返回標題</button>
            <button onClick={() => setReplaying(true)}>劇情回顧</button>
            <button onClick={() => setShowAchievements(true)}>成就</button>
            <button onClick={() => setPicking(true)}>警長：{CHARACTERS[character].name}</button>
            {blackUnlocked && !isTouchDevice() && (
              <button aria-pressed={coop} onClick={() => useAppStore.getState().setCoop(!coop)}>
                雙人：{coop ? '開' : '關'}
              </button>
            )}
            {slot && Object.keys(slot.levels).length > 0 && (
              <button
                aria-pressed={timeTrial}
                onClick={() => useAppStore.getState().setTimeTrial(!timeTrial)}
              >
                計時挑戰：{timeTrial ? '開' : '關'}
              </button>
            )}
            {cleared('w6-boss') && (
              <button onClick={() => useAppStore.getState().startBossRush(selected)}>
                BOSS 連戰
              </button>
            )}
            {darkOpen && (
              <button onClick={() => setSelected(darkSide ? MAIN_NODE_COUNT - 1 : MAIN_NODE_COUNT)}>
                {darkSide ? '回到星球正面' : '前往暗面星'}
              </button>
            )}
            {slot && cleared('w6-boss') && !darkOpen && (
              <span>
                警徽碎片 {totalShards(slot)} / {MAX_SHARDS}
              </span>
            )}
          </div>
          <span className="map-hint">←→ 選擇 · Enter 進入 · Esc 返回</span>
          {coop && <CoopKeys className="map-coop" />}
          {timeTrial && (
            <TrialBoard levelId={node.id} character={character} className="map-trial" />
          )}
        </div>
        {story && (
          <CutscenePlayer
            key={story}
            scriptId={story}
            onDone={() => {
              setEnding(story === 'ending')
              // 新遊戲：前傳播完接序章
              setStory(story === 'prequel' && !hasSeen(slot, 'prologue') ? 'prologue' : null)
              if (pendingLevel) useAppStore.getState().startLevel(pendingLevel)
            }}
          />
        )}
        {picking && (
          <div className="pause-menu">
            <div className="pause-card title-menu wide">
              <CharacterPicker slot={slot} index={activeSlot} onBack={() => setPicking(false)} />
            </div>
          </div>
        )}
        {ending && <Ending onDone={() => setEnding(false)} />}
        {showAchievements && slot && (
          <AchievementList slot={slot} onClose={() => setShowAchievements(false)} />
        )}
        {replaying && <StoryReplay onClose={() => setReplaying(false)} />}
      </div>
    </div>
  )
}
