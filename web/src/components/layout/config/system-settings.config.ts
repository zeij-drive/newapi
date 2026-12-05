import {
  CubeIcon as Box,
  PathIcon as Route,
  CreditCardIcon as CreditCard,
  LayoutIcon as Layout,
  GearIcon as Settings,
  ShieldIcon as Shield,
  ShieldWarningIcon as ShieldAlert,
  WrenchIcon as Wrench,
} from '@phosphor-icons/react'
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
import type { TFunction } from 'i18next'

import { getAuthSectionNavItems } from '@/features/system-settings/auth/section-registry.tsx'
import { getBillingSectionNavItems } from '@/features/system-settings/billing/section-registry.tsx'
import { getContentSectionNavItems } from '@/features/system-settings/content/section-registry.tsx'
import { getModelsSectionNavItems } from '@/features/system-settings/models/section-registry.tsx'
import { getOperationsSectionNavItems } from '@/features/system-settings/operations/section-registry.tsx'
import { getPolicySectionNavItems } from '@/features/system-settings/request-policies/section-registry'
import { getSecuritySectionNavItems } from '@/features/system-settings/security/section-registry.tsx'
import { getSiteSectionNavItems } from '@/features/system-settings/site/section-registry.tsx'
import { ROLE } from '@/lib/roles'

import type { NavGroup, SidebarView } from '../types'

/**
 * Sidebar groups for system settings. These sections live under the Admin
 * group alongside the other management pages.
 */
export function getSystemSettingsNavGroups(t: TFunction): NavGroup[] {
  return [
    {
      id: 'system-administration',
      title: t('System Administration'),
      items: [
        {
          title: t('Site & Branding'),
          icon: Settings,
          items: getSiteSectionNavItems(t),
          requiredRole: ROLE.SUPER_ADMIN,
        },
        {
          title: t('Authentication'),
          icon: Shield,
          items: getAuthSectionNavItems(t),
          requiredRole: ROLE.SUPER_ADMIN,
        },
        {
          title: t('Billing & Payment'),
          icon: CreditCard,
          items: getBillingSectionNavItems(t).filter(
            (item) => item.url !== '/system-settings/billing/affiliate-rewards'
          ),
          requiredRole: ROLE.SUPER_ADMIN,
        },
        {
          title: t('Models'),
          icon: Box,
          items: getModelsSectionNavItems(t),
          requiredRole: ROLE.SUPER_ADMIN,
        },
        {
          title: t('Request policies'),
          icon: Route,
          items: getPolicySectionNavItems(t),
          requiredRole: ROLE.SUPER_ADMIN,
        },
        {
          title: t('Security & Limits'),
          icon: ShieldAlert,
          items: getSecuritySectionNavItems(t),
          requiredRole: ROLE.SUPER_ADMIN,
        },
        {
          title: t('Console Content'),
          icon: Layout,
          items: getContentSectionNavItems(t),
          requiredRole: ROLE.SUPER_ADMIN,
        },
        {
          title: t('Operations'),
          icon: Wrench,
          items: getOperationsSectionNavItems(t),
          requiredRole: ROLE.SUPER_ADMIN,
        },
      ],
    },
  ]
}

/**
 * Retained for consumers that still inspect the settings sidebar view.
 * The authenticated console no longer switches navigation trees by route.
 */
export const SYSTEM_SETTINGS_VIEW: SidebarView = {
  id: 'system-settings',
  pathPattern: /^\/system-settings(\/|$)/,
  parent: {
    to: '/dashboard/overview',
    label: 'Back to Dashboard',
  },
  getNavGroups: getSystemSettingsNavGroups,
}
