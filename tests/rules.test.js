import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runChecks, upiMatches, minutesOfDay, parseTxnDate } from '../lib/rules.js';
import { normalizeExtraction } from '../lib/extraction.js';

const NOW = new Date('2026-12-18T10:50:00+05:30');

const genuine = normalizeExtraction({
  isPaymentReceipt: true,
  readable: true,
  status: 'Payment Successful',
  amount: 1250,
  utr: '634512789012',
  transactionDateTime: '2026-12-18T10:42:00+05:30',
  payeeUpi: 'sharmastore@okdemo',
  statusBarTime: '10:43',
  tamperSignals: [],
  summary: 'A payment of 1250 rupees.',
});

const byId = (r) => Object.fromEntries(r.checks.map((c) => [c.id, c]));

test('a clean receipt that matches the shop stays unverified until the bank confirms', () => {
  const r = runChecks(genuine, { receiverUpi: 'sharmastore@okdemo', expectedAmount: 1250, now: NOW, duplicateCount: 0 });
  assert.equal(r.verdict, 'unverified');
  assert.equal(r.riskScore, 0);
  assert.ok(r.checks.every((c) => c.result === 'pass'));
});

test('money sent to another UPI ID is likely fake', () => {
  const r = runChecks(genuine, { receiverUpi: 'guptastore@okdemo', expectedAmount: 1250, now: NOW });
  assert.equal(byId(r).payee.result, 'fail');
  assert.equal(r.verdict, 'likely_fake');
});

test('wrong amount, short UTR, clock before payment and reused UTR are all caught', () => {
  const x = { ...genuine, amount: 12500, utr: '6345127890', statusBarTime: '09:15' };
  const r = runChecks(x, { receiverUpi: 'sharmastore@okdemo', expectedAmount: 1250, now: NOW, duplicateCount: 2 });
  const c = byId(r);
  assert.equal(c.amount.result, 'fail');
  assert.equal(c.utr.result, 'fail');
  assert.equal(c.clock.result, 'fail');
  assert.equal(c.duplicate.result, 'fail');
  assert.equal(r.riskScore, 100);
  assert.equal(r.verdict, 'likely_fake');
});

test('a payment time in the future fails', () => {
  const x = { ...genuine, transactionDateTime: '2026-12-18T13:00:00+05:30', statusBarTime: null };
  const r = runChecks(x, { now: NOW });
  assert.equal(byId(r).time.result, 'fail');
});

test('old screenshot only warns', () => {
  const r = runChecks(genuine, { receiverUpi: 'sharmastore@okdemo', expectedAmount: 1250, now: new Date('2026-12-25T10:00:00+05:30') });
  assert.equal(byId(r).time.result, 'warn');
  assert.equal(r.verdict, 'unverified');
});

test('visual signs from the AI add risk without deciding alone', () => {
  const x = { ...genuine, tamperSignals: [{ signal: 'Amount digits use a different font', severity: 'high', location: 'amount' }] };
  const r = runChecks(x, { receiverUpi: 'sharmastore@okdemo', expectedAmount: 1250, now: NOW });
  assert.equal(byId(r).visual.result, 'fail');
  assert.equal(r.verdict, 'unverified'); // 20 points: not enough alone
});

test('a non-receipt image is rejected', () => {
  const r = runChecks(normalizeExtraction({ isPaymentReceipt: false, readable: true, tamperSignals: [], summary: 'A cat.' }), { now: NOW });
  assert.equal(r.verdict, 'likely_fake');
});

test('helpers', () => {
  assert.equal(upiMatches('sharma****@okdemo', 'sharmastore@okdemo'), true);
  assert.equal(upiMatches('sharmastores@okdemo', 'sharmastore@okdemo'), false);
  assert.equal(minutesOfDay('10:42 pm'), 22 * 60 + 42);
  assert.equal(minutesOfDay('12:05 am'), 5);
  assert.ok(parseTxnDate('2026-12-18T10:42:00'));
  assert.equal(parseTxnDate('yesterday'), null);
});

test('normalizeExtraction moves a letter ID out of utr and cleans amounts', () => {
  const x = normalizeExtraction({ utr: 'T2612181042123456', amount: '₹1,250.00', payeeUpi: ' SharmaStore@OkDemo ', tamperSignals: [{ signal: 'x', severity: 'HIGH' }] });
  assert.equal(x.utr, null);
  assert.equal(x.appTxnId, 'T2612181042123456');
  assert.equal(x.amount, 1250);
  assert.equal(x.payeeUpi, 'sharmastore@okdemo');
  assert.equal(x.tamperSignals[0].severity, 'high');
});
