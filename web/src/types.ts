// Shapes of the JSON the native side returns. See NativeBridge.kt.

export interface Level {
  level: number
  title: string
  into: number
  span: number
  nextTitle: string
  toNext: number
}

export type Flow = 'idle' | 'break' | 'reward'

export interface AppState {
  now: number
  flow: Flow
  enabled: boolean
  paused: boolean
  pausedUntil?: number
  inWindow: boolean
  nextDue: number
  intervalMs: number
  windowStart: number
  use24h: boolean
  xp: number
  level: Level
  today: { completed: number; goal: number }
  combo: number
  streak: number
  showLine: boolean
  pending: boolean
  notificationsOff: boolean
  exactAlarmOff: boolean
  accent: string
  meterStyle: string
  isDark: boolean
}

export interface ExerciseInfo {
  id: string
  name: string
  category: string
  instruction: string
  manualOnly: boolean
  inPool: boolean
  today: number
  total: number
}

export interface BreakInfo {
  stage: '' | 'break' | 'reward'
  /** The break length, and how much of it has gone: the circle fills over this */
  totalMs: number
  elapsedMs: number
  /** False until "Let's go!" is tapped; the circle only fills once it is true */
  running: boolean
  exerciseId: string
  exercises: ExerciseInfo[]
}

export interface Reward {
  xp: number
  /** "label|value" rows */
  lines: string[]
  levelBefore: number
  goalHit: boolean
  badges: BadgeUnlock[]
  elapsed: number
  exerciseId: string
  level: Level
}

/** One tier reached by a break, with everything its splash shows. */
export interface BadgeUnlock {
  id: string
  /** "Getting Loose II", or the plain name for a one-off */
  title: string
  tier: number
  tiered: boolean
  xp: number
  /** "20 breaks finished" */
  achieved: string
  /** "50 breaks", or null at the top tier */
  next: string | null
}

export interface BadgeInfo {
  id: string
  name: string
  tiered: boolean
  /** Tiers reached so far, 0 if not earned yet */
  tier: number
  maxTier: number
  /** Wording of the last tier reached, null if none */
  achieved: string | null
  /** Wording of the next target, null at the top tier */
  next: string | null
  progress: number
  /** The next target, null at the top tier */
  target: number | null
  /** The target of the tier already reached (0 if none), where the progress bar starts */
  from: number
  /** Epoch ms of the latest tier, 0 if not earned yet */
  unlockedAt: number
}

export interface Stats {
  xp: number
  level: Level
  totalBreaks: number
  minutes: number
  streak: number
  bestStreak: number
  bestCombo: number
  activeDays: number
  badgeCount: number
  rate30: number | null
  last7: { key: string; completed: number }[]
  exercises: { id: string; name: string; manualOnly: boolean; inPool: boolean; total: number; upNext: boolean }[]
  badges: BadgeInfo[]
}

export interface Settings {
  enabled: boolean
  interval_minutes: number
  break_minutes: number
  day_start: number
  day_end: number
  active_days: string[]
  sound_enabled: boolean
  sound_kind: string
  vibrate_enabled: boolean
  vibrate_pattern: string
  fullscreen_enabled: boolean
  nudge_enabled: boolean
  nudge_after: number
  nudge_max: number
  snooze_minutes: number
  snooze_max: number
  keep_screen_awake: boolean
  exercise_pool: string[]
  rotation: string
  reset_rotation_daily: boolean
  streak_grace: number
  difficulty: string
  theme: string
  accent: string
  time_format: string
  meter_style: string
  show_contextual_line: boolean
}

export type SettingKey = keyof Settings
