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
const strandCount = 26
const accentEvery = 9

export interface FlowingLineStrandGeometry {
  spread: number
  isAccent: boolean
  waveOneSin: Float32Array
  waveOneCos: Float32Array
  waveTwoSin: Float32Array
  waveTwoCos: Float32Array
}

export interface FlowingLineGeometry {
  sampleXs: Float32Array
  twistSin: Float32Array
  twistCos: Float32Array
  strands: FlowingLineStrandGeometry[]
}

/** Cache time-independent wave phases so each animation frame only blends them. */
export function createFlowingLineGeometry(
  width: number,
  sampleStep: number
): FlowingLineGeometry {
  const sampleXs: number[] = []
  for (let x = -sampleStep; x <= width + sampleStep; x += sampleStep) {
    sampleXs.push(x)
  }

  const safeWidth = Math.max(width, 1)
  const normalizedXs = sampleXs.map((x) => x / safeWidth)
  const twistSin = Float32Array.from(normalizedXs, (x) => Math.sin(x * 3.4))
  const twistCos = Float32Array.from(normalizedXs, (x) => Math.cos(x * 3.4))
  const strands = Array.from({ length: strandCount }, (_, index) => {
    const spread = (index - strandCount / 2) / strandCount

    return {
      spread,
      isAccent: index % accentEvery === accentEvery - 1,
      waveOneSin: Float32Array.from(normalizedXs, (x) =>
        Math.sin(x * 5.2 + spread * 1.8)
      ),
      waveOneCos: Float32Array.from(normalizedXs, (x) =>
        Math.cos(x * 5.2 + spread * 1.8)
      ),
      waveTwoSin: Float32Array.from(normalizedXs, (x) =>
        Math.sin(x * 2.3 + spread * 3.1)
      ),
      waveTwoCos: Float32Array.from(normalizedXs, (x) =>
        Math.cos(x * 2.3 + spread * 3.1)
      ),
    }
  })

  return { sampleXs: Float32Array.from(sampleXs), twistSin, twistCos, strands }
}
