import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ThemeProvider } from '@/context/theme-provider'
import { STATUS_QUERY_KEY } from '@/lib/status-query'

import { UiPreview } from '..'

async function renderPreview() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  queryClient.setQueryData(STATUS_QUERY_KEY, { system_name: 'New API' })
  const router = createRouter({
    routeTree: createRootRoute({ component: UiPreview }),
    history: createMemoryHistory({ initialEntries: ['/ui-preview'] }),
    context: { queryClient },
  })
  await router.load()

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <RouterProvider router={router} />
      </ThemeProvider>
    </QueryClientProvider>
  )
}

describe('UI preview', () => {
  it('updates request metrics and chart when the usage range changes', async () => {
    await renderPreview()

    expect(
      within(screen.getByRole('region', { name: 'Usage summary' })).getByText(
        '28,412'
      )
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: 'Requests over the last 7 days' })
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: '30 days' }))

    expect(
      within(screen.getByRole('region', { name: 'Usage summary' })).getByText(
        '103,872'
      )
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: 'Requests over the last 30 days' })
    ).toBeInTheDocument()
  })

  it('shows an empty state when request search has no matches', async () => {
    await renderPreview()

    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Search requests' }),
      {
        target: { value: 'missing-model' },
      }
    )

    const recentRequests = screen.getByRole('region', {
      name: 'Recent requests',
    })
    expect(
      within(recentRequests).getByText('No requests match this search.')
    ).toBeInTheDocument()
  })
})
