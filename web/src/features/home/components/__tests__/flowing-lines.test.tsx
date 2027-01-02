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
import { render } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'

import { FlowingLines } from '../flowing-lines'

describe('FlowingLines', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  test('draws on the browser paint loop instead of a timer', () => {
    const callbacks: FrameRequestCallback[] = []
    const context = {
      beginPath: vi.fn(),
      clearRect: vi.fn(),
      lineTo: vi.fn(),
      moveTo: vi.fn(),
      setTransform: vi.fn(),
      stroke: vi.fn(),
    } as unknown as CanvasRenderingContext2D

    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callbacks.push(callback)
      return callbacks.length
    })
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: false,
      media:
        '(prefers-reduced-motion: reduce), (max-width: 767px), (update: slow)',
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)

    class IntersectionObserverMock {
      observe(): void {}
      disconnect(): void {}
      unobserve(): void {}
    }
    vi.stubGlobal('IntersectionObserver', IntersectionObserverMock)

    render(<FlowingLines />)

    expect(callbacks).toHaveLength(1)
    callbacks[0](performance.now())
    expect(context.stroke).toHaveBeenCalled()
  })

  test('keeps the decorative motion on a steady 30fps cadence', () => {
    const callbacks: FrameRequestCallback[] = []
    const stroke = vi.fn()
    const context = {
      beginPath: vi.fn(),
      clearRect: vi.fn(),
      lineTo: vi.fn(),
      moveTo: vi.fn(),
      setTransform: vi.fn(),
      stroke,
    } as unknown as CanvasRenderingContext2D

    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callbacks.push(callback)
      return callbacks.length
    })
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: false,
      media:
        '(prefers-reduced-motion: reduce), (max-width: 767px), (update: slow)',
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)

    class IntersectionObserverMock {
      observe(): void {}
      disconnect(): void {}
      unobserve(): void {}
    }
    vi.stubGlobal('IntersectionObserver', IntersectionObserverMock)

    render(<FlowingLines />)

    callbacks.shift()?.(100)
    const firstPaintCount = stroke.mock.calls.length
    callbacks.shift()?.(1000 / 60 + 100)
    expect(context.stroke).toHaveBeenCalledTimes(firstPaintCount)

    callbacks.shift()?.(2 * (1000 / 60) + 100)
    expect(stroke.mock.calls.length).toBeGreaterThan(firstPaintCount)
  })
})
