import type {
  AlertDirection,
  AlertMetric,
  InvestmentPlan,
  PriceAlert,
} from '../types/bropay';
import { formatCurrency } from './finance';

export interface PriceAlertValidationInput {
  metric: AlertMetric;
  threshold: number;
}

export interface PriceAlertValidationResult {
  valid: boolean;
  error?: string;
}

export interface EvaluatedAlertsResult {
  updatedAlerts: PriceAlert[];
  newlyTriggered: PriceAlert[];
}

export function validatePriceAlertInput(
  input: PriceAlertValidationInput
): PriceAlertValidationResult {
  const { metric, threshold } = input;

  if (!Number.isFinite(threshold) || threshold <= 0) {
    return {
      valid: false,
      error:
        metric === 'roi'
          ? 'Enter a target ROI greater than 0%.'
          : 'Enter a target price threshold greater than ₹0.',
    };
  }

  if (metric === 'roi' && threshold > 100) {
    return {
      valid: false,
      error: 'Target ROI cannot exceed 100% p.a.',
    };
  }

  return { valid: true };
}

export function isAlertConditionMet(
  currentValue: number,
  direction: AlertDirection,
  threshold: number
): boolean {
  if (!Number.isFinite(currentValue) || !Number.isFinite(threshold)) {
    return false;
  }
  return direction === 'above'
    ? currentValue >= threshold
    : currentValue <= threshold;
}

export function evaluatePriceAlerts(
  alerts: PriceAlert[],
  plans: InvestmentPlan[],
  timestampLabel = 'Just now'
): EvaluatedAlertsResult {
  const planMap = new Map(plans.map((p) => [p.id, p]));
  const newlyTriggered: PriceAlert[] = [];

  const updatedAlerts = alerts.map((alert) => {
    if (alert.status !== 'active') {
      return alert;
    }

    const plan = planMap.get(alert.planId);
    if (!plan) {
      return alert;
    }

    const currentValue = alert.metric === 'roi' ? plan.roiPct : plan.unitPrice;
    if (isAlertConditionMet(currentValue, alert.direction, alert.threshold)) {
      const triggeredAlert: PriceAlert = {
        ...alert,
        status: 'triggered',
        triggeredAt: timestampLabel,
        triggeredValue: currentValue,
      };
      newlyTriggered.push(triggeredAlert);
      return triggeredAlert;
    }

    return alert;
  });

  return { updatedAlerts, newlyTriggered };
}

export function formatAlertCondition(
  metric: AlertMetric,
  direction: AlertDirection,
  threshold: number
): string {
  const op = direction === 'above' ? '>=' : '<=';
  if (metric === 'roi') {
    return `ROI ${op} ${threshold.toFixed(1)}%`;
  }
  return `Price ${op} ${formatCurrency(threshold)}`;
}

export function applySimulatedMarketMove(
  plans: InvestmentPlan[],
  directionBias: 'up' | 'down' | 'mixed' = 'mixed'
): InvestmentPlan[] {
  return plans.map((plan, idx) => {
    const sign =
      directionBias === 'up'
        ? 1
        : directionBias === 'down'
        ? -1
        : idx % 2 === 0
        ? 1
        : -1;

    const priceDeltaPct = sign * (0.018 + (idx % 3) * 0.008);
    const roiDelta = sign * (0.3 + (idx % 2) * 0.2);

    const nextUnitPrice = Math.max(
      1,
      Math.round(plan.unitPrice * (1 + priceDeltaPct) * 100) / 100
    );
    const nextRoiPct = Math.max(
      1,
      Math.round((plan.roiPct + roiDelta) * 10) / 10
    );

    return {
      ...plan,
      unitPrice: nextUnitPrice,
      roiPct: nextRoiPct,
    };
  });
}
