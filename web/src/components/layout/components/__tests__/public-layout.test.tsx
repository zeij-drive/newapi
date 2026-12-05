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
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { PublicLayout } from '@/components/layout/components/public-layout'
import {
  ConsolePublicPageContext,
  shouldRenderAuthenticatedConsoleShell,
  shouldUseConsolePublicPageRoute,
  shouldUseConsolePublicPageShell,
} from '@/context/console-public-page'

describe('console shell for public model pages', () => {
  it.each(['/pricing', '/pricing/gpt-4o', '/rankings'])(
    'uses the console shell for authenticated %s routes',
    (pathname) => {
      expect(shouldUseConsolePublicPageShell(pathname, true)).toBe(true)
    }
  )

  it.each([
    ['/pricing', false],
    ['/rankings', false],
    ['/about', true],
  ])(
    'keeps %s outside the console shell when authenticated=%s',
    (pathname, isAuthenticated) => {
      expect(shouldUseConsolePublicPageShell(pathname, isAuthenticated)).toBe(
        false
      )
    }
  )

  it.each([
    ['/pricing/', true, true],
    ['/pricing/$modelId/', true, true],
    ['/rankings/', true, true],
    ['/_authenticated/dashboard/$section', true, true],
    ['/about/', true, false],
    ['/_authenticated/dashboard/$section', false, false],
  ])(
    'selects the console shell from the committed match %s',
    (routeId, isAuthenticated, expected) => {
      expect(
        shouldRenderAuthenticatedConsoleShell(routeId, isAuthenticated)
      ).toBe(expected)
    }
  )

  it('uses committed public route IDs to suppress the public header', () => {
    expect(shouldUseConsolePublicPageRoute('/pricing/$modelId/', true)).toBe(
      true
    )
    expect(shouldUseConsolePublicPageRoute('/about/', true)).toBe(false)
    expect(shouldUseConsolePublicPageRoute('/pricing/', false)).toBe(false)
  })

  it('renders public-page content inside the console without its public header', () => {
    render(
      <ConsolePublicPageContext.Provider value>
        <PublicLayout>
          <h1>Model Square</h1>
        </PublicLayout>
      </ConsolePublicPageContext.Provider>
    )

    expect(
      screen.getByRole('heading', { level: 1, name: 'Model Square' })
    ).toBeVisible()
    expect(screen.queryByRole('banner')).not.toBeInTheDocument()
  })
})
