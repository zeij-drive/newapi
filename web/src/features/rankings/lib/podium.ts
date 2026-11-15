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
/** Editorial tone for the podium ranks: ochre, muted ink, clay. */
const PODIUM_TONES: Record<number, string> = {
  1: 'text-warning',
  2: 'text-muted-foreground',
  3: 'text-primary',
}

/** Top rule per podium place, matching {@link getPodiumToneClass}. */
const PODIUM_RULES: Record<number, string> = {
  1: 'border-t-warning',
  2: 'border-t-muted-foreground',
  3: 'border-t-primary',
}

/** Text colour class for ranks 1–3; `undefined` for every other rank. */
export function getPodiumToneClass(rank: number): string | undefined {
  return PODIUM_TONES[rank]
}

/** Top-border colour class for ranks 1–3; `undefined` otherwise. */
export function getPodiumRuleClass(rank: number): string | undefined {
  return PODIUM_RULES[rank]
}
