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
import { useCallback, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'

import { PublicLayout } from '@/components/layout'
import { Footer } from '@/components/layout/components/footer'
import { LoadingState } from '@/components/loading-state'
import { RichContent } from '@/components/rich-content'
import { useTheme } from '@/context/theme-provider'
import { useStatus } from '@/hooks/use-status'
import { isLikelyHtml } from '@/lib/content-format'
import {
  getModuleAccessFromStatus,
  parseHeaderNavModulesFromStatus,
} from '@/lib/nav-modules'
import { useAuthStore } from '@/stores/auth-store'

import { Care, CTA, Features, Hero, HowItWorks } from './components'

import './home-layout.css'

import { useHomePageContent } from './hooks'
import { getHomeApiBase } from './lib/api-base'

export function Home() {
  const { i18n, t } = useTranslation()
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const { resolvedTheme } = useTheme()
  const { auth } = useAuthStore()
  const { status } = useStatus()
  const isAuthenticated = !!auth.user
  const canRegister =
    status?.self_use_mode_enabled !== true && status?.register_enabled !== false
  const apiBase = getHomeApiBase(
    typeof status?.server_address === 'string'
      ? status.server_address
      : undefined
  )
  const canViewModels = getModuleAccessFromStatus(
    status as Record<string, unknown> | null,
    'pricing'
  )
  const docsEnabled = parseHeaderNavModulesFromStatus(
    status as Record<string, unknown> | null
  ).docs
  const docsUrl =
    docsEnabled &&
    typeof status?.docs_link === 'string' &&
    status.docs_link.trim()
      ? status.docs_link
      : undefined
  const { content, isLoaded, isUrl } = useHomePageContent()

  const syncIframePreferences = useCallback(() => {
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { themeMode: resolvedTheme },
        '*'
      )
      iframeRef.current?.contentWindow?.postMessage(
        { lang: i18n.language },
        '*'
      )
    } catch {
      // Cross-origin frames may reject access while navigating.
    }
  }, [i18n.language, resolvedTheme])

  useEffect(() => {
    if (isUrl) {
      syncIframePreferences()
    }
  }, [isUrl, syncIframePreferences])

  if (!isLoaded) {
    return (
      <PublicLayout showMainContainer={false}>
        <main className='flex min-h-screen items-center justify-center'>
          <LoadingState className='min-h-0' />
        </main>
      </PublicLayout>
    )
  }

  if (content) {
    if (isUrl) {
      return (
        <PublicLayout showMainContainer={false}>
          {/*
            allow-top-navigation-by-user-activation: the custom home page URL is
            admin-configured (trusted); this lets its target="_top" nav/menu links
            navigate the top-level window on user click. The default sandbox blocks
            this on desktop, while some mobile browsers allow it via allow-popups,
            causing inconsistent behavior. This token only permits user-activated
            top-level navigation and does NOT grant same-origin access.
          */}
          <iframe
            ref={iframeRef}
            src={content}
            className='h-screen w-full border-none'
            title={t('Custom Home Page')}
            sandbox='allow-forms allow-popups allow-popups-to-escape-sandbox allow-scripts allow-top-navigation-by-user-activation'
            onLoad={syncIframePreferences}
          />
        </PublicLayout>
      )
    }

    const contentIsHtml = isLikelyHtml(content)

    if (contentIsHtml) {
      return (
        <PublicLayout showMainContainer={false}>
          <RichContent
            mode='html'
            htmlVariant='isolated'
            content={content}
            className='custom-home-content'
          />
        </PublicLayout>
      )
    }

    return (
      <PublicLayout>
        <div className='mx-auto max-w-6xl px-4 py-8'>
          <RichContent
            mode='markdown'
            content={content}
            className='custom-home-content'
          />
        </div>
      </PublicLayout>
    )
  }

  return (
    <PublicLayout
      showMainContainer={false}
      headerProps={{
        showHomeSectionLinks: true,
        showModelsLink: canViewModels.enabled,
        showSignUpOption: canRegister,
      }}
    >
      <main className='home-layout'>
        <Hero
          apiBase={apiBase}
          canRegister={canRegister}
          canViewModels={canViewModels.enabled}
          docsUrl={docsUrl}
          isAuthenticated={isAuthenticated}
        />
        <Features />
        <HowItWorks
          canRegister={canRegister}
          isAuthenticated={isAuthenticated}
        />
        <Care
          id='home-customer-benefits'
          className='scroll-mt-32 lg:scroll-mt-20'
          isAuthenticated={isAuthenticated}
        />
        <CTA
          isAuthenticated={isAuthenticated}
          canRegister={canRegister}
          canViewModels={canViewModels.enabled}
        />
      </main>
      <Footer />
    </PublicLayout>
  )
}
