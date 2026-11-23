import assert from 'node:assert/strict';
import test from 'node:test';
import {
  nextLockStateOnToggle,
  resolveBiometricMethodLabel,
  shouldEngageBiometricGate,
  verifyFallbackPin,
} from './biometric';

test('resolveBiometricMethodLabel returns human-readable biometric hardware label', () => {
  assert.equal(resolveBiometricMethodLabel('face'), 'Face ID');
  assert.equal(resolveBiometricMethodLabel('fingerprint'), 'Fingerprint');
});

test('shouldEngageBiometricGate respects biometricEnabled, autostart, and forceLock', () => {
  assert.equal(
    shouldEngageBiometricGate({
      biometricEnabled: false,
      isAutostart: true,
      forceLockParam: true,
      isReturningSession: true,
    }),
    false
  );

  assert.equal(
    shouldEngageBiometricGate({
      biometricEnabled: true,
      isAutostart: true,
      forceLockParam: false,
      isReturningSession: true,
    }),
    false
  );

  assert.equal(
    shouldEngageBiometricGate({
      biometricEnabled: true,
      isAutostart: true,
      forceLockParam: true,
      isReturningSession: false,
    }),
    true
  );

  assert.equal(
    shouldEngageBiometricGate({
      biometricEnabled: true,
      isAutostart: false,
      forceLockParam: false,
      isReturningSession: true,
    }),
    true
  );
});

test('verifyFallbackPin rejects malformed or wrong PIN and accepts valid 4-digit PIN', () => {
  const badFormat = verifyFallbackPin('12');
  assert.equal(badFormat.valid, false);
  assert.ok(badFormat.error?.includes('4-digit'));

  const wrongPin = verifyFallbackPin('9999');
  assert.equal(wrongPin.valid, false);
  assert.ok(wrongPin.error?.includes('Incorrect'));

  const okPin = verifyFallbackPin('1234');
  assert.equal(okPin.valid, true);
  assert.equal(okPin.error, undefined);
});

test('nextLockStateOnToggle unlocks immediately when biometric lock is disabled', () => {
  const disabled = nextLockStateOnToggle(true, false);
  assert.deepEqual(disabled, { biometricLock: false, isVaultUnlocked: true });

  const enabled = nextLockStateOnToggle(false, true);
  assert.deepEqual(enabled, { biometricLock: true, isVaultUnlocked: true });
});
