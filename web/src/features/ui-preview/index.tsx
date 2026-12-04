import {
  ArrowRightIcon,
  CheckCircleIcon,
  ChartLineUpIcon,
  CubeIcon,
  KeyIcon,
  MagnifyingGlassIcon,
  PulseIcon,
  SquaresFourIcon,
  WalletIcon,
} from '@phosphor-icons/react'
import { Link, useLocation } from '@tanstack/react-router'
import { useMemo, useState, type ReactElement } from 'react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { SystemBrand } from '@/components/layout/components/system-brand'
import { ThemeToggleButton } from '@/components/theme-switch'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toIntlLocale } from '@/i18n/languages'
import { formatCompactNumber, formatNumber, formatQuota } from '@/lib/format'
import { useAuthStore } from '@/stores/auth-store'

import { UsageChart } from './components/usage-chart'
import { RECENT_REQUESTS, USAGE_SNAPSHOTS, type UsageRange } from './lib/data'

import './ui-preview.css'

const NAVIGATION_ITEMS = [
  { title: 'Overview', href: '/ui-preview', icon: SquaresFourIcon },
  { title: 'API Keys', href: '/keys', icon: KeyIcon },
  { title: 'Usage Logs', href: '/usage-logs/$section', icon: ChartLineUpIcon },
  { title: 'Models', href: '/models/$section', icon: CubeIcon },
  { title: 'Wallet', href: '/wallet', icon: WalletIcon },
] as const

type RangeButton = {
  value: UsageRange
  label: string
}

