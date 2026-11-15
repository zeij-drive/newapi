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
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { PaperSection } from '@/components/paper'
import { usePaperChartColors } from '@/features/dashboard/hooks/use-paper-chart-colors'
import { toIntlLocale } from '@/i18n/languages'
import { useChartTheme } from '@/lib/use-chart-theme'
import { VCHART_OPTION } from '@/lib/vchart'

import { formatShare, formatTokens } from '../lib/format'
import type { RankingPeriod, VendorRanking, VendorShareSeries } from '../types'
import { VendorLink } from './entity-links'
import { RankNumeral } from './rank-numeral'

// Only used where theme colours cannot be resolved (SSR, tests).
const DEFAULT_AXIS_COLORS = { text: 'gray', grid: 'lightgray' }
const OTHERS_VENDOR = 'Others'
const OTHERS_COLOUR_TOKEN = 'var(--muted-foreground)'

/**
 * Vendor colours for both the share chart and the legend dots. Vendors take
 * the paper categorical palette in the order of the history series, so a
 * vendor keeps its colour across every bar of the chart and its list row;
 * the "Others" bucket is set in muted ink.
 */
function buildVendorColourMap(
  names: string[],
  palette: string[],
  others: string
): Record<string, string> {
  const result: Record<string, string> = {}
  let index = 0
  for (const name of names) {
    if (name === OTHERS_VENDOR || palette.length === 0) {
      result[name] = others
    } else {
      result[name] = palette[index % palette.length]
      index += 1
    }
  }
  return result
}

const MAX_VENDORS_IN_LIST = 12

type MarketShareSectionProps = {
  history: VendorShareSeries
  rows: VendorRanking[]
  period: RankingPeriod
}

/**
 * Combined "Market Share" card: a 100%-stacked bar chart showing each
 * vendor's slice of total token volume, paired below with a two-column
 * vendor list.
 */
export function MarketShareSection(props: MarketShareSectionProps) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const { resolvedTheme, themeReady } = useChartTheme()
  // VChart paints on a canvas, so it needs theme colours resolved to rgb().
  const chartColors = usePaperChartColors()
  const chartTextColor = chartColors.text ?? DEFAULT_AXIS_COLORS.text
  const chartGridColor = chartColors.grid ?? DEFAULT_AXIS_COLORS.grid

  const colourMap = useMemo(
    () =>
      buildVendorColourMap(
        props.history.vendors.map((v) => v.name),
        chartColors.categorical ?? [],
        chartColors.text ?? OTHERS_COLOUR_TOKEN
      ),
    [chartColors, props.history]
  )

  const orderedPoints = useMemo(() => {
    const order = new Map(
      props.history.vendors.map((v, idx) => [v.name, idx] as const)
    )
    return [...props.history.points].sort((a, b) => {
      const tsCmp = a.ts.localeCompare(b.ts)
      if (tsCmp !== 0) return tsCmp
      return (order.get(a.vendor) ?? 999) - (order.get(b.vendor) ?? 999)
    })
  }, [props.history])

  const spec = useMemo(() => {
    if (orderedPoints.length === 0) return null
    return {
      type: 'bar' as const,
      data: [{ id: 'vendor-share', values: orderedPoints }],
      xField: 'label',
      yField: 'share',
      seriesField: 'vendor',
      stack: true,
      paddingInner: 0.12,
      legends: { visible: false },
      color: { specified: colourMap },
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
          min: 0,
          max: 1,
          label: {
            formatMethod: (val: number | string) =>
              `${Math.round(Number(val) * 100)}%`,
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
                String(datum?.vendor ?? ''),
              value: (datum: Record<string, unknown>) =>
                `${(Number(datum?.share) * 100).toFixed(1)}% · ${formatTokens(Number(datum?.tokens) || 0, locale)}`,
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
                String(datum?.vendor ?? ''),
              value: (datum: Record<string, unknown>) =>
                Number(datum?.share) || 0,
            },
          ],
          updateContent: (
            array: Array<{ key: string; value: string | number }>
          ) => {
            return array
              .filter((item) => Number(item.value) > 0.001)
              .sort((a, b) => Number(b.value) - Number(a.value))
              .map((item) => ({
                key: item.key,
                value: `${(Number(item.value) * 100).toFixed(1)}%`,
              }))
          },
        },
      },
      animationAppear: { duration: 500 },
    }
  }, [chartGridColor, chartTextColor, colourMap, orderedPoints, locale])

  const visible = props.rows.slice(0, MAX_VENDORS_IN_LIST)
  const half = Math.ceil(visible.length / 2)
  const left = visible.slice(0, half)
  const right = visible.slice(half)

  return (
    <PaperSection title={t('Market Share')}>
      <div className='h-60 sm:h-72'>
        {themeReady && spec ? (
          <VChart
            key={`vendor-share-${resolvedTheme}-${props.period}`}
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
        <h4 className='text-primary mb-1 text-[11px] font-medium tracking-[0.22em] uppercase'>
          {t('By model author')}
        </h4>
        {visible.length === 0 ? (
          <div className='text-muted-foreground/80 border-t py-8 text-center text-sm'>
            {t('No vendor data available')}
          </div>
        ) : (
          <div className='border-foreground grid grid-cols-1 gap-x-8 border-t-2 md:grid-cols-2'>
            <VendorList rows={left} colourMap={colourMap} />
            {right.length > 0 && (
              <VendorList rows={right} colourMap={colourMap} />
            )}
          </div>
        )}
      </div>
    </PaperSection>
  )
}

function VendorList(props: {
  rows: VendorRanking[]
  colourMap: Record<string, string>
}) {
  const { i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  return (
    <ul className='divide-border divide-y'>
      {props.rows.map((vendor) => (
        <li key={vendor.vendor} className='flex items-center gap-3 py-2.5'>
          <span className='flex w-8 shrink-0 justify-end'>
            <RankNumeral rank={vendor.rank} />
          </span>
          <span
            aria-hidden
            className='size-2.5 shrink-0 rounded-full'
            style={{
              backgroundColor:
                props.colourMap[vendor.vendor] ?? OTHERS_COLOUR_TOKEN,
            }}
          />
          <VendorLink
            vendor={vendor.vendor}
            className='text-foreground min-w-0 flex-1 truncate text-sm font-medium'
          >
            {vendor.vendor}
          </VendorLink>
          <div className='shrink-0 text-right'>
            <div className='font-heading text-foreground text-base font-bold tabular-nums'>
              {formatTokens(vendor.total_tokens, locale)}
            </div>
            <div className='text-muted-foreground/80 font-mono text-[11px] tabular-nums'>
              {formatShare(vendor.share)}
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}
