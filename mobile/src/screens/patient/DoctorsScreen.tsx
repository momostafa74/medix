import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useInfiniteQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { useSpecialties } from '../../api/queries';
import { Chip, EmptyState, ErrorState, Picker, Sheet, Stars, common } from '../../components/common';
import { Button } from '../../components/ui';
import { colors, radius } from '../../theme';
import { fmtMoney, qs } from '../../utils/format';
import type { AppStackParams } from '../../navigation/types';

type Props = NativeStackScreenProps<AppStackParams, 'Doctors'>;

export type DoctorSummary = {
  id: string;
  providerId: string;
  slug: string;
  displayName: string;
  fullName: string;
  verified: boolean;
  primarySpecialty?: { nameAr: string } | null;
  experienceYears?: number | null;
  ratingAvg?: number | null;
  ratingCount?: number | null;
  consultationPrice: number;
  onlineAvailable: boolean;
  homeVisitAvailable: boolean;
  branches?: { id: string; name: string; address: string; city?: { nameAr: string } | null; area?: { nameAr: string } | null }[];
};

type Page = { items: DoctorSummary[]; total: number; page: number; totalPages: number };

const SORTS = { recommended: 'الأنسب', rating: 'الأعلى تقييماً', price_asc: 'الأقل سعراً', price_desc: 'الأعلى سعراً', experience: 'الأكثر خبرة' };

function useDebounced<T>(value: T, ms = 400) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function Initials({ name, size = 56 }: { name: string; size?: number }) {
  const text = name
    .replace(/^د\.\s*/, '') // drop the "د." title so initials come from the actual name
    .trim()
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join(' ');
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.avatarText, { fontSize: size / 3.2 }]}>{text}</Text>
    </View>
  );
}

export function DoctorCard({ d, onPress }: { d: DoctorSummary; onPress: () => void }) {
  const branch = d.branches?.[0];
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]} accessibilityRole="button">
      <View style={styles.cardTop}>
        <Initials name={d.fullName || d.displayName} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.name}>
            {d.displayName}
            {d.verified ? <Text style={{ color: colors.petrol }}> ✓</Text> : null}
          </Text>
          <Text style={common.muted}>
            {d.primarySpecialty?.nameAr}
            {d.experienceYears ? ` • خبرة ${d.experienceYears} سنة` : ''}
          </Text>
          <Stars value={d.ratingAvg} count={d.ratingCount} />
        </View>
      </View>
      {branch && (
        <Text style={common.muted}>
          📍 {[branch.area?.nameAr, branch.city?.nameAr].filter(Boolean).join('، ')} — {branch.address}
        </Text>
      )}
      {(d.onlineAvailable || d.homeVisitAvailable) && (
        <View style={common.wrap}>
          {d.onlineAvailable && <Chip label="كشف أونلاين" tone="primary" />}
          {d.homeVisitAvailable && <Chip label="زيارة منزلية" tone="primary" />}
        </View>
      )}
      <View style={[common.rowBetween, styles.cardBottom]}>
        <View>
          <Text style={styles.priceLabel}>سعر الكشف</Text>
          <Text style={styles.price}>{fmtMoney(d.consultationPrice)}</Text>
        </View>
        <Button title="احجز موعد" onPress={onPress} style={{ paddingHorizontal: 22 }} />
      </View>
    </Pressable>
  );
}

