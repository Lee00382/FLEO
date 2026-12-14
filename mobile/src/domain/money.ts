import type { Account, Currency, Goal, Transaction } from './models';

export const DEMO_USD_TO_KRW = 1400; // Fixed SAMPLE rate. Never label this as market/live FX.

export function parseMoneyInput(input: string, currency: Currency): number | null {
  const trimmed = input.trim();
  if (trimmed.includes(',') && !/^\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?$/.test(trimmed)) return null;
  const cleaned = trimmed.replace(/,/g, '');
  const regex = currency === 'KRW' ? /^\d+$/ : /^\d+(?:\.\d{1,2})?$/;
  if (!regex.test(cleaned)) return null;
  const [whole, fraction = ''] = cleaned.split('.');
  const factor = currency === 'KRW' ? 1 : 100;
  const minor = Number(whole) * factor + (currency === 'KRW' ? 0 : Number(fraction.padEnd(2, '0')));
  return Number.isSafeInteger(minor) && minor >= 0 ? minor : null;
}

export function localDateKey(date = new Date()): string {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export function formatMoney(minor: number, currency: Currency, locale = 'en-US'): string {
  const factor = currency === 'KRW' ? 1 : 100;
  return new Intl.NumberFormat(locale, {
    style: 'currency', currency, maximumFractionDigits: currency === 'KRW' ? 0 : 2,
    minimumFractionDigits: currency === 'KRW' ? 0 : 2,
  }).format(minor / factor);
}

export function convertDemoCurrency(minor: number, from: Currency, to: Currency): number {
  if (from === to) return minor;
  if (from === 'USD' && to === 'KRW') return Math.round(minor * DEMO_USD_TO_KRW / 100);
  return Math.round(minor * 100 / DEMO_USD_TO_KRW);
}

export function isLiability(kind: Account['kind']): boolean {
  return kind === 'credit' || kind === 'loan';
}

export function accountBalanceMinor(account: Account, transactions: Transaction[]): number {
  let balance = account.openingMinor;
  for (const tx of transactions) {
    if (tx.accountId === account.id) {
      switch (tx.kind) {
        case 'income': balance += tx.amountMinor; break;
        case 'expense': balance += isLiability(account.kind) ? tx.amountMinor : -tx.amountMinor; break;
        case 'refund': balance += isLiability(account.kind) ? -tx.amountMinor : tx.amountMinor; break;
        case 'transfer':
          if (isLiability(account.kind)) throw new Error('Transfers from liabilities are not supported');
          balance -= tx.amountMinor;
          break;
      }
    }
    if (tx.kind === 'transfer' && tx.destinationAccountId === account.id) {
      balance += isLiability(account.kind) ? -tx.amountMinor : tx.amountMinor;
    }
  }
  return balance;
}

export function netWorthMinor(accounts: Account[], transactions: Transaction[], currency: Currency): number {
  return accounts.reduce((total, account) => {
    const current = convertDemoCurrency(accountBalanceMinor(account, transactions), account.currency, currency);
    return total + (isLiability(account.kind) ? -current : current);
  }, 0);
}

export function liquidBalanceMinor(accounts: Account[], transactions: Transaction[], currency: Currency): number {
  return accounts.filter(a => ['checking', 'savings', 'cash'].includes(a.kind))
    .reduce((total, a) => total + convertDemoCurrency(accountBalanceMinor(a, transactions), a.currency, currency), 0);
}

export function monthSpendingMinor(transactions: Transaction[], month: string, currency: Currency): number {
  return transactions.filter(t => t.occurredOn.startsWith(month)).reduce((total, tx) => {
    if (tx.kind === 'expense') return total + convertDemoCurrency(tx.amountMinor, tx.currency, currency);
    if (tx.kind === 'refund') return total - convertDemoCurrency(tx.amountMinor, tx.currency, currency);
    return total;
  }, 0);
}

export function monthIncomeMinor(transactions: Transaction[], month: string, currency: Currency): number {
  return transactions.filter(t => t.kind === 'income' && t.occurredOn.startsWith(month))
    .reduce((total, tx) => total + convertDemoCurrency(tx.amountMinor, tx.currency, currency), 0);
}

export function nestProgress(goal: Goal): { percent: number; branches: number } {
  if (goal.targetMinor <= 0) return { percent: 0, branches: 0 };
  const percent = Math.max(0, Math.min(100, Math.round(goal.allocatedMinor / goal.targetMinor * 100)));
  return { percent, branches: Math.floor(percent / 100 * 12) };
}

export function validateTransfer(source: Account, destination: Account, amountMinor: number): string | null {
  if (source.id === destination.id) return 'Choose a different destination account.';
  if (source.currency !== destination.currency) return 'Cross-currency transfers are not supported yet.';
  if (isLiability(source.kind)) return 'Transfers from credit/loan accounts are not supported yet.';
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) return 'Enter a positive amount.';
  return null;
}
