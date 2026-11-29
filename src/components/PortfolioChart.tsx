import React, { useState } from 'react';
import { formatCompactCurrency } from '../utils/finance';

export interface PortfolioPoint {
  label: string;
  invested: number;
  value: number;
}

interface PortfolioChartProps {
  data: PortfolioPoint[];
  liveInvested?: number;
  liveValue?: number;
}

export const PortfolioChart: React.FC<PortfolioChartProps> = ({
  data,
  liveInvested,
  liveValue,
}) => {
  const syncedData = data.map((point, idx) =>
    idx === data.length - 1 && liveInvested !== undefined && liveValue !== undefined
      ? { ...point, invested: liveInvested, value: liveValue }
      : point
  );
  const [activeIndex, setActiveIndex] = useState(Math.max(0, syncedData.length - 1));

  if (syncedData.length === 0) {
    return (
      <div className="p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs h-full flex flex-col items-center justify-center text-center min-h-[160px]">
        <p className="text-sm font-bold text-neutral-950">No portfolio history yet</p>
        <p className="text-xs text-neutral-500 mt-1 max-w-xs">
          Your live portfolio valuation curve will plot automatically as you purchase holdings.
        </p>
      </div>
    );
  }

  const width = 600;
  const height = 165;
  const padX = 24;
  const padY = 18;

  const allVals = syncedData.flatMap((d) => [d.invested, d.value]);
  const minVal = Math.min(...allVals) * 0.92;
  const maxVal = Math.max(...allVals) * 1.05;
  const range = Math.max(1, maxVal - minVal);

  const getX = (idx: number) =>
    padX + (idx / Math.max(1, syncedData.length - 1)) * (width - padX * 2);
  const getY = (val: number) =>
    height - padY - ((val - minVal) / range) * (height - padY * 2);

  const valuePoints = syncedData.map((d, idx) => `${getX(idx)},${getY(d.value)}`).join(' ');
  const investedPoints = syncedData
    .map((d, idx) => `${getX(idx)},${getY(d.invested)}`)
    .join(' ');

  const areaPath = [
    `M ${getX(0)},${height - padY}`,
    ...syncedData.map((d, idx) => `L ${getX(idx)},${getY(d.value)}`),
    `L ${getX(syncedData.length - 1)},${height - padY}`,
    'Z',
  ].join(' ');

  const safeIndex = Math.min(activeIndex, syncedData.length - 1);
  const selected = syncedData[safeIndex] ?? syncedData[syncedData.length - 1];
  const gain = selected.value - selected.invested;

  return (
    <div className="p-3.5 sm:p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div>
          <p className="text-[11px] text-neutral-500">
            Portfolio Growth · {selected.label}
          </p>
          <div className="flex items-baseline gap-2.5 mt-0.5">
            <span className="text-base font-bold font-mono text-neutral-950 tabular-nums">
              {formatCompactCurrency(selected.value)}
            </span>
            <span className="text-xs font-mono font-semibold text-amber-700 tabular-nums">
              {gain >= 0 ? '+' : ''}
              {formatCompactCurrency(gain)} gain
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-neutral-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-amber-500 inline-block" />
            Portfolio Value
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-neutral-400 inline-block" />
            Invested
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-32 sm:h-36 overflow-visible"
        role="img"
        aria-label="Portfolio value growth chart"
      >
        <defs>
          <linearGradient id="bropayChartFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path d={areaPath} fill="url(#bropayChartFill)" />

        <polyline
          fill="none"
          stroke="#A1A1AA"
          strokeWidth="2"
          strokeDasharray="4 4"
          points={investedPoints}
        />

        <polyline
          fill="none"
          stroke="#D97706"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={valuePoints}
        />

        {syncedData.map((d, idx) => {
          const cx = getX(idx);
          const cy = getY(d.value);
          const isSelected = idx === safeIndex;
          return (
            <circle
              key={`${d.label}-${idx}`}
              cx={cx}
              cy={cy}
              r={isSelected ? 6 : 3.5}
              fill={isSelected ? '#D97706' : '#FFFFFF'}
              stroke="#D97706"
              strokeWidth="2"
            />
          );
        })}
      </svg>

      <div className="grid grid-flow-col auto-cols-fr gap-1 mt-2 pt-1.5 border-t border-neutral-200">
        {syncedData.map((d, idx) => (
          <button
            key={`${d.label}-${idx}`}
            type="button"
            onClick={() => setActiveIndex(idx)}
            className={`py-1.5 text-xs font-mono rounded-lg transition-colors truncate px-1 ${
              idx === safeIndex
                ? 'bg-amber-50 text-amber-700 font-semibold'
                : 'text-neutral-500 hover:text-neutral-950'
            }`}
          >
            {d.label}
          </button>
        ))}
      </div>
    </div>
  );
};
