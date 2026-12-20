import { entry, pool } from '@threadlyjs/core'

function source() {
  return new Worker(new URL('./jobs.js', import.meta.url), {
    type: 'module',
  })
}

const sum = entry(source, 'sum@1')
const workers = pool({ size: 1 })

try {
  console.log(
    'Registered sum:',
    await workers.run(sum, [[3, 5]]),
  )
  try {
    await workers.run(entry(source, 'sum@2'), [[3, 5]])
  } catch (error) {
    console.warn(error.code)
  }
} finally {
  await workers.close()
}
