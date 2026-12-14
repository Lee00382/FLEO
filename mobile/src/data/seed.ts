import type { Account, Goal, Transaction } from '../domain/models';
import { localDateKey } from '../domain/money';

const day = (daysAgo: number) => {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  return localDateKey(dt);
};
const now = new Date().toISOString();

export const demoAccounts: Account[] = [
  { id:'a-checking', name:'Everyday Checking', kind:'checking', currency:'USD', openingMinor:420000, country:'US', updatedAt:now },
  { id:'a-savings', name:'Emergency Savings', kind:'savings', currency:'USD', openingMinor:800000, country:'US', updatedAt:now },
  { id:'a-credit', name:'Credit Card', kind:'credit', currency:'USD', openingMinor:21000, country:'US', updatedAt:now },
  { id:'a-korea', name:'Korean Savings', kind:'savings', currency:'KRW', openingMinor:12000000, country:'KR', updatedAt:now },
];

export const demoTransactions: Transaction[] = [
  {id:'t-pay', accountId:'a-checking', destinationAccountId:null, kind:'income', amountMinor:240000, currency:'USD', title:'Paycheck', category:'Salary', occurredOn:day(4), createdAt:now},
  {id:'t-food', accountId:'a-checking', destinationAccountId:null, kind:'expense', amountMinor:3680, currency:'USD', title:'Groceries', category:'Groceries', occurredOn:day(1), createdAt:now},
  {id:'t-fuel', accountId:'a-checking', destinationAccountId:null, kind:'expense', amountMinor:4330, currency:'USD', title:'Gas station', category:'Transport', occurredOn:day(3), createdAt:now},
  {id:'t-cafe', accountId:'a-credit', destinationAccountId:null, kind:'expense', amountMinor:725, currency:'USD', title:'Coffee', category:'Food', occurredOn:day(0), createdAt:now},
  {id:'t-transfer', accountId:'a-checking', destinationAccountId:'a-savings', kind:'transfer', amountMinor:50000, currency:'USD', title:'Move to savings', category:'Transfer', occurredOn:day(2), createdAt:now},
];

export const demoGoals: Goal[] = [
  {id:'g-trip', title:'Travel fund', currency:'USD', targetMinor:400000, allocatedMinor:130000},
  {id:'g-buffer', title:'Emergency buffer', currency:'USD', targetMinor:1000000, allocatedMinor:390000},
];
