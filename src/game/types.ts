export type RegionId = 'ru' | 'eu' | 'us' | 'asia' | 'latam'
export type GenreId = 'rock' | 'pop' | 'electronic' | 'hiphop' | 'folk'
export type FormatId = 'vinyl' | 'cassette' | 'cd' | 'digital'
export type ArtistMode = 'work' | 'focus' | 'chill'
export type Certification = 'gold' | 'platinum' | 'diamond'
export type StaffRole = 'promo' | 'accountant' | 'lawyer' | 'producer'
export type DifficultyId = 'easy' | 'normal' | 'hard' | 'sandbox'
export type AgeBracketId = 'teen' | 'rising' | 'star' | 'veteran' | 'legend'
export type FanSegmentId = 'teens' | 'adults' | 'critics' | 'underground' | 'casual'
export type NpcId =
  | 'producer'
  | 'manager'
  | 'songwriter'
  | 'journalist'
  | 'rival'
  | 'fanRep'
export type BackgroundId = 'punk' | 'pop' | 'folk' | 'dj' | 'heir' | 'choir' | 'street'

export interface PlayerProfile {
  name: string
  stageName: string
  age: number
  backgroundId: BackgroundId
}

export interface Persona {
  scandal: number
  artistry: number
  commerce: number
  loyalty: number
}

export interface ChallengeState {
  id: string
  won: boolean
  failed: boolean
  wonWeek?: number
  failedWeek?: number
}

export interface CulturalResultState {
  year: number
  score: number
  won: boolean
}

export interface CalendarState {
  entries: Record<string, number>
  results: Record<string, CulturalResultState>
  trophies: string[]
}

export type FeedTone = 'fan' | 'press' | 'rival' | 'industry'

export interface FeedEntry {
  id: string
  week: number
  key: string
  params?: Record<string, string | number>
  tone: FeedTone
}

export type ArtistEventId =
  | 'interview'
  | 'exhaustion'
  | 'addiction'
  | 'conflict'
  | 'poach'
  | 'lawsuit'
  | 'award'
  | 'tv_show'
  | 'critic'
  | 'fan_letter'
  | 'muse'
  | 'feud'
  | 'label_offer'
  | 'charity'
  | 'playlist'
  | 'radio_hit'
  | 'viral_clip'
  | 'producer_session'
  | 'manager_ultimatum'
  | 'journalist_profile'
  | 'fan_delegation'
  | 'rival_truce'

export interface PendingEvent {
  id: ArtistEventId
  week: number
}

export interface RivalLabel {
  id: string
  name: string
  genre: GenreId
  homeRegion: RegionId
  power: number
  lastHit: number
}

export interface Policies {
  autoPromo: boolean
  autoReissue: boolean
  autoMerch: boolean
  autoRest: boolean
}

export interface StaffMember {
  role: StaffRole
  hiredWeek: number
}

export interface ArtistStats {
  songwriting: number
  charisma: number
  uniqueSound: number
  collaborative: number
  energy: number
  stress: number
}

export interface Artist {
  id: string
  name: string
  genre: GenreId
  homeRegion: RegionId
  stats: ArtistStats
  persona: Persona
  fame: number
  mode: ArtistMode
  lastShiftWeek?: number
}

export interface Song {
  id: string
  title: string
  quality: number
}

export interface Project {
  id: string
  title: string
  targetSongs: number
  songs: Song[]
  studioTier: number
  producerTier: number
  done: boolean
}

export type ReleaseType = 'single' | 'album'
export type Distribution = 'own' | 'publisher'

export interface Campaign {
  id: string
  region: RegionId
  weeksLeft: number
  boost: number
}

export interface Tour {
  id: string
  stops: RegionId[]
  stopIndex: number
  ticketPrice: number
  attendance: number
  gross: number
  done: boolean
}

export interface MerchLine {
  id: string
  name: string
  unitCost: number
  price: number
  stock: number
  sold: number
}

export interface Release {
  id: string
  title: string
  type: ReleaseType
  quality: number
  format: FormatId
  price: number
  hype: number
  weeksOnMarket: number
  totalSold: number
  lastWeekSold: number
  unitsByRegion: Record<RegionId, number>
  chartPeak: number
  lastChart: number
  certification: Certification | null
  distribution: Distribution
  reissues: number
}

export interface LogEntry {
  week: number
  text?: string
  key?: string
  params?: Record<string, string | number>
  flavor?: number
  kind: 'info' | 'money' | 'event'
}

export interface WeekPoint {
  week: number
  cash: number
  sales: number
  costs: number
  units: number
  recognition: number
}

export interface GameState {
  seed: number
  rngState: number
  week: number
  startYear: number
  difficulty: DifficultyId
  player: PlayerProfile
  challenge: ChallengeState | null
  calendar: CalendarState
  fans: Record<FanSegmentId, number>
  relationships: Record<NpcId, number>
  lastSocialWeek: number
  feed: FeedEntry[]
  cash: number
  artist: Artist
  project: Project | null
  releases: Release[]
  campaigns: Campaign[]
  tour: Tour | null
  merch: MerchLine[]
  lastFestivalYear: number | null
  staff: StaffMember[]
  policies: Policies
  rivals: RivalLabel[]
  pendingEvent: PendingEvent | null
  achievements: string[]
  toursCompleted: number
  awards: number
  artistChanges: number
  recognition: Record<RegionId, number>
  log: LogEntry[]
  gameOver: boolean
  lastSales: number
  lastCosts: number
  lastProfit: number
  lastTax: number
  lastChart: number | null
  history: WeekPoint[]
  nextId: number
}
