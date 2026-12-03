import {
  AUTO_MERCH_BATCH,
  AUTO_MERCH_MIN_STOCK,
  AUTO_PROMO_BUDGET,
  BANKRUPTCY_LIMIT,
  CAMPAIGN_TIERS,
  CERT_THRESHOLDS,
  CHART_SIZE,
  difficultyById,
  FESTIVAL_COST,
  INCOME_TAX,
  MERCH_TIERS,
  PUBLISHER_ADVANCE,
  PUBLISHER_CUT,
  PUBLISHER_REACH,
  REGIONS,
  REISSUE_BASE_COST,
  REISSUE_COOLDOWN_WEEKS,
  STAFF_ROLES,
  STUDIO_TIERS,
  PRODUCER_TIERS,
  TOUR_MAX_STOPS,
  TOUR_TICKET_PRICES,
  TOUR_TRAVEL_COST,
  TOUR_WEEKLY_FIXED,
  WEEKLY_SALARY,
} from './data'
import { eraForYear, formatAvailable, type Era } from './eras'
import { ARTIST_EVENTS, RIVAL_NAMES, rivalPressure } from './events'
import { pick, randInt, randRange } from './rng'
import type {
  Artist,
  ArtistEventId,
  Campaign,
  Certification,
  DifficultyId,
  Distribution,
  FormatId,
  GameState,
  GenreId,
  MerchLine,
  Policies,
  Project,
  RegionId,
  Release,
  ReleaseType,
  RivalLabel,
  Song,
  StaffMember,
  StaffRole,
  Tour,
} from './types'

const ARTIST_NAMES = [
  'Neon Harbour',
  'Полуночный трамвай',
  'Velvet Static',
  'Северный ветер',
  'Echo Park',
  'Кислотный дождь',
  'Silver Skies',
  'Городские птицы',
  'Paper Tigers',
  'Тихий океан',
  'The Lantern Club',
  'Голос из подвала',
  'Midnight Cassette',
  'Ржавый оркестр',
  'Hollow Coast',
  'Неоновый монах',
]

const SONG_WORDS = [
  'Огонь',
  'Стекло',
  'Полночь',
  'Беги',
  'Тени',
  'Небо',
  'Радио',
  'Дым',
  'Волна',
  'Север',
  'Свет',
  'Пыль',
  'Магнит',
  'Осколки',
  'Метро',
  'Гроза',
]

const GENRE_IDS: GenreId[] = ['rock', 'pop', 'electronic', 'hiphop', 'folk']
const REGION_IDS: RegionId[] = ['ru', 'eu', 'us', 'asia', 'latam']

function zeroRegions(): Record<RegionId, number> {
  return { ru: 0, eu: 0, us: 0, asia: 0, latam: 0 }
}

function takeId(state: GameState, prefix: string): string {
  const id = `${prefix}_${state.nextId}`
  state.nextId += 1
  return id
}

const NAME_FIRST_EN = [
  'Neon',
  'Velvet',
  'Silver',
  'Midnight',
  'Hollow',
  'Paper',
  'Golden',
  'Crystal',
  'Electric',
  'Lunar',
  'Rusty',
  'Northern',
  'Purple',
  'Coastal',
  'Iron',
  'Wild',
  'Blue',
  'Broken',
  'Secret',
  'Distant',
]

const NAME_SECOND_EN = [
  'Harbour',
  'Static',
  'Skies',
  'Tigers',
  'Club',
  'Cassette',
  'Coast',
  'Echo',
  'Parade',
  'Garden',
  'Signal',
  'Machine',
  'River',
  'Motel',
  'Choir',
  'Church',
  'Avenue',
  'Orbit',
]

const NAME_FIRST_RU = [
  'Неоновый',
  'Полуночный',
  'Северный',
  'Тихий',
  'Ржавый',
  'Кислотный',
  'Городской',
  'Стеклянный',
  'Ледяной',
  'Огненный',
]

const NAME_SECOND_RU = [
  'ветер',
  'трамвай',
  'дождь',
  'птицы',
  'океан',
  'оркестр',
  'монах',
  'поезд',
  'маяк',
  'театр',
]

function generateArtistName(seed: number): [string, number] {
  let rng = seed
  const [roll, r1] = randInt(rng, 0, 19)
  rng = r1
  if (roll === 0) {
    const [classic, r2] = pick(rng, ARTIST_NAMES)
    return [classic, r2]
  }
  if (roll < 10) {
    const [first, r2] = pick(rng, NAME_FIRST_EN)
    const [second, r3] = pick(r2, NAME_SECOND_EN)
    return [`${first} ${second}`, r3]
  }
  const [first, r2] = pick(rng, NAME_FIRST_RU)
  const [second, r3] = pick(r2, NAME_SECOND_RU)
  return [`${first} ${second}`, r3]
}

function createArtist(seed: number): [Artist, number] {
  let rng = seed
  const [name, r0] = generateArtistName(rng)
  rng = r0
  const [genre, r2] = pick(rng, GENRE_IDS)
  rng = r2
  const [homeRegion, r3] = pick(rng, REGION_IDS)
  rng = r3

  const [songwriting, r4] = randInt(rng, 45, 75)
  rng = r4
  const [charisma, r5] = randInt(rng, 40, 80)
  rng = r5
  const [uniqueSound, r6] = randInt(rng, 40, 80)
  rng = r6
  const [collaborative, r7] = randInt(rng, 40, 75)
  rng = r7

  const artist: Artist = {
    id: `artist_${seed}`,
    name,
    genre,
    homeRegion,
    stats: {
      songwriting,
      charisma,
      uniqueSound,
      collaborative,
      energy: 100,
      stress: 0,
    },
    fame: 5,
    mode: 'work',
  }
  return [artist, rng]
}

function createRivals(seed: number, count = 3): [RivalLabel[], number] {
  let rng = seed
  const rivals: RivalLabel[] = []
  const pool = [...RIVAL_NAMES]
  for (let i = 0; i < count; i += 1) {
    const [idx, r1] = randInt(rng, 0, pool.length - 1)
    rng = r1
    const name = pool.splice(idx, 1)[0]
    const [power, r2] = randInt(rng, 20, 70)
    rng = r2
    const [genre, r3] = pick(rng, GENRE_IDS)
    rng = r3
    const [homeRegion, r4] = pick(rng, REGION_IDS)
    rng = r4
    rivals.push({ id: `rival_${i}`, name, genre, homeRegion, power, lastHit: 0 })
  }
  return [rivals, rng]
}

