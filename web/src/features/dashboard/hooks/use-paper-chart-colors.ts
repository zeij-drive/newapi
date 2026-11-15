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
import { useEffect, useState } from 'react'

import { useThemeCustomization } from '@/context/theme-customization-provider'
import { useTheme } from '@/context/theme-provider'
import {
  getPaperChartColors,
  type PaperChartColors,
} from '@/features/dashboard/lib/theme-color'

/**
 * Paper theme colours for canvas chart specs, re-resolved whenever the
 * light/dark mode or theme preset changes. The preset attribute is written
 * in an effect, so colours are re-read in an effect too (after the new CSS
 * variables are live) instead of during the render that switched the theme.
 * The returned object is stable between theme changes, so it can be used as
 * a memo dependency.
 */
export function usePaperChartColors(): PaperChartColors {
  const { resolvedTheme } = useTheme()
  const { customization } = useThemeCustomization()
  const themeKey = `${resolvedTheme}:${customization.preset}`
  const [state, setState] = useState(() => ({
    key: themeKey,
    colors: getPaperChartColors(),
  }))

  useEffect(() => {
    setState((prev) =>
      prev.key === themeKey
        ? prev
        : { key: themeKey, colors: getPaperChartColors() }
    )
  }, [themeKey])

  return state.colors
}
