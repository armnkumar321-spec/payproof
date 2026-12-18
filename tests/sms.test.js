import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSms, parseSmsBatch, matchPayment, splitMessages } from '../lib/sms.js';

const shot = { utr: '634512789012', amount: 1250, transactionDateTime: '2026-12-18T10:42:00+05:30' };

test('reads amount, UTR and direction, and skips the balance', () => {
  const t = parseSms('Rs.1,250.00 credited to A/c XX4821 on 18-12-26 by UPI Ref No 634512789012. Avl Bal Rs.18,430.55 -DemoBank');
  assert.equal(t.amount, 1250);
  assert.equal(t.utr, '634512789012');
  assert.equal(t.direction, 'credit');
  assert.equal(t.date, '2026-12-18');
});

test('a debit message is a debit', () => {
  const t = parseSms('INR 500.00 debited from A/c XX4821 on 17-12-26. UPI Ref 611122223333.');
  assert.equal(t.direction, 'debit');
});

test('same UTR and amount verifies', () => {
  const r = matchPayment(shot, parseSmsBatch('Rs.1250.00 credited to A/c XX4821 on 18-12-26 by UPI Ref No 634512789012.'));
  assert.equal(r.matched, true);
});

test('same UTR but a different amount means the amount was edited', () => {
  const r = matchPayment({ ...shot, amount: 12500 }, parseSmsBatch('Rs.1250.00 credited to A/c XX4821 on 18-12-26 by UPI Ref No 634512789012.'));
  assert.equal(r.matched, false);
  assert.match(r.reasons[0], /edit/i);
});

test('no credit with this UTR means not received', () => {
  const r = matchPayment(shot, parseSmsBatch('Rs.300.00 credited to A/c XX4821 on 18-12-26 by UPI Ref No 699988887777.'));
  assert.equal(r.matched, false);
});

test('SMS without UTR can match on amount and day', () => {
  const r = matchPayment(shot, parseSmsBatch('Received Rs 1250 in your account on 18/12/2026 from ROHIT V via UPI.'));
  assert.equal(r.matched, true);
});

test('several messages on separate lines are split', () => {
  const msgs = splitMessages('Rs.100 credited UPI Ref No 111122223333\nRs.1250 credited UPI Ref No 634512789012');
  assert.equal(msgs.length, 2);
  assert.equal(matchPayment(shot, parseSmsBatch(msgs.join('\n'))).matched, true);
});

test('only debits means nothing was received', () => {
  const r = matchPayment(shot, parseSmsBatch('Rs.1250 debited from A/c XX1111 UPI Ref No 634512789012'));
  assert.equal(r.matched, false);
});
