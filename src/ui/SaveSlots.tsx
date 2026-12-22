import { useState } from 'react'
import { MAIN_NODE_COUNT, LEVEL_NODES } from '../game/levels/worlds'
import { useAppStore } from '../store/appStore'
import { openSlot } from '../store/flow'
import {
  darkSideOpen,
  isCleared,
  MAX_SHARDS,
  SLOT_COUNT,
  totalShards,
} from '../store/progressLogic'
import type { SaveSlot } from '../store/progressLogic'
import { useProgressStore } from '../store/progressStore'

function SlotSummary({ slot }: { slot: SaveSlot }) {
  const count = (nodes: typeof LEVEL_NODES) => nodes.filter((n) => isCleared(slot, n.id)).length
  const dark = LEVEL_NODES.slice(MAIN_NODE_COUNT)
  return (
    <>
      <span>
        已通關 {count(LEVEL_NODES.slice(0, MAIN_NODE_COUNT))} / {MAIN_NODE_COUNT}
      </span>
      <span>
        警徽碎片 {totalShards(slot)} / {MAX_SHARDS}
      </span>
      {darkSideOpen(slot) && (
        <span>
          暗面星 {count(dark)} / {dark.length}
          {slot.flags.darkBadge && ' · 暗星徽章 ✦'}
        </span>
      )}
      <small>{new Date(slot.updatedAt).toLocaleString('zh-TW')}</small>
    </>
  )
}

/** 存檔欄位選擇（3 格）：空的開新遊戲、有資料就繼續，可刪除。 */
export function SaveSlots() {
  const slots = useProgressStore((s) => s.slots)
  const deleteSlot = useProgressStore((s) => s.deleteSlot)
  /** 按過一次刪除、等待確認的欄位 */
  const [confirming, setConfirming] = useState<number | null>(null)

  return (
    <div className="screen-root title-bg">
      <div className="game-frame">
        <div className="screen slots-screen">
          <h2 className="screen-title">選擇存檔</h2>
          <div className="slot-list">
            {Array.from({ length: SLOT_COUNT }, (_, i) => {
              const slot = slots[i]
              return (
                <div key={i} className={slot ? 'slot-card' : 'slot-card empty'}>
                  <b>存檔 {i + 1}</b>
                  {slot ? <SlotSummary slot={slot} /> : <span>空的存檔</span>}
                  <button onClick={() => openSlot(i)}>{slot ? '繼續' : '開始新遊戲'}</button>
                  {slot &&
                    (confirming === i ? (
                      <button
                        className="danger"
                        onClick={() => {
                          deleteSlot(i)
                          setConfirming(null)
                        }}
                      >
                        確定刪除？
                      </button>
                    ) : (
                      <button className="ghost" onClick={() => setConfirming(i)}>
                        刪除
                      </button>
                    ))}
                </div>
              )
            })}
          </div>
          <button className="back-btn" onClick={() => useAppStore.getState().go('title')}>
            返回
          </button>
        </div>
      </div>
    </div>
  )
}
