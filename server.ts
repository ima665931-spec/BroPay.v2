import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { INVESTMENT_PLANS } from './src/data/catalog.ts';
import { resolveLocationFromIp } from './src/utils/admin.ts';
import {
  DEFAULT_ORDER_FEED_CONFIG,
  ORDER_WINDOW_SIZE,
  USDT_MARKET_PRICE_INR,
  calculateOrderFeeBreakdown,
  calculateUsdtBuyQuote,
  createInitialLiveOrders,
  filterLiveOrders,
  sanitizeOrderFeedConfig,
  tickLiveOrderFeed,
  type LiveOrder,
  type LiveOrderFilter,
  type LiveOrderSide,
  type OrderCurrencyFilter,
  type OrderFeedConfig,
} from './src/utils/orders.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  // Backend-managed live 1-second order stream with admin-configurable bounds
  let orderFeedConfig: OrderFeedConfig = { ...DEFAULT_ORDER_FEED_CONFIG };
  const getUsdtPoolSize = (count: number) => Math.max(4, Math.min(count, 10));
  let inrLiveOrders: LiveOrder[] = createInitialLiveOrders(
    INVESTMENT_PLANS,
    orderFeedConfig.visibleOrderCount,
    orderFeedConfig,
    'INR'
  );
  let usdtLiveOrders: LiveOrder[] = createInitialLiveOrders(
    INVESTMENT_PLANS,
    getUsdtPoolSize(orderFeedConfig.visibleOrderCount),
    orderFeedConfig,
    'USDT'
  );
  let liveOrders: LiveOrder[] = [...inrLiveOrders, ...usdtLiveOrders];
  let nextSeq = ORDER_WINDOW_SIZE + 21;
  const sseClients = new Set<express.Response>();

  const broadcastOrders = () => {
    if (sseClients.size === 0) return;
    const payload = `data: ${JSON.stringify({ orders: liveOrders })}\n\n`;
    for (const client of sseClients) {
      try {
        client.write(payload);
      } catch {
        sseClients.delete(client);
      }
    }
  };

  setInterval(() => {
    const inrTick = tickLiveOrderFeed({
      currentOrders: inrLiveOrders,
      plans: INVESTMENT_PLANS,
      nextSeq,
      targetCount: orderFeedConfig.visibleOrderCount,
      config: orderFeedConfig,
      forceOrderType: 'INR',
    });
    const usdtTick = tickLiveOrderFeed({
      currentOrders: usdtLiveOrders,
      plans: INVESTMENT_PLANS,
      nextSeq: inrTick.nextSeq,
      targetCount: getUsdtPoolSize(orderFeedConfig.visibleOrderCount),
      config: orderFeedConfig,
      forceOrderType: 'USDT',
    });
    inrLiveOrders = inrTick.orders;
    usdtLiveOrders = usdtTick.orders;
    liveOrders = [...inrLiveOrders, ...usdtLiveOrders];
    nextSeq = usdtTick.nextSeq;
    broadcastOrders();
  }, 1000);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/session/ip', (req, res) => {
    const forwarded = req.headers['x-forwarded-for'];
    const rawIp = Array.isArray(forwarded)
      ? forwarded[0]
      : typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : req.socket.remoteAddress || '49.36.212.14';
    const cleanIp = rawIp.replace(/^::ffff:/, '') || '49.36.212.14';
    const displayIp = cleanIp === '127.0.0.1' || cleanIp === '::1' ? '49.36.212.14' : cleanIp;
    const geo = resolveLocationFromIp(displayIp);
    res.json({
      ip: displayIp,
      location: geo.formatted,
      isp: geo.isp,
    });
  });

  app.get('/api/orders/live', (req, res) => {
    const rawSide = String(req.query.side ?? 'ALL').toUpperCase();
    const filter: LiveOrderFilter =
      rawSide === 'BUY' || rawSide === 'SELL' || rawSide === 'SIP'
        ? rawSide
        : 'ALL';
    const rawType = String(req.query.orderType ?? 'ALL').toUpperCase();
    const currencyFilter: OrderCurrencyFilter =
      rawType === 'INR' || rawType === 'USDT' ? rawType : 'ALL';
    res.json({ orders: filterLiveOrders(liveOrders, filter, currencyFilter) });
  });

  app.get('/api/orders/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    sseClients.add(res);
    res.write(`data: ${JSON.stringify({ orders: liveOrders })}\n\n`);

    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
      }
    }, 15000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });

  app.get('/api/orders/config', (_req, res) => {
    res.json({ config: orderFeedConfig });
  });

  app.post('/api/orders/config', (req, res) => {
    orderFeedConfig = sanitizeOrderFeedConfig(req.body);
    inrLiveOrders = createInitialLiveOrders(
      INVESTMENT_PLANS,
      orderFeedConfig.visibleOrderCount,
      orderFeedConfig,
      'INR'
    );
    usdtLiveOrders = createInitialLiveOrders(
      INVESTMENT_PLANS,
      getUsdtPoolSize(orderFeedConfig.visibleOrderCount),
      orderFeedConfig,
      'USDT'
    );
    liveOrders = [...inrLiveOrders, ...usdtLiveOrders];
    nextSeq += orderFeedConfig.visibleOrderCount + 11;
    broadcastOrders();
    res.json({ config: orderFeedConfig, orders: liveOrders });
  });

  app.post('/api/orders', (req, res) => {
    const { planId, amount, side, traderHandle, orderType, usdtQty, utr, upiApp, poolUpiId } =
      req.body ?? {};
    const requestedType =
      String(orderType ?? 'INR').toUpperCase() === 'USDT' ? 'USDT' : 'INR';
    const seq = nextSeq++;
    const codeNum = 1000 + ((seq * 137) % 9000);
    const resolvedHandle =
      typeof traderHandle === 'string' && traderHandle.trim()
        ? traderHandle.trim()
        : '@you.bropay';

    if (typeof utr === 'string' && utr.trim().length > 0 && !/^\d{12}$/.test(utr.trim())) {
      res.status(400).json({ error: 'UTR must be an exact 12-digit numeric string.' });
      return;
    }

    if (requestedType === 'USDT') {
      const numericQty = Number(usdtQty);
      if (!Number.isFinite(numericQty) || numericQty <= 0) {
        res.status(400).json({ error: 'Valid positive USDT quantity is required.' });
        return;
      }
      const orderCode = `ORD-${codeNum}`;
      const marketRate = orderFeedConfig.usdtMarketRateInr ?? USDT_MARKET_PRICE_INR;
      const buyRate = orderFeedConfig.usdtBuyRateInr ?? Math.max(1, marketRate - 3);
      const quote = calculateUsdtBuyQuote({
        usdtQty: numericQty,
        marketRateInr: marketRate,
        buyRateInr: buyRate,
        pointDiscountEnabled: orderFeedConfig.pointDiscountEnabled,
        seedKey: orderCode,
      });
      const discountLabel = quote.discountInr.toFixed(2).replace(/\.00$/, '');
      const rawNet = String(req.body?.network ?? 'TRC20').toUpperCase();
      const resolvedNet =
        rawNet === 'BEP20' || rawNet === 'ERC20' ? rawNet : 'TRC20';
      const createdOrder: LiveOrder = {
        id: `ord-${seq}-${codeNum}`,
        orderCode,
        orderType: 'USDT',
        planId: 'plan-usdt-buy',
        planName: `USDT Buy (${quote.usdtQty} USDT · ₹${discountLabel}/USDT Off)`,
        shortName: `${quote.usdtQty} USDT`,
        category: 'USDT',
        side: 'BUY',
        amount: quote.subtotalInr,
        platformFeeInr: 0,
        pointDiscountInr: quote.pointDiscountInr,
        commissionInr: quote.commissionInr,
        totalPayableInr: quote.totalPayableInr,
        usdtQty: quote.usdtQty,
        usdtMarketRateInr: quote.marketRateInr,
        usdtBuyRateInr: quote.discountedBuyRateInr,
        network: resolvedNet,
        roiPct: 0,
        traderHandle: resolvedHandle,
        ageSeconds: 0,
      };
      usdtLiveOrders = [createdOrder, ...usdtLiveOrders].slice(
        0,
        getUsdtPoolSize(orderFeedConfig.visibleOrderCount)
      );
      liveOrders = [...inrLiveOrders, ...usdtLiveOrders];
      broadcastOrders();
      res.status(201).json({
        order: createdOrder,
        settlement: utr ? { utr: utr.trim(), upiApp, poolUpiId } : undefined,
      });
      return;
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      res.status(400).json({ error: 'Valid positive order amount is required.' });
      return;
    }

    const plan =
      INVESTMENT_PLANS.find((p) => p.id === planId) ??
      INVESTMENT_PLANS[0];
    const validSide: LiveOrderSide =
      side === 'SELL' || side === 'SIP' ? side : 'BUY';
    const orderCode = `ORD-${codeNum}`;
    const fee = calculateOrderFeeBreakdown(numericAmount, {
      pointDiscountEnabled: orderFeedConfig.pointDiscountEnabled,
      seedKey: orderCode,
    });

    const createdOrder: LiveOrder = {
      id: `ord-${seq}-${codeNum}`,
      orderCode,
      orderType: 'INR',
      planId: plan.id,
      planName: plan.name,
      shortName: plan.shortName,
      category: plan.category,
      side: validSide,
      amount: fee.baseAmountInr,
      platformFeeInr: 0,
      pointDiscountInr: fee.pointDiscountInr,
      commissionInr: fee.commissionInr,
      totalPayableInr: fee.totalPayableInr,
      roiPct: plan.roiPct,
      traderHandle: resolvedHandle,
      ageSeconds: 0,
    };

    inrLiveOrders = [createdOrder, ...inrLiveOrders].slice(
      0,
      orderFeedConfig.visibleOrderCount
    );
    liveOrders = [...inrLiveOrders, ...usdtLiveOrders];
    broadcastOrders();
    res.status(201).json({ order: createdOrder });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BroPay server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start BroPay server:', err);
  process.exit(1);
});
