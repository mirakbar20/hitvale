import { useEffect, useState } from 'react'
import { availableFormats, currentEra } from '../../game/engine'
import {
  PUBLISHER_ADVANCE,
  PUBLISHER_CUT,
  PUBLISHER_REACH,
  FORMATS,
  PRODUCER_TIERS,
  STUDIO_TIERS,
} from '../../game/data'
import type { Distribution, FormatId, ReleaseType } from '../../game/types'
import { useGameActions, useGameState } from '../store'
import { money } from '../format'
import { useT } from '../useLocale'

export function Studio() {
  const game = useGameState()
  const actions = useGameActions()
  const t = useT()
  const era = currentEra(game)
  const formats = availableFormats(game)

  const [title, setTitle] = useState(() => t('studio.defaultTitle'))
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
        <div className="eyebrow">{t('studio.eyebrow', { era: `@era.${era.id}.name` })}</div>
        <h1>{t('studio.title')}</h1>
        <p className="muted">{t('studio.intro')}</p>
      </section>

      {!project ? (
        <section className="card">
          <h3>{t('studio.newProject')}</h3>
          <div className="stack">
            <label className="field">
              <span>{t('studio.name')}</span>
              <input value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>
            <label className="field">
              <span>{t('studio.songsInProject', { count: targetSongs })}</span>
              <input
                type="range"
                min={1}
                max={12}
                value={targetSongs}
                onChange={(e) => setTargetSongs(Number(e.target.value))}
              />
            </label>

            <div>
              <div className="muted tiny">{t('studio.studioLabel')}</div>
              <div className="choice-grid">
                {STUDIO_TIERS.map((s, i) => (
                  <button
                    key={s.name}
                    className={`choice ${studioTier === i ? 'active' : ''}`}
                    onClick={() => setStudioTier(i)}
                  >
                    <b>{t(`studio.${i}.name`)}</b>
                    <small>{t('studio.quality', { mult: s.mult })}</small>
                    <small>{t('studio.perWeek', { cost: money(s.weeklyCost) })}</small>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="muted tiny">{t('studio.producerLabel')}</div>
              <div className="choice-grid">
                {PRODUCER_TIERS.map((p, i) => (
                  <button
                    key={p.name}
                    className={`choice ${producerTier === i ? 'active' : ''}`}
                    onClick={() => setProducerTier(i)}
                  >
                    <b>{t(`producer.${i}.name`)}</b>
                    <small>{t('studio.quality', { mult: p.mult })}</small>
                    <small>{t('studio.advance', { cost: money(p.cost) })}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="row between wrap">
              <span className="muted tiny">
                {t('studio.estimate', { weeks: targetSongs, advance: money(producerCost) })}
              </span>
              <button
                className="primary"
                disabled={!canStart || !title.trim()}
                onClick={() => actions.start(title.trim(), targetSongs, studioTier, producerTier)}
              >
                {t('studio.start')}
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
                {t(`studio.${project.studioTier}.name`)} · {t('studio.producerLabel').toLowerCase()}{' '}
                {t(`producer.${project.producerTier}.name`)}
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
            {project.songs.length === 0 && <p className="muted">{t('studio.songsEmpty')}</p>}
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
                {t('studio.energyStress', {
                  energy: Math.round(game.artist.stats.energy),
                  stress: Math.round(game.artist.stats.stress),
                })}
              </span>
              <button
                className="primary"
                disabled={game.artist.stats.energy < 15}
                onClick={actions.write}
              >
                {t('studio.writeSong')}
              </button>
            </div>
          )}
        </section>
      )}

      {project?.done && (
        <section className="card">
          <h3>{t('studio.releaseTitle')}</h3>
          <div className="stack">
            <div>
              <div className="muted tiny">{t('studio.type')}</div>
              <div className="row">
                <button
                  className={releaseType === 'album' ? 'active' : ''}
                  onClick={() => setReleaseType('album')}
                >
                  {t('studio.album')}
                </button>
                <button
                  className={releaseType === 'single' ? 'active' : ''}
                  onClick={() => setReleaseType('single')}
                >
                  {t('studio.single')}
                </button>
              </div>
            </div>

            <div>
              <div className="muted tiny">{t('studio.format', { era: `@era.${era.id}.name` })}</div>
              <div className="row">
                {formats.map((f) => {
                  return (
                    <button
                      key={f}
                      className={releaseFormat === f ? 'active' : ''}
                      onClick={() => pickFormat(f)}
                    >
                      {t('studio.formatButton', {
                        format: `@format.${f}`,
                        price: money(era.formatPrice[f]),
                      })}
                    </button>
                  )
                })}
              </div>
            </div>

            <label className="field">
              <span>
                {t('studio.price', {
                  price: money(price),
                  recommended: money(era.formatPrice[releaseFormat]),
                })}
              </span>
              <input
                type="range"
                min={Math.max(1, Math.round(era.formatPrice[releaseFormat] * 0.4))}
                max={Math.round(era.formatPrice[releaseFormat] * 2.2)}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
              />
            </label>

            <div>
              <div className="muted tiny">{t('studio.distribution')}</div>
              <div className="choice-grid">
                <button
                  className={`choice ${distribution === 'own' ? 'active' : ''}`}
                  onClick={() => setDistribution('own')}
                >
                  <b>{t('studio.own')}</b>
                  <small>{t('studio.ownCut')}</small>
                  <small>{t('studio.ownReach')}</small>
                </button>
                <button
                  className={`choice ${distribution === 'publisher' ? 'active' : ''}`}
                  onClick={() => setDistribution('publisher')}
                >
                  <b>{t('studio.publisher')}</b>
                  <small>{t('studio.publisherCut', { cut: PUBLISHER_CUT * 100 })}</small>
                  <small>
                    {t('studio.publisherReach', {
                      reach: PUBLISHER_REACH,
                      advance: money(PUBLISHER_ADVANCE),
                    })}
                  </small>
                </button>
              </div>
            </div>

            <div className="row between wrap">
              <span className="muted tiny">{t('studio.releaseCost', { cost: money(1500) })}</span>
              <button
                className="primary"
                onClick={() => actions.release(releaseType, releaseFormat, price, distribution)}
              >
                {t('studio.release')}
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
