import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Card, Chips, PrimaryButton, Screen, SectionTitle } from '../src/components/UI';
import { CompanionScene, Swallow, backdropColors } from '../src/components/Companion';
import { useFinance } from '../src/context/FinanceContext';
import { birdStage } from '../src/domain/decisions';
import { goalOutfit, type Outfit } from '../src/domain/wardrobe';
import { colors } from '../src/theme';

export default function Companion(){
  const {goals,companion,editCompanion,preferences}=useFinance();const ko=preferences.locale==='ko';
  const params=useLocalSearchParams<{goalId?:string}>();
  const initialGoal=goals.find(g=>g.id===params.goalId)?.id??companion.goalId??goals[0]?.id??null;
  const [draft,setDraft]=useState({...companion,goalId:initialGoal});
  const [error,setError]=useState('');const [saving,setSaving]=useState(false);
  const goal=goals.find(g=>g.id===draft.goalId);const outfit=goalOutfit(draft,goal);
  const stage=birdStage(draft.style,goal?.allocatedMinor??0,goal?.targetMinor??1);
  const outfits:{value:Outfit;label:string;detail:string}[]=[
    {value:'everyday',label:ko?'일상':'Everyday',detail:ko?'가볍게, 나답게':'Simply you'},
    {value:'travel',label:ko?'여행':'Adventure',detail:ko?'다음 여행을 위해':'For the next trip'},
    {value:'home',label:ko?'나의 집':'Homebody',detail:ko?'나만의 공간':'A place of your own'},
    {value:'study',label:ko?'배움':'Scholar',detail:ko?'더 넓은 가능성':'Room to grow'},
  ];
  async function save(){if(saving)return;setSaving(true);setError('');try{await editCompanion(draft);router.back();}catch(e){setError(String(e));}finally{setSaving(false);}}
  return <Screen title={ko?'제비 옷장':'Your swallow’s wardrobe'}>
    <View style={styles.preview}><CompanionScene style={draft.style} allocated={goal?.allocatedMinor} target={goal?.targetMinor} outfit={outfit} backdrop={draft.backdrop} motion={draft.motion} size={204}/><Text style={styles.title}>{goal?.title??(ko?'나의 다음 목표':'Your next chapter')}</Text><Text style={styles.note}>{ko?'목표마다 다른 옷을 입혀 보세요.':'A different look for every goal.'}</Text></View>
    <SectionTitle label={ko?'어떤 목표를 꾸밀까요?':'Choose a goal'}/>
    <Chips value={draft.goalId??''} onChange={id=>setDraft({...draft,goalId:id})} values={goals.map(g=>({value:g.id,label:g.title}))}/>
    {goals.length===0?<Text style={styles.note}>{ko?'예산 탭에서 저축 목표를 먼저 만들어 주세요.':'Create a savings goal in Plan to save its outfit.'}</Text>:null}
    <SectionTitle label={ko?'목표에 맞는 스타일':'Dress for the destination'}/>
    <View style={styles.grid}>{outfits.map(o=><Pressable key={o.value} disabled={!goal} onPress={()=>goal&&setDraft({...draft,outfits:{...draft.outfits,[goal.id]:o.value}})} accessibilityRole="button" accessibilityLabel={o.label} accessibilityState={{selected:outfit===o.value,disabled:!goal}} style={[styles.outfit,outfit===o.value&&styles.selected]}><Swallow stage={stage} outfit={o.value} size={116}/><Text style={styles.outfitName}>{o.label}</Text><Text style={styles.small}>{o.detail}</Text></Pressable>)}</View>
    <Card><SectionTitle label={ko?'내 취향대로':'The little details'}/>
      <Text style={styles.note}>{ko?'배경 색상':'Backdrop'}</Text><View style={styles.swatches}>{(Object.keys(backdropColors) as (keyof typeof backdropColors)[]).map(b=><Pressable key={b} accessibilityRole="button" accessibilityLabel={b} accessibilityState={{selected:draft.backdrop===b}} onPress={()=>setDraft({...draft,backdrop:b})} style={[styles.swatch,{backgroundColor:backdropColors[b],borderColor:draft.backdrop===b?colors.navy:'transparent'}]}/>)}</View>
      <Text style={styles.note}>{ko?'제비 모습':'Swallow shape'}</Text><Chips value={draft.style} onChange={style=>setDraft({...draft,style})} values={[{value:'auto',label:ko?'목표에 따라':'Grow with goal'},{value:'young',label:ko?'아기':'Fledgling'},{value:'adult',label:ko?'어른':'Classic'},{value:'cozy',label:ko?'통통':'Cozy'}]}/>
      <View style={styles.switchRow}><View style={{flex:1,gap:4}}><Text style={styles.outfitName}>{ko?'작은 움직임':'A little movement'}</Text><Text style={styles.small}>{ko?'기기의 동작 줄이기 설정을 따라요.':'Respects your device’s Reduce Motion setting.'}</Text></View><Switch accessibilityLabel={ko?'제비 애니메이션':'Swallow animation'} value={draft.motion} onValueChange={motion=>setDraft({...draft,motion})} trackColor={{false:'#CBD1D8',true:'#789C8D'}}/></View>
    </Card>
    <Text style={styles.note}>{ko?'외형과 색상은 자유롭게 선택할 수 있어요. 저축 금액이나 지출에 영향을 주지 않습니다.':'Every look is yours to choose. Outfits never change your money or require you to spend.'}</Text>
    {error?<Text accessibilityRole="alert" style={{color:colors.danger}}>{error}</Text>:null}
    <PrimaryButton label={saving?(ko?'저장 중…':'Saving…'):(ko?'이 모습으로 저장':'Save this look')} onPress={()=>void save()} disabled={saving}/>
  </Screen>;
}
const styles=StyleSheet.create({preview:{alignItems:'center',paddingBottom:8,gap:6},title:{fontSize:22,fontWeight:'700',letterSpacing:-.4,color:colors.ink},note:{fontSize:13,lineHeight:20,color:colors.muted},grid:{flexDirection:'row',flexWrap:'wrap',gap:12},outfit:{width:'48%',flexGrow:1,alignItems:'center',backgroundColor:colors.white,borderWidth:1,borderColor:colors.border,borderRadius:18,padding:12,gap:5},selected:{borderColor:'#658B7A',backgroundColor:'#EDF3EF',borderWidth:2,padding:11},outfitName:{fontSize:14,fontWeight:'600',color:colors.ink},small:{fontSize:11,lineHeight:17,color:colors.muted,textAlign:'center'},swatches:{flexDirection:'row',gap:12},swatch:{height:48,width:48,borderRadius:24,borderWidth:2},switchRow:{flexDirection:'row',gap:10,alignItems:'center',paddingTop:8}});
