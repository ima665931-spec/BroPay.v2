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
      className="p-5 sm:p-6 rounded-2xl bg-[#141414] border border-neutral-800"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#FFD600]/15 border border-[#FFD600]/30 flex items-center justify-center">
            <Calculator className="w-4 h-4 text-[#FFD600]" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Returns Calculator</h3>
            <p className="text-xs text-neutral-400">
              Estimate maturity value before investing
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0A0A0A] border border-neutral-800">
          <button
            type="button"
            onClick={() => {
              setMode('lumpsum');
              if (amount < 5000) setAmount(25000);
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              mode === 'lumpsum'
                ? 'bg-[#FFD600] text-[#0A0A0A]'
                : 'text-neutral-400 hover:text-white'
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
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              mode === 'sip'
                ? 'bg-[#FFD600] text-[#0A0A0A]'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Monthly SIP
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-5">
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <label htmlFor="calc-amount" className="text-neutral-300 font-medium">
                {mode === 'lumpsum' ? 'Total Investment' : 'Monthly SIP Amount'}
              </label>
              <span className="font-mono font-bold text-[#FFD600] tabular-nums">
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
              className="w-full accent-[#FFD600] cursor-pointer"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <label htmlFor="calc-rate" className="text-neutral-300 font-medium">
                Expected Annual Return (ROI)
              </label>
              <span className="font-mono font-bold text-[#FFD600] tabular-nums">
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
              className="w-full accent-[#FFD600] cursor-pointer"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <label htmlFor="calc-months" className="text-neutral-300 font-medium">
                Duration
              </label>
              <span className="font-mono font-bold text-[#FFD600] tabular-nums">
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
              className="w-full accent-[#FFD600] cursor-pointer"
            />
          </div>
        </div>

        <div className="p-5 rounded-xl bg-[#0A0A0A] border border-neutral-800 flex flex-col justify-between">
          <div>
            <p className="text-xs text-neutral-400">Projected Total Value</p>
            <p className="text-3xl font-extrabold text-white font-mono tabular-nums mt-1">
              {formatCompactCurrency(result.totalValue)}
            </p>
            <p className="text-xs text-[#FFD600] font-medium mt-1 tabular-nums">
              +{result.absoluteReturnPct.toFixed(1)}% total gain over {months} months
            </p>
          </div>

          <div className="my-5">
            <div className="h-3 w-full rounded-full bg-neutral-800 overflow-hidden flex">
              <div
                style={{ width: `${investedSharePct}%` }}
                className="h-full bg-neutral-500 transition-all duration-300"
              />
              <div
                style={{ width: `${returnsSharePct}%` }}
                className="h-full bg-[#FFD600] transition-all duration-300"
              />
            </div>
            <div className="flex items-center justify-between text-xs text-neutral-400 mt-2">
              <span>Principal ({investedSharePct}%)</span>
              <span className="text-[#FFD600]">Est. Returns ({returnsSharePct}%)</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-neutral-800">
            <div>
              <p className="text-xs text-neutral-400">Invested Amount</p>
              <p className="text-sm font-bold text-white font-mono tabular-nums mt-0.5">
                {formatCompactCurrency(result.invested)}
              </p>
            </div>
            <div>
              <p className="text-xs text-neutral-400">Est. Wealth Gain</p>
              <p className="text-sm font-bold text-[#FFD600] font-mono tabular-nums mt-0.5">
                +{formatCompactCurrency(result.estimatedReturns)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