export function createInitialState(
  seed = 12345,
  startYear = 1950,
  difficulty: DifficultyId = 'normal',
): GameState {
  let rng = seed
  const [artist, r1] = createArtist(seed)
  rng = r1
  const [rivals, r2] = createRivals(rng)
  rng = r2
  const name = artist.name
  const homeRegion = artist.homeRegion
  const diff = difficultyById(difficulty)

  const recognition = zeroRegions()
  recognition[homeRegion] = 30

  return {
    seed,
    rngState: rng,
    week: 1,
    startYear,
    difficulty: diff.id,
    cash: diff.startCash,
    artist,
    project: null,
    releases: [],
    recognition,
    log: [
      {
        week: 1,
        text: `Лейбл основан в ${startYear} году. Ваш первый артист — ${name}.`,
        kind: 'info',
      },
    ],
    gameOver: false,
    lastSales: 0,
    lastCosts: 0,
    lastProfit: 0,
    lastTax: 0,
    lastChart: null,
    history: [],
    campaigns: [],
    tour: null,
    merch: [],
    lastFestivalYear: null,
    staff: [],
    policies: {
      autoPromo: false,
      autoReissue: false,
      autoMerch: false,
      autoRest: false,
    },
    rivals,
    pendingEvent: null,
    awards: 0,
    artistChanges: 0,
    nextId: 1,
  }
}

export function normalizeState(state: GameState): GameState {
  if (!Array.isArray(state.history)) state.history = []
  if (!Array.isArray(state.campaigns)) state.campaigns = []
  if (state.tour === undefined) state.tour = null
  if (!Array.isArray(state.merch)) state.merch = []
  if (state.lastFestivalYear === undefined) state.lastFestivalYear = null
  if (!Array.isArray(state.staff)) state.staff = []
  if (!state.policies) {
    state.policies = { autoPromo: false, autoReissue: false, autoMerch: false, autoRest: false }
  }
  if (typeof state.lastTax !== 'number') state.lastTax = 0
  if (!Array.isArray(state.rivals) || state.rivals.length === 0) {
    state.rivals = createRivals(state.rngState)[0]
  }
  if (state.pendingEvent === undefined) state.pendingEvent = null
  if (typeof state.awards !== 'number') state.awards = 0
  if (typeof state.artistChanges !== 'number') state.artistChanges = 0
  if (!state.difficulty) state.difficulty = 'normal'
  for (const rel of state.releases ?? []) {
    if (!rel.distribution) rel.distribution = 'own'
    if (typeof rel.reissues !== 'number') rel.reissues = 0
    if (typeof rel.chartPeak !== 'number') rel.chartPeak = rel.lastChart ?? 999
  }
  return state
}

export function currentYear(state: GameState): number {
  return state.startYear + Math.floor((state.week - 1) / 52)
}

export function currentEra(state: GameState): Era {
  return eraForYear(currentYear(state))
}

function pushLog(state: GameState, text: string, kind: 'info' | 'money' | 'event' = 'info'): void {
  state.log.unshift({ week: state.week, text, kind })
  if (state.log.length > 60) state.log.pop()
}

export function hasStaff(state: GameState, role: StaffRole): boolean {
  return state.staff.some((s) => s.role === role)
}

export function staffSalary(state: GameState): number {
  const mult = difficultyById(state.difficulty ?? 'normal').salaryMult
  const base = state.staff.reduce(
    (sum, s) => sum + (STAFF_ROLES.find((r) => r.id === s.role)?.salary ?? 0),
    0,
  )
  return Math.round(base * mult)
}

export function campaignCost(state: GameState, tierIndex: number): number {
  const tier = CAMPAIGN_TIERS[tierIndex]
  if (!tier) return 0
  return Math.round(tier.budget * (hasStaff(state, 'promo') ? 0.8 : 1))
}

export function taxRate(state: GameState): number {
  return hasStaff(state, 'accountant') ? INCOME_TAX - 0.05 : INCOME_TAX
}

export function startProject(
  state: GameState,
  title: string,
  targetSongs: number,
  studioTier: number,
  producerTier: number,
): GameState {
  if (state.project) return state
  const next: GameState = structuredClone(state)
  next.project = {
    id: takeId(next, 'project'),
    title,
    targetSongs,
    songs: [],
    studioTier,
    producerTier,
    done: false,
  }
  const producerCost = hasStaff(next, 'producer') ? 0 : PRODUCER_TIERS[producerTier].cost
  next.cash -= producerCost
  pushLog(
    next,
    producerCost > 0
      ? `Начат проект «${title}» (${targetSongs} песен). Аванс продюсеру: $${producerCost}.`
      : `Начат проект «${title}» (${targetSongs} песен). Штатный продюсер работает без аванса.`,
    'money',
  )
  return next
}

function songQuality(state: GameState, studioMult: number, producerMult: number): [number, number] {
  const energyFactor = 0.7 + state.artist.stats.energy / 333
  const stressFactor = 1 - state.artist.stats.stress / 300
  const focusFactor = state.artist.mode === 'focus' ? 1.08 : 1
  const base = 1 + (state.artist.stats.songwriting / 100) * 2
  const [noise, rng] = randRange(state.rngState, 0.9, 1.1)
  const q = base * studioMult * producerMult * energyFactor * stressFactor * focusFactor * noise
  return [Math.min(5, Math.max(1, q)), rng]
}

export function workWeek(state: GameState): GameState {
  if (state.gameOver) return state
  let next: GameState = structuredClone(state)
  if (!next.project) {
    pushLog(next, 'Нет активного проекта — неделя прошла впустую.', 'event')
    return endWeek(next)
  }
  if (next.project.done) {
    pushLog(next, `Проект «${next.project.title}» готов — выпустите релиз.`, 'event')
    return endWeek(next)
  }

  const studio = STUDIO_TIERS[next.project.studioTier]
  const artist = next.artist
  if (artist.stats.energy < 15) {
    pushLog(next, `${artist.name} выгорел: не хватает энергии на запись. Неделя ушла на восстановление.`, 'event')
    return endWeek(next)
  }

  let rng = next.rngState
  const [q, r1] = songQuality(next, studio.mult, PRODUCER_TIERS[next.project.producerTier].mult)
  rng = r1
  const [word, r2] = pick(rng, SONG_WORDS)
  rng = r2
  const [num, r3] = randInt(rng, 1, 9)
  rng = r3
  const song: Song = { id: takeId(next, 'song'), title: `${word} ${num}`, quality: Number(q.toFixed(2)) }
  next.project.songs.push(song)

  artist.stats.energy = Math.max(0, artist.stats.energy - 20)
  artist.stats.stress = Math.min(100, artist.stats.stress + 8)
  next.cash -= studio.weeklyCost
  next.rngState = rng

  pushLog(next, `Записана «${song.title}» — ${song.quality.toFixed(1)}★.`)

  if (next.project.songs.length >= next.project.targetSongs) {
    next.project.done = true
    pushLog(next, `Проект «${next.project.title}» готов к релизу.`)
  }
  return endWeek(next)
}

