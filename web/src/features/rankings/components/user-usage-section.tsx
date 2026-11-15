import { useQuery } from '@tanstack/react-query'
import { MedalIcon as Medal, TrophyIcon as Trophy } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { LoadingState } from '@/components/loading-state'
import { PaperSection } from '@/components/paper'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { toIntlLocale } from '@/i18n/languages'
import { requireServerSuccess } from '@/lib/server-error-message'
import { cn } from '@/lib/utils'

import { getUsageRanking } from '../api'
import { formatTokens } from '../lib/format'
import { getPodiumRuleClass, getPodiumToneClass } from '../lib/podium'
import type { RankingPeriod } from '../types'
import { RankNumeral } from './rank-numeral'
import { UsageRankingRewards } from './usage-ranking-rewards'

type UserUsageSectionProps = {
  period: RankingPeriod
}

export function UserUsageSection(props: UserUsageSectionProps) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const ranking = useQuery({
    queryKey: ['usage-ranking', props.period],
    queryFn: async () =>
      requireServerSuccess(await getUsageRanking(props.period)),
    staleTime: 60_000,
  })
  const snapshot = ranking.data?.data

  let content: ReactNode
  if (ranking.isPending) {
    content = <LoadingState />
  } else if (ranking.isError) {
    content = (
      <ErrorState
        title={t('Unable to load rankings')}
        onRetry={() => void ranking.refetch()}
      />
    )
  } else if (!snapshot?.users.length) {
    content = <EmptyState icon={Trophy} title={t('No usage data yet')} />
  } else {
    content = (
      <div className='flex flex-col gap-6'>
        <ol
          aria-label={t('User token leaderboard')}
          className={cn(
            'grid grid-cols-1 items-end gap-x-8 gap-y-6',
            snapshot.users.length === 1 && 'mx-auto w-full max-w-md',
            snapshot.users.length === 2 && 'sm:grid-cols-2',
            snapshot.users.length >= 3 && 'sm:grid-cols-3'
          )}
        >
          {snapshot.users.slice(0, 3).map((user, index) => (
            <li
              key={user.user_id}
              aria-label={t('Rank {{rank}}', { rank: index + 1 })}
              className={cn(
                'min-w-0',
                snapshot.users.length >= 3 &&
                  index === 0 &&
                  'sm:col-start-2 sm:row-start-1',
                snapshot.users.length >= 3 &&
                  index === 1 &&
                  'sm:col-start-1 sm:row-start-1',
                snapshot.users.length >= 3 &&
                  index === 2 &&
                  'sm:col-start-3 sm:row-start-1'
              )}
            >
              <div
                className={cn(
                  'flex h-full min-w-0 flex-col gap-4 border-t-2 pt-4 pb-2 sm:min-h-48',
                  getPodiumRuleClass(index + 1),
                  index === 0 && 'sm:min-h-56'
                )}
              >
                <div className='flex items-start justify-between gap-3'>
                  <div className='flex flex-col gap-1.5'>
                    <span className='text-muted-foreground text-[11px] font-medium tracking-[0.22em] uppercase'>
                      {t('Rank {{rank}}', { rank: index + 1 })}
                    </span>
                    <RankNumeral rank={index + 1} size='xl' />
                  </div>
                  {index === 0 ? (
                    <Trophy
                      aria-hidden
                      className={cn('size-6', getPodiumToneClass(1))}
                    />
                  ) : (
                    <Medal
                      aria-hidden
                      className={cn('size-5', getPodiumToneClass(index + 1))}
                    />
                  )}
                </div>
                <div className='flex min-w-0 items-center gap-3 sm:mt-auto'>
                  <Avatar size='lg' aria-hidden>
                    <AvatarFallback>
                      {[...user.name.trim()][0] || '#'}
                    </AvatarFallback>
                  </Avatar>
                  <span
                    className='min-w-0 truncate text-lg font-semibold'
                    title={user.name}
                  >
                    {user.name}
                  </span>
                </div>
                <p className='font-heading min-w-0 text-2xl font-bold break-all tabular-nums sm:text-3xl'>
                  {formatTokens(user.total_tokens, locale)}
                  <span className='text-muted-foreground ml-2 font-sans text-sm font-normal'>
                    {t('tokens')}
                  </span>
                </p>
              </div>
            </li>
          ))}
        </ol>
        {snapshot.users.length > 3 && (
          <ol
            start={4}
            className='divide-border border-border divide-y border-y'
          >
            {snapshot.users.slice(3).map((user, index) => (
              <li
                key={user.user_id}
                aria-label={t('Rank {{rank}}', { rank: index + 4 })}
                className='flex min-w-0 items-center gap-3 py-3 sm:gap-4'
              >
                <span className='flex w-8 shrink-0 justify-end'>
                  <RankNumeral rank={index + 4} />
                </span>
                <span
                  className='min-w-0 flex-1 truncate font-medium'
                  title={user.name}
                >
                  {user.name}
                </span>
                <span className='font-heading shrink-0 text-base font-bold tabular-nums'>
                  {formatTokens(user.total_tokens, locale)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    )
  }

  return (
    <PaperSection
      title={t('User token leaderboard')}
      contentClassName='flex flex-col gap-6'
    >
      {snapshot && (
        <div className='border-t-foreground border-b-border flex flex-wrap items-baseline justify-between gap-3 border-t-2 border-b py-4'>
          <span className='text-muted-foreground text-sm font-medium'>
            {t('Site-wide token usage')}
          </span>
          <strong className='font-heading text-3xl font-bold break-all tabular-nums sm:text-4xl'>
            {formatTokens(snapshot.total_tokens, locale)}
          </strong>
        </div>
      )}
      {snapshot?.reward && <UsageRankingRewards reward={snapshot.reward} />}
      {content}
    </PaperSection>
  )
}
