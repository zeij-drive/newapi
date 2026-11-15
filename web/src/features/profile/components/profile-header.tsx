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
  PulseIcon as Activity,
  ChartBarIcon as BarChart3,
  CardholderIcon as WalletCards,
} from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'

import { Ledger, LedgerItem } from '@/components/paper'
import { StatusBadge } from '@/components/status-badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { toIntlLocale } from '@/i18n/languages'
import { getUserAvatarFallback, getUserAvatarStyle } from '@/lib/avatar'
import { formatCompactNumber, formatQuota } from '@/lib/format'
import { getRoleLabel } from '@/lib/roles'

import { getDisplayName } from '../lib'
import type { UserProfile } from '../types'

// ============================================================================
// Profile Header Component
// ============================================================================

interface ProfileHeaderProps {
  profile: UserProfile | null
  loading: boolean
}

/**
 * Editorial masthead for the profile page: avatar and serif name, then the
 * account figures as a ledger row instead of boxed stat tiles.
 */
export function ProfileHeader({ profile, loading }: ProfileHeaderProps) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)

  if (loading) {
    return (
      <div className='flex flex-col gap-5'>
        <div className='flex items-center gap-3 sm:gap-4'>
          <Skeleton className='h-12 w-12 rounded-xl sm:h-16 sm:w-16 sm:rounded-2xl' />
          <div className='space-y-2.5'>
            <div className='flex items-center gap-2'>
              <Skeleton className='h-7 w-44' />
              <Skeleton className='h-5 w-16' />
            </div>
            <div className='flex items-center gap-3'>
              <Skeleton className='h-4 w-24' />
              <Skeleton className='h-4 w-40' />
            </div>
          </div>
        </div>
        <Ledger columns={3}>
          {['balance', 'usage', 'requests'].map((key) => (
            <LedgerItem
              key={key}
              label={<Skeleton className='h-3.5 w-20' />}
              value=''
              loading
            />
          ))}
        </Ledger>
      </div>
    )
  }

  if (!profile) return null

  const displayName = getDisplayName(profile)
  const avatarName = profile.username || displayName
  const avatarFallback = getUserAvatarFallback(avatarName)
  const avatarFallbackStyle = getUserAvatarStyle(avatarName)
  const roleLabel = getRoleLabel(profile.role)

  return (
    <div className='flex flex-col gap-5'>
      <div className='flex items-center gap-3 text-left sm:gap-4'>
        <Avatar className='ring-background shadow-paper h-12 w-12 rounded-xl text-sm ring-2 sm:h-16 sm:w-16 sm:rounded-2xl sm:text-lg sm:ring-4'>
          <AvatarFallback
            className='rounded-xl font-semibold text-white sm:rounded-2xl'
            style={avatarFallbackStyle}
          >
            {avatarFallback}
          </AvatarFallback>
        </Avatar>

        <div className='min-w-0 flex-1 space-y-1.5 sm:space-y-2'>
          <div className='flex min-w-0 flex-wrap items-center gap-2'>
            <h1 className='font-heading truncate text-xl font-bold tracking-tight sm:text-[1.75rem] sm:leading-tight'>
              {displayName}
            </h1>
            <StatusBadge label={roleLabel} variant='neutral' copyable={false} />
            <StatusBadge
              label={`${t('User ID')} ${profile.id}`}
              variant='info'
              copyText={String(profile.id)}
            />
          </div>

          <div className='text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:gap-x-3 sm:text-sm'>
            <span className='truncate'>@{profile.username}</span>
            {profile.email && (
              <>
                <span aria-hidden='true'>·</span>
                <span className='truncate'>{profile.email}</span>
              </>
            )}
            {profile.group && (
              <>
                <span aria-hidden='true'>·</span>
                <span className='truncate'>{profile.group}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <Ledger columns={3}>
        <LedgerItem
          label={t('Current Balance')}
          icon={WalletCards}
          value={formatQuota(profile.quota)}
          foot={t('Remaining quota')}
        />
        <LedgerItem
          label={t('Total Usage')}
          icon={BarChart3}
          value={formatQuota(profile.used_quota)}
          foot={t('Total consumed quota')}
        />
        <LedgerItem
          label={t('API Requests')}
          icon={Activity}
          value={formatCompactNumber(profile.request_count, locale)}
          foot={t('Total requests made')}
        />
      </Ledger>
    </div>
  )
}
