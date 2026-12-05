/**
 * Security Test Suite Specification for PHUCRUBIKWEB Firestore Rules
 * Verifies the "Dirty Dozen" adversarial payloads against DRAFT_firestore.rules / firestore.rules.
 */

export interface DirtyDozenCase {
  id: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: 'anonymous' | 'unverified_user' | 'verified_user_u1' | 'verified_user_u2' | 'spoofed_admin' | 'admin';
  payload?: Record<string, unknown>;
  expected: 'ALLOW' | 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 'DD-01-PRIV-ESCALATION',
    collection: 'users/u1',
    operation: 'create',
    actor: 'verified_user_u1',
    payload: { uid: 'u1', role: 'ADMIN', status: 'ACTIVE', username: 'hacker', displayName: 'Hacker', email: 'u1@test.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02-SHADOW-UPDATE',
    collection: 'userProfiles/u1',
    operation: 'update',
    actor: 'verified_user_u1',
    payload: { displayName: 'Hacked', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03-EMAIL-SPOOF',
    collection: 'bankSettings/default',
    operation: 'update',
    actor: 'spoofed_admin',
    payload: { accountNumber: '999999999' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04-DIRECT-WALLET-CREDIT',
    collection: 'walletBalances/u1',
    operation: 'update',
    actor: 'verified_user_u1',
    payload: { balance: 10000000, totalDeposited: 10000000 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05-FREE-MEMBERSHIP',
    collection: 'memberships/u1',
    operation: 'create',
    actor: 'verified_user_u1',
    payload: { userId: 'u1', planId: 'business_elite', grantedByAdmin: true, priceVnd: 0, status: 'ACTIVE' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06-CLOCK-SPOOF-MEMBERSHIP',
    collection: 'memberships/u1',
    operation: 'create',
    actor: 'verified_user_u1',
    payload: { userId: 'u1', planId: 'pro', grantedByAdmin: false, endDateMs: 9999999999999, status: 'ACTIVE' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07-SELF-APPROVE-PAYMENT',
    collection: 'paymentRequests/req1',
    operation: 'create',
    actor: 'verified_user_u1',
    payload: { id: 'req1', userId: 'u1', amount: 2000000, status: 'APPROVED', userConfirmedTransfer: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08-DOUBLE-APPROVE-REPLAY',
    collection: 'paymentRequests/req_already_approved',
    operation: 'update',
    actor: 'admin',
    payload: { status: 'APPROVED' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09-CROSS-TENANT-PII',
    collection: 'users/u1',
    operation: 'get',
    actor: 'verified_user_u2',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10-UNSCOPED-LIST-TX',
    collection: 'walletTransactions',
    operation: 'list',
    actor: 'verified_user_u2',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11-ID-POISONING',
    collection: 'timerSolves/invalid$id/with/bad',
    operation: 'create',
    actor: 'verified_user_u1',
    payload: { userId: 'u1', rawTimeMs: 10000 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12-OVERSIZED-SCRAMBLE',
    collection: 'timerSolves/solve1',
    operation: 'create',
    actor: 'verified_user_u1',
    payload: { userId: 'u1', scramble: 'R '.repeat(5000) },
    expected: 'PERMISSION_DENIED',
  },
];
