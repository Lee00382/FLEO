import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BrandHeader, Card, Chips, DemoNotice, Field, Heading, PrimaryButton, Screen, FormSheet, SectionTitle } from '../../src/components/UI';
import { useFinance } from '../../src/context/FinanceContext';
import { type Currency } from '../../src/domain/models';
import { formatMoney, localDateKey, monthSpendingMinor, nestProgress, parseMoneyInput } from '../../src/domain/money';
import { t } from '../../src/i18n';
import { colors, percentWidth } from '../../src/theme';

export default function Plan(){
  const {transactions,goals,addGoal,allocateGoal,budgetUsdMinor,editBudget,preferences}=useFinance();
  const [modal,setModal]=useState<'budget'|'goal'|'allocate'|null>(null);
  const [goalId,setGoalId]=useState('');const [title,setTitle]=useState('');const [currency,setCurrency]=useState<Currency>('USD');
  const [amount,setAmount]=useState('');const [error,setError]=useState('');const [saving,setSaving]=useState(false);
  const month=localDateKey().slice(0,7);
  const spend=monthSpendingMinor(transactions,month,'USD');
  const lang=preferences.locale;
  function openBudget(){setAmount((budgetUsdMinor/100).toFixed(2));setError('');setModal('budget');}
  function openGoal(){setTitle('');setAmount('');setCurrency('USD');setError('');setModal('goal');}
  function openAllocate(id:string){const g=goals.find(x=>x.id===id);if(!g)return;setGoalId(id);setAmount(g.currency==='USD'?(g.allocatedMinor/100).toFixed(2):String(g.allocatedMinor));setError('');setModal('allocate');}
  async function save(){const goal=goals.find(x=>x.id===goalId);const c=modal==='goal'?currency:modal==='allocate'?goal?.currency??'USD':'USD';const minor=parseMoneyInput(amount,c);
    if(minor===null||(modal!=='allocate'&&minor<=0)){setError('Enter a valid amount greater than zero');return;}
    if(modal==='goal'&&!title.trim()){setError('Enter a goal name');return;}
    setSaving(true);setError('');try{
      if(modal==='budget')await editBudget(minor);
      if(modal==='goal')await addGoal({title:title.trim(),currency,targetMinor:minor,allocatedMinor:0});
      if(modal==='allocate'&&goal)await allocateGoal(goal.id,minor);
      setModal(null);
    }catch(e){setError(e instanceof Error?e.message:String(e));}finally{setSaving(false);}
  }
  return <Screen>
    <BrandHeader/><Heading title={t('plan',lang)} subtitle={lang==='ko'?'예산과 목표를 한곳에':'Budgets and goals in one place'}/><DemoNotice/>
    <Card>
      <SectionTitle label={t('budget',lang)}/>
      <Text style={styles.number}>{formatMoney(spend,'USD')} <Text style={styles.muted}>/ {formatMoney(budgetUsdMinor,'USD')}</Text></Text>
      <View style={styles.track}><View style={[styles.fill,{width:percentWidth(budgetUsdMinor?spend/budgetUsdMinor*100:0)}]}/></View>
      <PrimaryButton label={t('addBudget',lang)} onPress={openBudget} secondary/>
    </Card>
    <SectionTitle label={t('goals',lang)}/>
    {goals.map(g=>{
      const p=nestProgress(g);
      return <Card key={g.id}>
        <SectionTitle label={g.title}/>
        <Text style={styles.number}>{formatMoney(g.allocatedMinor,g.currency)} <Text style={styles.muted}>/ {formatMoney(g.targetMinor,g.currency)}</Text></Text>
        <View style={styles.track}><View style={[styles.fill,{width:percentWidth(p.percent)}]}/></View>
        <Text style={styles.muted}>{p.percent}% funded</Text>
        <View style={{flexDirection:'row',gap:10}}><View style={{flex:1}}><PrimaryButton label={lang==='ko'?'진행률 수정':'Update progress'} onPress={()=>openAllocate(g.id)} secondary/></View><View style={{flex:1}}><PrimaryButton label={lang==='ko'?'제비 꾸미기':'Style swallow'} onPress={()=>router.push({pathname:'/companion',params:{goalId:g.id}})} secondary/></View></View>
      </Card>;
    })}
    <PrimaryButton label={t('addGoal',lang)} onPress={openGoal}/>
    <Card><Text style={styles.muted}>Goal allocations are planning figures, not transfers or additional account balances.</Text></Card>
    <FormSheet visible={modal!==null} title={modal==='goal'?'New savings goal':modal==='allocate'?'Goal progress':'Monthly budget'} onClose={()=>setModal(null)} busy={saving}>

        {modal==='goal'?<><Field label="Goal name" value={title} onChangeText={setTitle} placeholder="Travel fund"/><Chips value={currency} onChange={setCurrency} values={[{value:'USD',label:'USD'},{value:'KRW',label:'KRW'}]}/></>:null}
        <Field label={modal==='goal'?`Target amount (${currency})`:modal==='allocate'?'Allocated amount':'Monthly budget (USD)'} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00"/>
        {error?<Text style={{color:colors.danger}}>{error}</Text>:null}
        <PrimaryButton label={saving?'Saving...':t('save',lang)} onPress={()=>void save()} disabled={saving}/>
        <PrimaryButton label={t('cancel',lang)} onPress={()=>setModal(null)} secondary/>
    </FormSheet>
  </Screen>;
}
const styles=StyleSheet.create({modal:{padding:24,paddingTop:55,gap:16,backgroundColor:colors.background,minHeight:'100%'},number:{color:colors.ink,fontSize:19,fontWeight:'800'},muted:{fontSize:12,color:colors.muted,lineHeight:18},track:{height:10,borderRadius:8,backgroundColor:'#EAE6F9',overflow:'hidden'},fill:{height:10,backgroundColor:colors.lavender,borderRadius:8}});
