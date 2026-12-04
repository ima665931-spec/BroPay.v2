import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesText = fs.readFileSync('firestore.rules', 'utf8');
const blueprint = JSON.parse(fs.readFileSync('firebase-blueprint.json', 'utf8'));

function hasValidId(id: unknown): id is string {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(id);
}

test('blueprint and firestore.rules cover every collection and remove all KYC/PAN fields', () => {
  const collectionPaths = Object.keys(blueprint.firestore);
  assert.ok(collectionPaths.length >= 13);

  const requiredMatches = [
    'match /{document=**}',
    'match /users/{userId}',
    'match /transactions/{txnId}',
    'match /holdings/{holdingId}',
    'match /paymentMethods/{pmId}',
    'match /linkedUpiAccounts/{upiDocId}',
    'match /priceAlerts/{alertId}',
    'match /notifications/{notifId}',
    'match /referrals/{refId}',
    'match /rewards/{rewardId}',
    'match /orderRequests/{requestId}',
    'match /upiPool/{poolId}',
    'match /auditLogs/{logId}',
    'match /admins/{userId}',
  ];

  for (const m of requiredMatches) {
    assert.ok(rulesText.includes(m), `Missing rule block: ${m}`);
  }

  assert.equal(/\bkyc\b/i.test(rulesText), false, 'firestore.rules must not contain KYC references');
  assert.equal(/\bpanMasked\b/i.test(rulesText), false, 'firestore.rules must not contain PAN references');
  assert.equal(/\bkyc\b/i.test(JSON.stringify(blueprint)), false, 'blueprint must not contain KYC references');
});

test('Dirty Dozen security invariants are enforced by firestore.rules', () => {
  // 1. Master Gate default-deny catch-all comes first
  const docCatchAllIdx = rulesText.indexOf('match /{document=**}');
  const usersIdx = rulesText.indexOf('match /users/{userId}');
  assert.ok(docCatchAllIdx !== -1 && docCatchAllIdx < usersIdx);

  // 2. Email spoofing prevention requires email_verified == true
  assert.ok(rulesText.includes("request.auth.token.email_verified == true"));
  assert.ok(rulesText.includes("request.auth.token.email == 'ima665931@gmail.com'"));

  // 3. Self-credit & self-escalation locked on user create
  assert.ok(rulesText.includes('incoming().walletBalanceInr == 0'));
  assert.ok(rulesText.includes('incoming().usdtBalance == 0'));
  assert.ok(rulesText.includes("incoming().accountStatus == 'active'"));
  assert.ok(rulesText.includes('incoming().walletFrozen == false'));
  assert.ok(rulesText.includes("incoming().riskTier == 'Standard'"));

  // 4. Cross-user PII protection on /users
  assert.ok(rulesText.includes('allow get: if isValidId(userId) && (isOwner(userId) || isAdmin());'));
  assert.ok(rulesText.includes('allow list: if isAdmin();'));

  // 5. Dirty Dozen #7 ID poisoning guard
  assert.equal(hasValidId('../../evil'), false);
  assert.equal(hasValidId('a'.repeat(129)), false);
  assert.equal(hasValidId('ord_1730000-abc'), true);

  // 6. Dirty Dozen #8 & #9 order spoofing & 12-digit numeric UTR
  assert.ok(rulesText.includes("incoming().status == 'pending'"));
  assert.ok(rulesText.includes("data.utr.matches('^[0-9]{12}$')"));
  assert.ok(rulesText.includes('existsAfter(/databases/$(database)/documents/users/$(request.auth.uid)/transactions/$(incoming().transactionId))'));

  // 7. Dirty Dozen #10 terminal order lock
  assert.ok(rulesText.includes("existing().status == 'pending'"));

  // 8. Dirty Dozen #11 pool VPA write restricted strictly to isAdmin()
  assert.ok(rulesText.includes('allow create: if isValidId(poolId) &&\n        isAdmin()'));
  assert.ok(rulesText.includes('allow delete: if isValidId(poolId) && isAdmin();'));

  // 9. Dirty Dozen #12 list queries enforce resource.data.userId == request.auth.uid for non-admins
  assert.ok(rulesText.includes('allow list: if isAdmin() || (isVerifiedUser() && resource.data.userId == request.auth.uid);'));

  // 10. Daily Check-In (₹2-₹10) and Order Milestone (₹10-₹200) caps + one-time welcome boost timer lock
  assert.ok(rulesText.includes("incoming().category != 'Daily Check-In' || (incoming().amountInr >= 2 && incoming().amountInr <= 10)"));
  assert.ok(rulesText.includes("incoming().category != 'Order Milestone' || (incoming().amountInr >= 10 && incoming().amountInr <= 200)"));
  assert.ok(rulesText.includes("!('welcomeOfferExpiresAt' in existing())"));

  // 11. Owner permanent account self-deletion rules across owned docs & subcollections
  assert.ok(rulesText.includes('allow delete: if isValidId(userId) && isOwner(userId);'));
  assert.ok(rulesText.includes('allow delete: if isValidId(userId) && isValidId(txnId) && isOwner(userId);'));
  assert.ok(rulesText.includes('allow delete: if isValidId(userId) && isValidId(rewardId) && isOwner(userId);'));
  assert.ok(rulesText.includes('allow delete: if isValidId(requestId) && isVerifiedUser() && existing().userId == request.auth.uid;'));

  // 12. Anti-exploit hardening: referrals create is admin-only, USDT network & daily pricing validated
  assert.equal(rulesText.includes("incoming().pointsAwarded == 50"), false);
  assert.ok(rulesText.includes("orderMap.network in ['TRC20', 'BEP20', 'ERC20']"));
  assert.ok(rulesText.includes("data.usdtBuyRateInr <= data.usdtSellRateInr"));
  assert.ok(rulesText.includes("'usdtOrdersEnabled', 'usdtEnabledNetworks'"));
  assert.ok(rulesText.includes("'minUsdtOrderQty', 'maxUsdtOrderQty'"));
  assert.ok(rulesText.includes("data.minUsdtOrderQty <= data.maxUsdtOrderQty"));
  assert.ok(rulesText.includes("data.usdtEnabledNetworks.hasOnly(['TRC20', 'BEP20', 'ERC20'])"));
  assert.ok(blueprint.entities.PlatformConfig.properties.usdtOrdersEnabled);
  assert.ok(blueprint.entities.PlatformConfig.properties.usdtEnabledNetworks);
  assert.ok(blueprint.entities.PlatformConfig.properties.minUsdtOrderQty);
  assert.ok(blueprint.entities.PlatformConfig.properties.maxUsdtOrderQty);
});
