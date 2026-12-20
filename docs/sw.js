self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = {}; }
  // Always show a notification (userVisibleOnly), or Safari revokes the subscription.
  event.waitUntil(self.registration.showNotification(data.title || 'Vocab Push', {
    body: data.body || '',
    icon: 'icon-180.png',
    data: { ru: data.ru || '', ro: data.ro || '' }
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const d = event.notification.data || {};
  const url = new URL('./?ru=' + encodeURIComponent(d.ru) + '&ro=' + encodeURIComponent(d.ro), self.registration.scope).href;
  event.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of list) {
      if ('navigate' in c) { await c.focus(); return c.navigate(url); }
    }
    return self.clients.openWindow(url);
  })());
});
