const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  parseMoneyInput, accountBalanceMinor, netWorthMinor, monthSpendingMinor,
  nestProgress, validateTransfer, localDateKey, monthIncomeMinor, convertDemoCurrency,
} = require('../.test-build/money.js');

const account = (id, kind = 'checking', openingMinor = 10000) =>
  ({ id, name: id, kind, currency: 'USD', openingMinor, country: 'US', updatedAt: '' });
const tx = (id, kind, accountId, amountMinor, dest = null) =>
  ({ id, kind, accountId, destinationAccountId: dest, amountMinor, currency: 'USD', title: '', category: '', occurredOn: '2026-11-13', createdAt: '' });

test('money parsing stores integer cents / won and rejects invalid amounts', () => {
  assert.equal(parseMoneyInput('12.30', 'USD'), 1230);
  assert.equal(parseMoneyInput('1,234', 'KRW'), 1234);
  assert.equal(parseMoneyInput('12.345', 'USD'), null);
  assert.equal(parseMoneyInput('-3', 'USD'), null);
  assert.equal(parseMoneyInput('nope', 'KRW'), null);
});

test('money parsing rejects malformed separators and unsafe integer amounts', () => {
  for (const value of ['1,2', ',123', '123,', '1,,000', '12,34.56', '1.2,3']) {
    assert.equal(parseMoneyInput(value, 'USD'), null, value);
  }
  assert.equal(parseMoneyInput('1,234.56', 'USD'), 123456);
  assert.equal(parseMoneyInput('1,234.50', 'KRW'), null);
  assert.equal(parseMoneyInput('9007199254740992', 'KRW'), null);
  assert.equal(parseMoneyInput('90071992547409.92', 'USD'), null);
  assert.equal(parseMoneyInput('0.01', 'USD'), 1);
});

test('cash and credit refunds reduce spending and reverse the correct balance', () => {
  const cash = account('cash', 'checking', 10000);
  const card = account('card', 'credit', 0);
  const transactions = [tx('buy', 'expense', 'card', 5000), tx('refund', 'refund', 'card', 2000), tx('cash-refund', 'refund', 'cash', 500)];
  assert.equal(accountBalanceMinor(card, transactions), 3000);
  assert.equal(accountBalanceMinor(cash, transactions), 10500);
  assert.equal(monthSpendingMinor(transactions, '2026-11', 'USD'), 2500);
  assert.equal(monthIncomeMinor(transactions, '2026-11', 'USD'), 0);
});

test('display conversion preserves native balances and subtracts liabilities', () => {
  const accounts = [account('usd', 'checking', 10000), {...account('krw', 'savings', 140000), currency:'KRW'}, account('loan', 'loan', 5000)];
  const before = JSON.stringify(accounts);
  assert.equal(netWorthMinor(accounts, [], 'USD'), 15000);
  assert.equal(netWorthMinor(accounts, [], 'KRW'), 210000);
  assert.equal(convertDemoCurrency(100, 'USD', 'KRW'), 1400);
  assert.equal(JSON.stringify(accounts), before);
});

test('balance snapshots do not create income or spending', () => {
  assert.equal(netWorthMinor([account('cash', 'checking', 50000)], [], 'USD'), 50000);
  assert.equal(monthIncomeMinor([], '2026-11', 'USD'), 0);
  assert.equal(monthSpendingMinor([], '2026-11', 'USD'), 0);
});

test('transfers reject liabilities and nonpositive or fractional minor units', () => {
  assert.match(validateTransfer(account('card', 'credit'), account('cash'), 100), /credit\/loan/);
  for (const amount of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.match(validateTransfer(account('a'), account('b'), amount), /positive/);
  }
});

test('date keys follow the local calendar at month boundaries', () => {
  const date = new Date(2026, 9, 31, 23, 30);
  assert.equal(localDateKey(date), '2026-10-31');
  assert.equal(localDateKey(new Date(2026, 10, 1, 0, 30)), '2026-11-01');
});

test('transferring cash between owned accounts does not change net worth or expenses', () => {
  const accounts = [account('a', 'checking', 10000), account('b', 'savings', 20000)];
  const transactions = [tx('x', 'transfer', 'a', 4000, 'b')];
  assert.equal(accountBalanceMinor(accounts[0], transactions), 6000);
  assert.equal(accountBalanceMinor(accounts[1], transactions), 24000);
  assert.equal(netWorthMinor(accounts, transactions, 'USD'), 30000);
  assert.equal(monthSpendingMinor(transactions, '2026-11', 'USD'), 0);
});

test('card purchase counts once; statement payment reduces liability without expense', () => {
  const accounts = [account('bank', 'checking', 20000), account('card', 'credit', 0)];
  const transactions = [tx('purchase', 'expense', 'card', 3000), tx('pay', 'transfer', 'bank', 3000, 'card')];
  assert.equal(accountBalanceMinor(accounts[0], transactions), 17000);
  assert.equal(accountBalanceMinor(accounts[1], transactions), 0);
  assert.equal(netWorthMinor(accounts, transactions, 'USD'), 17000);
  assert.equal(monthSpendingMinor(transactions, '2026-11', 'USD'), 3000);
});

test('nest branches are derived from funded goal progress', () => {
  assert.deepEqual(nestProgress({ id: 'g', title: 'trip', currency: 'USD', targetMinor: 400000, allocatedMinor: 200000 }), { percent: 50, branches: 6 });
});

test('transfer validation prevents cross-currency transfers and self-transfer', () => {
  const a = account('a'); const b = {...account('b'), currency: 'KRW'};
  assert.match(validateTransfer(a, b, 100), /Cross-currency/);
  assert.match(validateTransfer(a, a, 100), /different/);
});
