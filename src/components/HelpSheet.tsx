interface Props {
  onClose: () => void
}

export default function HelpSheet({ onClose }: Props) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="How it works">
        <header className="modal-head">
          <h2>Writing a cheak</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>

        <div className="help-body">
          <section>
            <h3>The formula</h3>
            <p>
              A number and a letter. The number is how many threads, the letter is which colour from the
              left-hand panel.
            </p>
            <p className="code-line">
              <code>2E3F</code> = 2 threads of colour E, then 3 threads of colour F.
            </p>
            <p>
              Spaces are optional but easier to read: <code>2E 3F 12A 4B</code>. You can also write it the
              other way round — <code>E2 F3</code> — and separate runs with commas or slashes.
            </p>
          </section>

          <section>
            <h3>Centre first, then outwards</h3>
            <p>
              The formula starts at the middle of the design and grows to the outer edge, which is how a sett
              is read on the loom. The first run sits on the pivot, marked by the gold cross on the cloth.
            </p>
            <p>
              In <strong>Mirror</strong> the sequence reflects at each end, so the pattern is symmetrical and
              still tiles seamlessly. In <strong>Repeat</strong> it just runs on, which is how madras and
              other asymmetric checks are built.
            </p>
          </section>

          <section>
            <h3>Warp and weft</h3>
            <p>
              The warp runs top to bottom, the weft runs left to right. With <em>Square check</em> switched
              on, the weft copies the warp — that is what makes a proper square cheak. Switch it off to give
              each direction its own formula.
            </p>
          </section>

          <section>
            <h3>Editing sections by hand</h3>
            <p>
              Every run in the formula also appears as a block in the sett strip under the formula bar. Click
              a block to recolour it, make it wider or narrower, move it towards the centre or the edge, or
              drop a new section in beside it.
            </p>
          </section>

          <section>
            <h3>The ground</h3>
            <p>
              The ground decides how warp and weft cross each other. Plain weave keeps the colours crisp; a
              2/2 twill gives the soft diagonal of a tartan; herringbone and barleycorn break the colours up
              into tweed. The same formula can look like a completely different cloth on a different ground.
            </p>
          </section>

          <section>
            <h3>Getting it out</h3>
            <p>
              <strong>Share link</strong> puts the whole design in a URL — send it and the other person opens
              exactly what you see, no account needed. <strong>Export</strong> gives you a seamless repeat
              PNG for artwork, a big swatch for presentation, or the written thread count for a mill.
            </p>
          </section>

          <section className="shortcuts">
            <h3>Shortcuts</h3>
            <ul>
              <li>
                <kbd>Ctrl</kbd> <kbd>Z</kbd> undo · <kbd>Ctrl</kbd> <kbd>Shift</kbd> <kbd>Z</kbd> redo
              </li>
              <li>
                <kbd>Ctrl</kbd> <kbd>S</kbd> save to your designs
              </li>
              <li>Drag the cloth to travel, scroll to zoom, double-click to recentre</li>
              <li>
                <kbd>?</kbd> opens this sheet
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  )
}
