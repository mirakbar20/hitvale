import { STAFF_ROLES } from '../../game/data'
import type { Policies } from '../../game/types'
import { campaignCost, currentYear, hasStaff, staffSalary, taxRate } from '../../game/engine'
import { useGameActions, useGameState } from '../store'
import { money, num } from '../format'
import { useT } from '../useLocale'

const POLICY_KEYS: Array<keyof Policies> = ['autoPromo', 'autoReissue', 'autoMerch', 'autoRest']

export function Staff() {
  const game = useGameState()
  const actions = useGameActions()
  const t = useT()
  const year = currentYear(game)

  const salary = staffSalary(game)
  const tax = taxRate(game)
  const promoCost = campaignCost(game, 0)

  return (
    <div className="stack-lg">
      <section className="hero card">
        <div className="eyebrow">{t('staff.eyebrow', { year })}</div>
        <h1>{t('staff.title')}</h1>
        <p className="muted">{t('staff.intro')}</p>
        <div className="row wrap" style={{ marginTop: 12 }}>
          <span className="pill">
            {t('staff.hiredOf', { hired: game.staff.length, total: STAFF_ROLES.length })}
          </span>
          <span className="pill hot">{t('staff.salaries', { salary: money(salary) })}</span>
          <span className="pill">{t('staff.tax', { percent: Math.round(tax * 100) })}</span>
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
                  <h3 style={{ marginBottom: 4 }}>{t(`staff.${role.id}.name`)}</h3>
                  <span className="muted tiny">
                    {t('staff.perWeek', { salary: money(role.salary) })}
                  </span>
                </div>
                {hired ? (
                  <span className="pill pos">{t('staff.inStaff')}</span>
                ) : (
                  <span className="pill">{t('staff.vacancy')}</span>
                )}
              </div>

              <p className="muted" style={{ margin: '10px 0' }}>
                {t(`staff.${role.id}.description`)}
              </p>

              {hired ? (
                <div className="row between wrap">
                  <span className="muted tiny">
                    {t('staff.hiredWeek', { week: member?.hiredWeek ?? '—' })}
                  </span>
                  <button className="danger" onClick={() => actions.fire(role.id)}>
                    {t('common.fire')}
                  </button>
                </div>
              ) : (
                <button className="primary" onClick={() => actions.hire(role.id)}>
                  {t('common.hire')}
                </button>
              )}
            </section>
          )
        })}
      </div>

      <section className="card">
        <h3>{t('staff.automation')}</h3>
        <div className="stack">
          {POLICY_KEYS.map((key) => (
            <div className="row between wrap" key={key}>
              <div style={{ maxWidth: 520 }}>
                <b>{t(`policy.${key}.name`)}</b>
                <div className="muted tiny">{t(`policy.${key}.hint`)}</div>
              </div>
              <button
                className={game.policies?.[key] ? 'active' : ''}
                onClick={() => actions.policy(key, !game.policies?.[key])}
              >
                {game.policies?.[key] ? t('policy.on') : t('policy.off')}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h3>{t('staff.economy')}</h3>
        <table>
          <tbody>
            <tr>
              <td>{t('staff.economySalaries')}</td>
              <td className="right">{money(salary)}</td>
            </tr>
            <tr>
              <td>{t('staff.economyBase')}</td>
              <td className="right">{money(350)}</td>
            </tr>
            <tr>
              <td>{t('staff.economyTax')}</td>
              <td className="right">
                {t('staff.economyTaxValue', {
                  percent: Math.round(tax * 100),
                  tax: money(game.lastTax ?? 0),
                })}
              </td>
            </tr>
            <tr>
              <td>{t('staff.economyCampaign')}</td>
              <td className="right">{money(promoCost)}</td>
            </tr>
            <tr>
              <td>{t('staff.economyStock')}</td>
              <td className="right">
                {t('staff.economyStockValue', {
                  count: num(game.merch.reduce((a, m) => a + m.stock, 0)),
                })}
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  )
}
