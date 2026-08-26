const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizePhoneNumber } = require('../utils/sms');

test('normalizePhoneNumber converts 10-digit Indian numbers to E.164', () => {
  assert.equal(normalizePhoneNumber('9876543210'), '+919876543210');
  assert.equal(normalizePhoneNumber('+919876543210'), '+919876543210');
  assert.equal(normalizePhoneNumber('09987654321'), '+919987654321');
});
