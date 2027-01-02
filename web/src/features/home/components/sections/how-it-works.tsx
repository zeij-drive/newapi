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
import { GaugeIcon, KeyIcon, UserPlusIcon } from '@phosphor-icons/react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { AnimateInView } from '@/components/animate-in-view'

type StepPath = '/sign-up' | '/sign-in' | '/keys' | '/dashboard/$section'

/**
 * Help a visitor create an account and key, or let an existing customer
 * continue into the dashboard. Each step links to the page that does it.
 */
export function HowItWorks(props: {
  canRegister?: boolean
  isAuthenticated?: boolean
}) {
  const { t } = useTranslation()
  let accountTitle = t('Sign in')
  let accountDescription = t('Manage your API keys from the account dashboard.')
  let accountPath: StepPath = '/sign-in'

  if (props.isAuthenticated) {
    accountTitle = t('Open dashboard')
    accountDescription = t(
      'Manage API keys and review request history from one account.'
    )
    accountPath = '/dashboard/$section'
  } else if (props.canRegister) {
    accountTitle = t('Create an account')
    accountDescription = t(
      'Sign up with email or a supported third-party login.'
    )
    accountPath = '/sign-up'
  }

  const steps: {
    icon: typeof KeyIcon
    title: string
    desc: string
    to: StepPath
  }[] = [
    {
      icon: props.isAuthenticated ? GaugeIcon : UserPlusIcon,
      title: accountTitle,
      desc: accountDescription,
      to: accountPath,
    },
    {
      icon: KeyIcon,
      title: t('Create a key and call'),
      desc: t('Generate an API key in the console and plug it into your app.'),
      to: '/keys',
    },
  ]

  return (
    <section className='relative z-10 scroll-mt-36 py-12 sm:py-16 lg:py-20'>
      <div className='border-border mx-auto max-w-6xl border-t pt-9 sm:pt-12 md:pt-14'>
        <AnimateInView className='mb-8 max-w-2xl sm:mb-10'>
          <h2 className='max-w-[20ch] text-2xl leading-tight font-semibold tracking-[-0.035em] text-balance sm:text-3xl'>
            {t('Two steps to your first API request.')}
          </h2>
        </AnimateInView>

        <ol className='divide-border grid divide-y border-t md:grid-cols-2 md:divide-x md:divide-y-0'>
          {steps.map((step, i) => {
            const Icon = step.icon
            return (
              <AnimateInView
                key={step.title}
                as='li'
                delay={i * 140}
                animation='fade-up'
                className='home-step min-w-0'
              >
                <Link
                  to={step.to}
                  params={
                    step.to === '/dashboard/$section'
                      ? { section: 'overview' }
                      : undefined
                  }
                  className='group/step focus-visible:ring-ring/50 flex min-h-32 items-start gap-4 rounded-sm px-1 py-5 outline-none focus-visible:ring-2 focus-visible:ring-offset-2 sm:min-h-36 md:flex-col md:gap-3 md:px-5 md:py-6 md:first:ps-1'
                >
                  <span className='text-muted-foreground flex size-7 shrink-0 items-center justify-center rounded-full border text-xs tabular-nums'>
                    {i + 1}
                  </span>
                  <span className='min-w-0'>
                    <span className='flex items-center gap-2'>
                      <Icon
                        className='text-muted-foreground size-4 shrink-0'
                        aria-hidden='true'
                      />
                      <span className='text-sm leading-6 font-semibold tracking-[-0.01em] sm:text-base'>
                        {step.title}
                      </span>
                    </span>
                    <span className='text-muted-foreground mt-2 block max-w-[28ch] text-sm leading-6'>
                      {step.desc}
                    </span>
                  </span>
                </Link>
              </AnimateInView>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
