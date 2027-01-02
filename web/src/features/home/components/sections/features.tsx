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
      title: t('One API for every model'),
      desc: t('Connect to the AI models available on this site with one API.'),
    },
    {
      title: t('Every request, clearly billed'),
      desc: t('Detailed logs show tokens, cost and latency for each call.'),
    },
    {
      title: t('Keys and quotas under control'),
      desc: t(
        'Create multiple keys and set limits and model groups for each project.'
      ),
    },
  ]

  return (
    <section
      id='home-features'
      className='relative z-10 scroll-mt-36 py-12 sm:py-16 lg:py-20'
    >
      <div className='border-border mx-auto grid max-w-6xl gap-x-16 gap-y-8 border-t pt-9 sm:pt-12 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:pt-14 lg:gap-x-24'>
        <AnimateInView>
          <h2 className='max-w-[11ch] text-3xl leading-tight font-semibold tracking-[-0.035em] text-balance sm:text-4xl'>
            {t('Less hassle,')} {t('more focus.')}
          </h2>
        </AnimateInView>

        <ul className='border-t'>
          {features.map((f, i) => {
            return (
              <AnimateInView
                key={f.title}
                as='li'
                delay={i * 120}
                animation='fade-up'
                className='home-feature-row group/feature grid min-h-28 grid-cols-1 border-b py-5 sm:py-6 md:min-h-32'
              >
                <div className='min-w-0'>
                  <h3 className='text-base leading-6 font-semibold tracking-[-0.015em] sm:text-lg'>
                    {f.title}
                  </h3>
                  <p className='text-muted-foreground mt-1.5 max-w-md text-sm leading-6'>
                    {f.desc}
                  </p>
                </div>
              </AnimateInView>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
