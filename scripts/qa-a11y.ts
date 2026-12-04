import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'

const URL = process.env.QA_URL ?? 'http://localhost:4173/hitvale/'
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
const page = await ctx.newPage()
await page.goto(URL, { waitUntil: 'networkidle' })
await page.evaluate(() => localStorage.setItem('hitvale-onboarded', '1'))
await page.reload({ waitUntil: 'networkidle' })

const tabs = await page.locator('.bottom-nav button').all()
const names = ['office', 'studio', 'releases', 'tour', 'staff', 'artist', 'report']
for (let i = 0; i < tabs.length; i += 1) {
  await tabs[i].click()
  await page.waitForTimeout(250)
  await page.screenshot({ path: `qa/tab-${names[i]}-390.png`, fullPage: true })
}

await tabs[0].click()
await page.waitForTimeout(200)

for (const width of [390, 768]) {
  await page.setViewportSize({ width, height: 900 })
  await page.waitForTimeout(200)
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  const v = results.violations
  console.log(`\n=== axe @ ${width}px: ${v.length} violations ===`)
  for (const viol of v) {
    console.log(`[${viol.impact}] ${viol.id}: ${viol.help} (${viol.nodes.length} nodes)`)
    for (const n of viol.nodes.slice(0, 3)) console.log('   ', n.target.join(' '), '—', n.failureSummary?.split('\n')[1]?.trim())
  }
}

await browser.close()
