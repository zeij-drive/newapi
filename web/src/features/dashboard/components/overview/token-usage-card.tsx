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
import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ErrorState } from '@/components/error-state'
import { PaperSection } from '@/components/paper'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { getUserQuotaDates } from '@/features/dashboard/api'
import { TIME_RANGE_PRESETS } from '@/features/dashboard/constants'
import { toIntlLocale } from '@/i18n/languages'
import { formatCompactNumber } from '@/lib/format'
import { requireServerSuccess } from '@/lib/server-error-message'
import { dateToUnixTimestamp, getNormalizedDateRange } from '@/lib/time'

export function TokenUsageCard() {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const [rangeDays, setRangeDays] = useState<number>(TIME_RANGE_PRESETS[0].days)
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
  const totalTokens = useMemo(
    () =>
      (tokenUsageQuery.data?.data ?? []).reduce(
        (total, item) => total + (Number(item.token_used) || 0),
        0
      ),
    [tokenUsageQuery.data?.data]
  )

  return (
    <PaperSection
      title={t('Total Tokens')}
      actions={
        <Tabs
          value={String(rangeDays)}
          onValueChange={(value) => setRangeDays(Number(value))}
        >
          <TabsList
            aria-label={t('Period')}
            className='max-w-full overflow-x-auto'
          >
            {TIME_RANGE_PRESETS.map((preset) => (
              <TabsTrigger
                key={preset.days}
                value={String(preset.days)}
                className='px-2.5 text-xs'
              >
                {t(preset.label)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      }
    >
      {tokenUsageQuery.isPending && (
        <Skeleton className='h-10 w-40' />
      )}
      {tokenUsageQuery.isError && (
        <ErrorState
          onRetry={() => void tokenUsageQuery.refetch()}
          className='min-h-32'
        />
      )}
      {tokenUsageQuery.isSuccess && (
        <p className='font-heading text-3xl font-semibold tabular-nums sm:text-4xl'>
          {formatCompactNumber(totalTokens, locale)}{' '}
          <span className='text-muted-foreground font-sans text-sm font-normal'>
            {t('Tokens')}
          </span>
        </p>
      )}
    </PaperSection>
  )
}
