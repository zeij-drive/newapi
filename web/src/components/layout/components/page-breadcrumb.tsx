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
import { useLocation } from '@tanstack/react-router'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useSidebarView } from '@/hooks/use-sidebar-view'
import { MOTION_TRANSITION } from '@/lib/motion'

import { checkIsActive } from '../lib/url-utils'
import type { NavGroup } from '../types'

type Crumb = { group: string; page: string }

/** Find the nav group + item (or sub-item) matching the current URL. */
function findActiveCrumb(
  navGroups: NavGroup[],
  href: string
): Crumb | null {
  for (const group of navGroups) {
    for (const item of group.items) {
      if (item.type === 'chat-presets') continue
      if (item.items) {
        const sub = item.items.find((s) => checkIsActive(href, s))
        if (sub) return { group: group.title, page: sub.title }
        continue
      }
      if (checkIsActive(href, item)) {
        return { group: group.title, page: item.title }
      }
    }
  }
  return null
}

/**
 * "Group · Page" breadcrumb for the editorial header, derived from the
 * active sidebar view so it always matches the highlighted nav item.
 * The page title cross-fades when navigating.
 */
export function PageBreadcrumb() {
  const { t } = useTranslation()
  const href = useLocation({ select: (l) => l.href })
  const { navGroups } = useSidebarView()
  const shouldReduce = useReducedMotion()
  const crumb = useMemo(() => findActiveCrumb(navGroups, href), [navGroups, href])

  if (!crumb) return null

  return (
    <nav
      aria-label={t('Breadcrumb')}
      className='flex min-w-0 items-baseline gap-2 text-sm'
    >
      <span className='text-muted-foreground hidden shrink-0 sm:inline'>
        {crumb.group}
      </span>
      <span aria-hidden className='text-border hidden sm:inline'>
        /
      </span>
      <AnimatePresence mode='wait' initial={false}>
        <motion.span
          key={crumb.page}
          aria-current='page'
          initial={shouldReduce ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={shouldReduce ? undefined : { opacity: 0, y: -4 }}
          transition={MOTION_TRANSITION.fast}
          className='font-heading text-foreground truncate font-semibold'
        >
          {crumb.page}
        </motion.span>
      </AnimatePresence>
    </nav>
  )
}
