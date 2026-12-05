import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { api } from '../api/client';
import { cairoISODate, inTz } from '../utils/format';
import { colors } from '../theme';
import { ErrorState } from './common';

const WINDOW = 7;

export type Slot = { startAt: string; endAt?: string; available: boolean; branchId?: string | null };
type Day = { date: string; dayOff?: boolean; slots: Slot[] };

/** Days strip + times grid, same data and rules as the website's SlotPicker. */
export default function SlotPicker({
  doctorId,
  type = 'CLINIC',
  value,
  onChange,
  horizonDays = 30,
}: {
  doctorId: string;
  type?: string;
  value: Slot | null;
  onChange: (s: Slot) => void;
  horizonDays?: number;
}) {
  const [offset, setOffset] = useState(0);
  const from = cairoISODate(offset);
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['availability', doctorId, type, from],
    queryFn: () => api.get<{ days: Day[] }>(`/doctors/${doctorId}/availability?from=${from}&days=${WINDOW}&type=${type}`).then((r) => r.data),
    enabled: !!doctorId,
    staleTime: 15_000,
  });
  const days = useMemo(() => data?.days || [], [data]);
  const firstOpen = useMemo(() => days.find((d) => d.slots.some((s) => s.available))?.date, [days]);
  const [picked, setPicked] = useState<string | null>(null);
  const activeDate = picked && days.some((d) => d.date === picked) ? picked : firstOpen || days[0]?.date;
  const active = days.find((d) => d.date === activeDate);

  if (error) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <View style={styles.wrap}>
      <View style={styles.nav}>
        <Pressable disabled={offset === 0} onPress={() => setOffset((o) => Math.max(0, o - WINDOW))} style={[styles.arrow, offset === 0 && styles.off]} accessibilityLabel="الأيام السابقة">
          <Text style={styles.arrowText}>›</Text>
        </Pressable>
        <Text style={styles.navTitle}>اختر اليوم</Text>
        <Pressable
          disabled={offset + WINDOW >= horizonDays}
          onPress={() => setOffset((o) => o + WINDOW)}
          style={[styles.arrow, offset + WINDOW >= horizonDays && styles.off]}
          accessibilityLabel="الأيام التالية">
          <Text style={styles.arrowText}>‹</Text>
        </Pressable>
      </View>
      {isLoading ? (
        <ActivityIndicator color={colors.petrol} style={{ paddingVertical: 24 }} />
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.days}>
          {days.map((d, i) => {
            const open = d.slots.filter((s) => s.available).length;
            const selected = d.date === activeDate;
            // A plain calendar date: parse it as-is, no timezone shift needed.
            const dj = dayjs(d.date);
            return (
              <Pressable
                key={d.date}
                disabled={open === 0}
                onPress={() => setPicked(d.date)}
                accessibilityState={{ selected, disabled: open === 0 }}
                style={[styles.day, selected && styles.daySelected, !open && styles.dayOff]}>
                <Text style={[styles.dayName, selected && styles.white]}>{offset === 0 && i === 0 ? 'اليوم' : offset === 0 && i === 1 ? 'غداً' : dj.format('ddd')}</Text>
                <Text style={[styles.dayNum, selected && styles.white]}>{dj.format('D')}</Text>
                <Text style={[styles.dayMonth, selected && styles.white]}>{dj.format('MMM')}</Text>
                <Text style={[styles.dayOpen, { color: selected ? colors.saffron : open ? colors.success : colors.inkSoft }]}>{d.dayOff ? 'إجازة' : open ? `${open} متاح` : '—'}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
      {!isLoading && active && active.slots.length === 0 && (
        <Text style={styles.note}>{active.dayOff ? 'الطبيب في إجازة هذا اليوم' : 'لا توجد مواعيد في هذا اليوم، جرّب يوماً آخر'}</Text>
      )}
      {!isLoading && !firstOpen && days.length > 0 && <Text style={styles.note}>لا توجد مواعيد متاحة في هذا الأسبوع — اضغط السهم لعرض الأسبوع التالي</Text>}
      <View style={styles.slots}>
        {active?.slots.map((s) => {
          const selected = value?.startAt === s.startAt;
          const t = inTz(s.startAt);
          return (
            <Pressable
              key={s.startAt}
              disabled={!s.available}
              onPress={() => onChange(s)}
              accessibilityState={{ selected, disabled: !s.available }}
              accessibilityLabel={`${t.format('h:mm')} ${t.hour() < 12 ? 'ص' : 'م'}${s.available ? '' : ' غير متاح'}`}
              style={[styles.slot, s.available ? styles.slotOpen : styles.slotTaken, selected && styles.slotSelected]}>
              <Text style={[styles.slotText, !s.available && styles.slotTextTaken, selected && { color: colors.ink }]}>
                {t.format('h:mm')} <Text style={styles.slotSuffix}>{t.hour() < 12 ? 'ص' : 'م'}</Text>
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  navTitle: { fontSize: 14, fontWeight: '600', color: colors.inkSoft },
  arrow: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  arrowText: { fontSize: 24, color: colors.petrol, lineHeight: 28 },
  off: { opacity: 0.35 },
  days: { gap: 8, paddingVertical: 2 },
  day: { width: 72, paddingVertical: 8, borderRadius: 10, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.white, alignItems: 'center' },
  daySelected: { backgroundColor: colors.petrol, borderColor: colors.petrol },
  dayOff: { opacity: 0.55 },
  dayName: { fontSize: 12, fontWeight: '600', color: colors.ink },
  dayNum: { fontSize: 20, fontWeight: '700', color: colors.ink },
  dayMonth: { fontSize: 11, color: colors.inkSoft },
  dayOpen: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  white: { color: colors.white },
  note: { fontSize: 14, color: colors.inkSoft, textAlign: 'center', paddingVertical: 8 },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slot: { minWidth: 92, flexGrow: 1, paddingVertical: 10, borderRadius: 999, borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center' },
  slotOpen: { borderColor: colors.petrol, backgroundColor: colors.mint },
  slotTaken: { borderColor: colors.line, backgroundColor: 'transparent' },
  slotSelected: { borderColor: colors.saffron, backgroundColor: colors.saffron },
  slotText: { fontSize: 15, fontWeight: '600', color: colors.petrol },
  slotTextTaken: { color: colors.inkSoft, textDecorationLine: 'line-through' },
  slotSuffix: { fontSize: 12, fontWeight: '500' },
});
