import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages 项目站点地址为 https://<user>.github.io/<repo>/，
// 因此生产构建需要带上仓库名前缀；本地开发仍使用根路径。
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/playground/' : '/',
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
}))
