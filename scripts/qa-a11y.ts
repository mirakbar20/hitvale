import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'

const URL = process.env.QA_URL ?? 'http://localhost:4173/'
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']
const browser = await chromium.launch()
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 2,
})
const page = await ctx.newPage()

async function audit(label: string, width: number) {
  await page.setViewportSize({ width, height: 900 })
  await page.waitForTimeout(250)
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze()
  const v = results.violations
  console.log(`\n=== axe ${label} @ ${width}px: ${v.length} violations ===`)
  for (const viol of v) {
    console.log(`[${viol.impact}] ${viol.id}: ${viol.help} (${viol.nodes.length} nodes)`)
    for (const n of viol.nodes.slice(0, 3))
      console.log('   ', n.target.join(' '), '—', n.failureSummary?.split('\n')[1]?.trim())
  }
}

await page.goto(URL, { waitUntil: 'networkidle' })
await page.waitForTimeout(300)
await audit('menu', 390)
await page.setViewportSize({ width: 390, height: 844 })
await page.locator('#menu-achievements').click()
await page.waitForTimeout(250)
await audit('achievements', 390)
await page.setViewportSize({ width: 390, height: 844 })
await page.locator('#ach-back').click()
await page.waitForTimeout(200)
await page.locator('#menu-new').click()
await page.waitForTimeout(300)
await audit('new-game', 390)
await page.screenshot({ path: 'qa/a11y-newgame-390.png', fullPage: true })
await page.setViewportSize({ width: 390, height: 844 })
await page.locator('#mode-challenge').click()
await page.waitForTimeout(250)
await audit('new-game-challenge', 390)
await page.setViewportSize({ width: 390, height: 844 })
await page.locator('#mode-career').click()
await page.waitForTimeout(150)

await page.setViewportSize({ width: 390, height: 844 })
await page.locator('#newgame-quick').click()
await page.waitForTimeout(400)
await page.evaluate(() => localStorage.setItem('hitvale-onboarded', '1'))
await page.reload({ waitUntil: 'networkidle' })

const tabs = await page.locator('.bottom-nav button').all()
const names = ['office', 'studio', 'releases', 'tour', 'staff', 'artist', 'report']
for (let i = 0; i < tabs.length; i += 1) {
  await tabs[i].click()
  await page.waitForTimeout(250)
  await page.screenshot({ path: `qa/tab-${names[i]}-390.png`, fullPage: true })
  await audit(`tab-${names[i]}`, 390)
  await page.setViewportSize({ width: 390, height: 844 })
}

await tabs[0].click()
await page.waitForTimeout(200)

await page.locator('#open-calendar').click()
await page.waitForTimeout(300)
await audit('calendar', 390)
await page.screenshot({ path: 'qa/a11y-calendar-390.png', fullPage: true })
await page.setViewportSize({ width: 390, height: 844 })
await page.locator('#calendar-back').click()
await page.waitForTimeout(200)

for (const width of [390, 768]) {
  await audit('game', width)
}

await page.evaluate(() => {
  const raw = localStorage.getItem('hitvale-save-v4')
  if (!raw) return
  const game = JSON.parse(raw)
  game.relationships.producer = 20
  game.pendingEvent = { id: 'producer_session', week: 1 }
  localStorage.setItem('hitvale-save-v4', JSON.stringify(game))
})
await page.reload({ waitUntil: 'networkidle' })
await page.waitForTimeout(400)
await audit('event-scene', 390)

await browser.close()
