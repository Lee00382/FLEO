const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync,mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');
const ts=require('typescript');
const {DatabaseSync}=require('node:sqlite');
const rules=require('../.test-build/decisions.js');
const {purchaseImpact,normalizeProductLink,birdStage}=rules;
const wardrobe=require('../.test-build/wardrobe.js');
const base={amountMinor:3000,currency:'USD',budgetMinor:260000,spentMinor:11735,accountBalanceMinor:18000,payment:'cash',goalTargetMinor:50000,goalAllocatedMinor:10000,monthlySavingMinor:10000};

test('purchase preview uses minor units and never mutates its input',()=>{
  const s=Object.freeze({...base});const r=purchaseImpact(s);
  assert.equal(r.budgetAfterMinor,245265);assert.equal(r.cashAfterMinor,15000);assert.equal(r.cardOwedAfterMinor,null);
  assert.equal(r.goalMonthsBefore,4);assert.equal(r.goalMonthsAfter,5);assert.equal(r.delayMonths,1);
  assert.equal(s.accountBalanceMinor,18000);
});
test('credit preview increases debt without pretending cash has been paid',()=>{
  const r=purchaseImpact({...base,payment:'credit',accountBalanceMinor:21725});
  assert.equal(r.cashAfterMinor,null);assert.equal(r.cardOwedAfterMinor,24725);assert.equal(r.budgetAfterMinor,245265);
});
test('over-budget and insufficient cash remain negative, not hidden',()=>{
  const r=purchaseImpact({...base,amountMinor:300000});
  assert.equal(r.budgetAfterMinor,-51735);assert.equal(r.cashAfterMinor,-282000);
});
test('goal projection requires complete positive assumptions and handles funded goals',()=>{
  assert.throws(()=>purchaseImpact({...base,monthlySavingMinor:0}));
  assert.throws(()=>purchaseImpact({...base,goalAllocatedMinor:null}));
  assert.equal(purchaseImpact({...base,goalTargetMinor:null,goalAllocatedMinor:null,monthlySavingMinor:null}).delayMonths,null);
  assert.equal(purchaseImpact({...base,goalAllocatedMinor:60000}).delayMonths,0);
  assert.equal(purchaseImpact({...base,goalAllocatedMinor:50000}).delayMonths,1);
});
test('invalid precision, currencies and aggregate overflow are rejected',()=>{
  for(const amountMinor of [0,-1,1.5,NaN,Infinity,Number.MAX_SAFE_INTEGER])assert.throws(()=>purchaseImpact({...base,amountMinor}));
  assert.throws(()=>purchaseImpact({...base,currency:'EUR'}));
  assert.throws(()=>purchaseImpact({...base,payment:'wire'}));
  assert.equal(purchaseImpact({...base,currency:'KRW',amountMinor:14000}).cashAfterMinor,4000);
});
test('product links accept share text and remove trackers, but reject credentials and unsafe schemes',()=>{
  assert.equal(normalizeProductLink('Look at https://shop.example.com/item/123?utm_source=x#offer'),'https://shop.example.com/item/123');
  assert.equal(normalizeProductLink('https://shop.example.com/product?id=123&variant=blue&utm_source=x&token=secret#offer'),'https://shop.example.com/product?id=123&variant=blue');
  assert.equal(normalizeProductLink(''),'');
  for(const value of ['http://example.com/p','javascript:alert(1)','https://me:secret@example.com/p','https://127.0.0.1/p','https://localhost/p'])assert.throws(()=>normalizeProductLink(value));
});
test('swallow growth is bounded and cosmetic override is independent of wealth',()=>{
  assert.equal(birdStage('auto',0,100),'young');assert.equal(birdStage('auto',35,100),'adult');
  assert.equal(birdStage('auto',75,100),'cozy');assert.equal(birdStage('auto',1000,100),'cozy');
  assert.equal(birdStage('cozy',0,100),'cozy');assert.equal(birdStage('auto',10,0),'young');
});

