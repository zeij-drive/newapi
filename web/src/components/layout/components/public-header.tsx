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
import { Link, useRouterState } from '@tanstack/react-router'
import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { ArrowLeftIcon } from '@/components/glyph-icons'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeToggleButton } from '@/components/theme-switch'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useSystemConfig } from '@/hooks/use-system-config'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'

import type { TopNavLink } from '../types'
import { HeaderLogo } from './header-logo'

export interface PublicHeaderProps {
  /** @deprecated The public header no longer renders site navigation. */
  navLinks?: TopNavLink[]
  /** @deprecated The public header no longer renders site navigation. */
  mobileLinks?: TopNavLink[]
  /** @deprecated The public header no longer renders site navigation. */
  navContent?: React.ReactNode
  /** Whether to show the light/dark theme toggle. Defaults to true. */
  showThemeSwitch?: boolean
  /** @deprecated Language switching lives in the console. */
  showLanguageSwitcher?: boolean
  logo?: React.ReactNode
  siteName?: string
  homeUrl?: string
  leftContent?: React.ReactNode
  rightContent?: React.ReactNode
  /** @deprecated The public header no longer renders site navigation. */
  showNavigation?: boolean
  showAuthButtons?: boolean
  showHomeSectionLinks?: boolean
  /** @deprecated Notifications live in the console. */
  showNotifications?: boolean
  className?: string
}

/**
 * Minimal public header.
 *
 * No site navigation and no floating "island". The home page shows the
 * brand plus an "Open dashboard" entry; every other public page shows
 * "Back to dashboard" instead. On the right: "Sign in / Sign up" for guests, or the
 * user's avatar menu once signed in.
 */
export function PublicHeader(props: PublicHeaderProps) {
  const {
    logo: customLogo,
    siteName: customSiteName,
    homeUrl = '/',
    showThemeSwitch = true,
    showAuthButtons = true,
  } = props

  const { t } = useTranslation()
  const [scrolled, setScrolled] = useState(false)
  const user = useAuthStore((state) => state.auth.user)
  const {
    systemName,
    logo: systemLogo,
    loading,
    logoLoaded,
  } = useSystemConfig()
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  const isAuthenticated = Boolean(user)
  const isHome = pathname === homeUrl
  const displaySiteName = customSiteName || systemName

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  let logoContent: ReactNode = (
    <HeaderLogo
      src={systemLogo}
      loading={loading}
      logoLoaded={logoLoaded}
      className='size-full rounded-lg object-contain'
    />
  )
  if (customLogo) logoContent = customLogo
  if (loading) logoContent = <Skeleton className='size-full rounded-lg' />

  const brand = (
    <Link to={homeUrl} className='group flex min-w-0 items-center gap-2.5'>
      <span className='flex size-7 shrink-0 items-center justify-center transition-transform duration-300 group-hover:-rotate-6 motion-reduce:group-hover:rotate-0'>
        {logoContent}
      </span>
      <span
        className='font-heading flex max-w-48 items-baseline gap-1.5 truncate text-base font-bold tracking-wide'
        title={displaySiteName}
      >
        {loading ? (
          <Skeleton className='h-4 w-16' />
        ) : (
          <>
            <span className='truncate'>{displaySiteName}</span>
            <span
              aria-hidden
              className='bg-primary inline-block size-1.5 shrink-0 rounded-full transition-transform duration-300 group-hover:scale-150'
            />
          </>
        )}
      </span>
    </Link>
  )

  const backToDashboard = (
    <Button
      variant='ghost'
      size='sm'
      render={
        <Link to='/dashboard/$section' params={{ section: 'overview' }} />
      }
    >
      <ArrowLeftIcon data-icon='inline-start' />
      {t('Back to dashboard')}
    </Button>
  )

  let accountContent: ReactNode = null
  if (showAuthButtons) {
    if (loading) {
      accountContent = <Skeleton className='h-8 w-24 rounded-lg' />
    } else if (isAuthenticated) {
      accountContent = <ProfileDropdown />
    } else {
      accountContent = (
        <Button size='sm' render={<Link to='/sign-in' />}>
          {t('Sign in')} / {t('Sign up')}
        </Button>
      )
    }
  }

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,backdrop-filter] duration-300',
        scrolled
          ? 'bg-background/80 border-border/70 backdrop-blur-md'
          : 'border-transparent',
        props.className
      )}
    >
      <div className='mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 md:px-6'>
        <div className='flex min-w-0 items-center gap-2'>
          {props.leftContent ?? (isHome ? brand : backToDashboard)}
        </div>

        {isHome && props.showHomeSectionLinks && (
          <nav
            aria-label={t('Header navigation')}
            className='home-nav hidden items-center gap-7 md:flex'
          >
            <a className='home-nav__link' href='#home-connect'>
              {t('See all models')}
            </a>
            <a className='home-nav__link' href='#home-features'>
              {t('Why choose us')}
            </a>
            <a className='home-nav__link' href='#home-quick-start'>
              {t('Quick start')}
            </a>
          </nav>
        )}

        <div className='flex shrink-0 items-center gap-2'>
          {props.rightContent ? (
            <>
              {props.rightContent}
              {showThemeSwitch && <ThemeToggleButton />}
            </>
          ) : (
            <>
              {/* Other public pages already offer "Back to dashboard" on the left. */}
              {isHome && (
                <Button
                  variant={isAuthenticated ? 'default' : 'outline'}
                  size='sm'
                  render={
                    <Link
                      to='/dashboard/$section'
                      params={{ section: 'overview' }}
                    />
                  }
                >
                  {t('Open dashboard')}
                </Button>
              )}
              {showThemeSwitch && <ThemeToggleButton />}
              {accountContent}
            </>
          )}
        </div>
      </div>
    </header>
  )
}
