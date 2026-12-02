// Minimal service worker so phones can install /brief/ as an app. It caches nothing:
// every request goes straight to the network, so the dashboard is always current.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function () { /* pass through */ });
