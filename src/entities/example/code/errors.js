import { thread, shutdown } from '@threadlyjs/core'

const readName = thread((text) => {
  const row = JSON.parse(text)
  if (!row.name) throw new TypeError('Missing name')
  return row.name
})

for (const text of ['{"name":"Ada"}', '{}', '{"name":"Lin"}']) {
  try {
    console.log('Read:', await readName(text))
  } catch (error) {
    // A failed call does not kill the worker.
    console.warn(error.name, error.message)
  }
}

await shutdown()
