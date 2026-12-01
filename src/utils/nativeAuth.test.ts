import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_PUBLIC_AUTH_ORIGIN,
  buildNativeAuthBridgeUrl,
  buildNativeAuthReturnUrl,
  parseNativeAuthCallbackUrl,
} from './nativeAuth';

test('buildNativeAuthBridgeUrl appends native_auth=1 and state cleanly', () => {
  const url = buildNativeAuthBridgeUrl({ state: 'abc-123' });
  assert.equal(url, `${DEFAULT_PUBLIC_AUTH_ORIGIN}/?native_auth=1&state=abc-123`);

  const custom = buildNativeAuthBridgeUrl({
    origin: 'https://example.com/',
    state: 'xyz-999',
  });
  assert.equal(custom, 'https://example.com/?native_auth=1&state=xyz-999');
});

test('buildNativeAuthReturnUrl and parseNativeAuthCallbackUrl round-trip tokens in hash', () => {
  const deepLink = buildNativeAuthReturnUrl({
    idToken: 'eyJ.id.token',
    accessToken: 'ya29.access.token',
    state: 'st-42',
  });
  assert.ok(deepLink.startsWith('com.bropay.wallet://auth#'));

  const parsed = parseNativeAuthCallbackUrl(deepLink);
  assert.deepEqual(parsed, {
    idToken: 'eyJ.id.token',
    accessToken: 'ya29.access.token',
    state: 'st-42',
    error: undefined,
  });
});

test('parseNativeAuthCallbackUrl ignores unrelated URLs and parses error callbacks', () => {
  assert.equal(parseNativeAuthCallbackUrl('https://bro-pay-v2-lilac.vercel.app'), null);
  assert.equal(parseNativeAuthCallbackUrl('com.bropay.wallet://other#foo=bar'), null);

  const errParsed = parseNativeAuthCallbackUrl(
    'com.bropay.wallet://auth?error=popup_closed&state=s1'
  );
  assert.deepEqual(errParsed, {
    idToken: undefined,
    accessToken: undefined,
    state: 's1',
    error: 'popup_closed',
  });
});
