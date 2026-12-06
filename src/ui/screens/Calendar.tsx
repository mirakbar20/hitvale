import { CALENDAR_EVENTS, calendarYear, culturalStatus } from '../../game/calendar'
import { useGame, useGameActions, useGameState } from '../store'
import { money } from '../format'
import { useT } from '../useLocale'

export function CalendarScreen() {
  const game = useGameState()
  const actions = useGameActions()
  const setTab = useGame((s) => s.setTab)
  const t = useT()
  const year = calendarYear(game)
  const trophies = game.calendar?.trophies ?? []

  return (
    <div className="stack-lg">
      <section className="hero card">
        <div className="row between wrap">
          <div>
            <div className="eyebrow">{t('calendar.eyebrow', { year })}</div>
            <h1>{t('calendar.title')}</h1>
            <p className="muted">{t('calendar.subtitle')}</p>
          </div>
          <button id="calendar-back" className="ghost" onClick={() => setTab('office')}>
            ← {t('calendar.back')}
          </button>
        </div>
      </section>

      <div className="calendar-list">
        {CALENDAR_EVENTS.map((def) => {
          const status = culturalStatus(game, def)
          const result = game.calendar?.results?.[def.id]
          const lockReason =
            game.artist.fame < def.minFame
              ? t('calendar.needFame', { n: def.minFame })
              : game.cash < def.fee
                ? t('calendar.needCash', { n: money(def.fee) })
                : ''
          return (
            <section
              key={def.id}
              className={`card calendar-card ${status}`}
              aria-labelledby={`cal-${def.id}`}
            >
              <div className="row between wrap">
                <div>
                  <div className="eyebrow">
                    {t(`calendar.kind.${def.kind}`)} · {t('calendar.week', { week: def.week })}
                  </div>
                  <h2 id={`cal-${def.id}`}>{t(`calendar.${def.id}.name`)}</h2>
                  <p className="muted tiny">{t(`calendar.${def.id}.desc`)}</p>
                  <p className="muted tiny">
                    {t('calendar.fee', { price: money(def.fee) })} ·{' '}
                    {t('calendar.minFame', { n: def.minFame })}
                  </p>
                </div>
                <div className="calendar-side">
                  <span className={`calendar-state ${status}`}>
                    {t(`calendar.status.${status}`)}
                  </span>
                  {result && result.year === year && (
                    <span className="muted tiny">
                      {t('calendar.score', { score: result.score })}
                    </span>
                  )}
                  {status === 'open' && (
                    <button
                      id={`enter-${def.id}`}
                      className="primary"
                      onClick={() => actions.enterCalendar(def.id)}
                    >
                      {t('calendar.enter')}
                    </button>
                  )}
                  {status === 'locked' && <span className="muted tiny">{lockReason}</span>}
                </div>
              </div>
            </section>
          )
        })}
      </div>

      <section className="card">
        <div className="row between wrap">
          <h2>{t('calendar.trophies')}</h2>
          <span className="muted tiny">{trophies.length}</span>
        </div>
        {trophies.length === 0 ? (
          <p className="muted">{t('calendar.noTrophies')}</p>
        ) : (
          <ul className="trophy-list">
            {trophies.map((tr) => {
              const [id, trophyYear] = tr.split(':')
              return (
                <li key={tr}>
                  <b>{t(`calendar.${id}.name`)}</b>
                  <span className="muted tiny"> · {trophyYear}</span>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
