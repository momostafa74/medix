import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage } from '../../api/client';
import { useLocationTree } from '../../api/queries';
import { ErrorState, Picker, common } from '../../components/common';
import { Alert, Button, Card, Field } from '../../components/ui';
import { colors } from '../../theme';

type Patient = {
  dateOfBirth: string | null;
  gender: string | null;
  bloodType: string | null;
  address: string | null;
  cityId: string | null;
  areaId: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
};

const BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export default function PatientProfileScreen() {
  const qc = useQueryClient();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['patient', 'me'], queryFn: () => api.get<Patient>('/patients/me').then((r) => r.data) });
  const { data: tree = [] } = useLocationTree();
  const [form, setForm] = useState({ dateOfBirth: '', gender: '', bloodType: '', address: '', emergencyContactName: '', emergencyContactPhone: '' });
  const [loc, setLoc] = useState({ governorateId: '', cityId: '', areaId: '' });
  const [msg, setMsg] = useState<{ tone: 'error' | 'info'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!data) return;
    setForm({
      dateOfBirth: data.dateOfBirth || '',
      gender: data.gender || '',
      bloodType: data.bloodType || '',
      address: data.address || '',
      emergencyContactName: data.emergencyContactName || '',
      emergencyContactPhone: data.emergencyContactPhone || '',
    });
    const gov = tree.find((g) => g.cities.some((c) => c.id === data.cityId));
    setLoc({ governorateId: gov?.id || '', cityId: data.cityId || '', areaId: data.areaId || '' });
  }, [data, tree]);

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const gov = tree.find((g) => g.id === loc.governorateId);
  const city = gov?.cities.find((c) => c.id === loc.cityId);

  const save = async () => {
    if (form.dateOfBirth && !DATE.test(form.dateOfBirth)) return setMsg({ tone: 'error', text: 'اكتب تاريخ الميلاد بالشكل 1990-05-21' });
    setBusy(true);
    setMsg(null);
    try {
      const body = Object.fromEntries(Object.entries({ ...form, cityId: loc.cityId, areaId: loc.areaId }).map(([k, x]) => [k, x === '' ? null : x]));
      await api.patch('/patients/me', body);
      qc.invalidateQueries({ queryKey: ['patient', 'me'] });
      setMsg({ tone: 'info', text: 'تم الحفظ' });
    } catch (e) {
      setMsg({ tone: 'error', text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (isLoading) return <ActivityIndicator color={colors.petrol} style={{ marginTop: 40 }} />;

  return (
    <ScrollView style={common.screen} contentContainerStyle={common.content} keyboardShouldPersistTaps="handled">
      <Text style={common.muted}>الاسم ورقم الموبايل تجدهم في صفحة حسابي.</Text>
      <Card style={styles.gap}>
        <Field label="تاريخ الميلاد" value={form.dateOfBirth} onChangeText={set('dateOfBirth')} placeholder="1990-05-21" keyboardType="numbers-and-punctuation" ltr />
        <Picker
          label="النوع"
          value={form.gender}
          options={[
            { value: '', label: '—' },
            { value: 'MALE', label: 'ذكر' },
            { value: 'FEMALE', label: 'أنثى' },
          ]}
          onChange={set('gender')}
        />
        <Picker label="فصيلة الدم" value={form.bloodType} options={[{ value: '', label: '—' }, ...BLOOD.map((b) => ({ value: b, label: b }))]} onChange={set('bloodType')} />
        <Picker
          label="المحافظة"
          value={loc.governorateId}
          options={[{ value: '', label: '—' }, ...tree.map((g) => ({ value: g.id, label: g.nameAr }))]}
          onChange={(v) => setLoc({ governorateId: v, cityId: '', areaId: '' })}
          searchable
        />
        {gov && !loc.cityId && <Text style={common.muted}>اختار المدينة كمان عشان العنوان يتحفظ.</Text>}
        {gov && (
          <Picker
            label="المدينة"
            value={loc.cityId}
            options={[{ value: '', label: '—' }, ...gov.cities.map((c) => ({ value: c.id, label: c.nameAr }))]}
            onChange={(v) => setLoc((l) => ({ ...l, cityId: v, areaId: '' }))}
            searchable
          />
        )}
        {city && city.areas.length > 0 && (
          <Picker
            label="المنطقة"
            value={loc.areaId}
            options={[{ value: '', label: '—' }, ...city.areas.map((a) => ({ value: a.id, label: a.nameAr }))]}
            onChange={(v) => setLoc((l) => ({ ...l, areaId: v }))}
            searchable
          />
        )}
        <Field label="العنوان" value={form.address} onChangeText={set('address')} maxLength={250} />
        <Field label="اسم شخص للطوارئ" value={form.emergencyContactName} onChangeText={set('emergencyContactName')} maxLength={100} />
        <Field label="رقم الطوارئ" value={form.emergencyContactPhone} onChangeText={set('emergencyContactPhone')} keyboardType="phone-pad" maxLength={20} ltr />
        {msg && <Alert tone={msg.tone} text={msg.text} />}
        <Button title="حفظ التغييرات" loading={busy} onPress={save} />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({ gap: { gap: 14 } });
