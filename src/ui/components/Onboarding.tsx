import { useGame } from '../store'
import { useT } from '../useLocale'

const STEPS: Array<{ key: string; tab: 'office' | 'project' | 'artist' | 'releases' | 'tour' | 'staff' }> = [
  { key: 'text', tab: 'office' },
  { key: 'studio', tab: 'project' },
  { key: 'artist', tab: 'artist' },
  { key: 'releases', tab: 'releases' },
  { key: 'tour', tab: 'tour' },
  { key: 'staff', tab: 'staff' },
  { key: 'week', tab: 'office' },
]

export function Onboarding() {
  const step = useGame((s) => s.onboardingStep)
  const setTab = useGame((s) => s.setTab)
  const next = useGame((s) => s.nextOnboarding)
  const dismiss = useGame((s) => s.dismissOnboarding)
  const t = useT()

  if (step >= STEPS.length) return null
  const current = STEPS[step]
  const titleKey = current.key === 'text' ? 'onb.title' : `onb.${current.key}.title`
  const textKey = current.key === 'text' ? 'onb.text' : `onb.${current.key}.text`
  const whyKey = `onb.${current.key}.why`

  function go() {
    setTab(current.tab)
    if (step === STEPS.length - 1) dismiss()
    else next()
  }

  return (
    <div className="onboarding-backdrop" role="dialog" aria-modal="true" aria-labelledby="onb-title">
      <div className="onboarding card">
        <div className="onboarding-dots">
          {STEPS.map((s, i) => (
            <i key={s.key} className={i <= step ? 'on' : ''} />
          ))}
        </div>
        <h2 id="onb-title">{t(titleKey)}</h2>
        <p>{t(textKey)}</p>
        <details className="onb-why">
          <summary>{t('onb.why')}</summary>
          <p className="muted">{t(whyKey)}</p>
        </details>
        <div className="row between">
          <button className="ghost" onClick={dismiss}>
            {t('onb.skip')}
          </button>
          <button className="primary" onClick={go}>
            {step === STEPS.length - 1 ? t('onb.start') : t('onb.next')}
          </button>
        </div>
      </div>
    </div>
  )
}
