import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../../auth/AuthProvider';
import { errorMessage } from '../../api/client';
import { Alert, Brand, Button, Card, Field } from '../../components/ui';
import { colors } from '../../theme';
import type { AuthStackParams } from '../../navigation/types';

const PHONE = /^(\+?20|0)?1[0125]\d{8}$/;

type Props = NativeStackScreenProps<AuthStackParams, 'Register'>;
type Errors = Partial<Record<'phone' | 'password' | 'confirm' | 'fullName', string>>;

export default function RegisterScreen({ navigation }: Props) {
  const { register } = useAuth();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [fullName, setFullName] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const validate = (): Errors => {
    const e: Errors = {};
    if (!PHONE.test(phone.trim())) e.phone = 'رقم موبايل مصري غير صحيح';
    if (password.length < 6) e.password = '6 أحرف أو أرقام على الأقل';
    if (confirm !== password) e.confirm = 'كلمتا السر غير متطابقتين';
    if (fullName.trim() && fullName.trim().length < 2) e.fullName = 'حرفين على الأقل';
    return e;
  };

  const submit = async () => {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    setErr('');
    setBusy(true);
    try {
      await register({ phone: phone.trim(), password, ...(fullName.trim() ? { fullName: fullName.trim() } : {}) });
    } catch (ex) {
      setErr(errorMessage(ex));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Card style={styles.card}>
          <Brand />
          <Text style={styles.title}>إنشاء حساب مريض</Text>
          <Text style={styles.subtitle}>رقم موبايلك وكلمة سر — وخلاص. الحساب مجاني للمرضى دائماً.</Text>
          {!!err && <Alert text={err} />}
          <Field
            label="رقم الموبايل"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            autoComplete="tel"
            placeholder="01xxxxxxxxx"
            ltr
            error={errors.phone}
            helper="هتدخل بيه بعد كده"
          />
          <Field label="كلمة السر" value={password} onChangeText={setPassword} secure autoComplete="new-password" error={errors.password} helper="6 أحرف أو أرقام على الأقل" />
          <Field label="تأكيد كلمة السر" value={confirm} onChangeText={setConfirm} secure autoComplete="new-password" error={errors.confirm} />
          <Field label="اسمك (اختياري)" value={fullName} onChangeText={setFullName} error={errors.fullName} helper="يظهر للطبيب عند الحجز — تقدر تضيفه بعدين" />
          <Button title={busy ? 'جاري إنشاء الحساب…' : 'إنشاء الحساب'} onPress={submit} loading={busy} />
          <Button variant="text" title="لديك حساب بالفعل؟ سجّل الدخول" onPress={() => navigation.goBack()} />
          <Text style={styles.note}>طبيب أو معمل أو صيدلية؟ التسجيل متاح حالياً من الموقع.</Text>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.paper },
  container: { flexGrow: 1, justifyContent: 'center', padding: 16 },
  card: { gap: 14 },
  title: { fontSize: 22, fontWeight: '700', color: colors.ink, textAlign: 'left', marginTop: 4 },
  subtitle: { fontSize: 15, color: colors.inkSoft, textAlign: 'left', marginTop: -8, lineHeight: 24 },
  note: { fontSize: 13, color: colors.inkSoft, textAlign: 'center' },
});
