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
/* Lucian UX/UI Prompt #047 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#047 */
import { useQuery } from '@tanstack/react-query'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ErrorState } from '@/components/error-state'
import { PaperSection } from '@/components/paper'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { getUserQuotaDates } from '@/features/dashboard/api'
import { TIME_RANGE_PRESETS } from '@/features/dashboard/constants'
import type { QuotaDataItem } from '@/features/dashboard/types'
import { toIntlLocale } from '@/i18n/languages'
import { formatCompactNumber } from '@/lib/format'
import { requireServerSuccess } from '@/lib/server-error-message'
import { dateToUnixTimestamp, getNormalizedDateRange } from '@/lib/time'

import './token-usage-card.css'

const CHART_WIDTH = 350
const CHART_HEIGHT = 150
const CHART_POINTS = 14
const CHART_TOP = 12
const CHART_BOTTOM = 140
const EMPTY_USAGE_DATA: QuotaDataItem[] = []

interface ChartPoint {
  x: number
  y: number
}

interface ChartPaths {
  line: string
  area: string
  last: ChartPoint
}

function aggregateTokenUsage(data: QuotaDataItem[]): number[] {
  const buckets = new Map<number, number>()
  data.forEach((item, index) => {
    const timestamp = Number(item.created_at)
    const key = Number.isFinite(timestamp) ? timestamp : index
    buckets.set(key, (buckets.get(key) ?? 0) + (Number(item.token_used) || 0))
  })
  return [...buckets.entries()]
    .sort(([left], [right]) => left - right)
    .map(([, value]) => Math.max(0, value))
}

function interpolate(values: number[], count: number): number[] {
  if (values.length === 0) return []
  if (values.length === 1) return Array.from({ length: count }, () => values[0])
  return Array.from({ length: count }, (_, index) => {
    const position = (index / (count - 1)) * (values.length - 1)
    const lower = Math.floor(position)
    const upper = Math.min(values.length - 1, lower + 1)
    const fraction = position - lower
    return values[lower] + (values[upper] - values[lower]) * fraction
  })
}

function buildChartPaths(values: number[]): ChartPaths | null {
  if (values.length === 0) return null
  const points = interpolate(values, CHART_POINTS)
  const max = Math.max(...points)
  const min = Math.min(...points)
  const range = max - min
  const coordinates = points.map((value, index) => {
    const x = (index / (points.length - 1)) * CHART_WIDTH
    let normalized = 0
    if (range > 0) {
      normalized = (value - min) / range
    } else if (max > 0) {
      normalized = 0.5
    }
    return { x, y: CHART_BOTTOM - normalized * (CHART_BOTTOM - CHART_TOP) }
  })
  const first = coordinates[0]
  const last = coordinates.at(-1) ?? first
  let line = `M${first.x.toFixed(1)},${first.y.toFixed(1)}`
  for (let index = 0; index < coordinates.length - 1; index += 1) {
    const previous = coordinates[index - 1] ?? coordinates[index]
    const current = coordinates[index]
    const next = coordinates[index + 1]
    const afterNext = coordinates[index + 2] ?? next
    line += `C${(current.x + (next.x - previous.x) / 6).toFixed(1)},${(current.y + (next.y - previous.y) / 6).toFixed(1)} ${(next.x - (afterNext.x - current.x) / 6).toFixed(1)},${(next.y - (afterNext.y - current.y) / 6).toFixed(1)} ${next.x.toFixed(1)},${next.y.toFixed(1)}`
  }
  return {
    line,
    area: `${line}L${CHART_WIDTH},${CHART_HEIGHT}L0,${CHART_HEIGHT}Z`,
    last,
  }
}

function animateNumber(
  from: number,
  to: number,
  onUpdate: (value: number) => void,
  reduced: boolean
) {
  if (reduced || from === to) {
    onUpdate(to)
    return () => undefined
  }
  let frame = 0
  let started = 0
  const step = (now: number) => {
    if (!started) started = now
    const progress = Math.min(1, (now - started) / 750)
    const eased = 1 - (1 - progress) ** 4
    onUpdate(from + (to - from) * eased)
    if (progress < 1) frame = window.requestAnimationFrame(step)
  }
  frame = window.requestAnimationFrame(step)
  return () => window.cancelAnimationFrame(frame)
}