function SidebarNavigation() {
  const { t } = useTranslation()
  const pathname = useLocation({ select: (location) => location.pathname })

  return (
    <SidebarGroup className='px-3 py-3'>
      <SidebarGroupLabel className='text-muted-foreground px-2 text-xs font-medium tracking-normal normal-case'>
        {t('Workspace')}
      </SidebarGroupLabel>
      <SidebarMenu className='gap-1'>
        {NAVIGATION_ITEMS.map((item) => {
          const Icon = item.icon
          let link: ReactElement = <Link to='/ui-preview' />

          if (item.href === '/usage-logs/$section') {
            link = (
              <Link to='/usage-logs/$section' params={{ section: 'common' }} />
            )
          } else if (item.href === '/models/$section') {
            link = (
              <Link to='/models/$section' params={{ section: 'metadata' }} />
            )
          } else if (item.href !== '/ui-preview') {
            link = <Link to={item.href} />
          }

          const isActive =
            pathname === item.href ||
            (item.href === '/usage-logs/$section' &&
              pathname.startsWith('/usage-logs/')) ||
            (item.href === '/models/$section' &&
              pathname.startsWith('/models/'))

          return (
            <SidebarMenuItem key={item.href}>
              <SidebarMenuButton
                isActive={isActive}
                tooltip={t(item.title)}
                render={link}
                className='data-active:bg-muted data-active:text-foreground before:hidden data-active:shadow-none'
              >
                <Icon aria-hidden='true' size={17} weight='regular' />
                <span>{t(item.title)}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}

function StatStrip(props: {
  range: UsageRange
  locale?: string
  quota: number
}) {
  const { t } = useTranslation()
  const snapshot = USAGE_SNAPSHOTS[props.range]
  const successRate = (snapshot.successfulRequests / snapshot.requests) * 100
  const stats = [
    {
      label: t('Requests'),
      value: formatNumber(snapshot.requests, props.locale),
    },
    {
      label: t('Tokens used'),
      value: formatCompactNumber(snapshot.tokens, props.locale),
    },
    {
      label: t('Success rate'),
      value: `${formatNumber(successRate, props.locale)}%`,
    },
    {
      label: t('Credit remaining'),
      value: formatQuota(props.quota),
    },
  ]

  return (
    <section
      aria-label={t('Usage summary')}
      className='divide-border border-border bg-card grid grid-cols-2 divide-x divide-y rounded-lg border md:grid-cols-4 md:divide-y-0'
    >
      {stats.map((stat) => (
        <div className='min-w-0 px-4 py-4 md:px-5' key={stat.label}>
          <div className='text-muted-foreground text-sm'>{stat.label}</div>
          <div className='text-foreground mt-2 truncate text-xl font-medium tracking-tight tabular-nums'>
            {stat.value}
          </div>
        </div>
      ))}
    </section>
  )
}

function RecentRequests(props: { query: string; locale?: string }) {
  const { t } = useTranslation()
  const visibleRequests = useMemo(() => {
    const normalizedQuery = props.query.trim().toLowerCase()
    if (!normalizedQuery) return RECENT_REQUESTS

    return RECENT_REQUESTS.filter((request) =>
      `${request.id} ${request.model}`.toLowerCase().includes(normalizedQuery)
    )
  }, [props.query])

  return (
    <section className='space-y-3' aria-labelledby='ui-preview-recent-title'>
      <div className='flex min-h-8 items-center justify-between gap-3'>
        <h2 className='text-base font-medium' id='ui-preview-recent-title'>
          {t('Recent requests')}
        </h2>
        <Button
          variant='ghost'
          size='sm'
          render={
            <Link to='/usage-logs/$section' params={{ section: 'common' }} />
          }
          className='text-muted-foreground shrink-0'
        >
          {t('View all')}
          <ArrowRightIcon aria-hidden='true' data-icon='inline-end' size={14} />
        </Button>
      </div>

      <Card
        data-card-hover='false'
        className='border-border rounded-lg border py-0 shadow-none ring-0'
      >
        <CardContent className='px-4 py-1 sm:px-5'>
          <div className='border-border text-muted-foreground grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_78px_64px_70px] items-center gap-3 border-b py-2.5 text-xs max-sm:hidden'>
            <span>{t('Request ID')}</span>
            <span>{t('Model')}</span>
            <span className='text-right'>{t('Tokens')}</span>
            <span className='text-right'>{t('Latency')}</span>
            <span className='text-right'>{t('Status')}</span>
          </div>
          {visibleRequests.map((request) => {
            const isSuccessful = request.status === 'success'

            return (
              <div
                className='border-border/70 grid min-h-14 grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_78px_64px_70px] items-center gap-3 border-b last:border-b-0 max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-x-2 max-sm:py-2'
                key={request.id}
              >
                <div className='flex min-w-0 items-center gap-1'>
                  <span className='text-foreground truncate font-mono text-xs'>
                    {request.id}
                  </span>
                  <CopyButton
                    aria-label={t('Copy request ID')}
                    value={request.id}
                    size='icon'
                    className='text-muted-foreground h-6 w-6'
                  />
                  <span className='text-muted-foreground ml-1 hidden text-xs sm:inline'>
                    {request.time}
                  </span>
                </div>
                <div className='min-w-0 truncate text-sm max-sm:col-span-2 max-sm:row-start-2'>
                  {request.model}
                </div>
                <div className='text-right text-sm tabular-nums max-sm:hidden'>
                  {formatNumber(request.tokens, props.locale)}
                </div>
                <div className='text-muted-foreground text-right text-sm tabular-nums max-sm:hidden'>
                  {formatNumber(request.latency, props.locale)} s
                </div>
                <div className='flex justify-end max-sm:col-start-2 max-sm:row-start-1'>
                  <Badge
                    variant={isSuccessful ? 'secondary' : 'destructive'}
                    className='h-5 px-1.5 text-[11px]'
                  >
                    {isSuccessful ? t('Success') : t('Failed')}
                  </Badge>
                </div>
                <div className='text-muted-foreground col-span-2 -mt-2 flex gap-2 text-xs sm:hidden'>
                  <span>{request.time}</span>
                  <span>·</span>
                  <span>
                    {formatNumber(request.tokens, props.locale)} {t('Tokens')}
                  </span>
                  <span>·</span>
                  <span>{formatNumber(request.latency, props.locale)} s</span>
                </div>
              </div>
            )
          })}
          {visibleRequests.length === 0 && (
            <p className='text-muted-foreground py-5 text-sm'>
              {t('No requests match this search.')}
            </p>
          )}
        </CardContent>
      </Card>
    </section>
  )
}

export function UiPreview() {
  const { i18n, t } = useTranslation()
  const user = useAuthStore((state) => state.auth.user)
  const [range, setRange] = useState<UsageRange>('7d')
  const [requestQuery, setRequestQuery] = useState('')
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const snapshot = USAGE_SNAPSHOTS[range]
  const rangeButtons: RangeButton[] = [
    { value: '7d', label: t('7 days') },
    { value: '30d', label: t('30 days') },
  ]

  return (
    <SidebarProvider
      data-ui-preview=''
      className='bg-muted min-h-svh p-0 md:p-2'
    >
      <Sidebar collapsible='icon' className='border-sidebar-border/70 md:py-0'>
        <SidebarHeader className='px-3 pt-4 pb-3'>
          <SystemBrand variant='sidebar' />
        </SidebarHeader>
        <SidebarContent>
          <SidebarNavigation />
        </SidebarContent>
        <SidebarFooter className='border-sidebar-border/70 border-t p-3'>
          <div className='flex min-w-0 items-center gap-3 px-1 py-1'>
            <div
              aria-hidden='true'
              className='border-border bg-card text-foreground flex size-8 shrink-0 items-center justify-center rounded-full border text-xs font-medium'
            >
              {(user?.display_name || user?.username || 'U')
                .slice(0, 1)
                .toUpperCase()}
            </div>
            <div className='min-w-0 group-data-[collapsible=icon]:hidden'>
              <div className='truncate text-sm font-medium'>
                {user?.display_name || user?.username || t('Account')}
              </div>
              <div className='text-muted-foreground truncate text-xs'>
                {user?.group || t('Workspace')}
              </div>
            </div>
          </div>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset className='border-border bg-card min-h-[calc(100svh-1rem)] overflow-hidden rounded-xl border shadow-none md:ml-2'>
        <header className='border-border/80 flex h-14 shrink-0 items-center gap-3 border-b px-4 sm:px-6'>
          <SidebarTrigger
            aria-label={t('Open navigation')}
            title={t('Open navigation')}
            className='text-muted-foreground shrink-0'
          />
          <div className='hidden min-w-0 flex-1 sm:block'>
            <div className='text-sm font-medium'>{t('Overview')}</div>
          </div>
          <label className='relative ml-auto block w-full max-w-64 sm:ml-0'>
            <MagnifyingGlassIcon
              aria-hidden='true'
              className='text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2'
              size={16}
            />
            <Input
              aria-label={t('Search requests')}
              className='h-8 pl-8 text-sm'
              onChange={(event) => setRequestQuery(event.target.value)}
              placeholder={t('Search requests')}
              type='search'
              value={requestQuery}
            />
          </label>
          <ThemeToggleButton />
        </header>

        <main className='min-h-0 flex-1 overflow-y-auto'>
          <div className='mx-auto flex w-full max-w-[1440px] flex-col gap-6 p-4 sm:p-6 lg:p-8'>
            <div className='flex flex-wrap items-end justify-between gap-4'>
              <div>
                <div className='mb-2 flex items-center gap-2'>
                  <h1 className='text-2xl font-semibold tracking-tight'>
                    {t('Overview')}
                  </h1>
                  <Badge variant='outline' className='h-5 text-[11px]'>
                    {t('Preview data')}
                  </Badge>
                </div>
                <p className='text-muted-foreground text-sm'>
                  {t('Traffic summary and model usage')}
                </p>
              </div>
              <Button render={<Link to='/keys' />} className='h-9 shrink-0'>
                <KeyIcon
                  aria-hidden='true'
                  data-icon='inline-start'
                  size={16}
                />
                {t('Create API key')}
              </Button>
            </div>

            <StatStrip
              range={range}
              locale={locale}
              quota={Number(user?.quota ?? 0)}
            />

            <div className='grid items-start gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(300px,1fr)]'>
              <section
                className='min-w-0 space-y-3'
                aria-labelledby='ui-preview-traffic-title'
              >
                <div className='flex flex-wrap items-center justify-between gap-3'>
                  <div className='flex items-center gap-2'>
                    <h2
                      className='text-base font-medium'
                      id='ui-preview-traffic-title'
                    >
                      {t('Request volume')}
                    </h2>
                    <span className='text-muted-foreground hidden text-sm sm:inline'>
                      · {t('Updated just now')}
                    </span>
                  </div>
                  <Tabs
                    value={range}
                    onValueChange={(value) => setRange(value as UsageRange)}
                    className='min-w-0'
                  >
                    <TabsList
                      aria-label={t('Usage period')}
                      className='border-border bg-background h-8 rounded-md border p-0.5'
                    >
                      {rangeButtons.map((button) => (
                        <TabsTrigger
                          key={button.value}
                          value={button.value}
                          className='h-6 rounded px-2 text-xs'
                        >
                          {button.label}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                  </Tabs>
                </div>
                <Card
                  data-card-hover='false'
                  className='border-border rounded-lg border py-0 shadow-none ring-0'
                >
                  <CardContent className='px-3 pt-1 pb-3 sm:px-5'>
                    <UsageChart points={snapshot.points} range={range} />
                  </CardContent>
                </Card>
              </section>

              <div className='grid gap-5 sm:grid-cols-2 xl:grid-cols-1'>
                <section
                  className='space-y-3'
                  aria-labelledby='ui-preview-models-title'
                >
                  <div className='flex min-h-8 items-center justify-between gap-3'>
                    <h2
                      className='text-base font-medium'
                      id='ui-preview-models-title'
                    >
                      {t('Top models')}
                    </h2>
                    <span className='text-muted-foreground text-xs'>
                      {t('Tokens used')}
                    </span>
                  </div>
                  <Card
                    data-card-hover='false'
                    className='border-border rounded-lg border py-0 shadow-none ring-0'
                  >
                    <CardContent className='space-y-4 px-4 py-4'>
                      {snapshot.models.map((model) => {
                        const share = (model.tokens / snapshot.tokens) * 100

                        return (
                          <div className='space-y-2' key={model.name}>
                            <div className='flex items-baseline justify-between gap-3'>
                              <span className='truncate text-sm font-medium'>
                                {model.name}
                              </span>
                              <span className='text-muted-foreground shrink-0 text-right text-xs tabular-nums'>
                                {formatCompactNumber(model.tokens, locale)} ·{' '}
                                {formatNumber(share, locale)}%
                              </span>
                            </div>
                            <div
                              aria-label={t('Token share for {{model}}', {
                                model: model.name,
                              })}
                              aria-valuemax={100}
                              aria-valuemin={0}
                              aria-valuenow={share}
                              className='bg-muted h-1.5 overflow-hidden rounded-full'
                              role='progressbar'
                            >
                              <div
                                className='h-full rounded-full bg-blue-600 dark:bg-blue-400'
                                style={{ width: `${share}%` }}
                              />
                            </div>
                          </div>
                        )
                      })}
                    </CardContent>
                  </Card>
                </section>

                <section
                  className='space-y-3'
                  aria-labelledby='ui-preview-health-title'
                >
                  <h2
                    className='flex min-h-8 items-center gap-2 text-base font-medium'
                    id='ui-preview-health-title'
                  >
                    <PulseIcon
                      aria-hidden='true'
                      className='text-muted-foreground'
                      size={17}
                    />
                    {t('Gateway health')}
                  </h2>
                  <Card
                    data-card-hover='false'
                    className='border-border rounded-lg border py-0 shadow-none ring-0'
                  >
                    <CardContent className='space-y-3 px-4 py-4'>
                      <div className='flex items-center gap-2 text-sm font-medium'>
                        <CheckCircleIcon
                          aria-hidden='true'
                          className='text-success'
                          size={18}
                          weight='fill'
                        />
                        {t('All systems operational')}
                      </div>
                      <div className='border-border flex items-center justify-between gap-3 border-t pt-3 text-sm'>
                        <span className='text-muted-foreground'>
                          {t('Channels')}
                        </span>
                        <span className='tabular-nums'>12 / 12</span>
                      </div>
                      <div className='flex items-center justify-between gap-3 text-sm'>
                        <span className='text-muted-foreground'>
                          {t('Models')}
                        </span>
                        <span className='tabular-nums'>14</span>
                      </div>
                    </CardContent>
                  </Card>
                </section>
              </div>
            </div>

            <RecentRequests query={requestQuery} locale={locale} />
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
