import { defineConfig } from '@playwright/test'

// 用電腦上已安裝的 Chrome，不另外下載瀏覽器
export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts', // 不叫 *.spec.ts，免得 vitest 也撿去跑
  timeout: 60_000,
  use: { baseURL: 'http://localhost:5199', channel: 'chrome' },
  webServer: {
    command: 'npm run dev -- --port 5199 --strictPort',
    url: 'http://localhost:5199',
  },
})
