import { useState } from 'react'
import { GENRES, REGIONS } from '../../game/data'
import { FAN_SEGMENTS } from '../../game/fans'
import { NPCS } from '../../game/relationships'
import {
  currentAge,
  currentEra,
  IMAGE_SHIFT_COOLDOWN,
  IMAGE_SHIFT_COST,
  NPC_TALK_COOLDOWN,
  NPC_TALK_COST,
  rivalPressureFor,
} from '../../game/engine'
import { ageBracketFor } from '../../game/player'
import type { GenreId, Persona, RegionId } from '../../game/types'
import { useGameActions, useGameState } from '../store'
import { modeHint, modeLabel, money, regionName } from '../format'
import { useT } from '../useLocale'

const STAT_KEYS: Array<'songwriting' | 'charisma' | 'uniqueSound' | 'collaborative'> = [
  'songwriting',
  'charisma',
  'uniqueSound',
  'collaborative',
]

export function Artist() {
  const game = useGameState()
  const actions = useGameActions()
  const t = useT()
  const era = currentEra(game)
  const a = game.artist
  const age = currentAge(game)
  const bracket = ageBracketFor(age)
  const persona = a.persona
  const axes: Array<keyof Persona> = ['scandal', 'artistry', 'commerce', 'loyalty']
  const lastShift = a.lastShiftWeek ?? 0
  const cooldownLeft = lastShift > 0 ? Math.max(0, lastShift + IMAGE_SHIFT_COOLDOWN - game.week) : 0
  const canShift = cooldownLeft === 0 && game.cash >= IMAGE_SHIFT_COST
  const fans = game.fans ?? {}
  const topFan = FAN_SEGMENTS.reduce(
    (best, id) => ((fans[id] ?? 0) > (fans[best] ?? 0) ? id : best),
    FAN_SEGMENTS[0],
  )
  const relationships = game.relationships ?? {}
  const lastSocial = game.lastSocialWeek ?? 0
  const socialLeft = lastSocial > 0 ? Math.max(0, lastSocial + NPC_TALK_COOLDOWN - game.week) : 0
  const canTalk = socialLeft === 0 && game.cash >= NPC_TALK_COST

  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(a.name)
  const [genre, setGenre] = useState<GenreId>(a.genre)
  const [region, setRegion] = useState<RegionId>(a.homeRegion)

  function openEditor() {
    setName(a.name)
    setGenre(a.genre)
    setRegion(a.homeRegion)
    setEditing(true)
  }

  function save() {
    if (!name.trim()) return
    actions.editArtist(name, genre, region)
    setEditing(false)
  }

  return (
    <div className="stack-lg">
      <section className="hero card">
        <div className="row between wrap">
          <div>
            <div className="eyebrow">{t('artist.eyebrow', { genre: `@genre.${a.genre}` })}</div>
            <h1>{a.name}</h1>
            <p className="muted">
              {t('artist.homeRegion', {
                region: `@region.${a.homeRegion}`,
                demand: era.genreDemand[a.genre],
              })}
            </p>
            <p className="muted tiny">
              {t('newgame.age')}: {age} · {t(`age.${bracket.id}.name`)} ·{' '}
              {t(`bg.${game.player.backgroundId}.name`)}
            </p>
          </div>
          <button id="edit-artist" onClick={openEditor}>{t('artist.rename')}</button>
        </div>

        {editing && (
          <div className="editor">
            <div className="stack">
              <label className="field">
                <span>{t('artist.nameLabel')}</span>
                <input value={name} maxLength={32} onChange={(e) => setName(e.target.value)} />
              </label>
              <label className="field">
                <span>{t('artist.genreLabel')}</span>
                <select value={genre} onChange={(e) => setGenre(e.target.value as GenreId)}>
                  {GENRES.map((g) => (
                    <option key={g.id} value={g.id}>
                      {t(`genre.${g.id}`)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>{t('artist.regionLabel')}</span>
                <select value={region} onChange={(e) => setRegion(e.target.value as RegionId)}>
                  {REGIONS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {regionName(r.id)}
                    </option>
                  ))}
                </select>
              </label>
              <p className="muted tiny">{t('artist.editHint')}</p>
              <div className="row">
                <button className="primary" disabled={!name.trim()} onClick={save}>
                  {t('artist.save')}
                </button>
                <button onClick={() => setEditing(false)}>{t('artist.cancel')}</button>
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="grid-2">
        <section className="card">
          <h3>{t('artist.stats')}</h3>
          <div className="stack">
            {STAT_KEYS.map((key) => (
              <div className="stat" key={key}>
                <span>
                  {t(`artist.stat.${key}`)}{' '}
                  <small className="muted tiny">{t(`artist.stat.${key}Hint`)}</small>
                </span>
                <b>{Math.round(a.stats[key])}</b>
                <div className="bar">
                  <i style={{ width: `${a.stats[key]}%` }} />
                </div>
              </div>
            ))}
            <div className="stat">
              <span>{t('artist.energy')}</span>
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
              <span>{t('artist.stress')}</span>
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
          <h3>{t('artist.mode')}</h3>
          <div className="stack">
            {(['work', 'focus', 'chill'] as const).map((m) => (
              <button
                key={m}
                className={`choice wide ${a.mode === m ? 'active' : ''}`}
                onClick={() => actions.setMode(m)}
              >
                <b>{modeLabel(m)}</b>
                <small>{modeHint(m)}</small>
              </button>
            ))}
          </div>
          {a.stats.stress > 70 && <p className="warn tiny">{t('artist.highStress')}</p>}
        </section>
      </div>

      <section className="card">
        <div className="row between wrap">
          <h3>{t('persona.title')}</h3>
          <span className="muted tiny">
            {cooldownLeft > 0
              ? t('persona.cooldown', { week: lastShift + IMAGE_SHIFT_COOLDOWN })
              : t('persona.cost', { price: money(IMAGE_SHIFT_COST) })}
          </span>
        </div>
        <p className="muted tiny">{t('persona.hint')}</p>
        <div className="persona-list">
          {axes.map((axis) => (
            <div className="persona-row" key={axis}>
              <div className="persona-name">
                <b>{t(`persona.${axis}`)}</b>
                <small className="muted tiny">{t(`persona.${axis}.hint`)}</small>
              </div>
              <b className="persona-val">{persona[axis]}</b>
              <button
                className="ghost persona-shift"
                disabled={!canShift}
                aria-label={t('persona.shiftTo', { axis: t(`persona.${axis}`) })}
                onClick={() => actions.shiftPersona(axis)}
              >
                +5
              </button>
              <div className="bar">
                <i style={{ width: `${persona[axis]}%` }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card fans-card">
        <div className="row between wrap">
          <h3>{t('fans.title')}</h3>
          <span className="muted tiny">{t('fans.top', { segment: t(`fans.${topFan}.name`) })}</span>
        </div>
        <p className="muted tiny">{t('fans.hint')}</p>
        <div className="stack">
          {FAN_SEGMENTS.map((id) => (
            <div className="stat slim" key={id}>
              <span>
                {t(`fans.${id}.name`)} <small className="muted tiny">{t(`fans.${id}.hint`)}</small>
              </span>
              <b>{Math.round(fans[id] ?? 0)}</b>
              <div className="bar">
                <i style={{ width: `${fans[id] ?? 0}%` }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card relationships-card">
        <div className="row between wrap">
          <h3>{t('relations.title')}</h3>
          <span className="muted tiny">
            {socialLeft > 0
              ? t('relations.cooldown', { week: lastSocial + NPC_TALK_COOLDOWN })
              : t('relations.cost', { price: money(NPC_TALK_COST) })}
          </span>
        </div>
        <p className="muted tiny">{t('relations.hint')}</p>
        <div className="relations-list">
          {NPCS.map((id) => {
            const value = relationships[id] ?? 0
            return (
              <div className="relation-row" key={id}>
                <div className="relation-name">
                  <b>{t(`npc.${id}.name`)}</b>
                  <small className="muted tiny">{t(`npc.${id}.hint`)}</small>
                </div>
                <b className={value < 0 ? 'neg' : ''}>
                  {value > 0 ? `+${value}` : value}
                </b>
                <button
                  className="ghost relation-talk"
                  disabled={!canTalk}
                  aria-label={t('relations.talkTo', { name: t(`npc.${id}.name`) })}
                  onClick={() => actions.talkToNpc(id)}
                >
                  {t('relations.talk')}
                </button>
                <div className={`bar relation-bar ${value < 0 ? 'neg' : ''}`}>
                  <i style={{ width: `${Math.abs(value)}%` }} />
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section className="card">
        <h3>{t('artist.recognition')}</h3>
        <div className="stack">
          {REGIONS.map((r) => (
            <div className="stat slim" key={r.id}>
              <span>{regionName(r.id)}</span>
              <b>{game.recognition[r.id].toFixed(1)}%</b>
              <div className="bar">
                <i style={{ width: `${game.recognition[r.id]}%` }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h3>{t('artist.reputation')}</h3>
        <div className="row wrap">
          <span className="pill">{t('artist.fame', { value: Math.round(a.fame) })}</span>
          <span className="pill hot">{t('artist.awards', { count: game.awards })}</span>
          <span className="pill">{t('artist.changes', { count: game.artistChanges })}</span>
          <span className="pill">
            {t('artist.rivalPressure', { percent: Math.round(rivalPressureFor(game) * 100) })}
          </span>
        </div>
      </section>
    </div>
  )
}
