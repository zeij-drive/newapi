export type UsageRange = '7d' | '30d'

export interface UsagePoint {
  label: string
  value: number
}

export interface ModelUsage {
  name: string
  tokens: number
}

export interface RecentRequest {
  id: string
  model: string
  tokens: number
  latency: number
  status: 'success' | 'failed'
  time: string
}

export interface UsageSnapshot {
  requests: number
  successfulRequests: number
  tokens: number
  points: UsagePoint[]
  models: ModelUsage[]
}

export const USAGE_SNAPSHOTS: Record<UsageRange, UsageSnapshot> = {
  '7d': {
    requests: 28412,
    successfulRequests: 27988,
    tokens: 8420000,
    points: [
      { label: 'Mon', value: 2880 },
      { label: 'Tue', value: 3240 },
      { label: 'Wed', value: 3790 },
      { label: 'Thu', value: 3410 },
      { label: 'Fri', value: 4280 },
      { label: 'Sat', value: 5180 },
      { label: 'Sun', value: 5632 },
    ],
    models: [
      { name: 'Claude 3.7 Sonnet', tokens: 4200000 },
      { name: 'GPT-4.1', tokens: 2560000 },
      { name: 'DeepSeek V3', tokens: 1120000 },
      { name: 'Gemini 2.5 Pro', tokens: 540000 },
    ],
  },
  '30d': {
    requests: 103872,
    successfulRequests: 102314,
    tokens: 32600000,
    points: [
      { label: '1–4', value: 11600 },
      { label: '5–8', value: 13800 },
      { label: '9–12', value: 12700 },
      { label: '13–16', value: 14400 },
      { label: '17–20', value: 15900 },
      { label: '21–24', value: 17300 },
      { label: '25–30', value: 18172 },
    ],
    models: [
      { name: 'Claude 3.7 Sonnet', tokens: 16280000 },
      { name: 'GPT-4.1', tokens: 9780000 },
      { name: 'DeepSeek V3', tokens: 4560000 },
      { name: 'Gemini 2.5 Pro', tokens: 1980000 },
    ],
  },
}

export const RECENT_REQUESTS: RecentRequest[] = [
  {
    id: 'req_8c21f4aa',
    model: 'Claude 3.7 Sonnet',
    tokens: 1842,
    latency: 1.2,
    status: 'success',
    time: '09:42:18',
  },
  {
    id: 'req_4b1e903d',
    model: 'GPT-4.1',
    tokens: 6240,
    latency: 2.4,
    status: 'success',
    time: '09:40:52',
  },
  {
    id: 'req_91ac52e8',
    model: 'DeepSeek V3',
    tokens: 3104,
    latency: 0.87,
    status: 'success',
    time: '09:38:07',
  },
  {
    id: 'req_76d02b11',
    model: 'GPT-4.1',
    tokens: 0,
    latency: 2.1,
    status: 'failed',
    time: '09:35:41',
  },
]

for (const snapshot of Object.values(USAGE_SNAPSHOTS)) {
  const requestTotal = snapshot.points.reduce(
    (sum, point) => sum + point.value,
    0
  )
  const tokenTotal = snapshot.models.reduce(
    (sum, model) => sum + model.tokens,
    0
  )

  if (requestTotal !== snapshot.requests || tokenTotal !== snapshot.tokens) {
    throw new Error('UI preview sample data totals do not reconcile')
  }
}
