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
import type { ElementType, ReactNode } from 'react'

import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

type LedgerProps = {
  children: ReactNode
  className?: string
  /** Column count from `lg` up (mobile is always two columns). */
  columns?: 2 | 3 | 4 | 5
}

const COLUMN_CLASSES: Record<NonNullable<LedgerProps['columns']>, string> = {
  2: 'lg:grid-cols-2',
  3: 'lg:grid-cols-3',
  4: 'lg:grid-cols-4',
  5: 'lg:grid-cols-5',
}

/**
 * Ledger row: key figures set like a financial statement — an ink rule on
 * top, hairline dividers between entries, serif numerals. Replaces rows of
 * boxed KPI cards.
 */
export function Ledger(props: LedgerProps) {
  return (
    <div
      data-slot='ledger'
      className={cn(
        'border-t-foreground border-b-border paper-stagger grid grid-cols-2 border-t-2 border-b',
        COLUMN_CLASSES[props.columns ?? 4],
        props.className
      )}
    >
      {props.children}
    </div>
  )
}

export type LedgerTone = 'default' | 'success' | 'warning' | 'destructive'

const TONE_TEXT: Record<LedgerTone, string> = {
  default: '',
  success: 'text-success',
  warning: 'text-warning',
  destructive: 'text-destructive',
}

type LedgerItemProps = {
  label: ReactNode
  value: ReactNode
  icon?: ElementType
  /** Small unit set after the value (万, days, USD…). */
  unit?: ReactNode
  /** Footnote line under the value. */
  foot?: ReactNode
  tone?: LedgerTone
  loading?: boolean
  /** Extra visual under the footnote, e.g. a <PaperSparkline />. */
  children?: ReactNode
  className?: string
}

export function LedgerItem(props: LedgerItemProps) {
  const Icon = props.icon
  return (
    <div
      data-slot='ledger-item'
      className={cn(
        'group/ledger relative flex min-w-0 flex-col gap-1 border-border px-3 py-4 transition-colors duration-300 sm:px-5 sm:py-5',
        'max-lg:odd:border-e max-lg:[&:nth-child(n+3)]:border-t lg:not-last:border-e',
        'hover:bg-card/60',
        props.className
      )}
    >
      <div className='text-muted-foreground flex items-center gap-1.5 text-xs tracking-[0.08em]'>
        {Icon && (
          <Icon
            aria-hidden='true'
            className='size-3.5 shrink-0 transition-transform duration-300 group-hover/ledger:-rotate-6 group-hover/ledger:scale-110 motion-reduce:group-hover/ledger:transform-none'
          />
        )}
        <span className='truncate'>{props.label}</span>
      </div>
      {props.loading ? (
        <Skeleton className='my-1 h-8 w-28' />
      ) : (
        <div
          className={cn(
            'font-heading truncate text-2xl leading-tight font-bold tabular-nums sm:text-[2rem]',
            TONE_TEXT[props.tone ?? 'default']
          )}
        >
          {props.value}
          {props.unit != null && (
            <small className='text-muted-foreground ms-1 text-sm font-normal'>
              {props.unit}
            </small>
          )}
        </div>
      )}
      {props.foot != null && (
        <div className='text-muted-foreground truncate text-xs'>
          {props.foot}
        </div>
      )}
      {props.children}
      <span
        aria-hidden
        className='bg-primary absolute inset-x-5 bottom-0 h-0.5 origin-left scale-x-0 rounded-full transition-transform duration-500 ease-[cubic-bezier(0.2,0.7,0.3,1)] group-hover/ledger:scale-x-100 motion-reduce:transition-none'
      />
    </div>
  )
}
