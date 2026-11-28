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

export function isHttpOriginUrl(value: string): boolean {
  const trimmed = value.trim()
  if (!trimmed) return true

  try {
    const url = new URL(trimmed)
    const isHttpProtocol = url.protocol === 'http:' || url.protocol === 'https:'
    const hasNoPath = url.pathname === '' || url.pathname === '/'
    const hostname = url.hostname.replace(/\.$/, '').toLowerCase()
    const hostnameLabels = hostname.split('.')
    const topLevelLabel = hostnameLabels.at(-1) ?? ''
    const hasPublicHostname =
      hostnameLabels.length > 1 &&
      hostname.length <= 253 &&
      hostnameLabels.every(
        (label) =>
          label.length <= 63 && /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)
      ) &&
      /[a-z]/.test(topLevelLabel) &&
      !['local', 'localhost', 'internal', 'test', 'invalid'].includes(
        topLevelLabel
      )

    return (
      isHttpProtocol &&
      hasNoPath &&
      !url.search &&
      !url.hash &&
      !url.username &&
      !url.password &&
      hasPublicHostname
    )
  } catch {
    return false
  }
}
