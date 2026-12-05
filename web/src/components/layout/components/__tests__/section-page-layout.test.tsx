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

import { SectionPageLayout } from '../section-page-layout'

describe('section page layout', () => {
  it('exposes the page title as the primary heading and scroll-region name', () => {
    render(
      <SectionPageLayout>
        <SectionPageLayout.Title>API keys</SectionPageLayout.Title>
        <SectionPageLayout.Content>
          <p>Key list</p>
        </SectionPageLayout.Content>
      </SectionPageLayout>
    )

    expect(
      screen.getByRole('heading', { level: 1, name: 'API keys' })
    ).toBeVisible()
    expect(screen.getByRole('region', { name: 'API keys' })).toHaveAttribute(
      'data-scroll-behavior',
      'scrollable'
    )
  })

  it('marks fixed tables as contained scrolling regions', () => {
    render(
      <SectionPageLayout fixedContent>
        <SectionPageLayout.Title>Usage logs</SectionPageLayout.Title>
        <SectionPageLayout.Content>
          <p>Usage table</p>
        </SectionPageLayout.Content>
      </SectionPageLayout>
    )

    expect(screen.getByRole('region', { name: 'Usage logs' })).toHaveAttribute(
      'data-scroll-behavior',
      'contained'
    )
  })
})
