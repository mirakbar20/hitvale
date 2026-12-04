import type { WeekPoint } from '../game/types'
import { useT } from './useLocale'
import { numberLocale } from '../i18n'

interface Props {
  data: WeekPoint[]
  field: 'cash' | 'sales' | 'units' | 'recognition'
  color?: string
  height?: number
  label?: string
}

export function Sparkline({ data, field, color = 'var(--accent)', height = 48, label }: Props) {
  const t = useT()
  if (data.length < 2) {
    return (
      <div className="muted" style={{ fontSize: 12 }}>
        {t('app.minTwoWeeks')}
      </div>
    )
  }

  const values = data.map((d) => d[field])
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const w = 100
  const step = w / (values.length - 1)

  const points = values
    .map((v, i) => {
      const x = i * step
      const y = height - ((v - min) / span) * (height - 4) - 2
      return `${x.toFixed(2)},${y.toFixed(2)}`
    })
    .join(' ')

  const areaPoints = `0,${height} ${points} ${w},${height}`
  const last = values[values.length - 1]

  return (
    <div>
      {label && (
        <div className="row between" style={{ marginBottom: 4 }}>
          <span className="muted" style={{ fontSize: 12 }}>
            {label}
          </span>
          <b style={{ fontSize: 13 }}>{last.toLocaleString(numberLocale())}</b>
        </div>
      )}
      <svg
        viewBox={`0 0 ${w} ${height}`}
        preserveAspectRatio="none"
        style={{ width: '100%', height, display: 'block' }}
        role="img"
        aria-label={`${label ?? field}: ${last}`}
      >
        <polygon points={areaPoints} fill={color} opacity={0.12} />
        <polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth={1.4}
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  )
}

export function Bars({
  data,
  field,
  height = 56,
  label,
}: {
  data: WeekPoint[]
  field: 'sales' | 'costs'
  height?: number
  label?: string
}) {
  const t = useT()
  const slice = data.slice(-24)
  if (slice.length === 0) return null
  const max = Math.max(...slice.map((d) => d[field]), 1)

  return (
    <div>
      {label && (
        <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>
          {label}
        </div>
      )}
      <div className="bars" style={{ height }}>
        {slice.map((d) => (
          <i
            key={d.week}
            title={t('app.weekLabel', { week: d.week, value: d[field].toLocaleString(numberLocale()) })}
            style={{ height: `${Math.max(2, (d[field] / max) * 100)}%` }}
            className={field}
          />
        ))}
      </div>
    </div>
  )
}
