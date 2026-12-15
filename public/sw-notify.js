// Imported into the generated service worker (see vite.config.ts).
// Tapping a reminder focuses Setly if it is open, otherwise opens it, then goes to the guided session.
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = new URL((event.notification.data && event.notification.data.url) || '#/session', self.registration.scope).href
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (windows) => {
      for (const client of windows) {
        if (client.url.startsWith(self.registration.scope)) {
          await client.focus()
          if ('navigate' in client) await client.navigate(target)
          return
        }
      }
      return self.clients.openWindow(target)
    }),
  )
})
