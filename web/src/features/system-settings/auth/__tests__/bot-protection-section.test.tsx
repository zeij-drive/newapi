/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createInstance, type i18n } from 'i18next'
import { useState } from 'react'
import { I18nextProvider } from 'react-i18next'
import { beforeEach, describe, expect, it } from 'vitest'

import zh from '@/i18n/locales/zh.json'

import { SettingsPageProvider } from '../../components/settings-page-context'
import { BotProtectionSection } from '../bot-protection-section'

const defaultValues = {
  TurnstileCheckEnabled: false,
  TurnstileSiteKey: '',
  TurnstileSecretKey: '',
  CaptchaProvider: 'turnstile' as const,
  CapAPIEndpoint: '',
  CapSecretKey: '',
}

let testI18n: i18n

function Fixture() {
  const [actionsContainer, setActionsContainer] =
    useState<HTMLDivElement | null>(null)
  const [queryClient] = useState(() => new QueryClient())

  return (
    <I18nextProvider i18n={testI18n}>
      <QueryClientProvider client={queryClient}>
        <div ref={setActionsContainer} />
        <SettingsPageProvider actionsContainer={actionsContainer}>
          <BotProtectionSection defaultValues={defaultValues} />
        </SettingsPageProvider>
      </QueryClientProvider>
    </I18nextProvider>
  )
}

beforeEach(async () => {
  testI18n = createInstance()
  await testI18n.init({
    lng: 'en',
    fallbackLng: 'en',
    resources: { en: { translation: {} }, zh },
    interpolation: { escapeValue: false },
  })
})

describe('BotProtectionSection', () => {
  it('shows Cap settings and allows selecting Cap Verify', async () => {
    const user = userEvent.setup()
    render(<Fixture />)

    expect(screen.getByLabelText('Cap API endpoint')).toBeInTheDocument()
    expect(screen.getByLabelText('Cap secret key')).toHaveAttribute(
      'type',
      'password'
    )

    await user.click(screen.getByRole('combobox'))
    await user.click(screen.getByRole('option', { name: 'Cap Verify' }))

    expect(screen.getByRole('combobox')).toHaveTextContent('Cap Verify')
  })
})
