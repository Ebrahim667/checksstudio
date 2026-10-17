import { useMemo, useState } from 'react'
import type { Design } from '../types'
import type { SavedDesign } from '../lib/storage'
import { designFromPreset, type Preset } from '../lib/presets'
import { thumbnail } from '../lib/exporters'

interface Props {
  gallery: SavedDesign[]
  presets: Preset[]
  currentId: string
  onClose: () => void
  onOpen: (d: SavedDesign) => void
  onOpenPreset: (p: Preset) => void
  onDelete: (id: string) => void
  onDuplicate: (d: SavedDesign) => void
}

export default function Gallery({
  gallery,
  presets,
  currentId,
  onClose,
  onOpen,
  onOpenPreset,
  onDelete,
  onDuplicate,
}: Props) {
  const [tab, setTab] = useState<'mine' | 'library'>(gallery.length ? 'mine' : 'library')
  const [confirming, setConfirming] = useState<string | null>(null)

  const presetThumbs = useMemo(
    () => presets.map((p) => thumbnail(designFromPreset(p) as Design, 240)),
    [presets],
  )

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal wide" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Designs">
        <header className="modal-head">
          <div className="tabs">
            <button className={tab === 'mine' ? 'on' : ''} onClick={() => setTab('mine')}>
              My designs <b>{gallery.length}</b>
            </button>
            <button className={tab === 'library' ? 'on' : ''} onClick={() => setTab('library')}>
              Start from
            </button>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>

        {tab === 'mine' ? (
          gallery.length === 0 ? (
            <div className="empty-state">
              <strong>No saved designs yet</strong>
              <span>Hit Save (or Ctrl+S) and your work lands here, on this device.</span>
              <button className="btn" onClick={() => setTab('library')}>
                Browse the library
              </button>
            </div>
          ) : (
            <div className="card-grid">
              {gallery.map((d) => (
                <article className={'design-card' + (d.id === currentId ? ' current' : '')} key={d.id}>
                  <button className="card-open" onClick={() => onOpen(d)} title={'Open ' + d.name}>
                    {d.thumb ? <img src={d.thumb} alt="" /> : <span className="no-thumb" />}
                  </button>
                  <div className="card-body">
                    <strong>{d.name}</strong>
                    <small>{new Date(d.updatedAt).toLocaleDateString()}</small>
                  </div>
                  <div className="card-tools">
                    <button onClick={() => onDuplicate(d)}>Duplicate</button>
                    {confirming === d.id ? (
                      <button
                        className="danger"
                        onClick={() => {
                          onDelete(d.id)
                          setConfirming(null)
                        }}
                      >
                        Really delete?
                      </button>
                    ) : (
                      <button className="danger" onClick={() => setConfirming(d.id)}>
                        Delete
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )
        ) : (
          <div className="card-grid">
            {presets.map((p, i) => (
              <article className="design-card" key={p.name}>
                <button className="card-open" onClick={() => onOpenPreset(p)} title={'Start from ' + p.name}>
                  {presetThumbs[i] ? <img src={presetThumbs[i]} alt="" /> : <span className="no-thumb" />}
                </button>
                <div className="card-body">
                  <strong>{p.name}</strong>
                  <small>{p.note}</small>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
