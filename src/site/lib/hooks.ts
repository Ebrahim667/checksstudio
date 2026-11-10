import { useCallback, useEffect, useRef, useState } from 'react'
import type { Theme } from '../../types'
import { rememberTheme } from '../../lib/storage'

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Adds `.is-in` to an element the first time it scrolls into view. */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      el.classList.add('is-in')
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-in')
            io.unobserve(e.target)
          }
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return ref
}

/** Is the element on screen? Used to pause animations nobody can see. */
export function useInView<T extends HTMLElement>(ref: React.RefObject<T>) {
  const [inView, setInView] = useState(true)
  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.05 })
    io.observe(el)
    return () => io.disconnect()
  }, [ref])
  return inView
}

/** Cycles 0..count-1 every `ms` while `active`. */
export function useCycle(count: number, ms: number, active = true): [number, (i: number) => void] {
  const [i, setI] = useState(0)
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!active || count < 2) return
    const t = window.setTimeout(() => setI((v) => (v + 1) % count), ms)
    return () => window.clearTimeout(t)
  }, [i, tick, count, ms, active])
  const jump = useCallback((n: number) => {
    setI(n)
    setTick((t) => t + 1) // restart the timer after a manual pick
  }, [])
  return [i, jump]
}

/** Same theme store as the studio, so the choice carries across pages. */
export function useSiteTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  )
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#111214' : '#f1f1ee')
    rememberTheme(theme)
  }, [theme])
  return [theme, () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))]
}

/** Sets the tab title for a page and restores the default on leave. */
export function useTitle(title: string) {
  useEffect(() => {
    const prev = document.title
    document.title = title
    return () => {
      document.title = prev
    }
  }, [title])
}
