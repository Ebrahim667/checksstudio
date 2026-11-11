import type { Design } from '../types'
import type { SavedDesign } from '../lib/storage'

/**
 * Where "My designs" live. The studio only talks to this shape, so the store
 * can be the user's cloud account, the browser, or anything added later.
 */
export interface DesignLibrary {
  /** false for guests: saving asks them to create an account instead. */
  canSave: boolean
  /** null while the list is still loading. */
  items: SavedDesign[] | null
  save: (design: Design, thumb?: string) => Promise<void>
  remove: (id: string) => Promise<void>
  duplicate: (design: Design, thumb?: string) => Promise<void>
}
