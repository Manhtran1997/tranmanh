// Sổ lãi lỗ: lưu sẵn giao diện app để mở nhanh và mở được khi mất mạng.
// Dữ liệu bảng tính (Apps Script, script.google.com) luôn lấy qua mạng, không đi qua đây.
// Đổi CACHE mỗi khi sửa icon / manifest để điện thoại tải bản mới.
const CACHE = 'sll-v3';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('sll-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // App C5 tự bán (thư mục c5/) có service worker riêng.
  if (url.pathname.startsWith(new URL('./c5/', self.registration.scope).pathname)) return;
  // Trang chính: lấy bản mới nhất khi có mạng (sửa app là điện thoại thấy ngay), mất mạng thì dùng bản đã lưu.
  // no-cache: hỏi lại GitHub mỗi lần mở (không dùng bản HTTP cache 10 phút) để bản sửa mới hiện ngay.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); }
      return res;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
