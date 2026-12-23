import { expect, test } from '@playwright/test'

test('formatting is undoable, respects invalid input and never runs a shared draft', async ({
  page,
}) => {
  const code = 'const answer={value:42};console.log(answer.value)'
  await page.goto('./#/first-worker?' + new URLSearchParams({ code }))
  const format = page.getByRole('button', { name: 'Format code' })
  const lines = page.locator('.view-lines')
  await format.click()
  await expect(lines).toContainText('const answer = { value: 42 }')
  await expect(page.getByRole('status')).toHaveText('Ready')
  await expect(page.locator('.monaco-editor :focus')).toBeAttached()
  await page.keyboard.press('ControlOrMeta+z')
  await expect(lines).toContainText('answer={value:42}')
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.insertText('const broken = )')
  await format.click()
  await expect(page.locator('.editor-status')).toContainText('Check syntax on line 1')
  await expect(lines).toContainText('const broken = )')
})
test('keyboard formatting works in TypeScript and generated code stays read-only', async ({
  page,
}) => {
  await page.goto('./#/typed')
  await expect(page.getByRole('status')).toHaveText('Completed')
  await page.getByRole('button', { name: 'worker.js' }).click()
  await expect(page.getByRole('button', { name: 'Format code' })).toHaveCount(0)
  await page.getByRole('button', { name: /main.ts/ }).click()
  await page.locator('.view-lines').click()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.insertText('const value:number=42;console.log(value)')
  await page.keyboard.press('Alt+Shift+f')
  await expect(page.locator('.view-lines')).toContainText('const value: number = 42')
  await page.keyboard.press('ControlOrMeta+Enter')
  await expect(page.getByRole('log')).toContainText('42')
})

test('example filters, wider editor and a reversible first experiment', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('status')).toHaveText('Completed')
  const sidebar = page.getByRole('navigation', { name: 'Examples' })
  await sidebar.getByRole('button', { name: 'Demos' }).click()
  await expect(sidebar.locator('.groups a')).toHaveCount(7)
  await sidebar.getByRole('searchbox').fill('zzzz')
  await sidebar.getByText('Clear filters').click()
  await expect(sidebar.locator('.groups a')).toHaveCount(29)
  await sidebar.getByRole('button', { name: 'Code', exact: true }).click()
  await expect(sidebar.locator('.groups a')).toHaveCount(22)
  await page.getByRole('button', { name: 'Toggle examples' }).click()
  await expect(sidebar).toBeHidden()
  await page.getByRole('button', { name: 'Reverse inputs' }).click()
  await expect(page.getByRole('status')).toHaveText('Code changed')
  await page.getByRole('button', { name: /Run code/ }).click()
  await expect(page.getByRole('log')).toHaveText(/^fib\(36\).*fib\(32\)/s)
  await page.getByRole('button', { name: 'Reverse inputs' }).click()
  await expect(page.getByRole('button', { name: 'Reset example' })).toBeDisabled()
})

test('search combines code terms and opens the first matching example', async ({ page }) => {
  await page.goto('./')
  const search = page.getByRole('searchbox')
  await search.fill('pipeline workers.batch')
  await expect(page.getByRole('navigation', { name: 'Examples' }).locator('.groups a')).toHaveCount(
    1,
  )
  await search.press('Escape')
  await expect(search).toHaveValue('')
  await search.fill('workers.batch')
  await search.press('Enter')
  await expect(page).toHaveURL(/#\/pipeline$/)
  await expect(page.locator('.trace-row[data-state=result]')).toHaveCount(4)
  await expect(page.getByRole('log')).toContainText('One batch')
  await expect(page.locator('.trace-row')).toHaveCount(4)
  for (const i of [1, 2]) {
    const row = page.locator('.trace-row').nth(i)
    await expect(row).toContainText('W1')
    await row.click()
    await expect(page.locator('.detail')).toContainText('Worker')
  }
})

test('the editor can be resized and restored without losing code', async ({ page }) => {
  await page.goto('./')
  const editor = page.getByRole('region', { name: 'Code' })
  const divider = page.getByRole('separator', { name: 'Editor width' })
  const initial = await editor.evaluate((el) => el.clientWidth)
  await divider.press('ArrowRight')
  await expect.poll(() => editor.evaluate((el) => el.clientWidth)).toBeGreaterThan(initial)
  await divider.press('Enter')
  await expect.poll(() => editor.evaluate((el) => el.clientWidth)).toBe(initial)
  await expect(page.locator('.view-lines')).toContainText('fibonacci')
})
