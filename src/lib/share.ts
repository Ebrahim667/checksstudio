import type { Design } from '../types'
import { makeId } from './presets'
import { asDesign } from './rules'

/**
 * Designs travel as a URL fragment, so a design can be handed to anyone with a
 * link and no account, and the app itself stays a static site.
 */

function toBase64Url(s: string): string {
  const bytes = new TextEncoder().encode(s)
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(s: string): string {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

/** Compact wire form — short keys keep links short enough to paste anywhere. */
function pack(d: Design) {
  return {
    v: 2,
    n: d.name,
    w: d.warpFormula,
    f: d.weftFormula,
    l: d.linked ? 1 : 0,
    m: d.mode === 'mirror' ? 1 : 0,
    p: d.palette.map((s) => `${s.key}|${s.hex}|${s.name}`),
    g: d.weave,
    t: d.threadSize,
    x: Math.round(d.texture * 100),
    r: Math.round(d.relief * 100),
    e: d.epi,
  }
}

function encodeDesign(d: Design): string {
  return toBase64Url(JSON.stringify(pack(d)))
}

export function shareUrl(d: Design): string {
  const { origin, pathname } = window.location
  return `${origin}${pathname}#d=${encodeDesign(d)}`
}

function decodeDesign(code: string): Design | null {
  try {
    const raw = JSON.parse(fromBase64Url(code)) as ReturnType<typeof pack>
    if (!raw || !raw.w) return null
    // Missing or out-of-range settings are filled in and clamped by asDesign.
    return asDesign({
      id: makeId(),
      name: raw.n || 'Shared design',
      warpFormula: raw.w,
      weftFormula: raw.f,
      linked: raw.l !== 0,
      mode: raw.m ? 'mirror' : 'repeat',
      palette: (raw.p ?? []).map((s, i) => {
        const [key, hex, ...name] = s.split('|')
        return { key: key || String.fromCharCode(65 + i), hex: hex || '', name: name.join('|') || 'Colour' }
      }),
      weave: raw.g,
      threadSize: raw.t,
      texture: raw.x === undefined ? undefined : raw.x / 100,
      relief: raw.r === undefined ? undefined : raw.r / 100,
      epi: raw.e,
      updatedAt: Date.now(),
    })
  } catch {
    return null
  }
}

/** Reads `#d=…` from the address bar and clears it so reloads stay clean. */
export function takeDesignFromUrl(): Design | null {
  const hash = window.location.hash
  const m = hash.match(/[#&]d=([^&]+)/)
  if (!m) return null
  const design = decodeDesign(m[1])
  if (design) history.replaceState(null, '', window.location.pathname + window.location.search)
  return design
}
