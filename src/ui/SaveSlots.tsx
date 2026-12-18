import { useState } from 'react'
import { LEVEL_NODES } from '../game/levels/worlds'
import { useAppStore } from '../store/appStore'
import { openSlot } from '../store/flow'
import { SLOT_COUNT, totalShards } from '../store/progressLogic'
import type { SaveSlot } from '../store/progressLogic'
import { useProgressStore } from '../store/progressStore'

const LEVEL_COUNT = LEVEL_NODES.filter((n) => n.kind === 'level').length
const MAX_SHARDS = LEVEL_COUNT * 3

function SlotSummary({ slot }: { slot: SaveSlot }) {
  const cleared = Object.keys(slot.levels).length
  return (
    <>
      <span>
        已通關 {cleared} / {LEVEL_NODES.length}
      </span>
      <span>
        警徽碎片 {totalShards(slot)} / {MAX_SHARDS}
      </span>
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
