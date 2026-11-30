import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyWalletAdjustment,
  buildBlockToggleUpdate,
  computeAdminStats,
  extractIndianMobile10,
  filterAdminUsers,
  formatIndianMobile,
  resolveLocationFromIp,
  validateNewPoolUpi,
  type AdminUserRecord,
} from './admin';
import { UPI_POOL } from './upiCheckout';

test('resolveLocationFromIp resolves IPv4 addresses to city, state, country, and ISP', () => {
  const jaipur = resolveLocationFromIp('103.21.124.88');
  assert.ok(jaipur.formatted.includes('India'));
  assert.ok(jaipur.isp.length > 0);

  const loopback = resolveLocationFromIp('127.0.0.1');
  assert.equal(loopback.city, 'Jaipur');
});

test('applyWalletAdjustment handles credit, debit, set, and overdraft guards accurately', () => {
  const credit = applyWalletAdjustment({
    currentBalance: 10000,
    mode: 'credit',
    amount: 2500.5,
  });
  assert.equal(credit.ok, true);
  assert.equal(credit.nextBalance, 12500.5);

  const badDebit = applyWalletAdjustment({
    currentBalance: 1000,
    mode: 'debit',
    amount: 2000,
  });
  assert.equal(badDebit.ok, false);

  const exactSet = applyWalletAdjustment({
    currentBalance: 1000,
    mode: 'set',
    amount: 50000,
  });
  assert.equal(exactSet.ok, true);
  assert.equal(exactSet.nextBalance, 50000);
});

test('validateNewPoolUpi rejects malformed or duplicate UPI IDs and accepts valid VPA', () => {
  const dup = validateNewPoolUpi({
    vpa: 'saini777777@fam',
    payeeName: 'Node X',
    bankName: 'FamPay',
    existingPool: UPI_POOL,
  });
  assert.equal(dup.valid, false);

  const bad = validateNewPoolUpi({
    vpa: 'invalid-upi',
    payeeName: 'Node X',
    bankName: 'FamPay',
    existingPool: UPI_POOL,
  });
  assert.equal(bad.valid, false);

  const ok = validateNewPoolUpi({
    vpa: 'freshpool99@okaxis',
    payeeName: 'BroPay Treasury Node 08',
    bankName: 'Axis Bank Pool',
    existingPool: UPI_POOL,
  });
  assert.equal(ok.valid, true);
});

test('computeAdminStats summarizes pending requests, user statuses, and pool counts', () => {
  const stats = computeAdminStats({
    users: [
      {
        id: 'u1',
        name: 'Member One',
        email: 'member1@example.com',
        initials: 'M1',
        phone: '9990001111',
        upiId: 'member1@bropay',
        accountStatus: 'active',
        walletFrozen: false,
        walletBalanceInr: 24850,
        usdtBalance: 0,
        ipAddress: '103.21.124.88',
        locationLabel: 'Jaipur, RJ, India',
        ispName: 'JioFiber',
        deviceInfo: 'Chrome',
        lastActive: 'Now',
        joinedDate: '2025',
        riskTier: 'VIP',
      },
      {
        id: 'u2',
        name: 'Member Two',
        email: 'member2@example.com',
        initials: 'M2',
        phone: '8880002222',
        upiId: 'member2@bropay',
        accountStatus: 'banned',
        walletFrozen: true,
        walletBalanceInr: 0,
        usdtBalance: 0,
        ipAddress: '49.36.142.19',
        locationLabel: 'Mumbai, MH, India',
        ispName: 'Airtel',
        deviceInfo: 'Android',
        lastActive: '1h ago',
        joinedDate: '2026',
        riskTier: 'Watchlist',
      },
    ],
    orders: [],
    pool: UPI_POOL,
  });

  assert.equal(stats.activeUsers, 1);
  assert.equal(stats.restrictedUsers, 1);
  assert.equal(stats.totalPoolUpis, 7);
  assert.equal(stats.activePoolUpis, 7);
});

test('filterAdminUsers filters by email, spaceless phone digits, and status', () => {
  const sampleUsers: AdminUserRecord[] = [
    {
      id: 'u1',
      name: 'Account Alpha',
      email: 'alpha.trader@example.com',
      initials: 'AA',
      phone: '+91 98112 74209',
      upiId: 'alpha@okaxis',
      accountStatus: 'active',
      walletFrozen: false,
      walletBalanceInr: 50000,
      usdtBalance: 100,
      ipAddress: '103.87.141.18',
      locationLabel: 'Mumbai, Maharashtra, India',
      ispName: 'JioFiber',
      deviceInfo: 'Android',
      lastActive: 'Now',
      joinedDate: 'Jan 2025',
      riskTier: 'Standard',
    },
    {
      id: 'u2',
      name: 'Account Beta',
      email: 'beta.trader@example.com',
      initials: 'AB',
      phone: '+91 97400 89210',
      upiId: 'beta@paytm',
      accountStatus: 'blocked',
      walletFrozen: true,
      walletBalanceInr: 19000,
      usdtBalance: 0,
      ipAddress: '157.48.91.11',
      locationLabel: 'Bengaluru, Karnataka, India',
      ispName: 'ACT',
      deviceInfo: 'Chrome',
      lastActive: '2h ago',
      joinedDate: 'Jun 2025',
      riskTier: 'Watchlist',
    },
  ];

  assert.equal(filterAdminUsers(sampleUsers, 'alpha.trader@example.com').length, 1);
  assert.equal(filterAdminUsers(sampleUsers, '9811274209')[0]?.id, 'u1');
  assert.equal(filterAdminUsers(sampleUsers, '97400 89210')[0]?.id, 'u2');
  assert.equal(filterAdminUsers(sampleUsers, '', 'blocked')[0]?.id, 'u2');
  assert.equal(filterAdminUsers(sampleUsers, 'alpha', 'blocked').length, 0);
});

test('buildBlockToggleUpdate toggles active/banned users to blocked and blocked users back to active', () => {
  const blockAction = buildBlockToggleUpdate({ accountStatus: 'active' });
  assert.equal(blockAction.nextBlocked, true);
  assert.equal(blockAction.updates.accountStatus, 'blocked');
  assert.equal(blockAction.updates.walletFrozen, true);

  const unblockAction = buildBlockToggleUpdate({ accountStatus: 'blocked' });
  assert.equal(unblockAction.nextBlocked, false);
  assert.equal(unblockAction.updates.accountStatus, 'active');
  assert.equal(unblockAction.updates.walletFrozen, false);
  assert.ok(!String(blockAction.updates.statusReason).toLowerCase().includes('super admin'));
});

test('extractIndianMobile10 and formatIndianMobile validate 10-digit Indian numbers cleanly', () => {
  assert.equal(extractIndianMobile10('+91 98112 74209'), '9811274209');
  assert.equal(extractIndianMobile10('09811274209'), '9811274209');
  assert.equal(extractIndianMobile10('9811274209'), '9811274209');
  assert.equal(extractIndianMobile10('1234567890'), null);
  assert.equal(extractIndianMobile10('98112'), null);
  assert.equal(formatIndianMobile('9811274209'), '+91 98112 74209');
});
