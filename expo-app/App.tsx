import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from './src/navigation/RootNavigator';
import { WalletProvider } from './src/services/walletStore';

export default function App() {
  return (
    <SafeAreaProvider>
      <WalletProvider>
        <StatusBar style="light" backgroundColor="#0A0A0A" />
        <RootNavigator />
      </WalletProvider>
    </SafeAreaProvider>
  );
}
