/** 全螢幕切換；瀏覽器不支援（例如 iPhone Safari）就不顯示。 */
export function FullscreenButton() {
  if (!document.fullscreenEnabled) return null
  const toggle = () => {
    const done = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
    done.catch(() => {}) // 被瀏覽器拒絕就維持原狀
  }
  return <button onClick={toggle}>全螢幕切換</button>
}
