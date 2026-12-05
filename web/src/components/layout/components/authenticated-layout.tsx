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
import { AnimatedOutlet } from '@/components/page-transition'
import { SkipToMain } from '@/components/skip-to-main'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { LayoutProvider } from '@/context/layout-provider'
import { SearchProvider } from '@/context/search-provider'
import { SystemAnnouncementPrompt } from '@/features/dashboard/components/overview/system-announcement-prompt'
import { getCookie } from '@/lib/cookies'
import { cn } from '@/lib/utils'

import { AppHeader } from './app-header'
import { AppSidebar } from './app-sidebar'

type AuthenticatedLayoutProps = {
  children?: React.ReactNode
}

export function AuthenticatedLayout(props: AuthenticatedLayoutProps) {
  const defaultOpen = getCookie('sidebar_state') !== 'false'

  // Keep the workspace on a neutral frame while each page sits on an
  // inset surface. The shell owns the only page-level scroll boundary.
  return (
    <LayoutProvider>
      <SearchProvider>
        <SystemAnnouncementPrompt />
        <SidebarProvider
          defaultOpen={defaultOpen}
          className='bg-sidebar h-svh min-h-0 overflow-hidden'
        >
          <SkipToMain />
          <AppSidebar />
          <SidebarInset
            id='main-content'
            tabIndex={-1}
            className={cn(
              '@container/content',
              'h-svh min-h-0 overflow-hidden bg-card',
              'peer-data-[variant=inset]:h-[calc(100svh-(var(--spacing)*4))]'
            )}
          >
            <AppHeader />
            <div className='flex min-h-0 flex-1 flex-col'>
              {props.children ?? <AnimatedOutlet />}
            </div>
          </SidebarInset>
        </SidebarProvider>
      </SearchProvider>
    </LayoutProvider>
  )
}
