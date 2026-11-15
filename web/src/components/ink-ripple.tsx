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
import { useEffect } from 'react'

/** Controls that receive the ink-drop ripple. */
const RIPPLE_HOST_SELECTOR = [
  'button',
  '[role="button"]',
  '[role="tab"]',
  '[data-slot="button"]',
  '[data-slot="toggle"]',
  '[data-sidebar="menu-button"]',
  '[data-sidebar="menu-sub-button"]',
].join(',')

/** Controls that look wrong with a ripple, or opt out explicitly. */
const RIPPLE_EXCLUDE_SELECTOR = [
  '[role="switch"]',
  '[role="checkbox"]',
  '[role="radio"]',
  '[role="slider"]',
  '[data-no-ink]',
  ':disabled',
  '[aria-disabled="true"]',
  '[data-disabled]',
].join(',')

/** Hosts smaller than this (px) are too tight for a visible ripple. */
const MIN_HOST_SIZE = 18
/** Must exceed the `ink-spread` animation duration in paper.css. */
const RIPPLE_LIFETIME_MS = 800

function getRippleLayer(host: HTMLElement): HTMLSpanElement {
  const existing = host.querySelector<HTMLSpanElement>(
    ':scope > .ink-ripple-layer'
  )
  if (existing) return existing

  const layer = document.createElement('span')
  layer.className = 'ink-ripple-layer'
  layer.setAttribute('aria-hidden', 'true')
  host.appendChild(layer)
  return layer
}

function spawnRipple(host: HTMLElement, clientX: number, clientY: number) {
  const rect = host.getBoundingClientRect()
  if (rect.width < MIN_HOST_SIZE || rect.height < MIN_HOST_SIZE) return

  if (window.getComputedStyle(host).position === 'static') {
    host.classList.add('ink-ripple-host')
  }

  const x = clientX - rect.left
  const y = clientY - rect.top
  // Diameter that reaches the farthest corner from the press point.
  const reachX = Math.max(x, rect.width - x)
  const reachY = Math.max(y, rect.height - y)
  const diameter = Math.hypot(reachX, reachY) * 2

  const ripple = document.createElement('span')
  ripple.className = 'ink-ripple'
  ripple.style.width = `${diameter}px`
  ripple.style.height = `${diameter}px`
  ripple.style.left = `${x}px`
  ripple.style.top = `${y}px`

  const layer = getRippleLayer(host)
  layer.appendChild(ripple)

  window.setTimeout(() => {
    ripple.remove()
    if (!layer.childElementCount) layer.remove()
  }, RIPPLE_LIFETIME_MS)
}

/**
 * Global ink-drop click feedback.
 *
 * One delegated `pointerdown` listener gives every button-like control the
 * same ripple without touching each call site — including native buttons
 * and links rendered through `<Button render={...} />`. The ripple paints
 * in `currentColor`, so it reads as light ink on filled buttons and dark ink
 * on ghost/outline ones. Renders nothing.
 */
export function InkRipple() {
  useEffect(() => {
    if (typeof window === 'undefined') return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

    const onPointerDown = (event: PointerEvent) => {
      if (reduceMotion.matches) return
      if (event.pointerType === 'mouse' && event.button !== 0) return
      if (!(event.target instanceof Element)) return

      const host = event.target.closest<HTMLElement>(RIPPLE_HOST_SELECTOR)
      if (!host || host.matches(RIPPLE_EXCLUDE_SELECTOR)) return

      spawnRipple(host, event.clientX, event.clientY)
    }

    document.addEventListener('pointerdown', onPointerDown, { passive: true })
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [])

  return null
}
