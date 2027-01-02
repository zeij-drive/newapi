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
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterContextProvider,
} from '@tanstack/react-router'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { STATUS_QUERY_KEY } from '@/lib/status-query'
import { useSystemConfigStore } from '@/stores/system-config-store'

import { PublicHeader, type PublicHeaderProps } from '../public-header'

let client: QueryClient

beforeEach(() => {
  client = new QueryClient()
  client.setQueryData(STATUS_QUERY_KEY, { register_enabled: true })
  useSystemConfigStore.getState().setLoading(false)
})

afterEach(() => {
  client.clear()
  useSystemConfigStore.setState(useSystemConfigStore.getInitialState(), true)
  useSystemConfigStore.persist.clearStorage()
})

function renderHeader(props: PublicHeaderProps = {}, path = '/') {
  const router = createRouter({
    routeTree: createRootRoute(),
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  render(
    <QueryClientProvider client={client}>
      <RouterContextProvider router={router}>
        <PublicHeader {...props} />
      </RouterContextProvider>
    </QueryClientProvider>
  )
}

describe('public header', () => {
  it('links to the model catalog and the two home page sections', () => {
    renderHeader({ showHomeSectionLinks: true })

    const nav = within(
      screen.getByRole('navigation', { name: 'Header navigation' })
    )
    expect(nav.getByRole('link', { name: 'Models' })).toHaveAttribute(
      'href',
      '/pricing'
    )
    expect(nav.getByRole('link', { name: 'Quick start' })).toHaveAttribute(
      'href',
      '#home-quick-start'
    )
    expect(nav.getByRole('link', { name: 'Account services' })).toHaveAttribute(
      'href',
      '#home-customer-benefits'
    )
  })

  it('keeps the fixed home actions row separate from section navigation', () => {
    renderHeader({ showHomeSectionLinks: true })

    const nav = screen.getByRole('navigation', { name: 'Header navigation' })
    const actionsRow = nav.previousElementSibling
    expect(actionsRow).not.toBeNull()
    expect(actionsRow).toContainElement(
      screen.getByRole('button', { name: 'Open dashboard' })
    )
    expect(actionsRow).not.toContainElement(nav)
    expect(nav.parentElement).toBe(actionsRow?.parentElement)
  })

  it('tabs through both section links after the model catalog', async () => {
    const user = userEvent.setup()
    renderHeader({ showHomeSectionLinks: true })

    screen.getByRole('link', { name: 'Models' }).focus()
    await user.tab()
    expect(screen.getByRole('link', { name: 'Quick start' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('link', { name: 'Account services' })).toHaveFocus()
  })

  it('keeps both section links when the model catalog is disabled', () => {
    renderHeader({ showHomeSectionLinks: true, showModelsLink: false })

    const nav = within(screen.getByRole('navigation'))
    expect(nav.queryByRole('link', { name: 'Models' })).not.toBeInTheDocument()
    expect(nav.getByRole('link', { name: 'Quick start' })).toBeVisible()
    expect(nav.getByRole('link', { name: 'Account services' })).toBeVisible()
  })

  it('omits section links on a custom home page without sections', () => {
    renderHeader()

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Open dashboard' })
    ).toHaveAttribute('href', '/dashboard/overview')
  })

  it('offers a return to the dashboard instead of home sections on other pages', () => {
    renderHeader({ showHomeSectionLinks: true }, '/about')

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Back to dashboard' })
    ).toHaveAttribute('href', '/dashboard/overview')
  })

  it('includes the registration hint for guests when sign-up is available', () => {
    renderHeader()

    expect(
      screen.getByRole('button', { name: /Sign in.*Sign up/ })
    ).toHaveAttribute('href', '/sign-in')
  })

  it.each([{ register_enabled: false }, { self_use_mode_enabled: true }])(
    'offers sign-in without registration when the site sets %o',
    (status) => {
      client.setQueryData(STATUS_QUERY_KEY, status)
      renderHeader()

      expect(screen.getByRole('button', { name: 'Sign in' })).toHaveAttribute(
        'href',
        '/sign-in'
      )
      expect(screen.queryByText(/Sign up/)).not.toBeInTheDocument()
    }
  )
})
