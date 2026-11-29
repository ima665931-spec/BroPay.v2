import React, { useMemo, useState } from 'react';
import { Calculator } from 'lucide-react';
import { calculateReturns, formatCompactCurrency } from '../utils/finance';

interface ReturnsCalculatorProps {
  defaultRatePct?: number;
  defaultMonths?: number;
}

export const ReturnsCalculator: React.FC<ReturnsCalculatorProps> = ({
  defaultRatePct = 13.2,
  defaultMonths = 24,
}) => {
  const [mode, setMode] = useState<'lumpsum' | 'sip'>('lumpsum');
  const [amount, setAmount] = useState<number>(25000);
  const [ratePct, setRatePct] = useState<number>(defaultRatePct);
  const [months, setMonths] = useState<number>(defaultMonths);

  const result = useMemo(
    () =>
      calculateReturns({
        amount,
        annualRatePct: ratePct,
        months,
        mode,
      }),
    [amount, ratePct, months, mode]
  );

  const investedSharePct =
    result.totalValue > 0 ? Math.round((result.invested / result.totalValue) * 100) : 50;
  const returnsSharePct = 100 - investedSharePct;

  return (
    <section
      aria-label="Investment Returns Calculator"
      className="p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center">
            <Calculator className="w-4 h-4 text-amber-600" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-neutral-950">Returns Calculator</h3>
            <p className="text-[11px] text-neutral-500">
              Estimate maturity value before investing
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-neutral-100 border border-neutral-200">
          <button
            type="button"
            onClick={() => {
              setMode('lumpsum');
              if (amount < 5000) setAmount(25000);
            }}
            className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              mode === 'lumpsum'
                ? 'bg-[#FFD600] text-[#0A0A0A] shadow-xs'
                : 'text-neutral-600 hover:text-neutral-950'
            }`}
          >
            One-Time
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('sip');
              if (amount > 20000) setAmount(5000);
            }}
            className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              mode === 'sip'
                ? 'bg-[#FFD600] text-[#0A0A0A] shadow-xs'
                : 'text-neutral-600 hover:text-neutral-950'
            }`}
          >
            Monthly SIP
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-3.5">
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <label htmlFor="calc-amount" className="text-neutral-700 font-medium">
                {mode === 'lumpsum' ? 'Total Investment' : 'Monthly SIP Amount'}
              </label>
              <span className="font-mono font-bold text-amber-700 tabular-nums">
                {formatCompactCurrency(amount)}
              </span>
            </div>
            <input
              id="calc-amount"
              type="range"
              min={mode === 'lumpsum' ? 1000 : 500}
              max={mode === 'lumpsum' ? 200000 : 50000}
              step={500}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <label htmlFor="calc-rate" className="text-neutral-700 font-medium">
                Expected Annual Return (ROI)
              </label>
              <span className="font-mono font-bold text-amber-700 tabular-nums">
                {ratePct.toFixed(1)}% p.a.
              </span>
            </div>
            <input
              id="calc-rate"
              type="range"
              min={5}
              max={24}
              step={0.1}
              value={ratePct}
              onChange={(e) => setRatePct(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <label htmlFor="calc-months" className="text-neutral-700 font-medium">
                Duration
              </label>
              <span className="font-mono font-bold text-amber-700 tabular-nums">
                {months} Months ({(months / 12).toFixed(1)} Yrs)
              </span>
            </div>
            <input
              id="calc-months"
              type="range"
              min={3}
              max={60}
              step={3}
              value={months}
              onChange={(e) => setMonths(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 flex flex-col justify-between">
          <div>
            <p className="text-[11px] text-neutral-500">Projected Total Value</p>
            <p className="text-2xl font-extrabold text-neutral-950 font-mono tabular-nums mt-0.5">
              {formatCompactCurrency(result.totalValue)}
            </p>
            <p className="text-[11px] text-amber-700 font-semibold mt-0.5 tabular-nums">
              +{result.absoluteReturnPct.toFixed(1)}% total gain over {months} months
            </p>
          </div>

          <div className="my-3">
            <div className="h-2.5 w-full rounded-full bg-neutral-200 overflow-hidden flex">
              <div
                style={{ width: `${investedSharePct}%` }}
                className="h-full bg-neutral-400 transition-all duration-300"
              />
              <div
                style={{ width: `${returnsSharePct}%` }}
                className="h-full bg-[#FFD600] transition-all duration-300"
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-neutral-600 mt-1.5">
              <span>Principal ({investedSharePct}%)</span>
              <span className="text-amber-700 font-semibold">Est. Returns ({returnsSharePct}%)</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-neutral-200">
            <div>
              <p className="text-[11px] text-neutral-500">Invested Amount</p>
              <p className="text-xs sm:text-sm font-bold text-neutral-950 font-mono tabular-nums mt-0.5">
                {formatCompactCurrency(result.invested)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-neutral-500">Est. Wealth Gain</p>
              <p className="text-xs sm:text-sm font-bold text-emerald-600 font-mono tabular-nums mt-0.5">
                +{formatCompactCurrency(result.estimatedReturns)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
