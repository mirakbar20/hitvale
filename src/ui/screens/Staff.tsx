import { STAFF_ROLES } from '../../game/data'
import type { Policies } from '../../game/types'
import { campaignCost, currentYear, hasStaff, staffSalary, taxRate } from '../../game/engine'
import { useGameActions, useGameState } from '../store'
import { money, num } from '../format'

const POLICY_ROWS: Array<{ key: keyof Policies; name: string; hint: string }> = [
  {
    key: 'autoPromo',
    name: 'Автопромо',
    hint: 'Запускает локальную кампанию в лучшем регионе, если кампаний нет, а кэш выше $12 000.',
  },
  {
    key: 'autoReissue',
    name: 'Автопереиздания',
    hint: 'Переиздаёт релизы, как только истекает кулдаун и хватает денег.',
  },
  {
    key: 'autoMerch',
    name: 'Автозаказ мерча',
    hint: 'Держит склад не ниже 100 единиц футболок при кэше от $5 000.',
  },
  {
    key: 'autoRest',
    name: 'Автоотдых',
    hint: 'Отправляет артиста в отдых при стрессе выше 70% и возвращает к работе ниже 25%.',
  },
]

export function Staff() {
  const game = useGameState()
  const actions = useGameActions()
  const year = currentYear(game)

  const salary = staffSalary(game)
  const tax = taxRate(game)
  const promoCost = campaignCost(game, 0)

  return (
    <div className="stack-lg">
      <section className="hero card">
        <div className="eyebrow">Штат · {year}</div>
        <h1>Команда лейбла</h1>
        <p className="muted">
          Сотрудники работают каждую неделю и меняют экономику: скидки на промо, налоги, переиздания
          и авансы. Зарплаты списываются автоматически.
        </p>
        <div className="row wrap" style={{ marginTop: 12 }}>
          <span className="pill">
            {game.staff.length} из {STAFF_ROLES.length} нанято
          </span>
          <span className="pill hot">Зарплаты: {money(salary)}/нед</span>
          <span className="pill">Налог на прибыль: {Math.round(tax * 100)}%</span>
        </div>
      </section>

      <div className="grid-2">
        {STAFF_ROLES.map((role) => {
          const hired = hasStaff(game, role.id)
          const member = game.staff.find((s) => s.role === role.id)
          return (
            <section key={role.id} className="card">
              <div className="row between wrap">
                <div>
                  <h3 style={{ marginBottom: 4 }}>{role.name}</h3>
                  <span className="muted tiny">{money(role.salary)} в неделю</span>
                </div>
                {hired ? <span className="pill pos">В штате</span> : <span className="pill">Вакансия</span>}
              </div>

              <p className="muted" style={{ margin: '10px 0' }}>
                {role.description}
              </p>

              {hired ? (
                <div className="row between wrap">
                  <span className="muted tiny">Нанят на неделе {member?.hiredWeek}</span>
                  <button className="danger" onClick={() => actions.fire(role.id)}>
                    Уволить
                  </button>
                </div>
              ) : (
                <button className="primary" onClick={() => actions.hire(role.id)}>
                  Нанять
                </button>
              )}
            </section>
          )
        })}
      </div>

      <section className="card">
        <h3>Автоматизация</h3>
        <div className="stack">
          {POLICY_ROWS.map((row) => (
            <div className="row between wrap" key={row.key}>
              <div style={{ maxWidth: 520 }}>
                <b>{row.name}</b>
                <div className="muted tiny">{row.hint}</div>
              </div>
              <button
                className={game.policies?.[row.key] ? 'active' : ''}
                onClick={() => actions.policy(row.key, !game.policies?.[row.key])}
              >
                {game.policies?.[row.key] ? 'Включено' : 'Выключено'}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h3>Экономика недели</h3>
        <table>
          <tbody>
            <tr>
              <td>Зарплаты штата</td>
              <td className="right">{money(salary)}</td>
            </tr>
            <tr>
              <td>Базовая ставка лейбла</td>
              <td className="right">{money(350)}</td>
            </tr>
            <tr>
              <td>Налог на прибыль</td>
              <td className="right">
                {Math.round(tax * 100)}% · за неделю {money(game.lastTax ?? 0)}
              </td>
            </tr>
            <tr>
              <td>Локальная кампания</td>
              <td className="right">{money(promoCost)}</td>
            </tr>
            <tr>
              <td>Мест на складе мерча</td>
              <td className="right">{num(game.merch.reduce((a, m) => a + m.stock, 0))} шт</td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  )
}