function albumQuality(project: Project): number {
  if (project.songs.length === 0) return 0
  const sum = project.songs.reduce((a, s) => a + s.quality, 0)
  return sum / project.songs.length
}

export function releaseProject(
  state: GameState,
  type: ReleaseType,
  format: FormatId,
  price: number,
  distribution: Distribution = 'own',
): GameState {
  if (!state.project || !state.project.done) return state
  const era = currentEra(state)
  if (!formatAvailable(era, format)) return state
  if (price <= 0) return state
  const next: GameState = structuredClone(state)
  const project: Project = state.project
  const q =
    type === 'album'
      ? albumQuality(project)
      : Math.max(...project.songs.map((s) => s.quality))

  const release: Release = {
    id: takeId(next, 'release'),
    title: project.title,
    type,
    quality: Number(q.toFixed(2)),
    format,
    price,
    hype: 45 + next.artist.stats.charisma * 0.35,
    weeksOnMarket: 0,
    totalSold: 0,
    lastWeekSold: 0,
    unitsByRegion: zeroRegions(),
    chartPeak: 999,
    lastChart: 999,
    certification: null,
    distribution,
    reissues: 0,
  }
  next.releases.unshift(release)
  next.project = null
  let upfront = 1500
  if (distribution === 'publisher') {
    next.cash += PUBLISHER_ADVANCE
    pushLog(next, `Издатель дал аванс $${PUBLISHER_ADVANCE} и забирает ${PUBLISHER_CUT * 100}% выручки.`, 'money')
  }
  next.cash -= upfront
  next.lastCosts += upfront
  pushLog(next, `Релиз «${release.title}» (${era.short}, ${type === 'album' ? 'альбом' : 'сингл'}).`, 'money')
  return next
}

function certificationFor(units: number): Certification | null {
  let result: Certification | null = null
  for (const c of CERT_THRESHOLDS) {
    if (units >= c.units) result = c.type
  }
  return result
}

export function marketWeek(state: GameState): GameState {
  const next: GameState = structuredClone(state)
  const era = currentEra(next)
  const demandMult = difficultyById(next.difficulty ?? 'normal').demandMult
  let rng = next.rngState
  let sales = 0
  let costs = 0
  let bestChart = 999

  for (const rel of next.releases) {
    rel.weeksOnMarket += 1
    const decay = Math.pow(era.decay, rel.weeksOnMarket)
    const weight = era.formatWeight[rel.format]
    const basePrice = era.formatPrice[rel.format]
    const unitCost = era.formatCost[rel.format]
    const priceFactor = Math.max(0, 1.2 - Math.abs(rel.price - basePrice) / (basePrice * 2))
    const reachMult = rel.distribution === 'publisher' ? PUBLISHER_REACH : 1
    let weekUnits = 0

    for (const region of REGIONS) {
      const rec = next.recognition[region.id] / 100
      const campaignBoost = next.campaigns
        .filter((c) => c.region === region.id)
        .reduce((a, c) => a + c.boost, 0)
      if (rec <= 0.01 && campaignBoost === 0) continue
      const [noise, r1] = randRange(rng, 0.9, 1.1)
      rng = r1
      const recFactor = (0.04 + rec * 0.9) * (1 + campaignBoost)
      const rivalDrag = 1 - rivalPressure(next)
      const units =
        region.market *
        era.regionWeight[region.id] *
        recFactor *
        Math.pow(rel.quality / 5, 1.2) *
        (rel.hype / 100) *
        weight *
        priceFactor *
        decay *
        reachMult *
        rivalDrag *
        demandMult *
        noise
      rel.unitsByRegion[region.id] += Math.round(units)
      weekUnits += units
    }

    rel.lastWeekSold = Math.round(weekUnits)
    rel.totalSold += rel.lastWeekSold
    rel.hype = Math.max(0, rel.hype - 4)
    rel.lastChart =
      rel.lastWeekSold > 0
        ? Math.max(1, Math.min(CHART_SIZE, Math.round(CHART_SIZE - rel.lastWeekSold / 60)))
        : 999
    if (rel.lastChart < rel.chartPeak) rel.chartPeak = rel.lastChart
    if (rel.lastChart < bestChart) bestChart = rel.lastChart
    const grossSales = weekUnits * rel.price * (1 - era.piracy)
    sales += rel.distribution === 'publisher' ? grossSales * (1 - PUBLISHER_CUT) : grossSales
    costs += weekUnits * unitCost

    const newCert = certificationFor(rel.totalSold)
    if (newCert && newCert !== rel.certification) {
      rel.certification = newCert
      pushLog(next, `«${rel.title}» получил статус ${newCert.toUpperCase()}!`, 'event')
    }

    const priorReleases = next.releases.filter((r) => r.weeksOnMarket > 1).length
    const saturation = 8 / (8 + priorReleases)
    const gain = Math.min(0.9, Math.sqrt(weekUnits) / 22) * saturation
    if (gain > 0 && rel.weeksOnMarket <= 12) {
      for (const region of REGIONS) {
        const dilution = 1 - next.recognition[region.id] / 100
        const reach = rel.unitsByRegion[region.id] > 0 ? 1 : 0.1
        next.recognition[region.id] = Math.min(
          100,
          next.recognition[region.id] + gain * reach * dilution,
        )
      }
    }
  }

  const totalUnits = next.releases.reduce((a, r) => a + r.lastWeekSold, 0)

  for (const c of next.campaigns) c.weeksLeft -= 1
  next.campaigns = next.campaigns.filter((c) => c.weeksLeft > 0)

  if (next.tour && !next.tour.done) {
    const tourResult = tourWeek(next)
    sales += tourResult.gross
    costs += tourResult.costs
  }
  sales += merchWeek(next)

  for (const region of REGIONS) {
    next.recognition[region.id] = Math.max(
      0,
      next.recognition[region.id] * (1 - era.recognitionDecay),
    )
  }

  const catalogSize = next.releases.filter((r) => r.weeksOnMarket > 1).length
  const catalogCost = catalogSize * 50 + catalogSize * catalogSize * 0.5
  next.lastChart = bestChart < 999 ? bestChart : null

  const weeklySalary = Math.round(
    WEEKLY_SALARY * difficultyById(next.difficulty ?? 'normal').salaryMult,
  )
  costs += weeklySalary + catalogCost + staffSalary(next)

  const preTax = sales - costs
  const tax = preTax > 0 ? Math.round(preTax * taxRate(next)) : 0
  costs += tax
  next.cash += sales - costs
  next.rngState = rng
  next.lastSales = Math.round(sales)
  next.lastCosts = Math.round(costs)
  next.lastProfit = Math.round(sales - costs)
  next.lastTax = tax

  const avgRecognition =
    REGIONS.reduce((a, r) => a + next.recognition[r.id], 0) / REGIONS.length
  next.history.push({
    week: next.week,
    cash: Math.round(next.cash),
    sales: next.lastSales,
    costs: next.lastCosts,
    units: totalUnits,
    recognition: Number(avgRecognition.toFixed(1)),
  })
  if (next.history.length > 260) next.history.shift()

  if (next.cash < BANKRUPTCY_LIMIT && difficultyById(next.difficulty ?? 'normal').bankruptcy) {
    next.gameOver = true
    pushLog(next, 'Лейбл обанкротился. Игра окончена.', 'event')
  }
  return next
}

