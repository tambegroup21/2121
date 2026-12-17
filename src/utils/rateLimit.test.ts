import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkRateLimit,
  enforceRateLimit,
  generateSecureId,
  isSafeDocumentId,
  isSafeExternalUrl,
  resetRateLimits,
} from './rateLimit';

test('isSafeDocumentId rejects traversal, empty strings, slashes, and oversized keys', () => {
  assert.equal(isSafeDocumentId('org_123-abc'), true);
  assert.equal(isSafeDocumentId(''), false);
  assert.equal(isSafeDocumentId('../admin'), false);
  assert.equal(isSafeDocumentId('org/sub'), false);
  assert.equal(isSafeDocumentId('a'.repeat(129)), false);
});

test('isSafeExternalUrl accepts only http/https schemes and rejects javascript: or data:', () => {
  assert.equal(isSafeExternalUrl('https://tambeos.netlify.app/pricing'), true);
  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
  assert.equal(isSafeExternalUrl('data:text/html,<script>alert(1)</script>'), false);
});

test('generateSecureId emits valid unpredictable Firestore IDs matching ^[a-zA-Z0-9_-]+$', () => {
  const a = generateSecureId('org');
  const b = generateSecureId('org');
  assert.notEqual(a, b);
  assert.equal(isSafeDocumentId(a), true);
  assert.equal(isSafeDocumentId(b), true);
});

test('checkRateLimit enforces burst thresholds and expires old entries after window', () => {
  resetRateLimits();
  assert.equal(checkRateLimit('test:write', 2, 1000, 1000).allowed, true);
  assert.equal(checkRateLimit('test:write', 2, 1000, 1100).allowed, true);
  const blocked = checkRateLimit('test:write', 2, 1000, 1200);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterMs > 0);
  assert.equal(checkRateLimit('test:write', 2, 1000, 2100).allowed, true);

  resetRateLimits();
  enforceRateLimit('test:auth', 1, 5000);
  assert.throws(() => enforceRateLimit('test:auth', 1, 5000), /Retry in/);
});
