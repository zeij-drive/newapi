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

import { createFlowingLineGeometry } from './flowing-line-geometry'

/** Radians advanced per millisecond — a slow, breathing drift. */
const SPEED = 0.00018
/** Keep the decorative canvas below the UI refresh rate to reduce CPU work. */
const FRAME_INTERVAL_MS = 1000 / 24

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

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce), (max-width: 767px), (update: slow)'
    )
    let width = 0
    let height = 0
    let ink = '#171717'
    let accent = '#444444'
    let frame: number | null = null
    let visible = true
    let geometry = createFlowingLineGeometry(0, 8)
    let elapsed = 0
    let lastPaintTime: number | null = null

    const readColors = () => {
      const styles = getComputedStyle(canvas)
      ink = styles.color || ink
      accent = styles.getPropertyValue('--primary').trim() || accent
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 1)
      width = rect.width
      height = rect.height
      geometry = createFlowingLineGeometry(width, width >= 1200 ? 12 : 8)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const draw = (elapsedTime: number) => {
      ctx.clearRect(0, 0, width, height)
      const t = elapsedTime * SPEED
      const mid = height * 0.58
      const amplitude = Math.min(height * 0.2, 150)
      const phaseOneSin = Math.sin(t)
      const phaseOneCos = Math.cos(t)
      const phaseTwo = t * 0.7
      const phaseTwoSin = Math.sin(phaseTwo)
      const phaseTwoCos = Math.cos(phaseTwo)
      const twistPhase = t * 0.5
      const twistPhaseSin = Math.sin(twistPhase)
      const twistPhaseCos = Math.cos(twistPhase)
      const { sampleXs, strands, twistSin, twistCos } = geometry

      for (const strand of strands) {
        ctx.beginPath()
        for (let point = 0; point < sampleXs.length; point++) {
          const waveOne =
            strand.waveOneSin[point] * phaseOneCos +
            strand.waveOneCos[point] * phaseOneSin
          const waveTwo =
            strand.waveTwoSin[point] * phaseTwoCos -
            strand.waveTwoCos[point] * phaseTwoSin
          const twist =
            twistSin[point] * twistPhaseCos + twistCos[point] * twistPhaseSin
          const spread = strand.spread
          const x = sampleXs[point]
          const y =
            mid +
            (waveOne * 0.62 + waveTwo * 0.38 + twist * spread * 1.6) *
              amplitude +
            spread * 70
          if (point === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.strokeStyle = strand.isAccent ? accent : ink
        ctx.globalAlpha = strand.isAccent
          ? 0.35
          : 0.05 + (1 - Math.abs(strand.spread) * 2) * 0.11
        ctx.lineWidth = strand.isAccent ? 1.1 : 0.8
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }

    const loop = (time: number) => {
      frame = null
      if (!visible || document.hidden || reduceMotion.matches) {
        lastPaintTime = null
        return
      }

      // Keep scheduling on the browser paint loop so frames stay aligned with
      // rendering, while limiting the decorative canvas to 24 paints per
      // second. A timer drifts against the compositor and causes visible
      // uneven steps when the page is scrolling or the tab is being resumed.
      if (lastPaintTime !== null && time - lastPaintTime < FRAME_INTERVAL_MS) {
        frame = window.requestAnimationFrame(loop)
        return
      }

      // Advance the animation clock only while the canvas is actually being
      // painted. Using wall-clock time here makes the first frame after a
      // tab switch or scroll jump several seconds ahead, which looks like a
      // twitch even though the drawing itself is deterministic.
      if (lastPaintTime !== null) {
        elapsed += Math.min(time - lastPaintTime, 100)
      }
      lastPaintTime = time
      draw(elapsed)
      frame = window.requestAnimationFrame(loop)
    }

    const play = () => {
      if (reduceMotion.matches) {
        draw(4000)
        return
      }
      if (frame === null && visible && !document.hidden) {
        frame = window.requestAnimationFrame(loop)
      }
    }

    const stop = () => {
      if (frame !== null) {
        window.cancelAnimationFrame(frame)
        frame = null
      }
      lastPaintTime = null
    }

    const onMotionPreferenceChange = () => {
      stop()
      if (visible && !document.hidden) play()
    }

    readColors()
    resize()
    play()

    const resizeObserver = new ResizeObserver(() => {
      resize()
      // Resizing a canvas clears its backing store. Paint the current frame
      // immediately instead of leaving a one-frame blank gap while the next
      // animation callback is waiting for the browser.
      draw(elapsed)
    })
    resizeObserver.observe(canvas)

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) {
        play()
      } else {
        stop()
      }
    })
    intersection.observe(canvas)

    // Re-read theme colors when the dark class or preset attributes flip.
    const themeObserver = new MutationObserver(() => {
      readColors()
      if (reduceMotion.matches) draw(4000)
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
      if (document.hidden) {
        stop()
      } else {
        play()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    reduceMotion.addEventListener('change', onMotionPreferenceChange)

    return () => {
      stop()
      resizeObserver.disconnect()
      intersection.disconnect()
      themeObserver.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      reduceMotion.removeEventListener('change', onMotionPreferenceChange)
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
