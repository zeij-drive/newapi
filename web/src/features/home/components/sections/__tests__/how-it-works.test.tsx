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
import { render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { HowItWorks } from '../how-it-works'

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

vi.mock('@/components/animate-in-view', () => ({
  AnimateInView: (props: { children: ReactNode }) => props.children,
}))

describe('home onboarding steps', () => {
  it('shows two steps and opens the overview dashboard for signed-in users', () => {
    render(<HowItWorks isAuthenticated />)

    expect(
      screen.getByRole('heading', {
        name: 'Two steps to your first API request.',
      })
    ).toBeVisible()

    const steps = screen.getByRole('list')
    const links = within(steps).getAllByRole('link')
    expect(links).toHaveLength(2)
    expect(
      within(steps).getByRole('link', { name: /Open dashboard/ })
    ).toHaveAttribute('href', '/dashboard/overview')
  })

  it('links guests to account creation when registration is enabled', () => {
    render(<HowItWorks canRegister />)

    expect(
      screen.getByRole('link', { name: /Create an account/ })
    ).toHaveAttribute('href', '/sign-up')
  })

  it('links guests to sign-in when registration is disabled', () => {
    render(<HowItWorks canRegister={false} />)

    expect(screen.getByRole('link', { name: /Sign in/ })).toHaveAttribute(
      'href',
      '/sign-in'
    )
  })
})
