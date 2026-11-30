# BroPay Firestore Security Specification (Phase 0)

## 1. Core Data Invariants
1. **Owner & Admin PII Isolation**: `/users/{userId}` documents contain email, phone, IP address, and location. Only the authenticated verified owner (`request.auth.uid == userId`) or a verified Admin (`isAdmin()`) may `get` a user profile; only `isAdmin()` may `list` `/users`.
2. **No Self-Escalation on Signup or Update**:
   - Users creating `/users/{userId}` MUST initialize `walletBalanceInr == 0`, `usdtBalance == 0`, `accountStatus == 'active'`, `walletFrozen == false`, `riskTier == 'Standard'`, `firstBuyClaimed == false`, `botBound == false`, `redeemedPoints == 0`, and `createdAt == request.time`.
   - Non-admin users can NEVER modify `accountStatus`, `walletFrozen`, `statusReason`, `riskTier`, `email`, `id`, or `createdAt`.
3. **Subcollection Master Gate**: Every document under `/users/{userId}/(transactions|holdings|paymentMethods|linkedUpiAccounts|priceAlerts|notifications|referrals|rewards)/{docId}` MUST belong to an existing `/users/{userId}` document, match `userId == request.auth.uid` (unless `isAdmin()`), and block mutations when `walletFrozen == true` or `accountStatus != 'active'` for financial operations.
4. **Order Requests Integrity & Terminal State Lock**:
   - Creating `/orderRequests/{requestId}` requires an existing active unfrozen `/users/{uid}` document, `incoming().userId == request.auth.uid`, `incoming().status == 'pending'`, a strict 12-digit numeric `utr` (`^[0-9]{12}$`), and `createdAt == request.time`.
   - Only `isAdmin()` may transition an order from `'pending'` to `'accepted'` or `'rejected'`. Terminal orders (`accepted`/`rejected`) are locked from further status changes.
   - `allow list` on `/orderRequests` restricts non-admins strictly to `resource.data.userId == request.auth.uid`.
5. **UPI Pool & Audit Logs**:
   - `/upiPool/{poolId}` is readable by verified users for checkout QR routing, and writable/deletable ONLY by `isAdmin()`.
   - `/auditLogs/{logId}` is readable/creatable ONLY by `isAdmin()` and is immutable (`update`, `delete` denied).
6. **Verified Email & Bootstrapped Admin**:
   - All authenticated writes require `request.auth.token.email_verified == true`.
   - Admin checks require `/admins/{uid}` existence OR `(request.auth.token.email == 'ima665931@gmail.com' && request.auth.token.email_verified == true)`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Credit on Registration**: User creates `/users/u1` with `walletBalanceInr: 500000`. -> `PERMISSION_DENIED`.
2. **Self-Admin / Risk Escalation**: User updates `/users/u1` adding ghost field `isAdmin: true` or changing `riskTier: 'VIP'`. -> `PERMISSION_DENIED`.
3. **Self-Unblock / Self-Unfreeze**: Blocked user updates `/users/u1` setting `accountStatus: 'active', walletFrozen: false`. -> `PERMISSION_DENIED`.
4. **Cross-User PII Read**: Signed-in user `u2` calls `get(/users/u1)` or `list(/users)`. -> `PERMISSION_DENIED`.
5. **Unverified Email Spoofing**: Token with `email: 'ima665931@gmail.com', email_verified: false` tries admin action. -> `PERMISSION_DENIED`.
6. **Client Timestamp Tampering**: User creates `/orderRequests/ord1` with backdated `createdAt`. -> `PERMISSION_DENIED`.
7. **Malicious Document ID Poisoning**: User writes `/users/u1/transactions/../../evil` or 200-char ID. -> `PERMISSION_DENIED`.
8. **Order Spoofing / Pre-Accepted Order**: User creates `/orderRequests/ord2` with `status: 'accepted'` or `userId: 'other_uid'`. -> `PERMISSION_DENIED`.
9. **Non-12-Digit UTR Bypass**: User creates `/orderRequests/ord3` with `utr: '1234abc'` or 8 digits. -> `PERMISSION_DENIED`.
10. **Terminal Order Re-Approval**: Non-admin or admin attempts to update an already `'accepted'` order back to `'pending'`. -> `PERMISSION_DENIED`.
11. **Non-Admin Pool VPA Hijack**: Regular user attempts to create/update `/upiPool/pool1` with attacker's VPA. -> `PERMISSION_DENIED`.
12. **Blanket Query Scraping on Orders**: Non-admin lists `/orderRequests` without filtering `userId == request.auth.uid`. -> `PERMISSION_DENIED`.
13. **Recipient Directory Scraping**: Regular user attempts `list(/recipientLookups)` to scrape BroPay users or phone numbers. -> `PERMISSION_DENIED`.
14. **Free-Money P2P Credit**: Sender updates recipient's `walletBalanceInr` directly without an atomic matching `/p2pTransfers/{id}` and exact self-debit. -> `PERMISSION_DENIED`.
15. **Withdrawal Terminal Tampering**: Regular user attempts to create a `withdrawalRequests` doc with `status: 'accepted'` or update an already rejected withdrawal. -> `PERMISSION_DENIED`.

