import { chromium, type Browser, type Page } from 'playwright'
import { mkdirSync } from 'node:fs'

const URL = 'http://localhost:4173/'
const OUT = 'qa'

async function enterGame(page: Page) {
  if (await page.locator('#menu-new').count()) {
    await page.locator('#menu-new').click()
    await page.locator('#newgame-quick').click()
    await page.waitForTimeout(350)
  }
}

async function main() {
  mkdirSync(OUT, { recursive: true })
  const browser: Browser = await chromium.launch()
  const failures: string[] = []

  async function session(name: string, locale: string) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      locale,
    })
    const page = await context.newPage()
    const errors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    page.on('pageerror', (err) => errors.push(String(err)))
    await page.addInitScript(() => {
      localStorage.setItem('hitvale-onboarded', '1')
    })
    await page.goto(URL)
    await page.waitForTimeout(200)
    await enterGame(page)
    await page.waitForTimeout(300)

    const bodyText = await page.locator('body').innerText()
    if (locale === 'ru' && !bodyText.includes('Кэш') && !bodyText.includes('Неделя')) {
      failures.push(`${name}: Russian UI text not found`)
    }
    if (locale === 'en' && !bodyText.includes('Cash') && !bodyText.includes('Week')) {
      failures.push(`${name}: English UI text not found`)
    }

    for (const tab of ['project', 'releases', 'tour', 'staff', 'artist', 'report']) {
      await page.locator('.bottom-nav button, .tabs button').nth(
        ['office', 'project', 'releases', 'tour', 'staff', 'artist', 'report'].indexOf(tab),
      ).click()
      await page.waitForTimeout(120)
    }

    await page.locator('.bottom-nav button, .tabs button').last().click()
    await page.waitForTimeout(200)
    const achCount = await page.locator('.ach-item').count()
    if (achCount < 10) failures.push(`${name}: achievements panel missing (${achCount})`)

    await page.locator('.bottom-nav button, .tabs button').nth(5).click()
    await page.waitForTimeout(150)
    await page.screenshot({ path: `${OUT}/m8-artist-${locale}.png`, fullPage: true })
    const editButton = page.locator('#edit-artist')
    if (await editButton.count()) {
      await editButton.click()
      await page.waitForTimeout(150)
      const inputs = await page.locator('.editor input, .editor select').count()
      if (inputs < 3) failures.push(`${name}: artist editor fields missing (${inputs})`)
      await page.screenshot({ path: `${OUT}/m8-editor-${locale}.png`, fullPage: true })
    } else {
      failures.push(`${name}: artist edit button missing`)
    }

    await page.locator('.bottom-nav button, .tabs button').last().click()
    await page.waitForTimeout(200)
    await page.screenshot({ path: `${OUT}/m8-report-${locale}.png`, fullPage: true })

    if (errors.length) failures.push(`${name}: console errors -> ${errors.join(' | ')}`)
    await context.close()
  }

  await session('ru', 'ru-RU')
  await session('en', 'en-US')

  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU' })
  const page = await ctx.newPage()
  await page.addInitScript(() => localStorage.setItem('hitvale-onboarded', '1'))
  await page.goto(URL)
  await page.waitForTimeout(300)
  await enterGame(page)
  const before = await page.locator('.topbar').innerText()
  await page.locator('.lang-btn').first().click()
  await page.waitForTimeout(250)
  const after = await page.locator('.topbar').innerText()
  if (before === after) failures.push('language toggle did not change topbar text')
  const stored = await page.evaluate(() => localStorage.getItem('hitvale-locale'))
  if (stored !== 'en') failures.push(`locale not persisted (got ${stored})`)
  await ctx.close()

  const onb = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU' })
  const onbPage = await onb.newPage()
  await onbPage.goto(URL)
  await onbPage.waitForTimeout(300)
  await enterGame(onbPage)
  const why = onbPage.locator('.onb-why summary')
  if (!(await why.count())) failures.push('onboarding "why" block missing')
  else {
    await why.first().click()
    await onbPage.waitForTimeout(150)
    await onbPage.screenshot({ path: `${OUT}/m8-onboarding-why.png`, fullPage: true })
  }
  await onb.close()

  await browser.close()

  for (const f of failures) console.log(`FAIL ${f}`)
  console.log(`\nSmoke failures: ${failures.length}`)
  process.exit(failures.length > 0 ? 1 : 0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
