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
import { ConfigDrawer } from '@/components/config-drawer'
import { LanguageSwitcher } from '@/components/language-switcher'
import { NotificationPopover } from '@/components/notification-popover'
import { Search } from '@/components/search'
import { ThemeToggleButton } from '@/components/theme-switch'
import { SystemUpdateAction } from '@/features/system-update/system-update-action'
import { useNotifications } from '@/hooks/use-notifications'

import { Header } from './header'
import { PageBreadcrumb } from './page-breadcrumb'

/**
 * Console header for the editorial shell.
 *
 * Branding, navigation and the user card live in the full-height sidebar,
 * so the header only carries orientation (sidebar toggle + breadcrumb) on
 * the left and global tools on the right.
 */
export function AppHeader() {
  const notifications = useNotifications()

  return (
    <Header>
      <div className='flex min-w-0 flex-1 items-center gap-2'>
        <span
          aria-hidden
          className='bg-border mx-0.5 hidden h-4 w-px sm:block'
        />
        <PageBreadcrumb />
      </div>

      <div className='ms-auto flex shrink-0 items-center gap-1 sm:gap-1.5'>
        <Search className='w-8 flex-none sm:w-48 lg:w-64 [&>span]:hidden sm:[&>span]:inline' />
        <SystemUpdateAction />
        <NotificationPopover
          open={notifications.popoverOpen}
          onOpenChange={notifications.setPopoverOpen}
          unreadCount={notifications.unreadCount}
          activeTab={notifications.activeTab}
          onTabChange={notifications.setActiveTab}
          notice={notifications.notice}
          announcements={notifications.announcements}
          loading={notifications.loading}
        />
        <LanguageSwitcher />
        <ThemeToggleButton />
        <ConfigDrawer />
      </div>
    </Header>
  )
}
