import type {
  ActiveInvestment,
  Transaction,
  TransactionFilter,
  TransactionStatus,
} from '../types/bropay';

export interface ReturnsCalculationInput {
  amount: number;
  annualRatePct: number;
  months: number;
  mode: 'lumpsum' | 'sip';
}

export interface ReturnsCalculationOutput {
  invested: number;
  estimatedReturns: number;
  totalValue: number;
  absoluteReturnPct: number;
}

export interface TransactionValidationInput {
  amount: number;
  minAmount: number;
  maxAmount: number;
  availableBalance?: number;
  requireBalanceCheck?: boolean;
}

export interface TransactionValidationResult {
  valid: boolean;
  error?: string;
}

export interface PortfolioSummary {
  totalInvested: number;
  currentValue: number;
  totalPnL: number;
  returnPct: number;
  dayChange: number;
  dayChangePct: number;
}

export function formatCurrency(amount: number, masked = false): string {
  if (masked) {
    return '₹ ••••••';
  }
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return amount < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

export function formatCompactCurrency(amount: number, masked = false): string {
  if (masked) {
    return '₹ ••••';
  }
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  });
  return amount < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

export function calculateReturns(input: ReturnsCalculationInput): ReturnsCalculationOutput {
  const safeAmount = Number.isFinite(input.amount) && input.amount > 0 ? input.amount : 0;
  const safeRate = Number.isFinite(input.annualRatePct) && input.annualRatePct >= 0 ? input.annualRatePct : 0;
  const safeMonths = Number.isFinite(input.months) && input.months > 0 ? Math.round(input.months) : 0;

  if (safeAmount === 0 || safeMonths === 0) {
    return {
      invested: 0,
      estimatedReturns: 0,
      totalValue: 0,
      absoluteReturnPct: 0,
    };
  }

  if (input.mode === 'lumpsum') {
    const years = safeMonths / 12;
    const totalValue = safeAmount * Math.pow(1 + safeRate / 100, years);
    const invested = safeAmount;
    const estimatedReturns = Math.max(0, totalValue - invested);
    const absoluteReturnPct = invested > 0 ? (estimatedReturns / invested) * 100 : 0;

    return {
      invested: Math.round(invested * 100) / 100,
      estimatedReturns: Math.round(estimatedReturns * 100) / 100,
      totalValue: Math.round(totalValue * 100) / 100,
      absoluteReturnPct: Math.round(absoluteReturnPct * 100) / 100,
    };
  }

  // Monthly SIP future value: P * [((1 + r)^n - 1) / r] * (1 + r)
  const invested = safeAmount * safeMonths;
  if (safeRate === 0) {
    return {
      invested: Math.round(invested * 100) / 100,
      estimatedReturns: 0,
      totalValue: Math.round(invested * 100) / 100,
      absoluteReturnPct: 0,
    };
  }

  const monthlyRate = safeRate / 12 / 100;
  const totalValue =
    safeAmount *
    ((Math.pow(1 + monthlyRate, safeMonths) - 1) / monthlyRate) *
    (1 + monthlyRate);
  const estimatedReturns = Math.max(0, totalValue - invested);
  const absoluteReturnPct = invested > 0 ? (estimatedReturns / invested) * 100 : 0;

  return {
    invested: Math.round(invested * 100) / 100,
    estimatedReturns: Math.round(estimatedReturns * 100) / 100,
    totalValue: Math.round(totalValue * 100) / 100,
    absoluteReturnPct: Math.round(absoluteReturnPct * 100) / 100,
  };
}

export function validateTransactionAmount(
  input: TransactionValidationInput
): TransactionValidationResult {
  const { amount, minAmount, maxAmount, availableBalance = 0, requireBalanceCheck = false } = input;

  if (!Number.isFinite(amount) || amount <= 0) {
    return { valid: false, error: 'Enter a valid amount greater than ₹0.' };
  }

  if (amount < minAmount) {
    return {
      valid: false,
      error: `Minimum amount is ${formatCompactCurrency(minAmount)}.`,
    };
  }

  if (amount > maxAmount) {
    return {
      valid: false,
      error: `Maximum single transaction limit is ${formatCompactCurrency(maxAmount)}.`,
    };
  }

  if (requireBalanceCheck && amount > availableBalance) {
    return {
      valid: false,
      error: `Insufficient wallet balance (${formatCurrency(availableBalance)} available).`,
    };
  }

  return { valid: true };
}

