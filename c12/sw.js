// 離線快取：首次上線開啟即快取全部檔案，之後可完全離線使用；聽過的語音另外保存，離線也能再聽
const PRE = 'gzpc12-', CACHE = PRE + '3482e835', AUC = 'gzau-1', AUMAX = 1500, OLD = ["gzc12-5549363d"];
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
const HOME = new URL('./', self.location).pathname;
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
// 只清除本 App 自己的舊快取（同網域另有其他 App 的快取不可動）
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => (k.startsWith(PRE) && k !== CACHE) || OLD.includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// 語音：先用已保存的，沒有才下載；只保存成功的檔案，超過上限先刪最早的
async function audio(req) {
  const c = await caches.open(AUC), hit = await c.match(req.url); if (hit) return hit;
  const r = await fetch(req);
  if (r.ok && r.status === 200 && r.type !== 'opaque') { const k = r.clone(); c.put(req.url, k).then(() => c.keys()).then(ks => ks.length > AUMAX ? Promise.all(ks.slice(0, ks.length - AUMAX + 100).map(x => c.delete(x))) : 0).catch(() => {}); }
  return r;
}
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET') return;
  const u = new URL(q.url);
  if ((/\.workers\.dev$/.test(u.hostname) && u.pathname.startsWith('/b/')) || u.pathname.includes('/au/hq_sil_')) { if (!q.headers.has('range')) e.respondWith(audio(q)); return; }
  if (u.origin !== location.origin || u.pathname.includes('/gz-pro/au/')) return;
  // 網頁檔案：網路優先；失敗、伺服器異常或 6 秒沒回應就用已保存的版本
  const key = u.origin + u.pathname;
  const net = fetch(q).then(r => { if (r.ok && r.type === 'basic') { const k = r.clone(); caches.open(CACHE).then(c => c.put(key, k)).catch(() => {}); } return r; });
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const saved = async () => (await caches.open(CACHE).then(c => c.match(key))) || (q.mode === 'navigate' && [HOME, HOME + 'index.html'].includes(u.pathname) ? caches.open(CACHE).then(c => c.match('./index.html')) : undefined);
    let r = null; try { r = await Promise.race([net, new Promise(f => setTimeout(f, 6000))]); } catch (x) {}
    if (r && r.status < 500) return r;
    return (await saved()) || r || net;
  })());
});
