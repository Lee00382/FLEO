import type { SQLiteDatabase } from 'expo-sqlite';
import type { Account, Goal, Preferences, Transaction } from '../domain/models';
import { demoAccounts, demoGoals, demoTransactions } from './seed';
import { initDecisions } from './decisions';

export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,10)}`;
}

export async function initDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL,
      currency TEXT NOT NULL, opening_minor INTEGER NOT NULL,
      country TEXT NOT NULL, updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY, account_id TEXT NOT NULL,
      destination_account_id TEXT,
      kind TEXT NOT NULL, amount_minor INTEGER NOT NULL CHECK(amount_minor > 0),
      currency TEXT NOT NULL, title TEXT NOT NULL, category TEXT NOT NULL,
      occurred_on TEXT NOT NULL, created_at TEXT NOT NULL,
      FOREIGN KEY(account_id) REFERENCES accounts(id) ON DELETE RESTRICT,
      FOREIGN KEY(destination_account_id) REFERENCES accounts(id) ON DELETE RESTRICT
    );
    CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(occurred_on DESC);
    CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions(account_id);
    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY, title TEXT NOT NULL, currency TEXT NOT NULL,
      target_minor INTEGER NOT NULL CHECK(target_minor > 0),
      allocated_minor INTEGER NOT NULL CHECK(allocated_minor >= 0)
    );
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY CHECK(id = 1), locale TEXT NOT NULL,
      display_currency TEXT NOT NULL, monthly_budget_usd_minor INTEGER NOT NULL
    );
  `);
  await initDecisions(db);
  const row = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) AS count FROM settings');
  if ((row?.count ?? 0) > 0) return;
  await db.withTransactionAsync(async () => {
    await db.runAsync('INSERT INTO settings (id, locale, display_currency, monthly_budget_usd_minor) VALUES (1,?,?,?)', 'en', 'USD', 250000);
    for (const a of demoAccounts) {
      await db.runAsync('INSERT INTO accounts VALUES (?,?,?,?,?,?,?)', a.id,a.name,a.kind,a.currency,a.openingMinor,a.country,a.updatedAt);
    }
    for (const t of demoTransactions) {
      await db.runAsync('INSERT INTO transactions VALUES (?,?,?,?,?,?,?,?,?,?)', t.id,t.accountId,t.destinationAccountId,t.kind,t.amountMinor,t.currency,t.title,t.category,t.occurredOn,t.createdAt);
    }
    for (const g of demoGoals) {
      await db.runAsync('INSERT INTO goals VALUES (?,?,?,?,?)', g.id,g.title,g.currency,g.targetMinor,g.allocatedMinor);
    }
  });
}

export async function readAll(db: SQLiteDatabase): Promise<{
  accounts: Account[]; transactions: Transaction[]; goals: Goal[];
  settings: Preferences; budgetUsdMinor: number;
}> {
  const [a,t,g,s] = await Promise.all([
    db.getAllAsync<{id:string;name:string;kind:Account['kind'];currency:Account['currency'];opening_minor:number;country:string;updated_at:string}>('SELECT * FROM accounts ORDER BY name'),
    db.getAllAsync<{id:string;account_id:string;destination_account_id:string|null;kind:Transaction['kind'];amount_minor:number;currency:Transaction['currency'];title:string;category:string;occurred_on:string;created_at:string}>('SELECT * FROM transactions ORDER BY occurred_on DESC, created_at DESC'),
    db.getAllAsync<{id:string;title:string;currency:Goal['currency'];target_minor:number;allocated_minor:number}>('SELECT * FROM goals ORDER BY title'),
    db.getFirstAsync<{locale:Preferences['locale'];display_currency:Preferences['displayCurrency'];monthly_budget_usd_minor:number}>('SELECT * FROM settings WHERE id = 1'),
  ]);
  return {
    accounts:a.map(x=>({id:x.id,name:x.name,kind:x.kind,currency:x.currency,openingMinor:x.opening_minor,country:x.country,updatedAt:x.updated_at})),
    transactions:t.map(x=>({id:x.id,accountId:x.account_id,destinationAccountId:x.destination_account_id,kind:x.kind,amountMinor:x.amount_minor,currency:x.currency,title:x.title,category:x.category,occurredOn:x.occurred_on,createdAt:x.created_at})),
    goals:g.map(x=>({id:x.id,title:x.title,currency:x.currency,targetMinor:x.target_minor,allocatedMinor:x.allocated_minor})),
    settings:{locale:s?.locale??'en',displayCurrency:s?.display_currency??'USD'},
    budgetUsdMinor:s?.monthly_budget_usd_minor??250000,
  };
}

export async function insertAccount(db:SQLiteDatabase, a:Account){
  await db.runAsync('INSERT INTO accounts VALUES (?,?,?,?,?,?,?)',a.id,a.name,a.kind,a.currency,a.openingMinor,a.country,a.updatedAt);
}
export async function updateAccount(db:SQLiteDatabase, a:Account){
  await db.runAsync('UPDATE accounts SET name=?, opening_minor=?, updated_at=? WHERE id=?',a.name,a.openingMinor,a.updatedAt,a.id);
}
export async function insertTransaction(db:SQLiteDatabase, t:Transaction){
  await db.runAsync('INSERT INTO transactions VALUES (?,?,?,?,?,?,?,?,?,?)',t.id,t.accountId,t.destinationAccountId,t.kind,t.amountMinor,t.currency,t.title,t.category,t.occurredOn,t.createdAt);
}
export async function updateTransaction(db:SQLiteDatabase,t:Transaction){
  await db.runAsync('UPDATE transactions SET title=?,category=?,amount_minor=? WHERE id=?',t.title,t.category,t.amountMinor,t.id);
}
export async function removeTransaction(db:SQLiteDatabase,id:string){
  await db.runAsync('DELETE FROM transactions WHERE id=?',id);
}
export async function insertGoal(db:SQLiteDatabase,g:Goal){
  await db.runAsync('INSERT INTO goals VALUES (?,?,?,?,?)',g.id,g.title,g.currency,g.targetMinor,g.allocatedMinor);
}
export async function setGoalAllocated(db:SQLiteDatabase,id:string,minor:number){
  await db.runAsync('UPDATE goals SET allocated_minor=? WHERE id=?',minor,id);
}
export async function updatePreferences(db:SQLiteDatabase,s:Preferences){
  await db.runAsync('UPDATE settings SET locale=?,display_currency=? WHERE id=1',s.locale,s.displayCurrency);
}
export async function setBudget(db:SQLiteDatabase,minor:number){
  await db.runAsync('UPDATE settings SET monthly_budget_usd_minor=? WHERE id=1',minor);
}
