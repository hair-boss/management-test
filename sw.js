/* HAIR BOSS Portal Service Worker (HAIR BOSS TEST) */
var CACHE_PREFIX = "hair-boss-portal-test-";
var CACHE_NAME = "hair-boss-portal-test-v1";
var PRECACHE_URLS = [
  "./app-icon.png?v=20261229",
  "./app-icon-192.png?v=20261229",
  "./manifest.json?v=20261229"
];

var OFFLINE_HTML = '<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="UTF-8" />' +
  '<meta name="viewport" content="width=device-width,initial-scale=1.0,viewport-fit=cover" />' +
  '<title>HAIR BOSS 管理系統 TEST — 離線中</title>' +
  '<style>' +
  '*{box-sizing:border-box;margin:0;padding:0}' +
  'body{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#f4f5f7;color:#181a1f;font-family:"PingFang TC","Microsoft JhengHei",-apple-system,BlinkMacSystemFont,sans-serif}' +
  '.box{width:100%;max-width:360px;background:#ffffff;border:1px solid #e2e5ec;border-radius:20px;padding:28px 22px;text-align:center;box-shadow:0 12px 32px rgba(15,23,42,0.08)}' +
  'h1{font-size:18px;margin-bottom:8px;color:#181a1f}' +
  'p{font-size:14px;line-height:1.6;color:#525866;margin-bottom:18px}' +
  'button{width:100%;padding:12px 16px;border:0;border-radius:12px;background:#181a1f;color:#ffffff;font-size:15px;font-weight:700;cursor:pointer}' +
  '</style></head><body><div class="box">' +
  '<h1>目前無法連線</h1>' +
  '<p>請確認手機或電腦網路已連線後，點擊下方按鈕重新開啟 HAIR BOSS TEST。</p>' +
  '<button type="button" onclick="location.reload()">重新連線</button>' +
  '</div></body></html>';

function isCacheableStatic(urlPath) {
  return (
    urlPath.indexOf("/app-icon.png") !== -1 ||
    urlPath.indexOf("/app-icon-192.png") !== -1 ||
    urlPath.indexOf("/manifest.json") !== -1
  );
}

self.addEventListener("install", function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(PRECACHE_URLS).catch(function () {});
    }).catch(function () {})
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) {
          return k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE_NAME;
        }).map(function (k) {
          return caches.delete(k);
        })
      );
    }).then(function () {
      return self.clients.claim();
    }).catch(function () {})
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (!req || req.method !== "GET") return;
  var url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }
  if (url.origin !== self.location.origin) return;
  var scopePath;
  try {
    scopePath = new URL(self.registration.scope).pathname;
  } catch (e) {
    scopePath = "/";
  }
  if (url.pathname.indexOf(scopePath) !== 0) return;
  if (url.pathname.slice(-6) === "/sw.js") return;

  event.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok && isCacheableStatic(url.pathname)) {
        var copy = res.clone();
        caches.open(CACHE_NAME).then(function (cache) {
          cache.put(req, copy).catch(function () {});
        }).catch(function () {});
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (cached) {
        if (cached) return cached;
        if (req.mode === "navigate") {
          return new Response(OFFLINE_HTML, {
            status: 503,
            statusText: "Service Unavailable",
            headers: { "Content-Type": "text/html; charset=utf-8" }
          });
        }
        return new Response("", { status: 504, statusText: "Offline" });
      });
    })
  );
});
