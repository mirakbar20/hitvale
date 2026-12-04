import { ARTIST_EVENTS } from '../../game/events'
import { useGameActions, useGameState } from '../store'
import { useT } from '../useLocale'

export function EventModal() {
  const game = useGameState()
  const actions = useGameActions()
  const t = useT()
  const pending = game.pendingEvent
  if (!pending) return null
  const def = ARTIST_EVENTS[pending.id]
  if (!def) return null

  return (
    <div className="event-backdrop" role="dialog" aria-modal="true" aria-labelledby="event-title">
      <div className="event card">
        <div className="eyebrow">{t('event.eyebrow', { week: pending.week })}</div>
        <h2 id="event-title">{t(`event.${pending.id}.title`)}</h2>
        <p className="muted">{t(`event.${pending.id}.text`)}</p>
        <div className="stack">
          {def.options.map((_, i) => (
            <button key={i} className="event-option" onClick={() => actions.eventChoice(i)}>
              <b>{t(`event.${pending.id}.opt${i}`)}</b>
              <span className="muted tiny">{t(`event.${pending.id}.hint${i}`)}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
