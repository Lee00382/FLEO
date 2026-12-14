import type { SQLiteDatabase } from 'expo-sqlite';
import type { CompanionPreferences, PurchaseDecision } from '../domain/decisions';
import { validateDecision } from '../domain/decisions';
import { defaultWardrobe, validateWardrobe } from '../domain/wardrobe';

export async function initDecisions(db:SQLiteDatabase) {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS companion_preferences (
      id INTEGER PRIMARY KEY CHECK(id=1), goal_id TEXT,
      style TEXT NOT NULL CHECK(style IN ('auto','young','adult','cozy')),
      FOREIGN KEY(goal_id) REFERENCES goals(id) ON DELETE SET NULL
    );
    INSERT OR IGNORE INTO companion_preferences(id,goal_id,style) VALUES(1,NULL,'auto');
    CREATE TABLE IF NOT EXISTS purchase_decisions (
      id TEXT PRIMARY KEY, title TEXT NOT NULL, url TEXT NOT NULL,
      account_name TEXT NOT NULL, goal_name TEXT, scenario_json TEXT NOT NULL,
      impact_json TEXT NOT NULL, choice TEXT NOT NULL CHECK(choice IN ('considering','later','skip')),
      created_at TEXT NOT NULL, transaction_id TEXT UNIQUE,
      FOREIGN KEY(transaction_id) REFERENCES transactions(id) ON DELETE SET NULL
    );
  `);
  const columns=await db.getAllAsync<{name:string}>('PRAGMA table_info(companion_preferences)');
  for(const [name,definition] of [
    ['outfits_json',"TEXT NOT NULL DEFAULT '{}'"],
    ['backdrop',"TEXT NOT NULL DEFAULT 'mint' CHECK(backdrop IN ('mint','sand','lavender'))"],
    ['motion','INTEGER NOT NULL DEFAULT 1 CHECK(motion IN (0,1))'],
  ]){
    if(!columns.some(c=>c.name===name))await db.execAsync(`ALTER TABLE companion_preferences ADD COLUMN ${name} ${definition}`);
  }
}
export async function readDecisions(db:SQLiteDatabase):Promise<{decisions:PurchaseDecision[];companion:CompanionPreferences}> {
  const rows=await db.getAllAsync<{id:string;title:string;url:string;account_name:string;goal_name:string|null;scenario_json:string;impact_json:string;choice:PurchaseDecision['choice'];created_at:string;transaction_id:string|null}>('SELECT * FROM purchase_decisions ORDER BY created_at DESC');
  const prefs=await db.getFirstAsync<{goal_id:string|null;style:CompanionPreferences['style'];outfits_json:string;backdrop:CompanionPreferences['backdrop'];motion:number}>('SELECT * FROM companion_preferences WHERE id=1');
  return {decisions:rows.map(r=>({id:r.id,title:r.title,url:r.url,accountName:r.account_name,goalName:r.goal_name,
    scenario:JSON.parse(r.scenario_json),impact:JSON.parse(r.impact_json),choice:r.choice,createdAt:r.created_at,transactionId:r.transaction_id})),
    companion:{goalId:prefs?.goal_id??null,style:prefs?.style??'auto',outfits:JSON.parse(prefs?.outfits_json??'{}'),backdrop:prefs?.backdrop??'mint',motion:prefs?.motion!==0}};
}
export async function saveDecision(db:SQLiteDatabase,d:PurchaseDecision) {
  validateDecision(d);
  await db.runAsync('INSERT INTO purchase_decisions VALUES(?,?,?,?,?,?,?,?,?,NULL)',d.id,d.title,d.url,d.accountName,d.goalName,JSON.stringify(d.scenario),JSON.stringify(d.impact),d.choice,d.createdAt);
}
export async function saveCompanion(db:SQLiteDatabase,p:CompanionPreferences) {
  if(!['auto','young','adult','cozy'].includes(p.style))throw new Error('Choose a companion style.');
  const wardrobe={...defaultWardrobe,...p};
  validateWardrobe(wardrobe);
  await db.runAsync('UPDATE companion_preferences SET goal_id=?,style=?,outfits_json=?,backdrop=?,motion=? WHERE id=1',p.goalId,p.style,JSON.stringify(wardrobe.outfits),wardrobe.backdrop,wardrobe.motion?1:0);
}
export async function linkDecision(db:SQLiteDatabase,id:string,transactionId:string|null) {
  if(transactionId===null){await db.runAsync('UPDATE purchase_decisions SET transaction_id=NULL WHERE id=?',id);return;}
  const result=await db.runAsync(`UPDATE purchase_decisions SET transaction_id=? WHERE id=? AND EXISTS (
    SELECT 1 FROM transactions t WHERE t.id=? AND t.kind='expense'
      AND t.currency=json_extract(purchase_decisions.scenario_json,'$.currency')
  )`,transactionId,id,transactionId);
  if(result.changes!==1)throw new Error('Choose an expense in the same currency.');
}