const EVENTS = [
  'Артист жалуется на усталость от студии.',
  'Радиостанция поставила трек в ночной эфир.',
  'Фан-клуб прислал восторженные письма.',
  'Журналист написал разгромный обзор.',
  'Артист подумывает о сольном проекте.',
  'Фотограф из музыкального журнала просит съёмку.',
  'Бар в родном городе назвал коктейль в честь артиста.',
  'Диджей сделал ремикс без разрешения.',
  'Артист записал демо на телефон в поезде.',
  'Фанаты собрали деньги на билборд с датой релиза.',
  'Студийный кот уснул на пульте и чуть не сорвал дубль.',
  'Местная газета назвала артиста «голосом поколения».',
  'Сосед по студии попросил спеть на его демо.',
  'Артист купил на барахолке старую гитару и не расстаётся с ней.',
  'Плейлист с треком набрал первую тысячу добавлений.',
  'Кавер-группа играет трек артиста на свадьбах.',
  'Артист отказался от интервью ради репетиции.',
  'Винтажный магазин предложил коллаборацию.',
  'Продюсер нашёл в архиве неиспользованный дубль.',
  'Артист впервые услышал свой трек в такси.',
  'Музыкальный блог включил трек в подборку недели.',
  'Артист поспорил с басистом о порядке песен в альбоме.',
  'Тётушка артиста продаёт самодельные футболки с его логотипом.',
  'Школьный оркестр разучил мелодию артиста.',
  'Сессия прошла идеально с первого дубля.',
  'Артист потерял голос на два дня и написал стихи.',
  'Виниловый магазин заказал дополнительный тираж.',
  'Кто-то оставил восторженный отзыв на кассете в комиссионке.',
  'Артист придумал название тура в душе.',
  'Соседи вызвали полицию из-за ночной репетиции.',
  'Мем с артистом разошёлся по чатам.',
  'Бариста узнал артиста и включил его трек.',
  'Артист отказался от рекламы газировки.',
  'Критик из фanzина похвалил обложку.',
  'Артист подарил демо-кассету случайному фанату.',
  'Коллекционер заплатил за первый тираж втрое.',
  'Радиоведущий перепутал имя артиста в эфире.',
  'Артист начал вести дневник гастролей.',
  'Звукорежиссёр признался, что фанат ещё с первых демо.',
  'Артист записал джингл для пиратской радиостанции.',
  'На студии сломалась лента — сессию перенесли.',
  'Клуб в Европе просит включить город в тур.',
  'Фан перевёл артисту деньги на новую педаль.',
  'Артист пересмотрел старые записи и нашёл забытый хит.',
  'Журнал мод хочет взять трек для показа.',
  'Артист пообещал фанатам сыграть редкую би-сайд.',
  'Продюсер предложил перезаписать старый трек.',
  'Ночной диджей поставил трек четыре раза подряд.',
  'Артист и барабанщик поссорились из-за темпа.',
  'Студию затопило, но ленты спасли.',
  'Первый тираж раскупили за выходные.',
  'Артист дал автограф на чеке в магазине.',
  'Появился первый фан-сайт артиста.',
  'Артист отказался менять текст ради ротации.',
  'Гастрольный автобус сломался по дороге в клуб.',
  'Бэк-вокалистка привела на сессию всю семью.',
  'Артист получил письмо из другой страны без обратного адреса.',
  'Мастеринг-инженер похвалил низ.',
  'Артист случайно записал идеальный дубль в перерыве.',
  'Фанаты сделали фanzин с интервью и рисунками.',
  'Артист выступил на ярмарке бесплатно и собрал толпу.',
  'Музыкальный критик сменил гнев на милость.',
]

export const FLAVOR_EVENT_COUNT = EVENTS.length

export function artistWeek(state: GameState): GameState {
  const next: GameState = structuredClone(state)
  let rng = next.rngState
  const artist = next.artist
  const [evIdx, r1] = randInt(rng, 0, EVENTS.length - 1)
  rng = r1
  next.rngState = rng

  if (artist.mode === 'chill') {
    artist.stats.stress = Math.max(0, artist.stats.stress - 30)
    artist.stats.energy = Math.min(100, artist.stats.energy + 35)
  } else if (artist.mode === 'focus') {
    artist.stats.energy = Math.min(100, artist.stats.energy + 18)
    artist.stats.stress = Math.min(100, artist.stats.stress + 10)
  } else {
    artist.stats.stress = Math.max(0, artist.stats.stress - 6)
    artist.stats.energy = Math.min(100, artist.stats.energy + 12)
  }

  if (artist.stats.stress > 80) {
    pushLog(next, `${artist.name} на грани выгорания. Срочно нужен отдых!`, 'event')
  } else if (next.rngState % 7 === 0) {
    pushLog(next, EVENTS[evIdx], 'event')
  }
  return next
}

