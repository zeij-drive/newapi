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

import { HeroTerminalDemo } from '../hero-terminal-demo'

/** Put working protocol examples directly under the API address. */
export function QuickStart(props: { apiBase: string; docsUrl?: string }) {
  const { t } = useTranslation()

  return (
    <section
      id='home-quick-start'
      aria-label={t('Quick start')}
      className='home-quick-start relative z-10 min-w-0 scroll-mt-36 lg:self-center'
    >
      <div>
        <div className='flex min-h-12 min-w-0 items-center gap-2 border-y px-1'>
          <span className='text-muted-foreground shrink-0 text-[11px] font-medium sm:text-xs'>
            {t('API URL')}
          </span>
          <code
            aria-label={t('API base URL')}
            className='text-foreground min-w-0 flex-1 truncate font-mono text-[11px] sm:text-xs'
          >
            {props.apiBase}
          </code>
          <CopyButton
            value={props.apiBase}
            aria-label={t('Copy API URL')}
            size='sm'
            className='size-10 rounded-full sm:size-9'
          />
        </div>
        <h2 className='mt-4 text-base font-semibold tracking-[-0.02em] sm:mt-5 sm:text-lg'>
          {t('First API request')}
        </h2>
        <div className='mt-2 sm:mt-3'>
          <HeroTerminalDemo apiBase={props.apiBase} docsUrl={props.docsUrl} />
        </div>

        <div className='mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t pt-3 sm:mt-4 sm:pt-4'>
          <span className='text-muted-foreground mr-1 text-xs'>
            {t('Supported Applications')}
          </span>
          <a
            href='https://cherry-ai.com'
            target='_blank'
            rel='noopener noreferrer'
            className='home-client-link text-foreground/75 focus-visible:ring-ring inline-flex min-h-10 items-center gap-2 rounded-sm px-1 text-xs font-medium outline-none hover:underline hover:underline-offset-4 focus-visible:ring-2 sm:min-h-9'
          >
            <CherryStudio.Color size={18} className='shrink-0' />
            Cherry Studio
          </a>
          <a
            href='https://ccswitch.io'
            target='_blank'
            rel='noopener noreferrer'
            className='home-client-link text-foreground/75 focus-visible:ring-ring inline-flex min-h-10 items-center gap-2 rounded-sm px-1 text-xs font-medium outline-none hover:underline hover:underline-offset-4 focus-visible:ring-2 sm:min-h-9'
          >
            <span className='text-foreground/70 flex size-5 shrink-0 items-center justify-center rounded-sm border border-current/20 text-[10px] font-semibold'>
              CC
            </span>
            CC Switch
          </a>
        </div>
      </div>
    </section>
  )
}
