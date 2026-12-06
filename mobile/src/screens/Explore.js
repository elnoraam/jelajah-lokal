import React, { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ApiService } from '../ApiService';
import { useRemote } from '../useRemote';
import { Button, Card, Chip, Copy, Field, Notice, Page, Remote, Section, categories, color } from '../ui';

export default function Explore({ navigation }) {
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(null);
  const [hidden, setHidden] = useState(false);
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => { setQuery(input); setOffset(0); }, 350);
    return () => clearTimeout(timer);
  }, [input]);
  const load = useCallback(() => ApiService.search({ q: query, category, hidden, offset }), [query, category, hidden, offset]);
  const results = useRemote(load);

  return <Page>
    <View style={explore.hero}>
      <Image source={require('../../assets/hero.jpg')} accessible={false} resizeMode="cover"
        style={explore.heroImage} />
      <View style={explore.heroContent}>
        <Text style={explore.region}>BANDUNG RAYA &amp; JAWA BARAT</Text>
        <Text accessibilityRole="header" style={explore.title}>Jelajah Lokal</Text>
        <Text style={explore.intro}>Temukan wisata tersembunyi dan cerita di baliknya.</Text>
      </View>
    </View>
    <View style={explore.searchGroup}>
      <Field label="Cari destinasi" placeholder="Mis. Kampung Adat Cireundeu" autoCapitalize="none"
        returnKeyType="search" value={input} onChangeText={setInput} onSubmitEditing={() => { setQuery(input); setOffset(0); }} />
      <View style={explore.categories}>
        <Chip label="Semua" selected={!category} onPress={() => { setCategory(null); setOffset(0); }} />
        {Object.entries(categories).map(([value, [label]]) => <Chip key={value} label={label} selected={category === value}
          onPress={() => { setCategory(value); setOffset(0); }} />)}
      </View>
      <View style={{ alignSelf: 'flex-start' }}>
        <Chip label="Hanya wisata tersembunyi" selected={hidden} onPress={() => { setHidden(!hidden); setOffset(0); }} />
      </View>
    </View>
    <Section>Destinasi</Section>
    <Remote state={results}>{(items, meta) => <>
      {meta?.source === 'mock' && <Notice>Data simulasi dari backend JelajahLokal.</Notice>}
      {items.length === 0 && <Card><Copy>Belum ada destinasi yang cocok dengan pencarian ini.</Copy></Card>}
      {items.map((item) => {
        const [label, icon, tint] = categories[item.category] || ['Destinasi', 'location-outline', color.soft];
        return <Pressable key={item.id} accessibilityRole="button" onPress={() => navigation.navigate('Destination', { id: item.id })}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 52, height: 52, borderRadius: 15, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={icon} size={25} color={color.green} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ color: color.green, fontSize: 12, fontWeight: '700' }}>{label}{item.hidden_gem ? '  ·  Wisata tersembunyi' : ''}</Text>
              <Text style={{ color: color.ink, fontSize: 17, fontWeight: '800' }}>{item.name}</Text>
              <Copy>{item.review_count ? `★ ${Number(item.rating_avg).toFixed(1)} · ${item.review_count} ulasan` : 'Belum ada ulasan'}</Copy>
            </View>
            <Ionicons name="chevron-forward" size={18} color={color.muted} />
          </Card>
        </Pressable>;
      })}
      {offset > 0 && <Button secondary label="Halaman sebelumnya" onPress={() => setOffset(offset - 20)} />}
      {offset + items.length < (meta?.total ?? 0) && <Button secondary label="Halaman berikutnya" onPress={() => setOffset(offset + 20)} />}
    </>}</Remote>
  </Page>;
}

const explore = StyleSheet.create({
  hero: { alignSelf: 'stretch', borderRadius: 20, overflow: 'hidden', backgroundColor: color.green },
  heroImage: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  heroContent: { minHeight: 178, justifyContent: 'center', paddingVertical: 24, paddingHorizontal: 19 },
  region: { color: '#F7D8A7', fontSize: 11, fontWeight: '700', letterSpacing: 0.85 },
  title: { color: '#FFFFFF', fontSize: 31, lineHeight: 37, fontWeight: '800', marginTop: 5 },
  intro: { color: '#F0F5E8', fontSize: 15, lineHeight: 21, marginTop: 6, maxWidth: 230 },
  searchGroup: { gap: 10 },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
});
