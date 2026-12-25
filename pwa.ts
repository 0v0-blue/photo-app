import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'

const ICONS = ['apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable.png']

/** 홈 화면 앱 정보와, 처음 연 뒤 오프라인에서도 열리게 하는 서비스 워커를 만든다. */
export function pwa(name: string): Plugin {
  return {
    name: 'pwa',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const emit = (fileName: string, source: string) => this.emitFile({ type: 'asset', fileName, source })
      const manifest = JSON.stringify({
        name,
        short_name: name,
        lang: 'ko',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#e9f7f7',
        theme_color: '#e9f7f7',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      })
      const worker = readFileSync('sw.template.js', 'utf8')

      // 내용이 하나라도 바뀌면 버전이 달라져서 새로 받는다.
      const hash = createHash('sha256').update(manifest).update(worker)
      for (const file of Object.values(bundle)) hash.update(file.type === 'chunk' ? file.code : file.source)
      for (const icon of ICONS) hash.update(readFileSync(`public/${icon}`))

      const files = Object.keys(bundle).filter((f) => f !== 'index.html')
      const list = ['./', ...files, ...ICONS, 'manifest.webmanifest']
      emit('manifest.webmanifest', manifest)
      emit('sw.js', worker.replace('__VERSION__', hash.digest('hex').slice(0, 12)).replace('__FILES__', JSON.stringify(list)))
      emit('font-license.txt', readFileSync('src/fonts/LICENSE.txt', 'utf8'))
    },
  }
}
