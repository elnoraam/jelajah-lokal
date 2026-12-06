import React, { useCallback, useRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import { ApiService } from '../ApiService';
import { useRemote } from '../useRemote';
import { useSession } from '../Session';
import { Button, Card, Copy, Heading, Notice, Page, Remote, Section, categories, color } from '../ui';

const riskLabel = { safe: 'Normal', caution: 'Waspada', danger: 'Berisiko' };
const dateTime = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });
const formatTime = (value) => value && !Number.isNaN(Date.parse(value)) ? dateTime.format(new Date(value)) + ' WIB' : null;

function Conditions({ id }) {
  const refresh = useRef(false);
  const load = useCallback(() => ApiService.conditions(id, refresh.current), [id]);
  const state = useRemote(load);
  const reload = () => { refresh.current = true; state.reload(); };

  return <Card>
    <Section>Cuaca & kondisi wilayah</Section>
    <Remote state={{ ...state, reload }}>{({ weather, risk }, meta) => <>
      {meta?.source === 'mock' && <Notice>Simulasi dari layanan JelajahLokal.</Notice>}
      {meta?.stale && <Notice>Menampilkan kondisi terakhir yang tersimpan.</Notice>}
      <Copy>{weather?.description || weather?.message || 'Informasi cuaca belum tersedia.'}
        {weather?.temperature_c != null ? ` · ${weather.temperature_c} °C` : ''}</Copy>
      {weather?.source && <Copy>Sumber cuaca: {weather.source === 'kotasiaga' ? 'KotaSiaga' : 'Open-Meteo'}</Copy>}
      <Copy>Risiko: {riskLabel[risk?.risk_level] || 'Belum diketahui'}</Copy>
      {risk?.message && <Copy>{risk.message}</Copy>}
      {risk?.source === 'kotasiaga' && <Copy>Sumber risiko: KotaSiaga</Copy>}
      <Button label="Perbarui kondisi" onPress={reload} secondary />
    </>}</Remote>
  </Card>;
}

function DonationEvents({ id }) {
  const refresh = useRef(false);
  const load = useCallback(() => ApiService.nearby(id, refresh.current), [id]);
  const state = useRemote(load);
  const reload = () => { refresh.current = true; state.reload(); };

  return <Card>
    <Section>Donor darah di sekitar</Section>
    <Copy>Kegiatan dalam radius 3 km · DonorKita</Copy>
    <Remote state={{ ...state, reload }}>{(events, meta) => <>
      {meta?.source === 'mock' && <Notice>Jadwal ini berasal dari data simulasi.</Notice>}
      {meta?.stale && <Notice>DonorKita belum merespons. Jadwal terakhir ditampilkan.</Notice>}
      {events === null && <Copy>Layanan integrasi DonorKita belum dikonfigurasi.</Copy>}
      {events?.length === 0 && <Copy>Belum ada jadwal donor di sekitar destinasi ini.</Copy>}
      {events?.map((event) => <View key={event.id} style={{ borderTopWidth: 1, borderColor: color.line, paddingTop: 9, gap: 2 }}>
        <Text style={{ color: color.ink, fontWeight: '800', fontSize: 16 }}>{event.name}</Text>
        {!!event.address && <Copy>{event.address}</Copy>}
        {!!formatTime(event.opens_at) && <Copy>Mulai {formatTime(event.opens_at)}</Copy>}
        {!!formatTime(event.closes_at) && <Copy>Selesai {formatTime(event.closes_at)}</Copy>}
        {event.distance_m != null && <Copy>{(event.distance_m / 1000).toFixed(1)} km dari destinasi</Copy>}
        {event.slots_free != null && <Copy>{event.slots_free} slot tersedia</Copy>}
      </View>)}
      {events && <Button label="Perbarui jadwal donor" onPress={reload} secondary />}
    </>}</Remote>
  </Card>;
}

function Stories({ id, navigation }) {
  const load = useCallback(() => ApiService.stories(id), [id]);
  const state = useRemote(load);
  return <>
    <Section>Cerita budaya</Section>
    <Remote state={state}>{(items) => items.length === 0
      ? <Card><Copy>Belum ada cerita untuk destinasi ini.</Copy></Card>
      : items.map((story) => <Pressable key={story.id} accessibilityRole="button"
          onPress={() => navigation.navigate('Story', { id: story.id })}>
          <Card>
            <Text style={{ color: color.ink, fontWeight: '800', fontSize: 16 }}>{story.title}</Text>
            <Copy>{story.excerpt}</Copy>
            <Text style={{ color: color.green, fontWeight: '700' }}>Baca cerita →</Text>
          </Card>
        </Pressable>)}</Remote>
  </>;
}

function Reviews({ id }) {
  const focused = useIsFocused();
  const load = useCallback(() => ApiService.reviews(id), [id]);
  const state = useRemote(load, focused);
  return <>
    <Section>Ulasan wisatawan</Section>
    <Remote state={state}>{(items, meta) => <>
      {items.length > 0 && <Copy>★ {Number(meta.rating_avg).toFixed(1)} · {meta.review_count} ulasan</Copy>}
      {items.length === 0 && <Card><Copy>Belum ada ulasan untuk destinasi ini.</Copy></Card>}
      {items.map((review) => <Card key={review.id}>
        <Text style={{ color: color.ink, fontWeight: '800' }}>{review.user_name} · ★ {review.rating}/5</Text>
        {!!review.comment && <Copy>{review.comment}</Copy>}
      </Card>)}
    </>}</Remote>
  </>;
}

export function Destination({ route, navigation }) {
  const { id } = route.params;
  const { session } = useSession();
  const load = useCallback(() => ApiService.destination(id), [id]);
  const state = useRemote(load);
  function openForm(kind, item) {
    const target = { kind, id, title: item.name };
    if (session) navigation.navigate('VisitForm', target);
    else navigation.navigate('Login', { target });
  }

  return <Page>
    <Remote state={state}>{(item, meta) => {
      const [label, icon, tint] = categories[item.category] || ['Destinasi', 'location-outline', color.soft];
      return <>
        <View style={{ padding: 20, borderRadius: 20, backgroundColor: tint, gap: 7 }}>
          <Ionicons name={icon} size={30} color={color.green} />
          <Text style={{ color: color.green, fontWeight: '700' }}>{label}{item.hidden_gem ? '  ·  Wisata tersembunyi' : ''}</Text>
          <Heading>{item.name}</Heading>
          <Copy>{item.description}</Copy>
        </View>
        {meta?.source === 'mock' && <Notice>Data destinasi simulasi dari backend.</Notice>}
        <Button label="Simpan rencana kunjungan" icon="calendar-outline" onPress={() => openForm('plan', item)} />
        <Conditions id={id} />
        <DonationEvents id={id} />
        <Stories id={id} navigation={navigation} />
        <Reviews id={id} />
        <Button label="Tulis ulasan" icon="star-outline" secondary onPress={() => openForm('review', item)} />
      </>;
    }}</Remote>
  </Page>;
}

export function Story({ route }) {
  const { id } = route.params;
  const load = useCallback(() => ApiService.story(id), [id]);
  const state = useRemote(load);
  return <Page>
    <Remote state={state}>{(story) => <>
      <Heading>{story.title}</Heading>
      <Card><Copy style={{ lineHeight: 27, fontSize: 17 }}>{story.body || story.summary}</Copy></Card>
    </>}</Remote>
  </Page>;
}
