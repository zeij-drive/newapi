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
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ConsolePublicPageContext } from '@/context/console-public-page'

import { Pricing } from '..'

const pricingMocks = vi.hoisted(() => ({
  usePricingData: vi.fn(),
  useFilters: vi.fn(),
}))

vi.mock('../hooks/use-pricing-data', () => ({
  usePricingData: pricingMocks.usePricingData,
}))

vi.mock('../hooks/use-filters', () => ({
  useFilters: pricingMocks.useFilters,
}))

vi.mock('../components', () => ({
  EmptyState: () => <div data-testid='pricing-empty-state' />,
  LoadingSkeleton: () => <div data-testid='pricing-loading-skeleton' />,
  ModelCardGrid: () => null,
  ModelDetailsDrawer: () => null,
  PricingSidebar: (props: { className?: string }) => (
    <aside data-testid='pricing-filters' className={props.className} />
  ),
  PricingTable: () => null,
  PricingToolbar: () => null,
  SearchBar: () => null,
}))

function pricingFilterState() {
  return {
    searchInput: '',
    sortBy: 'name',
    vendorFilter: 'all',
    groupFilter: 'all',
    quotaTypeFilter: 'all',
    endpointTypeFilter: 'all',
    tagFilter: 'all',
    tokenUnit: 'M',
    viewMode: 'card',
    showRechargePrice: false,
    setSearchInput: vi.fn(),
    setSortBy: vi.fn(),
    setVendorFilter: vi.fn(),
    setGroupFilter: vi.fn(),
    setQuotaTypeFilter: vi.fn(),
    setEndpointTypeFilter: vi.fn(),
    setTagFilter: vi.fn(),
    setTokenUnit: vi.fn(),
    setViewMode: vi.fn(),
    setShowRechargePrice: vi.fn(),
    filteredModels: [],
    hasActiveFilters: false,
    activeFilterCount: 0,
    availableTags: [],
    clearFilters: vi.fn(),
    clearSearch: vi.fn(),
  }
}

function renderPricing(isLoading: boolean) {
  pricingMocks.usePricingData.mockReturnValue({
    models: [],
    vendors: [],
    groupRatio: {},
    usableGroup: {},
    endpointMap: {},
    autoGroups: [],
    isLoading,
    priceRate: 1,
    usdExchangeRate: 1,
  })
  pricingMocks.useFilters.mockReturnValue(pricingFilterState())

  return render(
    <ConsolePublicPageContext.Provider value>
      <Pricing />
    </ConsolePublicPageContext.Provider>
  )
}

afterEach(() => {
  cleanup()
})

beforeEach(() => {
  pricingMocks.usePricingData.mockReset()
  pricingMocks.useFilters.mockReset()
})

describe('model square scrolling', () => {
  it.each([false, true])(
    'keeps the console model square scrollable when loading is %s',
    (isLoading) => {
      renderPricing(isLoading)

      const pageScrollRegion = screen.getByRole('region', {
        name: 'Model Square',
      })
      expect(pageScrollRegion).toHaveAttribute(
        'data-scroll-behavior',
        'scrollable'
      )
      expect(pageScrollRegion).toHaveClass(
        'min-h-0',
        'flex-1',
        'overflow-y-auto'
      )

      if (!isLoading) {
        expect(screen.getByTestId('pricing-filters')).toHaveClass(
          'overflow-y-auto',
          'top-4'
        )
      }
      expect(
        screen.getByTestId(
          isLoading ? 'pricing-loading-skeleton' : 'pricing-empty-state'
        )
      ).toBeInTheDocument()
    }
  )
})
