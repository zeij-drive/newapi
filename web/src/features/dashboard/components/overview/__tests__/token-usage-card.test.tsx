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
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { dateToUnixTimestamp, getNormalizedDateRange } from '@/lib/time'

import { TokenUsageCard } from '../token-usage-card'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function renderTokenUsageCard() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <TokenUsageCard />
    </QueryClientProvider>
  )
}

describe('dashboard token usage card', () => {
  it('sums token usage and refetches the selected calendar-day range', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (_url, config) => {
      const rangeLength =
        Number(config?.params?.end_timestamp) -
        Number(config?.params?.start_timestamp)
      const periodDays = rangeLength >= 6 * 24 * 60 * 60 ? 7 : 1
      return {
        data: {
          success: true,
          data: [
            { created_at: 1, quota: 800_000, token_used: periodDays },
            { created_at: 2, quota: 500_000, token_used: periodDays * 10 },
          ],
        },
      }
    })
    const user = userEvent.setup()
    renderTokenUsageCard()

    expect(await screen.findByText('11')).toBeVisible()
    const todayRange = getNormalizedDateRange(0)
    expect(api.get).toHaveBeenLastCalledWith('/api/data/self', {
      params: {
        start_timestamp: dateToUnixTimestamp(todayRange.start),
        end_timestamp: dateToUnixTimestamp(todayRange.end),
        default_time: 'hour',
      },
    })

    await user.click(screen.getByRole('tab', { name: '7 Days' }))
    expect(await screen.findByText('77')).toBeVisible()
    const weekRange = getNormalizedDateRange(6)
    expect(api.get).toHaveBeenLastCalledWith('/api/data/self', {
      params: {
        start_timestamp: dateToUnixTimestamp(weekRange.start),
        end_timestamp: dateToUnixTimestamp(weekRange.end),
        default_time: 'day',
      },
    })
  })
})
