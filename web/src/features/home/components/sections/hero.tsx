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
  ChartLineUpIcon,
  CurrencyCircleDollarIcon,
  PlugsConnectedIcon,
} from '@phosphor-icons/react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { ArrowDownIcon, ArrowRightIcon } from '@/components/glyph-icons'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { FlowingLines } from '../flowing-lines'
import { UptimeCounter } from '../uptime-counter'

interface HeroProps {
  className?: string
  isAuthenticated?: boolean
}

/**
 * Landing hero for an operator-run site: centered serif headline over the
 * drifting silk-line backdrop, primary sign-up / console action, three
 * service promises and a live uptime ticker.
 */
export function Hero(props: HeroProps) {
  const { t } = useTranslation()

  const promises = [
    { icon: PlugsConnectedIcon, label: t('OpenAI-compatible') },
    { icon: CurrencyCircleDollarIcon, label: t('Pay as you go') },
    { icon: ChartLineUpIcon, label: t('Real-time usage') },
  ]

  const scrollToContent = () => {
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches
    document.querySelector('#home-connect')?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  return (
    <section
      className={cn(
        'home-hero relative z-10 flex min-h-[calc(100svh-2rem)] flex-col overflow-hidden px-6 pt-28 pb-10 md:pt-32',
        props.className
      )}
    >
      <FlowingLines />

      <div
        className={cn(
          'relative mx-auto flex w-full flex-1 flex-col justify-center',
          'max-w-2xl items-center text-center lg:mx-0 lg:items-start lg:text-left'
        )}
      >
        <p
          className={cn(
            'landing-animate-fade-up text-primary mb-7 inline-flex items-center gap-3 text-xs font-medium tracking-[0.28em] uppercase opacity-0',
            'lg:mb-6'
          )}
          style={{ animationDelay: '0ms' }}
        >
          <span className='relative flex size-1.5'>
            <span className='bg-primary/70 absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 motion-reduce:animate-none' />
            <span className='bg-primary relative inline-flex size-1.5 rounded-full' />
          </span>
          {t('Stable, transparent, pay as you go')}
        </p>

        <h1
          className={cn(
            'landing-animate-fade-up leading-[1.08] font-bold tracking-tight opacity-0',
            'text-[clamp(2.5rem,4.5vw,4.25rem)]'
          )}
          style={{ animationDelay: '80ms' }}
        >
          {t('One account,')}
          <br />
          <span className='text-primary relative inline-block italic'>
            {t('every leading AI model.')}
            <svg
              viewBox='0 0 300 14'
              fill='none'
              preserveAspectRatio='none'
              aria-hidden='true'
              className='paper-signature absolute inset-x-[4%] -bottom-3 h-3 w-[92%]'
            >
              <path
                pathLength={1}
                d='M3 9c40-6 82-7 124-4s92 5 128 1 30-3 42-2'
                stroke='currentColor'
                strokeWidth='3'
                strokeLinecap='round'
              />
            </svg>
          </span>
        </h1>

        <p
          className='landing-animate-fade-up text-foreground mt-9 text-base font-medium opacity-0 md:text-lg'
          style={{ animationDelay: '160ms' }}
        >
          {t('OpenAI-compatible API, ready the moment you sign up.')}
        </p>
        <p
          className={cn(
            'landing-animate-fade-up text-muted-foreground mt-2 max-w-xl text-sm leading-relaxed opacity-0 md:text-base',
            'w-full lg:w-auto'
          )}
          style={{ animationDelay: '200ms' }}
        >
          {t(
            'Get an API key in minutes, pay only for what you use, and check every request and every bill in your console.'
          )}
        </p>

        <div
          className={cn(
            'landing-animate-fade-up mt-9 flex flex-wrap items-center justify-center gap-3 opacity-0',
            'lg:justify-start'
          )}
          style={{ animationDelay: '260ms' }}
        >
          <Button
            size='lg'
            className='h-11 px-6 text-sm'
            render={
              props.isAuthenticated ? (
                <Link
                  to='/dashboard/$section'
                  params={{ section: 'overview' }}
                />
              ) : (
                <Link to='/sign-up' />
              )
            }
          >
            {props.isAuthenticated ? t('Open dashboard') : t('Get Started')}
            <ArrowRightIcon data-icon='inline-end' />
          </Button>
          <Button
            variant='outline'
            size='lg'
            className='h-11 px-6 text-sm'
            render={<Link to='/pricing' />}
          >
            {t('View Pricing')}
          </Button>
        </div>

        <ul
          className={cn(
            'landing-animate-fade-up text-muted-foreground mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs opacity-0',
            'lg:justify-start'
          )}
          style={{ animationDelay: '320ms' }}
        >
          {promises.map(({ icon: Icon, label }) => (
            <li key={label} className='inline-flex items-center gap-1.5'>
              <Icon className='text-primary size-4' aria-hidden='true' />
              {label}
            </li>
          ))}
        </ul>
      </div>

      <div
        className='landing-animate-fade-up relative mt-10 flex flex-col items-center gap-5 opacity-0'
        style={{ animationDelay: '420ms' }}
      >
        <UptimeCounter />
        <button
          type='button'
          onClick={scrollToContent}
          aria-label={t('Scroll to explore')}
          className='bg-card/70 text-muted-foreground hover:text-primary hover:border-primary/40 flex size-9 items-center justify-center rounded-full border backdrop-blur-sm'
        >
          <ArrowDownIcon className='size-4 animate-bounce motion-reduce:animate-none' />
        </button>
      </div>
    </section>
  )
}
