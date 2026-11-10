import type { Design } from '../../types'
import { formulaTokens } from '../lib/cloth'
import { readableInk } from '../../lib/render'

/** The warp formula as coloured chips: `4A` sits on colour A. */
export default function FormulaTokens({ design, limit = 8 }: { design: Pick<Design, 'warpFormula' | 'palette'>; limit?: number }) {
  const tokens = formulaTokens(design)
  const shown = tokens.slice(0, limit)
  return (
    <span className="tokens" aria-label={`Formula ${design.warpFormula}`}>
      {shown.map((t, i) => (
        <span key={i} className="token" style={{ background: t.hex, color: readableInk(t.hex) }} title={`${t.count} threads of ${t.colour}`}>
          {t.count}
          <b>{t.key}</b>
        </span>
      ))}
      {tokens.length > limit && <span className="token more">+{tokens.length - limit}</span>}
    </span>
  )
}