function rivalWeek(state: GameState): GameState {
  if (!state.rivals?.length) return state
  const [roll, r1] = randRange(state.rngState, 0, 1)
  let rng = r1
  let label: RivalLabel | null = null
  let best = -1
  for (const r of state.rivals) {
    if (r.genre === state.artist.genre || r.homeRegion === state.artist.homeRegion) {
      if (r.power > best) {
        best = r.power
        label = r
      }
    }
  }
  if (!label) label = state.rivals[0]

  if (roll < 0.16) {
    const [gain, r2] = randRange(rng, 1, 5)
    rng = r2
    label.lastHit = Math.round(gain)
    label.power = Math.min(100, label.power + gain)
    state.rngState = rng
    return state
  }

  label.lastHit = 0
  label.power = Math.max(10, label.power - 2)
  state.rngState = rng
  return state
}

function maybeTriggerEvent(state: GameState): GameState {
  if (state.pendingEvent) return state

  const [roll, rng] = randRange(state.rngState, 0, 1)
  const stress = state.artist.stats.stress
  const fame = state.artist.fame

  let chance = 0.05
  if (stress > 60) chance += 0.07
  if (fame > 40) chance += 0.03
  if (state.releases.some((r) => r.certification && r.weeksOnMarket < 4)) chance += 0.03
  chance *= difficultyById(state.difficulty ?? 'normal').eventChanceMult

  if (roll > chance) return { ...state, rngState: rng }

  const candidates: ArtistEventId[] = [
    'interview',
    'conflict',
    'critic',
    'fan_letter',
    'muse',
    'tv_show',
    'radio_hit',
    'charity',
  ]
  if (stress > 55) candidates.push('exhaustion', 'addiction')
  if (fame > 20) candidates.push('lawsuit', 'award', 'playlist', 'viral_clip', 'feud')
  if (fame > 30) candidates.push('poach', 'label_offer')

  const [idx, r2] = randInt(rng, 0, candidates.length - 1)
  const id = candidates[idx]
  return {
    ...state,
    rngState: r2,
    pendingEvent: { id, week: state.week },
  }
}

