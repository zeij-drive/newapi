import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ConsolePublicPageContext } from '@/context/console-public-page'

import { Rankings } from '..'

const rankingsMocks = vi.hoisted(() => ({
  useRankings: vi.fn(),
}))

vi.mock('../hooks/use-rankings', () => ({
  useRankings: rankingsMocks.useRankings,
}))

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => vi.fn(),
  useSearch: () => ({ period: 'week' }),
}))

vi.mock('../components', () => ({
  MarketShareSection: () => null,
  ModelsSection: () => null,
  PulseSection: () => null,
  RankingsHero: () => null,
}))

vi.mock('../components/user-usage-section', () => ({
  UserUsageSection: () => null,
}))

afterEach(() => {
  cleanup()
  rankingsMocks.useRankings.mockReset()
})

describe('rankings page scrolling', () => {
  it('provides a scroll region inside the authenticated console shell', () => {
    rankingsMocks.useRankings.mockReturnValue({
      isLoading: true,
      data: undefined,
      error: undefined,
    })

    render(
      <ConsolePublicPageContext.Provider value>
        <Rankings />
      </ConsolePublicPageContext.Provider>
    )

    const scrollRegion = screen.getByRole('region', { name: 'Rankings' })
    expect(scrollRegion).toHaveAttribute('tabindex', '0')
    expect(scrollRegion).toHaveAttribute('data-scroll-behavior', 'scrollable')
    expect(scrollRegion).toHaveClass(
      'min-h-0',
      'flex-1',
      'overflow-y-auto',
      'touch-pan-y'
    )
  })
})
