import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import './lab.css'
import { capabilities } from '@threadlyjs/core'

// Only bundled samples run in this document. Never evaluate URL or editor text.
const labs = import.meta.glob('./samples/*.{js,jsx}')
const id = new URL(location.href).searchParams.get('lab')
const root = document.querySelector('#root')
const load = labs['./samples/' + id + '.js'] ?? labs['./samples/' + id + '.jsx']
function fail(reason) {
  root.textContent = String(reason)
}
window.addEventListener('unhandledrejection', (event) => fail(event.reason))
window.addEventListener('error', (event) => fail(event.message))
async function start() {
  if (!load) throw Error('Unknown experiment')
  if (['memory', 'particles', 'dom'].includes(id) && !capabilities().sharedMemory) {
    if (window.top !== window) {
      root.innerHTML = `
        <h2>This demo needs its own tab</h2>
        <p>Shared memory requires cross-origin isolation. Open the lab in a separate tab to run it here, or export the project to run it locally.</p>
        <a target="_blank" rel="noreferrer">Open isolated lab ↗</a>
      `
      root.querySelector('a').href = location.href
      return
    }
    if (!navigator.serviceWorker)
      throw Error('Shared memory unavailable. Export and run with Vite on localhost.')
    if (navigator.serviceWorker.controller) {
      // A returning visitor may still have the worker that only isolated memory labs.
      const registration = await navigator.serviceWorker.getRegistration()
      navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), {
        once: true,
      })
      await registration.update()
      if (!registration.installing && !registration.waiting)
        throw Error('Shared memory unavailable. Export and run with Vite on localhost.')
      return
    }
    await navigator.serviceWorker.register('./isolation.js', { scope: './' })
    await navigator.serviceWorker.ready
    location.reload()
    return
  }
  await load()
}
start().catch(fail)
