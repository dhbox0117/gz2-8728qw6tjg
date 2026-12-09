// 離線快取：首次上線開啟即快取全部檔案，之後可完全離線使用
const PRE = 'gzc12-', CACHE = PRE + '47223156';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
// 只清除本 App 自己的舊快取（同網域另有其他 App 的快取不可動）
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PRE) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// 網路優先（有網路時取得最新版並更新快取），離線時改用快取
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || e.request.url.includes('/gz-pro/au/')) return;   // 語音音檔不經快取（避免 iOS 播放分段請求失敗）
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
});
