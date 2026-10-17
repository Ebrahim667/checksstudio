import type { Design } from '../types'
import { makeId } from './presets'

const GALLERY_KEY = 'cheaks.gallery.v2'
const CURRENT_KEY = 'cheaks.current.v2'
const SEEN_KEY = 'cheaks.seen.v2'

export interface SavedDesign extends Design {
  thumb?: string
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function loadGallery(): SavedDesign[] {
  const list = safeParse<SavedDesign[]>(localStorage.getItem(GALLERY_KEY), [])
  return Array.isArray(list) ? list.sort((a, b) => b.updatedAt - a.updatedAt) : []
}

function writeGallery(list: SavedDesign[]) {
  try {
    localStorage.setItem(GALLERY_KEY, JSON.stringify(list))
  } catch {
    // Quota is usually the thumbnails — drop them and try once more.
    try {
      localStorage.setItem(
        GALLERY_KEY,
        JSON.stringify(list.map(({ thumb: _t, ...d }) => d)),
      )
    } catch {
      /* out of room; the design still lives in memory and in the share link */
    }
  }
}

export function saveToGallery(design: Design, thumb?: string): SavedDesign[] {
  const list = loadGallery()
  const entry: SavedDesign = { ...design, thumb, updatedAt: Date.now() }
  const at = list.findIndex((d) => d.id === design.id)
  if (at >= 0) list[at] = entry
  else list.unshift(entry)
  writeGallery(list)
  return loadGallery()
}

export function duplicateInGallery(design: Design, thumb?: string): SavedDesign[] {
  return saveToGallery(
    { ...design, id: makeId(), name: `${design.name} copy`, updatedAt: Date.now() },
    thumb,
  )
}

export function removeFromGallery(id: string): SavedDesign[] {
  writeGallery(loadGallery().filter((d) => d.id !== id))
  return loadGallery()
}

/** True the first time someone lands here, so we can show them the ropes. */
export function isFirstVisit(): boolean {
  try {
    return !localStorage.getItem(SEEN_KEY)
  } catch {
    return false
  }
}

export function markVisited() {
  try {
    localStorage.setItem(SEEN_KEY, '1')
  } catch {
    /* private mode; they just get the welcome again next time */
  }
}

export function rememberCurrent(design: Design) {
  try {
    localStorage.setItem(CURRENT_KEY, JSON.stringify(design))
  } catch {
    /* ignore */
  }
}

export function recallCurrent(): Design | null {
  const d = safeParse<Design | null>(localStorage.getItem(CURRENT_KEY), null)
  return d && typeof d === 'object' && 'warpFormula' in d ? d : null
}
