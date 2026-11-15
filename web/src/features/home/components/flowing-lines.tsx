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

import { cn } from '@/lib/utils'

/** Number of silk strands in the ribbon. */
const STRAND_COUNT = 26
/** Every Nth strand is inked in the primary (clay) color. */
const ACCENT_EVERY = 9
/** Horizontal sampling step in CSS px. */
const SAMPLE_STEP = 8
/** Radians advanced per millisecond — a slow, breathing drift. */
const SPEED = 0.00018

type FlowingLinesProps = {
  className?: string
}

/**
 * Hero backdrop: a ribbon of hairline "silk" strands drifting slowly
 * across the page. Colors come from the theme (`--foreground` ink with a
 * few `--primary` strands), so it follows light/dark mode and presets.
 *
 * The loop pauses while the hero is off-screen or the tab is hidden, and
 * renders a single still frame under `prefers-reduced-motion`.
 */
export function FlowingLines(props: FlowingLinesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let width = 0
    let height = 0
    let ink = '#2a2520'
    let accent = '#c2603c'
    let frame = 0
    let visible = true
    const start = performance.now()

    const readColors = () => {
      const styles = getComputedStyle(canvas)
      ink = styles.color || ink
      accent = styles.getPropertyValue('--primary').trim() || accent
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = rect.width
      height = rect.height
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height)
      const t = (time - start) * SPEED
      const mid = height * 0.58
      const amplitude = Math.min(height * 0.2, 150)

      for (let i = 0; i < STRAND_COUNT; i++) {
        const spread = (i - STRAND_COUNT / 2) / STRAND_COUNT // -0.5..0.5
        const isAccent = i % ACCENT_EVERY === ACCENT_EVERY - 1
        ctx.beginPath()
        for (let x = -SAMPLE_STEP; x <= width + SAMPLE_STEP; x += SAMPLE_STEP) {
          const u = x / Math.max(width, 1)
          // Two travelling waves plus a strand-dependent twist make the
          // ribbon fold over itself like fabric.
          const wave =
            Math.sin(u * 5.2 + t + spread * 1.8) * 0.62 +
            Math.sin(u * 2.3 - t * 0.7 + spread * 3.1) * 0.38
          const twist = Math.sin(u * 3.4 + t * 0.5) * spread * 1.6
          const y = mid + (wave + twist) * amplitude + spread * 70
          if (x === -SAMPLE_STEP) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.strokeStyle = isAccent ? accent : ink
        ctx.globalAlpha = isAccent
          ? 0.35
          : 0.05 + (1 - Math.abs(spread) * 2) * 0.11
        ctx.lineWidth = isAccent ? 1.1 : 0.8
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }

    const loop = (time: number) => {
      draw(time)
      frame = visible && !document.hidden ? requestAnimationFrame(loop) : 0
    }

    const play = () => {
      if (reduceMotion.matches) {
        draw(start + 4000)
        return
      }
      if (!frame) frame = requestAnimationFrame(loop)
    }

    readColors()
    resize()
    play()

    const resizeObserver = new ResizeObserver(() => {
      resize()
      if (reduceMotion.matches || !frame) draw(performance.now())
    })
    resizeObserver.observe(canvas)

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) play()
    })
    intersection.observe(canvas)

    // Re-read theme colors when the dark class or preset attributes flip.
    const themeObserver = new MutationObserver(() => {
      readColors()
      if (reduceMotion.matches) draw(start + 4000)
    })
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })
    themeObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ['data-theme-preset'],
    })

    const onVisibility = () => {
      if (!document.hidden) play()
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      intersection.disconnect()
      themeObserver.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden='true'
      className={cn(
        'text-foreground pointer-events-none absolute inset-0 size-full [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]',
        props.className
      )}
    />
  )
}
