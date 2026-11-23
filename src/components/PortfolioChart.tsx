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
  const [activeIndex, setActiveIndex] = useState(syncedData.length - 1);

  if (syncedData.length === 0) {
    return null;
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

  const selected = syncedData[activeIndex] ?? syncedData[syncedData.length - 1];
  const gain = selected.value - selected.invested;

  return (
    <div className="p-5 rounded-2xl bg-[#141414] border border-neutral-800">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <p className="text-xs text-neutral-400">
            6-Month Growth · {selected.label} 2026
          </p>
          <div className="flex items-baseline gap-3 mt-1">
            <span className="text-lg font-bold font-mono text-white tabular-nums">
              {formatCompactCurrency(selected.value)}
            </span>
            <span className="text-xs font-mono text-[#FFD600] tabular-nums">
              +{formatCompactCurrency(gain)} gain
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs text-neutral-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#FFD600] inline-block" />
            Portfolio Value
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-neutral-500 inline-block" />
            Invested
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-40 overflow-visible"
        role="img"
        aria-label="Portfolio value growth chart over 6 months"
      >
        <defs>
          <linearGradient id="bropayChartFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFD600" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#FFD600" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path d={areaPath} fill="url(#bropayChartFill)" />

        <polyline
          fill="none"
          stroke="#525252"
          strokeWidth="2"
          strokeDasharray="4 4"
          points={investedPoints}
        />

        <polyline
          fill="none"
          stroke="#FFD600"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={valuePoints}
        />

        {syncedData.map((d, idx) => {
          const cx = getX(idx);
          const cy = getY(d.value);
          const isSelected = idx === activeIndex;
          return (
            <circle
              key={d.label}
              cx={cx}
              cy={cy}
              r={isSelected ? 6 : 3.5}
              fill={isSelected ? '#FFD600' : '#0A0A0A'}
              stroke="#FFD600"
              strokeWidth="2"
            />
          );
        })}
      </svg>

      <div className="grid grid-cols-6 gap-1 mt-3 pt-2 border-t border-neutral-800/80">
        {syncedData.map((d, idx) => (
          <button
            key={d.label}
            type="button"
            onClick={() => setActiveIndex(idx)}
            className={`py-1.5 text-xs font-mono rounded-lg transition-colors ${
              idx === activeIndex
                ? 'bg-[#FFD600]/15 text-[#FFD600] font-semibold'
                : 'text-neutral-500 hover:text-neutral-200'
            }`}
          >
            {d.label}
          </button>
        ))}
      </div>
    </div>
  );
};
