import { expect, test } from 'vitest'
import { SAMPLES } from '@/lib/samples'

test.each(Object.entries(SAMPLES))('three %s samples, each a valid job description', (_, samples) => {
  expect(samples.map(s => s.id)).toEqual(['frontend', 'data-analyst', 'product-manager'])
  for (const s of samples) {
    expect(s.text.trim().length).toBeGreaterThanOrEqual(100)
    expect(s.text.trim().length).toBeLessThanOrEqual(12_000)
  }
})
