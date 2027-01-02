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
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { Care } from '../care'

const careMocks = vi.hoisted(() => ({
  status: null as Record<string, unknown> | null,
  links: [] as Array<{ href: string; requiresAuth?: boolean }>,
}))

vi.mock('@tanstack/react-router', () => ({
  Link: (props: { to: string; children: ReactNode; className?: string }) => (
    <a href={props.to} className={props.className}>
      {props.children}
    </a>
  ),
}))

vi.mock('@/components/animate-in-view', () => ({
  AnimateInView: (props: { children: ReactNode }) => props.children,
}))

vi.mock('@/features/home/components/uptime-counter', () => ({
  UptimeCounter: () => null,
}))

vi.mock('@/hooks/use-top-nav-links', () => ({
  useTopNavLinks: () => careMocks.links,
}))

vi.mock('@/hooks/use-status', () => ({
  useStatus: () => ({ status: careMocks.status }),
}))

describe('home account benefits', () => {
  afterEach(() => {
    careMocks.status = null
    careMocks.links = []
  })

  it('keeps rankings as text when the site disables rankings', () => {
    careMocks.links = []

    render(<Care isAuthenticated={false} />)

    expect(screen.getByText('Rankings')).toBeVisible()
    expect(
      screen.queryByRole('link', { name: /rankings/i })
    ).not.toBeInTheDocument()
  })

  it('keeps rankings navigation intact for guests when authentication is required', async () => {
    const user = userEvent.setup()
    careMocks.links = [{ href: '/rankings', requiresAuth: true }]

    render(<Care isAuthenticated={false} />)

    const rankingsLink = screen.getByRole('link', { name: /rankings/i })
    expect(rankingsLink).toHaveAttribute('href', '/rankings')
    await user.tab()
    await user.tab()
    expect(rankingsLink).toHaveFocus()
  })

  it('fills two columns on desktop when the site disables invite rewards', () => {
    careMocks.status = { affiliate_reward_enabled: false }

    render(<Care isAuthenticated={false} />)

    const list = screen.getByRole('list')
    expect(list).toHaveClass('sm:grid-cols-2')
    expect(list).not.toHaveClass('sm:grid-cols-3')
  })

  it('hides invite rewards when the site disables the program', () => {
    careMocks.status = { affiliate_reward_enabled: false }

    render(<Care isAuthenticated={false} />)

    expect(screen.queryByText('Invite rewards')).not.toBeInTheDocument()
    expect(
      screen.queryByText(
        'Earn rewards when users join through your referral link. Transfer accumulated rewards to your balance anytime.'
      )
    ).not.toBeInTheDocument()
  })
})
