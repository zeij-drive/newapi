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
import { CoinsIcon, GiftIcon, TrophyIcon, type Icon } from '@phosphor-icons/react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { AnimateInView } from '@/components/animate-in-view'
import { ArrowRightIcon } from '@/components/glyph-icons'
import { useTopNavLinks } from '@/hooks/use-top-nav-links'
import { cn } from '@/lib/utils'

type CareItem = {
  icon: Icon
  title: string
  desc: string
  to?: '/wallet' | '/rankings'
  tilt: string
}

/**
 * "Thoughtful service": member perks the site offers — easy top-ups, the
 * usage leaderboard with rewards, and invite rebates. The leaderboard card
 * only links out when the rankings module is enabled.
 */
export function Care() {
  const { t } = useTranslation()
  const links = useTopNavLinks()
  const rankingsEnabled = links.some((link) => link.href === '/rankings')

  const items: CareItem[] = [
    {
      icon: CoinsIcon,
      title: t('Flexible top-ups'),
      desc: t(
        'Multiple payment methods and redemption codes, credited instantly.'
      ),
      to: '/wallet',
      tilt: 'md:-rotate-1',
    },
    {
      icon: TrophyIcon,
      title: t('Usage leaderboard'),
      desc: t(
        'Daily, weekly and monthly rankings, with rewards for the top users.'
      ),
      to: rankingsEnabled ? '/rankings' : undefined,
      tilt: 'md:translate-y-4',
    },
    {
      icon: GiftIcon,
      title: t('Invite rewards'),
      desc: t('Share your invite link and earn credits when friends top up.'),
      tilt: 'md:rotate-1',
    },
  ]

  return (
    <section className='relative z-10 px-6 py-20 md:py-28'>
      <div className='bg-accent/45 relative mx-auto max-w-6xl overflow-hidden rounded-3xl border px-6 py-14 md:px-14 md:py-20'>
        <AnimateInView className='mx-auto mb-14 max-w-xl text-center'>
          <p className='text-primary mb-4 text-xs font-medium tracking-[0.25em] uppercase'>
            {t('Thoughtful service')}
          </p>
          <h2 className='text-3xl leading-tight font-bold tracking-tight md:text-[2.6rem]'>
            {t('Built around the people who use it.')}
          </h2>
        </AnimateInView>

        <div className='grid gap-6 md:grid-cols-3'>
          {items.map((item, i) => {
            const ItemIcon = item.icon
            const body = (
              <>
                <span className='text-primary bg-accent mb-5 flex size-11 items-center justify-center rounded-full transition-transform duration-300 group-hover/care:-rotate-12 group-hover/care:scale-110 motion-reduce:group-hover/care:transform-none'>
                  <ItemIcon className='size-6' aria-hidden='true' />
                </span>
                <h3 className='font-heading text-xl font-bold'>{item.title}</h3>
                <p className='text-muted-foreground mt-2 text-sm leading-relaxed'>
                  {item.desc}
                </p>
                {item.to && (
                  <ArrowRightIcon
                    aria-hidden='true'
                    className='text-muted-foreground group-hover/care:text-primary mt-6 size-4 transition-[translate,color] duration-300 group-hover/care:translate-x-1'
                  />
                )}
              </>
            )
            const cardClass = cn(
              'group/care bg-card shadow-paper hover:shadow-paper-lift flex h-full flex-col rounded-2xl border p-7 transition-[translate,rotate,box-shadow] duration-500 ease-[cubic-bezier(0.2,0.7,0.3,1)] hover:-translate-y-1 hover:rotate-0 motion-reduce:transform-none',
              item.tilt
            )
            return (
              <AnimateInView
                key={item.title}
                delay={i * 120}
                animation='fade-up'
              >
                {item.to ? (
                  <Link to={item.to} className={cardClass}>
                    {body}
                  </Link>
                ) : (
                  <div className={cardClass}>{body}</div>
                )}
              </AnimateInView>
            )
          })}
        </div>
      </div>
    </section>
  )
}
