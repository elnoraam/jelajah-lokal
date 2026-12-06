import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const Context = createContext(null);
const key = 'jelajahlokal.session';

export function SessionProvider({ children }) {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(Platform.OS === 'web');

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let active = true;
    SecureStore.getItemAsync(key).then((raw) => {
      const saved = raw ? JSON.parse(raw) : null;
      if (active && saved?.expiresAt > Date.now()) setSession(saved);
    }).catch(() => {}).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  async function signIn({ user, access_token, expires_in }) {
    const next = { user, token: access_token, expiresAt: Date.now() + expires_in * 1000 };
    if (Platform.OS !== 'web') await SecureStore.setItemAsync(key, JSON.stringify(next));
    setSession(next);
  }

  async function signOut() {
    if (Platform.OS !== 'web') await SecureStore.deleteItemAsync(key);
    setSession(null);
  }

  return <Context.Provider value={{ session, ready, signIn, signOut }}>{children}</Context.Provider>;
}

export const useSession = () => useContext(Context);
