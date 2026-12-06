import React, { useCallback, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { ApiService } from '../ApiService';
import { useSession } from '../Session';
import { useRemote } from '../useRemote';
import { Button, Card, Chip, Copy, Field, Heading, Notice, Page, Remote, Section, color } from '../ui';
import { localDate, validateLogin, validatePlan, validateReview } from '../validation';

export function Login({ route, navigation }) {
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);

  async function submit() {
    if (locked.current) return;
    const problem = validateLogin(email, password);
    setError(problem);
    if (problem) return;
    locked.current = true;
    setBusy(true);
    try {
      const { data } = await ApiService.login({ email: email.trim(), password });
      await signIn(data);
      if (route.params?.target) navigation.replace('VisitForm', route.params.target);
      else navigation.goBack();
    } catch (failure) {
      setError(failure.message);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  return <Page>
    <Heading>Masuk ke JelajahLokal</Heading>
    <Copy>Masuk untuk menyimpan rencana kunjungan dan menulis ulasan.</Copy>
    <Field label="Email" placeholder="nama@email.com" value={email} onChangeText={setEmail}
      keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
    <Field label="Kata sandi" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password"
      returnKeyType="go" onSubmitEditing={submit} />
    {!!error && <Notice error>{error}</Notice>}
    <Button label="Masuk" busy={busy} onPress={submit} />
  </Page>;
}

export function Account({ navigation }) {
  const { session, signOut } = useSession();
  const [error, setError] = useState('');
  async function logout() {
    try {
      setError('');
      await signOut();
    } catch {
      setError('Sesi belum bisa dihapus. Coba keluar lagi.');
    }
  }

  return <Page>
    <Heading>Akun</Heading>
    {session ? <>
      <Card><Section>{session.user.name}</Section><Copy>{session.user.email}</Copy></Card>
      <Button label="Keluar" icon="log-out-outline" secondary onPress={logout} />
    </> : <>
      <Card><Copy>Kamu bisa menjelajah tanpa akun. Masuk untuk menyimpan rencana dan menulis ulasan.</Copy></Card>
      <Button label="Masuk" onPress={() => navigation.navigate('Login')} />
    </>}
    {!!error && <Notice error>{error}</Notice>}
  </Page>;
}

export function Plans({ navigation }) {
  const { session } = useSession();
  const focused = useIsFocused();
  const [deleting, setDeleting] = useState('');
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const load = useCallback(() => ApiService.plans(session?.token), [session?.token]);
  const state = useRemote(load, Boolean(session) && focused);

  async function remove(id) {
    setPending(id);
    setError('');
    try {
      await ApiService.removePlan(session.token, id);
      setDeleting('');
      state.reload();
    } catch (failure) {
      setError(failure.status === 401 ? 'Sesi berakhir. Silakan masuk lagi.' : failure.message);
    } finally {
      setPending('');
    }
  }

  return <Page>
    <Heading>Rencana saya</Heading>
    {!session ? <>
      <Card><Copy>Masuk untuk melihat rencana kunjunganmu.</Copy></Card>
      <Button label="Masuk" onPress={() => navigation.navigate('Login')} />
    </> : <Remote state={state}>{(items) => <>
      {items.length === 0 && <Card><Copy>Belum ada rencana. Buka detail destinasi untuk menyimpan rencana kunjungan.</Copy></Card>}
      {items.map((item) => <Card key={item.id}>
        <Section>{item.destination_name}</Section>
        <Copy>{item.visit_date}</Copy>
        {!!item.note && <Copy>{item.note}</Copy>}
        <Button label="Lihat destinasi" secondary onPress={() => navigation.navigate('Destination', { id: item.destination_id })} />
        {deleting === item.id ? <>
          <Text style={{ color: color.rust, fontWeight: '700' }}>Hapus rencana ini?</Text>
          {!!error && <Notice error>{error}</Notice>}
          <Button label="Ya, hapus rencana" busy={pending === item.id} onPress={() => remove(item.id)} />
          <Button label="Batal" disabled={!!pending} secondary onPress={() => setDeleting('')} />
        </> : <Button label="Hapus rencana" disabled={!!pending} secondary onPress={() => { setDeleting(item.id); setError(''); }} />}
      </Card>)}
    </>}</Remote>}
    {session && state.status === 401 && <Button label="Masuk lagi" onPress={() => navigation.navigate('Login')} />}
  </Page>;
}

export function VisitForm({ route, navigation }) {
  const { kind, id, title } = route.params;
  const isPlan = kind === 'plan';
  const { session } = useSession();
  const [date, setDate] = useState('');
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [expired, setExpired] = useState(false);
  const locked = useRef(false);

  async function submit() {
    if (!session || locked.current || saved) return;
    const problem = isPlan ? validatePlan(date.trim(), text) : validateReview(rating, text);
    setError(problem);
    if (problem) return;
    locked.current = true;
    setBusy(true);
    try {
      if (isPlan) await ApiService.addPlan(session.token, { destination_id: String(id), visit_date: date.trim(), note: text.trim() });
      else await ApiService.addReview(session.token, id, { rating, comment: text.trim() });
      setSaved(true);
    } catch (failure) {
      setExpired(failure.status === 401);
      setError(failure.status === 401 ? 'Sesi berakhir. Masuk kembali untuk melanjutkan.' : failure.message);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  return <Page>
    <Heading>{isPlan ? 'Rencana kunjungan' : 'Tulis ulasan'}</Heading>
    <Copy>{title}</Copy>
    {saved ? <>
      <Notice>{isPlan ? 'Rencana tersimpan di tab Rencana.' : 'Ulasan berhasil dikirim.'}</Notice>
      <Button label="Kembali ke destinasi" onPress={() => navigation.goBack()} />
    </> : <>
      {isPlan ? <Field label="Tanggal kunjungan (YYYY-MM-DD)" placeholder={localDate()}
          value={date} onChangeText={setDate} maxLength={10} />
        : <>
          <Section>Rating</Section>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {[1, 2, 3, 4, 5].map((value) => <Chip key={value} label={`★ ${value}`}
              selected={rating === value} onPress={() => setRating(value)} />)}
          </View>
        </>}
      <Field label={isPlan ? 'Catatan (opsional)' : 'Ulasan (opsional)'} multiline value={text} onChangeText={setText}
        maxLength={isPlan ? 300 : 1000} />
      {!!error && <Notice error>{error}</Notice>}
      {session && !expired
        ? <Button label={isPlan ? 'Simpan rencana' : 'Kirim ulasan'} busy={busy} onPress={submit} />
        : <Button label="Masuk untuk melanjutkan" onPress={() => navigation.navigate('Login')} />}
    </>}
  </Page>;
}
