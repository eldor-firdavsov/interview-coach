import { expect, test } from 'vitest'
import { SAMPLES } from '@/lib/samples'

test('three samples, each a valid job description', () => {
  expect(SAMPLES.map(s => s.id)).toEqual(['frontend', 'data-analyst', 'product-manager'])
  for (const s of SAMPLES) {
    expect(s.text.trim().length).toBeGreaterThanOrEqual(100)
    expect(s.text.trim().length).toBeLessThanOrEqual(12_000)
  }
})
