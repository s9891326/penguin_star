import { PenguinCanvas } from './PenguinCanvas'

/** 載入畫面：走路的企鵝 + 進度條（progress 0~1）。 */
export function LoadingScreen({ progress }: { progress: number }) {
  const percent = Math.round(progress * 100)
  return (
    <div className="loading-screen">
      <PenguinCanvas action="walk" className="loading-penguin" />
      <div className="loading-track" role="progressbar" aria-valuenow={percent}>
        <div style={{ width: `${percent}%` }} />
      </div>
      <span>載入中… {percent}%</span>
    </div>
  )
}
