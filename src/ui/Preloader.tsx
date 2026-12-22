import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import files from 'virtual:preload-list'
import { LoadingScreen } from './LoadingScreen'

const BASE = import.meta.env.BASE_URL

/** 開遊戲前先把常用圖片抓進瀏覽器快取；單一檔案失敗不擋遊戲。 */
export function Preloader({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState(0)

  useEffect(() => {
    let alive = true
    let count = 0
    for (const file of files) {
      const img = new Image()
      img.onload = img.onerror = () => {
        count += 1
        if (alive) setLoaded(count)
      }
      img.src = `${BASE}${file}`
    }
    return () => {
      alive = false
    }
  }, [])

  if (loaded < files.length) return <LoadingScreen progress={loaded / files.length} />
  return children
}
