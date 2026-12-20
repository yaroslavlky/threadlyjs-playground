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
  await expect(sidebar.locator('.groups a')).toHaveCount(6)
  await sidebar.getByRole('searchbox').fill('zzzz')
  await sidebar.getByText('Clear filters').click()
  await expect(sidebar.locator('.groups a')).toHaveCount(27)
  await sidebar.getByRole('button', { name: 'Code', exact: true }).click()
  await expect(sidebar.locator('.groups a')).toHaveCount(21)
  await page.getByRole('button', { name: 'Toggle examples' }).click()
  await expect(sidebar).toBeHidden()
  await page.getByRole('button', { name: 'Reverse inputs' }).click()
  await expect(page.getByRole('status')).toHaveText('Code changed')
  await page.getByRole('button', { name: /Run code/ }).click()
  await expect(page.getByRole('log')).toHaveText(/^fib\(36\).*fib\(32\)/s)
  await page.getByRole('button', { name: 'Reverse inputs' }).click()
  await expect(page.getByRole('button', { name: 'Reset example' })).toBeDisabled()
})
