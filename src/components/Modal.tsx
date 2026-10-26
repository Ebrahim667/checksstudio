import type { ReactNode } from 'react'

interface Props {
  /** Read out by screen readers. */
  label: string
  /** What sits in the header beside the close button: a title or tabs. */
  head: ReactNode
  wide?: boolean
  onClose: () => void
  children: ReactNode
}

/** A centred window over a dimmed page. Clicking outside it closes it. */
export default function Modal({ label, head, wide, onClose, children }: Props) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div
        className={'modal' + (wide ? ' wide' : '')}
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={label}
      >
        <header className="modal-head">
          {head}
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>
        {children}
      </div>
    </div>
  )
}
