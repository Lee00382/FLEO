import { useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, AppState, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { birdStage, type BirdStyle } from '../domain/decisions';
import { goalOutfit, type Backdrop, type Outfit } from '../domain/wardrobe';
import { useFinance } from '../context/FinanceContext';
import { formatMoney, nestProgress } from '../domain/money';
import { colors, percentWidth } from '../theme';

export const backdropColors:Record<Backdrop,string>={mint:'#E4EFE9',sand:'#F4EADB',lavender:'#ECE8F5'};
export function Swallow({stage,size=170,outfit='everyday'}:{stage:'young'|'adult'|'cozy';size?:number;outfit?:Outfit}){
  const row={young:0,adult:1,cozy:2}[stage];const column={everyday:0,travel:1,home:2,study:3}[outfit];
  return <View style={{width:size,height:size,overflow:'hidden'}} accessible accessibilityLabel={`${stage} swallow, ${outfit} outfit`}>
    {outfit==='everyday'?<Image source={require('../../assets/images/swallow-styles.png')} style={{width:size*3,height:size,position:'absolute',left:-row*size}} resizeMode="stretch"/>:<Image source={require('../../assets/images/swallow-wardrobe.png')} style={{width:size*4,height:size*3,position:'absolute',left:-column*size,top:-row*size}} resizeMode="stretch"/>}
  </View>;
}
export function CompanionScene({style='auto',allocated=0,target=1,outfit='everyday',backdrop='mint',motion=true,size=190}:{style?:BirdStyle;allocated?:number;target?:number;outfit?:Outfit;backdrop?:Backdrop;motion?:boolean;size?:number}){
  const stage=birdStage(style,allocated,target);
  const [float]=useState(()=>new Animated.Value(0));
  const [reduceMotion,setReduceMotion]=useState(true);const [active,setActive]=useState(AppState.currentState==='active');const [focused,setFocused]=useState(false);
  useFocusEffect(useCallback(()=>{setFocused(true);return ()=>setFocused(false);},[]));
  useEffect(()=>{
    let live=true;void AccessibilityInfo.isReduceMotionEnabled().then(v=>{if(live)setReduceMotion(v);}).catch(()=>{});
    const reduced=AccessibilityInfo.addEventListener('reduceMotionChanged',setReduceMotion);
    const state=AppState.addEventListener('change',v=>setActive(v==='active'));
    return ()=>{live=false;reduced.remove();state.remove();};
  },[]);
  useEffect(()=>{
    if(!motion||reduceMotion||!active||!focused){float.setValue(0);return;}
    const duration=outfit==='travel'?1800:outfit==='study'?2400:2800;
    const animation=Animated.loop(Animated.sequence([
      Animated.timing(float,{toValue:1,duration,easing:Easing.inOut(Easing.sin),useNativeDriver:true,isInteraction:false}),
      Animated.timing(float,{toValue:0,duration,easing:Easing.inOut(Easing.sin),useNativeDriver:true,isInteraction:false}),
    ]));animation.start();return ()=>animation.stop();
  },[float,motion,reduceMotion,active,focused,outfit]);
  return <View style={{height:size,width:size,alignItems:'center',justifyContent:'center'}}>
    <View style={{position:'absolute',width:size*.84,height:size*.84,borderRadius:size,backgroundColor:backdropColors[backdrop]}}/>
    <Animated.View style={{transform:[{translateY:float.interpolate({inputRange:[0,1],outputRange:[0,outfit==='travel'?-5:-2]})},{translateX:float.interpolate({inputRange:[0,1],outputRange:[0,outfit==='travel'?3:0]})},{rotate:float.interpolate({inputRange:[0,1],outputRange:['0deg',outfit==='study'?'2deg':outfit==='travel'?'-2deg':'0deg']})}]}}><Swallow stage={stage} size={size} outfit={outfit}/></Animated.View>
  </View>;
}
export function CompanionCard(){
  const {goals,companion,preferences}=useFinance();const ko=preferences.locale==='ko';
  const goal=goals.find(g=>g.id===companion.goalId)??goals[0];const progress=goal?nestProgress(goal).percent:0;
  return <Pressable onPress={()=>router.push('/companion')} accessibilityRole="button" accessibilityLabel={ko?'목표와 제비 꾸미기':'Customize your goal companion'} style={({pressed})=>[styles.card,{opacity:pressed?.85:1}]}>
    <View style={{flex:1,gap:9}}><Text style={styles.eyebrow}>{ko?'이 목표를 향해':'SAVING FOR'}</Text><Text numberOfLines={2} style={styles.title}>{goal?.title??(ko?'다음 목표':'Your next chapter')}</Text>
      <Text style={styles.amount}>{goal?formatMoney(goal.allocatedMinor,goal.currency):'—'} <Text style={styles.note}>{goal?`/ ${formatMoney(goal.targetMinor,goal.currency)}`:''}</Text></Text>
      <View style={styles.track}><View style={{height:4,width:percentWidth(progress),backgroundColor:colors.success,borderRadius:2}}/></View>
      <View style={{flexDirection:'row',alignItems:'center',gap:5}}><Text style={styles.note}>{ko?'제비 꾸미기':'Make it yours'}</Text><Ionicons name="arrow-forward" size={13} color={colors.muted}/></View>
    </View>
    <CompanionScene style={companion.style} allocated={goal?.allocatedMinor} target={goal?.targetMinor} outfit={goalOutfit(companion,goal)} backdrop={companion.backdrop} motion={companion.motion} size={122}/>
  </Pressable>;
}
const styles=StyleSheet.create({card:{padding:18,paddingRight:8,borderRadius:20,backgroundColor:colors.white,borderWidth:1,borderColor:colors.border,flexDirection:'row',alignItems:'center',gap:8,flexShrink:0},eyebrow:{fontSize:10,fontWeight:'700',letterSpacing:1.3,color:colors.success},title:{fontSize:18,fontWeight:'700',letterSpacing:-.3,color:colors.ink},amount:{fontSize:14,fontWeight:'600',color:colors.ink},note:{fontSize:11,fontWeight:'400',color:colors.muted},track:{height:4,backgroundColor:'#E3E9E5',borderRadius:2,overflow:'hidden'}});