export function resolveEvent(state: GameState, optionIndex: number): GameState {
  const pending = state.pendingEvent
  if (!pending) return state
  const def = ARTIST_EVENTS[pending.id]
  if (!def || optionIndex < 0 || optionIndex >= def.options.length) return state

  const next: GameState = structuredClone(state)
  next.pendingEvent = null
  let rng = next.rngState
  const artist = next.artist

  switch (pending.id) {
    case 'interview': {
      if (optionIndex === 0) {
        artist.fame = Math.min(100, artist.fame + 4)
        artist.stats.stress = Math.min(100, artist.stats.stress + 15)
        for (const r of REGIONS) {
          next.recognition[r.id] = Math.min(100, next.recognition[r.id] + 2)
        }
        pushLog(next, 'Интервью вызвало бурю: слава растёт, нервы тоже.', 'event')
      } else if (optionIndex === 1) {
        pushLog(next, 'Артист ушёл от ответа. Пресса осталась равнодушной.', 'event')
      } else {
        next.recognition[artist.homeRegion] = Math.min(
          100,
          next.recognition[artist.homeRegion] + 3 + artist.stats.charisma / 50,
        )
        pushLog(next, 'Шутка артиста стала мемом — домашний регион оживился.', 'event')
      }
      break
    }
    case 'exhaustion': {
      if (optionIndex === 0) {
        next.cash -= 1000
        next.lastCosts += 1000
        artist.stats.stress = Math.max(0, artist.stats.stress - 40)
        artist.stats.energy = Math.min(100, artist.stats.energy + 50)
        pushLog(next, 'Артист ушёл в отпуск: −$1 000, силы восстановлены.', 'money')
      } else {
        next.cash += 2000
        next.lastSales += 2000
        artist.stats.stress = Math.min(100, artist.stats.stress + 20)
        pushLog(next, 'Артист дотерпел: +$2 000 с концертов, стресс вырос.', 'money')
      }
      break
    }
    case 'addiction': {
      if (optionIndex === 0) {
        next.cash -= 8000
        next.lastCosts += 8000
        artist.stats.stress = Math.max(0, artist.stats.stress - 50)
        artist.stats.energy = Math.min(100, artist.stats.energy + 30)
        pushLog(next, 'Курс реабилитации оплачен: −$8 000, артист в порядке.', 'money')
      } else {
        artist.stats.energy = Math.max(0, artist.stats.energy - 20)
        artist.stats.stress = Math.min(100, artist.stats.stress + 25)
        pushLog(next, 'Слухи о веществах растут: энергия падает, стресс растёт.', 'event')
      }
      break
    }
    case 'conflict': {
      if (optionIndex === 0) {
        next.cash -= 1500
        next.lastCosts += 1500
        artist.stats.stress = Math.max(0, artist.stats.stress - 15)
        artist.fame = Math.min(100, artist.fame + 2)
        pushLog(next, 'Вы встали на сторону артиста: он вдохновлён, −$1 500.', 'money')
      } else {
        artist.stats.stress = Math.min(100, artist.stats.stress + 12)
        artist.stats.energy = Math.min(100, artist.stats.energy + 10)
        pushLog(next, 'Продюсер победил: артист затаил обиду, но работа идёт.', 'event')
      }
      break
    }
    case 'poach': {
      if (optionIndex === 0) {
        next.cash -= 10000
        next.lastCosts += 10000
        artist.fame = Math.min(100, artist.fame + 3)
        pushLog(next, 'Контракт перебит: −$10 000, артист остался.', 'money')
      } else {
        const [newArtist, r2] = createArtist(next.rngState + next.artistChanges * 97)
        rng = r2
        next.artist = newArtist
        next.project = null
        next.artistChanges += 1
        next.recognition = zeroRegions()
        next.recognition[newArtist.homeRegion] = 20
        pushLog(next, `${artist.name} ушёл к конкурентам. Новый артист — ${newArtist.name}.`, 'event')
      }
      break
    }
    case 'lawsuit': {
      if (optionIndex === 0) {
        next.cash -= 15000
        next.lastCosts += 15000
        pushLog(next, 'Иск урегулирован: −$15 000.', 'money')
      } else {
        const [roll, r2] = randRange(rng, 0, 1)
        rng = r2
        if (roll < 0.5) {
          next.cash -= 30000
          next.lastCosts += 30000
          pushLog(next, 'Суд проигран: −$30 000.', 'money')
        } else {
          artist.fame = Math.min(100, artist.fame + 4)
          pushLog(next, 'Суд выигран: артист оправдан, репутация укрепилась.', 'event')
        }
      }
      break
    }
    case 'award': {
      if (optionIndex === 0) {
        next.awards += 1
        artist.fame = Math.min(100, artist.fame + 5)
        for (const r of REGIONS) {
          next.recognition[r.id] = Math.min(100, next.recognition[r.id] + 2)
        }
        pushLog(next, `${artist.name} получил премию! Слава +5, узнаваемость +2 везде.`, 'event')
      } else {
        pushLog(next, 'Артист пропустил церемонию. Награда досталась конкуренту.', 'event')
      }
      break
    }
    case 'tv_show': {
      if (optionIndex === 0) {
        for (const r of REGIONS) {
          next.recognition[r.id] = Math.min(100, next.recognition[r.id] + 4)
        }
        artist.stats.stress = Math.min(100, artist.stats.stress + 10)
        pushLog(next, 'Эфир на вечернем шоу: узнаваемость +4 везде, стресс +10.', 'event')
      } else {
        artist.stats.energy = Math.min(100, artist.stats.energy + 5)
        pushLog(next, 'Артист отказался от эфира и выспался.', 'event')
      }
      break
    }
    case 'critic': {
      if (optionIndex === 0) {
        artist.fame = Math.min(100, artist.fame + 2)
        for (const r of REGIONS) {
          next.recognition[r.id] = Math.min(100, next.recognition[r.id] + 1)
        }
        artist.stats.stress = Math.min(100, artist.stats.stress + 8)
        pushLog(next, 'Ответ критику поднял шум: слава +2, узнаваемость +1 везде.', 'event')
      } else {
        artist.stats.stress = Math.min(100, artist.stats.stress + 3)
        pushLog(next, 'Критика осталась без ответа.', 'event')
      }
      break
    }
    case 'fan_letter': {
      if (optionIndex === 0) {
        next.recognition[artist.homeRegion] = Math.min(
          100,
          next.recognition[artist.homeRegion] + 2,
        )
        artist.stats.stress = Math.max(0, artist.stats.stress - 5)
        pushLog(next, 'Письмо фаната прочитано в эфире: домашний регион +2, стресс −5.', 'event')
      } else {
        artist.stats.energy = Math.min(100, artist.stats.energy + 5)
        pushLog(next, 'Артист сохранил письмо себе.', 'event')
      }
      break
    }
    case 'muse': {
      if (optionIndex === 0) {
        if (next.project && !next.project.done) {
          const base = 1 + (artist.stats.songwriting / 100) * 2
          const quality = Math.min(5, Math.max(1, base * 1.1))
          const song: Song = {
            id: takeId(next, 'song'),
            title: 'Озарение',
            quality: Number(quality.toFixed(2)),
          }
          next.project.songs.push(song)
          pushLog(next, '«Озарение» записано в проект без недели студии.', 'event')
          if (next.project.songs.length >= next.project.targetSongs) {
            next.project.done = true
            pushLog(next, `Проект «${next.project.title}» готов к релизу.`)
          }
        } else {
          artist.stats.energy = Math.min(100, artist.stats.energy + 8)
          pushLog(next, 'Мелодия записана в блокнот: энергия +8.', 'event')
        }
      } else {
        artist.stats.energy = Math.min(100, artist.stats.energy + 8)
        pushLog(next, 'Идея отложена — артист отдохнул.', 'event')
      }
      break
    }
    case 'feud': {
      if (optionIndex === 0) {
        artist.fame = Math.min(100, artist.fame + 3)
        artist.stats.stress = Math.min(100, artist.stats.stress + 10)
        for (const r of REGIONS) {
          next.recognition[r.id] = Math.min(100, next.recognition[r.id] + 2)
        }
        pushLog(next, 'Дисстрек взорвал чарты: слава +3, стресс +10.', 'event')
      } else {
        pushLog(next, 'Артист проигнорировал выпад коллеги.', 'event')
      }
      break
    }
    case 'label_offer': {
      if (optionIndex === 0) {
        next.cash += 25000
        next.lastSales += 25000
        const [newArtist, r2] = createArtist(next.rngState + next.artistChanges * 97)
        rng = r2
        next.artist = newArtist
        next.project = null
        next.artistChanges += 1
        next.recognition = zeroRegions()
        next.recognition[newArtist.homeRegion] = 20
        pushLog(next, `Контракт продан за $25 000. Новый артист — ${newArtist.name}.`, 'money')
      } else {
        artist.fame = Math.min(100, artist.fame + 2)
        pushLog(next, 'Мейджор получил отказ. Артист ценит верность.', 'event')
      }
      break
    }
    case 'charity': {
      if (optionIndex === 0) {
        next.cash -= 2000
        next.lastCosts += 2000
        for (const r of REGIONS) {
          next.recognition[r.id] = Math.min(100, next.recognition[r.id] + 3)
        }
        pushLog(next, 'Благотворительный концерт: узнаваемость +3 везде, −$2 000.', 'money')
      } else {
        pushLog(next, 'Фонд получил вежливый отказ.', 'event')
      }
      break
    }
    case 'playlist': {
      if (optionIndex === 0) {
        next.cash -= 3000
        next.lastCosts += 3000
        for (const rel of next.releases) rel.hype = Math.min(100, rel.hype + 20)
        pushLog(next, 'Трек добавили в крупный плейлист: −$3 000, продажи растут.', 'money')
      } else {
        pushLog(next, 'Плейлист отклонён.', 'event')
      }
      break
    }
    case 'radio_hit': {
      if (optionIndex === 0) {
        next.recognition[artist.homeRegion] = Math.min(
          100,
          next.recognition[artist.homeRegion] + 3,
        )
        pushLog(next, 'Трек в прайм-тайме радио: домашний регион +3.', 'event')
      } else {
        pushLog(next, 'Радиостанция осталась без эксклюзива.', 'event')
      }
      break
    }
    case 'viral_clip': {
      if (optionIndex === 0) {
        next.cash -= 1000
        next.lastCosts += 1000
        for (const r of REGIONS) {
          next.recognition[r.id] = Math.min(100, next.recognition[r.id] + 3)
        }
        pushLog(next, 'Волна поддержки вирусного клипа: узнаваемость +3 везде, −$1 000.', 'money')
      } else {
        for (const r of REGIONS) {
          next.recognition[r.id] = Math.min(100, next.recognition[r.id] + 1)
        }
        pushLog(next, 'Вирусный клип сам принёс узнаваемость +1 везде.', 'event')
      }
      break
    }
  }

  next.rngState = rng
  return next
}

