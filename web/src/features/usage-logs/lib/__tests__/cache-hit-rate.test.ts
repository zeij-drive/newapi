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
import { describe, expect, test } from 'vitest'

import { getCacheHitRate } from '../format'

describe('getCacheHitRate', () => {
  test('uses total OpenAI input tokens, which include cached tokens', () => {
    expect(getCacheHitRate(1200, 300, {})).toBe(25)
  })

  test('adds Anthropic cached input to its text-only input total', () => {
    expect(getCacheHitRate(800, 200, { usage_semantic: 'anthropic' })).toBe(20)
    expect(getCacheHitRate(800, 200, { claude: true })).toBe(20)
  })

  test('includes Anthropic cache writes in the total input token count', () => {
    expect(
      getCacheHitRate(800, 200, {
        claude: true,
        cache_creation_tokens: 100,
      })
    ).toBeCloseTo(18.18, 2)
  })

  test('prefers the normalized total input when it is available', () => {
    expect(
      getCacheHitRate(1000, 200, {
        input_tokens_total: 1000,
        usage_semantic: 'anthropic',
      })
    ).toBe(20)
  })

  test('shows zero when there are no cache hits', () => {
    expect(getCacheHitRate(100, 0, {})).toBe(0)
  })

  test('does not infer a cache rate when the request has no cache usage record', () => {
    expect(getCacheHitRate(100, undefined, {})).toBeNull()
    expect(getCacheHitRate(100, null, {})).toBeNull()
  })

  test('omits a rate when input or cached token counts are invalid', () => {
    expect(getCacheHitRate(0, 100, {})).toBeNull()
    expect(getCacheHitRate(Number.NaN, 10, {})).toBeNull()
  })

  test('caps inconsistent usage data at 100 percent', () => {
    expect(getCacheHitRate(100, 150, {})).toBe(100)
  })
})
