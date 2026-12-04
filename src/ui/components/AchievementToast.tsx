import { useEffect, useState } from 'react'
import { useGame } from '../store'
import { ACHIEVEMENTS } from '../../game/achievements'
import { useT } from '../useLocale'

export function AchievementToast() {
  const t = useT()
  const unlocked = useGame((s) => s.game.achievements)
  const [visible, setVisible] = useState<string | null>(null)
  const [seen, setSeen] = useState<string[]>(() => unlocked ?? [])

  useEffect(() => {
    const fresh = (unlocked ?? []).filter((id) => !seen.includes(id))
    if (fresh.length === 0) return
    setSeen(unlocked ?? [])
    setVisible(fresh[fresh.length - 1])
    const timer = setTimeout(() => setVisible(null), 5000)
    return () => clearTimeout(timer)
  }, [unlocked, seen])

  if (!visible) return null
  const def = ACHIEVEMENTS.find((a) => a.id === visible)
  if (!def) return null

  return (
    <div className="ach-toast" role="status" aria-live="polite">
      <span className="ach-toast-icon" aria-hidden="true">
        ★
      </span>
      <div>
        <small>{t('ach.eyebrow')}</small>
        <b>{t('ach.unlockedToast', { name: `@ach.${def.id}.name` })}</b>
      </div>
    </div>
  )
}
