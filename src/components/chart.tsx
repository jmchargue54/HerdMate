'use client';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceArea,
  ReferenceLine,
} from 'recharts';
import type { Weight } from '@/lib/types';
import { formatDate } from '@/lib/utils';
export function GrowthChart({
  weights,
  showDate,
  projection,
  min,
  max,
}: {
  weights: Weight[];
  showDate?: string;
  projection?: number | null;
  min?: number;
  max?: number;
}) {
  const sorted = weights.toSorted((a, b) => a.measured_on.localeCompare(b.measured_on));
  const points: { date: string; time: number; actual?: number; projected?: number }[] = sorted.map(
    (w, i) => ({
      date: w.measured_on,
      time: Date.parse(w.measured_on + 'T12:00:00Z'),
      actual: w.weight,
      projected: i === sorted.length - 1 ? w.weight : undefined,
    }),
  );
  if (
    showDate &&
    projection !== null &&
    projection !== undefined &&
    showDate > (sorted.at(-1)?.measured_on || '')
  )
    points.push({
      date: showDate,
      time: Date.parse(showDate + 'T12:00:00Z'),
      actual: undefined,
      projected: Math.round(projection * 10) / 10,
    });
  if (!weights.length)
    return (
      <div className="empty-state">
        Your growth story starts with a weight.
        <br />
        <small>Record two weights on different dates to see a trend.</small>
      </div>
    );
  return (
    <div
      className="chart-wrap"
      role="img"
      aria-label={`Weight chart with ${weights.length} measurements in pounds. Latest ${sorted.at(-1)?.weight} pounds.`}
    >
      <ResponsiveContainer
        width="100%"
        height="100%"
        minWidth={0}
        initialDimension={{ width: 600, height: 245 }}
        style={{ overflow: 'hidden' }}
      >
        <AreaChart data={points} margin={{ top: 18, right: 20, left: 0, bottom: 8 }}>
          <defs>
            <linearGradient id="weight-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4b775a" stopOpacity={0.18} />
              <stop offset="100%" stopColor="#4b775a" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="#eceee8" strokeDasharray="4 4" />
          <XAxis
            dataKey="time"
            type="number"
            scale="time"
            domain={['dataMin', 'dataMax']}
            tickFormatter={(v) =>
              new Date(Number(v)).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                timeZone: 'UTC',
              })
            }
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: '#7b817a' }}
            minTickGap={25}
          />
          <YAxis
            unit=" lb"
            width={58}
            domain={['auto', 'auto']}
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: '#7b817a' }}
          />
          {min && max && (
            <ReferenceArea
              y1={min}
              y2={max}
              fill="#dce8ce"
              fillOpacity={0.5}
              label={{
                value: 'Target range',
                position: 'insideTopRight',
                fontSize: 11,
                fill: '#5b704b',
              }}
            />
          )}
          <Tooltip
            labelFormatter={(v) => formatDate(new Date(Number(v)).toISOString())}
            formatter={(v) => [`${v} lb`]}
            contentStyle={{ border: '1px solid #e6e8e0', borderRadius: 10, fontSize: 12 }}
          />
          <Area
            name="Recorded weight"
            isAnimationActive={false}
            type="linear"
            dataKey="actual"
            stroke="#42694d"
            strokeWidth={2.5}
            fill="url(#weight-fill)"
            dot={{ r: 4, fill: '#fff', strokeWidth: 2 }}
            connectNulls={false}
          />
          <Area
            name="Projected weight"
            isAnimationActive={false}
            type="linear"
            dataKey="projected"
            stroke="#a48b58"
            strokeDasharray="6 5"
            strokeWidth={2}
            fill="transparent"
          />
          {showDate && (
            <ReferenceLine
              x={Date.parse(showDate + 'T12:00:00Z')}
              stroke="#a48b58"
              strokeDasharray="3 3"
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
