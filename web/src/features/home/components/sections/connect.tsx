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
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { AnimateInView } from '@/components/animate-in-view'
import { ArrowUpRightIcon } from '@/components/glyph-icons'
import { useSystemConfig } from '@/hooks/use-system-config'
import { getLobeIcon } from '@/lib/lobe-icon'

const OUTER_RING = [
  'OpenAI',
  'Claude.Color',
  'Gemini.Color',
  'DeepSeek.Color',
  'Qwen.Color',
  'Doubao.Color',
  'Grok',
  'Mistral.Color',
]
const INNER_RING = ['Kimi.Color', 'Zhipu.Color', 'Minimax.Color', 'Hunyuan.Color']

// Literal class names so Tailwind can see them (no string interpolation).
const ORBIT_MOTION = {
  outer: {
    spin: 'animate-[spin_80s_linear_infinite]',
    counter: 'animate-[spin_80s_linear_infinite_reverse]',
  },
  inner: {
    spin: 'animate-[spin_56s_linear_infinite_reverse]',
    counter: 'animate-[spin_56s_linear_infinite]',
  },
} as const

function Orbit(props: {
  icons: string[]
  inset: string
  motion: keyof typeof ORBIT_MOTION
  size: number
}) {
  const { spin, counter } = ORBIT_MOTION[props.motion]
  return (
    <div
      className={`absolute ${props.inset} rounded-full border border-dashed`}
    >
      <div
        className={`absolute inset-0 ${spin} group-hover/orbit:[animation-play-state:paused] motion-reduce:animate-none`}
      >
        {props.icons.map((icon, index) => {
          const angle = (index / props.icons.length) * Math.PI * 2
          return (
            <div
              key={icon}
              className='absolute -translate-x-1/2 -translate-y-1/2'
              style={{
                left: `${50 + 50 * Math.cos(angle)}%`,
                top: `${50 + 50 * Math.sin(angle)}%`,
              }}
            >
              <div
                className={`${counter} group-hover/orbit:[animation-play-state:paused] motion-reduce:animate-none`}
              >
                <div className='bg-card shadow-paper hover:shadow-paper-lift flex size-12 items-center justify-center rounded-2xl border transition-[scale,box-shadow] duration-300 hover:scale-110'>
                  {getLobeIcon(icon, props.size)}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/**
 * "One entry point" panel: copy on the left, a slowly orbiting
 * constellation of provider logos around the site's own mark on the right.
 */
export function Connect() {
  const { t } = useTranslation()
  const { systemName, logo } = useSystemConfig()

  return (
    <section id='home-connect' className='relative z-10 scroll-mt-20 px-6 py-16 md:py-24'>
      <AnimateInView className='bg-card/80 shadow-paper mx-auto max-w-6xl overflow-hidden rounded-2xl border backdrop-blur-sm'>
        <div className='text-muted-foreground flex items-center justify-between border-b px-5 py-3 text-xs tracking-wide'>
          <span>{t('One entry point, every model')}</span>
          <span className='font-mono'>
            {systemName} <span className='text-primary'>/ v1</span>
          </span>
        </div>

        <div className='grid items-center gap-10 px-6 py-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:px-12 md:py-14'>
          <div className='max-w-md'>
            <p className='text-primary mb-4 text-xs font-medium tracking-[0.25em] uppercase'>
              {t('One entry point')}
            </p>
            <h2 className='text-3xl leading-tight font-bold tracking-tight md:text-4xl'>
              {t('Connect to the models you need')}
            </h2>
            <p className='text-muted-foreground mt-5 text-base leading-relaxed'>
              {t(
                'Leading providers behind a single key — switching models is just one parameter.'
              )}
            </p>
            <Link
              to='/pricing'
              className='text-primary group/link mt-7 inline-flex items-center gap-1.5 text-sm font-medium'
            >
              <span className='bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-[position:0_100%] bg-no-repeat pb-0.5 transition-[background-size] duration-300 group-hover/link:bg-[length:100%_1px]'>
                {t('See all models')}
              </span>
              <ArrowUpRightIcon className='size-4 transition-transform duration-300 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5' />
            </Link>
          </div>

          <div className='group/orbit relative mx-auto aspect-square w-full max-w-[400px]'>
            <Orbit icons={OUTER_RING} inset='inset-[6%]' motion='outer' size={26} />
            <Orbit icons={INNER_RING} inset='inset-[27%]' motion='inner' size={24} />
            <div className='absolute inset-0 flex items-center justify-center'>
              <span className='bg-primary/15 absolute size-24 animate-ping rounded-full [animation-duration:3s] motion-reduce:animate-none' />
              <div className='bg-card shadow-paper-lift relative flex size-20 items-center justify-center overflow-hidden rounded-full border'>
                <img src={logo} alt={systemName} className='size-12 object-contain' />
              </div>
            </div>
          </div>
        </div>
      </AnimateInView>
    </section>
  )
}
