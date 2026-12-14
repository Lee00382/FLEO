const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {registerHooks} = require('node:module');
const {DatabaseSync} = require('node:sqlite');

registerHooks({resolve(specifier, context, nextResolve) {
  try { return nextResolve(specifier, context); }
  catch (error) {
    if (specifier.startsWith('.') && !path.extname(specifier)) return nextResolve(specifier + '.ts', context);
    throw error;
  }
}});
const data = require('../mobile/src/data/database.ts');
const money = require('../mobile/src/domain/money.ts');

function open(file = ':memory:') {
  const sql = new DatabaseSync(file);
  return {
    close:()=>sql.close(),
    execAsync:async query=>sql.exec(query),
    runAsync:async(query,...params)=>sql.prepare(query).run(...params),
    getFirstAsync:async(query,...params)=>sql.prepare(query).get(...params),
    getAllAsync:async(query,...params)=>sql.prepare(query).all(...params),
    withTransactionAsync:async action=>{
      sql.exec('BEGIN');
      try {await action();sql.exec('COMMIT');}
      catch(error){sql.exec('ROLLBACK');throw error;}
    },
  };
}

test('actual SQLite queries persist edits, budget, goals and settings after reopen without reseeding', async()=>{
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'fleo-contract-'));
  const file = path.join(directory, 'finance.db');
  let db = open(file);
  try {
    await data.initDatabase(db);
    const before = await data.readAll(db);
    const account = {id:'test-bank',name:'Test bank',kind:'checking',currency:'USD',openingMinor:10000,country:'US',updatedAt:'2026-11-13'};
    await data.insertAccount(db, account);
    await data.updateAccount(db, {...account,name:'Edited bank',openingMinor:20000});
    const transaction = {id:'test-tx',accountId:account.id,destinationAccountId:null,kind:'expense',amountMinor:1200,currency:'USD',title:'Test expense',category:'Other',occurredOn:'2026-11-13',createdAt:'2026-11-13'};
    await data.insertTransaction(db, transaction);
    await data.updateTransaction(db, {...transaction,amountMinor:1500,title:'Edited expense'});
    await data.insertGoal(db, {id:'test-goal',title:'Test goal',currency:'USD',targetMinor:5000,allocatedMinor:0});
    await data.setGoalAllocated(db, 'test-goal', 2000);
    await data.setBudget(db, 123400);
    await data.updatePreferences(db, {locale:'ko',displayCurrency:'KRW'});
    db.close();db = open(file);
    await data.initDatabase(db);
    const after = await data.readAll(db);
    assert.equal(after.accounts.length, before.accounts.length + 1);
    assert.equal(after.transactions.length, before.transactions.length + 1);
    assert.equal(after.accounts.find(a=>a.id===account.id).name, 'Edited bank');
    assert.equal(money.accountBalanceMinor(after.accounts.find(a=>a.id===account.id), after.transactions), 18500);
    assert.equal(after.goals.find(g=>g.id==='test-goal').allocatedMinor, 2000);
    assert.equal(after.budgetUsdMinor, 123400);
    assert.deepEqual(after.settings, {locale:'ko',displayCurrency:'KRW'});
    await data.removeTransaction(db, transaction.id);
    assert.equal((await data.readAll(db)).transactions.some(t=>t.id===transaction.id), false);
  } finally {db.close();fs.rmSync(directory, {recursive:true,force:true});}
});

test('SQLite rejects orphan transactions and rolls back an interrupted write batch', async()=>{
  const db = open();
  try {
    await data.initDatabase(db);
    const before = await data.readAll(db);
    const transaction = {id:'orphan',accountId:'missing',destinationAccountId:null,kind:'expense',amountMinor:100,currency:'USD',title:'Orphan',category:'Other',occurredOn:'2026-11-13',createdAt:'2026-11-13'};
    await assert.rejects(data.insertTransaction(db, transaction), /FOREIGN KEY/);
    await assert.rejects(db.withTransactionAsync(async()=>{
      await data.setBudget(db, 999);
      await data.insertTransaction(db, transaction);
    }), /FOREIGN KEY/);
    assert.equal((await data.readAll(db)).budgetUsdMinor, before.budgetUsdMinor);
    assert.equal((await data.readAll(db)).transactions.length, before.transactions.length);
  } finally {db.close();}
});
