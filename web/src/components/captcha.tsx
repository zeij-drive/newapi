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
import { useEffect, useRef } from 'react'

interface TurnstileAPI {
  render: (element: HTMLElement, options: Record<string, unknown>) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileAPI
  }
}

export type CaptchaProvider = 'turnstile' | 'cap'

interface CaptchaProps {
  provider: CaptchaProvider
  siteKey?: string
  apiEndpoint?: string
  onVerify: (token: string) => void
  onExpire?: () => void
  className?: string
}

let turnstileScriptLoad: Promise<void> | undefined

function loadTurnstileScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve()
  if (turnstileScriptLoad) return turnstileScriptLoad

  turnstileScriptLoad = new Promise((resolve, reject) => {
    const existingScript =
      document.querySelector<HTMLScriptElement>('#cf-turnstile')
    const script = existingScript ?? document.createElement('script')
    script.addEventListener('load', () => resolve(), { once: true })
    script.addEventListener(
      'error',
      () => reject(new Error('Turnstile script failed to load')),
      { once: true }
    )
    if (!existingScript) {
      script.id = 'cf-turnstile'
      script.src =
        'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      script.async = true
      script.defer = true
      document.head.appendChild(script)
    }
  })
  return turnstileScriptLoad
}

export function Captcha(props: CaptchaProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const callbacksRef = useRef({
    onVerify: props.onVerify,
    onExpire: props.onExpire,
  })
  callbacksRef.current = { onVerify: props.onVerify, onExpire: props.onExpire }

  useEffect(() => {
    let disposed = false
    const container = containerRef.current
    if (!container) return

    if (props.provider === 'turnstile') {
      void loadTurnstileScript()
        .then(() => {
          if (disposed || !containerRef.current || !window.turnstile) return
          window.turnstile.render(containerRef.current, {
            sitekey: props.siteKey || '',
            callback: (token: string) => callbacksRef.current.onVerify(token),
            'error-callback': () => callbacksRef.current.onExpire?.(),
            'expired-callback': () => callbacksRef.current.onExpire?.(),
          })
        })
        .catch(() => callbacksRef.current.onExpire?.())
      return () => {
        disposed = true
      }
    }

    if (!props.apiEndpoint) return

    void import('cap-widget')
      .then(() => {
        if (disposed || !containerRef.current) return
        const widget = document.createElement('cap-widget')
        widget.setAttribute('data-cap-api-endpoint', props.apiEndpoint || '')
        widget.addEventListener('solve', (event) => {
          const detail = (event as CustomEvent<{ token?: string }>).detail
          if (detail?.token) callbacksRef.current.onVerify(detail.token)
        })
        widget.addEventListener('error', () =>
          callbacksRef.current.onExpire?.()
        )
        widget.addEventListener('reset', () =>
          callbacksRef.current.onExpire?.()
        )
        containerRef.current.replaceChildren(widget)
      })
      .catch(() => callbacksRef.current.onExpire?.())

    return () => {
      disposed = true
      container.replaceChildren()
    }
  }, [props.apiEndpoint, props.provider, props.siteKey])

  return <div ref={containerRef} className={props.className} />
}
