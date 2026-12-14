import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BrandHeader, Card, Chips, DemoNotice, Field, Heading, PrimaryButton, Screen, FormSheet, SectionTitle } from '../../src/components/UI';
import { useFinance } from '../../src/context/FinanceContext';
import { ACCOUNT_KINDS, type Account, type AccountKind, type Currency } from '../../src/domain/models';
import { accountBalanceMinor, formatMoney, isLiability, parseMoneyInput } from '../../src/domain/money';
import { t } from '../../src/i18n';
import { colors } from '../../src/theme';

export default function Assets(){
  const {accounts,transactions,addAccount,editAccount,preferences}=useFinance();
  const [modal,setModal]=useState(false);const [editing,setEditing]=useState<Account|null>(null);
  const [name,setName]=useState(''); const [kind,setKind]=useState<AccountKind>('checking');
  const [currency,setCurrency]=useState<Currency>('USD');const [country,setCountry]=useState('US');
  const [balance,setBalance]=useState('');const [error,setError]=useState('');const [saving,setSaving]=useState(false);
  const lang=preferences.locale;
  function openNew(){setEditing(null);setName('');setKind('checking');setCurrency('USD');setCountry('US');setBalance('');setError('');setModal(true);}
  function openEdit(a:Account){setEditing(a);setName(a.name);setKind(a.kind);setCurrency(a.currency);setCountry(a.country);const current=accountBalanceMinor(a,transactions);setBalance(a.currency==='USD'?(current/100).toFixed(2):String(current));setError('');setModal(true);}
  async function save(){const minor=parseMoneyInput(balance,currency);if(!name.trim()||minor===null){setError('Enter a name and a valid non-negative balance.');return;}
    setSaving(true);setError('');try{
      if(editing){const previousCurrent=accountBalanceMinor(editing,transactions);const adjustment=previousCurrent-editing.openingMinor;
        await editAccount({...editing,name:name.trim(),openingMinor:minor-adjustment});
      }else await addAccount({name:name.trim(),kind,currency,openingMinor:minor,country});
      setModal(false);
    }catch(e){setError(e instanceof Error?e.message:String(e));}finally{setSaving(false);}
  }
  return <Screen>
    <BrandHeader/><Heading title={t('assets',lang)} subtitle={lang==='ko'?'수동 계좌와 부채 관리':'Manual accounts and liabilities'}/><DemoNotice/>
    <PrimaryButton label={t('addAccount',lang)} onPress={openNew}/>
    {(['asset','liability'] as const).map(group=>{
      const selected=accounts.filter(a=>isLiability(a.kind)===(group==='liability'));
      return <Card key={group}>
        <SectionTitle label={group==='asset'?(lang==='ko'?'자산':'Assets'):(lang==='ko'?'부채':'Liabilities')}/>
        {selected.length===0?<Text style={styles.muted}>No accounts</Text>:selected.map(a=>{
          const current=accountBalanceMinor(a,transactions);
          return <Pressable key={a.id} onPress={()=>openEdit(a)} style={styles.row} accessibilityRole="button">
            <View style={{flex:1,gap:2}}><Text style={styles.name}>{a.name}</Text><Text style={styles.muted}>{a.kind} · {a.country} · {t('manual',lang)}</Text></View>
            <Text style={styles.balance}>{formatMoney(current,a.currency)}</Text>
          </Pressable>;
        })}
      </Card>;
    })}
    <Text style={styles.muted}>{t('accountHint',lang)}</Text>
    <Text style={styles.muted}>{t('connectionLater',lang)}</Text>
    <FormSheet visible={modal} title={editing?'Edit account':'New account'} onClose={()=>setModal(false)} busy={saving}>

        <Field label="Account name" value={name} onChangeText={setName} placeholder="Everyday Checking"/>
        <Text style={styles.muted}>Account type</Text>
        {editing?<Text style={styles.name}>{kind}</Text>:<Chips value={kind} onChange={setKind} values={ACCOUNT_KINDS.map(k=>({value:k,label:k[0].toUpperCase()+k.slice(1)}))}/>}
        <Text style={styles.muted}>Currency</Text>
        {editing?<Text style={styles.name}>{currency}</Text>:<Chips value={currency} onChange={v=>{setCurrency(v);setCountry(v==='KRW'?'KR':'US')}} values={[{value:'USD',label:'USD'},{value:'KRW',label:'KRW'}]}/>}
        <Text style={styles.muted}>Country</Text>{editing?<Text style={styles.name}>{country}</Text>:<Chips value={country} onChange={setCountry} values={[{value:'US',label:'United States'},{value:'KR',label:'Korea'}]}/>}
        <Field label={editing?`Current balance snapshot (${currency})`:`Starting balance (${currency})`} value={balance} onChangeText={setBalance} keyboardType="decimal-pad" placeholder="0.00"/>
        <Text style={styles.muted}>Updating a balance is not recorded as income or spending. This is a local demo snapshot.</Text>
        {editing?<Text style={styles.muted}>Account type and currency are fixed after creation to preserve transaction history.</Text>:null}
        {error?<Text style={{color:colors.danger}}>{error}</Text>:null}
        <PrimaryButton label={saving?'Saving...':t('save',lang)} onPress={()=>void save()} disabled={saving}/>
        <PrimaryButton label={t('cancel',lang)} onPress={()=>setModal(false)} secondary/>
    </FormSheet>
  </Screen>;
}
const styles=StyleSheet.create({modal:{padding:24,paddingTop:55,gap:16,backgroundColor:colors.background,minHeight:'100%'},row:{flexDirection:'row',alignItems:'center',paddingVertical:11,borderBottomColor:colors.border,borderBottomWidth:1,gap:10},name:{color:colors.ink,fontWeight:'700',fontSize:14},balance:{color:colors.ink,fontSize:14,fontWeight:'700'},muted:{color:colors.muted,fontSize:12,lineHeight:18}});
