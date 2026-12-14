export type Currency = 'USD' | 'KRW';
export type Locale = 'en' | 'ko';
export type AccountKind = 'checking' | 'savings' | 'cash' | 'investment' | 'credit' | 'loan' | 'other';
export type TransactionKind = 'income' | 'expense' | 'transfer' | 'refund';

export interface Account {
  id: string;
  name: string;
  kind: AccountKind;
  currency: Currency;
  openingMinor: number;
  country: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  accountId: string;
  destinationAccountId: string | null;
  kind: TransactionKind;
  amountMinor: number; // Always positive, source currency; no binary-float persistence.
  currency: Currency;
  title: string;
  category: string;
  occurredOn: string;
  createdAt: string;
}

export interface Goal {
  id: string;
  title: string;
  currency: Currency;
  targetMinor: number;
  allocatedMinor: number;
}

export interface Preferences {
  locale: Locale;
  displayCurrency: Currency;
}

export const ACCOUNT_KINDS: AccountKind[] = [
  'checking', 'savings', 'cash', 'investment', 'credit', 'loan', 'other',
];
export const CATEGORIES = [
  'Food', 'Groceries', 'Housing', 'Transport', 'Shopping', 'Subscriptions',
  'Healthcare', 'Travel', 'Education', 'Salary', 'Other',
];
