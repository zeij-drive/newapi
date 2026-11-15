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
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

type PaperSectionProps = {
  title: ReactNode
  /** Small muted note next to the title (unit, scope, count…). */
  description?: ReactNode
  /** Right-aligned controls in the heading row. */
  actions?: ReactNode
  /** Optional small-caps kicker above the title. */
  eyebrow?: ReactNode
  children: ReactNode
  className?: string
  contentClassName?: string
  id?: string
}

/**
 * Editorial content block: a serif heading ruled off from its content,
 * instead of a boxed card. Use for page sections that read as one story
 * (charts, rankings, lists); keep `<Card>` for self-contained widgets.
 */
export function PaperSection(props: PaperSectionProps) {
  return (
    <section
      id={props.id}
      data-slot='paper-section'
      className={cn('flex min-w-0 flex-col', props.className)}
    >
      <header className='border-border mb-3 flex flex-wrap items-end gap-x-3 gap-y-2 border-b pb-2.5'>
        <div className='min-w-0'>
          {props.eyebrow != null && (
            <p className='text-primary mb-0.5 text-[11px] font-medium tracking-[0.22em] uppercase'>
              {props.eyebrow}
            </p>
          )}
          <h3 className='font-heading truncate text-lg font-bold tracking-tight'>
            {props.title}
          </h3>
        </div>
        {props.description != null && (
          <span className='text-muted-foreground pb-0.5 text-xs'>
            {props.description}
          </span>
        )}
        {props.actions != null && (
          <div className='ms-auto flex flex-wrap items-center gap-2'>
            {props.actions}
          </div>
        )}
      </header>
      <div className={cn('min-w-0', props.contentClassName)}>
        {props.children}
      </div>
    </section>
  )
}
