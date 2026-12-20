import { thread, taskSignal, shutdown } from '@threadlyjs/core'

const search = thread(async (query) => {
  const signal = taskSignal()
  for (let page = 1; page <= 10; page++) {
    await new Promise((resolve) => setTimeout(resolve, 30))
    signal.throwIfAborted()
  }
  return 'Results for ' + query
})

const controller = new AbortController()
const pending = search.run(['thr'], {
  signal: controller.signal,
})

const abortMs = 120
setTimeout(() => controller.abort('Superseded'), abortMs)

try {
  console.log(await pending)
} catch (reason) {
  console.warn('Search cancelled:', reason)
}

console.log(await search('threadly'))
await shutdown()
