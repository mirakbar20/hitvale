import { useState } from 'react'
import { ACHIEVEMENTS } from '../../game/achievements'
import { currentEra, currentYear } from '../../game/engine'
import { setLocale } from '../../i18n'
import { money } from '../format'
import { useGame, useGameActions } from '../store'
import { useLocale, useT } from '../useLocale'
import { InstallPrompt, OfflineBadge } from '../components/Pwa'
import { NewGame } from './NewGame'
import pkg from '../../../package.json'

export function MainMenu() {
  const game = useGame((s) => s.game)
  const hasSave = useGame((s) => s.hasSave)
  const actions = useGameActions()
  const t = useT()
  const locale = useLocale()
  const [creating, setCreating] = useState(false)

  if (creating) return <NewGame onBack={() => setCreating(false)} />

  const era = currentEra(game)
  const year = currentYear(game)

  return (
    <div className="app menu">
      <div className="menu-shell">
        <header className="menu-head">
          <div>
            <div className="eyebrow">{t('menu.tagline')}</div>
            <h1>HITVALE</h1>
          </div>
          <div className="menu-head-actions">
            <button
              className="lang-btn"
              aria-label={t('app.language')}
              title={t('app.language')}
              onClick={() => setLocale(locale === 'ru' ? 'en' : 'ru')}
            >
              {locale === 'ru' ? 'EN' : 'RU'}
            </button>
          </div>
        </header>

        <div className="menu-grid">
          <section className="menu-main" aria-label={t('menu.tagline')}>
            <button
              id="menu-continue"
              className="menu-continue"
              onClick={actions.continueGame}
              disabled={!hasSave}
            >
              <span className="eyebrow">{t('menu.continue')}</span>
              {hasSave ? (
                <>
                  <strong>{game.artist.name}</strong>
                  <span className="muted">
                    {t('menu.saveInfo', { artist: game.artist.name, year, week: game.week })}
                  </span>
                  <span className="menu-save-meta">
                    {money(game.cash)} · {t(`era.${era.id}.short`)}
                  </span>
                </>
              ) : (
                <span className="muted">{t('menu.noSave')}</span>
              )}
            </button>

            <button id="menu-new" className="primary menu-new" onClick={() => setCreating(true)}>
              {t('menu.newGame')}
            </button>
          </section>

          <aside className="menu-side">
            <div className="card menu-card">
              <div className="eyebrow">{t('menu.achievements')}</div>
              <b className="menu-stat">
                {t('menu.achievementsValue', {
                  unlocked: game.achievements.length,
                  total: ACHIEVEMENTS.length,
                })}
              </b>
            </div>
            <div className="card menu-card menu-card-muted">
              <div className="eyebrow">{t('menu.hallOfFame')}</div>
              <span className="muted">{t('menu.soon')}</span>
            </div>
          </aside>
        </div>

        <footer className="menu-foot">
          <span className="muted tiny">{t('menu.version', { version: pkg.version })}</span>
          <span className="muted tiny">HITVALE · 1950–2026</span>
        </footer>
      </div>

      <InstallPrompt />
      <OfflineBadge />
    </div>
  )
}
