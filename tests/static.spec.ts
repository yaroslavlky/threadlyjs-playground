import { test, expect } from '@playwright/test'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'

// Serve the built assets without Vite's COOP/COEP, as on GitHub Pages.
test('shared lab can open in its own isolated tab on static hosting', async ({ page }) => {
  const prefix = '/threadlyjs-playground/'
  let legacy = true
  const server = createServer(async (req, res) => {
    const path = new URL(req.url!, 'http://localhost').pathname
    if (!path.startsWith(prefix)) {
      res.writeHead(404).end()
      return
    }
    const name = path.slice(prefix.length) + (path.endsWith('/') ? 'index.html' : '')
    try {
      // A returning visitor has the previous policy, which only isolated the memory demos.
      if (name === 'labs/isolation.js' && legacy) {
        res
          .writeHead(200, { 'Content-Type': 'text/javascript' })
          .end('self.addEventListener("fetch", () => {})')
        return
      }
      const data = await readFile('dist/' + name)
      const type = name.endsWith('.html')
        ? 'text/html'
        : name.endsWith('.css')
          ? 'text/css'
          : 'text/javascript'
      res.writeHead(200, { 'Content-Type': type }).end(data)
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  try {
    const url = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + prefix
    await page.goto(url + '#/dom')
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.register('./labs/isolation.js', {
        scope: './labs/',
      })
      const worker = registration.installing ?? registration.waiting ?? registration.active!
      if (worker.state !== 'activated') {
        await new Promise<void>((resolve) => {
          worker.addEventListener('statechange', () => {
            if (worker.state === 'activated') resolve()
          })
        })
      }
    })
    legacy = false
    const returning = await page.context().newPage()
    await returning.goto(url + 'labs/?lab=dom')
    await expect(returning.locator('output')).toHaveText('10 words · 9 unique')
    await returning.close()
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration('./labs/')
      await registration?.unregister()
    })
    await page.goto(url + '#/memory')
    await expect(page.frameLocator('iframe.lab').locator('body')).toContainText('Open isolated lab')
    const [tab] = await Promise.all([
      page.waitForEvent('popup'),
      page.getByText('Isolated lab', { exact: true }).click(),
    ])
    await expect(tab.locator('body')).toContainText('Atomic: 1000', { timeout: 35000 })
    expect(await tab.evaluate(() => crossOriginIsolated)).toBe(true)
    expect(await page.evaluate(() => crossOriginIsolated)).toBe(false)
    await tab.goto(url + 'labs/?lab=particles')
    await expect(tab.locator('body')).toContainText('512 particles', { timeout: 35000 })
    await tab.goto(url + 'labs/?lab=dom')
    await expect(tab.locator('output')).toHaveText('10 words · 9 unique')
    await tab.locator('textarea').fill('Threadly runs Threadly')
    await tab.getByRole('button', { name: 'Analyze text' }).click()
    await expect(tab.locator('output')).toHaveText('3 words · 2 unique')
    await tab.close()
  } finally {
    server.closeAllConnections()
    server.close()
  }
})
