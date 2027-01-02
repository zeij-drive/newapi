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
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getHomeApiBase } from '../../../lib/api-base'
import { QuickStart } from '../quick-start'

const clipboardMocks = vi.hoisted(() => ({
  writeText: vi.fn<(text: string) => Promise<boolean>>(),
}))

vi.mock('@/lib/copy-to-clipboard', () => ({
  copyToClipboard: clipboardMocks.writeText,
}))

const apiBase = 'https://example.test/api/v1'

describe('quick start requests', () => {
  beforeEach(() => {
    clipboardMocks.writeText.mockReset().mockResolvedValue(true)
  })

  it('shows and copies the normalized API base address', async () => {
    const user = userEvent.setup()
    render(<QuickStart apiBase={apiBase} docsUrl='/docs' />)

    expect(screen.getByLabelText('API base URL')).toHaveTextContent(apiBase)
    await user.click(screen.getByRole('button', { name: 'Copy API URL' }))

    expect(clipboardMocks.writeText).toHaveBeenCalledWith(apiBase)
    expect(screen.getByRole('button', { name: 'Copied' })).toBeVisible()
  })

  it.each([
    {
      label: 'Chat',
      path: '/v1/chat/completions',
      auth: 'Authorization: Bearer $NEW_API_KEY',
      body: '"messages":',
    },
    {
      label: 'Responses API',
      path: '/v1/responses',
      auth: 'Authorization: Bearer $NEW_API_KEY',
      body: '"input":',
    },
    {
      label: 'Claude Messages',
      path: '/v1/messages',
      auth: 'x-api-key: $NEW_API_KEY',
      body: '"max_tokens": 1024',
    },
    {
      label: 'Gemini generateContent',
      path: '/v1beta/models/YOUR_MODEL_ID:generateContent',
      auth: 'x-goog-api-key: $NEW_API_KEY',
      body: '"contents":',
    },
  ])(
    'selecting $label displays its endpoint, authentication, and body',
    async ({ label, path, auth, body }) => {
      const user = userEvent.setup()
      render(<QuickStart apiBase={apiBase} docsUrl='/docs' />)

      await user.click(screen.getByRole('tab', { name: label }))

      expect(
        screen.getByRole('tab', { name: label, selected: true })
      ).toBeVisible()
      const request = screen.getByLabelText('cURL')
      expect(request).toHaveTextContent(`https://example.test/api${path}`)
      expect(request).toHaveTextContent(auth)
      expect(request).toHaveTextContent(body)
      expect(request).toHaveAttribute('tabindex', '0')
      expect(
        screen.getByRole('group', { name: 'API Requests' })
      ).toContainElement(request)
    }
  )

  it('keeps the request panels in one stable viewport when switching protocols', async () => {
    const user = userEvent.setup()
    render(<QuickStart apiBase={apiBase} docsUrl='/docs' />)

    const viewport = screen.getByRole('group', { name: 'API Requests' })
    expect(viewport).toHaveClass('home-request-demo__viewport')

    await user.click(screen.getByRole('tab', { name: 'Responses API' }))

    const request = screen.getByLabelText('cURL')
    expect(viewport).toContainElement(request)
    expect(request.closest('[role="tabpanel"]')).toHaveClass(
      'home-request-demo__panel'
    )
  })

  it('lets keyboard users select Responses and focus the scrollable request', async () => {
    const user = userEvent.setup()
    render(<QuickStart apiBase={apiBase} docsUrl='/docs' />)

    await user.click(screen.getByRole('tab', { name: 'Chat' }))
    await user.keyboard('{ArrowRight}{Enter}')

    expect(
      screen.getByRole('tab', { name: 'Responses API', selected: true })
    ).toHaveFocus()
    const request = screen.getByLabelText('cURL')
    expect(request).toHaveTextContent('https://example.test/api/v1/responses')
    expect(request).toHaveClass('overflow-x-auto')
  })

  it('copies the currently selected complete Claude request', async () => {
    const user = userEvent.setup()
    render(<QuickStart apiBase={apiBase} docsUrl='/docs' />)

    await user.click(screen.getByRole('tab', { name: 'Claude Messages' }))
    const request = screen.getByLabelText('cURL')
    await user.click(screen.getByRole('button', { name: 'Copy code' }))

    expect(clipboardMocks.writeText).toHaveBeenCalledWith(request.textContent)
    expect(request).toHaveTextContent('anthropic-version: 2023-06-01')
    expect(request).not.toHaveTextContent('Bearer')
    expect(screen.getByRole('button', { name: 'Copied' })).toBeVisible()

    await user.click(screen.getByRole('tab', { name: 'Chat' }))
    await user.click(screen.getByRole('button', { name: 'Copy code' }))
    expect(clipboardMocks.writeText).toHaveBeenLastCalledWith(
      screen.getByLabelText('cURL').textContent
    )
  })

  it('keeps long request URLs horizontally scrollable on narrow layouts', () => {
    render(
      <QuickStart
        apiBase={`https://gateway.example.test/${'very-long-path/'.repeat(10)}v1`}
        docsUrl='/docs'
      />
    )

    const request = screen.getByLabelText('cURL')
    expect(request).toHaveClass('overflow-x-auto')
    expect(request.textContent).toContain(
      `https://gateway.example.test/${'very-long-path/'.repeat(10)}v1/chat/completions`
    )
  })

  it('uses the supplied current-origin base when no server address exists', () => {
    render(<QuickStart apiBase={getHomeApiBase(undefined)} docsUrl='/docs' />)

    expect(screen.getByLabelText('API base URL')).toHaveTextContent(
      `${window.location.origin}/v1`
    )
  })

  it('hides the API reference link when documentation is not configured', () => {
    render(<QuickStart apiBase={apiBase} />)

    expect(screen.queryByRole('link', { name: 'API reference' })).toBeNull()
  })
})
