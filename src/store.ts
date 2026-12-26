/** Everything remembered between sessions; lives in localStorage on this device. */
export interface Stat { ok: number; miss: number }
export interface Save {
  /** Local calendar day `today` belongs to. */
  day: string
  /** Landmarks reached today, one per finished path. */
  today: string[]
  /** Paths finished in all: how far along the map she is. */
  legs: number
  /** Per-question results, keyed like `word:РИБА`, `add:2+3`, `sub:7-4`. */
  stats: Record<string, Stat>
}

export const KEY = 'igrica.save.v1'
const dayNow = () => {
  const d = new Date()
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

/** Same save, with today's presents reset if the calendar day has changed. */
export const fresh = (s: Save): Save => (s.day === dayNow() ? s : { ...s, day: dayNow(), today: [] })

export function load(): Save {
  const empty: Save = { day: dayNow(), today: [], legs: 0, stats: {} }
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return empty
    // saves from before the map counted stickers instead: each one was a finished path
    const { stickers, ...old } = JSON.parse(raw) as Partial<Save> & { stickers?: string[] }
    return fresh({ ...empty, legs: stickers?.length ?? 0, ...old })
  } catch { return empty }
}

export function persist(s: Save) {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* private mode / full: play on without saving */ }
}

/** Missed questions come back more often; ones she keeps getting right fade out. */
export const weight = (st?: Stat) => (st ? (1 + 2 * st.miss) / (1 + st.ok) : 1)
