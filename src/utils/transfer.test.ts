import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildUserLookupEntries,
  parseRecipientQuery,
  validateP2PRecipientForTransfer,
} from './transfer';

test('parseRecipientQuery resolves @username, full @bropay/UPI IDs, and 10-digit mobile numbers', () => {
  const atHandle = parseRecipientQuery('@Rahul');
  assert.equal(atHandle.kind, 'upi');
  assert.deepEqual(atHandle.lookupIds, ['lk_upi_rahul_bropay']);

  const fullUpi = parseRecipientQuery('ima665931@bropay');
  assert.equal(fullUpi.kind, 'upi');
  assert.deepEqual(fullUpi.lookupIds, ['lk_upi_ima665931_bropay']);

  const phone = parseRecipientQuery('+91 98765-43210');
  assert.equal(phone.kind, 'phone');
  assert.deepEqual(phone.lookupIds, ['lk_mob_9876543210']);

  const bad = parseRecipientQuery('x');
  assert.equal(bad.kind, 'invalid');
});

test('buildUserLookupEntries creates unique sanitized keys matching parseRecipientQuery', () => {
  const entries = buildUserLookupEntries({
    upiId: 'Aman.Sharma@bropay',
    phone: '+91 9123456789',
    linkedUpis: ['aman@okaxis'],
  });
  const ids = entries.map((e) => e.lookupId);
  assert.ok(ids.includes('lk_upi_aman_sharma_bropay'));
  assert.ok(ids.includes('lk_upi_aman_okaxis'));
  assert.ok(ids.includes('lk_mob_9123456789'));
});

test('validateP2PRecipientForTransfer rejects missing recipients and self-transfers', () => {
  const missing = validateP2PRecipientForTransfer({
    currentUserId: 'u1',
    verifiedRecipient: null,
  });
  assert.equal(missing.ok, false);

  const self = validateP2PRecipientForTransfer({
    currentUserId: 'u1',
    verifiedRecipient: {
      lookupId: 'lk_upi_u1_bropay',
      userId: 'u1',
      displayName: 'User One',
      initials: 'U1',
      handleLabel: 'u1@bropay',
      matchType: 'upi',
    },
  });
  assert.equal(self.ok, false);

  const valid = validateP2PRecipientForTransfer({
    currentUserId: 'u1',
    verifiedRecipient: {
      lookupId: 'lk_upi_u2_bropay',
      userId: 'u2',
      displayName: 'User Two',
      initials: 'U2',
      handleLabel: 'u2@bropay',
      matchType: 'upi',
    },
  });
  assert.equal(valid.ok, true);
});
