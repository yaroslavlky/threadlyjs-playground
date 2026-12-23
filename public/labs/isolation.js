// Apply the expanded lab list to tabs still using the previous policy.
self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()))

// Scope is /labs/. Only isolate standalone demos that require shared memory and their same-origin
// worker scripts. The editor and embedded previews keep their original headers.
self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  const document =
    request.mode === 'navigate' &&
    request.destination === 'document' &&
    ['memory', 'particles', 'dom'].includes(url.searchParams.get('lab'))
  // A dedicated worker must opt into the embedder policy of its creator too.
  if (!document && request.destination !== 'worker') return
  event.respondWith(
    fetch(request).then((response) => {
      if (!response.ok || response.type !== 'basic') return response
      const headers = new Headers(response.headers)
      if (document) headers.set('Cross-Origin-Opener-Policy', 'same-origin')
      headers.set('Cross-Origin-Embedder-Policy', 'require-corp')
      return new Response(response.body, { status: response.status, headers })
    }),
  )
})
