import { create } from 'zustand'
import {
  advanceWeek,
  cancelTour,
  createInitialState,
  fireStaff,
  hireStaff,
  normalizeState,
  orderMerch,
  reissueRelease,
  releaseProject,
  resolveEvent,
  runFestival,
  setArtistMode,
  setMerchPrice,
  setPolicy,
  startCampaign,
  startProject,
  startTour,
  updateArtist,
  workWeek,
} from '../game/engine'
import type {
  DifficultyId,
  Distribution,
  FormatId,
  GameState,
  GenreId,
  PlayerProfile,
  Policies,
  RegionId,
  ReleaseType,
  StaffRole,
} from '../game/types'

const SAVE_KEY = 'hitvale-save-v4'
const LEGACY_KEYS = ['hitvale-save-v3', 'hitvale-save-v2', 'hitvale-save-v1', 'label-rush-save-v1']
const SCREEN_KEY = 'hitvale-screen'

export type TabId = 'office' | 'artist' | 'project' | 'releases' | 'tour' | 'staff' | 'report'
export type ScreenId = 'menu' | 'game'

interface Actions {
  advance: () => void
  setMode: (mode: 'work' | 'focus' | 'chill') => void
  start: (title: string, songs: number, studio: number, producer: number) => void
  write: () => void
  release: (type: ReleaseType, format: FormatId, price: number, distribution: Distribution) => void
  campaign: (region: RegionId, tierIndex: number) => void
  reissue: (releaseId: string) => void
  tour: (stops: RegionId[], ticketPrice: number) => void
  cancelTour: () => void
  merch: (tierIndex: number, quantity: number) => void
  setMerchPrice: (id: string, price: number) => void
  festival: () => void
  hire: (role: StaffRole) => void
  fire: (role: StaffRole) => void
  policy: (key: keyof Policies, value: boolean) => void
  eventChoice: (optionIndex: number) => void
  editArtist: (name: string, genre: GenreId, homeRegion: RegionId) => void
  newGame: (
    seed: number,
    year: number,
    difficulty: DifficultyId,
    profile?: Partial<PlayerProfile>,
  ) => void
  continueGame: () => void
  toMenu: () => void
  resetTo: (seed: number, year: number, difficulty?: DifficultyId) => void
  importState: (raw: string) => boolean
  exportState: () => string
}

interface Store {
  game: GameState
  screen: ScreenId
  hasSave: boolean
  tab: TabId
  onboardingStep: number
  setTab: (tab: TabId) => void
  nextOnboarding: () => void
  dismissOnboarding: () => void
  actions: Actions
}

function loadInitial(): { game: GameState; hasSave: boolean } {
  try {
    const raw =
      localStorage.getItem(SAVE_KEY) ?? LEGACY_KEYS.map((k) => localStorage.getItem(k)).find(Boolean)
    if (raw) {
      const parsed = JSON.parse(raw) as GameState
      if (parsed && typeof parsed.week === 'number' && parsed.artist) {
        return { game: normalizeState(parsed), hasSave: true }
      }
    }
  } catch {
    /* ignore corrupt save */
  }
  return { game: createInitialState(12345, 1950), hasSave: false }
}

function initialScreen(): ScreenId {
  try {
    return sessionStorage.getItem(SCREEN_KEY) === 'game' ? 'game' : 'menu'
  } catch {
    return 'menu'
  }
}

function persistScreen(screen: ScreenId): void {
  try {
    sessionStorage.setItem(SCREEN_KEY, screen)
  } catch {
    /* ignore */
  }
}

function persist(game: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(game))
  } catch {
    /* storage full or disabled */
  }
}

const initial = loadInitial()

