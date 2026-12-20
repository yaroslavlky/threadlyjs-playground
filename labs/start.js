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
  if (['memory', 'particles'].includes(id) && !capabilities().sharedMemory) {
    if (window.top !== window) {
      root.innerHTML =
        '<p>This frame lacks shared memory. Open the isolated lab in a new tab or export the Vite project.</p>'
      return
    }
    if (!navigator.serviceWorker || navigator.serviceWorker.controller)
      throw Error('Shared memory unavailable. Export and run with Vite on localhost.')
    await navigator.serviceWorker.register('./isolation.js', { scope: './' })
    await navigator.serviceWorker.ready
    location.reload()
    return
  }
  await load()
}
start().catch(fail)
