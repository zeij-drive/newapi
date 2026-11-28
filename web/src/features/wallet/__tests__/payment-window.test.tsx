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
import { fireEvent, render, screen } from '@testing-library/react'
import { createInstance } from 'i18next'
import { I18nextProvider, initReactI18next } from 'react-i18next'
import { afterEach, expect, test, vi } from 'vitest'

import { PaymentStatusDialog } from '../components/dialogs/payment-status-dialog'
import { openPaymentWindow, submitPaymentForm } from '../lib/payment'

afterEach(() => {
  vi.restoreAllMocks()
})

test('opens a separate payment window from the confirmation click', () => {
  const paymentWindow = { opener: window } as unknown as Window
  const open = vi.spyOn(window, 'open').mockReturnValue(paymentWindow)

  expect(openPaymentWindow()).toBe(paymentWindow)
  expect(open).toHaveBeenCalledWith(
    'about:blank',
    '_blank',
    'popup=yes,width=560,height=760,resizable=yes,scrollbars=yes'
  )
  expect(paymentWindow.opener).toBeNull()
})

test('submits payment parameters into the separate payment window', () => {
  const popupDocument = document.implementation.createHTMLDocument('payment')
  const paymentWindow = { document: popupDocument } as Window
  const submittedForms: HTMLFormElement[] = []
  vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(
    function (this: HTMLFormElement) {
      submittedForms.push(this)
    }
  )

  submitPaymentForm(
    'https://pay.example/submit',
    { out_trade_no: 'order-123', amount: 10 },
    paymentWindow
  )

  expect(submittedForms).toHaveLength(1)
  expect(submittedForms[0].ownerDocument).toBe(popupDocument)
  expect(submittedForms[0].action).toBe('https://pay.example/submit')
  expect(submittedForms[0].method).toBe('post')
  expect(
    submittedForms[0].querySelector<HTMLInputElement>('[name="out_trade_no"]')
      ?.value
  ).toBe('order-123')
})

test('keeps the payment status dialog open while confirmation is pending', async () => {
  const i18n = createInstance()
  await i18n.use(initReactI18next).init({
    lng: 'en',
    resources: { en: { translation: {} } },
    interpolation: { escapeValue: false },
  })
  const onOpenChange = vi.fn()

  render(
    <I18nextProvider i18n={i18n}>
      <PaymentStatusDialog open status='waiting' onOpenChange={onOpenChange} />
    </I18nextProvider>
  )

  expect(screen.getByRole('dialog')).toHaveTextContent(
    'Keep this page open until the site shows that payment succeeded.'
  )
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
  expect(onOpenChange).not.toHaveBeenCalled()
})
