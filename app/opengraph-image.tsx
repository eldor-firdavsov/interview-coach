import { ImageResponse } from 'next/og'

export const alt = 'Markup: practice for this job, not generic questions'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 80, background: '#f5f7fb', color: '#17204a' }}>
      <div style={{ display: 'flex', alignSelf: 'flex-start', background: '#ffe45c', padding: '8px 20px', fontSize: 44, fontWeight: 700 }}>Markup</div>
      <div style={{ display: 'flex', fontSize: 92, fontWeight: 800, lineHeight: 1.05, letterSpacing: -3 }}>Practice for this job, not generic questions</div>
      <div style={{ display: 'flex', gap: 6 }}>
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} style={{ width: 40, height: 64, border: '3px solid #17204a', background: i < 8 ? '#ffe45c' : 'transparent' }} />
        ))}
      </div>
    </div>,
    size,
  )
}