export function computePortfolioSummary(holdings: ActiveInvestment[]): PortfolioSummary {
  if (holdings.length === 0) {
    return {
      totalInvested: 0,
      currentValue: 0,
      totalPnL: 0,
      returnPct: 0,
      dayChange: 0,
      dayChangePct: 0,
    };
  }

  const totalInvested = holdings.reduce((acc, h) => acc + h.investedAmount, 0);
  const currentValue = holdings.reduce((acc, h) => acc + h.currentValue, 0);
  const totalPnL = currentValue - totalInvested;
  const returnPct = totalInvested > 0 ? (totalPnL / totalInvested) * 100 : 0;
  const dayChange = holdings.reduce((acc, h) => acc + h.dayChangeAmount, 0);
  const prevValue = currentValue - dayChange;
  const dayChangePct = prevValue > 0 ? (dayChange / prevValue) * 100 : 0;

  return {
    totalInvested: Math.round(totalInvested * 100) / 100,
    currentValue: Math.round(currentValue * 100) / 100,
    totalPnL: Math.round(totalPnL * 100) / 100,
    returnPct: Math.round(returnPct * 100) / 100,
    dayChange: Math.round(dayChange * 100) / 100,
    dayChangePct: Math.round(dayChangePct * 100) / 100,
  };
}

export function filterTransactions(
  transactions: Transaction[],
  filter: TransactionFilter,
  query: string,
  statusFilter: 'all' | TransactionStatus = 'all'
): Transaction[] {
  const normalizedQuery = query.trim().toLowerCase();

  return transactions.filter((txn) => {
    const matchesCategory = filter === 'all' || txn.type === filter;
    if (!matchesCategory) {
      return false;
    }
    if (statusFilter !== 'all' && txn.status !== statusFilter) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return (
      txn.title.toLowerCase().includes(normalizedQuery) ||
      txn.subtitle.toLowerCase().includes(normalizedQuery) ||
      txn.referenceId.toLowerCase().includes(normalizedQuery) ||
      txn.paymentMethod.toLowerCase().includes(normalizedQuery) ||
      (txn.orderCode ?? '').toLowerCase().includes(normalizedQuery) ||
      (txn.utr ?? '').toLowerCase().includes(normalizedQuery) ||
      (txn.counterparty ?? '').toLowerCase().includes(normalizedQuery) ||
      (txn.note ?? '').toLowerCase().includes(normalizedQuery)
    );
  });
}

export function generateTxnRef(): string {
  const randomDigits = Math.floor(10000000 + Math.random() * 90000000);
  return `BP${randomDigits}`;
}

export interface PortfolioChartPoint {
  label: string;
  invested: number;
  value: number;
}

export function buildPortfolioChartSeries(
  holdings: ActiveInvestment[]
): PortfolioChartPoint[] {
  if (holdings.length === 0) {
    return [];
  }

  let runningInvested = 0;
  let runningValue = 0;
  const points: PortfolioChartPoint[] = [];

  holdings.forEach((h, idx) => {
    runningInvested = Math.round((runningInvested + h.investedAmount) * 100) / 100;
    runningValue = Math.round((runningValue + h.currentValue) * 100) / 100;
    const shortLabel =
      h.startDate.split(' ').slice(0, 2).join(' ') || `Order ${idx + 1}`;
    points.push({
      label: shortLabel,
      invested: runningInvested,
      value: runningValue,
    });
  });

  if (points.length === 1) {
    return [
      { label: 'Start', invested: 0, value: 0 },
      points[0],
    ];
  }

  return points;
}

