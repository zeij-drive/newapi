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

/*
 * Glyph icons: carets, arrows, check/x, plus/minus, dots, spinners.
 *
 * The app-wide Phosphor weight is `duotone` (see `__root.tsx`), which
 * suits pictorial icons but fills the body of pure line glyphs — a duotone
 * caret reads as a solid triangle. These re-exports pin such glyphs to the
 * `bold` weight so they stay crisp at 12–16px. Import them from here
 * instead of `@phosphor-icons/react`; an explicit `weight` prop still wins.
 */
import {
  ArrowClockwiseIcon as PhArrowClockwise,
  ArrowCounterClockwiseIcon as PhArrowCounterClockwise,
  ArrowDownIcon as PhArrowDown,
  ArrowDownRightIcon as PhArrowDownRight,
  ArrowLeftIcon as PhArrowLeft,
  ArrowLineDownIcon as PhArrowLineDown,
  ArrowLineUpIcon as PhArrowLineUp,
  ArrowRightIcon as PhArrowRight,
  ArrowSquareOutIcon as PhArrowSquareOut,
  ArrowUpIcon as PhArrowUp,
  ArrowUpRightIcon as PhArrowUpRight,
  ArrowsClockwiseIcon as PhArrowsClockwise,
  ArrowsCounterClockwiseIcon as PhArrowsCounterClockwise,
  ArrowsDownUpIcon as PhArrowsDownUp,
  ArrowsLeftRightIcon as PhArrowsLeftRight,
  CaretDoubleLeftIcon as PhCaretDoubleLeft,
  CaretDoubleRightIcon as PhCaretDoubleRight,
  CaretDownIcon as PhCaretDown,
  CaretLeftIcon as PhCaretLeft,
  CaretRightIcon as PhCaretRight,
  CaretUpDownIcon as PhCaretUpDown,
  CaretUpIcon as PhCaretUp,
  CheckIcon as PhCheck,
  CircleNotchIcon as PhCircleNotch,
  DotOutlineIcon as PhDotOutline,
  DotsSixIcon as PhDotsSix,
  DotsSixVerticalIcon as PhDotsSixVertical,
  DotsThreeIcon as PhDotsThree,
  HashIcon as PhHash,
  ListIcon as PhList,
  MinusIcon as PhMinus,
  PlusIcon as PhPlus,
  SpinnerGapIcon as PhSpinnerGap,
  XIcon as PhX,
  type Icon,
  type IconProps,
} from '@phosphor-icons/react'
import { createElement, forwardRef } from 'react'

function bold(Base: Icon, displayName: string): Icon {
  const Glyph = forwardRef<SVGSVGElement, IconProps>((props, ref) =>
    createElement(Base, { ref, weight: 'bold', ...props })
  )
  Glyph.displayName = displayName
  return Glyph
}

export const ArrowClockwiseIcon = bold(PhArrowClockwise, 'ArrowClockwiseIcon')
export const ArrowCounterClockwiseIcon = bold(
  PhArrowCounterClockwise,
  'ArrowCounterClockwiseIcon'
)
export const ArrowDownIcon = bold(PhArrowDown, 'ArrowDownIcon')
export const ArrowDownRightIcon = bold(PhArrowDownRight, 'ArrowDownRightIcon')
export const ArrowLeftIcon = bold(PhArrowLeft, 'ArrowLeftIcon')
export const ArrowLineDownIcon = bold(PhArrowLineDown, 'ArrowLineDownIcon')
export const ArrowLineUpIcon = bold(PhArrowLineUp, 'ArrowLineUpIcon')
export const ArrowRightIcon = bold(PhArrowRight, 'ArrowRightIcon')
export const ArrowSquareOutIcon = bold(PhArrowSquareOut, 'ArrowSquareOutIcon')
export const ArrowUpIcon = bold(PhArrowUp, 'ArrowUpIcon')
export const ArrowUpRightIcon = bold(PhArrowUpRight, 'ArrowUpRightIcon')
export const ArrowsClockwiseIcon = bold(PhArrowsClockwise, 'ArrowsClockwiseIcon')
export const ArrowsCounterClockwiseIcon = bold(
  PhArrowsCounterClockwise,
  'ArrowsCounterClockwiseIcon'
)
export const ArrowsDownUpIcon = bold(PhArrowsDownUp, 'ArrowsDownUpIcon')
export const ArrowsLeftRightIcon = bold(PhArrowsLeftRight, 'ArrowsLeftRightIcon')
export const CaretDoubleLeftIcon = bold(PhCaretDoubleLeft, 'CaretDoubleLeftIcon')
export const CaretDoubleRightIcon = bold(
  PhCaretDoubleRight,
  'CaretDoubleRightIcon'
)
export const CaretDownIcon = bold(PhCaretDown, 'CaretDownIcon')
export const CaretLeftIcon = bold(PhCaretLeft, 'CaretLeftIcon')
export const CaretRightIcon = bold(PhCaretRight, 'CaretRightIcon')
export const CaretUpDownIcon = bold(PhCaretUpDown, 'CaretUpDownIcon')
export const CaretUpIcon = bold(PhCaretUp, 'CaretUpIcon')
export const CheckIcon = bold(PhCheck, 'CheckIcon')
export const CircleNotchIcon = bold(PhCircleNotch, 'CircleNotchIcon')
export const DotOutlineIcon = bold(PhDotOutline, 'DotOutlineIcon')
export const DotsSixIcon = bold(PhDotsSix, 'DotsSixIcon')
export const DotsSixVerticalIcon = bold(PhDotsSixVertical, 'DotsSixVerticalIcon')
export const DotsThreeIcon = bold(PhDotsThree, 'DotsThreeIcon')
export const HashIcon = bold(PhHash, 'HashIcon')
export const ListIcon = bold(PhList, 'ListIcon')
export const MinusIcon = bold(PhMinus, 'MinusIcon')
export const PlusIcon = bold(PhPlus, 'PlusIcon')
export const SpinnerGapIcon = bold(PhSpinnerGap, 'SpinnerGapIcon')
export const XIcon = bold(PhX, 'XIcon')