const compiled=ts.transpileModule(readFileSync(path.join(__dirname,'../src/data/decisions.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const repository={exports:{}};
new Function('require','module','exports',compiled)(name=>{if(name==='../domain/decisions')return rules;if(name==='../domain/wardrobe')return wardrobe;throw new Error(name);},repository,repository.exports);
const {initDecisions,readDecisions,saveDecision,saveCompanion,linkDecision}=repository.exports;
function adapter(raw){return {execAsync:async sql=>raw.exec(sql),runAsync:async(sql,...args)=>raw.prepare(sql).run(...args),getAllAsync:async(sql,...args)=>raw.prepare(sql).all(...args),getFirstAsync:async(sql,...args)=>raw.prepare(sql).get(...args)??null};}
function draft(id='one'){return {id,title:'Headphones',url:'https://shop.example.com/item',accountName:'Checking',goalName:'Trip',scenario:{...base},impact:purchaseImpact(base),choice:'later',createdAt:'2026-11-14T12:00:00.000Z',transactionId:null};}
function baseline(raw){raw.exec(`PRAGMA foreign_keys=ON;
  CREATE TABLE goals(id TEXT PRIMARY KEY);
  INSERT INTO goals VALUES('trip');
  CREATE TABLE transactions(id TEXT PRIMARY KEY,kind TEXT,currency TEXT,amount_minor INTEGER);
  INSERT INTO transactions VALUES('expense','expense','USD',3500),('income','income','USD',3500),('foreign','expense','KRW',3500);`);}
test('additive schema is idempotent; decision and companion persist on disk without changing transactions',async()=>{
  const dir=mkdtempSync(path.join(tmpdir(),'fleo-decision-'));const file=path.join(dir,'data.db');let raw=new DatabaseSync(file);
  try{baseline(raw);let db=adapter(raw);await initDecisions(db);await initDecisions(db);await saveDecision(db,draft());await saveCompanion(db,{goalId:'trip',style:'cozy'});
    assert.equal(raw.prepare('SELECT SUM(amount_minor) total FROM transactions').get().total,10500);
    raw.close();raw=new DatabaseSync(file);db=adapter(raw);const result=await readDecisions(db);
    assert.equal(result.decisions[0].impact.budgetAfterMinor,245265);assert.equal(result.decisions[0].choice,'later');assert.deepEqual(result.companion,{goalId:'trip',style:'cozy',...wardrobe.defaultWardrobe});
  }finally{raw.close();rmSync(dir,{recursive:true,force:true});}
});
test('replay permits one same-currency expense and clears links when a transaction is deleted',async()=>{
  const raw=new DatabaseSync(':memory:');try{baseline(raw);const db=adapter(raw);await initDecisions(db);await saveDecision(db,draft());await saveDecision(db,draft('two'));
    await assert.rejects(linkDecision(db,'one','income'));await assert.rejects(linkDecision(db,'one','foreign'));
    await linkDecision(db,'one','expense');await assert.rejects(linkDecision(db,'two','expense'));
    assert.equal((await readDecisions(db)).decisions.find(d=>d.id==='one').transactionId,'expense');
    raw.exec("DELETE FROM transactions WHERE id='expense'");assert.equal((await readDecisions(db)).decisions.find(d=>d.id==='one').transactionId,null);
  }finally{raw.close();}
});
test('repository rejects tampered forecast snapshots before writing',async()=>{
  const raw=new DatabaseSync(':memory:');try{baseline(raw);const db=adapter(raw);await initDecisions(db);const d=draft();d.impact.budgetAfterMinor=1;
    await assert.rejects(saveDecision(db,d));assert.equal((await readDecisions(db)).decisions.length,0);
  }finally{raw.close();}
});

test('wardrobe migration preserves an existing companion, decisions and transaction balances',async()=>{
  const raw=new DatabaseSync(':memory:');try{baseline(raw);const db=adapter(raw);
    raw.exec("CREATE TABLE companion_preferences(id INTEGER PRIMARY KEY,goal_id TEXT,style TEXT); INSERT INTO companion_preferences VALUES(1,'trip','cozy');");
    await initDecisions(db);await saveDecision(db,draft());
    const expected={goalId:'trip',style:'cozy',outfits:{trip:'travel',home:'home'},backdrop:'sand',motion:false};
    await saveCompanion(db,expected);await initDecisions(db);
    const result=await readDecisions(db);assert.deepEqual(result.companion,expected);assert.equal(result.decisions.length,1);
    assert.equal(raw.prepare('SELECT SUM(amount_minor) total FROM transactions').get().total,10500);
  }finally{raw.close();}
});
test('outfits are goal-specific, freely overridable and independent of savings',()=>{
  const p={...wardrobe.defaultWardrobe,outfits:{trip:'study'}};
  assert.equal(wardrobe.goalOutfit(p,{id:'trip',title:'Travel fund'}),'study');
  assert.equal(wardrobe.goalOutfit(p,{id:'new',title:'여행 자금'}),'travel');
  assert.equal(wardrobe.goalOutfit(p,{id:'house',title:'Home deposit'}),'home');
  assert.equal(wardrobe.goalOutfit(p,{id:'school',title:'Tuition'}),'study');
  assert.equal(wardrobe.goalOutfit(p),'everyday');
});
test('invalid wardrobe input is rejected without overwriting saved preferences',async()=>{
  const raw=new DatabaseSync(':memory:');try{baseline(raw);const db=adapter(raw);await initDecisions(db);
    const valid={goalId:'trip',style:'cozy',...wardrobe.defaultWardrobe};await saveCompanion(db,valid);
    await assert.rejects(saveCompanion(db,{...valid,outfits:{trip:'unknown'}}));
    await assert.rejects(saveCompanion(db,{...valid,motion:'yes'}));
    await assert.rejects(saveCompanion(db,{...valid,backdrop:'unknown'}));
    assert.deepEqual((await readDecisions(db)).companion,valid);
  }finally{raw.close();}
});
