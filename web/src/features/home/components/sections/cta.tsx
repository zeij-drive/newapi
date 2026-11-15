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

import { AnimateInView } from '@/components/animate-in-view'
import { ArrowRightIcon } from '@/components/glyph-icons'
import { Button } from '@/components/ui/button'

import { FlowingLines } from '../flowing-lines'

interface CTAProps {
  className?: string
  isAuthenticated?: boolean
}

/** Closing call to action over a short band of silk lines. */
export function CTA(props: CTAProps) {
  const { t } = useTranslation()

  return (
    <section className='relative z-10 overflow-hidden px-6 py-24 md:py-32'>
      <FlowingLines className='opacity-70' />
      <AnimateInView
        className='relative mx-auto max-w-2xl text-center'
        animation='scale-in'
      >
        <h2 className='text-[clamp(2rem,5vw,3.4rem)] leading-tight font-bold tracking-tight'>
          {t('Your next idea')}
          <br />
          <span className='text-primary italic'>{t('starts here.')}</span>
        </h2>
        <p className='text-muted-foreground mx-auto mt-5 max-w-md text-base leading-relaxed'>
          {t('Sign up and get your API key in a minute.')}
        </p>
        <div className='mt-9 flex flex-wrap items-center justify-center gap-3'>
          <Button
            size='lg'
            className='h-11 px-6'
            render={
              props.isAuthenticated ? (
                <Link to='/dashboard/$section' params={{ section: 'overview' }} />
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
            className='h-11 px-6'
            render={<Link to='/pricing' />}
          >
            {t('View Pricing')}
          </Button>
        </div>
      </AnimateInView>
    </section>
  )
}
