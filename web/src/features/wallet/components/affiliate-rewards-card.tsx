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
import {
  CoinsIcon as Coins,
  ShareNetworkIcon as Share2,
  UsersThreeIcon as Users,
} from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { Ledger, LedgerItem, PaperSection } from '@/components/paper'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { toIntlLocale } from '@/i18n/languages'
import { formatNumber, formatQuota } from '@/lib/format'

import type { UserWalletData } from '../types'

interface AffiliateRewardsCardProps {
  user: UserWalletData | null
  affiliateLink: string
  onTransfer: () => void
  complianceConfirmed?: boolean
  loading?: boolean
}

export function AffiliateRewardsCard({
  user,
  affiliateLink,
  onTransfer,
  complianceConfirmed = true,
  loading,
}: AffiliateRewardsCardProps) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const hasRewards = (user?.aff_quota ?? 0) > 0

  return (
    <PaperSection
      title={t('Referral Program')}
      contentClassName='grid gap-4 pt-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-end lg:gap-8'
    >
      <div className='min-w-0 space-y-3'>
        <p className='text-muted-foreground max-w-xl text-xs leading-relaxed sm:text-sm'>
          {t(
            'Earn rewards when users join through your referral link. Transfer accumulated rewards to your balance anytime.'
          )}
        </p>
        <Ledger columns={3}>
          <LedgerItem
            label={t('Pending')}
            icon={Coins}
            value={formatQuota(user?.aff_quota ?? 0)}
            tone={hasRewards ? 'success' : 'default'}
            loading={loading}
          />
          <LedgerItem
            label={t('Total Earned')}
            icon={Share2}
            value={formatQuota(user?.aff_history_quota ?? 0)}
            loading={loading}
          />
          <LedgerItem
            label={t('Invites')}
            icon={Users}
            value={formatNumber(user?.aff_count ?? 0, locale)}
            loading={loading}
          />
        </Ledger>
      </div>

      <div className='min-w-0 space-y-2'>
        {loading ? (
          <Skeleton className='h-9 w-full rounded-lg' />
        ) : (
          <div className='flex items-center gap-2'>
            <Input
              value={affiliateLink}
              readOnly
              className='h-9 min-w-0 flex-1 font-mono text-xs'
            />
            <CopyButton
              value={affiliateLink}
              variant='outline'
              className='size-9 shrink-0'
              iconClassName='size-4'
              tooltip={t('Copy referral link')}
              aria-label={t('Copy referral link')}
            />
            {hasRewards && (
              <Button
                onClick={onTransfer}
                disabled={!complianceConfirmed}
                className='h-9 shrink-0 px-3'
                size='sm'
              >
                {t('Transfer to Balance')}
              </Button>
            )}
          </div>
        )}
        {!loading && !complianceConfirmed ? (
          <p className='text-muted-foreground text-xs'>
            {t(
              'Referral reward transfer is disabled until the administrator confirms compliance terms.'
            )}
          </p>
        ) : null}
      </div>
    </PaperSection>
  )
}
