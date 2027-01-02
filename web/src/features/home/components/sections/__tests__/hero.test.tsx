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
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { Hero } from '../hero'

vi.mock('@tanstack/react-router', () => ({
  Link: (props: {
    to: string
    params?: { section?: string }
    children: ReactNode
  }) => (
    <a
      href={
        props.params?.section
          ? props.to.replace('$section', props.params.section)
          : props.to
      }
    >
      {props.children}
    </a>
  ),
}))

vi.mock('../../flowing-lines', () => ({ FlowingLines: () => null }))

describe('landing page hero actions', () => {
  it('keeps a single accessible headline and a direct jump to quick start', () => {
    render(<Hero apiBase='https://example.test/v1' canViewModels={false} />)

    expect(screen.getByRole('heading', { level: 1 })).toHaveAccessibleName(
      'One account, One API.'
    )
    const section = screen.getByRole('region', { name: 'Quick start' })
    expect(screen.getByRole('link', { name: 'Quick start' })).toHaveAttribute(
      'href',
      `#${section.id}`
    )
    expect(screen.queryByRole('link', { name: 'See all models' })).toBeNull()
  })

  it('shows sign-up for guests when registration is enabled', () => {
    render(
      <Hero
        apiBase='https://example.test/v1'
        docsUrl='/docs'
        isAuthenticated={false}
        canRegister
      />
    )

    expect(screen.getByRole('link', { name: 'Get Started' })).toHaveAttribute(
      'href',
      '/sign-up'
    )
  })

  it('shows sign-in for guests when self-registration is unavailable', () => {
    render(
      <Hero
        apiBase='https://example.test/v1'
        docsUrl='/docs'
        isAuthenticated={false}
        canRegister={false}
      />
    )

    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/sign-in'
    )
  })

  it('opens the overview dashboard for signed-in users', () => {
    render(
      <Hero
        apiBase='https://example.test/v1'
        docsUrl='/docs'
        isAuthenticated
        canRegister={false}
      />
    )

    expect(
      screen.getByRole('link', { name: 'Open dashboard' })
    ).toHaveAttribute('href', '/dashboard/overview')
  })

  it('omits API reference when the deployment has no documentation URL', () => {
    render(
      <Hero
        apiBase='https://example.test/v1'
        isAuthenticated={false}
        canRegister
      />
    )

    expect(screen.queryByRole('link', { name: 'API reference' })).toBeNull()
  })

  it('links to pricing and embeds the normalized API base in quick start', () => {
    render(
      <Hero
        apiBase='https://example.test/api/v1'
        docsUrl='/docs'
        isAuthenticated={false}
        canRegister
      />
    )

    expect(
      screen.getByRole('link', { name: 'See all models' })
    ).toHaveAttribute('href', '/pricing')
    expect(screen.getByLabelText('API base URL')).toHaveTextContent(
      'https://example.test/api/v1'
    )
  })
})
