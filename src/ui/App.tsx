import { useGame, useGameActions, useGameState } from './store'
import type { TabId } from './store'
import { currentEra, currentYear } from '../game/engine'
import { money } from './format'
import { Office } from './screens/Office'
import { Studio } from './screens/Studio'
import { Releases } from './screens/Releases'
import { Tour } from './screens/Tour'
import { Staff } from './screens/Staff'
import { Artist } from './screens/Artist'
import { Report } from './screens/Report'
import { CalendarScreen } from './screens/Calendar'
import { MainMenu } from './screens/MainMenu'
import { Onboarding } from './components/Onboarding'
import { EventModal } from './components/EventModal'
import { AchievementToast } from './components/AchievementToast'
import { InstallPrompt, OfflineBadge } from './components/Pwa'
import { useLocale, useT } from './useLocale'
import { setLocale } from '../i18n'
import { useEffect, useState } from 'react'

const TABS: Array<{ id: TabId; labelKey: string; icon: string }> = [
  { id: 'office', labelKey: 'tab.office', icon: '◉' },
  { id: 'project', labelKey: 'tab.project', icon: '✦' },
  { id: 'releases', labelKey: 'tab.releases', icon: '▤' },
  { id: 'tour', labelKey: 'tab.tour', icon: '✈' },
  { id: 'staff', labelKey: 'tab.staff', icon: '⚑' },
  { id: 'artist', labelKey: 'tab.artist', icon: '♫' },
  { id: 'report', labelKey: 'tab.report', icon: '≣' },
]

const NARROW_MQ = '(max-width: 720px)'

export default function GameApp() {
  const game = useGameState()
  const screen = useGame((s) => s.screen)
  const tab = useGame((s) => s.tab)
  const setTab = useGame((s) => s.setTab)
  const actions = useGameActions()
  const t = useT()
  const locale = useLocale()
  const [narrow, setNarrow] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(NARROW_MQ).matches,
  )

  useEffect(() => {
    const mq = window.matchMedia(NARROW_MQ)
    const onChange = (e: MediaQueryListEvent) => setNarrow(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const era = currentEra(game)
  const year = currentYear(game)

  if (screen === 'menu') return <MainMenu />

  if (game.gameOver) {
    const sold = game.releases.reduce((a, r) => a + r.totalSold, 0)
    return (
      <div className="app">
        <div className="card gameover">
          <div className="eyebrow">{t('app.final')}</div>
          <h1>{t('app.gameOverTitle')}</h1>
          <p className="muted">{t('app.gameOverText', { year, week: game.week })}</p>
          <p className="muted tiny">
            {t('app.gameOverStats', { releases: game.releases.length, sold })}
          </p>
          <button className="primary" onClick={actions.toMenu}>
            {t('menu.newGame')}
          </button>
        </div>
        <Onboarding />
      </div>
    )
  }

  return (
    <div className={`app ${narrow ? 'narrow' : ''}`}>
      <header className="topbar">
        <div className="brand">
          <button
            className="ghost menu-btn"
            onClick={actions.toMenu}
            aria-label={t('menu.backToMenu')}
            title={t('menu.backToMenu')}
          >
            ≡
          </button>
          <div className="brand-text">
            <strong>HITVALE</strong>
            <span>
              {t(`era.${era.id}.short`)} · {year}
            </span>
          </div>
        </div>

        {!narrow && (
          <nav className="tabs" aria-label={t('app.tabs')}>
            {TABS.map((item) => (
              <button
                key={item.id}
                className={tab === item.id ? 'active' : ''}
                onClick={() => setTab(item.id)}
              >
                {t(item.labelKey)}
              </button>
            ))}
          </nav>
        )}

        <div className="hud">
          <div>
            <small>{t('app.cash')}</small>
            <b className={game.cash < 0 ? 'neg' : ''}>{money(game.cash)}</b>
          </div>
          {!narrow && (
            <div>
              <small>{t('app.week')}</small>
              <b>{game.week}</b>
            </div>
          )}
          <button
            className="lang-btn"
            aria-label={t('app.language')}
            title={t('app.language')}
            onClick={() => setLocale(locale === 'ru' ? 'en' : 'ru')}
          >
            {locale === 'ru' ? 'EN' : 'RU'}
          </button>
          <button className="primary" onClick={actions.advance} disabled={Boolean(game.pendingEvent)}>
            {narrow ? '→' : t('app.nextWeek')}
          </button>
        </div>
      </header>

      <main className="content">
        {tab === 'office' && <Office />}
        {tab === 'project' && <Studio />}
        {tab === 'releases' && <Releases />}
        {tab === 'tour' && <Tour />}
        {tab === 'staff' && <Staff />}
        {tab === 'artist' && <Artist />}
        {tab === 'report' && <Report />}
        {tab === 'calendar' && <CalendarScreen />}
      </main>

      {narrow && (
        <nav className="bottom-nav" aria-label={t('app.tabs')}>
          {TABS.map((item) => (
            <button
              key={item.id}
              className={tab === item.id ? 'active' : ''}
              onClick={() => setTab(item.id)}
            >
              <span>{item.icon}</span>
              {t(item.labelKey)}
            </button>
          ))}
        </nav>
      )}

      <Onboarding />
      <EventModal />
      <AchievementToast />
      <InstallPrompt />
      <OfflineBadge />
    </div>
  )
}
