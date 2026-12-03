import { useRef, useState } from 'react'
import { useGameActions, useGameState } from '../store'
import { money, num } from '../format'
import { Sparkline } from '../Charts'
import { START_YEARS } from '../../game/eras'
import { DIFFICULTIES } from '../../game/data'
import type { DifficultyId } from '../../game/types'

export function Report() {
  const game = useGameState()
  const actions = useGameActions()

  const [startYear, setStartYear] = useState(1950)
  const [difficulty, setDifficulty] = useState<DifficultyId>('normal')
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<string | null>(null)

  const totalSold = game.releases.reduce((a, r) => a + r.totalSold, 0)
  const bestChart = game.releases.reduce((min, r) => Math.min(min, r.chartPeak), 999)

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
      setMessage(ok ? 'Сохранение загружено.' : 'Не удалось прочитать файл сохранения.')
    }
    reader.readAsText(file)
  }

  return (
    <div className="stack-lg">
      <section className="hero card">
        <div className="eyebrow">Отчёт</div>
        <h1>Итоги лейбла</h1>
        <p className="muted">
          {game.releases.length} релизов · {num(totalSold)} копий · лучшая позиция{' '}
          {bestChart < 999 ? `#${bestChart}` : '—'}
        </p>
      </section>

      <div className="grid-2">
        <section className="card">
          <h3>Кэш</h3>
          <Sparkline data={game.history} field="cash" height={120} />
          <div className="row between" style={{ marginTop: 12 }}>
            <span className="muted tiny">Сейчас</span>
            <b>{money(game.cash)}</b>
          </div>
        </section>

        <section className="card">
          <h3>Продажи по неделям</h3>
          <Sparkline data={game.history} field="units" height={120} color="var(--accent-2)" />
          <div className="row between" style={{ marginTop: 12 }}>
            <span className="muted tiny">Последняя неделя</span>
            <b>{num(game.history[game.history.length - 1]?.units ?? 0)}</b>
          </div>
        </section>
      </div>

      <section className="card">
        <h3>Журнал</h3>
        <div className="log">
          {game.log.map((entry, i) => (
            <div key={i} className={entry.kind}>
              <small>нед. {entry.week}</small>
              {entry.text}
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h3>Сохранение</h3>
        <div className="stack">
          <div className="row wrap">
            <button onClick={doExport}>Скачать JSON</button>
            <button onClick={() => fileRef.current?.click()}>Загрузить JSON</button>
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
          <p className="muted tiny">
            Прогресс сохраняется автоматически в браузере. JSON-файл можно перенести на другое
            устройство.
          </p>
        </div>
      </section>

      <section className="card danger-zone">
        <h3>Новая игра</h3>
        <div className="stack">
          <label className="field inline">
            <span>Стартовый год</span>
            <select value={startYear} onChange={(e) => setStartYear(Number(e.target.value))}>
              {START_YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
          <label className="field inline">
            <span>Сложность</span>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as DifficultyId)}
            >
              {DIFFICULTIES.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <p className="muted tiny">{DIFFICULTIES.find((d) => d.id === difficulty)?.description}</p>
          <button
            className="danger"
            onClick={() => {
              if (confirm('Начать новую игру? Текущий прогресс будет потерян.')) {
                actions.resetTo(Date.now() % 100000, startYear, difficulty)
              }
            }}
          >
            Начать заново
          </button>
        </div>
      </section>
    </div>
  )
}
