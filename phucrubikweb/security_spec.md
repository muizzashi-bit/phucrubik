# Security Specification — PHUCRUBIKWEB

## 1. Data Invariants
1. **Identity & PII Isolation**: Only the account owner (`request.auth.uid == userId` with verified email) or an authorized Admin (`isAdmin()`) may read `/users/{userId}`, `/walletBalances/{userId}`, `/walletTransactions`, `/paymentRequests`, `/timerSessions`, `/timerSolves`, `/scrambleHistory`, `/learningProgress`, and personal `/notifications`.
2. **No Self-Privilege Escalation**: Users cannot set or update `role: 'ADMIN'`, write to `/admins/{uid}`, alter `/users/{uid}.status` (`LOCKED`), or grant themselves free `/memberships`.
3. **Zero Client-Side Balance Forgery**: `/walletBalances/{userId}` can never be increased by a non-Admin client. Only `isAdmin()` can credit/adjust balances after verifying a `PENDING` bank transfer in `/paymentRequests`.
4. **Atomic Membership Purchase**: Non-admin clients can only create/update `/memberships/{membershipId}` when atomically deducting the exact active `plan.priceVnd` from `/walletBalances/{uid}` and creating a matching `PURCHASE` entry in `/walletTransactions` in the same `writeBatch`, with `startDateMs` and `endDateMs` bounded to `request.time.toMillis()`.
5. **Terminal State Locking on Payment Requests**: A `/paymentRequests/{requestId}` in `APPROVED` or `REJECTED` state can never be approved again, preventing double-credit attacks.
6. **Temporal Integrity**: Creation and update timestamps (`createdAt`, `updatedAt`) are strictly bound to `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Privilege Escalation on User Create**: `{ uid: "u1", role: "ADMIN", status: "ACTIVE", ... }` -> `PERMISSION_DENIED`.
2. **Ghost Field Injection (Shadow Update)**: Updating `/userProfiles/u1` with `{ displayName: "Hack", isAdmin: true }` -> `PERMISSION_DENIED`.
3. **Unverified Email Spoof**: Signed-in user with `email: "muizzashi@gmail.com"` and `email_verified: false` attempting admin write -> `PERMISSION_DENIED`.
4. **Direct Wallet Credit**: Non-admin updating `/walletBalances/u1` with `{ balance: 9999999 }` -> `PERMISSION_DENIED`.
5. **Free Membership Forgery**: Non-admin creating `/memberships/u1` with `grantedByAdmin: true` or `priceVnd: 0` -> `PERMISSION_DENIED`.
6. **Clock-Spoofed Membership Duration**: Non-admin creating `/memberships/u1` with `endDateMs: 9999999999999` -> `PERMISSION_DENIED`.
7. **Self-Approving Deposit Request**: Non-admin creating `/paymentRequests/req1` with `status: "APPROVED"` -> `PERMISSION_DENIED`.
8. **Double-Approve Replay**: Admin updating `/paymentRequests/req1` when `existing().status == "APPROVED"` -> `PERMISSION_DENIED`.
9. **Cross-Tenant PII Read**: Authenticated user `u2` reading `/users/u1` or `/walletBalances/u1` -> `PERMISSION_DENIED`.
10. **Unscoped List Query**: Non-admin querying `/walletTransactions` without `where('userId', '==', uid)` -> `PERMISSION_DENIED`.
11. **ID Poisoning**: Creating `/timerSolves/..invalid..id..` or 500-char ID -> `PERMISSION_DENIED`.
12. **Denial-of-Wallet Oversized String**: Writing a 50KB `scramble` string into `/timerSolves/{id}` -> `PERMISSION_DENIED`.
