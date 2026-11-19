import { useId } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatDate } from '@kopeja/shared';
import { CHART, fmt, shortDate } from './chartUtils';

export interface WeightPoint {
  date: string;
  weightKg: number;
  isEstimated: boolean;
}

interface Props {
  data: WeightPoint[];
  ariaLabel: string;
  tooltipDate: string;
  tooltipWeight: string;
  estimatedLabel: string;
  height?: number;
}

interface DotArgs {
  cx?: number;
  cy?: number;
  payload?: unknown;
  key?: React.Key | null;
}

/** Weight over time. Weighings that were only estimated are drawn as hollow dots. */
export function WeightChart({ data, ariaLabel, tooltipDate, tooltipWeight, estimatedLabel, height = 260 }: Props) {
  const id = useId();
  const min = Math.min(...data.map((d) => d.weightKg));
  const max = Math.max(...data.map((d) => d.weightKg));
  const pad = Math.max(2, (max - min) * 0.15);
  return (
    <div role="group" aria-label={ariaLabel} aria-describedby={id}>
      <p id={id} className="sr-only">
        {ariaLabel}
      </p>
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke={CHART.grid} strokeDasharray="3 3" />
          <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fontSize: 12, fill: CHART.axis }} tickLine={false} axisLine={false} minTickGap={24} />
          <YAxis
            width={46}
            domain={[Math.floor(min - pad), Math.ceil(max + pad)]}
            tick={{ fontSize: 12, fill: CHART.axis }}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
          <Tooltip
            content={(p) => {
              const row = p.payload?.[0]?.payload as WeightPoint | undefined;
              if (!p.active || !row) return null;
              return (
                <div className="rounded-2xl border bg-popover px-3 py-2 text-sm shadow-lift">
                  <p className="font-semibold text-forest-900">
                    {tooltipDate}: {formatDate(row.date)}
                  </p>
                  <p>
                    {tooltipWeight}: <span className="font-semibold">{fmt(row.weightKg)} kg</span>
                    {row.isEstimated && <span className="ml-1 text-muted-foreground">({estimatedLabel})</span>}
                  </p>
                </div>
              );
            }}
          />
          <Line
            type="monotone"
            dataKey="weightKg"
            stroke={CHART.forest}
            strokeWidth={2.5}
            isAnimationActive={false}
            dot={(props: DotArgs) => {
              const { cx, cy, key } = props;
              const payload = props.payload as WeightPoint | undefined;
              if (cx === undefined || cy === undefined || !payload) return <g key={key} />;
              return (
                <circle
                  key={key}
                  cx={cx}
                  cy={cy}
                  r={5}
                  stroke={CHART.forest}
                  strokeWidth={2}
                  fill={payload.isEstimated ? 'white' : CHART.forest}
                />
              );
            }}
            activeDot={{ r: 7 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
