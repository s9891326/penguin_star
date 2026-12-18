import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // 相對路徑：GitHub Pages 的 /<repo>/ 子路徑與本機都能用（程式端以 import.meta.env.BASE_URL 組資源網址）
  base: './',
  plugins: [react()],
})
