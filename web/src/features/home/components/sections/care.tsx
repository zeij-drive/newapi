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
import {
  CoinsIcon,
  GiftIcon,
  TrophyIcon,
  type Icon,
} from '@phosphor-icons/react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { AnimateInView } from '@/components/animate-in-view'
import { ArrowRightIcon } from '@/components/glyph-icons'
import { UptimeCounter } from '@/features/home/components/uptime-counter'
import { useStatus } from '@/hooks/use-status'
import { useTopNavLinks } from '@/hooks/use-top-nav-links'
import { cn } from '@/lib/utils'

type CareItem = {
  icon: Icon
  title: string
  desc: string
  to?: '/wallet' | '/rankings'
}

interface CareProps {
  className?: string
  id?: string
  isAuthenticated?: boolean
}

/** Site-configured account destinations without invented availability. */
export function Care(props: CareProps) {
  const { t } = useTranslation()
  const links = useTopNavLinks()
  const { status } = useStatus()
  const rankingLink = links.find((link) => link.href === '/rankings')
  const items: CareItem[] = [
    {
      icon: CoinsIcon,
      title: t('Flexible top-ups'),
      desc: t(
        'Multiple payment methods and redemption codes, credited instantly.'
      ),
      to: '/wallet',
    },
    {
      icon: TrophyIcon,
      title: t('Rankings'),
      desc: t('Based on the usage rankings shown on this site.'),
      to: rankingLink ? '/rankings' : undefined,
    },
  ]
  if (status?.affiliate_reward_enabled !== false) {
    items.push({
      icon: GiftIcon,
      title: t('Invite rewards'),
      desc: t(
        'Earn rewards when users join through your referral link. Transfer accumulated rewards to your balance anytime.'
      ),
      to: '/wallet',
    })
  }

  return (
    <section
      id={props.id}
      className={cn('relative z-10 min-w-0 py-10 sm:py-14', props.className)}
    >
      <div className='border-border mx-auto max-w-6xl border-t pt-8 sm:pt-12'>
        <AnimateInView className='mb-7 max-w-2xl sm:mb-9'>
          <h2 className='font-sans text-2xl leading-tight font-semibold tracking-[-0.045em] text-balance sm:text-3xl'>
            {t('Built around the people who use it.')}
          </h2>
        </AnimateInView>

        <ul
          className={cn(
            'divide-border grid divide-y sm:divide-x sm:divide-y-0',
            items.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
          )}
        >
          {items.map((item, index) => {
            const Icon = item.icon
            const content = (
              <>
                <Icon
                  className='text-muted-foreground size-4 shrink-0'
                  aria-hidden='true'
                />
                <span className='min-w-0 flex-1'>
                  <span className='font-heading block text-sm leading-6 font-semibold'>
                    {item.title}
                  </span>
                  <span className='text-muted-foreground mt-1 block max-w-[25rem] text-sm leading-6'>
                    {item.desc}
                  </span>
                </span>
                {item.to ? (
                  <ArrowRightIcon
                    aria-hidden='true'
                    className='text-muted-foreground size-4 shrink-0 transition-transform duration-200 group-hover/care:translate-x-1 motion-reduce:group-hover/care:translate-x-0'
                  />
                ) : null}
              </>
            )

            return (
              <AnimateInView
                key={item.title}
                as='li'
                delay={index * 90}
                className='min-w-0 sm:px-5 first:sm:ps-0'
              >
                {item.to ? (
                  <Link
                    to={item.to}
                    className='group/care focus-visible:outline-ring flex min-h-20 items-start gap-3 rounded-sm py-4 transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-4 sm:min-h-28 sm:py-5'
                  >
                    {content}
                  </Link>
                ) : (
                  <div className='flex min-h-20 items-start gap-3 py-4 sm:min-h-28 sm:py-5'>
                    {content}
                  </div>
                )}
              </AnimateInView>
            )
          })}
        </ul>

        <AnimateInView className='mt-6 border-t pt-5'>
          <UptimeCounter className='justify-start' />
        </AnimateInView>
      </div>
    </section>
  )
}
