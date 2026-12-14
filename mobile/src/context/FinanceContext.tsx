import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import type { Account, Goal, Preferences, Transaction } from '../domain/models';
import {
  readAll, insertAccount, updateAccount, insertTransaction, updateTransaction,
  removeTransaction, insertGoal, setGoalAllocated, setBudget, updatePreferences,
  newId,
} from '../data/database';
import { isLiability, validateTransfer } from '../domain/money';
import type { CompanionPreferences, PurchaseDecision } from '../domain/decisions';
import { readDecisions, saveDecision, saveCompanion, linkDecision } from '../data/decisions';
import { defaultWardrobe } from '../domain/wardrobe';

type NewAccount = Omit<Account, 'id'|'updatedAt'>;
type NewTransaction = Omit<Transaction, 'id'|'createdAt'>;
type NewGoal = Omit<Goal, 'id'>;

interface FinanceState {
  loading:boolean; accounts:Account[]; transactions:Transaction[]; goals:Goal[];
  preferences:Preferences; budgetUsdMinor:number;
  addAccount(a:NewAccount):Promise<void>;
  editAccount(a:Account):Promise<void>;
  addTransaction(t:NewTransaction):Promise<void>;
  editTransaction(t:Transaction):Promise<void>;
  deleteTransaction(id:string):Promise<void>;
  addGoal(g:NewGoal):Promise<void>;
  allocateGoal(id:string,minor:number):Promise<void>;
  editBudget(minor:number):Promise<void>;
  editPreferences(s:Preferences):Promise<void>;
  decisions:PurchaseDecision[]; companion:CompanionPreferences;
  addDecision(d:Omit<PurchaseDecision,'id'|'createdAt'|'transactionId'>):Promise<void>;
  editCompanion(p:CompanionPreferences):Promise<void>;
  connectDecision(id:string,transactionId:string|null):Promise<void>;
}

const FinanceContext = createContext<FinanceState | null>(null);
const emptyPreferences:Preferences = {locale:'en', displayCurrency:'USD'};

export function FinanceProvider({children}:{children:React.ReactNode}){
  const db=useSQLiteContext();
  const [loading,setLoading]=useState(true);
  const [accounts,setAccounts]=useState<Account[]>([]);
  const [transactions,setTransactions]=useState<Transaction[]>([]);
  const [goals,setGoals]=useState<Goal[]>([]);
  const [preferences,setPreferences]=useState<Preferences>(emptyPreferences);
  const [budgetUsdMinor,setBudgetUsdMinor]=useState(250000);
  const [loadError,setLoadError]=useState<string|null>(null);
  const [decisions,setDecisions]=useState<PurchaseDecision[]>([]);
  const [companion,setCompanion]=useState<CompanionPreferences>({goalId:null,style:'auto',...defaultWardrobe});
  const readData=useCallback(async()=>{
    const [finance,experience]=await Promise.all([readAll(db),readDecisions(db)]);
    return {...finance,...experience};
  },[db]);
  const acceptData=useCallback((data:Awaited<ReturnType<typeof readData>>)=>{
    setAccounts(data.accounts);setTransactions(data.transactions);setGoals(data.goals);
    setPreferences(data.settings);setBudgetUsdMinor(data.budgetUsdMinor);setLoading(false);setLoadError(null);
    setDecisions(data.decisions);setCompanion(data.companion);
  },[]);
  const refresh=useCallback(async()=>{
    acceptData(await readData());
  },[readData,acceptData]);
  useEffect(()=>{
    let active=true;
    void readData().then(data=>{if(active)acceptData(data);}).catch(()=>{
      if(active){setLoadError('Your local data could not be loaded. Please retry.');setLoading(false);}
    });
    return ()=>{active=false;};
  },[readData,acceptData]);
  const retry=useCallback(async()=>{
    setLoading(true);
    try{await refresh();}catch{setLoadError('Your local data could not be loaded. Please retry.');setLoading(false);}
  },[refresh]);
  const apply=async(action:()=>Promise<unknown>)=>{await action();await refresh();};
  const value:FinanceState={
    loading,accounts,transactions,goals,preferences,budgetUsdMinor,
    addAccount:async a=>apply(()=>insertAccount(db,{...a,id:newId('acc'),updatedAt:new Date().toISOString()})),
    editAccount:async a=>apply(()=>updateAccount(db,{...a,updatedAt:new Date().toISOString()})),
    addTransaction:async t=>{
      const a=accounts.find(x=>x.id===t.accountId);
      if(!a)throw new Error('Choose an account');
      if(a.currency!==t.currency)throw new Error('Source currency mismatch');
      if(t.kind==='income'&&isLiability(a.kind))throw new Error('Income requires an asset account');
      if(t.kind==='transfer'){
        const b=accounts.find(x=>x.id===t.destinationAccountId);
        if(!b)throw new Error('Choose a destination account');
        const error=validateTransfer(a,b,t.amountMinor);
        if(error)throw new Error(error);
      }
      await apply(()=>insertTransaction(db,{...t,id:newId('tx'),createdAt:new Date().toISOString()}));
    },
    editTransaction:async t=>apply(()=>updateTransaction(db,t)),
    deleteTransaction:async id=>apply(()=>removeTransaction(db,id)),
    addGoal:async g=>apply(()=>insertGoal(db,{...g,id:newId('goal')})),
    allocateGoal:async(id,minor)=>apply(()=>setGoalAllocated(db,id,minor)),
    editBudget:async minor=>apply(()=>setBudget(db,minor)),
    editPreferences:async s=>apply(()=>updatePreferences(db,s)),
    decisions,companion,
    addDecision:async d=>apply(()=>saveDecision(db,{...d,id:newId('decision'),createdAt:new Date().toISOString(),transactionId:null})),
    editCompanion:async p=>apply(()=>saveCompanion(db,p)),
    connectDecision:async(id,transactionId)=>apply(()=>linkDecision(db,id,transactionId)),
  };
  return <FinanceContext.Provider value={value}>{loading||loadError?
    <View style={{flex:1,alignItems:'center',justifyContent:'center',padding:24,gap:16,backgroundColor:'#F5F3EE'}}>
      {loading?<><ActivityIndicator/><Text>Loading FLEO...</Text></>:<><Text accessibilityRole="alert">{loadError}</Text><Pressable accessibilityRole="button" onPress={()=>void retry()} style={{padding:16}}><Text>Retry</Text></Pressable></>}
    </View>:children}</FinanceContext.Provider>;
}

export function useFinance():FinanceState{
  const ctx=useContext(FinanceContext);
  if(!ctx)throw new Error('useFinance must be used inside FinanceProvider');
  return ctx;
}
