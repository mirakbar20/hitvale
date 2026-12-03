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
import { Onboarding } from './components/Onboarding'
import { EventModal } from './components/EventModal'
import { useEffect, useState } from 'react'

const TABS: Array<{ id: TabId; label: string; icon: string }> = [
  { id: 'office', label: 'Офис', icon: '◉' },
  { id: 'project', label: 'Студия', icon: '✦' },
  { id: 'releases', label: 'Релизы', icon: '▤' },
  { id: 'tour', label: 'Тур', icon: '✈' },
  { id: 'staff', label: 'Штат', icon: '⚑' },
  { id: 'artist', label: 'Артист', icon: '♫' },
  { id: 'report', label: 'Отчёт', icon: '≣' },
]

const NARROW_MQ = '(max-width: 720px)'

export default function GameApp() {
  const game = useGameState()
  const tab = useGame((s) => s.tab)
  const setTab = useGame((s) => s.setTab)
  const actions = useGameActions()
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

  if (game.gameOver) {
    return (
      <div className="app">
        <div className="card gameover">
          <div className="eyebrow">Финал</div>
          <h1>Лейбл обанкротился</h1>
          <p className="muted">
            {year} год, неделя {game.week}. Кэш ушёл ниже лимита.
          </p>
          <p className="muted tiny">
            Релизов выпущено: {game.releases.length} · продано копий:{' '}
            {game.releases.reduce((a, r) => a + r.totalSold, 0).toLocaleString('ru-RU')}
          </p>
          <button className="primary" onClick={() => actions.resetTo(Date.now() % 100000, 1950)}>
            Новая игра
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
          <strong>HITVALE</strong>
          <span>{era.short.toLowerCase()} · {year}</span>
        </div>

        {!narrow && (
          <nav className="tabs" aria-label="Разделы">
            {TABS.map((t) => (
              <button
                key={t.id}
                className={tab === t.id ? 'active' : ''}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </nav>
        )}

        <div className="hud">
          <div>
            <small>Кэш</small>
            <b className={game.cash < 0 ? 'neg' : ''}>{money(game.cash)}</b>
          </div>
          {!narrow && (
            <div>
              <small>Неделя</small>
              <b>{game.week}</b>
            </div>
          )}
          <button className="primary" onClick={actions.advance} disabled={Boolean(game.pendingEvent)}>
            {narrow ? '→' : 'Неделя →'}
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
      </main>

      {narrow && (
        <nav className="bottom-nav" aria-label="Разделы">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={tab === t.id ? 'active' : ''}
              onClick={() => setTab(t.id)}
            >
              <span>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </nav>
      )}

      <Onboarding />
      <EventModal />
    </div>
  )
}