export const useGame = create<Store>((set, get) => ({
  game: initial.game,
  screen: initialScreen(),
  hasSave: initial.hasSave,
  tab: 'office',
  onboardingStep: (() => {
    try {
      return localStorage.getItem('hitvale-onboarded') ? 99 : 0
    } catch {
      return 99
    }
  })(),

  setTab: (tab) => set({ tab }),

  nextOnboarding: () => set((s) => ({ onboardingStep: s.onboardingStep + 1 })),

  dismissOnboarding: () => {
    try {
      localStorage.setItem('hitvale-onboarded', '1')
    } catch {
      /* ignore */
    }
    set({ onboardingStep: 99 })
  },

  actions: {
    advance: () => {
      const next = advanceWeek(get().game)
      persist(next)
      set({ game: next })
    },

    setMode: (mode) => {
      const next = setArtistMode(get().game, mode)
      persist(next)
      set({ game: next })
    },

    start: (title, songs, studio, producer) => {
      const next = startProject(get().game, title, songs, studio, producer)
      persist(next)
      set({ game: next, tab: 'project' })
    },

    write: () => {
      const next = workWeek(get().game)
      persist(next)
      set({ game: next })
    },

    release: (type, format, price, distribution) => {
      const next = releaseProject(get().game, type, format, price, distribution)
      persist(next)
      set({ game: next, tab: 'releases' })
    },

    campaign: (region, tierIndex) => {
      const next = startCampaign(get().game, region, tierIndex)
      persist(next)
      set({ game: next })
    },

    reissue: (releaseId) => {
      const next = reissueRelease(get().game, releaseId)
      persist(next)
      set({ game: next })
    },

    tour: (stops, ticketPrice) => {
      const next = startTour(get().game, stops, ticketPrice)
      persist(next)
      set({ game: next })
    },

    cancelTour: () => {
      const next = cancelTour(get().game)
      persist(next)
      set({ game: next })
    },

    merch: (tierIndex, quantity) => {
      const next = orderMerch(get().game, tierIndex, quantity)
      persist(next)
      set({ game: next })
    },

    setMerchPrice: (id, price) => {
      const next = setMerchPrice(get().game, id, price)
      persist(next)
      set({ game: next })
    },

    festival: () => {
      const next = runFestival(get().game)
      persist(next)
      set({ game: next })
    },

    hire: (role) => {
      const next = hireStaff(get().game, role)
      persist(next)
      set({ game: next })
    },

    fire: (role) => {
      const next = fireStaff(get().game, role)
      persist(next)
      set({ game: next })
    },

    policy: (key, value) => {
      const next = setPolicy(get().game, key, value)
      persist(next)
      set({ game: next })
    },

    eventChoice: (optionIndex) => {
      const next = resolveEvent(get().game, optionIndex)
      persist(next)
      set({ game: next })
    },

    editArtist: (name, genre, homeRegion) => {
      const next = updateArtist(get().game, name, genre, homeRegion)
      persist(next)
      set({ game: next })
    },

    newGame: (seed, year, difficulty, profile) => {
      const next = createInitialState(seed, year, difficulty, profile)
      persist(next)
      persistScreen('game')
      set({ game: next, screen: 'game', hasSave: true, tab: 'office' })
    },

    continueGame: () => {
      persistScreen('game')
      set({ screen: 'game', tab: 'office' })
    },

    toMenu: () => {
      persistScreen('menu')
      set({ screen: 'menu' })
    },

    resetTo: (seed, year, difficulty = 'normal') => {
      const next = createInitialState(seed, year, difficulty)
      persist(next)
      persistScreen('game')
      set({ game: next, screen: 'game', hasSave: true, tab: 'office' })
    },

    importState: (raw) => {
      try {
        const parsed = JSON.parse(raw) as GameState
        if (!parsed || typeof parsed.week !== 'number' || !parsed.artist) return false
        persist(normalizeState(parsed))
        persistScreen('game')
        set({ game: normalizeState(parsed), screen: 'game', hasSave: true, tab: 'office' })
        return true
      } catch {
        return false
      }
    },

    exportState: () => JSON.stringify(get().game, null, 2),
  },
}))

export function useGameActions(): Actions {
  return useGame((s) => s.actions)
}

export function useGameState(): GameState {
  return useGame((s) => s.game)
}
