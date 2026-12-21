/* 吾日三省 · 离线缓存 Service Worker（EdgeOne Pages 部署版）
   首次访问缓存 index.html + bank.js，之后秒开；断网也能用。
   版本升级时改下方 CACHE 名称，旧缓存自动清理。 */
const CACHE = "wtt-v1.28.0";
const ASSETS = ["./", "./index.html", "./bank1.js", "./bank2.js"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      Promise.all(
        ASSETS.map((u) => c.add(new Request(u, { cache: "reload" })).catch(() => {}))
      )
    )
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // 不拦截跨域请求（如云端同步 API）

  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;                 // 缓存命中：直接返回（bank.js 秒开）
      return fetch(req)
        .then((res) => {
          const cp = res.clone();
          caches.open(CACHE).then((c) => c.put(req, cp));
          return res;
        })
        .catch(async () => {
          const fallback =
            (await caches.match("./index.html")) ||
            (await caches.match("./")) ||
            new Response("当前离线且无缓存，请联网后重试。", {
              status: 503,
              headers: { "Content-Type": "text/plain;charset=utf-8" }
            });
          return fallback;
        });
    })
  );
});
