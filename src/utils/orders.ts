import type { InvestmentPlan } from '../types/bropay';

export type LiveOrderSide = 'BUY' | 'SELL' | 'SIP';
export type LiveOrderFilter = 'ALL' | LiveOrderSide;

export interface LiveOrder {
  id: string;
  orderCode: string;
  planId: string;
  planName: string;
  shortName: string;
  category: string;
  side: LiveOrderSide;
  amount: number;
  roiPct: number;
  traderHandle: string;
  ageSeconds: number;
}

export const ORDER_WINDOW_SIZE = 10;

const TRADER_HANDLES = [
  '@arjun.upi',
  '@priya.pay',
  '@rohan.k',
  '@neha.in',
  '@kabir.v',
  '@ananya.m',
  '@vikram.d',
  '@sana.r',
  '@dev.bropay',
  '@isha.t',
  '@manav.s',
  '@tara.g',
];

const AMOUNT_TIERS = [
  550, 1200, 2450, 3800, 5500, 8250, 11400, 16500, 22800, 34500, 48900, 67200, 92500, 124000,
];

export function generateLiveOrder(
  seq: number,
  plans: InvestmentPlan[],
  seedFloat: number = Math.random()
): LiveOrder {
  const safePlans = plans.length > 0 ? plans : [];
  const planIdx = Math.floor(seedFloat * 997 + seq) % Math.max(1, safePlans.length);
  const plan = safePlans[planIdx] ?? {
    id: 'plan-prime-yield',
    name: 'BroPay Prime Fixed Yield',
    shortName: 'Prime Yield',
    category: 'Fixed Yield',
    roiPct: 11.4,
    minAmount: 1000,
  };

  const sideRoll = (seq * 7 + Math.floor(seedFloat * 100)) % 20;
  const side: LiveOrderSide = sideRoll < 11 ? 'BUY' : sideRoll < 16 ? 'SELL' : 'SIP';

  const baseTier =
    AMOUNT_TIERS[(seq * 5 + Math.floor(seedFloat * 31)) % AMOUNT_TIERS.length];
  const variance = Math.round(((seedFloat * 950) % 900) / 50) * 50;
  const amount = Math.max(plan.minAmount ?? 500, baseTier + variance);

  const handle =
    TRADER_HANDLES[(seq * 3 + Math.floor(seedFloat * 17)) % TRADER_HANDLES.length];
  const codeNum = 1000 + ((seq * 137 + Math.floor(seedFloat * 8999)) % 9000);

  return {
    id: `ord-${seq}-${codeNum}`,
    orderCode: `ORD-${codeNum}`,
    planId: plan.id,
    planName: plan.name,
    shortName: plan.shortName,
    category: plan.category,
    side,
    amount,
    roiPct: plan.roiPct,
    traderHandle: handle,
    ageSeconds: 0,
  };
}

export function createInitialLiveOrders(
  plans: InvestmentPlan[],
  count: number = ORDER_WINDOW_SIZE
): LiveOrder[] {
  const list: LiveOrder[] = [];
  for (let i = 0; i < count; i++) {
    const seed = ((i * 37 + 13) % 97) / 97;
    const order = generateLiveOrder(i + 1, plans, seed);
    list.push({ ...order, ageSeconds: i });
  }
  return list;
}

export function tickLiveOrderFeed(params: {
  currentOrders: LiveOrder[];
  plans: InvestmentPlan[];
  nextSeq: number;
  targetCount?: number;
  seedFloat?: number;
}): {
  orders: LiveOrder[];
  vanishedIds: string[];
  addedOrders: LiveOrder[];
  nextSeq: number;
} {
  const targetCount = params.targetCount ?? ORDER_WINDOW_SIZE;
  const seed = params.seedFloat ?? Math.random();
  const aged = params.currentOrders.map((o) => ({
    ...o,
    ageSeconds: o.ageSeconds + 1,
  }));

  // Each second: vanish 2 or 3 existing orders from varied slots (preferring older ones)
  const vanishCount = aged.length <= 2 ? aged.length : seed > 0.45 ? 3 : 2;
  const vanishIndices = new Set<number>();

  if (aged.length > 0) {
    // Always remove the oldest item at the bottom so queue flows naturally
    vanishIndices.add(aged.length - 1);
    let cursor = 0;
    while (vanishIndices.size < vanishCount && cursor < aged.length) {
      const candidateIdx =
        aged.length > 3
          ? Math.max(
              1,
              Math.floor(
                ((seed * 100 + cursor * 31 + params.nextSeq) % (aged.length - 1))
              )
            )
          : cursor;
      vanishIndices.add(candidateIdx);
      cursor++;
    }
  }

  const vanishedIds: string[] = [];
  const surviving: LiveOrder[] = [];
  aged.forEach((order, idx) => {
    if (vanishIndices.has(idx)) {
      vanishedIds.push(order.id);
    } else {
      surviving.push(order);
    }
  });

  // Add new orders with varied amounts to bring visible window back to targetCount (10)
  const needed = Math.max(1, targetCount - surviving.length);
  const addedOrders: LiveOrder[] = [];
  let seqCursor = params.nextSeq;

  for (let i = 0; i < needed; i++) {
    const itemSeed = ((seed * 1000 + i * 29 + seqCursor * 13) % 991) / 991;
    addedOrders.push(generateLiveOrder(seqCursor, params.plans, itemSeed));
    seqCursor++;
  }

  return {
    orders: [...addedOrders, ...surviving].slice(0, targetCount),
    vanishedIds,
    addedOrders,
    nextSeq: seqCursor,
  };
}

export function filterLiveOrders(
  orders: LiveOrder[],
  filter: LiveOrderFilter
): LiveOrder[] {
  if (filter === 'ALL') return orders;
  return orders.filter((o) => o.side === filter);
}

export function computeLiveOrderStats(orders: LiveOrder[]): {
  visibleCount: number;
  totalVolume: number;
  buyCount: number;
  sellCount: number;
  sipCount: number;
} {
  return orders.reduce(
    (acc, o) => {
      acc.visibleCount += 1;
      acc.totalVolume += o.amount;
      if (o.side === 'BUY') acc.buyCount += 1;
      else if (o.side === 'SELL') acc.sellCount += 1;
      else acc.sipCount += 1;
      return acc;
    },
    {
      visibleCount: 0,
      totalVolume: 0,
      buyCount: 0,
      sellCount: 0,
      sipCount: 0,
    }
  );
}
