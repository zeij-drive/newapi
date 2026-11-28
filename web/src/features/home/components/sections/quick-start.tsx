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
import { CherryStudio } from '@lobehub/icons'
import { CopyIcon, KeyIcon } from '@phosphor-icons/react'
import { Link } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { AnimateInView } from '@/components/animate-in-view'
import { CheckIcon } from '@/components/glyph-icons'
import { Button } from '@/components/ui/button'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { useStatus } from '@/hooks/use-status'

import { HeroTerminalDemo } from '../hero-terminal-demo'

/** Resolve the public API base: admin-configured address, else this origin. */
function useApiBase(): string {
  const { status } = useStatus()
  return useMemo(() => {
    const configured = String(status?.server_address ?? '').trim()
    const origin =
      typeof window === 'undefined' ? '' : window.location.origin
    return `${(configured || origin).replace(/\/+$/, '')}/v1`
  }, [status?.server_address])
}

/**
 * "Familiar code, ready to go": the API base URL with one-click copy, a
 * link to key management, compatible clients, and the request demo.
 */
export function QuickStart(props: { isAuthenticated?: boolean }) {
  const { t } = useTranslation()
  const apiBase = useApiBase()
  const { copyToClipboard, copiedText } = useCopyToClipboard({ notify: false })
  const isCopied = copiedText === apiBase

  const copyBase = async () => {
    const ok = await copyToClipboard(apiBase)
    if (ok) toast.success(t('Copied to clipboard'))
    else toast.error(t('Failed to copy to clipboard'))
  }

  return (
    <section
      id='home-quick-start'
      className='relative z-10 scroll-mt-24 px-6 py-20 md:py-28'
    >
      <div className='border-border mx-auto grid max-w-6xl items-center gap-12 border-t pt-14 md:pt-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16'>
        <AnimateInView>
          <p className='text-primary mb-4 inline-flex items-center gap-3 text-xs font-medium tracking-[0.25em] uppercase'>
            <span aria-hidden className='bg-primary h-px w-8' />
            {t('Quick start')}
          </p>
          <h2 className='text-3xl leading-tight font-bold tracking-tight md:text-[2.6rem]'>
            {t('Familiar code,')}
            <br />
            <span className='text-primary italic'>{t('ready to go.')}</span>
          </h2>
          <p className='text-muted-foreground mt-5 max-w-md text-base leading-relaxed'>
            {t(
              'Point any OpenAI-compatible SDK or client at this address and start calling.'
            )}
          </p>

          <div className='bg-card shadow-paper mt-7 flex max-w-md items-center gap-2 rounded-xl border p-1.5 ps-4'>
            <span className='text-muted-foreground shrink-0 text-xs'>
              {t('API URL')}
            </span>
            <code className='text-foreground min-w-0 flex-1 truncate font-mono text-sm'>
              {apiBase}
            </code>
            <Button
              variant='ghost'
              size='icon-sm'
              onClick={copyBase}
              aria-label={t('Copy')}
            >
              {isCopied ? <CheckIcon className='text-success' /> : <CopyIcon />}
            </Button>
          </div>

          <div className='mt-6 flex flex-wrap items-center gap-3'>
            <Button
              render={<Link to={props.isAuthenticated ? '/keys' : '/sign-up'} />}
            >
              <KeyIcon data-icon='inline-start' />
              {t('Manage API keys')}
            </Button>
          </div>

          <div className='mt-9'>
            <p className='font-heading text-sm font-semibold'>
              {t('Supported Applications')}
            </p>
            <p className='text-muted-foreground mt-1 text-xs'>
              {t(
                'Supports one-click configuration and perfectly adapts to NewAPI multi-protocol configuration.'
              )}
            </p>
            <div className='mt-3 flex flex-wrap items-center gap-2.5'>
              <a
                href='https://cherry-ai.com'
                target='_blank'
                rel='noopener noreferrer'
                className='bg-card shadow-paper hover:shadow-paper-lift flex items-center gap-2.5 rounded-full border px-4 py-2 text-sm font-medium transition-[translate,box-shadow] duration-300 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0'
              >
                <CherryStudio.Color size={20} className='shrink-0' />
                Cherry Studio
              </a>
              <a
                href='https://ccswitch.io'
                target='_blank'
                rel='noopener noreferrer'
                className='bg-card shadow-paper hover:shadow-paper-lift flex items-center gap-2.5 rounded-full border px-4 py-2 text-sm font-medium transition-[translate,box-shadow] duration-300 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0'
              >
                <span className='bg-info/12 text-info flex size-5 items-center justify-center rounded-md text-[10px] font-bold'>
                  CC
                </span>
                CC Switch
              </a>
              <span className='text-muted-foreground rounded-full border border-dashed px-4 py-2 text-sm'>
                {t('More Apps')}
              </span>
            </div>
          </div>
        </AnimateInView>

        <AnimateInView delay={120} animation='fade-up'>
          <HeroTerminalDemo />
        </AnimateInView>
      </div>
    </section>
  )
}