export function TokenUsageCard() {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const reducedMotion = useReducedMotion() ?? false
  const gradientId = `u047-fill-${useId().replaceAll(':', '')}`
  const [rangeDays, setRangeDays] = useState<number>(TIME_RANGE_PRESETS[0].days)
  const [displayedTokens, setDisplayedTokens] = useState(0)
  const displayedTokensRef = useRef(0)
  const range = useMemo(
    () => getNormalizedDateRange(rangeDays - 1),
    [rangeDays]
  )
  const startTimestamp = dateToUnixTimestamp(range.start)
  const endTimestamp = dateToUnixTimestamp(range.end)
  const tokenUsageQuery = useQuery({
    queryKey: [
      'dashboard',
      'overview',
      'token-usage',
      startTimestamp,
      endTimestamp,
    ],
    queryFn: async () =>
      requireServerSuccess(
        await getUserQuotaDates({
          start_timestamp: startTimestamp,
          end_timestamp: endTimestamp,
          default_time: rangeDays === 1 ? 'hour' : 'day',
        })
      ),
    staleTime: 60_000,
  })
  const usageData = tokenUsageQuery.data?.data
  const totalTokens = useMemo(
    () =>
      (usageData ?? EMPTY_USAGE_DATA).reduce(
        (total, item) => total + (Number(item.token_used) || 0),
        0
      ),
    [usageData]
  )
  const trendValues = useMemo(
    () => aggregateTokenUsage(usageData ?? EMPTY_USAGE_DATA),
    [usageData]
  )
  const chartPaths = useMemo(() => buildChartPaths(trendValues), [trendValues])
  const activePreset =
    TIME_RANGE_PRESETS.find((preset) => preset.days === rangeDays) ??
    TIME_RANGE_PRESETS[0]

  useEffect(() => {
    const from = displayedTokensRef.current
    displayedTokensRef.current = totalTokens
    return animateNumber(
      from,
      totalTokens,
      (value) => setDisplayedTokens(value),
      reducedMotion
    )
  }, [reducedMotion, totalTokens])

  return (
    <PaperSection title={t('Total Tokens')}>
      <div className='u047'>
        <Tabs
          value={String(rangeDays)}
          onValueChange={(value) => setRangeDays(Number(value))}
        >
          <TabsList
            variant='pill'
            aria-label={t('Period')}
            className='u047-seg max-w-full overflow-x-auto'
          >
            {TIME_RANGE_PRESETS.map((preset) => (
              <TabsTrigger key={preset.days} value={String(preset.days)}>
                {t(preset.label)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className='u047-lab'>
          {t('Tokens')} · {t(activePreset.label)}
        </div>
        {tokenUsageQuery.isPending && (
          <div className='u047-row' aria-live='polite'>
            <Skeleton className='h-10 w-28' />
          </div>
        )}
        {tokenUsageQuery.isError && (
          <ErrorState
            onRetry={() => void tokenUsageQuery.refetch()}
            className='min-h-24 border-0 p-0'
          />
        )}
        {tokenUsageQuery.isSuccess && (
          <>
            <div className='u047-row' aria-live='polite'>
              <span className='u047-num'>
                {formatCompactNumber(displayedTokens, locale)}
              </span>
              <span className='u047-unit'>{t('Tokens')}</span>
            </div>
            <div className='u047-chart' aria-hidden='true'>
              {chartPaths ? (
                <svg
                  viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
                  preserveAspectRatio='xMidYMax meet'
                >
                  <defs>
                    <linearGradient id={gradientId} x1='0' y1='0' x2='0' y2='1'>
                      <stop
                        offset='0'
                        stopColor='var(--ux-accent, var(--primary))'
                        stopOpacity='0.28'
                      />
                      <stop
                        offset='1'
                        stopColor='var(--ux-accent, var(--primary))'
                        stopOpacity='0'
                      />
                    </linearGradient>
                  </defs>
                  <g className='u047-grid'>
                    <line x1='0' x2={CHART_WIDTH} y1='40' y2='40' />
                    <line x1='0' x2={CHART_WIDTH} y1='85' y2='85' />
                  </g>
                  <motion.path
                    className='u047-area'
                    d={chartPaths.area}
                    style={{ fill: `url(#${gradientId})` }}
                    animate={{ d: chartPaths.area }}
                    transition={{
                      duration: reducedMotion ? 0 : 0.75,
                      ease: [0.2, 0.7, 0.3, 1],
                    }}
                  />
                  <motion.path
                    className='u047-line'
                    d={chartPaths.line}
                    animate={{ d: chartPaths.line }}
                    transition={{
                      duration: reducedMotion ? 0 : 0.75,
                      ease: [0.2, 0.7, 0.3, 1],
                    }}
                  />
                  <circle
                    className='u047-halo'
                    cx={chartPaths.last.x}
                    cy={chartPaths.last.y}
                    r='9'
                  />
                  <circle
                    className='u047-dot'
                    cx={chartPaths.last.x}
                    cy={chartPaths.last.y}
                    r='5.5'
                  />
                </svg>
              ) : (
                <div className='u047-empty'>{t('No data')}</div>
              )}
            </div>
          </>
        )}
      </div>
    </PaperSection>
  )
}
