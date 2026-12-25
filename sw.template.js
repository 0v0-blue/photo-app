// 빌드할 때 pwa.ts가 버전과 파일 목록을 채워 넣는다.
const FILES = __FILES__
// 같은 github.io 주소를 쓰는 다른 앱의 캐시와 섞이지 않게 경로를 이름에 넣는다.
const PREFIX = `photo-app:${new URL(self.registration.scope).pathname}:`
const CACHE = `${PREFIX}__VERSION__`

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  const key = request.mode === 'navigate' ? './' : request
  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(key))
      .then((hit) => hit ?? fetch(request)),
  )
})
