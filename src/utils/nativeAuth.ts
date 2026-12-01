export const NATIVE_AUTH_SCHEME = 'com.bropay.wallet';
export const NATIVE_AUTH_HOST = 'auth';
export const DEFAULT_PUBLIC_AUTH_ORIGIN = 'https://bro-pay-v2-lilac.vercel.app';

export interface NativeAuthCallbackPayload {
  idToken?: string;
  accessToken?: string;
  state?: string;
  error?: string;
}

export function createNativeAuthState(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${ts}-${rand}`;
}

export function buildNativeAuthBridgeUrl(params: {
  origin?: string;
  state: string;
}): string {
  const rawOrigin = (params.origin || DEFAULT_PUBLIC_AUTH_ORIGIN).trim();
  const baseOrigin = rawOrigin.replace(/\/+$/, '');
  const url = new URL(baseOrigin);
  url.searchParams.set('native_auth', '1');
  url.searchParams.set('state', params.state);
  return url.toString();
}

export function buildNativeAuthReturnUrl(params: {
  idToken?: string;
  accessToken?: string;
  state?: string;
  error?: string;
}): string {
  const hashParams = new URLSearchParams();
  if (params.idToken) hashParams.set('id_token', params.idToken);
  if (params.accessToken) hashParams.set('access_token', params.accessToken);
  if (params.state) hashParams.set('state', params.state);
  if (params.error) hashParams.set('error', params.error);
  return `${NATIVE_AUTH_SCHEME}://${NATIVE_AUTH_HOST}#${hashParams.toString()}`;
}

export function parseNativeAuthCallbackUrl(
  rawUrl: string
): NativeAuthCallbackPayload | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  const expectedPrefix = `${NATIVE_AUTH_SCHEME}://${NATIVE_AUTH_HOST}`;
  if (!trimmed.toLowerCase().startsWith(expectedPrefix)) {
    return null;
  }

  let hashString = '';
  let queryString = '';
  const hashIdx = trimmed.indexOf('#');
  const queryIdx = trimmed.indexOf('?');

  if (hashIdx >= 0) {
    hashString = trimmed.slice(hashIdx + 1);
  }
  if (queryIdx >= 0 && (hashIdx < 0 || queryIdx < hashIdx)) {
    queryString = trimmed.slice(
      queryIdx + 1,
      hashIdx >= 0 ? hashIdx : undefined
    );
  }

  const hashParams = new URLSearchParams(hashString);
  const queryParams = new URLSearchParams(queryString);
  const readParam = (key: string): string | undefined => {
    const val = hashParams.get(key) ?? queryParams.get(key);
    return val && val.trim().length > 0 ? val.trim() : undefined;
  };

  return {
    idToken: readParam('id_token'),
    accessToken: readParam('access_token'),
    state: readParam('state'),
    error: readParam('error'),
  };
}
