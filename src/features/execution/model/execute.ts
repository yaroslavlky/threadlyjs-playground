import runtime from 'virtual:threadly'
import sandbox from '../runtime/sandbox.html?raw'
import type { Program, RunEvent } from './events'

// An opaque origin keeps edited programs away from Pages cookies, storage and DOM.
// Removing the frame terminates the host and its nested workers, including tight loops.
export function execute(source: Program, receive: (event: RunEvent) => void) {
  const frame = document.createElement('iframe')
  frame.hidden = true
  frame.sandbox.add('allow-scripts')
  const { port1, port2 } = new MessageChannel()
  const timer = setTimeout(() => {
    receive({
      type: 'failed',
      message: 'Stopped after ' + source.timeout + ' seconds. Try a smaller input.',
    })
    dispose()
  }, source.timeout * 1000)

  function dispose() {
    clearTimeout(timer)
    port1.close()
    frame.remove()
  }

  port1.onmessage = ({ data }: MessageEvent<RunEvent>) => {
    receive(data)
    if (data.type === 'done' || data.type === 'failed') dispose()
  }
  frame.onload = () => {
    frame.contentWindow?.postMessage({ source, core: runtime.core, runner: runtime.runner }, '*', [
      port2,
    ])
  }
  frame.srcdoc = sandbox
  document.body.append(frame)
  return dispose
}
