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
import {
  cloneElement,
  type ElementType,
  type ReactElement,
  type ReactNode,
} from 'react'

import { ArrowRightIcon } from '@/components/glyph-icons'
import { cn } from '@/lib/utils'

export function PaperList(props: { children: ReactNode; className?: string }) {
  return (
    <ul
      data-slot='paper-list'
      className={cn('divide-border divide-y', props.className)}
    >
      {props.children}
    </ul>
  )
}

type PaperListItemProps = {
  title: ReactNode
  description?: ReactNode
  icon?: ElementType
  /** Leading marker instead of an icon (e.g. a numeral). */
  leading?: ReactNode
  /** Trailing content; defaults to an arrow when `render` makes it a link. */
  trailing?: ReactNode
  /** Element to render the row as, e.g. `<Link to='/keys' />`. */
  render?: ReactElement<{ className?: string; children?: ReactNode }>
  className?: string
}

/**
 * Hairline-ruled list row. As a link it gets a paper wash on hover and the
 * trailing arrow slides forward.
 */
export function PaperListItem(props: PaperListItemProps) {
  const Icon = props.icon
  const interactive = Boolean(props.render)
  const body = (
    <>
      {props.leading ??
        (Icon && (
          <span className='bg-muted text-foreground/80 group-hover/row:bg-accent group-hover/row:text-primary flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors duration-300'>
            <Icon className='size-[18px]' aria-hidden='true' />
          </span>
        ))}
      <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
        <span className='truncate text-sm font-medium'>{props.title}</span>
        {props.description != null && (
          <span className='text-muted-foreground line-clamp-2 text-xs leading-relaxed'>
            {props.description}
          </span>
        )}
      </span>
      {props.trailing ??
        (interactive && (
          <ArrowRightIcon
            aria-hidden='true'
            className='text-muted-foreground group-hover/row:text-primary size-4 shrink-0 transition-[translate,color] duration-300 group-hover/row:translate-x-1 motion-reduce:group-hover/row:translate-x-0'
          />
        ))}
    </>
  )
  const rowClass = cn(
    'group/row flex items-center gap-3 px-1 py-3',
    interactive &&
      'hover:bg-card/70 focus-visible:ring-ring/50 -mx-1 rounded-lg px-2 outline-none transition-colors duration-200 focus-visible:ring-2',
    props.className
  )
  return (
    <li>
      {props.render ? (
        cloneElement(props.render, {
          className: cn(rowClass, props.render.props.className),
          children: body,
        })
      ) : (
        <div className={rowClass}>{body}</div>
      )}
    </li>
  )
}
