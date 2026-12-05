import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../auth/AuthProvider';
import { ROLE_LABEL } from '../auth/roles';
import { Button, Card } from '../components/ui';
import { colors } from '../theme';

/** Isolate Latin text (phone, email) so the RTL layout doesn't move the "+" to the wrong end. */
const ltr = (s: string) => `⁦${s}⁩`;

export default function AccountScreen() {
  const { user, logout } = useAuth();
  const [busy, setBusy] = useState(false);
  if (!user) return null;

  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.container}>
      <Card style={styles.card}>
        <Text style={styles.name}>{user.fullName || 'بدون اسم'}</Text>
        {!!user.phone && <Text style={styles.meta}>{ltr(user.phone)}</Text>}
        {!!user.email && <Text style={styles.meta}>{ltr(user.email)}</Text>}
        <View style={styles.chips}>
          {user.roles.map((r) => (
            <View key={r} style={styles.chip}>
              <Text style={styles.chipText}>{ROLE_LABEL[r] || r}</Text>
            </View>
          ))}
        </View>
        {user.providers.map((p) => (
          <Text key={p.id} style={styles.meta}>
            {p.nameAr}
          </Text>
        ))}
        <Text style={styles.meta}>التحقق بخطوتين: {user.twoFactorEnabled ? 'مفعّل' : 'غير مفعّل'}</Text>
      </Card>
      <Button
        title="تسجيل الخروج"
        color="danger"
        variant="outlined"
        loading={busy}
        onPress={async () => {
          setBusy(true);
          await logout();
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.paper },
  container: { padding: 16, gap: 16 },
  card: { gap: 8 },
  name: { fontSize: 20, fontWeight: '700', color: colors.ink, textAlign: 'left' },
  meta: { fontSize: 15, color: colors.inkSoft, textAlign: 'left' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { backgroundColor: colors.mint, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 4 },
  chipText: { color: colors.petrol, fontWeight: '600', fontSize: 13 },
});
