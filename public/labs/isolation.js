// Only top-level lab documents need isolation. Leave the editor, assets and
// embedded previews alone. Never cache requests or touch other Pages projects.
self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.mode !== 'navigate' || request.destination !== 'document') return
  const url = new URL(request.url)
  if (
    url.origin !== self.location.origin ||
    !['memory', 'particles'].includes(url.searchParams.get('lab'))
  )
    return
  event.respondWith(
    fetch(request).then((response) => {
      if (!response.ok || response.type !== 'basic') return response
      const headers = new Headers(response.headers)
      headers.set('Cross-Origin-Opener-Policy', 'same-origin')
      headers.set('Cross-Origin-Embedder-Policy', 'require-corp')
      return new Response(response.body, { status: response.status, headers })
    }),
  )
})
