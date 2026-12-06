import { ACHIEVEMENTS } from '../../game/achievements'
import { useGame } from '../store'
import { useT } from '../useLocale'

export function Achievements({ onBack }: { onBack: () => void }) {
  const t = useT()
  const game = useGame((s) => s.game)
  const unlocked = new Set(game.achievements)
  const pct = Math.round((unlocked.size / ACHIEVEMENTS.length) * 100)

  return (
    <div className="app menu">
      <div className="menu-shell">
        <header className="ng-head">
          <button id="ach-back" className="ghost" onClick={onBack}>
            ← {t('newgame.back')}
          </button>
          <div>
            <div className="eyebrow">{t('ach.eyebrow')}</div>
            <h1>{t('menu.achievements')}</h1>
            <p className="muted">
              {t('menu.achievementsValue', {
                unlocked: unlocked.size,
                total: ACHIEVEMENTS.length,
              })}
            </p>
          </div>
        </header>

        <div className="ach-progress">
          <div
            className="bar ach-bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={ACHIEVEMENTS.length}
            aria-valuenow={unlocked.size}
            aria-label={t('menu.achievements')}
          >
            <i style={{ width: `${pct}%` }} />
          </div>
          <span className="muted tiny">{pct}%</span>
        </div>

        <ul className="ach-list" id="ach-list">
          {ACHIEVEMENTS.map((a) => {
            const got = unlocked.has(a.id)
            return (
              <li key={a.id} className={`ach-card ${got ? 'got' : ''}`}>
                <div className="ach-head">
                  <b>{t(`ach.${a.id}.name`)}</b>
                  <span className={`ach-state ${got ? 'got' : ''}`}>
                    {got ? t('ach.unlocked') : t('ach.locked')}
                  </span>
                </div>
                <p className="muted tiny">{t(`ach.${a.id}.desc`)}</p>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
