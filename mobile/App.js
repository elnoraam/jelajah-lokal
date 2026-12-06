import React from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SessionProvider, useSession } from './src/Session';
import { color } from './src/ui';
import Explore from './src/screens/Explore';
import { Destination, Story } from './src/screens/Destination';
import { Account, Login, Plans, VisitForm } from './src/screens/Account';

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();
const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, primary: color.green, background: color.bg, card: color.card, text: color.ink, border: color.line } };
const icons = { Explore: 'compass-outline', Plans: 'calendar-outline', Account: 'person-circle-outline' };

function HomeTabs() {
  return <Tabs.Navigator screenOptions={({ route }) => ({
    tabBarIcon: ({ color: tint, size }) => <Ionicons name={icons[route.name]} color={tint} size={size} />,
    tabBarInactiveTintColor: color.muted,
    headerTitleStyle: { fontWeight: '800' },
  })}>
    <Tabs.Screen name="Explore" component={Explore} options={{ title: 'Jelajah', headerTitle: 'JelajahLokal' }} />
    <Tabs.Screen name="Plans" component={Plans} options={{ title: 'Rencana' }} />
    <Tabs.Screen name="Account" component={Account} options={{ title: 'Akun' }} />
  </Tabs.Navigator>;
}

function Navigation() {
  const { ready } = useSession();
  if (!ready) return <View style={{ flex: 1, justifyContent: 'center', backgroundColor: color.bg }}><ActivityIndicator color={color.green} /></View>;
  return <NavigationContainer theme={theme}>
    <Stack.Navigator screenOptions={({ navigation }) => ({
      headerBackVisible: false,
      headerTitleStyle: { fontWeight: '800' },
      headerLeft: ({ canGoBack }) => canGoBack && <Pressable accessibilityRole="button" accessibilityLabel="Kembali"
        onPress={() => navigation.goBack()} hitSlop={8} style={{ padding: 5, marginRight: 8 }}>
        <Ionicons name="arrow-back" size={24} color={color.green} />
      </Pressable>,
    })}>
      <Stack.Screen name="Home" component={HomeTabs} options={{ headerShown: false }} />
      <Stack.Screen name="Destination" component={Destination} options={{ title: 'Detail destinasi' }} />
      <Stack.Screen name="Story" component={Story} options={{ title: 'Cerita budaya' }} />
      <Stack.Screen name="Login" component={Login} options={{ title: 'Masuk' }} />
      <Stack.Screen name="VisitForm" component={VisitForm} options={{ title: 'JelajahLokal' }} />
    </Stack.Navigator>
  </NavigationContainer>;
}

export default function App() {
  return <SafeAreaProvider>
    <SessionProvider><StatusBar style="dark" /><Navigation /></SessionProvider>
  </SafeAreaProvider>;
}
