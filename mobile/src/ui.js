import React from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export const color = {
  bg: '#F9F7EF', card: '#FFFDF8', ink: '#142E26', green: '#174636', soft: '#E5EDE0',
  muted: '#526559', line: '#DBE0D6', ochre: '#F5E5C9', rust: '#793D29',
};

export const categories = {
  nature: ['Alam', 'leaf-outline', '#DDE9D9'],
  culture_history: ['Budaya & sejarah', 'library-outline', '#F2E1C5'],
  local_culinary: ['Kuliner lokal', 'restaurant-outline', '#F3DFD4'],
  tourism_village: ['Desa wisata', 'home-outline', '#DDE9D9'],
  craft: ['Kerajinan', 'color-palette-outline', '#F2E1C5'],
};

export function Page({ children }) {
  return <ScrollView style={{ backgroundColor: color.bg }} keyboardShouldPersistTaps="handled"
    contentContainerStyle={styles.page}>{children}</ScrollView>;
}

export function Heading({ children }) {
  return <Text accessibilityRole="header" style={styles.heading}>{children}</Text>;
}

export function Section({ children }) {
  return <Text accessibilityRole="header" style={styles.section}>{children}</Text>;
}

export function Copy({ children, style }) {
  return <Text style={[styles.copy, style]}>{children}</Text>;
}

export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Button({ label, onPress, icon, secondary = false, disabled = false, busy = false }) {
  const foreground = secondary ? color.green : '#FFFFFF';
  return <Pressable accessibilityRole="button" accessibilityLabel={label}
    accessibilityState={{ disabled: disabled || busy, busy }} disabled={disabled || busy} onPress={onPress}
    style={({ pressed }) => [styles.button, secondary && styles.secondary, (pressed || disabled || busy) && { opacity: 0.65 }]}>
    {busy ? <ActivityIndicator color={foreground} /> : icon && <Ionicons name={icon} size={19} color={foreground} />}
    <Text style={[styles.buttonText, { color: foreground }]}>{label}</Text>
  </Pressable>;
}

export function Chip({ label, selected, onPress }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
    style={[styles.chip, selected && { backgroundColor: color.green, borderColor: color.green }]}>
    <Text style={{ color: selected ? 'white' : color.ink, fontWeight: '600' }}>{label}</Text>
  </Pressable>;
}

export function Field({ label, multiline, ...props }) {
  return <View style={{ gap: 7 }}>
    <Text style={styles.label}>{label}</Text>
    <TextInput accessibilityLabel={label} placeholderTextColor={color.muted}
      style={[styles.input, multiline && { minHeight: 104, textAlignVertical: 'top' }]}
      multiline={multiline} {...props} />
  </View>;
}

export function Notice({ children, error = false }) {
  return <View style={[styles.notice, error && { backgroundColor: '#F4E1D9' }]}>
    <Ionicons name={error ? 'alert-circle-outline' : 'information-circle-outline'} size={19}
      color={error ? color.rust : color.green} />
    <Text accessibilityLiveRegion="polite" style={[styles.copy, { flex: 1, color: error ? color.rust : color.green }]}>{children}</Text>
  </View>;
}

export function Remote({ state, children, loadingLabel = 'Memuat data…' }) {
  if (state.loading) return <View style={styles.loading}>
    <ActivityIndicator color={color.green} /><Copy>{loadingLabel}</Copy>
  </View>;
  if (state.error) return <View style={{ gap: 8 }}>
    <Notice error>{state.error}</Notice>
    <Button label="Coba lagi" secondary onPress={state.reload} />
  </View>;
  if (!state.response) return null;
  return children(state.response.data, state.response.meta);
}

export const styles = StyleSheet.create({
  page: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 22, paddingBottom: 36, gap: 16 },
  heading: { color: color.ink, fontSize: 31, fontWeight: '800', letterSpacing: -1 },
  section: { color: color.ink, fontSize: 20, fontWeight: '800' },
  copy: { color: color.muted, fontSize: 15, lineHeight: 23 },
  label: { color: color.ink, fontSize: 15, fontWeight: '700' },
  card: { padding: 16, gap: 8, backgroundColor: color.card, borderColor: color.line, borderWidth: 1, borderRadius: 18 },
  button: { backgroundColor: color.green, borderRadius: 13, minHeight: 48, paddingVertical: 10, paddingHorizontal: 14, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  secondary: { backgroundColor: color.soft },
  buttonText: { fontSize: 15, fontWeight: '700' },
  chip: { backgroundColor: color.card, borderColor: color.line, borderWidth: 1, paddingVertical: 10, paddingHorizontal: 13, borderRadius: 22 },
  input: { paddingHorizontal: 13, paddingVertical: 11, minHeight: 48, borderRadius: 12, backgroundColor: color.card, borderWidth: 1, borderColor: color.line, color: color.ink, fontSize: 16 },
  notice: { flexDirection: 'row', gap: 9, alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: color.soft },
  loading: { minHeight: 64, flexDirection: 'row', gap: 10, alignItems: 'center' },
});
