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
  KeyIcon,
  PlugsConnectedIcon,
  ReceiptIcon,
} from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'

import { AnimateInView } from '@/components/animate-in-view'

interface FeaturesProps {
  className?: string
}

/**
 * "Why choose us": three service promises told from the operator's side —
 * one API for every model, transparent per-request billing, and
 * self-service control over keys and quotas.
 */
export function Features(_props: FeaturesProps) {
  const { t } = useTranslation()

  const features = [
    {
      num: '01',
      icon: PlugsConnectedIcon,
      title: t('One API for every model'),
      desc: t(
        'Keep your existing OpenAI-style code; just swap the base URL and key.'
      ),
    },
    {
      num: '02',
      icon: ReceiptIcon,
      title: t('Every request, clearly billed'),
      desc: t(
        'Detailed logs show tokens, cost and latency for each call.'
      ),
    },
    {
      num: '03',
      icon: KeyIcon,
      title: t('Keys and quotas under control'),
      desc: t(
        'Create multiple keys and set limits and model groups for each project.'
      ),
    },
  ]

  return (
    <section
      id='home-features'
      className='relative z-10 scroll-mt-24 px-6 py-20 md:py-28'
    >
      <div className='border-border mx-auto grid max-w-6xl gap-12 border-t pt-14 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16 md:pt-20'>
        <AnimateInView className='md:sticky md:top-28 md:self-start'>
          <p className='text-primary mb-4 inline-flex items-center gap-3 text-xs font-medium tracking-[0.25em] uppercase'>
            <span aria-hidden className='bg-primary h-px w-8' />
            {t('Why choose us')}
          </p>
          <h2 className='text-3xl leading-tight font-bold tracking-tight md:text-[2.6rem]'>
            {t('Less hassle,')}
            <br />
            <span className='text-primary italic'>{t('more focus.')}</span>
          </h2>
        </AnimateInView>

        <ol className='divide-border divide-y'>
          {features.map((f, i) => {
            const Icon = f.icon
            return (
              <AnimateInView
                key={f.num}
                as='li'
                delay={i * 120}
                animation='fade-up'
                className='home-feature-row group/feature grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-4 py-8 first:pt-0'
              >
                  <span className='font-heading text-primary text-4xl leading-none font-bold italic tabular-nums transition-transform duration-300 group-hover/feature:-translate-y-1 motion-reduce:group-hover/feature:translate-y-0'>
                    {f.num}
                  </span>
                  <div>
                    <h3 className='font-heading flex items-center gap-2.5 text-xl font-bold'>
                      <Icon
                        className='text-muted-foreground group-hover/feature:text-primary size-5 transition-colors duration-300'
                        aria-hidden='true'
                      />
                      {f.title}
                    </h3>
                    <p className='text-muted-foreground mt-2 max-w-md text-sm leading-relaxed md:text-base'>
                      {f.desc}
                    </p>
                  </div>
              </AnimateInView>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
