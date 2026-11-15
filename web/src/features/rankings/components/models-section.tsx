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
import { VChart } from '@visactor/react-vchart'
import { TrophyIcon as Trophy } from '@phosphor-icons/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { PaperSection } from '@/components/paper'
import { usePaperChartColors } from '@/features/dashboard/hooks/use-paper-chart-colors'
import { toIntlLocale } from '@/i18n/languages'
import { useChartTheme } from '@/lib/use-chart-theme'
import { VCHART_OPTION } from '@/lib/vchart'

import { formatTokens } from '../lib/format'
import type { ModelHistorySeries, ModelRanking, RankingPeriod } from '../types'
import { ModelLeaderboard } from './model-leaderboard'

const TOOLTIP_MAX_ROWS = 10

// Only used where theme colours cannot be resolved (SSR, tests).
const DEFAULT_AXIS_COLORS = { text: 'gray', grid: 'lightgray' }

type ModelsSectionProps = {
  history: ModelHistorySeries
  rows: ModelRanking[]
  period: RankingPeriod
}

/**
 * Combined "Top Models" card: a stacked bar chart showing token usage by
 * model over time, paired below with a two-column LLM Leaderboard. The
 * chart anchors the eye while the leaderboard provides the detailed key.
 */
export function ModelsSection(props: ModelsSectionProps) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const { resolvedTheme, themeReady } = useChartTheme()
  // VChart paints on a canvas, so it needs theme colours resolved to rgb().
  const chartColors = usePaperChartColors()
  const chartTextColor = chartColors.text ?? DEFAULT_AXIS_COLORS.text
  const chartGridColor = chartColors.grid ?? DEFAULT_AXIS_COLORS.grid

  // Order points so the largest model appears at the bottom of every stack.
  const orderedPoints = useMemo(() => {
    const order = new Map(
      props.history.models.map((m, idx) => [m.name, idx] as const)
    )
    return [...props.history.points].sort((a, b) => {
      const tsCmp = a.ts.localeCompare(b.ts)
      if (tsCmp !== 0) return tsCmp
      return (order.get(a.model) ?? 999) - (order.get(b.model) ?? 999)
    })
  }, [props.history])

  const spec = useMemo(() => {
    if (orderedPoints.length === 0) return null
    return {
      type: 'bar' as const,
      data: [{ id: 'models-history', values: orderedPoints }],
      xField: 'label',
      yField: 'tokens',
      seriesField: 'model',
      stack: true,
      legends: { visible: false },
      ...(chartColors.categorical
        ? { color: { type: 'ordinal', range: chartColors.categorical } }
        : {}),
      axes: [
        {
          orient: 'bottom',
          label: {
            style: { fill: chartTextColor, fontSize: 10 },
            autoHide: true,
            autoLimit: true,
          },
          tick: { visible: false },
        },
        {
          orient: 'left',
          label: {
            formatMethod: (val: number | string) =>
              formatTokens(Number(val), locale),
            style: { fill: chartTextColor, fontSize: 10 },
          },
          grid: {
            visible: true,
            style: { lineDash: [3, 3], stroke: chartGridColor },
          },
        },
      ],
      tooltip: {
        mark: {
          content: [
            {
              key: (datum: Record<string, unknown>) =>
                String(datum?.model ?? ''),
              value: (datum: Record<string, unknown>) =>
                formatTokens(Number(datum?.tokens) || 0, locale),
            },
          ],
        },
        dimension: {
          title: {
            value: (datum: Record<string, unknown>) =>
              String(datum?.label ?? ''),
          },
          content: [
            {
              key: (datum: Record<string, unknown>) =>
                String(datum?.model ?? ''),
              value: (datum: Record<string, unknown>) =>
                Number(datum?.tokens) || 0,
            },
          ],
          updateContent: (
            array: Array<{ key: string; value: string | number }>
          ) => {
            array.sort((a, b) => Number(b.value) - Number(a.value))
            const sum = array.reduce((s, x) => s + (Number(x.value) || 0), 0)
            const visible = array.slice(0, TOOLTIP_MAX_ROWS)
            const overflow = array.slice(TOOLTIP_MAX_ROWS)
            const result = visible.map((item) => ({
              key: item.key,
              value: formatTokens(Number(item.value) || 0, locale),
            }))
            if (overflow.length > 0) {
              const otherSum = overflow.reduce(
                (s, item) => s + (Number(item.value) || 0),
                0
              )
              result.push({
                key: t('+{{count}} more', { count: overflow.length }),
                value: formatTokens(otherSum, locale),
              })
            }
            result.unshift({
              key: t('Total:'),
              value: formatTokens(sum, locale),
            })
            return result
          },
        },
      },
      animationAppear: { duration: 500 },
    }
  }, [
    chartColors.categorical,
    chartGridColor,
    chartTextColor,
    orderedPoints,
    t,
    locale,
  ])

  return (
    <PaperSection title={t('Top Models')}>
      <div className='h-60 sm:h-72'>
        {themeReady && spec ? (
          <VChart
            key={`models-history-${resolvedTheme}-${props.period}`}
            spec={{
              ...spec,
              theme: resolvedTheme === 'dark' ? 'dark' : 'light',
              background: 'transparent',
            }}
            option={VCHART_OPTION}
          />
        ) : (
          <div className='text-muted-foreground/80 flex h-full items-center justify-center text-xs'>
            {t('No history data available')}
          </div>
        )}
      </div>

      <div className='mt-6'>
        <h4 className='text-primary mb-1 inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.22em] uppercase'>
          <Trophy className='size-3.5' aria-hidden='true' />
          {t('LLM Leaderboard')}
        </h4>
        {props.rows.length === 0 ? (
          <div className='text-muted-foreground/80 border-t py-8 text-center text-sm'>
            {t('No models match the selected filters')}
          </div>
        ) : (
          <div className='border-foreground border-t-2'>
            <ModelLeaderboard rows={props.rows} />
          </div>
        )}
      </div>
    </PaperSection>
  )
}
