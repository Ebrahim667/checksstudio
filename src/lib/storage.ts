import type { Design, Theme } from '../types'
import { makeId } from './presets'
import { asDesign } from './rules'

const GALLERY_KEY = 'checksstudio.gallery.v2'
const CURRENT_KEY = 'checksstudio.current.v2'
const SEEN_KEY = 'checksstudio.seen.v2'
/** Also read by the small script in index.html, which applies the theme before the app loads. */
const THEME_KEY = 'checksstudio.theme'

/**
 * The app was called "Cheaks" before. Carry anything saved under the old keys
 * over to the new ones once, so nobody loses their gallery or settings.
 */
;(function migrateOldKeys() {
  try {
    for (const key of [GALLERY_KEY, CURRENT_KEY, SEEN_KEY, THEME_KEY]) {
      const old = key.replace('checksstudio.', 'cheaks.')
      const value = localStorage.getItem(old)
      if (value !== null && localStorage.getItem(key) === null) localStorage.setItem(key, value)
      if (value !== null) localStorage.removeItem(old)
    }
  } catch {
    /* storage blocked — nothing to migrate */
  }
})()

export interface SavedDesign extends Design {
  thumb?: string
}

/** Reads and parses a stored value. Blocked storage or bad JSON just gives null. */
function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function loadGallery(): SavedDesign[] {
  const list = readJson(GALLERY_KEY)
  if (!Array.isArray(list)) return []
  return list
    .flatMap((item: SavedDesign) => {
      const design = asDesign(item)
      return design ? [{ ...design, thumb: item.thumb }] : []
    })
    .sort((a, b) => b.updatedAt - a.updatedAt)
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

export function rememberTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
    /* not remembered, still applied */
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
  return asDesign(readJson(CURRENT_KEY))
}
