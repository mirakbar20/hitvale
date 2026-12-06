import { useState } from 'react'
import { CHALLENGES, type ChallengeId } from '../../game/challenges'
import { eraForYear, START_YEARS } from '../../game/eras'
import { ageBracketFor, AGE_BRACKETS, BACKGROUNDS } from '../../game/player'
import type { BackgroundId, DifficultyId } from '../../game/types'
import { useGame, useGameActions } from '../store'
import type { SlotId } from '../saves'
import { useT } from '../useLocale'

type Mode = 'career' | 'sandbox' | 'challenge'

const AGE_PICK: Record<string, number> = {
  teen: 18,
  rising: 22,
  star: 27,
  veteran: 34,
  legend: 45,
}

const DIFFICULTIES: DifficultyId[] = ['easy', 'normal', 'hard']

export function NewGame({ onBack }: { onBack: () => void }) {
  const t = useT()
  const actions = useGameActions()
  const slots = useGame((s) => s.slots)
  const active = useGame((s) => s.activeSlot)
  const [mode, setMode] = useState<Mode>('career')
  const [challengeId, setChallengeId] = useState<ChallengeId>('punk77')
  const [difficulty, setDifficulty] = useState<DifficultyId>('normal')
  const [year, setYear] = useState(START_YEARS[0])
  const [slotId, setSlotId] = useState<SlotId>(
    () => slots.find((s) => s.empty)?.id ?? active ?? 1,
  )
  const [name, setName] = useState('')
  const [stageName, setStageName] = useState('')
  const [age, setAge] = useState(24)
  const [backgroundId, setBackgroundId] = useState<BackgroundId>('street')
  const [error, setError] = useState('')

  const bracket = ageBracketFor(age)
  const scenario = CHALLENGES.find((c) => c.id === challengeId) ?? CHALLENGES[0]
  const effectiveDifficulty: DifficultyId =
    mode === 'sandbox' ? 'sandbox' : mode === 'challenge' ? scenario.difficulty : difficulty
  const effectiveYear = mode === 'challenge' ? scenario.year : year
  const selectedSlot = slots.find((s) => s.id === slotId)
  const overwrite = Boolean(selectedSlot && !selectedSlot.empty)

  const start = (quick: boolean) => {
    if (!quick && !name.trim()) {
      setError(t('newgame.nameRequired'))
      return
    }
    const seed = Math.floor(Math.random() * 900000) + 1000
    const quickCareer = quick && mode !== 'challenge'
    actions.newGame(
      seed,
      quickCareer ? START_YEARS[0] : effectiveYear,
      quickCareer ? 'normal' : effectiveDifficulty,
      quick
        ? { age: 24, backgroundId: 'street' }
        : {
            name: name.trim(),
            stageName: stageName.trim(),
            age,
            backgroundId,
          },
      slotId,
      mode === 'challenge' ? challengeId : undefined,
    )
  }

  return (
    <div className="app menu">
      <div className="menu-shell ng-shell">
        <header className="ng-head">
          <button id="newgame-back" className="ghost" onClick={onBack}>
            ← {t('newgame.back')}
          </button>
          <div>
            <h1>{t('newgame.title')}</h1>
            <p className="muted">{t('newgame.subtitle')}</p>
          </div>
        </header>

        <form
          className="ng"
          onSubmit={(e) => {
            e.preventDefault()
            start(false)
          }}
        >
          <section className="ng-section" aria-labelledby="ng-mode">
            <h2 id="ng-mode">{t('newgame.mode')}</h2>
            <div className="ng-grid" role="group" aria-labelledby="ng-mode">
              <button
                type="button"
                id="mode-career"
                className={`ng-card ${mode === 'career' ? 'active' : ''}`}
                aria-pressed={mode === 'career'}
                onClick={() => setMode('career')}
              >
                <b>{t('newgame.modeCareer')}</b>
                <span className="muted tiny">{t('newgame.modeCareerHint')}</span>
              </button>
              <button
                type="button"
                id="mode-sandbox"
                className={`ng-card ${mode === 'sandbox' ? 'active' : ''}`}
                aria-pressed={mode === 'sandbox'}
                onClick={() => setMode('sandbox')}
              >
                <b>{t('newgame.modeSandbox')}</b>
                <span className="muted tiny">{t('newgame.modeSandboxHint')}</span>
              </button>
              <div className="ng-card disabled" aria-disabled="true">
                <b>{t('newgame.modeStory')}</b>
                <span className="muted tiny">{t('menu.soon')}</span>
              </div>
              <button
                type="button"
                id="mode-challenge"
                className={`ng-card ${mode === 'challenge' ? 'active' : ''}`}
                aria-pressed={mode === 'challenge'}
                onClick={() => setMode('challenge')}
              >
                <b>{t('newgame.modeChallenge')}</b>
                <span className="muted tiny">{t('newgame.modeChallengeHint')}</span>
              </button>
            </div>
          </section>

          {mode === 'challenge' && (
            <section className="ng-section" aria-labelledby="ng-scenario">
              <h2 id="ng-scenario">{t('newgame.scenario')}</h2>
              <div className="challenge-grid" role="group" aria-labelledby="ng-scenario">
                {CHALLENGES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`challenge-card ${challengeId === c.id ? 'active' : ''}`}
                    aria-pressed={challengeId === c.id}
                    onClick={() => setChallengeId(c.id)}
                  >
                    <b>{t(`challenge.${c.id}.name`)}</b>
                    <span className="muted tiny">{t(`challenge.${c.id}.desc`)}</span>
                    <span className="challenge-meta">
                      {c.year} · {t(`difficulty.${c.difficulty}.name`)} ·{' '}
                      {t('challenge.deadline', { year: c.year + c.years })}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {mode !== 'challenge' && (
            <div className="ng-row">
              <section className="ng-section">
                <h2>{t('newgame.difficulty')}</h2>
                <div className="ng-chips" role="group" aria-label={t('newgame.difficulty')}>
                  {DIFFICULTIES.map((id) => (
                    <button
                      key={id}
                      type="button"
                      className={`chip ${effectiveDifficulty === id ? 'active' : ''}`}
                      aria-pressed={effectiveDifficulty === id}
                      disabled={mode === 'sandbox'}
                      onClick={() => setDifficulty(id)}
                    >
                      {t(`difficulty.${id}.name`)}
                    </button>
                  ))}
                  {mode === 'sandbox' && (
                    <span className="chip active">{t('difficulty.sandbox.name')}</span>
                  )}
                </div>
              </section>

              <section className="ng-section">
                <label className="ng-label" htmlFor="newgame-year">
                  {t('newgame.year')}
                </label>
                <select
                  id="newgame-year"
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                >
                  {START_YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y} · {t(`era.${eraForYear(y).id}.short`)}
                    </option>
                  ))}
                </select>
              </section>
            </div>
          )}

          <section className="ng-section" aria-labelledby="ng-slot">
            <h2 id="ng-slot">{t('newgame.slot')}</h2>
            <div className="slot-grid" role="group" aria-labelledby="ng-slot">
              {slots.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`slot-card ${slotId === s.id ? 'active' : ''}`}
                  aria-pressed={slotId === s.id}
                  onClick={() => setSlotId(s.id)}
                >
                  <span className="eyebrow">
                    {t('menu.slot', { n: s.id })}
                    {s.id === active ? ` · ${t('menu.slotActive')}` : ''}
                  </span>
                  {s.empty ? (
                    <span className="muted tiny">{t('newgame.slotEmpty')}</span>
                  ) : (
                    <span className="tiny">
                      {t('menu.saveInfo', {
                        artist: s.artist ?? '',
                        year: s.year ?? 0,
                        week: s.week ?? 0,
                      })}
                    </span>
                  )}
                </button>
              ))}
            </div>
            {overwrite && (
              <p className="muted tiny">{t('newgame.slotOverwrite', { n: slotId })}</p>
            )}
          </section>

          <section className="ng-section" aria-labelledby="ng-character">
            <h2 id="ng-character">{t('newgame.character')}</h2>
            <div className="ng-row">
              <div className="field">
                <label htmlFor="newgame-name">{t('newgame.name')}</label>
                <input
                  id="newgame-name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value)
                    if (error) setError('')
                  }}
                  placeholder={t('newgame.namePlaceholder')}
                  autoComplete="off"
                  maxLength={40}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'newgame-error' : undefined}
                />
              </div>
              <div className="field">
                <label htmlFor="newgame-stage">{t('newgame.stageName')}</label>
                <input
                  id="newgame-stage"
                  value={stageName}
                  onChange={(e) => setStageName(e.target.value)}
                  placeholder={t('newgame.stageNamePlaceholder')}
                  autoComplete="off"
                  maxLength={40}
                />
              </div>
            </div>

            <fieldset className="ng-fieldset">
              <legend>
                {t('newgame.age')}: <b>{age}</b>
              </legend>
              <div className="age-grid">
                {AGE_BRACKETS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    className={`age-card ${bracket.id === b.id ? 'active' : ''}`}
                    aria-pressed={bracket.id === b.id}
                    onClick={() => setAge(AGE_PICK[b.id])}
                  >
                    <span className="age-range">{t(`age.${b.id}.range`)}</span>
                    <b>{t(`age.${b.id}.name`)}</b>
                    <span className="muted tiny">{t(`age.${b.id}.desc`)}</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="ng-fieldset">
              <legend>{t('newgame.background')}</legend>
              <div className="bg-grid">
                {BACKGROUNDS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    className={`bg-card ${backgroundId === b.id ? 'active' : ''}`}
                    aria-pressed={backgroundId === b.id}
                    onClick={() => setBackgroundId(b.id)}
                  >
                    <b>{t(`bg.${b.id}.name`)}</b>
                    <span className="muted tiny">{t(`bg.${b.id}.desc`)}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          </section>

          <footer className="ng-footer">
            {error && (
              <p id="newgame-error" role="alert" className="ng-error">
                {error}
              </p>
            )}
            <button id="newgame-quick" type="button" className="ghost" onClick={() => start(true)}>
              {t('newgame.quick')}
            </button>
            <button id="newgame-start" type="submit" className="primary">
              {t('newgame.start')}
            </button>
          </footer>
        </form>
      </div>
    </div>
  )
}
