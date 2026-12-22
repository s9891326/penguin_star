import { useEffect, useState } from 'react'
import { EventBus, Events } from '../bridge/EventBus'
import { RUSH_FIGHTS } from '../game/systems/bossRush'
import { formatTime } from '../game/systems/levelRun'
import type { LevelResultData } from '../game/systems/levelRun'
import { achievementFlag, earnedFeats, newAchievements } from '../store/achievements'
import type { Achievement } from '../store/achievements'
import { useAppStore } from '../store/appStore'
import { LEVEL_NODES } from '../game/levels/worlds'
import { useLeaderboardStore } from '../store/leaderboardStore'
import { selectActiveSlot, useProgressStore } from '../store/progressStore'
import { useSessionStore } from '../store/sessionStore'
import { TrialBoard } from './TrialBoard'

const SHARD_SLOTS = [1, 2, 3]

/** 關卡結算畫面：星星、警徽碎片、時間。踩到終點、victory 動畫播完後出現。 */
export function LevelResult() {
  const [result, setResult] = useState<LevelResultData | null>(null)

  /** 計時挑戰的名次；null = 沒進榜 */
  const [rank, setRank] = useState<number | null>(null)
  /** 這次新達成的成就 */
  const [earned, setEarned] = useState<Achievement[]>([])
  const character = useSessionStore((s) => s.character)
  const playing = useAppStore((s) => s.levelId)
  const inCampaign = playing !== null

  useEffect(() => {
    const onComplete = (r: LevelResultData) => {
      setResult(r)
      // 從世界地圖進來的關卡才寫進存檔
      const { levelId } = useAppStore.getState()
      if (levelId && r.rush !== undefined) {
        // BOSS 連戰只記排行榜，而且要全部打倒
        const { character } = useSessionStore.getState()
        const won = r.rush === RUSH_FIGHTS.length
        setRank(won ? useLeaderboardStore.getState().add(levelId, character, r.time) : null)
      } else if (levelId) {
        if (r.timeTrial)
          setRank(
            useLeaderboardStore
              .getState()
              .add(levelId, useSessionStore.getState().character, r.time),
          )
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
      // 進度都寫進存檔之後才判斷成就
      const slot = selectActiveSlot(useProgressStore.getState())
      if (levelId && slot) {
        const fresh = newAchievements(slot, earnedFeats(levelId, r))
        for (const a of fresh) useProgressStore.getState().setFlag(achievementFlag(a.id))
        setEarned(fresh)
      }
    }
    EventBus.on(Events.LevelComplete, onComplete)
    return () => {
      EventBus.off(Events.LevelComplete, onComplete)
    }
  }, [])

  if (!result) return null
  const { rush } = result
  const rushFailed = rush !== undefined && rush < RUSH_FIGHTS.length
  const toEnding = result.final && inCampaign && !result.timeTrial
  // 三顆大星星只給完整的過關：碎片收齊、拿到王關獎勵、或連戰全勝
  const celebrate =
    rush !== undefined
      ? !rushFailed
      : result.final || result.aurora || result.darkBadge || result.shards.length === 3

  return (
    <div className="pause-menu">
      <div className="pause-card result-card">
        {celebrate && (
          <img
            className="result-stars"
            src={`${import.meta.env.BASE_URL}art/ui/stars.webp`}
            alt=""
          />
        )}
        <h2>
          {rushFailed ? (
            '挑戰結束'
          ) : (
            <>
              {rush === undefined ? '過關' : '連戰成功'}
              <span className="bang">！</span>
            </>
          )}
        </h2>
        <div className="result-row">
          <span>{rush === undefined ? '星星' : '打倒 BOSS'}</span>
          <b>{rush === undefined ? `× ${result.stars}` : `${rush} / ${RUSH_FIGHTS.length}`}</b>
        </div>
        {result.final || rush !== undefined ? null : result.darkBadge ? (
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
        {result.timeTrial && playing && (
          <>
            <div className="result-row">
              <span>名次</span>
              <b>
                {rushFailed ? '全部打倒才列入' : rank === null ? '沒進前 5 名' : `第 ${rank} 名`}
              </b>
            </div>
            <TrialBoard levelId={playing} character={character} highlight={rank} />
          </>
        )}
        {earned.length > 0 && (
          <div className="result-row result-achievements">
            <span>新成就</span>
            <b>★ {earned.map((a) => a.name).join('、')}</b>
          </div>
        )}
        {/* 破關：直接回地圖看結局（地圖會自動播） */}
        {!toEnding && (
          <button
            onClick={() => {
              setResult(null)
              EventBus.emit(Events.RestartRequest)
            }}
          >
            {rush === undefined ? '再玩一次' : '再挑戰一次'}
          </button>
        )}
        <button
          disabled={!inCampaign}
          title={inCampaign ? undefined : '只有從世界地圖進入的關卡才能回地圖'}
          onClick={() => useAppStore.getState().leaveLevel(!result.timeTrial)}
        >
          {toEnding ? '看結局' : '回地圖'}
        </button>
      </div>
    </div>
  )
}
