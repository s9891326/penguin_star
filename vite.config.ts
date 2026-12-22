import react from '@vitejs/plugin-react'
import { readdirSync } from 'node:fs'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'

/** 背景與劇情圖太大（約 13MB），進關卡 / 播劇情時才載 */
const PRELOAD_DIRS = ['enemies', 'items', 'penguin', 'portraits', 'tilesets']

/** virtual:preload-list = 開遊戲時要先抓的圖片清單。 */
function preloadList(): Plugin {
  const id = 'virtual:preload-list'
  return {
    name: 'preload-list',
    resolveId: (source) => (source === id ? `\0${id}` : undefined),
    load(resolved) {
      if (resolved !== `\0${id}`) return
      const files = PRELOAD_DIRS.flatMap((dir) =>
        readdirSync(new URL(`./public/art/${dir}`, import.meta.url), { recursive: true })
          .map((name) => String(name).replaceAll('\\', '/'))
          .filter((name) => name.endsWith('.png'))
          .map((name) => `art/${dir}/${name}`),
      )
      return `export default ${JSON.stringify(files)}`
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // 相對路徑：GitHub Pages 的 /<repo>/ 子路徑與本機都能用（程式端以 import.meta.env.BASE_URL 組資源網址）
  base: './',
  plugins: [react(), preloadList()],
})
