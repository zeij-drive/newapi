/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { useEffect, useRef } from 'react'

/** How quickly the lamp glow catches up with the pointer (0–1 per frame). */
const GLOW_EASING = 0.08
/** Stop the animation loop once the glow is this close to its target (px). */
const GLOW_REST_DISTANCE = 0.5
/** After this long without pointer movement the glow dims. */
const GLOW_IDLE_MS = 2400

/**
 * Animated paper backdrop rendered once behind the whole app.
 *
 * Layers (bottom → top): drifting ink-wash blobs, faint ledger rules, a warm
 * lamp glow that eases toward the pointer, and a static fibrous grain. The
 * drift is pure CSS (see `paper.css`); this component only moves the glow
 * orb with a rAF loop that sleeps while idle.
 *
 * Motion is skipped entirely for `prefers-reduced-motion` and coarse
 * pointers, where the glow simply stays at its default position.
 */
export function PaperBackdrop() {
  const ref = useRef<HTMLDivElement>(null)
  const glowRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    const glow = glowRef.current
    if (!el || !glow || typeof window === 'undefined') return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const finePointer = window.matchMedia('(pointer: fine)')
    if (reduceMotion.matches || !finePointer.matches) return

    const target = { x: window.innerWidth * 0.7, y: window.innerHeight * 0.2 }
    const current = { ...target }
    let frame = 0
    let idleTimer = 0

    const paint = () => {
      current.x += (target.x - current.x) * GLOW_EASING
      current.y += (target.y - current.y) * GLOW_EASING
      glow.style.transform = `translate3d(${current.x}px, ${current.y}px, 0) translate(-50%, -50%)`

      const settled =
        Math.abs(target.x - current.x) < GLOW_REST_DISTANCE &&
        Math.abs(target.y - current.y) < GLOW_REST_DISTANCE
      frame = settled ? 0 : window.requestAnimationFrame(paint)
    }

    const onPointerMove = (event: PointerEvent) => {
      target.x = event.clientX
      target.y = event.clientY
      el.dataset.pointer = 'active'
      window.clearTimeout(idleTimer)
      idleTimer = window.setTimeout(() => {
        el.dataset.pointer = 'idle'
      }, GLOW_IDLE_MS)
      if (!frame) frame = window.requestAnimationFrame(paint)
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.cancelAnimationFrame(frame)
      window.clearTimeout(idleTimer)
    }
  }, [])

  return (
    <div ref={ref} className='paper-backdrop' data-pointer='idle' aria-hidden>
      <div className='paper-backdrop__blob paper-backdrop__blob--1' />
      <div className='paper-backdrop__blob paper-backdrop__blob--2' />
      <div className='paper-backdrop__blob paper-backdrop__blob--3' />
      <div className='paper-backdrop__rules' />
      <div className='paper-backdrop__glow'>
        <div ref={glowRef} className='paper-backdrop__glow-orb' />
      </div>
      <div className='paper-backdrop__grain' />
    </div>
  )
}
