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

import { useSuppressSettingsSectionHeader } from './settings-page-context'

type SettingsSectionProps = {
  title: string
  titleProps?: React.HTMLAttributes<HTMLHeadingElement>
  children: React.ReactNode
  className?: string
}

export function SettingsSection({
  title,
  titleProps,
  children,
  className,
}: SettingsSectionProps) {
  const suppressHeader = useSuppressSettingsSectionHeader()

  return (
    <section className={cn('flex flex-col gap-4', className)}>
      {!suppressHeader && (
        <header className='border-border flex flex-col gap-1 border-b pb-2.5'>
          <h3
            {...titleProps}
            className={cn(
              'font-heading text-lg font-bold tracking-tight',
              titleProps?.className
            )}
          >
            {title}
          </h3>
        </header>
      )}
      {children}
    </section>
  )
}

type SettingsGroupHeadingProps = {
  title: ReactNode
  /** Muted note under the title. */
  description?: ReactNode
  /** Right-aligned controls in the heading row. */
  actions?: ReactNode
  /** Heading level; groups inside a settings page default to `h4`. */
  as?: 'h3' | 'h4'
  id?: string
  className?: string
}

/**
 * Editorial heading for a group of settings inside a page: a serif title
 * ruled off from the fields below it, with an optional note and actions.
 * Spans the full width of `SettingsForm` / `SettingsFormGrid`.
 */
export function SettingsGroupHeading(props: SettingsGroupHeadingProps) {
  const Heading = props.as ?? 'h4'

  return (
    <div
      data-slot='settings-group-heading'
      data-settings-form-span='full'
      className={cn(
        'border-border flex min-w-0 flex-wrap items-end gap-x-3 gap-y-2 border-b pb-2.5',
        props.className
      )}
    >
      <div className='min-w-0 flex-1'>
        <Heading
          id={props.id}
          className='font-heading text-base font-semibold tracking-tight'
        >
          {props.title}
        </Heading>
        {props.description != null && (
          <p className='text-muted-foreground mt-1 text-xs leading-relaxed'>
            {props.description}
          </p>
        )}
      </div>
      {props.actions != null && (
        <div className='flex flex-wrap items-center gap-2'>{props.actions}</div>
      )}
    </div>
  )
}
