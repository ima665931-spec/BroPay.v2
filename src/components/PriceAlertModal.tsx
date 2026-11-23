import React, { useMemo, useState } from 'react';
import { BellRing, X } from 'lucide-react';
import type {
  AlertDirection,
  AlertMetric,
  InvestmentPlan,
} from '../types/bropay';
import { validatePriceAlertInput } from '../utils/alerts';
import { formatCurrency } from '../utils/finance';

interface PriceAlertModalProps {
  plans: InvestmentPlan[];
  initialPlanId?: string;
  onClose: () => void;
  onSaveAlert: (input: {
    plan: InvestmentPlan;
    metric: AlertMetric;
    direction: AlertDirection;
    threshold: number;
  }) => void;
}

export const PriceAlertModal: React.FC<PriceAlertModalProps> = ({
  plans,
  initialPlanId,
  onClose,
  onSaveAlert,
}) => {
  const [selectedPlanId, setSelectedPlanId] = useState(
    initialPlanId ?? plans[0]?.id ?? ''
  );
  const selectedPlan = useMemo(
    () => plans.find((p) => p.id === selectedPlanId) ?? plans[0],
    [plans, selectedPlanId]
  );

  const [metric, setMetric] = useState<AlertMetric>('roi');
  const [direction, setDirection] = useState<AlertDirection>('above');
  const [thresholdStr, setThresholdStr] = useState<string>(() =>
    selectedPlan ? (selectedPlan.roiPct + 0.5).toFixed(1) : '12.0'
  );
  const [errorMsg, setErrorMsg] = useState('');

  const handlePlanChange = (nextPlanId: string) => {
    setSelectedPlanId(nextPlanId);
    const nextPlan = plans.find((p) => p.id === nextPlanId);
    if (!nextPlan) return;
    if (metric === 'roi') {
      const offset = direction === 'above' ? 0.5 : -0.5;
      setThresholdStr(Math.max(0.5, nextPlan.roiPct + offset).toFixed(1));
    } else {
      const factor = direction === 'above' ? 1.02 : 0.98;
      setThresholdStr((nextPlan.unitPrice * factor).toFixed(2));
    }
  };

  const handleMetricChange = (nextMetric: AlertMetric) => {
    setMetric(nextMetric);
    setErrorMsg('');
    if (!selectedPlan) return;
    if (nextMetric === 'roi') {
      const offset = direction === 'above' ? 0.5 : -0.5;
      setThresholdStr(Math.max(0.5, selectedPlan.roiPct + offset).toFixed(1));
    } else {
      const factor = direction === 'above' ? 1.02 : 0.98;
      setThresholdStr((selectedPlan.unitPrice * factor).toFixed(2));
    }
  };

  const handleDirectionChange = (nextDir: AlertDirection) => {
    setDirection(nextDir);
    if (!selectedPlan) return;
    if (metric === 'roi') {
      const offset = nextDir === 'above' ? 0.5 : -0.5;
      setThresholdStr(Math.max(0.5, selectedPlan.roiPct + offset).toFixed(1));
    } else {
      const factor = nextDir === 'above' ? 1.02 : 0.98;
      setThresholdStr((selectedPlan.unitPrice * factor).toFixed(2));
    }
  };

  const applyOffsetPreset = (pctDelta: number) => {
    if (!selectedPlan) return;
    if (metric === 'roi') {
      setThresholdStr(Math.max(0.5, selectedPlan.roiPct + pctDelta).toFixed(1));
    } else {
      setThresholdStr(
        Math.max(1, selectedPlan.unitPrice * (1 + pctDelta / 100)).toFixed(2)
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;
    const numeric = Number(thresholdStr);
    const check = validatePriceAlertInput({ metric, threshold: numeric });
    if (!check.valid) {
      setErrorMsg(check.error ?? 'Enter a valid threshold.');
      return;
    }
    setErrorMsg('');
    onSaveAlert({
      plan: selectedPlan,
      metric,
      direction,
      threshold: numeric,
    });
    onClose();
  };

  if (!selectedPlan) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="price-alert-modal-title"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#141414] border border-[#FFD600]/30 p-6 max-h-[90vh] overflow-y-auto">
        <div className="w-10 h-1 bg-neutral-700 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FFD600]/15 border border-[#FFD600]/30 flex items-center justify-center shrink-0">
              <BellRing className="w-4 h-4 text-[#FFD600]" />
            </div>
            <div>
              <h2 id="price-alert-modal-title" className="text-lg font-bold text-white">
                Set Price &amp; ROI Alert
              </h2>
              <p className="text-xs text-neutral-400">
                Get notified when a plan hits your target
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close price alert modal"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="alert-plan-select"
              className="block text-xs font-medium text-neutral-300 mb-1.5"
            >
              Investment Plan
            </label>
            <select
              id="alert-plan-select"
              value={selectedPlan.id}
              onChange={(e) => handlePlanChange(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800 focus:border-[#FFD600] text-sm text-white outline-none"
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.roiPct.toFixed(1)}% · {formatCurrency(p.unitPrice)})
                </option>
              ))}
            </select>
          </div>

          {/* Current live metrics reference */}
          <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800">
            <div>
              <p className="text-[11px] text-neutral-400">Current Target ROI</p>
              <p className="text-sm font-bold font-mono text-[#FFD600] tabular-nums mt-0.5">
                {selectedPlan.roiPct.toFixed(1)}% p.a.
              </p>
            </div>
            <div>
              <p className="text-[11px] text-neutral-400">
                Current Price ({selectedPlan.unitLabel})
              </p>
              <p className="text-sm font-bold font-mono text-white tabular-nums mt-0.5">
                {formatCurrency(selectedPlan.unitPrice)}
              </p>
            </div>
          </div>

          {/* Metric toggle */}
          <div>
            <span className="block text-xs font-medium text-neutral-300 mb-1.5">
              Alert Metric
            </span>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0A0A0A] border border-neutral-800">
              <button
                type="button"
                onClick={() => handleMetricChange('roi')}
                className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                  metric === 'roi'
                    ? 'bg-[#FFD600] text-[#0A0A0A]'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Target ROI (%)
              </button>
              <button
                type="button"
                onClick={() => handleMetricChange('price')}
                className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                  metric === 'price'
                    ? 'bg-[#FFD600] text-[#0A0A0A]'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Unit Price (₹)
              </button>
            </div>
          </div>

          {/* Condition toggle */}
          <div>
            <span className="block text-xs font-medium text-neutral-300 mb-1.5">
              Trigger Condition
            </span>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0A0A0A] border border-neutral-800">
              <button
                type="button"
                onClick={() => handleDirectionChange('above')}
                className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                  direction === 'above'
                    ? 'bg-[#FFD600] text-[#0A0A0A]'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Rises Above (&gt;=)
              </button>
              <button
                type="button"
                onClick={() => handleDirectionChange('below')}
                className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                  direction === 'below'
                    ? 'bg-[#FFD600] text-[#0A0A0A]'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Drops Below (&lt;=)
              </button>
            </div>
          </div>

          {/* Threshold input */}
          <div>
            <label
              htmlFor="alert-threshold-input"
              className="block text-xs font-medium text-neutral-300 mb-1.5"
            >
              {metric === 'roi'
                ? 'Target ROI Threshold (% p.a.)'
                : `Target Price Threshold (${selectedPlan.unitLabel})`}
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-base font-bold text-[#FFD600]">
                {metric === 'roi' ? '%' : '₹'}
              </span>
              <input
                id="alert-threshold-input"
                type="number"
                step="any"
                value={thresholdStr}
                onChange={(e) => setThresholdStr(e.target.value)}
                className="w-full min-h-[50px] pl-9 pr-4 rounded-xl bg-[#0A0A0A] border border-neutral-800 focus:border-[#FFD600] text-lg font-bold font-mono text-white tabular-nums outline-none"
              />
            </div>

            <div className="grid grid-cols-4 gap-2 mt-2">
              {(metric === 'roi' ? [-1, -0.5, 0.5, 1] : [-3, -1.5, 1.5, 3]).map(
                (delta) => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => applyOffsetPreset(delta)}
                    className="min-h-[36px] rounded-lg bg-[#0A0A0A] border border-neutral-800 hover:border-[#FFD600] text-xs font-mono text-neutral-300 tabular-nums"
                  >
                    {delta > 0 ? `+${delta}%` : `${delta}%`}
                  </button>
                )
              )}
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs text-red-400" role="alert">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            className="w-full min-h-[48px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-bold text-sm transition-colors"
          >
            Create Price Alert
          </button>
        </form>
      </div>
    </div>
  );
};
