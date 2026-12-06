import { chromium } from 'playwright'

const BASE = 'https://mirakbar20.github.io/hitvale/'

const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU' })
await ctx.addInitScript(() => localStorage.setItem('hitvale-onboarded', '1'))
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

if (!(await page.locator('#menu-new').count())) {
  failures.push('main menu missing on live site')
} else {
  const slotRows = await page.locator('.slot-row').count()
  if (slotRows !== 3) failures.push(`live save slots: ${slotRows}`)
  await page.screenshot({ path: 'qa/live-menu.png', fullPage: false })
  await page.locator('#menu-achievements').click()
  await page.waitForTimeout(250)
  if ((await page.locator('#ach-list .ach-card').count()) !== 13)
    failures.push('achievements screen missing on live site')
  await page.locator('#ach-back').click()
  await page.waitForTimeout(200)
  await page.locator('#menu-new').click()
  await page.waitForTimeout(300)
  if (!(await page.locator('.age-card').count())) failures.push('new game wizard missing on live site')
  if ((await page.locator('.slot-card').count()) !== 3)
    failures.push('slot picker missing on live site')
  await page.locator('#mode-challenge').click()
  await page.waitForTimeout(250)
  if ((await page.locator('.challenge-card').count()) !== 4)
    failures.push('challenge scenarios missing on live site')
  await page.locator('#mode-career').click()
  await page.waitForTimeout(150)
  await page.locator('#newgame-quick').click()
  await page.waitForTimeout(600)
  if (!(await page.locator('.topbar').count())) failures.push('quick start did not enter the game on live site')
  await page.locator('#open-calendar').click()
  await page.waitForTimeout(300)
  if ((await page.locator('.calendar-card').count()) !== 6)
    failures.push('calendar screen missing on live site')
  await page.locator('#calendar-back').click()
  await page.waitForTimeout(200)
}

await page.screenshot({ path: 'qa/m9-live.png', fullPage: false })
await ctx.close()
await browser.close()

for (const f of failures) console.log(`FAIL ${f}`)
console.log(`\nLive failures: ${failures.length}`)
process.exit(failures.length ? 1 : 0)
