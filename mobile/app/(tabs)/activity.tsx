import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { BrandHeader, Card, Chips, DemoNotice, Field, Heading, PrimaryButton, Screen, FormSheet } from '../../src/components/UI';
import { useFinance } from '../../src/context/FinanceContext';
import { CATEGORIES, type Transaction, type TransactionKind } from '../../src/domain/models';
import { formatMoney, isLiability, localDateKey, parseMoneyInput } from '../../src/domain/money';
import { t } from '../../src/i18n';
import { colors } from '../../src/theme';

const kinds:TransactionKind[]=['expense','income','transfer'];
const today=()=>localDateKey();
export default function Activity(){
  const {accounts,transactions,addTransaction,editTransaction,deleteTransaction,preferences}=useFinance();
  const [query,setQuery]=useState(''); const [modal,setModal]=useState(false);
  const [editing,setEditing]=useState<Transaction|null>(null);
  const [accountId,setAccountId]=useState(''); const [destId,setDestId]=useState('');
  const [kind,setKind]=useState<TransactionKind>('expense');
  const [title,setTitle]=useState('');const [amount,setAmount]=useState('');const [category,setCategory]=useState('Other');
  const [error,setError]=useState('');const [saving,setSaving]=useState(false);
  const lang=preferences.locale;
  const account=accounts.find(x=>x.id===accountId);
  const visible=useMemo(()=>transactions.filter(x=>`${x.title} ${x.category}`.toLowerCase().includes(query.trim().toLowerCase())),[query,transactions]);
  const openNew=useCallback(()=>{setEditing(null);setAccountId(accounts.find(x=>!isLiability(x.kind))?.id??accounts[0]?.id??'');setDestId('');setTitle('');setAmount('');setKind('expense');setCategory('Other');setError('');setModal(true);},[accounts]);
  const params=useLocalSearchParams<{create?:string;request?:string}>();
  const consumed=useRef('');
  useEffect(()=>{if(params.create==='expense'&&params.request&&params.request!==consumed.current&&accounts.length){consumed.current=params.request;openNew();}},[params.create,params.request,accounts.length,openNew]);
  function openEdit(tx:Transaction){setEditing(tx);setAccountId(tx.accountId);setDestId(tx.destinationAccountId??'');setTitle(tx.title);setAmount(tx.currency==='USD'?(tx.amountMinor/100).toFixed(2):String(tx.amountMinor));setKind(tx.kind);setCategory(tx.category);setError('');setModal(true);}
  async function save(){
    if(!account){setError('Choose an account');return;}
    const minor=parseMoneyInput(amount,account.currency);
    if(!minor){setError('Enter a valid amount greater than zero');return;}
    if(!title.trim()){setError('Enter a description');return;}
    setSaving(true);setError('');
    try{
      if(editing){await editTransaction({...editing,title:title.trim(),amountMinor:minor,category});}
      else await addTransaction({accountId:account.id,destinationAccountId:kind==='transfer'?destId:null,kind,amountMinor:minor,currency:account.currency,title:title.trim(),category:kind==='transfer'?'Transfer':category,occurredOn:today()});
      setModal(false);
    }catch(e){setError(e instanceof Error?e.message:String(e));}
    finally{setSaving(false);}
  }
  function remove(){if(!editing)return;Alert.alert('Delete transaction?','This removes the local demo record.',[
    {text:'Cancel',style:'cancel'},{text:'Delete',style:'destructive',onPress:()=>{void deleteTransaction(editing.id).then(()=>setModal(false)).catch(e=>setError(e instanceof Error?e.message:String(e)));}},
  ]);}
  return <Screen>
    <BrandHeader/><Heading title={t('activity',lang)} subtitle={lang==='ko'?'내가 쓴 돈의 흐름':'Know where your money goes'}/>
    <DemoNotice/>
    <Field label={t('search',lang)} value={query} onChangeText={setQuery} placeholder="Coffee, Food, Salary..."/>
    <PrimaryButton label={t('addTransaction',lang)} onPress={openNew} disabled={!accounts.length}/>
    <Card>{visible.length===0?<Text style={styles.muted}>{t('noResults',lang)}</Text>:visible.map(tx=>{
      const from=accounts.find(a=>a.id===tx.accountId);
      return <Pressable onPress={()=>openEdit(tx)} key={tx.id} style={styles.row} accessibilityRole="button">
        <View style={{flex:1,gap:2}}><Text style={styles.title}>{tx.title}</Text><Text style={styles.muted}>{tx.occurredOn} · {tx.category} · {from?.name??'Account'}</Text></View>
        <Text style={[styles.value,tx.kind==='income'?{color:colors.success}:null]}>{tx.kind==='transfer'?'↔ ':tx.kind==='expense'?'−':'+'}{formatMoney(tx.amountMinor,tx.currency)}</Text>
      </Pressable>;
    })}</Card>
    <FormSheet visible={modal} title={editing?'Edit transaction':'New transaction'} onClose={()=>setModal(false)} busy={saving}>

        {editing?<Text style={styles.muted}>Type: {editing.kind}</Text>:<Chips value={kind} onChange={setKind} values={kinds.map(k=>({label:k[0].toUpperCase()+k.slice(1),value:k}))}/>}
        <Text style={styles.muted}>Account</Text>
        {editing?<Text style={styles.title}>{account?.name}</Text>:<Chips value={accountId} onChange={id=>{setAccountId(id);setDestId('')}} values={accounts.map(a=>({label:a.name,value:a.id}))}/>}
        {kind==='transfer'&&!editing?<><Text style={styles.muted}>Transfer to</Text><Chips value={destId} onChange={setDestId} values={accounts.filter(a=>a.id!==accountId&&a.currency===account?.currency).map(a=>({label:a.name,value:a.id}))}/></>:null}
        <Field label="Description" value={title} onChangeText={setTitle} placeholder="e.g. Groceries"/>
        <Field label={`Amount (${account?.currency??'USD'})`} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00"/>
        {kind!=='transfer'?<><Text style={styles.muted}>Category</Text><Chips value={category} onChange={setCategory} values={CATEGORIES.map(k=>({label:k,value:k}))}/></>:null}
        {editing?.kind==='transfer'?<Text style={styles.muted}>Transfer endpoints cannot be changed after creation. Delete and recreate instead.</Text>:null}
        {error?<Text style={{color:colors.danger}}>{error}</Text>:null}
        <PrimaryButton label={saving?'Saving...':t('save',lang)} onPress={()=>void save()} disabled={saving||!!editing&&kind!==editing.kind}/>
        {editing?<PrimaryButton label="Delete transaction" onPress={remove} secondary/>:null}
        <PrimaryButton label={t('cancel',lang)} onPress={()=>setModal(false)} secondary/>
    </FormSheet>
  </Screen>;
}
const styles=StyleSheet.create({modal:{padding:24,paddingTop:55,gap:16,backgroundColor:colors.background,minHeight:'100%'},row:{flexDirection:'row',gap:12,alignItems:'center',paddingVertical:10,borderBottomColor:colors.border,borderBottomWidth:1},title:{fontSize:14,color:colors.ink,fontWeight:'600'},value:{fontSize:14,color:colors.ink,fontWeight:'700'},muted:{fontSize:12,color:colors.muted,lineHeight:18}});
