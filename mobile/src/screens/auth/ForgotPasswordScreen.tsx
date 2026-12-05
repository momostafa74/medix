import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api, errorMessage } from '../../api/client';
import { Alert, Button, Card, Field } from '../../components/ui';
import { colors } from '../../theme';
import type { AuthStackParams } from '../../navigation/types';

type Props = NativeStackScreenProps<AuthStackParams, 'ForgotPassword'>;

/** The reset link the API sends opens the website, where the new password is set. */
export default function ForgotPasswordScreen({ navigation }: Props) {
  const [identifier, setIdentifier] = useState('');
  const [done, setDone] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!identifier.trim()) return setErr('اكتب رقم الموبايل أو البريد الإلكتروني');
    setErr('');
    setBusy(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { identifier: identifier.trim() });
      setDone(data.message);
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Card style={styles.card}>
        <Text style={styles.title}>نسيت كلمة المرور</Text>
        <Text style={styles.subtitle}>هنبعتلك رابط إعادة التعيين على الموبايل أو البريد. الرابط صالح لمدة 30 دقيقة.</Text>
        {!!err && <Alert text={err} />}
        {done ? (
          <>
            <Alert tone="info" text={done} />
            <Button title="رجوع لتسجيل الدخول" onPress={() => navigation.goBack()} />
          </>
        ) : (
          <>
            <Field label="رقم الموبايل أو البريد الإلكتروني" value={identifier} onChangeText={setIdentifier} autoCapitalize="none" keyboardType="email-address" ltr />
            <Button title="إرسال رابط إعادة التعيين" onPress={submit} loading={busy} />
          </>
        )}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.paper },
  container: { padding: 16 },
  card: { gap: 14 },
  title: { fontSize: 22, fontWeight: '700', color: colors.ink, textAlign: 'left' },
  subtitle: { fontSize: 15, color: colors.inkSoft, textAlign: 'left', lineHeight: 24 },
});
