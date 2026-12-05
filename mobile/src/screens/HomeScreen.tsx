import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../auth/AuthProvider';
import { areaFor, AREA_TITLE, navFor, NavItem } from '../auth/roles';
import { Alert } from '../components/ui';
import { colors, radius } from '../theme';
import { ROUTE_FOR_KEY, type AppStackParams } from '../navigation/types';

type Props = NativeStackScreenProps<AppStackParams, 'Home'>;

/** Role-aware home: the same menu the website's dashboard shows, filtered by the user's permissions. */
export default function HomeScreen({ navigation }: Props) {
  const { user } = useAuth();
  const groups = useMemo(() => {
    const out: { title: string | null; items: NavItem[] }[] = [];
    for (const item of user ? navFor(user) : []) {
      const title = item.group ?? null;
      const g = out.find((x) => x.title === title);
      if (g) g.items.push(item);
      else out.push({ title, items: [item] });
    }
    return out;
  }, [user]);

  if (!user) return null;
  const area = areaFor(user);

  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.container}>
      <Text style={styles.hello}>أهلاً{user.fullName ? `، ${user.fullName}` : ''}</Text>
      <Text style={styles.area}>{AREA_TITLE[area]}</Text>
      {user.twoFactorSetupRequired && <Alert tone="warning" text="لازم تفعّل التحقق بخطوتين من الموقع قبل ما تقدر تستخدم لوحة التحكم." />}
      {user.subscription?.blocked && <Alert tone="warning" text="اشتراك المنشأة منتهي. جدّد الاشتراك عشان تقدر تكمّل الشغل." />}
      {groups.map((g) => (
        <View key={g.title ?? 'main'} style={styles.group}>
          {g.title && <Text style={styles.groupTitle}>{g.title}</Text>}
          <View style={styles.grid}>
            {g.items.map((i) => (
              <Pressable
                key={i.key}
                accessibilityRole="button"
                onPress={() => {
                  const route = ROUTE_FOR_KEY[i.key];
                  if (route) navigation.navigate(route as never);
                  else navigation.navigate('Section', { key: i.key, label: i.label });
                }}
                style={({ pressed }) => [styles.tile, pressed && styles.tilePressed]}>
                <Text style={styles.tileText}>{i.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.paper },
  container: { padding: 16, gap: 16 },
  hello: { fontSize: 22, fontWeight: '700', color: colors.ink, textAlign: 'left' },
  area: { fontSize: 15, color: colors.inkSoft, textAlign: 'left', marginTop: -10 },
  group: { gap: 8 },
  groupTitle: { fontSize: 13, fontWeight: '700', color: colors.inkSoft, textAlign: 'left' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    width: '48%',
    flexGrow: 1,
    minHeight: 72,
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    padding: 14,
  },
  tilePressed: { backgroundColor: colors.mint },
  tileText: { fontSize: 15, fontWeight: '600', color: colors.petrol, textAlign: 'left' },
});
