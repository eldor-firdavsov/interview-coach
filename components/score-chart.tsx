'use client'

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatDate } from '@/lib/format-date'

const tick = { fill: 'var(--muted-foreground)', fontSize: 13 }

export function ScoreChart({ points }: { points: { date: string; score: number }[] }) {
  const data = points.map((p, i) => ({ ...p, index: i }))
  return (
    <div className="h-64 w-full" role="img" aria-label={`Overall scores, oldest first: ${points.map(p => p.score).join(', ')}`}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 12, right: 24, bottom: 0, left: -24 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="index" tickFormatter={i => formatDate(data[i].date)} tick={tick} axisLine={false} tickLine={false} minTickGap={24} padding={{ left: 16, right: 16 }} />
          <YAxis domain={[1, 10]} ticks={[1, 4, 7, 10]} tick={tick} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ stroke: 'var(--input)' }}
            content={({ active, payload }) => active && payload?.[0] ? (
              <div className="border border-border bg-popover px-3 py-2 text-sm text-popover-foreground">
                <span className="font-bold">{payload[0].payload.score} out of 10</span><br />{formatDate(payload[0].payload.date)}
              </div>
            ) : null}
          />
          <Line
            dataKey="score" type="linear" stroke="var(--chart-line)" strokeWidth={2} isAnimationActive={false}
            dot={{ r: 5, fill: 'var(--chart-line)', stroke: 'var(--background)', strokeWidth: 2 }}
            activeDot={{ r: 7, fill: 'var(--chart-line)', stroke: 'var(--background)', strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
