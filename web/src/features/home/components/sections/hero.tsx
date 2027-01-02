/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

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

import { ArrowRightIcon } from '@/components/glyph-icons'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { FlowingLines } from '../flowing-lines'
import { QuickStart } from './quick-start'

interface HeroProps {
  className?: string
  isAuthenticated?: boolean
  apiBase: string
  docsUrl?: string
  canRegister?: boolean
  canViewModels?: boolean
}

export function Hero(props: HeroProps) {
  const { t } = useTranslation()
  const apiBase = props.apiBase
  let actionPath = '/sign-in'
  let actionLabel = t('Sign in')
  if (props.isAuthenticated) {
    actionPath = '/dashboard/$section'
    actionLabel = t('Open dashboard')
  } else if (props.canRegister) {
    actionPath = '/sign-up'
    actionLabel = t('Get Started')
  }

  return (
    <section
      className={cn(
        'home-hero relative z-10 grid min-w-0 items-start gap-8 py-9 sm:gap-10 sm:py-11 lg:min-h-[34rem] lg:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)] lg:items-center lg:gap-10 lg:py-8 xl:gap-12',
        props.className
      )}
    >
      <FlowingLines className='pointer-events-none absolute right-0 bottom-0 hidden h-28 w-full opacity-25 xl:block' />
      <div className='relative z-10 min-w-0'>
        <h1 className='landing-animate-fade-up max-w-[11ch] font-sans text-[clamp(3rem,5.2vw,5.25rem)] leading-[1.02] font-semibold tracking-[-0.035em] text-balance opacity-0 [animation-delay:60ms]'>
          {t('One account,')}
          <br />
          <span className='text-primary/70 font-semibold tracking-[-0.035em]'>
            {t('One API.')}
          </span>
        </h1>

        <p className='landing-animate-fade-up text-foreground mt-5 max-w-[34rem] text-base leading-7 font-medium opacity-0 [animation-delay:120ms] sm:mt-6 sm:text-lg sm:leading-8'>
          {t('Connect to the AI models available on this site with one API.')}
        </p>
        <div className='landing-animate-fade-up mt-6 flex flex-wrap items-center gap-3 opacity-0 [animation-delay:240ms] sm:mt-7'>
          <Button
            size='lg'
            className='min-h-11 rounded-full px-5 sm:h-11 sm:px-6'
            render={
              props.isAuthenticated ? (
                <Link
                  to='/dashboard/$section'
                  params={{ section: 'overview' }}
                />
              ) : (
                <Link to={actionPath} />
              )
            }
          >
            {actionLabel}
            <ArrowRightIcon data-icon='inline-end' />
          </Button>
          {props.canViewModels !== false && (
            <Link
              to='/pricing'
              className='home-text-link focus-visible:ring-ring inline-flex min-h-11 items-center gap-2 rounded-sm px-2 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-offset-2'
            >
              {t('See all models')}
              <ArrowRightIcon aria-hidden='true' className='size-3.5' />
            </Link>
          )}
        </div>
        <p className='text-muted-foreground mt-4 text-xs leading-5 [overflow-wrap:anywhere]'>
          {t(
            'Supported models and API endpoints depend on this site’s configuration.'
          )}
        </p>
      </div>

      <div className='home-hero__quick-start landing-animate-fade-up min-w-0 opacity-0 [animation-delay:150ms]'>
        <QuickStart apiBase={apiBase} docsUrl={props.docsUrl} />
      </div>
    </section>
  )
}
