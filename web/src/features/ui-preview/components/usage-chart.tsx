import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import type { UsagePoint, UsageRange } from '../lib/data'

type UsageChartProps = {
  points: UsagePoint[]
  range: UsageRange
}

export function UsageChart(props: UsageChartProps) {
  const { t } = useTranslation()
  const coordinates = useMemo(() => {
    const maxValue = props.range === '7d' ? 6000 : 20000

    return props.points.map((point, index) => ({
      label: point.label,
      x: 58 + (index * 680) / Math.max(props.points.length - 1, 1),
      y: 190 - (point.value / maxValue) * 154,
    }))
  }, [props.points, props.range])
  const linePoints = coordinates
    .map((point) => `${point.x},${point.y}`)
    .join(' ')
  const yTicks =
    props.range === '7d'
      ? [6000, 4000, 2000, 0]
      : [20000, 15000, 10000, 5000, 0]
  const yTickPositions =
    props.range === '7d' ? [36, 87, 138, 190] : [36, 74.5, 113, 151.5, 190]

  return (
    <figure className='min-w-0'>
      <svg
        aria-label={t('Requests over the last {{count}} days', {
          count: props.range === '7d' ? 7 : 30,
        })}
        className='ui-preview-chart block h-52 w-full overflow-visible'
        role='img'
        viewBox='0 0 760 230'
        preserveAspectRatio='none'
      >
        {yTickPositions.map((y, index) => (
          <g key={y}>
            <line
              x1='54'
              x2='748'
              y1={y}
              y2={y}
              className='stroke-border'
              strokeWidth='1'
            />
            <text
              x='48'
              y={y + 4}
              className='fill-muted-foreground text-[11px]'
              textAnchor='end'
            >
              {yTicks[index] === 0 ? '0' : `${yTicks[index] / 1000}k`}
            </text>
          </g>
        ))}
        <polyline
          points={linePoints}
          className='stroke-blue-600 dark:stroke-blue-400'
          fill='none'
          strokeLinecap='round'
          strokeLinejoin='round'
          strokeWidth='2.5'
          vectorEffect='non-scaling-stroke'
        />
        {coordinates.map((point) => (
          <text
            key={point.label}
            x={point.x}
            y='218'
            className='fill-muted-foreground text-[11px]'
            textAnchor='middle'
          >
            {point.label}
          </text>
        ))}
      </svg>
    </figure>
  )
}
