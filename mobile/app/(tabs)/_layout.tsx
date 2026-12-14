import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFinance } from '../../src/context/FinanceContext';
import { t } from '../../src/i18n';
import { colors } from '../../src/theme';

export default function TabLayout(){
  const {preferences}=useFinance();
  const insets=useSafeAreaInsets();
  const tabs=[
    {name:'index', title:t('home',preferences.locale), icon:'home-outline' as const,active:'home' as const},
    {name:'activity',title:t('activity',preferences.locale),icon:'receipt-outline' as const,active:'receipt' as const},
    {name:'plan',title:t('plan',preferences.locale),icon:'flag-outline' as const,active:'flag' as const},
    {name:'assets',title:t('assets',preferences.locale),icon:'wallet-outline' as const,active:'wallet' as const},
  ];
  return <Tabs screenOptions={{headerShown:false,tabBarActiveTintColor:colors.navy,tabBarInactiveTintColor:colors.muted,tabBarStyle:{height:65+insets.bottom,paddingTop:8,paddingBottom:9+insets.bottom},tabBarLabelStyle:{fontSize:11,fontWeight:'700'}}}>
    {tabs.map(tab=><Tabs.Screen key={tab.name} name={tab.name} options={{title:tab.title,tabBarIcon:({color,size,focused})=><Ionicons name={focused?tab.active:tab.icon} color={color} size={size}/>}}/>)}
  </Tabs>;
}
