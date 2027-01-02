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
  ArrowRightIcon as NextIcon,
  BracketsCurlyIcon,
  KeyIcon,
  ReceiptIcon,
  WalletIcon,
} from '@phosphor-icons/react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { AnimateInView } from '@/components/animate-in-view'
import { Button } from '@/components/ui/button'

interface CTAProps {
  className?: string
  isAuthenticated?: boolean
  canRegister?: boolean
  canViewModels?: boolean
}

/** Closing call to action over a short band of silk lines. */
export function CTA(props: CTAProps) {
  const { t } = useTranslation()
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
    <section className='relative z-10 scroll-mt-36 pt-10 pb-10 sm:pt-12 sm:pb-12'>
      <div className='border-border border-t pt-8 sm:pt-10'>
        <AnimateInView>
          <div className='grid gap-8 sm:grid-cols-2 sm:items-end sm:gap-10'>
            <div className='max-w-2xl'>
              <h2 className='max-w-[12ch] text-3xl leading-tight font-semibold tracking-[-0.04em] text-balance sm:text-4xl md:text-5xl'>
                {t('Your next idea')} {t('starts here.')}
              </h2>
              <p className='text-muted-foreground mt-3 max-w-xl text-sm leading-6 sm:mt-4 sm:text-base sm:leading-7'>
                {t(
                  'Manage API keys and review request history from one account.'
                )}
              </p>
              <div className='mt-6 flex flex-wrap gap-3 sm:mt-7'>
                <Button
                  size='lg'
                  className='min-h-11 rounded-full px-5 sm:px-6'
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
                  {props.isAuthenticated ? t('Open dashboard') : actionLabel}
                  <NextIcon data-icon='inline-end' />
                </Button>
                {props.canViewModels !== false && (
                  <Button
                    variant='outline'
                    size='lg'
                    className='min-h-11 px-5 sm:px-6'
                    render={<Link to='/pricing' />}
                  >
                    {t('View Pricing')}
                  </Button>
                )}
              </div>
            </div>

            <ul className='divide-border divide-y border-t sm:border-t-0 sm:border-l sm:ps-7 lg:ps-10'>
              <li>
                <Link
                  to='/keys'
                  className='home-cta-link group/cta flex min-h-14 items-center gap-3 py-3 text-sm'
                >
                  <KeyIcon
                    className='text-muted-foreground size-4 shrink-0'
                    aria-hidden='true'
                  />
                  <span className='min-w-0 flex-1'>{t('Manage API keys')}</span>
                  <NextIcon
                    aria-hidden='true'
                    className='size-4 shrink-0 transition-transform duration-200 group-hover/cta:translate-x-1 group-focus-visible/cta:translate-x-1 motion-reduce:group-hover/cta:translate-x-0 motion-reduce:group-focus-visible/cta:translate-x-0'
                  />
                </Link>
              </li>
              <li>
                <Link
                  to='/wallet'
                  className='home-cta-link group/cta flex min-h-14 items-center gap-3 py-3 text-sm'
                >
                  <WalletIcon
                    className='text-muted-foreground size-4 shrink-0'
                    aria-hidden='true'
                  />
                  <span className='min-w-0 flex-1'>{t('Wallet')}</span>
                  <NextIcon
                    aria-hidden='true'
                    className='size-4 shrink-0 transition-transform duration-200 group-hover/cta:translate-x-1 group-focus-visible/cta:translate-x-1 motion-reduce:group-hover/cta:translate-x-0 motion-reduce:group-focus-visible/cta:translate-x-0'
                  />
                </Link>
              </li>
              <li>
                <Link
                  to='/usage-logs'
                  className='home-cta-link group/cta flex min-h-14 items-center gap-3 py-3 text-sm'
                >
                  <ReceiptIcon
                    className='text-muted-foreground size-4 shrink-0'
                    aria-hidden='true'
                  />
                  <span className='min-w-0 flex-1'>{t('Usage logs')}</span>
                  <NextIcon
                    aria-hidden='true'
                    className='size-4 shrink-0 transition-transform duration-200 group-hover/cta:translate-x-1 group-focus-visible/cta:translate-x-1 motion-reduce:group-hover/cta:translate-x-0 motion-reduce:group-focus-visible/cta:translate-x-0'
                  />
                </Link>
              </li>
              <li>
                <Link
                  to='/playground'
                  className='home-cta-link group/cta flex min-h-14 items-center gap-3 py-3 text-sm'
                >
                  <BracketsCurlyIcon
                    className='text-muted-foreground size-4 shrink-0'
                    aria-hidden='true'
                  />
                  <span className='min-w-0 flex-1'>{t('Playground')}</span>
                  <NextIcon
                    aria-hidden='true'
                    className='size-4 shrink-0 transition-transform duration-200 group-hover/cta:translate-x-1 group-focus-visible/cta:translate-x-1 motion-reduce:group-hover/cta:translate-x-0 motion-reduce:group-focus-visible/cta:translate-x-0'
                  />
                </Link>
              </li>
            </ul>
          </div>
        </AnimateInView>
      </div>
    </section>
  )
}
