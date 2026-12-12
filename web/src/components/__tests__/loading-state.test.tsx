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
import { describe, expect, test } from 'vitest'

import { LoadingState } from '@/components/loading-state'

describe('LoadingState', () => {
  test('exposes a live loading status and keeps the indicator decorative', () => {
    render(<LoadingState message='Loading dashboard' />)

    expect(screen.getByRole('status')).toHaveTextContent('Loading dashboard')
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
    expect(
      screen.getByRole('status').querySelector('[aria-hidden="true"]')
    ).toBeInTheDocument()
  })

  test('renders inline loading feedback without the minimum block height', () => {
    render(<LoadingState inline message='Saving changes' size='sm' />)

    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('Saving changes')
    expect(status).toHaveClass('loading-state', 'inline-flex')
    expect(status).not.toHaveClass('min-h-[200px]')
  })
})
