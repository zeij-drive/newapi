/* Lucian UX/UI Prompt #419 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#419 */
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
import { Link } from '@tanstack/react-router'
import { Fragment, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'

import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  CaretRightIcon,
} from '@/components/glyph-icons'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { FlowingLines } from '../flowing-lines'
import { QuickStart } from './quick-start'

interface HeroProps {
  className?: string
  isAuthenticated?: boolean
  apiBase: string
  docsUrl?: string
  canRegister?: boolean
  canViewModels?: boolean
}

export function Hero(props: HeroProps) {
  const { t } = useTranslation()
  const headline = [t('One account,'), t('One API.')]
  const lines = headline.map((line) => line.split(' '))
  const actionLabel = props.canRegister ? t('Get Started') : t('Sign in')

  return (
    <>
      <section className={cn('ux u419', props.className)}>
        <FlowingLines />
        <a className='u419-pill rv' href='#home-quick-start'>
          <b aria-hidden='true'>API</b>
          {t('Quick start')}
          <CaretRightIcon aria-hidden='true' />
        </a>
        <h1 aria-label={headline.join(' ')}>
          {lines.map((words, lineIndex) => (
            <span className='ln' key={headline[lineIndex]} aria-hidden='true'>
              {words.map((word, i) => (
                <Fragment key={`${headline[lineIndex]}-${word}`}>
                  {i > 0 && ' '}
                  <span
                    className={cn(
                      'u419-w',
                      lineIndex === 1 && i === words.length - 1 && 'gr'
                    )}
                  >
                    <span
                      style={
                        {
                          '--i': lineIndex === 0 ? i : lines[0].length + i,
                        } as CSSProperties
                      }
                    >
                      {word}
                    </span>
                  </span>
                </Fragment>
              ))}
            </span>
          ))}
        </h1>
        <p className='u419-sub rv'>
          {t('Connect to the AI models available on this site with one API.')}
        </p>
        <div className='u419-ctas rv'>
          <Button
            size='lg'
            className='u419-p'
            render={
              props.isAuthenticated ? (
                <Link
                  to='/dashboard/$section'
                  params={{ section: 'overview' }}
                />
              ) : (
                <Link to={props.canRegister ? '/sign-up' : '/sign-in'} />
              )
            }
          >
            {props.isAuthenticated ? t('Open dashboard') : actionLabel}
            <ArrowRightIcon aria-hidden='true' />
          </Button>
          {props.canViewModels !== false && (
            <Button
              variant='outline'
              size='lg'
              className='u419-s'
              render={<Link to='/pricing' />}
            >
              <i aria-hidden='true'>
                <ArrowUpRightIcon />
              </i>
              {t('See all models')}
            </Button>
          )}
        </div>
      </section>
      <QuickStart apiBase={props.apiBase} docsUrl={props.docsUrl} />
    </>
  )
}
