import { useEffect, useState } from 'react'
import { EventBus, Events } from '../bridge/EventBus'
import { formatTime } from '../game/systems/levelRun'
import type { LevelResultData } from '../game/systems/levelRun'
import { useAppStore } from '../store/appStore'
import { LEVEL_NODES } from '../game/levels/worlds'
import { useProgressStore } from '../store/progressStore'
import { useSessionStore } from '../store/sessionStore'

const SHARD_SLOTS = [1, 2, 3]

/** 關卡結算畫面：星星、警徽碎片、時間。踩到終點、victory 動畫播完後出現。 */
export function LevelResult() {
  const [result, setResult] = useState<LevelResultData | null>(null)

  const inCampaign = useAppStore((s) => s.levelId !== null)

  useEffect(() => {
    const onComplete = (r: LevelResultData) => {
      setResult(r)
      // 從世界地圖進來的關卡才寫進存檔
      const { levelId } = useAppStore.getState()
      if (levelId) {
        useProgressStore
          .getState()
          .recordClear(
            levelId,
            { ...r, time: r.coop ? null : r.time },
            useSessionStore.getState().character,
          )
        const world = LEVEL_NODES.find((n) => n.id === levelId)?.world
        if (r.aurora && world) useProgressStore.getState().addAuroraShard(world)
        if (r.darkBadge) useProgressStore.getState().setFlag('darkBadge')
        if (r.final) {
          useProgressStore.getState().setFlag('blackPenguinUnlocked')
          useProgressStore.getState().unlockCharacter('black')
        }
      }
    }
    EventBus.on(Events.LevelComplete, onComplete)
    return () => {
      EventBus.off(Events.LevelComplete, onComplete)
    }
  }, [])

  if (!result) return null

  return (
    <div className="pause-menu">
      <div className="pause-card result-card">
        <h2>過關！</h2>
        <div className="result-row">
          <span>星星</span>
          <b>× {result.stars}</b>
        </div>
        {result.final ? null : result.darkBadge ? (
          <div className="result-row">
            <span>暗星徽章</span>
            <b className="result-aurora">✦ 取得！</b>
          </div>
        ) : result.aurora ? (
          <div className="result-row">
            <span>極光碎片</span>
            <b className="result-aurora">✦ 取得！</b>
          </div>
        ) : (
          <div className="result-row">
            <span>警徽碎片</span>
            <b className="result-shards" aria-label={`警徽碎片 ${result.shards.length} / 3`}>
              {SHARD_SLOTS.map((i) => (
                <span key={i} className={result.shards.includes(i) ? 'shard got' : 'shard'}>
                  ★
                </span>
              ))}
            </b>
          </div>
        )}
        <div className="result-row">
          <span>{result.coop ? '時間（雙人不列入最佳）' : '時間'}</span>
          <b>{formatTime(result.time)}</b>
        </div>
        {/* 破關：直接回地圖看結局（地圖會自動播） */}
        {!(result.final && inCampaign) && (
          <button
            onClick={() => {
              setResult(null)
              EventBus.emit(Events.RestartRequest)
            }}
          >
            再玩一次
          </button>
        )}
        <button
          disabled={!inCampaign}
          title={inCampaign ? undefined : '只有從世界地圖進入的關卡才能回地圖'}
          onClick={() => useAppStore.getState().leaveLevel(true)}
        >
          {result.final && inCampaign ? '看結局' : '回地圖'}
        </button>
      </div>
    </div>
  )
}
