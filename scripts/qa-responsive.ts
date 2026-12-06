import { chromium } from 'playwright'

const URL = process.env.QA_URL ?? 'http://localhost:4173/'

const DEVICES = [
  { name: 'iPhoneSE-320', width: 320, height: 568, mobile: true },
  { name: 'iPhone12-390', width: 390, height: 844, mobile: true },
  { name: 'Pixel7-412', width: 412, height: 915, mobile: true },
  { name: 'iPadMini-768', width: 768, height: 1024, mobile: true },
  { name: 'iPadLand-1024', width: 1024, height: 768, mobile: true },
  { name: 'Laptop-1280', width: 1280, height: 800, mobile: false },
  { name: 'Desktop-1440', width: 1440, height: 900, mobile: false },
]

const TABS = ['Офис', 'Студия', 'Релизы', 'Тур', 'Штат', 'Артист', 'Отчёт']

const browser = await chromium.launch()
let failures = 0

async function hasHScroll(page: import('playwright').Page): Promise<boolean> {
  return page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  )
}

for (const device of DEVICES) {
  const ctx = await browser.newContext({
    viewport: { width: device.width, height: device.height },
    isMobile: device.mobile,
    hasTouch: device.mobile,
    deviceScaleFactor: device.mobile ? 2 : 1,
  })
  const page = await ctx.newPage()
  const errors: string[] = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(String(e)))

  await page.goto(URL, { waitUntil: 'networkidle' })
  const menuH = await hasHScroll(page)
  if (menuH) failures += 1
  await page.screenshot({ path: `qa/${device.name}-menu.png`, fullPage: false })
  let ngH = false
  if (await page.locator('#menu-new').count()) {
    await page.locator('#menu-new').click()
    await page.waitForTimeout(250)
    ngH = await hasHScroll(page)
    if (ngH) failures += 1
    await page.screenshot({ path: `qa/${device.name}-newgame.png`, fullPage: false })
    await page.locator('#newgame-quick').click()
    await page.waitForTimeout(300)
  }
  await page.evaluate(() => localStorage.setItem('hitvale-onboarded', '1'))
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForTimeout(300)

  await page.locator('#open-calendar').click()
  await page.waitForTimeout(250)
  const calendarH = await hasHScroll(page)
  if (calendarH) failures += 1
  await page.locator('#calendar-back').click()
  await page.waitForTimeout(200)

  const overflow = await page.evaluate(() => {
    const docW = document.documentElement.clientWidth
    const bad: string[] = []
    for (const el of Array.from(document.querySelectorAll('*'))) {
      const r = el.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) continue
      if (r.right > docW + 1.5) {
        const tag = el.tagName.toLowerCase()
        const cls = (el.className && typeof el.className === 'string') ? '.' + el.className.split(' ').join('.') : ''
        bad.push(`${tag}${cls} right=${Math.round(r.right)} > ${docW}`)
      }
    }
    return {
      docScroll: document.documentElement.scrollWidth,
      bodyScroll: document.body.scrollWidth,
      docW,
      bad: bad.slice(0, 12),
    }
  })
  const hScroll = overflow.docScroll > overflow.docW + 1 || overflow.bodyScroll > overflow.docW + 1
  if (hScroll) failures += 1

  const nav = page.locator(device.width <= 720 ? '.bottom-nav button' : '.tabs button')
  const tabResults: string[] = []
  const count = await nav.count()
  for (let i = 0; i < count; i += 1) {
    const btn = nav.nth(i)
    const name = (await btn.innerText()).replace(/\s+/g, ' ').trim()
    await btn.click()
    await page.waitForTimeout(120)
    const tabOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
    if (tabOverflow) failures += 1
    tabResults.push(`${name}${tabOverflow ? ' [OVERFLOW]' : ''}`)
  }

  const smallTargets = await page.evaluate(() => {
    const bad: string[] = []
    for (const el of Array.from(document.querySelectorAll('button, a, input, select'))) {
      const r = el.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) continue
      if (r.height < 24 || r.width < 24) {
        const label = (el.textContent ?? '').trim().slice(0, 28)
        bad.push(`${el.tagName.toLowerCase()}(${label}) ${Math.round(r.width)}x${Math.round(r.height)}`)
      }
    }
    return bad
  })

  await page.locator(device.width <= 720 ? '.bottom-nav button' : '.tabs button').first().click()
  await page.waitForTimeout(150)

  console.log(
    `${device.name.padEnd(15)} ${String(device.width).padStart(4)}px | hscroll ${hScroll ? 'FAIL' : 'ok  '} | ` +
      `menu ${menuH ? 'FAIL' : 'ok'} ng ${ngH ? 'FAIL' : 'ok'} cal ${calendarH ? 'FAIL' : 'ok'} | ` +
      `tabs ${tabResults.join(', ')} | console ${errors.length} | targets<24px ${smallTargets.length}`,
  )
  if (errors.length) console.log('   console:', errors.slice(0, 4).join(' | '))
  if (smallTargets.length) console.log('   small:', smallTargets.slice(0, 6).join(' | '))
  if (overflow.bad.length) console.log('   overflow:', overflow.bad.slice(0, 6).join(' | '))

  await page.screenshot({ path: `qa/${device.name}.png`, fullPage: false })
  await ctx.close()
}

await browser.close()
console.log(`\nFailures: ${failures}`)
process.exit(failures > 0 ? 1 : 0)
