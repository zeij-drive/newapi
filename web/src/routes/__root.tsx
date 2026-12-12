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
import { IconContext } from '@phosphor-icons/react'
import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import {
  createRootRouteWithContext,
  Outlet,
  redirect,
  useNavigate,
  useRouterState,
} from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { lazy, Suspense, useEffect } from 'react'

import { InkRipple } from '@/components/ink-ripple'
import { LoadingState } from '@/components/loading-state'
import { NavigationProgress } from '@/components/navigation-progress'
import { PaperBackdrop } from '@/components/paper-backdrop'
import { Toaster } from '@/components/ui/sonner'
import {
  ConsolePublicPageContext,
  shouldRenderAuthenticatedConsoleShell,
  shouldUseConsolePublicPageRoute,
} from '@/context/console-public-page'
import { ThemeCustomizationProvider } from '@/context/theme-customization-provider'
import { saveAffiliateCode } from '@/features/auth/lib/storage'
import { GeneralError } from '@/features/errors/general-error'
import { NotFoundError } from '@/features/errors/not-found-error'
import { getSetupStatus } from '@/features/setup/api'
import { useSystemConfig } from '@/hooks/use-system-config'
import {
  bootstrapAuthentication,
  clearAuthenticatedClientState,
  clearAuthentication,
} from '@/lib/auth-session'
import { subscribeAuthSessionEvents } from '@/lib/auth-session-sync'
import { resolveLegacyRoute } from '@/lib/legacy-route'
import { useAuthStore } from '@/stores/auth-store'

const AuthenticatedLayout = lazy(() =>
  import('@/components/layout/components/authenticated-layout').then(
    (module) => ({ default: module.AuthenticatedLayout })
  )
)

function ConsoleShellFallback() {
  return (
    <div className='bg-background flex h-svh min-h-0'>
      <aside className='bg-sidebar hidden w-64 shrink-0 border-r md:block' />
      <main className='flex min-w-0 flex-1 flex-col'>
        <header className='bg-card h-14 shrink-0 border-b' />
        <div className='bg-card min-h-0 flex-1 p-6'>
          <LoadingState className='h-full min-h-48' />
        </div>
      </main>
    </div>
  )
}

/**
 * App-wide Phosphor defaults: the duotone weight is the Paper icon voice.
 * Size mirrors the previous icon set's 24px default so icons without an
 * explicit size class keep their footprint.
 */
const ICON_DEFAULTS = {
  weight: 'duotone',
  size: 24,
  color: 'currentColor',
} as const

function RootComponent() {
  const activeRouteId = useRouterState({
    select: (state) => state.matches.at(-1)?.routeId ?? '',
  })
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isAuthenticated = useAuthStore((state) =>
    Boolean(state.auth.user && state.auth.accessToken)
  )
  const useConsoleShell = shouldRenderAuthenticatedConsoleShell(
    activeRouteId,
    isAuthenticated
  )
  const isConsolePublicPage = shouldUseConsolePublicPageRoute(
    activeRouteId,
    isAuthenticated
  )

  // Load system configuration (logo, system name, etc.) from backend
  useSystemConfig({ autoLoad: true })

  useEffect(() => {
    const aff = new URLSearchParams(window.location.search).get('aff')?.trim()
    if (aff) {
      saveAffiliateCode(aff)
    }
  }, [])

  useEffect(
    () =>
      useAuthStore.subscribe((state, previousState) => {
        const sid = state.auth.session?.sid
        const previousSID = previousState.auth.session?.sid
        if (sid !== previousSID) {
          queryClient.clear()
        }
      }),
    [queryClient]
  )

  useEffect(
    () =>
      subscribeAuthSessionEvents((event) => {
        const currentSID = useAuthStore.getState().auth.session?.sid

        if (event.kind === 'authenticated') {
          if (event.sid === currentSID) return
          if (currentSID) {
            clearAuthentication(false)
          }
          window.location.reload()
          return
        }

        if (currentSID && event.sid === currentSID) {
          clearAuthenticatedClientState(queryClient, false)
          void navigate({ to: '/sign-in', replace: true })
        }
      }),
    [navigate, queryClient]
  )

  return (
    <ThemeCustomizationProvider>
      <IconContext.Provider value={ICON_DEFAULTS}>
        <PaperBackdrop />
        <InkRipple />
        <NavigationProgress />
        <ConsolePublicPageContext.Provider value={isConsolePublicPage}>
          {useConsoleShell ? (
            <Suspense fallback={<ConsoleShellFallback />}>
              <AuthenticatedLayout />
            </Suspense>
          ) : (
            <Outlet />
          )}
        </ConsolePublicPageContext.Provider>
        <Toaster closeButton duration={5000} position='top-center' richColors />
        {import.meta.env.MODE === 'development' && (
          <>
            <ReactQueryDevtools buttonPosition='bottom-left' />
            <TanStackRouterDevtools position='bottom-right' />
          </>
        )}
      </IconContext.Provider>
    </ThemeCustomizationProvider>
  )
}

function RouterLoading() {
  return <LoadingState />
}

// 同一页面会话内避免重复检查；刷新后重新校验当前服务实例。
let setupStatusChecked = false

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient
}>()({
  // 应用初始化与路由解析前统一校验会话
  beforeLoad: async ({ location }) => {
    const legacyTarget = resolveLegacyRoute(location.href)
    if (legacyTarget) {
      throw redirect({ href: legacyTarget, replace: true })
    }

    const pathname = location?.pathname || ''
    const needsSetupCheck =
      !setupStatusChecked && !pathname.startsWith('/setup')
    const authBootstrap = bootstrapAuthentication()

    // 只检查 setup 状态（如果需要）
    if (needsSetupCheck) {
      const [status] = await Promise.all([
        getSetupStatus().catch((error) => {
          if (import.meta.env.DEV) {
            // eslint-disable-next-line no-console
            console.warn('[root.beforeLoad] setup status check failed', error)
          }
          return null
        }),
        authBootstrap,
      ])

      if (status?.success && status.data) {
        if (!status.data.status) {
          throw redirect({ to: '/setup' })
        }
        setupStatusChecked = true
      }
    } else {
      await authBootstrap
    }
  },
  component: RootComponent,
  pendingComponent: RouterLoading,
  notFoundComponent: NotFoundError,
  errorComponent: GeneralError,
})