function endWeek(state: GameState): GameState {
  let next = marketWeek(state)
  next = artistWeek(next)
  next = rivalWeek(next)
  next = maybeTriggerEvent(next)
  next = applyPolicies(next)
  next.week += 1
  return next
}

export function advanceWeek(state: GameState): GameState {
  if (state.gameOver) return state
  return endWeek(state)
}

export function setArtistMode(state: GameState, mode: 'work' | 'focus' | 'chill'): GameState {
  const next: GameState = structuredClone(state)
  next.artist.mode = mode
  return next
}

export function startCampaign(state: GameState, region: RegionId, tierIndex: number): GameState {
  const tier = CAMPAIGN_TIERS[tierIndex]
  if (!tier) return state
  const price = campaignCost(state, tierIndex)
  if (state.cash < price) return state
  const next: GameState = structuredClone(state)
  const campaign: Campaign = {
    id: takeId(next, 'campaign'),
    region,
    weeksLeft: tier.weeks,
    boost: tier.boost,
  }
  next.campaigns.push(campaign)
  next.cash -= price
  next.lastCosts += price
  const regionName = REGIONS.find((r) => r.id === region)?.name ?? region
  pushLog(next, `Промо «${tier.name}» в регионе ${regionName}: −$${price}.`, 'money')
  return next
}

export function reissueRelease(state: GameState, releaseId: string): GameState {
  const rel = state.releases.find((r) => r.id === releaseId)
  if (!rel) return state
  if (!rel.certification && rel.totalSold < 3000) return state
  if (rel.weeksOnMarket < REISSUE_COOLDOWN_WEEKS) return state
  if (rel.reissues >= 2) return state
  const era = currentEra(state)
  if (!formatAvailable(era, rel.format)) return state
  const baseCost = REISSUE_BASE_COST * (rel.reissues + 1) * 2
  const cost = Math.round(baseCost * (hasStaff(state, 'lawyer') ? 0.7 : 1))
  if (state.cash < cost) return state

  const next: GameState = structuredClone(state)
  const target = next.releases.find((r) => r.id === releaseId)!
  target.weeksOnMarket = 0
  target.reissues += 1
  target.hype = Math.max(target.hype, 30 + next.artist.stats.charisma * 0.2)
  next.cash -= cost
  next.lastCosts += cost
  pushLog(next, `Переиздание «${target.title}» (#${target.reissues}): −$${cost}.`, 'money')
  return next
}

export function endCampaign(state: GameState, campaignId: string): GameState {
  const next: GameState = structuredClone(state)
  next.campaigns = next.campaigns.filter((c) => c.id !== campaignId)
  return next
}

export function startTour(state: GameState, stops: RegionId[], ticketPrice: number): GameState {
  if (state.tour) return state
  const uniqueStops = Array.from(new Set(stops))
  if (uniqueStops.length === 0 || uniqueStops.length > TOUR_MAX_STOPS) return state
  if (!TOUR_TICKET_PRICES.includes(ticketPrice as (typeof TOUR_TICKET_PRICES)[number])) return state
  const bookingFee = uniqueStops.length * TOUR_TRAVEL_COST
  if (state.cash < bookingFee) return state

  const next: GameState = structuredClone(state)
  const tour: Tour = {
    id: takeId(next, 'tour'),
    stops: uniqueStops,
    stopIndex: 0,
    ticketPrice,
    attendance: 0,
    gross: 0,
    done: false,
  }
  next.tour = tour
  next.cash -= bookingFee
  next.lastCosts += bookingFee
  pushLog(next, `Тур забронирован: ${uniqueStops.length} городов, сборы $${bookingFee}.`, 'money')
  return next
}

function tourWeek(state: GameState): { gross: number; costs: number } {
  const tour = state.tour
  if (!tour || tour.done) return { gross: 0, costs: 0 }
  const artist = state.artist
  const region = tour.stops[tour.stopIndex]
  const rec = state.recognition[region] / 100
  const charismaFactor = 0.6 + artist.stats.charisma / 200
  const energyFactor = 0.5 + artist.stats.energy / 200
  const capacityBase = 2500
  const attendance = Math.round(
    capacityBase *
      Math.pow(rec, 0.8) *
      charismaFactor *
      energyFactor *
      (1 + (artist.fame / 100) * 0.5),
  )
  const gross = attendance * tour.ticketPrice
  const costs = TOUR_WEEKLY_FIXED

  tour.attendance += attendance
  tour.gross += gross
  tour.stopIndex += 1

  const regionName = REGIONS.find((r) => r.id === region)?.name ?? region
  pushLog(state, `Концерт в регионе ${regionName}: ${attendance} билетов, +$${gross}.`, 'money')

  if (attendance > 500) {
    state.recognition[region] = Math.min(100, state.recognition[region] + 1.5)
  }

  artist.stats.energy = Math.max(0, artist.stats.energy - 18)
  artist.stats.stress = Math.min(100, artist.stats.stress + 7)
  artist.fame = Math.min(100, artist.fame + attendance / 5000)

  if (tour.stopIndex >= tour.stops.length) {
    tour.done = true
    pushLog(
      state,
      `Тур завершён: ${tour.attendance} зрителей, $${Math.round(tour.gross)} сборов.`,
      'event',
    )
  }
  return { gross, costs }
}

