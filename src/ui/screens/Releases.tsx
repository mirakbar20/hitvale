import { useState } from 'react'
import { REISSUE_COOLDOWN_WEEKS, CAMPAIGN_TIERS, REGIONS } from '../../game/data'
import type { RegionId } from '../../game/types'
import { useGameActions, useGameState } from '../store'
import { certLabel, money, num, regionName } from '../format'
import { useT } from '../useLocale'

export function Releases() {
  const game = useGameState()
  const actions = useGameActions()
  const t = useT()
  const [region, setRegion] = useState<RegionId>('ru')
  const [tier, setTier] = useState(1)

  if (game.releases.length === 0) {
    return (
      <section className="card empty">
        <h1>{t('releases.emptyTitle')}</h1>
        <p className="muted">{t('releases.emptyText')}</p>
      </section>
    )
  }

  const totalSold = game.releases.reduce((a, r) => a + r.totalSold, 0)
  const activeCampaigns = game.campaigns

  return (
    <div className="stack-lg">
      <section className="hero card">
        <div className="eyebrow">{t('releases.eyebrow')}</div>
        <h1>{t('releases.title')}</h1>
        <p className="muted">
          {t('releases.summary', { count: game.releases.length, sold: num(totalSold) })}
        </p>
      </section>

      <section className="card">
        <h3>{t('releases.campaign')}</h3>
        {activeCampaigns.length > 0 && (
          <div className="row wrap" style={{ marginBottom: 12 }}>
            {activeCampaigns.map((c) => (
              <span className="pill hot" key={c.id}>
                {t('releases.campaignPill', {
                  region: `@region.${c.region}`,
                  boost: Math.round(c.boost * 100),
                  weeks: c.weeksLeft,
                })}
              </span>
            ))}
          </div>
        )}
        <div className="stack">
          <div className="choice-grid">
            {CAMPAIGN_TIERS.map((campaignTier, i) => (
              <button
                key={campaignTier.name}
                className={`choice ${tier === i ? 'active' : ''}`}
                onClick={() => setTier(i)}
              >
                <b>{t(`campaign.${i}.name`)}</b>
                <small>{t('campaign.boost', { boost: Math.round(campaignTier.boost * 100) })}</small>
                <small>
                  {t('campaign.duration', {
                    cost: money(campaignTier.budget),
                    weeks: campaignTier.weeks,
                  })}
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
                  {regionName(r.id)}
                </button>
              ))}
            </div>
            <button
              className="primary"
              disabled={game.cash < CAMPAIGN_TIERS[tier].budget}
              onClick={() => actions.campaign(region, tier)}
            >
              {t('releases.launchFor', { cost: money(CAMPAIGN_TIERS[tier].budget) })}
            </button>
          </div>
        </div>
      </section>

      {game.releases.map((rel) => {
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
                  {t('releases.meta', {
                    type: t(rel.type === 'album' ? 'releases.album' : 'releases.single'),
                    format: `@format.${rel.format}`,
                    price: money(rel.price),
                    quality: rel.quality.toFixed(1),
                    distribution: t(
                      rel.distribution === 'publisher' ? 'releases.publisher' : 'releases.own',
                    ),
                  })}
                </span>
              </div>
              <div className="row">
                {rel.certification && (
                  <span className="pill good">{certLabel(rel.certification)}</span>
                )}
                <span className="pill">
                  {t('releases.weeksOnSale', { weeks: rel.weeksOnMarket })}
                </span>
                {rel.chartPeak < 999 && (
                  <span className="pill hot">{t('releases.peak', { peak: rel.chartPeak })}</span>
                )}
                {rel.reissues > 0 && (
                  <span className="pill">
                    {t('releases.reissues', { count: rel.reissues })}
                  </span>
                )}
              </div>
            </div>

            <div className="release-stats">
              <div>
                <small>{t('releases.soldTotal')}</small>
                <b>{num(rel.totalSold)}</b>
              </div>
              <div>
                <small>{t('releases.lastWeek')}</small>
                <b>{num(rel.lastWeekSold)}</b>
              </div>
              <div>
                <small>{t('releases.hype')}</small>
                <b>{Math.round(rel.hype)}</b>
              </div>
              <div>
                <small>{t('releases.topMarket')}</small>
                <b>{regionName(top.id)}</b>
              </div>
            </div>

            <div className="row between wrap" style={{ marginTop: 12 }}>
              <span className="muted tiny">
                {canReissue
                  ? t('releases.reissueAvailable', { cost: money(reissueCost) })
                  : rel.reissues >= 2
                    ? t('releases.reissueLimit')
                    : rel.weeksOnMarket < REISSUE_COOLDOWN_WEEKS
                      ? t('releases.reissueIn', {
                          weeks: REISSUE_COOLDOWN_WEEKS - rel.weeksOnMarket,
                        })
                      : t('releases.reissueTooFew')}
              </span>
              <button
                disabled={!canReissue || game.cash < reissueCost}
                onClick={() => actions.reissue(rel.id)}
              >
                {t('releases.reissue')}
              </button>
            </div>
          </section>
        )
      })}
    </div>
  )
}
