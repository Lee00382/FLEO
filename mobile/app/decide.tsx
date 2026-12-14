import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, Chips, DemoNotice, Field, Heading, PrimaryButton, Screen, calmScroll } from '../src/components/UI';
import { Swallow } from '../src/components/Companion';
import { useFinance } from '../src/context/FinanceContext';
import { accountBalanceMinor, convertDemoCurrency, formatMoney, localDateKey, monthSpendingMinor, parseMoneyInput } from '../src/domain/money';
import { normalizeProductLink, purchaseImpact, type DecisionChoice, type PurchaseDecision } from '../src/domain/decisions';
import { colors } from '../src/theme';

type Draft=Omit<PurchaseDecision,'id'|'createdAt'|'transactionId'>;

export default function Decide(){
  const finance=useFinance();const ko=finance.preferences.locale==='ko';
  const params=useLocalSearchParams<{url?:string}>();
  const accounts=finance.accounts.filter(a=>['checking','savings','cash','credit'].includes(a.kind));
  const [view,setView]=useState<'new'|'history'>('new');
  const [url,setUrl]=useState(typeof params.url==='string'?params.url:'');
  const [title,setTitle]=useState('');const [amount,setAmount]=useState('');
  const [accountId,setAccountId]=useState(accounts.find(a=>a.kind==='checking')?.id??accounts[0]?.id??'');
  const [goalId,setGoalId]=useState('');const [monthly,setMonthly]=useState('');
  const [draft,setDraft]=useState<Draft|null>(null);const [choice,setChoice]=useState<DecisionChoice>('considering');
  const [linkId,setLinkId]=useState<string|null>(null);const [query,setQuery]=useState('');
  const [error,setError]=useState('');const [saving,setSaving]=useState(false);
  const account=accounts.find(a=>a.id===accountId);const currency=account?.currency??'USD';
  const goals=finance.goals.filter(g=>g.currency===currency);
  const selectedDecision=finance.decisions.find(d=>d.id===linkId);
  const expenses=finance.transactions.filter(t=>t.kind==='expense'&&t.currency===selectedDecision?.scenario.currency&&t.title.toLowerCase().includes(query.toLowerCase()));
  const money=(minor:number)=>formatMoney(minor,draft?.scenario.currency??currency);
  function analyze(){
    setError('');
    try{
      if(!account)throw new Error(ko?'계좌를 먼저 추가하세요.':'Add an account first.');
      if(!title.trim()||title.trim().length>160)throw new Error(ko?'상품 이름을 160자 이내로 입력하세요.':'Enter a product name up to 160 characters.');
      const cost=parseMoneyInput(amount,currency);
      if(cost===null||cost<=0)throw new Error(ko?'세금과 배송비를 포함한 최종 금액을 입력하세요.':'Enter the final price, including tax and delivery.');
      const goal=goals.find(g=>g.id===goalId);
      const monthlySaving=goal?parseMoneyInput(monthly,currency):null;
      if(goal&&(monthlySaving===null||monthlySaving<=0))throw new Error(ko?'목표에 매달 저축할 금액을 입력하세요.':'Enter your planned monthly goal contribution.');
      const scenario={amountMinor:cost,currency,budgetMinor:convertDemoCurrency(finance.budgetUsdMinor,'USD',currency),
        spentMinor:monthSpendingMinor(finance.transactions,localDateKey().slice(0,7),currency),
        accountBalanceMinor:accountBalanceMinor(account,finance.transactions),payment:account.kind==='credit'?'credit' as const:'cash' as const,
        goalTargetMinor:goal?.targetMinor??null,goalAllocatedMinor:goal?.allocatedMinor??null,monthlySavingMinor:monthlySaving};
      setDraft({title:title.trim(),url:normalizeProductLink(url),accountName:account.name,goalName:goal?.title??null,
        scenario,impact:purchaseImpact(scenario),choice:'considering'});setChoice('considering');
    }catch(e){setError(e instanceof Error?e.message:String(e));}
  }
  async function save(){if(!draft||saving)return;setSaving(true);setError('');try{await finance.addDecision({...draft,choice});setDraft(null);setView('history');}catch(e){setError(String(e));}finally{setSaving(false);}}
  async function connect(transactionId:string|null){if(!linkId||saving)return;setSaving(true);setError('');try{await finance.connectDecision(linkId,transactionId);setLinkId(null);}catch{setError(ko?'같은 통화의 지출을 선택하세요. 이미 다른 결정과 연결된 거래는 중복 연결할 수 없습니다.':'Choose a same-currency expense that is not already linked to another decision.');}finally{setSaving(false);}}
  const copy=(en:string,kr:string)=>ko?kr:en;
  return <Screen title={copy('Before you buy','구매 전 비교')}>
    <Text style={styles.note}>{copy('See what a purchase means for this month and your goals.','구매가 이번 달 예산과 목표에 미치는 영향을 비교하세요.')}</Text>
    <DemoNotice/>
    <Chips value={view} onChange={setView} values={[{value:'new',label:copy('Explore a purchase','구매 영향 보기')},{value:'history',label:copy('Decision Replay','내 결정 돌아보기')}]}/>
    {!draft&&!linkId&&error?<Text accessibilityRole="alert" style={styles.error}>{error}</Text>:null}
    {view==='new'?<>
      <Card><Text style={styles.section}>{copy('1 · The thing you have in mind','1 · 사고 싶은 상품')}</Text>
        <Field label={copy('Product link · optional','상품 링크 · 선택')} value={url} onChangeText={setUrl} placeholder="https://..."/>
        <Text style={styles.note}>{copy('Paste a link copied from a shopping app. Confirm the name and total below; this version does not fetch prices. Tracking query strings are removed.','쇼핑 앱에서 복사한 링크를 붙여 넣으세요. 이번 버전은 가격을 자동 수집하지 않습니다. 아래 이름과 최종 금액을 직접 확인하세요. 추적용 쿼리는 제거됩니다.')}</Text>
        <Field label={copy('Product name','상품 이름')} value={title} onChangeText={setTitle} placeholder={copy('Something worth planning for','계획해서 사고 싶은 것')}/>
      </Card>
      <Card><Text style={styles.section}>{copy('2 · How would you pay?','2 · 어떤 계좌로 결제할까요?')}</Text>
        <Chips value={accountId} onChange={id=>{setAccountId(id);setGoalId('');setMonthly('');}} values={accounts.map(a=>({label:`${a.name} · ${a.currency}`,value:a.id}))}/>
        <Field label={`${copy('Final price incl. tax / delivery','세금·배송 포함 최종 금액')} (${currency})`} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00"/>
      </Card>
      <Card><Text style={styles.section}>{copy('3 · Compare with a goal','3 · 목표와 함께 비교')}</Text>
        <Chips value={goalId} onChange={setGoalId} values={[{value:'',label:copy('Budget only','예산만 비교')},...goals.map(g=>({value:g.id,label:g.title}))]}/>
        {goalId?<><Field label={`${copy('Planned monthly goal saving','계획한 월 저축액')} (${currency})`} value={monthly} onChangeText={setMonthly} keyboardType="decimal-pad" placeholder="0.00"/>
          <Text style={styles.note}>{copy('Assumption: the purchase diverts this amount from the selected goal; monthly contributions stay constant. This does not move allocated money.','구매 금액만큼 이 목표의 자금이 줄고 매달 같은 금액을 저축한다고 가정합니다. 실제 목표 배정액을 바꾸지는 않습니다.')}</Text></>:null}
      </Card>
      <PrimaryButton label={copy('Compare the impact','구매 영향 비교하기')} onPress={analyze} disabled={!account}/>
      <Text style={styles.note}>{copy('Planning only, not approval to spend. Other bills, future income and card interest are not modeled. Mixed currencies use demo FX.','지출 가능 여부를 보증하지 않는 계획용 비교입니다. 다른 청구서·미래 수입·카드 이자는 반영하지 않습니다. 통화 환산은 가상 환율입니다.')}</Text>
    </>:<>
      <Text style={styles.note}>{copy('Your original assumptions stay fixed. Connect an actual expense to compare later; no transaction is created here.','저장 당시 가정은 그대로 보존됩니다. 실제 지출을 연결해 차이를 비교하세요. 여기서는 거래를 생성하지 않습니다.')}</Text>
      {finance.decisions.length===0?<Card><Text>{copy('Your first decision starts with a purchase you are considering.','고민 중인 구매를 기록하면 여기에 남습니다.')}</Text></Card>:null}
      {finance.decisions.map(d=>{
        const tx=finance.transactions.find(t=>t.id===d.transactionId);
        const fmt=(n:number)=>formatMoney(n,d.scenario.currency);
        return <Card key={d.id}>
          <Text style={styles.eyebrow}>{d.createdAt.slice(0,10)} · {d.choice==='later'?copy('WAIT FOR LATER','나중에'):d.choice==='skip'?copy('PASS FOR NOW','이번에는 보류'):copy('CONSIDERING','검토 중')}</Text>
          <Text style={styles.section}>{d.title}</Text><Text style={styles.price}>{fmt(d.scenario.amountMinor)}</Text>
          {d.url?<Text selectable style={styles.note}>{d.url}</Text>:null}
          <Text style={styles.note}>{d.accountName}{d.goalName?` · ${d.goalName}`:''}</Text>
          <Text>{copy('Budget after purchase at the time: ','당시 구매 후 예산 잔여: ')}{fmt(d.impact.budgetAfterMinor)}</Text>
          {d.impact.delayMonths!==null?<Text>{copy('Modeled goal delay: ','가정상 목표 지연: ')}{d.impact.delayMonths}{copy(' month(s)','개월')}</Text>:null}
          {tx?<View style={styles.replay}><Text style={styles.section}>{copy('Expected → actual','예상 → 실제')}</Text><Text>{fmt(d.scenario.amountMinor)} → {fmt(tx.amountMinor)}</Text><Text>{copy('Difference: ','차이: ')}{fmt(tx.amountMinor-d.scenario.amountMinor)}</Text><Text style={styles.note}>{tx.title} · {tx.occurredOn}</Text></View>:<Text style={styles.note}>{copy('No actual expense linked yet.','아직 실제 지출을 연결하지 않았습니다.')}</Text>}
          <PrimaryButton secondary label={copy(tx?'Change linked expense':'Link actual expense',tx?'연결 거래 변경':'실제 지출 연결')} onPress={()=>{setError('');setQuery('');setLinkId(d.id);}}/>
        </Card>;
      })}
    </>}
    <Modal visible={draft!==null} animationType="slide" onRequestClose={()=>!saving&&setDraft(null)}>
      <SafeAreaView style={styles.safe}><ScrollView {...calmScroll} contentContainerStyle={styles.modal}>
        <Heading title={copy('A little perspective.','내 계획과 나란히.')} subtitle={draft?.title}/>
        <View style={{alignItems:'center'}}><Swallow stage="adult" size={130}/></View>
        {draft?<>
          <Card><Text style={styles.section}>{copy('If you buy now','지금 구매하면')}</Text><Text style={styles.price}>{money(draft.scenario.amountMinor)}</Text>
            <Text>{copy('Budget remaining','예산 잔여')}: {money(draft.impact.budgetRemainingMinor)} → {money(draft.impact.budgetAfterMinor)}</Text>
            {draft.impact.budgetAfterMinor<0?<Text style={styles.error}>{copy('This exceeds the current monthly budget.','현재 월 예산을 초과합니다.')}</Text>:null}
            {draft.impact.cashAfterMinor!==null?<Text>{copy('Selected account balance','선택 계좌 잔액')}: {money(draft.scenario.accountBalanceMinor)} → {money(draft.impact.cashAfterMinor)}</Text>:<><Text>{copy('Card balance owed','카드 부채')}: {money(draft.scenario.accountBalanceMinor)} → {money(draft.impact.cardOwedAfterMinor??0)}</Text><Text style={styles.note}>{copy('Cash is unchanged at purchase. Repayment will reduce cash later; it is not new spending.','구매 시 현금은 그대로이며, 추후 상환 시 현금이 감소합니다. 상환을 새 지출로 계산하지 않습니다.')}</Text></>}
            {(draft.impact.cashAfterMinor??0)<0?<Text style={styles.error}>{copy('This exceeds the selected account balance.','선택한 계좌의 잔액을 초과합니다.')}</Text>:null}
          </Card>
          {draft.impact.delayMonths!==null?<Card><Text style={styles.section}>{draft.goalName}</Text><Text style={styles.price}>+{draft.impact.delayMonths} {copy('month(s)','개월')}</Text>
            <Text>{draft.impact.goalMonthsBefore} → {draft.impact.goalMonthsAfter} {copy('monthly contributions to target','번의 월 저축으로 목표 도달')}</Text>
            <Text style={styles.note}>{copy('If the price is diverted from this goal, with ','이 목표 자금에서 구매 비용을 쓰고 매달 ')}{money(draft.scenario.monthlySavingMinor??0)}{copy(' saved each month. No return or interest assumed.',' 저축한다는 가정입니다. 수익률·이자 가정은 없습니다.')}</Text></Card>:null}
          <Card><Text style={styles.section}>{copy('If you wait','구매를 미루면')}</Text><Text>{copy('For now, budget remaining stays at ','현재 예산 잔여는 ')}{money(draft.impact.budgetRemainingMinor)}</Text><Text style={styles.note}>{copy('Waiting does not guarantee a lower price or create savings. No future income is assumed.','기다린다고 가격이 내려가거나 저축이 생기는 것은 아닙니다. 미래 수입은 가정하지 않습니다.')}</Text></Card>
          <Chips value={choice} onChange={setChoice} values={[{value:'considering',label:copy('Considering','검토 중')},{value:'later',label:copy('Wait for later','나중에 구매')},{value:'skip',label:copy('Pass for now','이번에는 보류')}]}/>
          <Text style={styles.note}>{copy('Saves a decision only. Your accounts, budget and goal allocations will not change. FX: fixed demo rate, not live.','결정만 저장합니다. 계좌·예산·목표 배정액은 바뀌지 않습니다. 환율은 고정 가상 환율입니다.')}</Text>
        </>:null}
        {error?<Text style={styles.error}>{error}</Text>:null}
        <PrimaryButton label={saving?'Saving...':copy('Save my decision','내 결정 저장')} onPress={()=>void save()} disabled={saving}/>
        <PrimaryButton secondary label={copy('Edit assumptions','가정 수정')} onPress={()=>{setDraft(null);setError('');}} disabled={saving}/>
      </ScrollView></SafeAreaView>
    </Modal>
    <Modal visible={linkId!==null} animationType="slide" onRequestClose={()=>!saving&&setLinkId(null)}>
      <SafeAreaView style={styles.safe}><ScrollView {...calmScroll} contentContainerStyle={styles.modal} keyboardShouldPersistTaps="handled">
        <Heading title={copy('Connect the actual expense','실제 지출 연결')} subtitle={selectedDecision?.title}/>
        <Field label={copy('Search expenses','지출 검색')} value={query} onChangeText={setQuery}/>
        <Text style={styles.note}>{copy('Only expenses in the same native currency appear. Check the date and title before linking.','같은 원래 통화의 지출만 표시합니다. 날짜와 이름을 확인한 뒤 연결하세요.')}</Text>
        {expenses.map(tx=><PrimaryButton key={tx.id} secondary disabled={saving} label={`${tx.title} · ${formatMoney(tx.amountMinor,tx.currency)} · ${tx.occurredOn}`} onPress={()=>void connect(tx.id)}/>)}
        {expenses.length===0?<Text>{copy('No matching expense. Add it in Activity first.','맞는 지출이 없습니다. 내역에서 거래를 먼저 추가하세요.')}</Text>:null}
        {selectedDecision?.transactionId?<PrimaryButton secondary label={copy('Remove link','연결 해제')} onPress={()=>void connect(null)} disabled={saving}/>:null}
        {error?<Text style={styles.error}>{error}</Text>:null}
        <PrimaryButton label={copy('Back','돌아가기')} onPress={()=>{setLinkId(null);setError('');}} disabled={saving}/>
      </ScrollView></SafeAreaView>
    </Modal>
  </Screen>;
}
const styles=StyleSheet.create({safe:{flex:1,backgroundColor:colors.background},modal:{padding:20,gap:16,paddingBottom:32},
  section:{fontSize:17,color:colors.ink,fontWeight:'700'},price:{fontSize:27,fontWeight:'800',color:colors.navy},note:{fontSize:12,lineHeight:19,color:colors.muted},
  error:{fontSize:13,lineHeight:20,color:colors.danger},eyebrow:{fontSize:10,fontWeight:'800',letterSpacing:1,color:colors.muted},replay:{padding:14,backgroundColor:'#E4F2EB',borderRadius:14,gap:8}});
