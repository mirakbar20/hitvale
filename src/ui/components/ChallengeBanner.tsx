import {
  challengeById,
  challengeComplete,
  challengeProgress,
} from '../../game/challenges'
import type { GameState } from '../../game/types'
import { money } from '../format'
import { useT } from '../useLocale'

export function ChallengeBanner({ state }: { state: GameState }) {
  const t = useT()
  const ch = state.challenge
  const def = challengeById(ch?.id)
  if (!ch || !def) return null

  const current = challengeProgress(state, def)
  const target = def.goal.target
  const status = ch.won ? 'won' : ch.failed ? 'failed' : 'active'
  const deadlineYear = def.year + def.years
  const pct =
    def.goal.kind === 'chart'
      ? challengeComplete(state, def)
        ? 100
        : 0
      : Math.min(100, Math.round((current / Math.max(1, target)) * 100))

  let goal: string
  switch (def.goal.kind) {
    case 'recognition':
      goal = t('challenge.goal.recognition', {
        region: `@region.${def.goal.region}`,
        current,
        target,
      })
      break
    case 'formatAlbums':
      goal = t('challenge.goal.formatAlbums', {
        format: `@format.${def.goal.format}`,
        current,
        target,
      })
      break
    case 'cash':
      goal = t('challenge.goal.cash', { current: money(current), target: money(target) })
      break
    case 'chart':
      goal = t('challenge.goal.chart', {
        current: current > 999 ? '—' : `#${current}`,
        target,
      })
      break
  }

  return (
    <section
      className={`card challenge-banner ${status}`}
      aria-label={t('challenge.eyebrow')}
    >
      <div className="row between wrap">
        <div>
          <div className="eyebrow">{t('challenge.eyebrow')}</div>
          <h2>{t(`challenge.${def.id}.name`)}</h2>
          <p className="muted">{goal}</p>
        </div>
        <div className="challenge-status">
          <span className={`challenge-state ${status}`}>
            {status === 'won'
              ? t('challenge.won')
              : status === 'failed'
                ? t('challenge.failed')
                : t('challenge.deadline', { year: deadlineYear })}
          </span>
        </div>
      </div>
      <div
        className="bar challenge-bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={target}
        aria-valuenow={def.goal.kind === 'chart' ? (pct === 100 ? target : 0) : current}
        aria-label={t('challenge.eyebrow')}
      >
        <i style={{ width: `${pct}%` }} />
      </div>
      {def.goal.kind !== 'chart' && (
        <span className="muted tiny">{Math.min(100, pct)}%</span>
      )}
    </section>
  )
}
