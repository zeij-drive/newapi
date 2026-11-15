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
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'
import { useSystemConfig } from '@/hooks/use-system-config'
import { cn } from '@/lib/utils'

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
        'group/brand flex items-center gap-2.5 transition-opacity hover:opacity-90',
        props.className
      )}
    >
      <div className='ring-border/70 bg-card relative size-9 overflow-hidden rounded-lg ring-1 transition-transform duration-300 group-hover/brand:-rotate-6 motion-reduce:group-hover/brand:rotate-0'>
        {loading ? (
          <Skeleton className='absolute inset-0' />
        ) : (
          <img src={logo} alt={t('Logo')} className='size-full object-cover' />
        )}
      </div>
      {loading ? (
        <Skeleton className='h-6 w-24' />
      ) : (
        <span className='font-heading flex items-baseline gap-1.5 text-xl font-bold tracking-wide'>
          {systemName}
          <span
            aria-hidden
            className='bg-primary inline-block size-1.5 rounded-full transition-transform duration-300 group-hover/brand:scale-150'
          />
        </span>
      )}
    </Link>
  )
}

/** A pen stroke that writes itself in under the cover headline. */
function InkSignature() {
  return (
    <svg
      viewBox='0 0 320 40'
      fill='none'
      aria-hidden='true'
      className='paper-signature text-primary mt-6 h-10 w-72'
    >
      <path
        pathLength={1}
        d='M4 30c18-14 34-22 48-14s-6 18 6 14 22-24 40-20 4 22 18 18 24-18 42-16 12 14 26 10 30-14 46-12 22 8 40 6 30-8 46-10'
        stroke='currentColor'
        strokeWidth='2.4'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  )
}

/**
 * Editorial auth shell: a "cover" column with the brand, a serif headline
 * and an inked signature (lg+), and the form set on a paper sheet.
 */
export function AuthLayout({ children }: AuthLayoutProps) {
  const { t } = useTranslation()
  const { systemName } = useSystemConfig()
  const year = new Date().getFullYear()

  return (
    <div className='relative grid min-h-svh lg:grid-cols-[minmax(0,46fr)_minmax(0,54fr)]'>
      <aside className='border-border bg-card/40 relative hidden flex-col justify-between overflow-hidden border-e px-12 py-10 backdrop-blur-[2px] lg:flex xl:px-16'>
        <Brand />

        <div className='paper-stagger max-w-md'>
          <p className='text-primary mb-4 text-xs font-medium tracking-[0.25em] uppercase'>
            {t('AI API gateway')}
          </p>
          <h2 className='font-heading text-4xl leading-tight font-bold italic xl:text-5xl'>
            {t('One gateway for every model.')}
          </h2>
          <p className='text-muted-foreground mt-5 text-base leading-relaxed'>
            {t(
              'Route, meter and observe every request across providers, with balance, keys and channel health in one quiet place.'
            )}
          </p>
          <InkSignature />
        </div>

        <p className='text-muted-foreground text-xs tracking-wide'>
          © {year} {systemName}
        </p>
      </aside>

      <main className='flex flex-col items-center justify-center px-4 py-10 sm:px-8'>
        <Brand className='mb-8 self-start sm:self-center lg:hidden' />
        <div className='bg-card shadow-paper-lift relative w-full max-w-[460px] rounded-2xl border px-6 py-8 sm:px-10 sm:py-10'>
          <span
            aria-hidden
            className='bg-primary absolute inset-x-10 top-0 h-0.5 rounded-b-full'
          />
          <div className='flex w-full flex-col justify-center space-y-2'>
            {children}
          </div>
        </div>
      </main>
    </div>
  )
}
