import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { FinanceProvider } from '../src/context/FinanceContext';
import { initDatabase } from '../src/data/database';

export default function RootLayout(){
  return <SQLiteProvider databaseName="fleo-local.db" onInit={initDatabase}>
    <FinanceProvider>
      <StatusBar style="dark"/>
      <Stack screenOptions={{headerShown:false}}/>
    </FinanceProvider>
  </SQLiteProvider>;
}
