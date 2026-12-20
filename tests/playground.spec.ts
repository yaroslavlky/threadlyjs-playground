import { expect, test, type Page } from '@playwright/test'

const cases = [
  ['first-worker', 3, 'fib(32) = 2178309', 'fib(36) = 14930352'],
  ['captures', 3, '$125 → $150 with tax', '$210 → $252 with tax'],
  ['errors', 3, 'TypeError Missing name', 'Read: Lin'],
  ['parallel', 4, '1000000: 78498', '200000: 17984'],
  ['pool', 4, '"queued": 2', '3700', '"queued": 0'],
  ['transfer', 2, 'After copying: 1048576', 'After transfer: 0', 'Sum in worker: 2097152'],
  ['cancellation', 2, 'Search cancelled: Superseded', 'Results for threadly'],
  ['deadlines', 2, 'TimeoutError Task timed out', 'Pool still works: Finished in 5 ms'],
  ['actors', 5, 'Cart sizes:', 'Total: $13'],
  ['histogram', 6, 'Pixels: 393216', '224 █'],
] as const

for (const [id, tasks, ...output] of cases) {
  test(id + ' compiles and dispatches tasks to real workers', async ({ page }) => {
    await page.goto('./#/' + id)
    await expect(page.getByRole('status')).toHaveText('Completed')
    await expect(page.getByRole('button', { name: 'worker.js' })).toBeVisible()
    await expect(page.locator('.worker-node').first()).toBeVisible()
    await expect(page.locator('dd').nth(1)).toHaveText(String(tasks))
    for (const text of output) await expect(page.getByRole('log')).toContainText(text)
  })
}

async function edit(page: Page, source: string) {
  await page.locator('.monaco-editor .view-lines').click()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.insertText(source)
  await page.keyboard.press('ControlOrMeta+Enter')
}

test('editing, worker logs, generated code, draft, sharing and reset', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-write', 'clipboard-read'])
  await page.goto('./')
  await expect(page.getByRole('status')).toHaveText('Completed')
  await edit(
    page,
    `import {thread} from '@threadlyjs/core'
const double = thread(n => {
  console.log('called with', n)
  return n * 2
})
console.log('answer', await double(21))`,
  )
  const log = page.getByRole('log')
  await expect(log).toContainText('W1 called with 21')
  await expect(log).toContainText('answer 42')
  await page.getByRole('button', { name: 'worker.js' }).click()
  await expect(page.locator('.view-lines')).toContainText('_expose')
  await page.getByRole('button', { name: 'main.js' }).click()
  await page.getByRole('button', { name: 'Share code' }).click()
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
  const url = await page.evaluate(() => navigator.clipboard.readText())
  await page.reload()
  await expect(page.getByRole('status')).toHaveText('Ready')
  await expect(page.locator('.view-lines')).toContainText('double')
  await page.getByRole('button', { name: 'Reset example' }).click()
  await expect(log).toContainText('14930352')
  await page.goto(url)
  await expect(page.getByRole('status')).toHaveText('Ready')
  await page.getByRole('button', { name: /Run code/ }).click()
  await expect(log).toContainText('answer 42')
  await page.getByRole('button', { name: 'Clear console' }).click()
  await expect(log).not.toContainText('answer')
})

test('syntax error, stop an infinite loop and recover', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('status')).toHaveText('Completed')
  await edit(page, 'const broken = )')
  await expect(page.getByRole('status')).toHaveText('Failed')
  await expect(page.getByRole('log')).toContainText('Unexpected token')
  await edit(page, "console.log('started'); while(true){}")
  await expect(page.getByRole('log')).toContainText('started')
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByRole('status')).toHaveText('Stopped')
  await expect(page.locator('iframe')).toHaveCount(0)
  await edit(page, "console.log('recovered')")
  await expect(page.getByRole('log')).toContainText('recovered')
})

test('shared code runs only on request, outside the app origin', async ({ page }) => {
  const code = `console.log('origin', self.origin, typeof document, typeof localStorage)
postMessage({type: 'done', duration: 0})
try {
  await fetch('https://example.invalid/')
} catch {
  console.log('fetch blocked')
}`
  await page.goto('./#/pool?' + new URLSearchParams({ code }))
  await expect(page.getByRole('status')).toHaveText('Ready')
  await expect(page.locator('.view-lines')).toContainText('fetch')
  await page.getByRole('button', { name: /Run code/ }).click()
  await expect(page.getByRole('log')).toContainText('origin null undefined undefined')
  await expect(page.getByRole('log')).toContainText('fetch blocked')
  await expect(page.getByRole('status')).toHaveText('Completed')
})

test('mobile search and example navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./')
  await page.getByRole('button', { name: 'Open examples' }).click()
  await page.getByRole('searchbox').fill('pool')
  await page.getByRole('link', { name: 'Worker pools' }).click()
  await expect(page.getByRole('heading', { name: 'Worker pools' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Code' })).toBeVisible()
  await page.getByRole('button', { name: 'Results', exact: true }).click()
  await expect(page.getByRole('log')).toContainText('Matches')
  await page.getByRole('button', { name: 'Source', exact: true }).click()
  await page.getByRole('button', { name: /Run code/ }).click()
  await expect(page.getByRole('log')).toContainText('Matches')
  await expect(page.getByRole('dialog')).not.toBeVisible()
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
})
