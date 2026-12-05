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
  PulseIcon as Activity,
  ChatCircleIcon as Chat,
  CubeIcon as Box,
  ClipboardTextIcon as ClipboardList,
  CodeIcon as Code,
  CreditCardIcon as CreditCard,
  FileTextIcon as FileText,
  GiftIcon as Gift,
  KeyIcon as Key,
  SquaresFourIcon as LayoutDashboard,
  ListChecksIcon as ListTodo,
  PlugIcon as PlugZap,
  BroadcastIcon as Radio,
  HardDrivesIcon as ServerCog,
  ShieldCheckIcon as ShieldCheck,
  TicketIcon as Ticket,
  UserIcon as User,
  UsersIcon as Users,
  WalletIcon as Wallet,
  FlowArrowIcon as Workflow,
} from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'

import { getSystemSettingsNavGroups } from '@/components/layout/config/system-settings.config'
import type { SidebarData } from '@/components/layout/types'
import { getDashboardSectionNavItems } from '@/features/dashboard/section-registry'
import { getModelsSectionNavItems } from '@/features/models/section-registry'
import { ROLE } from '@/lib/roles'
import { useAuthStore } from '@/stores/auth-store'

/**
 * Root navigation groups for the application sidebar.
 *
 * These routes are shared across the authenticated console. Public "Site"
 * links are prepended by the sidebar itself (see `SiteNavGroup`).
 */
export function useSidebarData(): SidebarData {
  const { t } = useTranslation()
  const userRole = useAuthStore((state) => state.auth.user?.role)
  const isAdmin = (userRole ?? ROLE.GUEST) >= ROLE.ADMIN
  const dashboardItems = getDashboardSectionNavItems(t, { isAdmin }).filter(
    (item) => item.url !== '/dashboard/overview'
  )
  const modelItems = getModelsSectionNavItems(t).map((item) =>
    item.url === '/models/metadata' ? { ...item, title: t('Metadata') } : item
  )
  const systemSettingsItems = getSystemSettingsNavGroups(t)[0]?.items ?? []

  return {
    navGroups: [
      {
        // The sidebar appends the public site links (model square,
        // rankings…) to this group — see `SiteNavLinks`.
        id: 'site',
        title: t('Site'),
        items: [
          {
            title: t('My dashboard'),
            url: '/dashboard/overview',
            icon: Activity,
          },
        ],
      },
      {
        id: 'general',
        title: t('General'),
        items: [
          {
            title: t('Dashboard'),
            items: dashboardItems,
            icon: LayoutDashboard,
          },
          {
            title: t('Chat'),
            type: 'chat-presets',
            icon: Chat,
          },
          {
            title: t('Playground'),
            url: '/playground',
            icon: Code,
          },
          {
            title: t('API Keys'),
            url: '/keys',
            icon: Key,
          },
          {
            title: t('Usage Logs'),
            url: '/usage-logs/common',
            icon: FileText,
          },
          {
            title: t('Audit Logs'),
            url: '/usage-logs/audit',
            icon: ClipboardList,
          },
          {
            title: t('Channel status'),
            url: '/channel-status',
            icon: Radio,
          },
          {
            title: t('Infinite Canvas'),
            url: '/infinite-canvas',
            icon: Workflow,
          },
          {
            title: t('Task Logs'),
            url: '/usage-logs/task',
            activeUrls: ['/usage-logs/drawing'],
            configUrls: ['/usage-logs/drawing', '/usage-logs/task'],
            icon: ListTodo,
          },
        ],
      },
      {
        id: 'personal',
        title: t('Personal'),
        items: [
          {
            title: t('Wallet'),
            url: '/wallet',
            icon: Wallet,
          },
          {
            title: t('Profile'),
            url: '/profile',
            icon: User,
          },
          {
            title: t('Security & Access'),
            url: '/security',
            icon: ShieldCheck,
          },
        ],
      },
      {
        id: 'admin',
        title: t('Admin'),
        items: [
          {
            title: t('Channels'),
            url: '/channels',
            icon: Radio,
          },
          {
            title: t('Model management'),
            items: modelItems,
            icon: Box,
          },
          {
            title: t('Users'),
            url: '/users',
            icon: Users,
          },
          {
            title: t('Redemption Codes'),
            url: '/redemption-codes',
            icon: Ticket,
          },
          {
            title: t('Invitation rewards'),
            url: '/system-settings/billing/affiliate-rewards',
            icon: Gift,
            requiredRole: ROLE.SUPER_ADMIN,
          },
          {
            title: t('Subscriptions'),
            url: '/subscriptions',
            icon: CreditCard,
          },
          {
            title: t('System Info'),
            url: '/system-info',
            icon: ServerCog,
            requiredRole: ROLE.SUPER_ADMIN,
          },
          {
            title: t('Task Plugins'),
            url: '/task-plugins',
            icon: PlugZap,
            requiredRole: ROLE.SUPER_ADMIN,
          },
          ...systemSettingsItems,
        ],
      },
    ],
  }
}
