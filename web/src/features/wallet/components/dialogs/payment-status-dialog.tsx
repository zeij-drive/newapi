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
import { useTranslation } from 'react-i18next'

import { Dialog } from '@/components/dialog'
import { Button } from '@/components/ui/button'

type PaymentStatus = 'waiting' | 'success' | 'expired' | 'failed'

interface PaymentStatusDialogProps {
  open: boolean
  status: PaymentStatus
  onOpenChange: (open: boolean) => void
}

export function PaymentStatusDialog(props: PaymentStatusDialogProps) {
  const { t } = useTranslation()

  let title = t('Waiting for payment confirmation')
  let description = t(
    'Complete payment in the new window. Keep this page open until the site shows that payment succeeded.'
  )
  if (props.status === 'success') {
    title = t('Payment successful')
    description = t('Payment completed successfully. Your balance is updated.')
  } else if (props.status === 'expired') {
    title = t('Payment order expired')
    description = t('This payment order has expired.')
  } else if (props.status === 'failed') {
    title = t('Payment failed')
    description = t('The payment could not be completed.')
  }

  const handleOpenChange = (open: boolean) => {
    if (open || props.status !== 'waiting') {
      props.onOpenChange(open)
    }
  }

  return (
    <Dialog
      open={props.open}
      onOpenChange={handleOpenChange}
      title={title}
      description={description}
      showCloseButton={false}
      contentClassName='max-sm:w-[calc(100vw-1.5rem)] sm:max-w-md'
      footer={
        props.status !== 'waiting' ? (
          <Button onClick={() => props.onOpenChange(false)}>
            {t('Close')}
          </Button>
        ) : null
      }
    >
      {props.status === 'waiting' ? (
        <p className='text-muted-foreground text-sm'>
          {t('This page will update automatically after payment is confirmed.')}
        </p>
      ) : null}
    </Dialog>
  )
}
