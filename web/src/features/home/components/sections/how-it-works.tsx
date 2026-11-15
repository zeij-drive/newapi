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
import { KeyIcon, UserPlusIcon, WalletIcon } from '@phosphor-icons/react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { AnimateInView } from '@/components/animate-in-view'

type StepPath = '/sign-up' | '/wallet' | '/keys'

/**
 * Customer onboarding in three steps: create an account, top up, create a
 * key and call. Each step links to the page that does it.
 */
export function HowItWorks() {
  const { t } = useTranslation()

  const steps: {
    icon: typeof KeyIcon
    title: string
    desc: string
    to: StepPath
  }[] = [
    {
      icon: UserPlusIcon,
      title: t('Create an account'),
      desc: t('Sign up with email or a supported third-party login.'),
      to: '/sign-up',
    },
    {
      icon: WalletIcon,
      title: t('Top up credits'),
      desc: t('Recharge online and pay only for what you use.'),
      to: '/wallet',
    },
    {
      icon: KeyIcon,
      title: t('Create a key and call'),
      desc: t('Generate an API key in the console and plug it into your app.'),
      to: '/keys',
    },
  ]

  return (
    <section className='relative z-10 px-6 py-20 md:py-28'>
      <div className='border-border mx-auto max-w-6xl border-t pt-14 md:pt-20'>
        <AnimateInView className='mb-14 max-w-xl'>
          <p className='text-primary mb-4 text-xs font-medium tracking-[0.25em] uppercase'>
            {t('Get started in three steps')}
          </p>
          <h2 className='text-3xl leading-tight font-bold tracking-tight md:text-[2.6rem]'>
            {t('From sign-up to first call in minutes.')}
          </h2>
        </AnimateInView>

        <ol className='relative grid gap-10 md:grid-cols-3 md:gap-8'>
          <span
            aria-hidden
            className='border-border absolute top-7 right-[16%] left-[16%] hidden border-t border-dashed md:block'
          />
          {steps.map((step, i) => {
            const Icon = step.icon
            return (
              <AnimateInView
                key={step.title}
                as='li'
                delay={i * 140}
                animation='fade-up'
                className='relative'
              >
                <Link
                  to={step.to}
                  className='group/step focus-visible:ring-ring/50 flex flex-col items-center rounded-xl px-4 pb-4 text-center outline-none focus-visible:ring-2'
                >
                  <span className='relative mb-6'>
                    <span className='text-primary bg-card shadow-paper group-hover/step:shadow-paper-lift flex size-14 items-center justify-center rounded-full border transition-[box-shadow,rotate] duration-300 group-hover/step:-rotate-6 motion-reduce:group-hover/step:rotate-0'>
                      <Icon className='size-6' aria-hidden='true' />
                    </span>
                    <span className='font-heading bg-primary text-primary-foreground absolute -top-1.5 -right-1.5 flex size-6 items-center justify-center rounded-full text-xs font-bold italic'>
                      {i + 1}
                    </span>
                  </span>
                  <h3 className='font-heading group-hover/step:text-primary mb-2 text-lg font-bold transition-colors duration-300'>
                    {step.title}
                  </h3>
                  <p className='text-muted-foreground max-w-[260px] text-sm leading-relaxed'>
                    {step.desc}
                  </p>
                </Link>
              </AnimateInView>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