export function orderMerch(state: GameState, tierIndex: number, quantity: number): GameState {
  const tier = MERCH_TIERS[tierIndex]
  if (!tier) return state
  if (quantity <= 0) return state
  const cost = tier.unitCost * quantity
  if (state.cash < cost) return state
  const next: GameState = structuredClone(state)
  const existing = next.merch.find((m) => m.name === tier.name)
  if (existing) {
    existing.stock += quantity
  } else {
    const line: MerchLine = {
      id: takeId(next, 'merch'),
      name: tier.name,
      unitCost: tier.unitCost,
      price: tier.price,
      stock: quantity,
      sold: 0,
    }
    next.merch.push(line)
  }
  next.cash -= cost
  next.lastCosts += cost
  pushLog(next, `Заказан мерч «${tier.name}» x${quantity}: −$${cost}.`, 'money')
  return next
}

export function setMerchPrice(state: GameState, lineId: string, price: number): GameState {
  const next: GameState = structuredClone(state)
  const line = next.merch.find((m) => m.id === lineId)
  if (!line) return state
  line.price = Math.max(1, Math.round(price))
  return next
}

function merchWeek(state: GameState): number {
  const demandBase = state.recognition[state.artist.homeRegion] / 100
  let revenue = 0
  for (const line of state.merch) {
    if (line.stock <= 0) continue
    const basePrice = MERCH_TIERS.find((t) => t.name === line.name)?.price ?? line.price
    const priceFactor = Math.max(0.2, 1.4 - Math.abs(line.price - basePrice) / 20)
    const concertBoost = state.tour && !state.tour.done ? 2 : 1
    const sold = Math.min(
      line.stock,
      Math.round((12 + 60 * demandBase) * priceFactor * concertBoost),
    )
    if (sold <= 0) continue
    line.stock -= sold
    line.sold += sold
    revenue += sold * line.price
  }
  return revenue
}

export function runFestival(state: GameState): GameState {
  if (state.tour && !state.tour.done) return state
  if (state.lastFestivalYear === currentYear(state)) return state
  if (state.cash < FESTIVAL_COST) return state
  const next: GameState = structuredClone(state)
  next.cash -= FESTIVAL_COST
  next.lastCosts += FESTIVAL_COST
  next.lastFestivalYear = currentYear(next)

  for (const region of REGIONS) {
    next.recognition[region.id] = Math.min(100, next.recognition[region.id] + 4)
  }
  next.artist.stats.energy = Math.max(0, next.artist.stats.energy - 25)
  next.artist.stats.stress = Math.min(100, next.artist.stats.stress + 10)
  next.artist.fame = Math.min(100, next.artist.fame + 6)
  pushLog(
    next,
    `Собственный фестиваль: узнаваемость +4% во всех регионах, −$${FESTIVAL_COST}.`,
    'event',
  )
  return next
}

export function restart(seed = Date.now() % 100000, startYear = 1950): GameState {
  return createInitialState(seed, startYear)
}

export function hireStaff(state: GameState, role: StaffRole): GameState {
  const def = STAFF_ROLES.find((r) => r.id === role)
  if (!def) return state
  if (hasStaff(state, role)) return state
  const next: GameState = structuredClone(state)
  const member: StaffMember = { role, hiredWeek: next.week }
  next.staff.push(member)
  pushLog(next, `Нанят ${def.name.toLowerCase()}: −$${def.salary} в неделю.`, 'money')
  return next
}

export function fireStaff(state: GameState, role: StaffRole): GameState {
  const def = STAFF_ROLES.find((r) => r.id === role)
  if (!def || !hasStaff(state, role)) return state
  const next: GameState = structuredClone(state)
  next.staff = next.staff.filter((s) => s.role !== role)
  pushLog(next, `${def.name} уволен.`, 'event')
  return next
}

export function setPolicy(state: GameState, key: keyof Policies, value: boolean): GameState {
  if (!(key in state.policies)) return state
  const next: GameState = structuredClone(state)
  next.policies[key] = value
  return next
}

function bestPromoRegion(state: GameState): RegionId {
  return state.recognition
    ? (REGIONS.reduce(
        (best, r) => (state.recognition[r.id] > state.recognition[best.id] ? r : best),
        REGIONS[0],
      ).id as RegionId)
    : 'ru'
}

export function applyPolicies(state: GameState): GameState {
  let next = state
  const p = next.policies
  if (!p) return next

  if (p.autoRest) {
    if (next.artist.stats.stress > 70 && next.artist.mode !== 'chill') {
      next = setArtistMode(next, 'chill')
      pushLog(next, 'Автополитика: артист отправлен на отдых.', 'event')
    } else if (next.artist.stats.stress < 25 && next.artist.mode === 'chill') {
      next = setArtistMode(next, 'work')
      pushLog(next, 'Автополитика: артист вернулся к работе.', 'event')
    }
  }

  if (p.autoReissue) {
    for (const rel of [...next.releases]) {
      const updated = reissueRelease(next, rel.id)
      if (updated !== next) {
        next = updated
        pushLog(next, 'Автополитика: переиздание запущено.', 'event')
      }
    }
  }

  if (p.autoMerch) {
    const totalStock = next.merch.reduce((a, m) => a + m.stock, 0)
    if (next.merch.length === 0) {
      if (next.cash > 5000 && next.recognition[next.artist.homeRegion] > 5) {
        next = orderMerch(next, 0, AUTO_MERCH_BATCH)
      }
    } else if (totalStock < AUTO_MERCH_MIN_STOCK && next.cash > 5000) {
      next = orderMerch(next, 0, AUTO_MERCH_BATCH)
    }
  }

  if (p.autoPromo && next.campaigns.length === 0 && next.cash > AUTO_PROMO_BUDGET * 6) {
    const region = bestPromoRegion(next)
    const updated = startCampaign(next, region, 0)
    if (updated !== next) {
      next = updated
      pushLog(next, 'Автополитика: запущена локальная промо-кампания.', 'event')
    }
  }

  return next
}

export function availableFormats(state: GameState): FormatId[] {
  const era = currentEra(state)
  return (['vinyl', 'cassette', 'cd', 'digital'] as FormatId[]).filter((f) => formatAvailable(era, f))
}

export function eraGenreDemand(state: GameState): number {
  return currentEra(state).genreDemand[state.artist.genre]
}

export function rivalPressureFor(state: GameState): number {
  return rivalPressure(state)
}

export function cancelTour(state: GameState): GameState {
  if (!state.tour) return state
  const wasDone = state.tour.done
  const next: GameState = structuredClone(state)
  next.tour = null
  pushLog(
    next,
    wasDone ? 'Итоги тура закрыты.' : 'Тур отменён. Остаток гонораров не возвращается.',
    'event',
  )
  return next
}
