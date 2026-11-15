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
import { useId, useMemo } from 'react'

import { cn } from '@/lib/utils'

const WIDTH = 160
const HEIGHT = 36
const PADDING = 3

function buildPaths(values: number[]) {
  const clean = values.map((v) => Math.max(0, Number(v) || 0))
  if (clean.length === 0) return null
  const max = Math.max(...clean)
  const min = Math.min(...clean)
  const range = max - min
  const points = clean.map((value, index) => {
    const x = clean.length === 1 ? WIDTH / 2 : (index / (clean.length - 1)) * WIDTH
    let n = 0
    if (range > 0) n = (value - min) / range
    else if (max > 0) n = 0.5
    return { x, y: HEIGHT - PADDING - n * (HEIGHT - PADDING * 2) }
  })
  const line = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ')
  const first = points[0]
  const last = points.at(-1) ?? first
  return {
    line,
    area: `${line} L ${last.x} ${HEIGHT} L ${first.x} ${HEIGHT} Z`,
    last,
  }
}

type PaperSparklineProps = {
  values?: number[]
  className?: string
}

/**
 * Hand-drawn style trend line: the stroke "inks" itself in on mount
 * (see `.paper-sparkline` in paper.css) and ends in a small clay dot.
 * Inherits its color from `currentColor` (defaults to the primary clay).
 */
export function PaperSparkline(props: PaperSparklineProps) {
  const id = useId().replaceAll(':', '')
  const paths = useMemo(() => buildPaths(props.values ?? []), [props.values])

  if (!paths) return <div className={cn('h-8', props.className)} aria-hidden />

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio='none'
      aria-hidden='true'
      className={cn('paper-sparkline text-primary mt-1 h-8 w-full', props.className)}
    >
      <defs>
        <linearGradient id={`spark-${id}`} x1='0' x2='0' y1='0' y2='1'>
          <stop offset='0%' stopColor='currentColor' stopOpacity='0.2' />
          <stop offset='100%' stopColor='currentColor' stopOpacity='0' />
        </linearGradient>
      </defs>
      <path
        className='paper-sparkline__area'
        d={paths.area}
        fill={`url(#spark-${id})`}
      />
      <path
        className='paper-sparkline__line'
        d={paths.line}
        pathLength={1}
        fill='none'
        stroke='currentColor'
        strokeWidth='1.75'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  )
}
