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
    if (await page.locator('#menu-achievements').count()) {
      await page.locator('#menu-achievements').click()
      await page.waitForTimeout(250)
      const achCards = await page.locator('#ach-list .ach-card').count()
      if (achCards !== 13) failures.push(`${name}: achievements cards: ${achCards}`)
      if (name === 'ru') {
        await page.screenshot({ path: `${OUT}/achievements-menu.png`, fullPage: true })
      }
      await page.locator('#ach-back').click()
      await page.waitForTimeout(200)
    }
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
    const personaRows = await page.locator('.persona-row').count()
    if (personaRows !== 4) failures.push(`${name}: persona rows: ${personaRows}`)
    const fanRows = await page.locator('.fans-card .stat').count()
    if (fanRows !== 5) failures.push(`${name}: fan rows: ${fanRows}`)
    const relationRows = await page.locator('.relation-row').count()
    if (relationRows !== 6) failures.push(`${name}: relation rows: ${relationRows}`)
    const producerBefore = Number(
      (await page.locator('.relation-row').nth(0).locator('b').nth(1).innerText()).replace('+', ''),
    )
    await page.locator('.relation-talk').nth(0).click()
    await page.waitForTimeout(200)
    const producerAfter = Number(
      (await page.locator('.relation-row').nth(0).locator('b').nth(1).innerText()).replace('+', ''),
    )
    if (producerAfter !== producerBefore + 8) {
      failures.push(`${name}: relationship ${producerBefore} -> ${producerAfter}`)
    }
    const commerceBefore = Number(await page.locator('.persona-val').nth(2).innerText())
    await page.locator('.persona-shift').nth(2).click()
    await page.waitForTimeout(200)
    const commerceAfter = Number(await page.locator('.persona-val').nth(2).innerText())
    if (commerceAfter !== commerceBefore + 5) {
      failures.push(`${name}: persona shift ${commerceBefore} -> ${commerceAfter}`)
    }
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

  const slotCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU' })
  const slotPage = await slotCtx.newPage()
  await slotPage.addInitScript(() => localStorage.setItem('hitvale-onboarded', '1'))
  await slotPage.goto(URL)
  await slotPage.waitForTimeout(300)

  await slotPage.locator('#menu-new').click()
  await slotPage.locator('#newgame-name').fill('Слот Один')
  await slotPage.locator('#newgame-stage').fill('ONE')
  await slotPage.locator('.slot-card').nth(0).click()
  await slotPage.screenshot({ path: `${OUT}/slots-newgame.png`, fullPage: true })
  await slotPage.locator('#newgame-start').click()
  await slotPage.waitForTimeout(400)
  await slotPage.locator('.menu-btn').click()
  await slotPage.waitForTimeout(300)

  await slotPage.locator('#menu-new').click()
  await slotPage.locator('#newgame-name').fill('Слот Два')
  await slotPage.locator('#newgame-stage').fill('TWO')
  await slotPage.locator('.slot-card').nth(1).click()
  await slotPage.locator('#newgame-start').click()
  await slotPage.waitForTimeout(400)
  await slotPage.locator('.menu-btn').click()
  await slotPage.waitForTimeout(300)

  const slotRows = await slotPage.locator('.slot-row').count()
  if (slotRows !== 3) failures.push(`slot rows: ${slotRows}`)
  const slotText = await slotPage.locator('.slot-row .slot-main').allInnerTexts()
  if (!slotText[0]?.includes('ONE')) failures.push(`slot 1 summary wrong: ${slotText[0]}`)
  if (!slotText[1]?.includes('TWO')) failures.push(`slot 2 summary wrong: ${slotText[1]}`)
  if (!slotText[2]?.toLowerCase().includes('пуст')) failures.push(`slot 3 should be empty: ${slotText[2]}`)
  await slotPage.screenshot({ path: `${OUT}/slots-menu.png`, fullPage: true })

  await slotPage.locator('.slot-row').nth(1).locator('.slot-del').click()
  await slotPage.waitForTimeout(250)
  const afterDelete = await slotPage.locator('.slot-row .slot-main').nth(1).innerText()
  if (!afterDelete.toLowerCase().includes('пуст')) {
    failures.push(`slot 2 was not deleted: ${afterDelete}`)
  }
  if ((await slotPage.locator('.slot-row.active').count()) !== 0) {
    failures.push('active slot marker survived deletion')
  }

  await slotPage.locator('.slot-row .slot-main').nth(0).click()
  await slotPage.waitForTimeout(400)
  if (!(await slotPage.locator('.topbar').count())) failures.push('slot load did not enter the game')
  const loadedName = await slotPage.evaluate(() => {
    const raw = localStorage.getItem('hitvale-save-v4')
    return raw ? (JSON.parse(raw).artist?.name as string) : null
  })
  if (loadedName !== 'ONE') failures.push(`slot 1 loaded ${loadedName} instead of ONE`)
  await slotCtx.close()

  const chCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU' })
  const chPage = await chCtx.newPage()
  await chPage.addInitScript(() => localStorage.setItem('hitvale-onboarded', '1'))
  await chPage.goto(URL)
  await chPage.waitForTimeout(300)
  await chPage.locator('#menu-new').click()
  await chPage.locator('#mode-challenge').click()
  await chPage.waitForTimeout(250)
  const challengeCards = await chPage.locator('.challenge-card').count()
  if (challengeCards !== 4) failures.push(`challenge cards: ${challengeCards}`)
  await chPage.locator('.challenge-card').nth(0).click()
  await chPage.fill('#newgame-name', 'Испытатель')
  await chPage.fill('#newgame-stage', 'CHAL')
  await chPage.screenshot({ path: `${OUT}/challenge-newgame.png`, fullPage: true })
  await chPage.locator('#newgame-start').click()
  await chPage.waitForTimeout(500)
  if (!(await chPage.locator('.challenge-banner').count()))
    failures.push('challenge banner missing in game')
  const challengeSave = await chPage.evaluate(() => {
    const raw = localStorage.getItem('hitvale-save-v4')
    if (!raw) return null
    const g = JSON.parse(raw)
    return {
      id: g.challenge?.id,
      year: g.startYear,
      difficulty: g.difficulty,
      cash: g.cash,
      artist: g.artist?.name,
    }
  })
  if (challengeSave?.id !== 'punk77') failures.push(`challenge id: ${challengeSave?.id}`)
  if (challengeSave?.year !== 1977) failures.push(`challenge year: ${challengeSave?.year}`)
  if (challengeSave?.difficulty !== 'hard')
    failures.push(`challenge difficulty: ${challengeSave?.difficulty}`)
  if (challengeSave?.cash !== 8000) failures.push(`challenge cash: ${challengeSave?.cash}`)
  if (challengeSave?.artist !== 'CHAL') failures.push(`challenge artist: ${challengeSave?.artist}`)
  await chPage.screenshot({ path: `${OUT}/challenge-office.png`, fullPage: true })

  await chPage.locator('#open-calendar').click()
  await chPage.waitForTimeout(300)
  const calendarCards = await chPage.locator('.calendar-card').count()
  if (calendarCards !== 6) failures.push(`calendar cards: ${calendarCards}`)
  const enterWinter = await chPage.locator('#enter-winterStage').count()
  if (!enterWinter) failures.push('winter stage is not open at week 1')
  else {
    await chPage.locator('#enter-winterStage').click()
    await chPage.waitForTimeout(250)
    if ((await chPage.locator('.calendar-state.entered').count()) !== 1)
      failures.push('calendar entry status not shown')
  }
  await chPage.screenshot({ path: `${OUT}/calendar-screen.png`, fullPage: true })
  await chPage.locator('#calendar-back').click()
  await chPage.waitForTimeout(200)
  await chCtx.close()

  const evCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU' })
  const evPage = await evCtx.newPage()
  await evPage.addInitScript(() => localStorage.setItem('hitvale-onboarded', '1'))
  await evPage.goto(URL)
  await evPage.waitForTimeout(300)
  await enterGame(evPage)
  await evPage.waitForTimeout(300)
  await evPage.evaluate(() => {
    const raw = localStorage.getItem('hitvale-save-v4')
    if (!raw) return
    const game = JSON.parse(raw)
    game.relationships.producer = 20
    game.pendingEvent = { id: 'producer_session', week: 1 }
    game.feed = [
      {
        id: 'qa_feed_1',
        week: 1,
        key: 'feed.chartHit',
        params: { title: 'QA Track', peak: 3 },
        tone: 'fan',
      },
    ]
    localStorage.setItem('hitvale-save-v4', JSON.stringify(game))
  })
  await evPage.reload()
  await evPage.waitForTimeout(500)
  if (!(await evPage.locator('.event-backdrop').count()))
    failures.push('NPC scene modal did not open')
  else {
    const options = await evPage.locator('.event-option').count()
    if (options !== 3) failures.push(`NPC scene options: ${options}`)
    await evPage.locator('.event-option').nth(0).click()
    await evPage.waitForTimeout(300)
    if (await evPage.locator('.event-backdrop').count())
      failures.push('NPC scene modal did not close')
    const producer = await evPage.evaluate(() => {
      const raw = localStorage.getItem('hitvale-save-v4')
      return raw ? JSON.parse(raw).relationships?.producer : null
    })
    if (producer !== 28) failures.push(`NPC scene producer trust: ${producer}`)
    const feedItems = await evPage.locator('.feed-item').count()
    if (feedItems < 1) failures.push('scene feed did not render')
    else {
      const feedText = await evPage.locator('.feed-card').innerText()
      if (!feedText.includes('QA Track')) failures.push('scene feed text missing')
    }
  }
  await evCtx.close()

  await browser.close()

  for (const f of failures) console.log(`FAIL ${f}`)
  console.log(`\nSmoke failures: ${failures.length}`)
  process.exit(failures.length > 0 ? 1 : 0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
