import React from 'react';
import { Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type KeyboardTypeOptions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors } from '../theme';
import { useFinance } from '../context/FinanceContext';

export const calmScroll = {overScrollMode:'never' as const,bounces:false,alwaysBounceVertical:false,showsVerticalScrollIndicator:false,keyboardShouldPersistTaps:'handled' as const,keyboardDismissMode:'on-drag' as const};
export function Toolbar({title,onClose,close=false,disabled=false}:{title:string;onClose:()=>void;close?:boolean;disabled?:boolean}){
  return <View style={styles.toolbar}><Pressable onPress={onClose} disabled={disabled} accessibilityRole="button" accessibilityLabel={close?'Close':'Back'} style={styles.iconButton}><Ionicons name={close?'close':'chevron-back'} size={23} color={colors.ink}/></Pressable><Text numberOfLines={1} style={styles.toolbarTitle}>{title}</Text><View style={styles.iconButton}/></View>;
}
export function Screen({children,title}:{children:React.ReactNode;title?:string}){
  return <SafeAreaView style={styles.safe} edges={['top']}>
    {title?<Toolbar title={title} onClose={()=>router.canGoBack()?router.back():router.replace('/')}/>:null}
    <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':'height'}><ScrollView {...calmScroll} contentContainerStyle={styles.screen}>{children}</ScrollView></KeyboardAvoidingView>
  </SafeAreaView>;
}
export function FormSheet({visible,title,onClose,busy=false,children}:{visible:boolean;title:string;onClose:()=>void;busy?:boolean;children:React.ReactNode}){
  return <Modal visible={visible} onRequestClose={()=>!busy&&onClose()} animationType="slide" presentationStyle="pageSheet"><SafeAreaView style={styles.safe}><Toolbar title={title} onClose={onClose} close disabled={busy}/><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':'height'}><ScrollView {...calmScroll} contentContainerStyle={styles.sheet}>{children}</ScrollView></KeyboardAvoidingView></SafeAreaView></Modal>;
}
export function Heading({title,subtitle,right}:{title:string;subtitle?:string;right?:React.ReactNode}){return <View style={styles.heading}><View style={{flex:1,gap:5}}><Text style={styles.headline}>{title}</Text>{subtitle?<Text style={styles.muted}>{subtitle}</Text>:null}</View>{right}</View>;}
export function BrandHeader(){return <View style={styles.brand}><View style={styles.brandLeft}><Image source={require('../../assets/images/icon-dev.png')} style={styles.brandIcon}/><Text style={styles.brandName}>fleo</Text></View><Pressable onPress={()=>router.push('/settings')} accessibilityRole="button" accessibilityLabel="Settings" style={styles.iconButton}><Ionicons name="settings-outline" size={21} color={colors.ink}/></Pressable></View>;}
export function Card({children,dark=false}:{children:React.ReactNode;dark?:boolean}){return <View style={[styles.card,dark&&styles.dark]}>{children}</View>;}
export function SmallLabel({children}:{children:React.ReactNode}){return <Text style={styles.label}>{children}</Text>;}
export function Body({children,muted=false}:{children:React.ReactNode;muted?:boolean}){return <Text style={[styles.body,muted&&styles.muted]}>{children}</Text>;}
export function PrimaryButton({label,onPress,secondary=false,disabled=false}:{label:string;onPress:()=>void;secondary?:boolean;disabled?:boolean}){
  return <Pressable disabled={disabled} onPress={onPress} style={({pressed})=>[styles.button,secondary&&styles.buttonSecondary,{opacity:disabled?0.45:pressed?0.78:1}]} accessibilityRole="button" accessibilityState={{disabled}}><Text style={[styles.buttonText,secondary&&styles.buttonSecondaryText]}>{label}</Text></Pressable>;
}
export function Field({label,value,onChangeText,placeholder,keyboardType='default'}:{label:string;value:string;onChangeText:(v:string)=>void;placeholder?:string;keyboardType?:KeyboardTypeOptions}){
  return <View style={{gap:8}}><Text style={styles.label}>{label}</Text><TextInput accessibilityLabel={label} style={styles.input} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#89919D" keyboardType={keyboardType} autoCapitalize="none" returnKeyType="done"/></View>;
}
export function Chips<T extends string>({values,value,onChange}:{values:{label:string;value:T}[];value:T;onChange:(x:T)=>void}){
  return <View style={styles.chips}>{values.map(v=><Pressable key={v.value} onPress={()=>onChange(v.value)} style={({pressed})=>[styles.chip,value===v.value&&styles.chipActive,{opacity:pressed?0.75:1}]} accessibilityRole="button" accessibilityState={{selected:value===v.value}}><Text style={[styles.chipText,value===v.value&&{color:colors.navy,fontWeight:'700'}]}>{v.label}</Text></Pressable>)}</View>;
}
export function SectionTitle({label,action}:{label:string;action?:React.ReactNode}){return <View style={styles.sectionTitle}><Text style={styles.sectionText}>{label}</Text>{action}</View>;}
export function DemoNotice(){const {preferences}=useFinance();return <View style={styles.demoNotice}><View style={styles.dot}/><Text style={styles.demoText}>{preferences.locale==='ko'?'데모 모드 · 은행 연결 없음':'Demo mode · No bank connected'}</Text></View>;}
export function tinyName(id:string){return id.length>12?id.slice(0,12)+'…':id;}
const styles=StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.background},screen:{paddingHorizontal:20,paddingTop:4,paddingBottom:36,gap:20},sheet:{padding:20,paddingBottom:40,gap:20},
  toolbar:{height:56,paddingHorizontal:12,flexDirection:'row',alignItems:'center',borderBottomColor:colors.border,borderBottomWidth:StyleSheet.hairlineWidth,marginBottom:12},toolbarTitle:{flex:1,textAlign:'center',fontSize:17,fontWeight:'600',color:colors.ink},iconButton:{width:44,height:44,alignItems:'center',justifyContent:'center'},
  brand:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',height:46},brandLeft:{flexDirection:'row',alignItems:'center',gap:9},brandIcon:{width:28,height:28,borderRadius:8},brandName:{fontSize:26,fontWeight:'800',color:colors.navy,letterSpacing:-1},
  heading:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:12},headline:{fontSize:27,fontWeight:'700',letterSpacing:-.7,color:colors.ink},muted:{fontSize:13,color:colors.muted,lineHeight:20},body:{fontSize:15,color:colors.ink,lineHeight:22},
  card:{padding:20,backgroundColor:colors.white,borderWidth:1,borderColor:colors.border,borderRadius:20,gap:14,flexShrink:0},dark:{backgroundColor:colors.navy,borderColor:colors.navy},label:{color:colors.muted,fontSize:13,fontWeight:'500'},
  button:{paddingHorizontal:18,paddingVertical:14,minHeight:48,backgroundColor:colors.navy,alignItems:'center',justifyContent:'center',borderRadius:14},buttonSecondary:{backgroundColor:'#F1F3F6',borderWidth:1,borderColor:colors.border},buttonText:{color:colors.white,fontWeight:'600',fontSize:14},buttonSecondaryText:{color:colors.navy},
  input:{borderColor:'#D9DEE6',borderWidth:1,borderRadius:12,paddingHorizontal:14,paddingVertical:13,minHeight:48,color:colors.ink,backgroundColor:colors.white,fontSize:16},
  chips:{flexDirection:'row',flexWrap:'wrap',gap:8},chip:{borderWidth:1,borderColor:colors.border,borderRadius:12,paddingVertical:11,paddingHorizontal:13,minHeight:44,justifyContent:'center',backgroundColor:colors.white},chipActive:{backgroundColor:'#E8F0EB',borderColor:'#789C8D'},chipText:{fontSize:13,color:colors.muted},
  sectionTitle:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:10},sectionText:{fontSize:17,fontWeight:'700',letterSpacing:-.2,color:colors.ink},demoNotice:{flexDirection:'row',alignItems:'center',gap:6,alignSelf:'flex-start'},dot:{width:6,height:6,borderRadius:3,backgroundColor:colors.muted},demoText:{fontSize:11,color:colors.muted},
});
