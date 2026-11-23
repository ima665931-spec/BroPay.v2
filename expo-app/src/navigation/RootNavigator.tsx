import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { COLORS } from '../constants/theme';
import type { InvestmentPlan, TransactionItem } from '../constants/mockData';
import { MainTabs } from './MainTabs';
import { SplashScreen } from '../screens/SplashScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { AuthScreen } from '../screens/AuthScreen';
import { PlanDetailScreen } from '../screens/PlanDetailScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { TransactionDetailScreen } from '../screens/TransactionDetailScreen';
import { StatusResultScreen } from '../screens/StatusResultScreen';

export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  Auth: undefined;
  MainTabs: undefined;
  PlanDetail: { plan: InvestmentPlan };
  Notifications: undefined;
  TransactionDetail: { transaction: TransactionItem };
  StatusResult: {
    success: boolean;
    title: string;
    subtitle: string;
    amount: number;
    referenceId: string;
    paymentMethod: string;
    errorReason?: string;
  };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const BroPayNavTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: COLORS.background,
    card: COLORS.card,
    text: COLORS.textPrimary,
    border: COLORS.border,
    primary: COLORS.primary,
  },
};

export const RootNavigator: React.FC = () => {
  return (
    <NavigationContainer theme={BroPayNavTheme}>
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerStyle: { backgroundColor: COLORS.background },
          headerTintColor: COLORS.textPrimary,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: COLORS.background },
        }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Onboarding" component={OnboardingScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Auth" component={AuthScreen} options={{ headerShown: false }} />
        <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
        <Stack.Screen
          name="PlanDetail"
          component={PlanDetailScreen}
          options={{ title: 'Plan Details' }}
        />
        <Stack.Screen
          name="Notifications"
          component={NotificationsScreen}
          options={{ title: 'Notifications' }}
        />
        <Stack.Screen
          name="TransactionDetail"
          component={TransactionDetailScreen}
          options={{ title: 'Transaction Receipt' }}
        />
        <Stack.Screen
          name="StatusResult"
          component={StatusResultScreen}
          options={{ headerShown: false }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};
