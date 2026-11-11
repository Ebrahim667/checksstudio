import { useCallback, useMemo, useState } from 'react'
import type { Design } from '../types'
import { duplicateInGallery, loadGallery, removeFromGallery, saveToGallery } from '../lib/storage'
import type { DesignLibrary } from './types'

/**
 * Dev fallback (no Convex configured): designs stay in this browser, as the
 * studio always did. Saving still needs an account, to match production.
 */
export function useLocalLibrary(signedIn: boolean): DesignLibrary {
  const [items, setItems] = useState(loadGallery)
  const save = useCallback(async (d: Design, thumb?: string) => setItems(saveToGallery(d, thumb)), [])
  const remove = useCallback(async (id: string) => setItems(removeFromGallery(id)), [])
  const duplicate = useCallback(async (d: Design, thumb?: string) => setItems(duplicateInGallery(d, thumb)), [])
  return useMemo(
    () => ({ canSave: signedIn, items: signedIn ? items : [], save, remove, duplicate }),
    [signedIn, items, save, remove, duplicate],
  )
}
