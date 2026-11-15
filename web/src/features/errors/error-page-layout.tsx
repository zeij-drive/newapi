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

type ErrorPageLayoutProps = {
  /** Status numeral (404, 500…); omitted in minimal variants. */
  code?: ReactNode
  title: ReactNode
  description?: ReactNode
  /** Small footnote under the description. */
  note?: ReactNode
  actions?: ReactNode
  className?: string
}

/**
 * Editorial error page: an oversized serif italic numeral, a short serif
 * headline, a hairline rule and the recovery actions.
 */
export function ErrorPageLayout(props: ErrorPageLayoutProps) {
  return (
    <div className={cn('h-svh w-full', props.className)}>
      <div className='paper-stagger m-auto flex h-full w-full max-w-xl flex-col items-center justify-center px-6 text-center'>
        {props.code != null && (
          <h1 className='font-heading text-primary text-[7rem] leading-none font-bold tracking-tight italic tabular-nums sm:text-[9rem]'>
            {props.code}
          </h1>
        )}
        <div className='flex w-full flex-col items-center'>
          <hr
            aria-hidden='true'
            className={cn(
              'border-border w-full max-w-xs',
              props.code != null ? 'my-6' : 'mb-6'
            )}
          />
          <h2 className='font-heading text-2xl font-bold tracking-tight text-balance'>
            {props.title}
          </h2>
          {props.description != null && (
            <p className='text-muted-foreground mt-3 leading-relaxed'>
              {props.description}
            </p>
          )}
          {props.note != null && (
            <p className='text-muted-foreground mt-2 text-sm'>{props.note}</p>
          )}
        </div>
        {props.actions != null && (
          <div className='mt-8 flex flex-wrap justify-center gap-3'>
            {props.actions}
          </div>
        )}
      </div>
    </div>
  )
}
