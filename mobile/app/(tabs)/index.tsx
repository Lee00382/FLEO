import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BrandHeader, Card, DemoNotice, Heading, Screen, SectionTitle } from '../../src/components/UI';
import { useFinance } from '../../src/context/FinanceContext';
import { convertDemoCurrency, formatMoney, localDateKey, monthIncomeMinor, monthSpendingMinor, netWorthMinor } from '../../src/domain/money';
import { colors, percentWidth } from '../../src/theme';
import { CompanionCard } from '../../src/components/Companion';
import { t } from '../../src/i18n';

export default function Home(){
  const {accounts,transactions,preferences,budgetUsdMinor}=useFinance();
  const {displayCurrency:currency,locale}=preferences;const ko=locale==='ko';
  const money=(n:number)=>formatMoney(n,currency,ko?'ko-KR':'en-US');
  const month=localDateKey().slice(0,7);
  const spent=monthSpendingMinor(transactions,month,currency);
  const income=monthIncomeMinor(transactions,month,currency);
  const budget=convertDemoCurrency(budgetUsdMinor,'USD',currency);
  const remaining=budget-spent;
  const monthName=new Date().toLocaleDateString(ko?'ko-KR':'en-US',{month:'long',year:'numeric'});
  return <Screen>
    <BrandHeader/>
    <Heading title={ko?'나의 돈, 한눈에':'Your money, in view.'} subtitle={monthName}/>
    <View style={styles.budget}>
      <View style={styles.between}><Text style={styles.lightLabel}>{ko?'이번 달 남은 예산':'LEFT IN THIS MONTH’S BUDGET'}</Text><Ionicons name="pie-chart-outline" size={20} color="#BCCEC6"/></View>
      <Text style={styles.hero}>{money(remaining)}</Text>
      <Text style={styles.lightNote}>{remaining<0?(ko?'설정한 예산을 초과했어요.':'Above your planned budget.'):(ko?'설정한 예산에서 기록한 지출을 뺀 금액':'Your planned budget minus recorded spending')}</Text>
      <View style={styles.track}><View style={[styles.fill,{width:percentWidth(budget>0?spent/budget*100:0),backgroundColor:remaining<0?'#F2A17F':'#A7DCCB'}]}/></View>
      <View style={styles.between}><Text style={styles.lightNote}>{money(spent)} {ko?'사용':'spent'}</Text><Text style={styles.lightNote}>{money(budget)} {ko?'예산':'budget'}</Text></View>
      <View style={styles.totals}><View style={{flex:1,gap:6}}><Text style={styles.lightNote}>{ko?'이번 달 수입':'Income this month'}</Text><Text style={styles.total}>{money(income)}</Text></View><View style={styles.totalDivider}/><View style={{flex:1,gap:6}}><Text style={styles.lightNote}>{ko?'이번 달 지출':'Spending this month'}</Text><Text style={styles.total}>{money(spent)}</Text></View></View>
    </View>
    <View style={styles.actions}>
      <Action icon="add" label={ko?'지출 기록':'Add expense'} onPress={()=>router.push({pathname:'/activity',params:{create:'expense',request:String(Date.now())}})} primary/>
      <Action icon="options-outline" label={ko?'예산 계획':'Plan budget'} onPress={()=>router.push('/plan')}/>
      <Action icon="bag-handle-outline" label={ko?'구매 비교':'Before you buy'} onPress={()=>router.push('/decide')}/>
    </View>
    <CompanionCard/>
    <Card><SectionTitle label={ko?'최근 거래':'Recent activity'} action={<Pressable onPress={()=>router.push('/activity')} accessibilityRole="button" style={styles.textButton}><Text style={styles.link}>{ko?'전체 보기':'See all'}</Text></Pressable>}/>
      {transactions.slice(0,4).map(tx=><View key={tx.id} style={styles.row}><View style={styles.txIcon}><Ionicons name={tx.kind==='transfer'?'swap-horizontal':tx.kind==='income'?'arrow-down':'receipt-outline'} size={19} color={colors.navy}/></View><View style={{flex:1,gap:3}}><Text numberOfLines={1} style={styles.rowTitle}>{tx.title}</Text><Text style={styles.note}>{tx.category} · {tx.occurredOn.slice(5)}</Text></View><Text style={[styles.rowTitle,(tx.kind==='income'||tx.kind==='refund')&&{color:colors.success}]}>{tx.kind==='transfer'?'↔ ':tx.kind==='expense'?'−':'+'}{formatMoney(tx.amountMinor,tx.currency)}</Text></View>)}
      {transactions.length===0?<Text style={styles.note}>{ko?'첫 거래를 기록해 보세요.':'Start with your first transaction.'}</Text>:null}
    </Card>
    <Pressable style={styles.wealth} onPress={()=>router.push('/assets')} accessibilityRole="button"><View style={{gap:5}}><Text style={styles.note}>{ko?'전체 순자산':'Total net worth'}</Text><Text style={styles.wealthValue}>{money(netWorthMinor(accounts,transactions,currency))}</Text></View><Ionicons name="chevron-forward" size={19} color={colors.muted}/></Pressable>
    <DemoNotice/><Text style={styles.note}>{t('fxNote',locale)}</Text>
  </Screen>;
}
function Action({icon,label,onPress,primary=false}:{icon:React.ComponentProps<typeof Ionicons>['name'];label:string;onPress:()=>void;primary?:boolean}){
  return <Pressable onPress={onPress} accessibilityRole="button" style={({pressed})=>[styles.action,{opacity:pressed?.7:1}]}><View style={[styles.actionIcon,primary&&{backgroundColor:colors.navy}]}><Ionicons name={icon} size={23} color={primary?colors.white:colors.navy}/></View><Text style={styles.actionText}>{label}</Text></Pressable>;
}
const styles=StyleSheet.create({
  budget:{backgroundColor:colors.navy,borderRadius:24,padding:23,gap:12},between:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12},lightLabel:{fontSize:10,fontWeight:'700',letterSpacing:1,color:'#DAE4E1'},hero:{fontSize:38,fontWeight:'700',letterSpacing:-1.5,color:colors.white,fontVariant:['tabular-nums']},lightNote:{fontSize:11,lineHeight:16,color:'#CDD7E4'},track:{height:6,backgroundColor:'#485875',borderRadius:3,overflow:'hidden',marginTop:4},fill:{height:6,borderRadius:3},totals:{flexDirection:'row',gap:19,borderTopWidth:1,borderTopColor:'#485875',paddingTop:16,marginTop:4},totalDivider:{width:1,backgroundColor:'#485875'},total:{fontSize:18,fontWeight:'600',color:colors.white,fontVariant:['tabular-nums']},
  actions:{flexDirection:'row',gap:10,marginVertical:2},action:{flex:1,alignItems:'center',gap:9,minHeight:76},actionIcon:{width:48,height:48,borderRadius:16,backgroundColor:'#E9EDEB',alignItems:'center',justifyContent:'center'},actionText:{fontSize:11,fontWeight:'600',color:colors.ink,textAlign:'center'},
  row:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:8},txIcon:{width:36,height:36,borderRadius:12,backgroundColor:'#F0F3F6',alignItems:'center',justifyContent:'center'},rowTitle:{fontSize:14,fontWeight:'600',color:colors.ink},note:{fontSize:11,lineHeight:17,color:colors.muted},textButton:{minHeight:36,justifyContent:'center',paddingLeft:8},link:{fontSize:12,color:colors.success,fontWeight:'600'},wealth:{paddingHorizontal:4,paddingVertical:12,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},wealthValue:{fontSize:22,fontWeight:'700',color:colors.ink},
});
