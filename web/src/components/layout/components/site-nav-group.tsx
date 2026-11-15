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
  BookOpenIcon,
  InfoIcon,
  StorefrontIcon,
  TrophyIcon,
  type Icon,
} from '@phosphor-icons/react'
import { ArrowUpRightIcon } from '@/components/glyph-icons'
import { Link, useLocation } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { useTopNavLinks } from '@/hooks/use-top-nav-links'

import { normalizeHref } from '../lib/url-utils'
import type { NavGroup } from '../types'

const SITE_ICONS: Record<string, Icon> = {
  '/pricing': StorefrontIcon,
  '/rankings': TrophyIcon,
  '/docs': BookOpenIcon,
  '/about': InfoIcon,
}

/**
 * Not listed: the console itself (the sidebar lives there) and the public
 * home page — the dashboard entry takes its place at the top of "Site".
 */
const HIDDEN_HREFS = new Set(['/dashboard', '/'])

/** Reference links that sit at the bottom of the sidebar. */
const isSecondaryLink = (link: { href: string; external?: boolean }) =>
  link.external || link.href === '/docs' || link.href === '/about'

type SiteLinksProps = {
  /** Groups rendered elsewhere in the sidebar; their links aren't repeated. */
  navGroups: NavGroup[]
  /**
   * - 'primary': site pages (model square, rankings…).
   * - 'secondary': docs and about, pinned to the bottom.
   */
  section?: 'primary' | 'secondary'
}

/** Public-site links from `HeaderNavModules` for the given section. */
function useSiteLinks(props: SiteLinksProps) {
  const links = useTopNavLinks()
  return useMemo(() => {
    const taken = new Set<string>()
    for (const group of props.navGroups) {
      for (const item of group.items) {
        if (typeof item.url === 'string') taken.add(normalizeHref(item.url))
      }
    }
    const wantSecondary = props.section === 'secondary'
    return links.filter(
      (link) =>
        !HIDDEN_HREFS.has(link.href) &&
        (link.external || !taken.has(normalizeHref(link.href))) &&
        isSecondaryLink(link) === wantSecondary
    )
  }, [links, props.navGroups, props.section])
}

/**
 * The public-site links as bare sidebar menu items, so they can be appended
 * to the "Site" nav group right after the dashboard entry. Driven by the
 * same `HeaderNavModules` configuration as the old top bar, so admins'
 * module toggles and auth requirements still apply.
 */
export function SiteNavLinks(props: SiteLinksProps) {
  const visible = useSiteLinks(props)
  const pathname = useLocation({ select: (l) => l.pathname })
  const { isMobile, setOpenMobile } = useSidebar()

  return visible.map((link) => {
    const LinkIcon = link.external
      ? BookOpenIcon
      : (SITE_ICONS[link.href] ?? ArrowUpRightIcon)
    const isActive =
      !link.external && normalizeHref(pathname) === normalizeHref(link.href)
    return (
      <SidebarMenuItem key={`${link.title}-${link.href}`}>
        <SidebarMenuButton
          isActive={isActive}
          tooltip={link.title}
          size={props.section === 'secondary' ? 'sm' : 'default'}
          render={
            link.external ? (
              <a href={link.href} target='_blank' rel='noopener noreferrer' />
            ) : (
              <Link
                to={link.href}
                preload={isMobile ? false : undefined}
                onClick={() => setOpenMobile(false)}
              />
            )
          }
        >
          <LinkIcon className='shrink-0' />
          <span className='min-w-0 flex-1 truncate'>{link.title}</span>
          {link.external && (
            <ArrowUpRightIcon
              aria-hidden
              className='text-muted-foreground ms-auto size-3'
            />
          )}
        </SidebarMenuButton>
      </SidebarMenuItem>
    )
  })
}

/**
 * Standalone wrapper: the docs/about block in the sidebar footer
 * (`secondary`), or a labelled "Site" group when the nav data has no
 * `site` group to host the links (e.g. the dashboard entry is hidden).
 */
export function SiteNavGroup(props: SiteLinksProps) {
  const { t } = useTranslation()
  const visible = useSiteLinks(props)
  if (visible.length === 0) return null

  return (
    <SidebarGroup className='px-2 py-1'>
      {props.section !== 'secondary' && (
        <SidebarGroupLabel className='font-heading text-muted-foreground px-2 text-xs font-medium tracking-[0.2em] uppercase'>
          {t('Site')}
        </SidebarGroupLabel>
      )}
      <SidebarMenu>
        <SiteNavLinks {...props} />
      </SidebarMenu>
    </SidebarGroup>
  )
}
