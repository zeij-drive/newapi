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
import { cn } from '@/lib/utils'

import { getPodiumToneClass } from '../lib/podium'

type RankNumeralProps = {
  rank: number
  /** `lg` for list rows, `xl` for the user podium. */
  size?: 'lg' | 'xl'
  className?: string
}

/**
 * Rank marker set as an italic serif numeral. The top three get a large,
 * toned figure (1st ochre, 2nd muted ink, 3rd clay); every other rank is a
 * small muted figure so the podium reads first.
 */
export function RankNumeral(props: RankNumeralProps) {
  const tone = getPodiumToneClass(props.rank)
  const size = props.size ?? 'lg'
  let sizeClass = 'text-sm font-semibold text-muted-foreground'
  if (tone) {
    sizeClass = cn(
      'font-bold',
      size === 'xl' ? 'text-6xl sm:text-7xl' : 'text-2xl',
      tone
    )
  }

  return (
    <span
      className={cn(
        'font-heading leading-none italic tabular-nums',
        sizeClass,
        props.className
      )}
    >
      {props.rank}
    </span>
  )
}