export default function DoctorsScreen({ navigation, route }: Props) {
  const [text, setText] = useState('');
  const search = useDebounced(text);
  const [specialtySlug, setSpecialtySlug] = useState(route.params?.specialtySlug || '');
  const [sort, setSort] = useState('recommended');
  const [gender, setGender] = useState('');
  const [online, setOnline] = useState(false);
  const [homeVisit, setHomeVisit] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { data: specialties = [] } = useSpecialties();
  // Picking a specialty from the Specialties screen navigates back here with new params.
  useEffect(() => {
    if (route.params?.specialtySlug !== undefined) setSpecialtySlug(route.params.specialtySlug);
  }, [route.params?.specialtySlug]);

  const filters = useMemo(
    () => ({ search, specialtySlug, gender, online: online ? 'true' : '', homeVisit: homeVisit ? 'true' : '', sort: sort === 'recommended' ? '' : sort }),
    [search, specialtySlug, gender, online, homeVisit, sort],
  );
  const activeCount = [specialtySlug, gender, online, homeVisit].filter(Boolean).length;

  const q = useInfiniteQuery({
    queryKey: ['doctors', 'search', filters],
    queryFn: ({ pageParam }) => api.get<Page>(`/doctors${qs({ ...filters, page: pageParam, pageSize: 10 })}`).then((r) => r.data),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
  });
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  const total = q.data?.pages[0]?.total;

  const specialtyOptions = [{ value: '', label: 'كل التخصصات' }, ...specialties.map((s) => ({ value: s.slug, label: s.parentId ? `— ${s.nameAr}` : s.nameAr }))];

  return (
    <View style={common.screen}>
      <View style={styles.header}>
        <TextInput value={text} onChangeText={setText} placeholder="اسم الطبيب أو التخصص" placeholderTextColor={colors.inkSoft} style={styles.search} accessibilityLabel="بحث" />
        <View style={styles.headerRow}>
          <Pressable onPress={() => setFiltersOpen(true)} style={styles.filterBtn} accessibilityRole="button">
            <Text style={styles.filterText}>الفلاتر{activeCount ? ` (${activeCount})` : ''}</Text>
          </Pressable>
          <Pressable onPress={() => navigation.navigate('Specialties')} style={styles.filterBtn} accessibilityRole="button">
            <Text style={styles.filterText}>التخصصات</Text>
          </Pressable>
          <View style={{ flex: 1 }} />
          <Text style={common.muted}>{total !== undefined ? `${total} طبيب` : ''}</Text>
        </View>
      </View>
      {q.error ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : q.isLoading ? (
        <ActivityIndicator color={colors.petrol} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(d) => d.id}
          contentContainerStyle={common.content}
          renderItem={({ item }) => <DoctorCard d={item} onPress={() => navigation.navigate('DoctorProfile', { key: item.slug || item.id, name: item.displayName })} />}
          onEndReached={() => q.hasNextPage && !q.isFetchingNextPage && q.fetchNextPage()}
          onEndReachedThreshold={0.4}
          refreshing={q.isRefetching && !q.isFetchingNextPage}
          onRefresh={q.refetch}
          ListFooterComponent={q.isFetchingNextPage ? <ActivityIndicator color={colors.petrol} /> : undefined}
          ListEmptyComponent={<EmptyState title="لا يوجد أطباء بهذه المواصفات" body="جرّب توسيع نطاق البحث أو امسح بعض الفلاتر." />}
        />
      )}
      <Sheet visible={filtersOpen} title="الفلاتر" onClose={() => setFiltersOpen(false)}>
        <Picker label="التخصص" value={specialtySlug} options={specialtyOptions} onChange={setSpecialtySlug} searchable />
        <Picker label="الترتيب" value={sort} options={Object.entries(SORTS).map(([value, label]) => ({ value, label }))} onChange={setSort} />
        <Picker
          label="جنس الطبيب"
          value={gender}
          options={[
            { value: '', label: 'الكل' },
            { value: 'MALE', label: 'طبيب' },
            { value: 'FEMALE', label: 'طبيبة' },
          ]}
          onChange={setGender}
        />
        <View style={common.wrap}>
          <Toggle label="كشف أونلاين" on={online} onPress={() => setOnline(!online)} />
          <Toggle label="زيارة منزلية" on={homeVisit} onPress={() => setHomeVisit(!homeVisit)} />
        </View>
        <Button title={`عرض ${total ?? ''} نتيجة`} onPress={() => setFiltersOpen(false)} />
        {activeCount > 0 && (
          <Button
            variant="text"
            title="مسح كل الفلاتر"
            onPress={() => {
              setSpecialtySlug('');
              setGender('');
              setOnline(false);
              setHomeVisit(false);
              setText('');
            }}
          />
        )}
      </Sheet>
    </View>
  );
}

function Toggle({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.toggle, on && styles.toggleOn]} accessibilityRole="switch" accessibilityState={{ checked: on }}>
      <Text style={[styles.toggleText, on && { color: colors.white }]}>
        {on ? '✓ ' : ''}
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { padding: 16, paddingBottom: 4, gap: 10, backgroundColor: colors.paper },
  search: { minHeight: 46, borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, backgroundColor: colors.white, paddingHorizontal: 12, fontSize: 16, color: colors.ink, textAlign: 'right' },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  filterBtn: { borderWidth: 1, borderColor: colors.petrol, borderRadius: radius.sm, paddingHorizontal: 14, paddingVertical: 8 },
  filterText: { color: colors.petrol, fontWeight: '600' },
  card: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 14, gap: 10 },
  cardTop: { flexDirection: 'row', gap: 12 },
  cardBottom: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10 },
  name: { fontSize: 17, fontWeight: '700', color: colors.ink, textAlign: 'left' },
  priceLabel: { fontSize: 12, color: colors.inkSoft, textAlign: 'left' },
  price: { fontSize: 19, fontWeight: '700', color: colors.petrol, textAlign: 'left' },
  avatar: { backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.petrol, fontWeight: '700' },
  toggle: { borderWidth: 1, borderColor: colors.petrol, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  toggleOn: { backgroundColor: colors.petrol },
  toggleText: { color: colors.petrol, fontWeight: '600' },
});
