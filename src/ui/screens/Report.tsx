import { useRef, useState } from 'react'
import { useGameActions, useGameState } from '../store'
import { logText, money, num } from '../format'
import { Sparkline } from '../Charts'
import { START_YEARS } from '../../game/eras'
import { DIFFICULTIES } from '../../game/data'
import { ACHIEVEMENTS } from '../../game/achievements'
import type { DifficultyId } from '../../game/types'
import { setLocale } from '../../i18n'
import { useLocale, useT } from '../useLocale'

export function Report() {
  const game = useGameState()
  const actions = useGameActions()
  const t = useT()
  const locale = useLocale()

  const [startYear, setStartYear] = useState(1950)
  const [difficulty, setDifficulty] = useState<DifficultyId>('normal')
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<string | null>(null)

  const totalSold = game.releases.reduce((a, r) => a + r.totalSold, 0)
  const bestChart = game.releases.reduce((min, r) => Math.min(min, r.chartPeak), 999)
  const unlocked = new Set(game.achievements ?? [])

  function doExport() {
    const blob = new Blob([actions.exportState()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `hitvale-save-${game.seed}-${game.week}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  function doImport(file: File) {
    const reader = new FileReader()
    reader.onload = () => {
      const ok = actions.importState(String(reader.result))
      setMessage(ok ? t('report.imported') : t('report.importFailed'))
    }
    reader.readAsText(file)
  }

  return (
    <div className="stack-lg">
      <section className="hero card">
        <div className="eyebrow">{t('report.eyebrow')}</div>
        <h1>{t('report.title')}</h1>
        <p className="muted">
          {t('report.summary', {
            releases: game.releases.length,
            sold: num(totalSold),
            best: bestChart < 999 ? `#${bestChart}` : '—',
          })}
        </p>
        <div className="row wrap" style={{ marginTop: 12 }}>
          <span className="pill">{t('app.language')}: {locale.toUpperCase()}</span>
          <button className="lang-btn" onClick={() => setLocale(locale === 'ru' ? 'en' : 'ru')}>
            {locale === 'ru' ? 'English' : 'Русский'}
          </button>
        </div>
      </section>

      <div className="grid-2">
        <section className="card">
          <h3>{t('report.cash')}</h3>
          <Sparkline data={game.history} field="cash" height={120} />
          <div className="row between" style={{ marginTop: 12 }}>
            <span className="muted tiny">{t('report.now')}</span>
            <b>{money(game.cash)}</b>
          </div>
        </section>

        <section className="card">
          <h3>{t('report.salesWeeks')}</h3>
          <Sparkline data={game.history} field="units" height={120} color="var(--accent-2)" />
          <div className="row between" style={{ marginTop: 12 }}>
            <span className="muted tiny">{t('report.lastWeek')}</span>
            <b>{num(game.history[game.history.length - 1]?.units ?? 0)}</b>
          </div>
        </section>
      </div>

      <section className="card">
        <div className="row between wrap" style={{ marginBottom: 10 }}>
          <h3 style={{ margin: 0 }}>{t('report.achievements')}</h3>
          <span className="pill">
            {t('report.achievementsCount', {
              unlocked: unlocked.size,
              total: ACHIEVEMENTS.length,
            })}
          </span>
        </div>
        <div className="ach-grid">
          {ACHIEVEMENTS.map((a) => {
            const isOpen = unlocked.has(a.id)
            return (
              <div className={`ach-item ${isOpen ? 'open' : ''}`} key={a.id}>
                <span className="ach-icon" aria-hidden="true">
                  {isOpen ? '★' : '☆'}
                </span>
                <div>
                  <b>{t(`ach.${a.id}.name`)}</b>
                  <div className="muted tiny">{t(`ach.${a.id}.desc`)}</div>
                </div>
                <small className="muted">{t(isOpen ? 'ach.unlocked' : 'ach.locked')}</small>
              </div>
            )
          })}
        </div>
      </section>

      <section className="card">
        <h3>{t('report.log')}</h3>
        <div className="log">
          {game.log.map((entry, i) => (
            <div key={i} className={entry.kind}>
              <small>{t('common.weekN', { week: entry.week })}</small>
              {logText(entry)}
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h3>{t('report.save')}</h3>
        <div className="stack">
          <div className="row wrap">
            <button onClick={doExport}>{t('report.download')}</button>
            <button onClick={() => fileRef.current?.click()}>{t('report.upload')}</button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) doImport(file)
                e.target.value = ''
              }}
            />
          </div>
          {message && <p className="muted tiny">{message}</p>}
          <p className="muted tiny">{t('report.autosave')}</p>
        </div>
      </section>

      <section className="card danger-zone">
        <h3>{t('report.newGame')}</h3>
        <div className="stack">
          <label className="field inline">
            <span>{t('report.startYear')}</span>
            <select value={startYear} onChange={(e) => setStartYear(Number(e.target.value))}>
              {START_YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
          <label className="field inline">
            <span>{t('report.difficulty')}</span>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as DifficultyId)}
            >
              {DIFFICULTIES.map((d) => (
                <option key={d.id} value={d.id}>
                  {t(`difficulty.${d.id}.name`)}
                </option>
              ))}
            </select>
          </label>
          <p className="muted tiny">{t(`difficulty.${difficulty}.description`)}</p>
          <button
            className="danger"
            onClick={() => {
              if (confirm(t('report.confirmNew'))) {
                actions.resetTo(Date.now() % 100000, startYear, difficulty)
              }
            }}
          >
            {t('report.restart')}
          </button>
        </div>
      </section>
    </div>
  )
}
