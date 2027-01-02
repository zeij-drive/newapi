// Lucian UX/UI Prompt #226 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#226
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
import { Link } from '@tanstack/react-router'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'
import { useSystemConfig } from '@/hooks/use-system-config'
import { cn } from '@/lib/utils'

import '@/styles/auth-cover.css'

type AuthLayoutProps = {
  children: React.ReactNode
}

function Brand(props: { className?: string }) {
  const { t } = useTranslation()
  const { systemName, logo, loading } = useSystemConfig()
  return (
    <Link
      to='/'
      className={cn(
        'group/brand relative flex w-fit max-w-full items-center gap-3 rounded-lg transition-opacity hover:opacity-90',
        props.className
      )}
    >
      <div className='ring-border/70 bg-card relative size-9 shrink-0 overflow-hidden rounded-lg ring-1 transition-transform duration-300 group-hover/brand:-rotate-6 motion-reduce:group-hover/brand:rotate-0'>
        {loading ? (
          <Skeleton className='absolute inset-0' />
        ) : (
          <img src={logo} alt={t('Logo')} className='size-full object-cover' />
        )}
      </div>
      {loading ? (
        <Skeleton className='h-6 w-24' />
      ) : (
        <span className='font-heading truncate text-xl font-semibold tracking-tight'>
          {systemName}
        </span>
      )}
    </Link>
  )
}

export function AuthLayout({ children }: AuthLayoutProps) {
  const { t } = useTranslation()
  const { systemName } = useSystemConfig()
  const spotlight = useRef<HTMLDivElement>(null)
  const year = new Date().getFullYear()

  return (
    <div className='bg-background grid min-h-svh grid-cols-1 lg:grid-cols-2 lg:p-4'>
      <aside
        className='ux u226 hidden flex-col justify-between gap-12 p-10 lg:flex xl:p-14'
        onPointerMove={(event) => {
          const grid = spotlight.current
          if (!grid || event.pointerType !== 'mouse') return
          const bounds = event.currentTarget.getBoundingClientRect()
          grid.style.setProperty('--mx', `${event.clientX - bounds.left}px`)
          grid.style.setProperty('--my', `${event.clientY - bounds.top}px`)
        }}
      >
        <div className='u226-gd' aria-hidden='true' />
        <div ref={spotlight} className='u226-gl' aria-hidden='true' />
        <div className='u226-beams' aria-hidden='true'>
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className='u226-glow' aria-hidden='true' />
        <Brand />

        <div className='paper-stagger u226-c'>
          <small>{t('AI API gateway')}</small>
          <h2>{t('One gateway for every model.')}</h2>
          <p>
            {t(
              'Route, meter and observe every request across providers, with balance, keys and channel health in one quiet place.'
            )}
          </p>
        </div>

        <p className='relative text-xs tracking-wide text-white/65'>
          © {year} {systemName}
        </p>
      </aside>

      <main className='flex min-w-0 flex-col items-center justify-center px-6 py-8 sm:px-10 sm:py-12'>
        <Brand className='mb-10 lg:hidden' />
        <div className='w-full max-w-[400px] space-y-2'>{children}</div>
      </main>
    </div>
  )
}
