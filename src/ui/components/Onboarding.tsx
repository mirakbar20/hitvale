import { useGame } from '../store'

const STEPS = [
  {
    title: 'Добро пожаловать в HITVALE',
    text: 'Вы основали музыкальный лейбл. Ваша задача — превратить одного артиста в звезду и пройти путь от винила до стриминга.',
    tab: 'office' as const,
  },
  {
    title: 'Студия и проекты',
    text: 'Записывайте песни по одной за неделю. Студия и продюсер повышают качество, но стоят денег. Когда проект готов — выпускайте релиз.',
    tab: 'project' as const,
  },
  {
    title: 'Артист — ваш главный актив',
    text: 'Следите за энергией и стрессом. Режим «Отдых» восстанавливает силы, «Фокус» ускоряет запись, но повышает стресс.',
    tab: 'artist' as const,
  },
  {
    title: 'Каждый релиз живёт своей жизнью',
    text: 'Продажи зависят от качества, узнаваемости в регионах, эпохи и формата. Хиты поднимаются в чарте и получают сертификаты.',
    tab: 'releases' as const,
  },
  {
    title: 'Туры и мерч',
    text: 'Гастроли приносят живые деньги и славу, мерч продаётся вдвое лучше во время тура. Раз в год можно провести собственный фестиваль.',
    tab: 'tour' as const,
  },
  {
    title: 'Команда и автополитики',
    text: 'Нанимайте промо-менеджера, бухгалтера, юриста и продюсера. Включайте автополитики, чтобы лейбл сам следил за промо, складом и отдыхом артиста.',
    tab: 'staff' as const,
  },
  {
    title: 'Неделя за неделей',
    text: 'Кнопка «Следующая неделя» прокручивает рынок. Следите за кэшем: если он уйдёт слишком глубоко в минус, лейбл обанкротится. Удачи!',
    tab: 'office' as const,
  },
]

export function Onboarding() {
  const step = useGame((s) => s.onboardingStep)
  const setTab = useGame((s) => s.setTab)
  const next = useGame((s) => s.nextOnboarding)
  const dismiss = useGame((s) => s.dismissOnboarding)

  if (step >= STEPS.length) return null
  const current = STEPS[step]

  function go() {
    setTab(current.tab)
    if (step === STEPS.length - 1) dismiss()
    else next()
  }

  return (
    <div className="onboarding-backdrop" role="dialog" aria-modal="true" aria-labelledby="onb-title">
      <div className="onboarding card">
        <div className="onboarding-dots">
          {STEPS.map((_, i) => (
            <i key={i} className={i <= step ? 'on' : ''} />
          ))}
        </div>
        <h2 id="onb-title">{current.title}</h2>
        <p>{current.text}</p>
        <div className="row between">
          <button className="ghost" onClick={dismiss}>
            Пропустить
          </button>
          <button className="primary" onClick={go}>
            {step === STEPS.length - 1 ? 'Начать игру' : 'Далее'}
          </button>
        </div>
      </div>
    </div>
  )
}
