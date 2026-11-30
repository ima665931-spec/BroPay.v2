export interface NormalizedRecipientKeys {
  kind: 'upi' | 'phone' | 'invalid';
  lookupIds: string[];
  displayTarget: string;
}

export interface VerifiedBroPayRecipient {
  lookupId: string;
  userId: string;
  displayName: string;
  initials: string;
  handleLabel: string;
  matchType: 'upi' | 'phone';
}

function sanitizeKeyToken(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 100);
}

/**
 * Generates deterministic Firestore `/recipientLookups/{lookupId}` document IDs
 * from a user's handle/UPI or mobile number.
 */
export function buildUserLookupEntries(params: {
  upiId: string;
  phone?: string;
  linkedUpis?: string[];
}): { lookupId: string; handleLabel: string; matchType: 'upi' | 'phone' }[] {
  const entries: { lookupId: string; handleLabel: string; matchType: 'upi' | 'phone' }[] = [];
  const seen = new Set<string>();

  const pushUpi = (rawUpi: string) => {
    const clean = rawUpi.trim().toLowerCase();
    if (!clean || !clean.includes('@')) return;
    const token = sanitizeKeyToken(clean);
    if (!token) return;
    const lookupId = `lk_upi_${token}`;
    if (!seen.has(lookupId)) {
      seen.add(lookupId);
      entries.push({ lookupId, handleLabel: clean, matchType: 'upi' });
    }
  };

  pushUpi(params.upiId);
  for (const extra of params.linkedUpis ?? []) {
    pushUpi(extra);
  }

  const digits = (params.phone ?? '').replace(/\D/g, '');
  if (digits.length >= 10) {
    const last10 = digits.slice(-10);
    const lookupId = `lk_mob_${last10}`;
    if (!seen.has(lookupId)) {
      seen.add(lookupId);
      entries.push({
        lookupId,
        handleLabel: params.upiId.trim().toLowerCase() || `+91••••${last10.slice(-4)}`,
        matchType: 'phone',
      });
    }
  }

  return entries;
}

/**
 * Parses a recipient query entered in the Transfer form (`@bropay` handle,
 * `user@bropay` / `name@okaxis` UPI ID, or 10-digit mobile number) into candidate
 * lookup document IDs for targeted `getDoc` verification.
 */
export function parseRecipientQuery(rawInput: string): NormalizedRecipientKeys {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length < 3) {
    return { kind: 'invalid', lookupIds: [], displayTarget: trimmed };
  }

  const lower = trimmed.toLowerCase();
  const digits = lower.replace(/\D/g, '');
  const looksLikePhone =
    /^\+?[0-9\s\-()]{10,16}$/.test(trimmed) && digits.length >= 10 && digits.length <= 13;

  if (looksLikePhone) {
    const last10 = digits.slice(-10);
    return {
      kind: 'phone',
      lookupIds: [`lk_mob_${last10}`],
      displayTarget: `+91 ${last10}`,
    };
  }

  // Handle `@username` shorthand -> check `<username>@bropay`
  if (lower.startsWith('@') && !lower.slice(1).includes('@')) {
    const handle = sanitizeKeyToken(lower.slice(1));
    if (!handle) return { kind: 'invalid', lookupIds: [], displayTarget: trimmed };
    return {
      kind: 'upi',
      lookupIds: [`lk_upi_${handle}_bropay`],
      displayTarget: `${lower.slice(1)}@bropay`,
    };
  }

  // Handle full UPI ID e.g. `alice@bropay` or `alice@okicici`
  if (lower.includes('@')) {
    const parts = lower.split('@');
    if (parts.length !== 2 || parts[0].length < 2 || parts[1].length < 2) {
      return { kind: 'invalid', lookupIds: [], displayTarget: trimmed };
    }
    const token = sanitizeKeyToken(lower);
    if (!token) return { kind: 'invalid', lookupIds: [], displayTarget: trimmed };
    return {
      kind: 'upi',
      lookupIds: [`lk_upi_${token}`],
      displayTarget: lower,
    };
  }

  // Handle plain username like `alice` -> check `alice@bropay`
  if (/^[a-z0-9._-]{2,64}$/i.test(lower)) {
    const token = sanitizeKeyToken(`${lower}@bropay`);
    return {
      kind: 'upi',
      lookupIds: [`lk_upi_${token}`],
      displayTarget: `${lower}@bropay`,
    };
  }

  return { kind: 'invalid', lookupIds: [], displayTarget: trimmed };
}

export function validateP2PRecipientForTransfer(params: {
  currentUserId: string;
  verifiedRecipient: VerifiedBroPayRecipient | null;
}): { ok: boolean; error?: string } {
  if (!params.verifiedRecipient) {
    return {
      ok: false,
      error: 'Security check failed: Recipient does not exist on BroPay. Verify a registered @bropay ID, UPI ID, or mobile number.',
    };
  }
  if (params.verifiedRecipient.userId === params.currentUserId) {
    return {
      ok: false,
      error: 'Self-transfer is not allowed. Enter a different BroPay recipient.',
    };
  }
  return { ok: true };
}
