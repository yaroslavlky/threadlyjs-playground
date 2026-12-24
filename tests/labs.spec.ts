import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { unzipSync, strFromU8 } from 'fflate'

const cases = [
  ['typed', 'Matching orders: 3700'],
  ['capabilities', '"transferables": true'],
  ['diagnostics', 'Allowed: true'],
  ['coordination', 'Sum of squares: 54'],
  ['lifecycle', 'POOL_CLOSED', 'Drained: 4', 'Restarted: 6'],
  ['mailbox', 'Accepted: 64', 'Actor mailbox is full', 'Next: 65'],
  ['registered', 'Registered sum: 8', 'UNKNOWN_TASK'],
  ['recovery', 'WORKER_FAILED', 'Replacement ready'],
  ['csv', 'Total units: 120000'],
  ['monte-carlo', 'Estimate of π: 3.1'],
]
for (const [id, ...output] of cases) {
  test(id + ' runs in the sandbox', async ({ page }) => {
    await page.goto('./#/' + id)
    const log = page.getByRole('log')
    for (const message of output) await expect(log).toContainText(message)
    await expect(page.getByRole('status')).toHaveText('Completed')
    await expect(page.locator('.worker-node').first()).toBeVisible()
  })
}
test('queue, transfer, rejected buffers and rerun', async ({ page }) => {
  await page.goto('./#/backpressure')
  await expect(page.getByRole('log')).toContainText('Accepted: 4')
  await expect(page.getByRole('log')).toContainText('QUEUE_FULL retained bytes: 4096')
  await expect(page.locator('[data-state=full]')).toHaveCount(2)
  await page.locator('.trace-row').nth(2).click()
  await expect(page.locator('.detail')).toContainText('4,096 B transferred')
  await expect(page.locator('.detail')).toContainText('Worker')
  await expect(page.locator('.trace-row').nth(2).locator('.track i').first()).toBeVisible()
  await page.getByRole('slider', { name: 'size' }).press('End')
  await expect(page.getByRole('status')).toHaveText('Code changed')
  await page.getByRole('button', { name: /Run code/ }).click()
  await expect(page.getByRole('log')).toContainText('Accepted: 6')
  await expect(page.locator('[data-state=full]')).toHaveCount(0)
})
test('queued timeouts are visible without a dispatch', async ({ page }) => {
  await page.goto('./#/deadlines')
  await expect(page.getByRole('status')).toHaveText('Completed')
  await expect(page.locator('[data-state=timeout]')).toHaveText(/—.*timeout/)
  await expect(page.locator('.trace-row')).toHaveCount(3)
})
test('compile diagnostics and a repaired capture', async ({ page }) => {
  const code =
    "import {thread} from '@threadlyjs/core'\nlet limit=10\nconst test=thread(n=>n<limit)\nconsole.log(await test(7))"
  await page.goto('./#/diagnostics?' + new URLSearchParams({ code }))
  await page.getByRole('button', { name: /Run code/ }).click()
  await expect(page.getByRole('log')).toContainText('Cannot capture')
  await expect(page.locator('.editor-status')).toContainText('Ln 3')
  await page.getByRole('button', { name: 'Reset example' }).click()
  await expect(page.getByRole('log')).toContainText('Allowed: true')
  await page.getByRole('button', { name: 'host.js' }).click()
  await expect(page.locator('.view-lines')).toContainText('bindTask')
})
test('helper edits, multi-file links and Vite project export', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-write', 'clipboard-read'])
  await page.goto('./#/typed')
  await expect(page.getByRole('status')).toHaveText('Completed')
  await page.getByRole('button', { name: 'orders.js' }).click()
  await page.locator('.view-lines').click()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.insertText('export function summarize(){return 42}')
  await page.keyboard.press('ControlOrMeta+Enter')
  await expect(page.getByRole('log')).toContainText('Matching orders: 42')
  await page.getByRole('button', { name: 'Share code' }).click()
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
  await page.goto(await page.evaluate(() => navigator.clipboard.readText()))
  await expect(page.getByRole('status')).toHaveText('Ready')
  await page.getByRole('button', { name: /Run code/ }).click()
  await expect(page.getByRole('log')).toContainText('Matching orders: 42')
  const download = page.waitForEvent('download')
  await page.getByText('Export Vite .zip').click()
  const files = unzipSync(await readFile(await (await download).path()))
  expect(strFromU8(files['orders.js']!)).toContain('return 42')
  expect(strFromU8(files['index.html']!)).toContain('main.ts')
  expect(strFromU8(files['vite.config.js']!)).toContain('threadly')
})
for (const [id, result] of [
  ['image', '138240 visible pixels'],
  ['fractal', '18 tiles'],
  ['particles', '512 particles'],
  ['memory', 'Atomic: 1000'],
  ['react', '3700 matches'],
  ['performance', 'Threadly warm'],
]) {
  test(id + ' interactive preview', async ({ page }) => {
    await page.goto('./#/' + id + '?code=throw+1')
    const preview = page.frameLocator('iframe.lab')
    if (id === 'performance') await preview.getByRole('button').click()
    await expect(preview.locator('body')).toContainText(result!, { timeout: 35000 })
    if (id === 'react') {
      await preview.getByText('Save query').click()
      await expect(preview.locator('body')).toContainText('Saved by reducer: 777')
      await preview.getByText('Start independent scan').click()
      await expect(preview.locator('body')).toContainText('Finished · 100% 100000')
    }
    if (id === 'memory') {
      await expect(preview.locator('body')).toContainText('Same node: true')
      await preview.getByRole('button', { name: 'Run again' }).click()
      await expect(preview.locator('body')).toContainText('Shared history · 2 runs')
    }
    if (id === 'image') {
      await preview.getByRole('slider').press('End')
      await expect(preview.locator('output')).toContainText('exposure 100')
    }
    if (id === 'fractal' || id === 'image' || id === 'particles') {
      await expect
        .poll(() =>
          preview
            .locator('canvas')
            .first()
            .evaluate((element: HTMLCanvasElement) =>
              element
                .getContext('2d')!
                .getImageData(0, 0, element.width, element.height)
                .data.some(Boolean),
            ),
        )
        .toBe(true)
    }
  })
}

test('read-only DOM demo analyzes the current input in a worker', async ({ page }) => {
  await page.goto('./#/dom')
  const preview = page.frameLocator('iframe.lab')
  await expect(preview.locator('output')).toHaveText('10 words · 9 unique')
  await preview.locator('textarea').fill('Воркер читает текст. Воркер считает слова.')
  await preview.getByRole('button', { name: 'Analyze text' }).click()
  await expect(preview.locator('output')).toHaveText('6 words · 5 unique')
  const download = page.waitForEvent('download')
  await page.getByText('Export Vite .zip').click()
  const files = unzipSync(await readFile(await (await download).path()))
  const { dependencies } = JSON.parse(strFromU8(files['package.json']!))
  expect(dependencies['@threadlyjs/browser']).toBe(dependencies['@threadlyjs/core'])
  expect(strFromU8(files['vite.config.js']!)).toContain('dom: true')
})
