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

import { CopyButton } from '@/components/copy-button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

const protocols = [
  {
    name: 'Chat',
    label: 'Chat',
    path: '/v1/chat/completions',
    headers: ['Authorization: Bearer $NEW_API_KEY'],
    body: [
      '"model": "YOUR_MODEL_ID",',
      '"messages": [{ "role": "user", "content": "Hi!" }]',
    ],
  },
  {
    name: 'Responses API',
    label: 'Responses',
    path: '/v1/responses',
    headers: ['Authorization: Bearer $NEW_API_KEY'],
    body: ['"model": "YOUR_MODEL_ID",', '"input": "Hi!"'],
  },
  {
    name: 'Claude Messages',
    label: 'Claude',
    path: '/v1/messages',
    headers: ['x-api-key: $NEW_API_KEY', 'anthropic-version: 2023-06-01'],
    body: [
      '"model": "YOUR_MODEL_ID",',
      '"max_tokens": 1024,',
      '"messages": [{ "role": "user", "content": "Hi!" }]',
    ],
  },
  {
    name: 'Gemini generateContent',
    label: 'Gemini',
    path: '/v1beta/models/YOUR_MODEL_ID:generateContent',
    headers: ['x-goog-api-key: $NEW_API_KEY'],
    body: ['"contents": [{ "parts": [{ "text": "Hi!" }] }]'],
  },
]

export function HeroTerminalDemo(props: { apiBase: string }) {
  const { t } = useTranslation()
  // The site URL is data, not a shell expression; quote it independently of $NEW_API_KEY.
  const site = props.apiBase.replace(/\/v1$/, '').replaceAll("'", "'\\''")

  return (
    <Tabs
      defaultValue={protocols[0].name}
      className='home-request-demo bg-card text-card-foreground grid w-full min-w-0 grid-cols-1 gap-1 overflow-hidden rounded-2xl border p-1.5 sm:p-2'
    >
      <TabsList
        aria-label={t('API Requests')}
        className='w-full rounded-xl group-data-horizontal/tabs:h-12 [&_[data-slot=tabs-indicator]]:rounded-[10px]'
      >
        {protocols.map((protocol) => (
          <TabsTrigger
            key={protocol.name}
            value={protocol.name}
            aria-label={protocol.name}
            className='min-h-11 rounded-[10px] px-1 text-[11px] sm:px-3 sm:text-sm'
          >
            {protocol.label}
          </TabsTrigger>
        ))}
      </TabsList>

      <div
        className='home-request-demo__viewport'
        role='group'
        aria-label={t('API Requests')}
      >
        {protocols.map((protocol) => {
          const request = [
            `curl -X POST '${site}${protocol.path}' \\`,
            '  -H "Content-Type: application/json" \\',
            ...protocol.headers.map((header) => `  -H "${header}" \\`),
            `  -d '{`,
            ...protocol.body.map((line) => `    ${line}`),
            `  }'`,
          ].join('\n')

          return (
            <TabsContent
              key={protocol.name}
              value={protocol.name}
              className='home-request-demo__panel min-w-0'
            >
              <div className='flex items-center justify-end gap-3 py-2 ps-1'>
                <CopyButton
                  value={request}
                  aria-label={t('Copy code')}
                  size='sm'
                  className='min-h-11 gap-2 rounded-full px-3'
                >
                  {t('Copy')}
                </CopyButton>
              </div>
              <pre
                tabIndex={0}
                aria-label='cURL'
                className='bg-muted/40 focus-visible:ring-ring h-44 max-h-56 max-w-full overflow-x-auto rounded-xl border p-3 font-mono text-[11px] leading-[1.65] focus-visible:ring-2 focus-visible:outline-none sm:h-48 sm:max-h-52 sm:p-4 sm:text-xs'
              >
                <code>
                  {request.split(/(\$NEW_API_KEY|YOUR_MODEL_ID)/g).map((part) =>
                    part === '$NEW_API_KEY' || part === 'YOUR_MODEL_ID' ? (
                      <span key={part} className='text-info font-medium'>
                        {part}
                      </span>
                    ) : (
                      part
                    )
                  )}
                </code>
              </pre>
            </TabsContent>
          )
        })}
      </div>
    </Tabs>
  )
}
