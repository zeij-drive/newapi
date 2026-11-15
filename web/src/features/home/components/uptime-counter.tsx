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
import { ClockIcon } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useStatus } from '@/hooks/use-status'
import { toIntlLocale } from '@/i18n/languages'
import { cn } from '@/lib/utils'

const pad = (value: number) => String(value).padStart(2, '0')

function splitDuration(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds))
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  }
}

/**
 * "Service uptime" ticker driven by the backend's process start time
 * (`/api/status` → `start_time`, unix seconds). Renders nothing until the
 * status is available.
 */
export function UptimeCounter(props: { className?: string }) {
  const { t, i18n } = useTranslation()
  const { status } = useStatus()
  const startTime = Number(status?.start_time ?? 0)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!startTime) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [startTime])

  if (!startTime) return null

  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const since = new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(
    new Date(startTime * 1000)
  )
  const { days, hours, minutes, seconds } = splitDuration(
    now / 1000 - startTime
  )

  return (
    <div
      className={cn(
        'text-muted-foreground flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1 text-sm',
        props.className
      )}
    >
      <span className='inline-flex items-center gap-1.5'>
        <ClockIcon className='size-4 self-center' aria-hidden='true' />
        {t('Service uptime')}
      </span>
      <span className='text-foreground inline-flex items-baseline gap-1 tabular-nums'>
        {days > 0 && (
          <>
            <span className='font-heading text-2xl font-bold'>{days}</span>
            <span className='text-muted-foreground text-xs'>
              {t('Uptime days')}
            </span>
          </>
        )}
        <span
          className={cn('font-heading font-bold', days > 0 ? 'text-lg' : 'text-2xl')}
        >
          {days > 0 ? pad(hours) : hours}
        </span>
        <span className='text-muted-foreground text-xs'>{t('Uptime hours')}</span>
        <span className='font-heading text-lg font-bold'>{pad(minutes)}</span>
        <span className='text-muted-foreground text-xs'>
          {t('Uptime minutes')}
        </span>
        <span className='font-heading text-lg font-bold'>{pad(seconds)}</span>
        <span className='text-muted-foreground text-xs'>
          {t('Uptime seconds')}
        </span>
      </span>
      <span className='text-xs'>{t('Since {{date}}', { date: since })}</span>
    </div>
  )
}
