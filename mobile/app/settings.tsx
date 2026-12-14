import { useState } from 'react';
import { Text } from 'react-native';
import { Screen, Card, Chips, Body, DemoNotice } from '../src/components/UI';
import { useFinance } from '../src/context/FinanceContext';
import { colors } from '../src/theme';
import type { Currency, Locale } from '../src/domain/models';
import { t } from '../src/i18n';

export default function Settings(){
  const {preferences,editPreferences}=useFinance();
  const [notice,setNotice]=useState('');
  async function change(next:{locale:Locale;displayCurrency:Currency}){try{await editPreferences(next);}catch(e){setNotice(String(e));}}
  return <Screen title={t('settings',preferences.locale)}>
    <DemoNotice/>
    <Card><Body>{t('language',preferences.locale)}</Body>
      <Chips value={preferences.locale} onChange={v=>void change({...preferences,locale:v})} values={[{value:'en',label:'English'},{value:'ko',label:'한국어'}]}/>
    </Card>
    <Card><Body>{t('displayCurrency',preferences.locale)}</Body>
      <Chips value={preferences.displayCurrency} onChange={v=>void change({...preferences,displayCurrency:v})} values={[{value:'USD',label:'USD'},{value:'KRW',label:'KRW'}]}/>
      <Text style={{fontSize:12,color:colors.muted}}>{t('fxNote',preferences.locale)}</Text>
    </Card>
    <Card><Body>Bank connections</Body><Text style={{color:colors.muted}}>{t('connectionLater',preferences.locale)}</Text></Card>
    {notice?<Text style={{color:colors.danger}}>{notice}</Text>:null}
  </Screen>;
}
