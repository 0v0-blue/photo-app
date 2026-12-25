import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// 개발 서버에서는 고친 내용이 바로 보이도록 쓰지 않는다.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {}) // 등록에 실패해도 온라인에서는 그대로 쓸 수 있다.
}
