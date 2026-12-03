import { ARTIST_EVENTS } from '../../game/events'
import { useGameActions, useGameState } from '../store'

export function EventModal() {
  const game = useGameState()
  const actions = useGameActions()
  const pending = game.pendingEvent
  if (!pending) return null
  const def = ARTIST_EVENTS[pending.id]
  if (!def) return null

  return (
    <div className="event-backdrop" role="dialog" aria-modal="true" aria-labelledby="event-title">
      <div className="event card">
        <div className="eyebrow">Событие · неделя {pending.week}</div>
        <h2 id="event-title">{def.title}</h2>
        <p className="muted">{def.text}</p>
        <div className="stack">
          {def.options.map((opt, i) => (
            <button key={opt.label} className="event-option" onClick={() => actions.eventChoice(i)}>
              <b>{opt.label}</b>
              <span className="muted tiny">{opt.hint}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
