import React from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { Chip, EmptyState, ErrorState, Stars, common } from '../../components/common';
import { Button, Card } from '../../components/ui';
import { colors } from '../../theme';
import { PROVIDER_TYPE } from '../../utils/format';
import { Initials } from './DoctorsScreen';
import type { AppStackParams } from '../../navigation/types';

type Props = NativeStackScreenProps<AppStackParams, 'Favorites'>;
type Favorite = { providerId: string; name: string; type: string; slug: string; ratingAvg?: number | null; ratingCount?: number | null };

export default function FavoritesScreen({ navigation }: Props) {
  const qc = useQueryClient();
  const { data = [], isLoading, error, refetch, isRefetching } = useQuery({ queryKey: ['favorites'], queryFn: () => api.get<Favorite[]>('/favorites').then((r) => r.data) });
  const remove = useMutation({ mutationFn: (id: string) => api.delete(`/favorites/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ['favorites'] }) });

  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (isLoading) return <ActivityIndicator color={colors.petrol} style={{ marginTop: 40 }} />;

  return (
    <FlatList
      style={common.screen}
      contentContainerStyle={common.content}
      data={data}
      keyExtractor={(f) => f.providerId}
      refreshing={isRefetching}
      onRefresh={refetch}
      ListEmptyComponent={
        <EmptyState
          title="قائمة المفضلة فارغة"
          body="اضغط على زرار المفضلة في صفحة أي طبيب للرجوع إليه بسرعة."
          action={<Button title="تصفح الأطباء" onPress={() => navigation.navigate('Doctors')} />}
        />
      }
      renderItem={({ item: f }) => (
        <Card style={styles.card}>
          <View style={styles.row}>
            <Initials name={f.name} size={52} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={common.strong}>{f.name}</Text>
              <Chip label={PROVIDER_TYPE[f.type] || f.type} tone="primary" />
            </View>
            <Pressable onPress={() => remove.mutate(f.providerId)} hitSlop={10} accessibilityRole="button" accessibilityLabel="إزالة من المفضلة">
              <Text style={styles.heart}>♥</Text>
            </Pressable>
          </View>
          <Stars value={f.ratingAvg} count={f.ratingCount} />
          {f.type === 'DOCTOR' ? (
            <Button variant="outlined" title="احجز موعد" onPress={() => navigation.navigate('DoctorProfile', { key: f.slug, name: f.name })} />
          ) : (
            <Text style={common.muted}>صفحات المعامل والمراكز والصيدليات هتتضاف في الجزء الجاي.</Text>
          )}
        </Card>
      )}
    />
  );
}

const styles = StyleSheet.create({
  card: { gap: 10, padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heart: { fontSize: 26, color: colors.signal },
});
