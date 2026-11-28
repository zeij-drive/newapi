import { expect, test } from 'vitest'

import { isHttpOriginUrl } from '../payment-callback-address'

test('accepts HTTP origins with public hostnames', () => {
  expect(isHttpOriginUrl('https://callback.example.com')).toBe(true)
  expect(isHttpOriginUrl('https://callback.example.com/')).toBe(true)
  expect(isHttpOriginUrl('http://callback.example.com:8080')).toBe(true)
  expect(isHttpOriginUrl('')).toBe(true)
})

test('rejects callback addresses that expose an IP or use a local hostname', () => {
  expect(isHttpOriginUrl('http://203.0.113.20:3000')).toBe(false)
  expect(isHttpOriginUrl('https://[2001:db8::1]')).toBe(false)
  expect(isHttpOriginUrl('http://localhost:3000')).toBe(false)
  expect(isHttpOriginUrl('https://api.internal')).toBe(false)
})

test('rejects callback addresses with credentials, query, fragment, or path', () => {
  expect(isHttpOriginUrl('https://user:pass@callback.example.com')).toBe(false)
  expect(isHttpOriginUrl('https://callback.example.com/path')).toBe(false)
  expect(isHttpOriginUrl('https://callback.example.com?next=/')).toBe(false)
  expect(isHttpOriginUrl('https://callback.example.com/#callback')).toBe(false)
})
