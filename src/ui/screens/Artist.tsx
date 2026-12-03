import { REGIONS } from '../../game/data'
import { currentEra, rivalPressureFor } from '../../game/engine'
import { useGameActions, useGameState } from '../store'
import { genreName, MODE_HINT, MODE_LABEL, regionName } from '../format'

const STATS: Array<[keyof StatsLike, string, string]> = [
  ['songwriting', 'Песни', 'Влияет на качество песен'],
  ['charisma', 'Харизма', 'Стартовый хайп релизов'],
  ['uniqueSound', 'Уникальность', 'Шанс выделиться на рынке'],
  ['collaborative', 'Коллаборации', 'Готовность работать с другими'],
]

type StatsLike = {
  songwriting: number
  charisma: number
  uniqueSound: number
  collaborative: number
  energy: number
  stress: number
}

export function Artist() {
  const game = useGameState()
  const actions = useGameActions()
  const era = currentEra(game)
  const a = game.artist

  return (
    <div className="stack-lg">
      <section className="hero card">
        <div className="eyebrow">Артист · {genreName(a.genre)}</div>
        <h1>{a.name}</h1>
        <p className="muted">
          Домашний регион: {regionName(a.homeRegion)} · спрос на жанр в эпоху: x
          {era.genreDemand[a.genre]}
        </p>
      </section>

      <div className="grid-2">
        <section className="card">
          <h3>Характеристики</h3>
          <div className="stack">
            {STATS.map(([key, label, hint]) => (
              <div className="stat" key={key}>
                <span>
                  {label} <small className="muted tiny">{hint}</small>
                </span>
                <b>{Math.round(a.stats[key])}</b>
                <div className="bar">
                  <i style={{ width: `${a.stats[key]}%` }} />
                </div>
              </div>
            ))}
            <div className="stat">
              <span>Энергия</span>
              <b>{Math.round(a.stats.energy)}</b>
              <div className="bar">
                <i
                  style={{
                    width: `${a.stats.energy}%`,
                    background:
                      a.stats.energy < 25
                        ? 'var(--danger)'
                        : 'linear-gradient(90deg, var(--accent-2), var(--accent))',
                  }}
                />
              </div>
            </div>
            <div className="stat">
              <span>Стресс</span>
              <b>{Math.round(a.stats.stress)}</b>
              <div className="bar">
                <i
                  style={{
                    width: `${a.stats.stress}%`,
                    background: a.stats.stress > 70 ? 'var(--danger)' : 'var(--accent)',
                  }}
                />
              </div>
            </div>
          </div>
        </section>

        <section className="card">
          <h3>Режим недели</h3>
          <div className="stack">
            {(['work', 'focus', 'chill'] as const).map((m) => (
              <button
                key={m}
                className={`choice wide ${a.mode === m ? 'active' : ''}`}
                onClick={() => actions.setMode(m)}
              >
                <b>{MODE_LABEL[m]}</b>
                <small>{MODE_HINT[m]}</small>
              </button>
            ))}
          </div>
          {a.stats.stress > 70 && (
            <p className="warn tiny">Высокий стресс. Режим «Отдых» быстро приведёт артиста в форму.</p>
          )}
        </section>
      </div>

      <section className="card">
        <h3>Узнаваемость по регионам</h3>
        <div className="stack">
          {REGIONS.map((r) => (
            <div className="stat slim" key={r.id}>
              <span>{r.name}</span>
              <b>{game.recognition[r.id].toFixed(1)}%</b>
              <div className="bar">
                <i style={{ width: `${game.recognition[r.id]}%` }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h3>Репутация</h3>
        <div className="row wrap">
          <span className="pill">Слава {Math.round(a.fame)}</span>
          <span className="pill hot">Награды: {game.awards}</span>
          <span className="pill">Смен артиста: {game.artistChanges}</span>
          <span className="pill">Давление конкурентов: −{Math.round(rivalPressureFor(game) * 100)}% продаж</span>
        </div>
      </section>
    </div>
  )
}
