import { chromium, type Browser } from 'playwright'

const BASE = 'http://localhost:4173/'

async function main() {
  const browser: Browser = await chromium.launch()
  const failures: string[] = []

  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU' })
  const page = await ctx.newPage()
  await page.goto(BASE)
  await page.waitForTimeout(400)
  if (await page.locator('#menu-new').count()) {
    await page.locator('#menu-new').click()
    await page.locator('#newgame-quick').click()
    await page.waitForTimeout(300)
  }

  const manifestHref = await page.getAttribute('link[rel="manifest"]', 'href')
  if (!manifestHref) failures.push('manifest link missing')

  const manifest = await page.evaluate(async () => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')
    if (!link) return null
    const res = await fetch(link.href)
    return res.ok ? await res.json() : null
  })
  if (!manifest) {
    failures.push('manifest not fetchable')
  } else {
    if (manifest.name !== 'HITVALE — симулятор музыкального лейбла')
      failures.push(`manifest name wrong: ${String(manifest.name)}`)
    if (manifest.display !== 'standalone') failures.push('manifest display is not standalone')
    if (!manifest.start_url) failures.push('manifest start_url missing')
    const purposes = (manifest.icons ?? []).map((i: { purpose?: string }) => i.purpose ?? 'any')
    if (!purposes.includes('maskable')) failures.push('maskable icon missing from manifest')
    const sizes = (manifest.icons ?? []).map((i: { sizes: string }) => i.sizes)
    for (const need of ['192x192', '512x512']) {
      if (!sizes.includes(need)) failures.push(`manifest icon ${need} missing`)
    }
  }

  for (const icon of ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png']) {
    const res = await page.request.get(new URL(icon, BASE).toString())
    if (!res.ok()) failures.push(`${icon} not served (${res.status()})`)
  }

  const sw = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return 'unsupported'
    const reg = await navigator.serviceWorker.getRegistration()
    if (!reg) return 'none'
    await navigator.serviceWorker.ready
    return 'ready'
  })
  if (sw !== 'ready') failures.push(`service worker not active: ${sw}`)

  const controlled = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration()
    return Boolean(reg?.active)
  })
  if (!controlled) failures.push('service worker has no active worker')

  await page.reload()
  await page.waitForTimeout(600)
  await ctx.setOffline(true)
  await page.reload()
  await page.waitForTimeout(900)
  const offlineText = await page.locator('body').innerText()
  if (!offlineText.toUpperCase().includes('HITVALE')) failures.push('offline reload did not render the app')
  if (!/кэш|cash/i.test(offlineText)) failures.push('offline reload lost the game UI')
  const offlineBadge = await page.locator('.offline-badge').count()
  if (offlineBadge == 0) failures.push('offline badge not shown when offline')
  await page.screenshot({ path: 'qa/m9-offline.png', fullPage: false })
  await ctx.setOffline(false)

  const installDismissed = await page.evaluate(() => {
    const el = document.querySelector('.install-prompt')
    return el === null
  })
  if (!installDismissed) {
    // beforeinstallprompt is not fired in headless Chromium; the prompt should therefore be absent
    failures.push('install prompt rendered without an install event')
  }

  await ctx.close()
  await browser.close()

  for (const f of failures) console.log(`FAIL ${f}`)
  console.log(`\nPWA failures: ${failures.length}`)
  process.exit(failures.length > 0 ? 1 : 0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
