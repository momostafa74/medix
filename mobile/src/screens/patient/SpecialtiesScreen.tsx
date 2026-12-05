import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSpecialties } from '../../api/queries';
import { ErrorState, common } from '../../components/common';
import { colors, radius } from '../../theme';
import type { AppStackParams } from '../../navigation/types';

type Props = NativeStackScreenProps<AppStackParams, 'Specialties'>;

export default function SpecialtiesScreen({ navigation }: Props) {
  const { data = [], isLoading, error, refetch } = useSpecialties();
  const roots = data.filter((s) => !s.parentId);
  const open = (slug: string, name: string) => navigation.navigate('Doctors', { specialtySlug: slug, specialtyName: name });

  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (isLoading) return <ActivityIndicator color={colors.petrol} style={{ marginTop: 40 }} />;

  return (
    <ScrollView style={common.screen} contentContainerStyle={common.content}>
      {roots.map((s) => {
        const subs = data.filter((x) => x.parentId === s.id);
        return (
          <View key={s.id} style={styles.card}>
            <Pressable onPress={() => open(s.slug, s.nameAr)} accessibilityRole="button">
              <Text style={styles.title}>{s.nameAr}</Text>
              <Text style={common.muted}>
                {s.doctorCount} طبيب • {s.nameEn}
              </Text>
            </Pressable>
            {subs.length > 0 && (
              <View style={common.wrap}>
                {subs.map((x) => (
                  <Pressable key={x.id} onPress={() => open(x.slug, x.nameAr)} style={styles.sub}>
                    <Text style={styles.subText}>{x.nameAr}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 14, gap: 10 },
  title: { fontSize: 17, fontWeight: '700', color: colors.ink, textAlign: 'left' },
  sub: { backgroundColor: colors.mint, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 4 },
  subText: { color: colors.petrol, fontSize: 13, fontWeight: '600' },
});
