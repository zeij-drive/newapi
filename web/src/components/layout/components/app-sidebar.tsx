/* Lucian UX/UI Prompt #417 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#417 */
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
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from 'motion/react'
import { useId, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'

import { ProfileDropdown } from '@/components/profile-dropdown'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar'
import { useLayout } from '@/context/layout-provider'
import { useSidebarView } from '@/hooks/use-sidebar-view'
import { MOTION_TRANSITION, MOTION_VARIANTS } from '@/lib/motion'

import '@/styles/console-rail.css'

import { NavGroup } from './nav-group'
import { SiteNavGroup, SiteNavLinks } from './site-nav-group'
import { SystemBrand } from './system-brand'

function handleNavigationKey(event: KeyboardEvent<HTMLElement>) {
  if (
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') ||
    !(event.target instanceof HTMLElement) ||
    event.target.hasAttribute('aria-haspopup')
  ) {
    return
  }

  // Keep Tab and menu-trigger keys native. The groups can change asynchronously.
  const items = [
    ...event.currentTarget.querySelectorAll<HTMLElement>(
      '[data-sidebar="menu-button"], [data-sidebar="menu-sub-button"]'
    ),
  ].filter(
    (item) =>
      item.tabIndex >= 0 &&
      !item.closest('[hidden], [inert], :disabled, [aria-disabled="true"]')
  )
  const index = items.indexOf(event.target)
  if (index < 0) return

  const next = items[index + (event.key === 'ArrowDown' ? 1 : -1)]
  if (!next) return
  event.preventDefault()
  next.focus()
}

/**
 * Application sidebar.
 *
 * Keeps the same navigation tree open across authenticated routes so each
 * page only changes the content shown in the main panel.
 */
export function AppSidebar() {
  const { t } = useTranslation()
  const { collapsible, variant } = useLayout()
  const { isMobile, open } = useSidebar()
  const { key, navGroups } = useSidebarView()
  const hasSiteGroup = navGroups.some((group) => group.id === 'site')
  const shouldReduce = useReducedMotion()
  const sidebarId = useId()

  return (
    <Sidebar collapsible={isMobile ? 'icon' : collapsible} variant={variant}>
      <aside id={sidebarId} aria-label={t('Sidebar')} className='ux u417'>
        <div className='u417-sb'>
          <SidebarHeader className='u417-hd'>
            <SystemBrand variant='sidebar' />
          </SidebarHeader>

          <SidebarContent>
            <LayoutGroup id={sidebarId}>
              <AnimatePresence mode='wait' initial={false}>
                <motion.nav
                  key={key}
                  aria-label={t('Sidebar')}
                  onKeyDown={handleNavigationKey}
                  initial={
                    shouldReduce ? false : MOTION_VARIANTS.sidebarSlide.initial
                  }
                  animate={MOTION_VARIANTS.sidebarSlide.animate}
                  exit={
                    shouldReduce ? undefined : MOTION_VARIANTS.sidebarSlide.exit
                  }
                  transition={MOTION_TRANSITION.fast}
                  className='u417-nav'
                >
                  {!hasSiteGroup && (
                    <SiteNavGroup navGroups={navGroups} section='primary' />
                  )}
                  {navGroups.map((props) => (
                    <NavGroup
                      key={props.id || props.title}
                      {...props}
                      trailing={
                        props.id === 'site' ? (
                          <SiteNavLinks
                            navGroups={navGroups}
                            section='primary'
                          />
                        ) : undefined
                      }
                    />
                  ))}
                </motion.nav>
              </AnimatePresence>
            </LayoutGroup>
          </SidebarContent>

          <SidebarFooter className='border-sidebar-border mt-2 gap-1 border-t px-0 pt-2 pb-0'>
            <SiteNavGroup navGroups={navGroups} section='secondary' />
            <ProfileDropdown variant='sidebar' />
          </SidebarFooter>

          {!isMobile && collapsible === 'icon' && (
            <SidebarRail
              className='u417-tg'
              aria-controls={sidebarId}
              aria-expanded={open}
            >
              <svg viewBox='0 0 12 12' aria-hidden='true'>
                <path d='M7.5 2.5 4 6l3.5 3.5' />
              </svg>
            </SidebarRail>
          )}
        </div>
      </aside>
    </Sidebar>
  )
}
