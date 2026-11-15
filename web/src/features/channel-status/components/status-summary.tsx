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
import { useTranslation } from 'react-i18next'

import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { LoadingState } from '@/components/loading-state'
import { PaperSection } from '@/components/paper'
import { StatusBadge } from '@/components/status-badge'
import { toIntlLocale } from '@/i18n/languages'
import { formatNumber, formatTimestampToDate } from '@/lib/format'
import { getServerErrorMessage } from '@/lib/server-error-message'

import type { ChannelStatus, ChannelStatusSummary } from '../api'

export function ChannelHealthBadge(props: { status: ChannelStatus }) {
  const { t } = useTranslation()
  let label = t('Not checked')
  let variant: 'success' | 'warning' | 'danger' | 'neutral' = 'neutral'
  if (props.status === 'operational') {
    label = t('Operational')
    variant = 'success'
  } else if (props.status === 'degraded') {
    label = t('Degraded')
    variant = 'warning'
  } else if (props.status === 'outage') {
    label = t('Outage')
    variant = 'danger'
  }
  return (
    <StatusBadge label={label} variant={variant} copyable={false} showDot />
  )
}

export function StatusSummary(props: {
  summary?: ChannelStatusSummary
  isLoading: boolean
  error: unknown
  onRetry: () => void
}) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  if (props.isLoading) return <LoadingState />
  if (props.error) {
    return (
      <ErrorState
        description={getServerErrorMessage(props.error)}
        onRetry={props.onRetry}
      />
    )
  }
  if (!props.summary?.groups.length) {
    return (
      <EmptyState
        title={t('No probes configured')}
        description={t('Add a probe to monitor a channel automatically.')}
      />
    )
  }

  return (
    <div role='region' aria-label={t('Group status')}>
      <PaperSection title={t('Group status')}>
        <ul className='paper-stagger grid gap-x-8 gap-y-6 pt-1 sm:grid-cols-2 xl:grid-cols-3'>
          {props.summary.groups.map((group) => (
            <li
              key={group.group}
              className='border-t-foreground min-w-0 border-t-2 pt-3'
            >
              <div className='flex flex-wrap items-start justify-between gap-2'>
                <h4 className='font-heading min-w-0 text-base leading-snug font-bold break-words'>
                  {group.group || t('Default')}
                </h4>
                <ChannelHealthBadge status={group.status} />
              </div>
              <dl className='divide-border mt-3 divide-y border-t text-sm'>
                <div className='flex justify-between gap-3 py-2'>
                  <dt className='text-muted-foreground'>
                    {t('Available channels')}
                  </dt>
                  <dd className='font-heading font-semibold tabular-nums'>
                    {formatNumber(group.available_channels, locale)} /{' '}
                    {formatNumber(group.total_channels, locale)}
                  </dd>
                </div>
                <div className='flex justify-between gap-3 py-2'>
                  <dt className='text-muted-foreground'>
                    {t('Response time')}
                  </dt>
                  <dd className='font-heading font-semibold tabular-nums'>
                    {group.response_time_ms == null
                      ? '-'
                      : `${formatNumber(group.response_time_ms, locale)} ms`}
                  </dd>
                </div>
                <div className='flex flex-wrap justify-between gap-2 py-2'>
                  <dt className='text-muted-foreground'>{t('Last checked')}</dt>
                  <dd className='tabular-nums'>
                    {formatTimestampToDate(group.last_checked_at ?? undefined)}
                  </dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      </PaperSection>
    </div>
  )
}
