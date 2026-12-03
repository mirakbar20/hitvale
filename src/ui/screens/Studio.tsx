import { useEffect, useState } from 'react'
import { availableFormats, currentEra } from '../../game/engine'
import { PUBLISHER_ADVANCE, PUBLISHER_CUT, PUBLISHER_REACH, FORMATS, PRODUCER_TIERS, STUDIO_TIERS } from '../../game/data'
import type { Distribution, FormatId, ReleaseType } from '../../game/types'
import { useGameActions, useGameState } from '../store'
import { money } from '../format'

export function Studio() {
  const game = useGameState()
  const actions = useGameActions()
  const era = currentEra(game)
  const formats = availableFormats(game)

  const [title, setTitle] = useState('Новый альбом')
  const [targetSongs, setTargetSongs] = useState(6)
  const [studioTier, setStudioTier] = useState(1)
  const [producerTier, setProducerTier] = useState(0)
  const [releaseType, setReleaseType] = useState<ReleaseType>('album')
  const [releaseFormat, setReleaseFormat] = useState<FormatId>(formats[0])
  const [price, setPrice] = useState(era.formatPrice[formats[0]])
  const [distribution, setDistribution] = useState<Distribution>('own')

  const project = game.project
  const producerCost = PRODUCER_TIERS[producerTier].cost
  const canStart = game.cash - producerCost > -10000

  useEffect(() => {
    if (!formats.includes(releaseFormat)) {
      const fallback = formats[0]
      setReleaseFormat(fallback)
      setPrice(era.formatPrice[fallback])
    }
  }, [formats, releaseFormat, era])

  function pickFormat(f: FormatId) {
    setReleaseFormat(f)
    setPrice(era.formatPrice[f])
  }

  return (
    <div className="stack-lg">
      <section className="hero card">
        <div className="eyebrow">Студия · {era.name}</div>
        <h1>Запись</h1>
        <p className="muted">
          Песни пишутся по одной за неделю. Студия и продюсер влияют на качество, энергия и стресс
          артиста — на скорость.
        </p>
      </section>

      {!project ? (
        <section className="card">
          <h3>Новый проект</h3>
          <div className="stack">
            <label className="field">
              <span>Название</span>
              <input value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>
            <label className="field">
              <span>Песен в проекте: {targetSongs}</span>
              <input
                type="range"
                min={1}
                max={12}
                value={targetSongs}
                onChange={(e) => setTargetSongs(Number(e.target.value))}
              />
            </label>

            <div>
              <div className="muted tiny">Студия</div>
              <div className="choice-grid">
                {STUDIO_TIERS.map((s, i) => (
                  <button
                    key={s.name}
                    className={`choice ${studioTier === i ? 'active' : ''}`}
                    onClick={() => setStudioTier(i)}
                  >
                    <b>{s.name}</b>
                    <small>качество x{s.mult}</small>
                    <small>{money(s.weeklyCost)}/нед</small>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="muted tiny">Продюсер</div>
              <div className="choice-grid">
                {PRODUCER_TIERS.map((p, i) => (
                  <button
                    key={p.name}
                    className={`choice ${producerTier === i ? 'active' : ''}`}
                    onClick={() => setProducerTier(i)}
                  >
                    <b>{p.name}</b>
                    <small>качество x{p.mult}</small>
                    <small>аванс {money(p.cost)}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="row between wrap">
              <span className="muted tiny">
                Ожидаемо: {targetSongs} нед. записи · аванс {money(producerCost)}
              </span>
              <button
                className="primary"
                disabled={!canStart || !title.trim()}
                onClick={() => actions.start(title.trim(), targetSongs, studioTier, producerTier)}
              >
                Начать запись
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="card">
          <div className="row between wrap">
            <div>
              <h3 style={{ marginBottom: 4 }}>{project.title}</h3>
              <span className="muted tiny">
                {STUDIO_TIERS[project.studioTier].name} · продюсер{' '}
                {PRODUCER_TIERS[project.producerTier].name}
              </span>
            </div>
            <span className="pill">
              {project.songs.length}/{project.targetSongs}
            </span>
          </div>

          <div className="bar" style={{ margin: '12px 0' }}>
            <i style={{ width: `${(project.songs.length / project.targetSongs) * 100}%` }} />
          </div>

          <div className="songs">
            {project.songs.length === 0 && <p className="muted">Пока ни одной песни.</p>}
            {project.songs.map((s, i) => (
              <div className="song" key={s.id}>
                <span>
                  {i + 1}. {s.title}
                </span>
                <b className="star">{s.quality.toFixed(1)}★</b>
              </div>
            ))}
          </div>

          {!project.done && (
            <div className="row between wrap" style={{ marginTop: 14 }}>
              <span className="muted tiny">
                Энергия {Math.round(game.artist.stats.energy)} · стресс{' '}
                {Math.round(game.artist.stats.stress)}
              </span>
              <button
                className="primary"
                disabled={game.artist.stats.energy < 15}
                onClick={actions.write}
              >
                Записать песню (неделя)
              </button>
            </div>
          )}
        </section>
      )}

      {project?.done && (
        <section className="card">
          <h3>Выпуск релиза</h3>
          <div className="stack">
            <div>
              <div className="muted tiny">Тип</div>
              <div className="row">
                <button
                  className={releaseType === 'album' ? 'active' : ''}
                  onClick={() => setReleaseType('album')}
                >
                  Альбом (среднее качество)
                </button>
                <button
                  className={releaseType === 'single' ? 'active' : ''}
                  onClick={() => setReleaseType('single')}
                >
                  Сингл (лучшая песня)
                </button>
              </div>
            </div>

            <div>
              <div className="muted tiny">Формат · {era.name}</div>
              <div className="row">
                {formats.map((f) => {
                  const info = FORMATS.find((x) => x.id === f)!
                  return (
                    <button
                      key={f}
                      className={releaseFormat === f ? 'active' : ''}
                      onClick={() => pickFormat(f)}
                    >
                      {info.name} · ~{money(era.formatPrice[f])}
                    </button>
                  )
                })}
              </div>
            </div>

            <label className="field">
              <span>Цена: {money(price)} (рекомендуем {money(era.formatPrice[releaseFormat])})</span>
              <input
                type="range"
                min={Math.max(1, Math.round(era.formatPrice[releaseFormat] * 0.4))}
                max={Math.round(era.formatPrice[releaseFormat] * 2.2)}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
              />
            </label>

            <div>
              <div className="muted tiny">Дистрибуция</div>
              <div className="choice-grid">
                <button
                  className={`choice ${distribution === 'own' ? 'active' : ''}`}
                  onClick={() => setDistribution('own')}
                >
                  <b>Своими силами</b>
                  <small>100% выручки</small>
                  <small>обычный охват</small>
                </button>
                <button
                  className={`choice ${distribution === 'publisher' ? 'active' : ''}`}
                  onClick={() => setDistribution('publisher')}
                >
                  <b>Через издателя</b>
                  <small>−{PUBLISHER_CUT * 100}% выручки</small>
                  <small>
                    охват x{PUBLISHER_REACH}, аванс {money(PUBLISHER_ADVANCE)}
                  </small>
                </button>
              </div>
            </div>

            <div className="row between wrap">
              <span className="muted tiny">Затраты на выпуск: {money(1500)}</span>
              <button
                className="primary"
                onClick={() => actions.release(releaseType, releaseFormat, price, distribution)}
              >
                Выпустить
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
