import { chromium } from 'playwright'

const BASE = 'https://mirakbar20.github.io/hitvale/'

const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU' })
const page = await ctx.newPage()
const failures: string[] = []
page.on('pageerror', (e) => failures.push(`pageerror: ${String(e)}`))
await page.goto(BASE, { waitUntil: 'load' })
await page.waitForTimeout(2500)

const sw = await page.evaluate(async () => {
  if (!('serviceWorker' in navigator)) return 'unsupported'
  const reg = await navigator.serviceWorker.getRegistration()
  if (!reg) return 'none'
  await Promise.race([
    navigator.serviceWorker.ready.then(() => undefined),
    new Promise((r) => setTimeout(r, 4000)),
  ])
  return reg.active ? 'active' : 'waiting'
})
if (sw !== 'active') failures.push(`service worker on Pages: ${sw}`)

const manifestOk = await page.evaluate(async () => {
  const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')
  if (!link) return 'missing'
  const res = await fetch(link.href)
  if (!res.ok) return `status ${res.status}`
  const m = await res.json()
  return m.display === 'standalone' && m.icons?.length >= 3 ? 'ok' : 'bad'
})
if (manifestOk !== 'ok') failures.push(`manifest: ${manifestOk}`)

const text = await page.locator('body').innerText()
if (!/hitvale/i.test(text)) failures.push('app did not render')

await page.screenshot({ path: 'qa/m9-live.png', fullPage: false })
await ctx.close()
await browser.close()

for (const f of failures) console.log(`FAIL ${f}`)
console.log(`\nLive failures: ${failures.length}`)
process.exit(failures.length ? 1 : 0)
