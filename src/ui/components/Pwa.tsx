import { useEffect, useState } from 'react'
import { useT } from '../useLocale'

interface InstallEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const DISMISS_KEY = 'hitvale-install-dismissed'

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false
  const nav = window.navigator as Navigator & { standalone?: boolean }
  return window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true
}

function isIos(): boolean {
  if (typeof navigator === 'undefined') return false
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
}

export function InstallPrompt() {
  const t = useT()
  const [event, setEvent] = useState<InstallEvent | null>(null)
  const [installed, setInstalled] = useState(isStandalone)
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1'
    } catch {
      return false
    }
  })
  const [iosOpen, setIosOpen] = useState(false)

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setEvent(e as InstallEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setEvent(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const close = () => {
    setDismissed(true)
    try {
      localStorage.setItem(DISMISS_KEY, '1')
    } catch {
      void 0
    }
  }

  if (installed || dismissed || (!event && !isIos())) return null

  const install = async () => {
    if (!event) {
      setIosOpen(true)
      return
    }
    await event.prompt()
    const choice = await event.userChoice
    if (choice.outcome === 'accepted') setInstalled(true)
    setEvent(null)
  }

  return (
    <div className="install-prompt" role="region" aria-label={t('pwa.install')}>
      <div>
        <b>{t('pwa.install')}</b>
        <p className="muted tiny">{iosOpen ? t('pwa.iosHint') : t('pwa.installHint')}</p>
      </div>
      <div className="install-actions">
        <button className="primary" onClick={install}>
          {t('pwa.installAction')}
        </button>
        <button className="ghost" onClick={close} aria-label={t('pwa.dismiss')}>
          ✕
        </button>
      </div>
    </div>
  )
}

export function OfflineBadge() {
  const t = useT()
  const [offline, setOffline] = useState(
    () => typeof navigator !== 'undefined' && navigator.onLine === false,
  )

  useEffect(() => {
    const on = () => setOffline(false)
    const off = () => setOffline(true)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  if (!offline) return null
  return (
    <div className="offline-badge" role="status" aria-live="polite">
      {t('pwa.offline')}
    </div>
  )
}
