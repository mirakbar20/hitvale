import { useState } from 'react'
import { REISSUE_COOLDOWN_WEEKS, CAMPAIGN_TIERS, FORMATS, REGIONS } from '../../game/data'
import type { RegionId } from '../../game/types'
import { useGameActions, useGameState } from '../store'
import { CERT_LABEL, money, num } from '../format'

export function Releases() {
  const game = useGameState()
  const actions = useGameActions()
  const [region, setRegion] = useState<RegionId>('ru')
  const [tier, setTier] = useState(1)

  if (game.releases.length === 0) {
    return (
      <section className="card empty">
        <h1>Релизов пока нет</h1>
        <p className="muted">Запишите проект в студии и выпустите первый сингл или альбом.</p>
      </section>
    )
  }

  const totalSold = game.releases.reduce((a, r) => a + r.totalSold, 0)
  const activeCampaigns = game.campaigns

  return (
    <div className="stack-lg">
      <section className="hero card">
        <div className="eyebrow">Каталог</div>
        <h1>Релизы</h1>
        <p className="muted">
          {game.releases.length} релизов · {num(totalSold)} копий продано всего
        </p>
      </section>

      <section className="card">
        <h3>Промо-кампания</h3>
        {activeCampaigns.length > 0 && (
          <div className="row wrap" style={{ marginBottom: 12 }}>
            {activeCampaigns.map((c) => (
              <span className="pill hot" key={c.id}>
                {REGIONS.find((r) => r.id === c.region)?.name}: +{Math.round(c.boost * 100)}% ·{' '}
                {c.weeksLeft} нед.
              </span>
            ))}
          </div>
        )}
        <div className="stack">
          <div className="choice-grid">
            {CAMPAIGN_TIERS.map((t, i) => (
              <button
                key={t.name}
                className={`choice ${tier === i ? 'active' : ''}`}
                onClick={() => setTier(i)}
              >
                <b>{t.name}</b>
                <small>+{Math.round(t.boost * 100)}% продаж</small>
                <small>
                  {money(t.budget)} · {t.weeks} нед.
                </small>
              </button>
            ))}
          </div>
          <div className="row between wrap">
            <div className="row">
              {REGIONS.map((r) => (
                <button
                  key={r.id}
                  className={region === r.id ? 'active' : ''}
                  onClick={() => setRegion(r.id)}
                >
                  {r.name}
                </button>
              ))}
            </div>
            <button
              className="primary"
              disabled={game.cash < CAMPAIGN_TIERS[tier].budget}
              onClick={() => actions.campaign(region, tier)}
            >
              Запустить за {money(CAMPAIGN_TIERS[tier].budget)}
            </button>
          </div>
        </div>
      </section>

      {game.releases.map((rel) => {
        const format = FORMATS.find((f) => f.id === rel.format)
        const top = REGIONS.reduce(
          (best, r) => (rel.unitsByRegion[r.id] > rel.unitsByRegion[best.id] ? r : best),
          REGIONS[0],
        )
        const canReissue =
          (rel.certification !== null || rel.totalSold >= 3000) &&
          rel.weeksOnMarket >= REISSUE_COOLDOWN_WEEKS &&
          rel.reissues < 2
        const reissueCost = 2500 * (rel.reissues + 1) * 2

        return (
          <section className="card release" key={rel.id}>
            <div className="row between wrap">
              <div>
                <h3 style={{ marginBottom: 2 }}>{rel.title}</h3>
                <span className="muted tiny">
                  {rel.type === 'album' ? 'Альбом' : 'Сингл'} · {format?.name} ·{' '}
                  {money(rel.price)} · {rel.quality.toFixed(1)}★ ·{' '}
                  {rel.distribution === 'publisher' ? 'издатель' : 'своими силами'}
                </span>
              </div>
              <div className="row">
                {rel.certification && <span className="pill good">{CERT_LABEL[rel.certification]}</span>}
                <span className="pill">{rel.weeksOnMarket} нед. в продаже</span>
                {rel.chartPeak < 999 && <span className="pill hot">пик #{rel.chartPeak}</span>}
                {rel.reissues > 0 && <span className="pill">переизданий: {rel.reissues}</span>}
              </div>
            </div>

            <div className="release-stats">
              <div>
                <small>Продано всего</small>
                <b>{num(rel.totalSold)}</b>
              </div>
              <div>
                <small>Последняя неделя</small>
                <b>{num(rel.lastWeekSold)}</b>
              </div>
              <div>
                <small>Хайп</small>
                <b>{Math.round(rel.hype)}</b>
              </div>
              <div>
                <small>Главный рынок</small>
                <b>{top.name}</b>
              </div>
            </div>

            <div className="row between wrap" style={{ marginTop: 12 }}>
              <span className="muted tiny">
                {canReissue
                  ? `Доступно переиздание за ${money(reissueCost)}`
                  : rel.reissues >= 2
                    ? 'Лимит переизданий исчерпан'
                    : rel.weeksOnMarket < REISSUE_COOLDOWN_WEEKS
                      ? `Переиздание через ${REISSUE_COOLDOWN_WEEKS - rel.weeksOnMarket} нед.`
                      : 'Слишком мало продаж для переиздания'}
              </span>
              <button
                disabled={!canReissue || game.cash < reissueCost}
                onClick={() => actions.reissue(rel.id)}
              >
                Переиздать
              </button>
            </div>
          </section>
        )
      })}
    </div>
  )
}
