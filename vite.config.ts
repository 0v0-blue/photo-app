import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { pwa } from './pwa.ts'
import { APP_NAME } from './src/config.ts'

export default defineConfig({
  // 상대 경로라서 GitHub Pages의 /저장소이름/ 아래에서도 그대로 작동한다.
  base: './',
  plugins: [
    react(),
    { name: 'app-name', transformIndexHtml: (html) => html.replaceAll('%APP_NAME%', APP_NAME) },
    pwa(APP_NAME),
  ],
})
