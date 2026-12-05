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
import type {
  ModelHistorySeries,
  RankingsSnapshot,
  VendorShareSeries,
} from '../types'

const EMPTY_MODEL_HISTORY: ModelHistorySeries = {
  points: [],
  models: [],
  buckets: 0,
}

const EMPTY_VENDOR_SHARE_HISTORY: VendorShareSeries = {
  points: [],
  vendors: [],
  buckets: 0,
}

export function normalizeRankingsSnapshot(
  snapshot: Partial<RankingsSnapshot> | null | undefined
): RankingsSnapshot | null {
  if (!snapshot) return null

  const modelHistory = snapshot.models_history ?? EMPTY_MODEL_HISTORY
  const vendorHistory =
    snapshot.vendor_share_history ?? EMPTY_VENDOR_SHARE_HISTORY

  return {
    ...snapshot,
    models: snapshot.models ?? [],
    vendors: snapshot.vendors ?? [],
    top_movers: snapshot.top_movers ?? [],
    top_droppers: snapshot.top_droppers ?? [],
    models_history: {
      ...EMPTY_MODEL_HISTORY,
      ...modelHistory,
      models: modelHistory.models ?? [],
      points: modelHistory.points ?? [],
    },
    vendor_share_history: {
      ...EMPTY_VENDOR_SHARE_HISTORY,
      ...vendorHistory,
      vendors: vendorHistory.vendors ?? [],
      points: vendorHistory.points ?? [],
    },
  }
}
