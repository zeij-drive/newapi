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

import { SpinnerGapIcon as Loader2 } from '@/components/glyph-icons'
import { cn } from '@/lib/utils'

interface LoadingStateProps {
  className?: string
  message?: string
  size?: 'sm' | 'md' | 'lg'
  inline?: boolean
}

const sizeMap = {
  sm: 'size-4',
  md: 'size-6',
  lg: 'size-8',
} as const

export function LoadingState(props: LoadingStateProps) {
  const { t } = useTranslation()
  const iconSize = sizeMap[props.size ?? 'md']

  if (props.inline) {
    return (
      <span
        data-slot='loading-state'
        role='status'
        aria-live='polite'
        aria-label={props.message ?? t('Loading...')}
        className={cn(
          'loading-state inline-flex items-center gap-2',
          props.className
        )}
      >
        <Loader2
          aria-hidden='true'
          className={cn(iconSize, 'loading-state__icon shrink-0')}
        />
        {props.message != null && (
          <span className='loading-state__message text-muted-foreground text-sm'>
            {props.message}
          </span>
        )}
      </span>
    )
  }

  return (
    <div
      data-slot='loading-state'
      role='status'
      aria-live='polite'
      className={cn(
        'loading-state flex min-h-[200px] flex-col items-center justify-center gap-3',
        props.className
      )}
    >
      <div className='loading-state__indicator' aria-hidden='true'>
        <Loader2 className={cn(iconSize, 'loading-state__icon')} />
      </div>
      <p className='loading-state__message text-muted-foreground text-sm'>
        {props.message ?? t('Loading...')}
      </p>
    </div>
  )
}
