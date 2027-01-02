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
import { CherryStudio } from '@lobehub/icons'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { ArrowUpRightIcon } from '@/components/glyph-icons'

import { HeroTerminalDemo } from '../hero-terminal-demo'

/** Keep the base URL and the request generator together on every screen. */
export function QuickStart(props: { apiBase: string; docsUrl?: string }) {
  const { t } = useTranslation()

  return (
    <section
      id='home-quick-start'
      aria-label={t('Quick start')}
      className='home-quick-start bg-card grid min-w-0 scroll-mt-32 items-center gap-5 rounded-3xl border p-3 sm:p-5 lg:scroll-mt-20 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-8 xl:gap-12'
    >
      <div className='min-w-0 px-1 pt-3 sm:p-3 lg:pe-0'>
        <h2 className='home-title'>{t('First API request')}</h2>
        <p className='text-muted-foreground mt-3 text-sm leading-6 text-pretty'>
          {t('Use an API key and a model name available on this site.')}{' '}
          {t(
            'Supported models and API endpoints depend on this site’s configuration.'
          )}
        </p>
        <div className='bg-muted/50 mt-5 flex min-h-12 min-w-0 items-center gap-2 rounded-xl border ps-3 pe-1 sm:mt-6'>
          <span className='text-muted-foreground shrink-0 text-xs font-medium'>
            {t('API URL')}
          </span>
          <code
            aria-label={t('API base URL')}
            title={props.apiBase}
            className='text-foreground min-w-0 flex-1 truncate font-mono text-xs'
          >
            {props.apiBase}
          </code>
          <CopyButton
            value={props.apiBase}
            aria-label={t('Copy API URL')}
            size='sm'
            className='size-10 rounded-lg transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 motion-reduce:hover:translate-y-0'
          />
        </div>
        <div className='mt-4 flex flex-wrap items-center gap-x-3'>
          <span className='text-muted-foreground mr-1 text-xs'>
            {t('Supported Applications')}
          </span>
          <a
            href='https://cherry-ai.com'
            target='_blank'
            rel='noopener noreferrer'
            className='home-client-link'
          >
            <CherryStudio.Color size={18} className='shrink-0' />
            Cherry Studio
          </a>
          <a
            href='https://ccswitch.io'
            target='_blank'
            rel='noopener noreferrer'
            className='home-client-link'
          >
            <span className='text-foreground/70 flex size-5 shrink-0 items-center justify-center rounded-sm border border-current/20 text-[10px] font-semibold'>
              CC
            </span>
            CC Switch
          </a>
        </div>
        {props.docsUrl && (
          <a href={props.docsUrl} className='home-client-link'>
            {t('API reference')}
            <ArrowUpRightIcon aria-hidden='true' className='size-3.5' />
          </a>
        )}
      </div>
      <HeroTerminalDemo apiBase={props.apiBase} />
    </section>
  )
}
