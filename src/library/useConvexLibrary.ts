import { useMemo } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { makeId } from '../lib/presets'
import type { SavedDesign } from '../lib/storage'
import type { DesignLibrary } from './types'

/**
 * Gallery thumbnails are stored with each design, so keep them small: the
 * studio's PNG is re-encoded as a JPEG (typically ~10 KB instead of ~50 KB).
 */
async function compactThumb(thumb?: string): Promise<string | undefined> {
  if (!thumb) return undefined
  try {
    const img = new Image()
    img.src = thumb
    await img.decode()
    const c = document.createElement('canvas')
    c.width = img.naturalWidth
    c.height = img.naturalHeight
    c.getContext('2d')!.drawImage(img, 0, 0)
    const jpeg = c.toDataURL('image/jpeg', 0.82)
    const best = jpeg.length < thumb.length ? jpeg : thumb
    return best.length <= 40_000 ? best : undefined
  } catch {
    return undefined // the design still saves, just without a picture
  }
}

/** Signed-in users' designs, stored in their Convex account and synced live across devices. */
export function useConvexLibrary(signedIn: boolean): DesignLibrary {
  const items = useQuery(api.designs.list, signedIn ? {} : 'skip') as SavedDesign[] | undefined
  const saveMut = useMutation(api.designs.save)
  const removeMut = useMutation(api.designs.remove)

  return useMemo<DesignLibrary>(
    () => ({
      canSave: signedIn,
      items: signedIn ? (items ?? null) : [],
      save: async (design, thumb) => {
        await saveMut({ design, thumb: await compactThumb(thumb) })
      },
      remove: async (id) => {
        await removeMut({ designId: id })
      },
      duplicate: async (design, thumb) => {
        await saveMut({
          design: { ...design, id: makeId(), name: `${design.name} copy`, updatedAt: Date.now() },
          thumb: await compactThumb(thumb),
        })
      },
    }),
    [signedIn, items, saveMut, removeMut],
  )
}
