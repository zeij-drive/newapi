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
// ----------------------------------------------------------------------------
// Theme token → concrete colour resolution for canvas charts
// ----------------------------------------------------------------------------
//
// VChart paints on a canvas and parses colours itself, so it understands
// neither `var(--chart-1)` nor the oklch() values our design tokens use.
// These helpers let the browser resolve a CSS colour expression against the
// active theme (light/dark class on <html>, preset attribute on <body>) and
// read the result back as an sRGB `rgb()` / `rgba()` string.
//
// Outside a real browser (SSR, jsdom tests) nothing is resolved and callers
// fall back to their own defaults.

const cache = new Map<string, string | null>()
let probeContext: CanvasRenderingContext2D | null | undefined

function canResolve(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false
  }
  if (!document.body) return false
  // jsdom has no canvas implementation and would log "not implemented".
  return !/jsdom/i.test(window.navigator?.userAgent ?? '')
}

function getProbeContext(): CanvasRenderingContext2D | null {
  if (probeContext !== undefined) return probeContext
  const canvas = document.createElement('canvas')
  canvas.width = 1
  canvas.height = 1
  probeContext = canvas.getContext('2d', { willReadFrequently: true })
  return probeContext
}

function themeCacheKey(): string {
  const root = document.documentElement
  const preset = document.body.getAttribute('data-theme-preset') ?? ''
  return `${root.className}|${preset}`
}

function toRgbString(r: number, g: number, b: number, a: number): string {
  if (a >= 255) return `rgb(${r}, ${g}, ${b})`
  return `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`
}

/**
 * Resolve any CSS colour expression (`var(--chart-1)`,
 * `color-mix(in oklch, var(--foreground) 40%, transparent)`, …) to an
 * `rgb()`/`rgba()` string for the current theme. Returns `null` when the
 * environment cannot resolve colours.
 */
export function resolveThemeColor(expression: string): string | null {
  if (!canResolve()) return null
  const key = `${themeCacheKey()}|${expression}`
  const cached = cache.get(key)
  if (cached !== undefined) return cached

  const probe = document.createElement('span')
  probe.style.display = 'none'
  probe.style.color = expression
  document.body.appendChild(probe)
  const computed = probe.style.color ? getComputedStyle(probe).color : ''
  probe.remove()

  const context = computed ? getProbeContext() : null
  let resolved: string | null = null
  if (context) {
    context.clearRect(0, 0, 1, 1)
    context.fillStyle = computed
    context.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data
    resolved = toRgbString(r, g, b, a)
  }
  cache.set(key, resolved)
  return resolved
}

/** {@link resolveThemeColor} with a fallback for non-browser environments. */
export function themeColor(expression: string, fallback: string): string {
  return resolveThemeColor(expression) ?? fallback
}

/**
 * Categorical slots in fixed order. The order (clay, slate, ochre, plum,
 * olive) keeps neighbouring hues apart for colour-vision deficiencies; the
 * second five are the same hues pulled toward the ink colour so they stay
 * distinct from the first pass in both light and dark themes.
 */
const CATEGORICAL_TOKENS = [
  'var(--chart-1)',
  'var(--chart-4)',
  'var(--chart-3)',
  'var(--chart-5)',
  'var(--chart-2)',
  'color-mix(in oklch, var(--chart-1) 62%, var(--foreground))',
  'color-mix(in oklch, var(--chart-4) 62%, var(--foreground))',
  'color-mix(in oklch, var(--chart-3) 62%, var(--foreground))',
  'color-mix(in oklch, var(--chart-5) 62%, var(--foreground))',
  'color-mix(in oklch, var(--chart-2) 62%, var(--foreground))',
] as const

/**
 * The paper categorical palette resolved for the active theme, or `null`
 * when colours cannot be resolved (callers keep their previous defaults).
 */
export function getPaperCategoricalColors(): string[] | null {
  const colors: string[] = []
  for (const token of CATEGORICAL_TOKENS) {
    const color = resolveThemeColor(token)
    if (!color) return null
    colors.push(color)
  }
  return colors
}

/** Apply an alpha to a resolved `rgb()` colour; other formats pass through. */
export function withAlpha(color: string, alpha: number): string {
  const rgb = /^rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\)$/i.exec(color.trim())
  if (!rgb) return color
  return `rgba(${rgb[1]}, ${rgb[2]}, ${rgb[3]}, ${alpha})`
}

/**
 * Everything a chart spec needs from the theme, resolved in one go. Fields
 * are `null` when colours cannot be resolved (SSR, tests); spec builders keep
 * their own defaults then.
 */
export type PaperChartColors = {
  /** Categorical series palette (see {@link getPaperCategoricalColors}). */
  categorical: string[] | null
  /** Secondary ink for axis and node labels. */
  text: string | null
  /** Hairline rule colour for grid lines. */
  grid: string | null
  /** Primary ink for emphasis strokes. */
  ink: string | null
}

export function getPaperChartColors(): PaperChartColors {
  return {
    categorical: getPaperCategoricalColors(),
    text: resolveThemeColor('var(--muted-foreground)'),
    grid: resolveThemeColor('var(--border)'),
    ink: resolveThemeColor('var(--foreground)'),
  }
}
