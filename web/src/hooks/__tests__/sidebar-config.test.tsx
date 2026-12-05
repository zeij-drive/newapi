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
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { resolveSidebarView } from '@/components/layout/lib/sidebar-view-registry'
import { checkIsActive } from '@/components/layout/lib/url-utils'
import {
  parseSidebarModulesAdmin,
  serializeSidebarModulesAdmin,
} from '@/features/system-settings/maintenance/config'
import { ROLE } from '@/lib/roles'
import { useAuthStore } from '@/stores/auth-store'

import { useSidebarConfig } from '../use-sidebar-config'
import { useSidebarData } from '../use-sidebar-data'

beforeEach(() => {
  vi.stubGlobal('localStorage', {
    getItem: () => null,
    setItem: () => undefined,
    removeItem: () => undefined,
  })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  useAuthStore.getState().auth.reset()
})

function sidebarFor(
  admin?: object,
  user?: object,
  canConfigure = true,
  role: number = ROLE.USER
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  client.setQueryData(['status'], {
    SidebarModulesAdmin: admin ? JSON.stringify(admin) : '',
  })
  useAuthStore.getState().auth.setUser({
    id: 1,
    username: 'alice',
    role,
    permissions: { sidebar_settings: canConfigure },
    sidebar_modules: user ? JSON.stringify(user) : '',
  })
  function Wrapper(props: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>
        {props.children}
      </QueryClientProvider>
    )
  }
  const result = renderHook(
    () => useSidebarConfig(useSidebarData().navGroups),
    { wrapper: Wrapper }
  )
  return result
}

describe('security sidebar visibility', () => {
  it('old configurations show Security & Access immediately after Profile and keep API Keys', () => {
    const { result } = sidebarFor(
      { personal: { enabled: true, personal: true, topup: true } },
      { personal: { enabled: true, personal: true } }
    )
    expect(
      result.current
        .find((group) => group.id === 'personal')
        ?.items.map((item) => item.title)
    ).toEqual(['Wallet', 'Profile', 'Security & Access'])
    expect(
      result.current
        .flatMap((group) => group.items)
        .some((item) => item.title === 'API Keys')
    ).toBe(true)
  })
  it.each([
    [{ personal: { enabled: true, security: false } }, undefined],
    [{ personal: { enabled: false } }, { personal: { security: true } }],
    [undefined, { personal: { enabled: true, security: false } }],
    [undefined, { personal: { enabled: false } }],
  ])(
    'admin or user disablement hides Security & Access (%j, %j)',
    (admin, user) => {
      const { result } = sidebarFor(admin, user)
      expect(
        result.current
          .flatMap((group) => group.items)
          .some((item) => item.title === 'Security & Access')
      ).toBe(false)
    }
  )
  it('users without sidebar configuration permission retain the admin view', () => {
    const { result } = sidebarFor(
      undefined,
      { personal: { security: false } },
      false
    )
    expect(
      result.current
        .flatMap((group) => group.items)
        .some((item) => item.title === 'Security & Access')
    ).toBe(true)
  })
})

describe('audit log sidebar entry', () => {
  it('admin settings default Audit Logs to visible and preserve its independent toggle when saved', () => {
    const config = parseSidebarModulesAdmin(
      '{"console":{"enabled":true,"log":true}}'
    )
    expect(config.console.audit).toBe(true)
    config.console.audit = false
    const saved = parseSidebarModulesAdmin(serializeSidebarModulesAdmin(config))
    const { result } = sidebarFor(saved)
    const titles = result.current
      .flatMap((group) => group.items)
      .map((item) => item.title)
    expect(titles).not.toContain('Audit Logs')
    expect(titles).toContain('Usage Logs')
  })

  it('legacy configurations show a separate Audit Logs link immediately after Usage Logs', () => {
    const { result } = sidebarFor(
      { console: { enabled: true, log: true } },
      { console: { enabled: true, log: true } }
    )
    const items =
      result.current.find((group) => group.id === 'general')?.items ?? []
    const usageIndex = items.findIndex((item) => item.title === 'Usage Logs')
    expect(items[usageIndex + 1]).toMatchObject({
      title: 'Audit Logs',
      url: '/usage-logs/audit',
    })
    const selected = items.filter((item) =>
      checkIsActive('/usage-logs/audit', item)
    )
    expect(selected.map((item) => item.title)).toEqual(['Audit Logs'])
  })

  it.each([
    [{ console: { enabled: true, audit: false } }, undefined],
    [{ console: { enabled: false } }, { console: { audit: true } }],
    [undefined, { console: { enabled: true, audit: false } }],
    [undefined, { console: { enabled: false } }],
  ])(
    'admin and personal visibility rules can hide Audit Logs (%j, %j)',
    (admin, user) => {
      const { result } = sidebarFor(admin, user)
      expect(
        result.current
          .flatMap((group) => group.items)
          .some((item) => item.title === 'Audit Logs')
      ).toBe(false)
    }
  )

  it('hiding Usage Logs does not hide the independently configured Audit Logs entry', () => {
    const { result } = sidebarFor({ console: { enabled: true, log: false } })
    const titles = result.current
      .flatMap((group) => group.items)
      .map((item) => item.title)
    expect(titles).not.toContain('Usage Logs')
    expect(titles).toContain('Audit Logs')
  })
})

