import type { AiEvent, AiHealth, AiRequest } from './contract'

/** null when the AI server isn't running at all. */
export async function fetchHealth(): Promise<AiHealth | null> {
  try {
    const res = await fetch('/api/health')
    if (!res.ok) return null
    return (await res.json()) as AiHealth
  } catch {
    return null
  }
}

/**
 * Sends a prompt and streams the agent's progress back. Resolves when the
 * stream ends; every step, the result and any error arrive through `onEvent`.
 */
export async function streamDesign(
  request: AiRequest,
  onEvent: (e: AiEvent) => void,
  signal: AbortSignal,
  /** The signed-in user's token; the server refuses requests without one. */
  token?: string | null,
): Promise<void> {
  let res: Response
  try {
    res = await fetch('/api/design', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(request),
      signal,
    })
  } catch {
    if (signal.aborted) return
    onEvent({ type: 'error', message: "Can't reach the AI server. Is it running? (pnpm dev)" })
    return
  }

  if (!res.ok || !res.body) {
    const body = (await res.json().catch(() => null)) as Partial<Extract<AiEvent, { type: 'error' }>> | null
    onEvent({
      type: 'error',
      message: body?.message ?? `The AI server answered ${res.status}.`,
      code: body?.code,
      resetAt: body?.resetAt,
    })
    return
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += value
      let cut: number
      while ((cut = buffer.indexOf('\n\n')) >= 0) {
        const frame = buffer.slice(0, cut)
        buffer = buffer.slice(cut + 2)
        const data = frame
          .split('\n')
          .filter((l) => l.startsWith('data: '))
          .map((l) => l.slice(6))
          .join('\n')
        if (data) onEvent(JSON.parse(data) as AiEvent)
      }
    }
  } catch {
    if (!signal.aborted) onEvent({ type: 'error', message: 'The connection to the AI server dropped.' })
  }
}
