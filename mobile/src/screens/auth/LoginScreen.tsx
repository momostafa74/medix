import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../../auth/AuthProvider';
import { errorCode, errorMessage } from '../../api/client';
import { Alert, Brand, Button, Card, Field } from '../../components/ui';
import { colors } from '../../theme';
import type { AuthStackParams } from '../../navigation/types';

type Props = NativeStackScreenProps<AuthStackParams, 'Login'>;

export default function LoginScreen({ navigation }: Props) {
  const { login, verifyTwoFactor, sessionExpired } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [locked, setLocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [challenge, setChallenge] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [useBackup, setUseBackup] = useState(false);

  const fail = (e: unknown) => {
    setErr(errorMessage(e));
    setLocked((e as { response?: { status?: number } })?.response?.status === 423);
  };

  const submit = async () => {
    if (!identifier.trim() || !password) return setErr('اكتب رقم الموبايل أو البريد وكلمة المرور');
    setErr('');
    setLocked(false);
    setBusy(true);
    try {
      const r = await login(identifier.trim(), password);
      if ('twoFactorRequired' in r) setChallenge(r.challengeToken);
      // On success the navigator switches to the user's area automatically.
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (!challenge) return;
    setErr('');
    setBusy(true);
    try {
      await verifyTwoFactor(challenge, code.trim());
    } catch (e) {
      fail(e);
      if (errorCode(e) === 'TWO_FACTOR_CHALLENGE_EXPIRED' || (e as { response?: { status?: number } })?.response?.status === 423) setChallenge(null);
      setCode('');
    } finally {
      setBusy(false);
    }
  };

  const codeReady = useBackup ? code.replace(/[^A-Z0-9]/g, '').length >= 8 : code.length === 6;

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Card style={styles.card}>
          <Brand />
          {challenge ? (
            <>
              <Text style={styles.title}>التحقق بخطوتين</Text>
              <Text style={styles.subtitle}>
                {useBackup ? 'أدخل أحد الأكواد الاحتياطية اللي حفظتها وقت التفعيل' : 'افتح تطبيق المصادقة واكتب الكود المكون من 6 أرقام'}
              </Text>
              {!!err && <Alert text={err} />}
              <Field
                label={useBackup ? 'الكود الاحتياطي' : 'كود التحقق'}
                value={code}
                onChangeText={(v) => setCode(useBackup ? v.toUpperCase() : v.replace(/\D/g, '').slice(0, 6))}
                keyboardType={useBackup ? 'default' : 'number-pad'}
                autoFocus
                ltr
                textContentType="oneTimeCode"
                style={styles.code}
              />
              <Button title={busy ? 'جاري التحقق…' : 'تأكيد'} onPress={verify} loading={busy} disabled={!codeReady} />
              <Button
                variant="text"
                title={useBackup ? 'استخدم تطبيق المصادقة' : 'مش معاك الموبايل؟ استخدم كوداً احتياطياً'}
                onPress={() => {
                  setUseBackup(!useBackup);
                  setCode('');
                  setErr('');
                }}
              />
              <Button
                variant="text"
                title="رجوع"
                onPress={() => {
                  setChallenge(null);
                  setCode('');
                  setErr('');
                }}
              />
            </>
          ) : (
            <>
              <Text style={styles.title}>تسجيل الدخول</Text>
              <Text style={styles.subtitle}>أهلاً بك من جديد</Text>
              {sessionExpired && !err && <Alert tone="warning" text="انتهت الجلسة، من فضلك سجّل الدخول مرة أخرى" />}
              {!!err && <Alert tone={locked ? 'warning' : 'error'} text={err} />}
              <Field
                label="رقم الموبايل أو البريد الإلكتروني"
                value={identifier}
                onChangeText={setIdentifier}
                autoCapitalize="none"
                autoComplete="username"
                keyboardType="email-address"
                ltr
              />
              <Field label="كلمة المرور" value={password} onChangeText={setPassword} secure autoComplete="current-password" onSubmitEditing={submit} />
              <Pressable onPress={() => navigation.navigate('ForgotPassword')} style={styles.forgot}>
                <Text style={styles.link}>نسيت كلمة المرور؟</Text>
              </Pressable>
              <Button title={busy ? 'جاري الدخول…' : 'دخول'} onPress={submit} loading={busy} />
              <View style={styles.divider} />
              <Text style={styles.footer}>ليس لديك حساب؟</Text>
              <Button variant="outlined" title="أنشئ حساب مريض" onPress={() => navigation.navigate('Register')} />
            </>
          )}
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
  subtitle: { fontSize: 15, color: colors.inkSoft, textAlign: 'left', marginTop: -8 },
  code: { textAlign: 'center', letterSpacing: 6, fontSize: 22 },
  forgot: { alignSelf: 'flex-end' },
  link: { color: colors.petrol, fontWeight: '600' },
  divider: { height: 1, backgroundColor: colors.line },
  footer: { textAlign: 'center', color: colors.inkSoft },
});