describe('infinite canvas sidebar entry', () => {
  it('shows Infinite Canvas by default', () => {
    const { result } = sidebarFor()
    expect(result.current.flatMap((group) => group.items)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          title: 'Infinite Canvas',
          url: '/infinite-canvas',
        }),
      ])
    )
  })

  it('hides Infinite Canvas when an administrator disables it', () => {
    const { result } = sidebarFor({
      console: { enabled: true, infinite_canvas: false },
    })
    expect(result.current.flatMap((group) => group.items)).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ url: '/infinite-canvas' }),
      ])
    )
  })
})

describe('invitation rewards sidebar entry', () => {
  it('shows the invitation rewards route by default and hides it when disabled', () => {
    const { result: defaultResult } = sidebarFor()
    expect(
      defaultResult.current.find((group) => group.id === 'admin')?.items
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          title: 'Invitation rewards',
          url: '/system-settings/billing/affiliate-rewards',
        }),
      ])
    )

    const config = parseSidebarModulesAdmin(
      '{"admin":{"enabled":true,"affiliate_rewards":false}}'
    )
    expect(config.admin.affiliate_rewards).toBe(false)
    const saved = parseSidebarModulesAdmin(serializeSidebarModulesAdmin(config))
    const { result: disabledResult } = sidebarFor(saved)
    expect(
      disabledResult.current
        .find((group) => group.id === 'admin')
        ?.items.some((item) => item.title === 'Invitation rewards')
    ).toBe(false)
  })
})

describe('shared console sidebar navigation', () => {
  it('keeps analytics, model sections, and system settings in the authenticated navigation', () => {
    const { result } = sidebarFor(undefined, undefined, true, ROLE.ADMIN)
    const groups = result.current
    const generalItems = groups.find((group) => group.id === 'general')?.items
    const dashboard = generalItems?.find((item) => item.title === 'Dashboard')
    const models = groups
      .find((group) => group.id === 'admin')
      ?.items.find((item) => item.title === 'Model management')
    const adminItems = groups.find((group) => group.id === 'admin')?.items ?? []

    expect(dashboard?.items?.map((item) => item.url)).toEqual([
      '/dashboard/models',
      '/dashboard/flow',
      '/dashboard/users',
    ])
    expect(models?.items?.map((item) => item.url)).toEqual([
      '/models/metadata',
      '/models/vendors',
      '/models/deployments',
    ])
    expect(adminItems.map((item) => item.title)).toContain('Authentication')
    expect(adminItems.map((item) => item.title)).toContain('Billing & Payment')
    expect(
      adminItems
        .find((item) => item.title === 'Site & Branding')
        ?.items?.map((item) => item.url)
    ).toContain('/system-settings/site/system-info')
    expect(
      adminItems
        .flatMap((item) => item.items ?? [])
        .filter(
          (item) => item.url === '/system-settings/billing/affiliate-rewards'
        )
    ).toHaveLength(0)
  })

  it('exposes chat presets and Playground from the General group', () => {
    const { result } = sidebarFor()
    const generalItems = result.current.find(
      (group) => group.id === 'general'
    )?.items

    expect(generalItems).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ title: 'Chat', type: 'chat-presets' }),
        expect.objectContaining({ title: 'Playground', url: '/playground' }),
      ])
    )
  })

  it('keeps the root sidebar active on system settings routes', () => {
    expect(resolveSidebarView('/system-settings/site')).toBeNull()
  })
})
