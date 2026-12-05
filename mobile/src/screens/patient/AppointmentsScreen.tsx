import React, { useState } from 'react';
import { ActivityIndicator, FlatList, Linking, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage } from '../../api/client';
import { useInvalidateAppointments } from '../../api/queries';
import { Chip, EmptyState, ErrorState, Sheet, StarInput, StatusChip, Tabs, common } from '../../components/common';
import { Alert, Button, Card } from '../../components/ui';
import SlotPicker, { Slot } from '../../components/SlotPicker';
import { colors, radius } from '../../theme';
import { APPOINTMENT_STATUS, APPOINTMENT_TYPE, fmtDate, fmtMoney, fmtTime, ltr, qs } from '../../utils/format';
import type { AppStackParams } from '../../navigation/types';

type Props = NativeStackScreenProps<AppStackParams, 'Appointments'>;

export type Appointment = {
  id: string;
  code: string;
  status: string;
  type: string;
  startAt: string;
  doctorId: string;
  providerId: string;
  finalPrice: number;
  discount?: number;
  paymentStatus?: string;
  homeAddress?: string | null;
  cancelReason?: string | null;
  canCancel?: boolean;
  canReschedule?: boolean;
  provider?: { nameAr: string; whatsappNumber?: string | null };
  specialty?: { nameAr: string } | null;
  branch?: { name: string; address: string } | null;
};
type Page = { items: Appointment[]; page: number; totalPages: number };

const TABS = { upcoming: 'القادمة', past: 'السابقة', cancelled: 'الملغاة' };
type Tab = keyof typeof TABS;

/** Same filters the website's "مواعيدي" page sends. */
const PARAMS: Record<Tab, Record<string, unknown>> = {
  upcoming: { when: 'upcoming', status: ['PENDING', 'CONFIRMED', 'CHECKED_IN', 'IN_PROGRESS'], sortDir: 'asc' },
  past: { when: 'past', status: ['COMPLETED', 'NO_SHOW', 'CONFIRMED', 'PENDING'], sortDir: 'desc' },
  cancelled: { status: ['CANCELLED', 'RESCHEDULED'], sortDir: 'desc' },
};

export default function AppointmentsScreen({ navigation }: Props) {
  const [tab, setTab] = useState<Tab>('upcoming');
  const [cancel, setCancel] = useState<Appointment | null>(null);
  const [resched, setResched] = useState<Appointment | null>(null);
  const [review, setReview] = useState<Appointment | null>(null);

  const q = useInfiniteQuery({
    queryKey: ['appointments', 'patient', tab],
    queryFn: ({ pageParam }) => api.get<Page>(`/appointments${qs({ scope: 'patient', ...PARAMS[tab], page: pageParam, pageSize: 10 })}`).then((r) => r.data),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
  });
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <View style={common.screen}>
      <View style={styles.top}>
        <Tabs value={tab} options={TABS} onChange={setTab} />
      </View>
      {q.error ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : q.isLoading ? (
        <ActivityIndicator color={colors.petrol} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(a) => a.id}
          contentContainerStyle={common.content}
          refreshing={q.isRefetching && !q.isFetchingNextPage}
          onRefresh={q.refetch}
          onEndReached={() => q.hasNextPage && !q.isFetchingNextPage && q.fetchNextPage()}
          onEndReachedThreshold={0.4}
          ListFooterComponent={q.isFetchingNextPage ? <ActivityIndicator color={colors.petrol} /> : undefined}
          ListEmptyComponent={
            <EmptyState
              title={tab === 'upcoming' ? 'لا توجد مواعيد قادمة' : 'لا توجد مواعيد'}
              action={tab === 'upcoming' ? <Button title="احجز موعد" onPress={() => navigation.navigate('Doctors')} /> : undefined}
            />
          }
          renderItem={({ item: a }) => (
            <Card style={styles.card}>
              <View style={common.rowBetween}>
                <Text style={[common.h2, { flex: 1 }]}>{a.provider?.nameAr}</Text>
                <StatusChip value={a.status} map={APPOINTMENT_STATUS} />
              </View>
              <Text style={common.muted}>
                {a.specialty?.nameAr ? `${a.specialty.nameAr} • ` : ''}
                {APPOINTMENT_TYPE[a.type]}
              </Text>
              <Text style={styles.when}>
                {fmtDate(a.startAt)} — {fmtTime(a.startAt)}
              </Text>
              {a.branch && (
                <Text style={common.muted}>
                  📍 {a.branch.name} — {a.branch.address}
                </Text>
              )}
              {!!a.homeAddress && <Text style={common.muted}>عنوان الزيارة: {a.homeAddress}</Text>}
              <View style={[common.wrap, { alignItems: 'center' }]}>
                <Text style={common.muted}>
                  رقم الحجز {ltr(a.code)} • {fmtMoney(a.finalPrice)}
                  {Number(a.discount) > 0 ? ` (بعد خصم ${fmtMoney(a.discount)})` : ''}
                </Text>
                {a.paymentStatus === 'PAID' && <Chip label="مدفوع" tone="success" />}
                {a.paymentStatus === 'REFUNDED' && <Chip label="تم الاسترداد" />}
              </View>
              {!!a.cancelReason && <Text style={[common.muted, { color: colors.signal }]}>سبب الإلغاء: {a.cancelReason}</Text>}
              <View style={styles.actions}>
                {a.canReschedule && <Button variant="outlined" title="تغيير الموعد" onPress={() => setResched(a)} style={styles.action} />}
                {a.canCancel && <Button variant="outlined" color="danger" title="إلغاء" onPress={() => setCancel(a)} style={styles.action} />}
                {a.status === 'COMPLETED' && <Button variant="outlined" title="قيّم الزيارة" onPress={() => setReview(a)} style={styles.action} />}
                {!!a.provider?.whatsappNumber && ['PENDING', 'CONFIRMED'].includes(a.status) && (
                  <Button
                    variant="text"
                    title="واتساب العيادة"
                    onPress={() => Linking.openURL(`https://wa.me/${a.provider!.whatsappNumber!.replace(/\D/g, '')}`)}
                    style={styles.action}
                  />
                )}
              </View>
              {!a.canCancel && ['PENDING', 'CONFIRMED'].includes(a.status) && new Date(a.startAt) > new Date() && (
                <Text style={common.muted}>انتهت مهلة الإلغاء/التغيير — تواصل مع العيادة</Text>
              )}
            </Card>
          )}
        />
      )}
      <CancelSheet appointment={cancel} onClose={() => setCancel(null)} />
      <RescheduleSheet appointment={resched} onClose={() => setResched(null)} />
      <ReviewSheet appointment={review} onClose={() => setReview(null)} />
    </View>
  );
}

function CancelSheet({ appointment, onClose }: { appointment: Appointment | null; onClose: () => void }) {
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  const invalidate = useInvalidateAppointments();
  const m = useMutation({
    mutationFn: () => api.patch(`/appointments/${appointment!.id}/cancel`, { reason: reason || undefined }),
    onSuccess: () => {
      invalidate();
      setReason('');
      onClose();
    },
    onError: (e) => setErr(errorMessage(e)),
  });
  return (
    <Sheet visible={!!appointment} title="إلغاء الموعد" onClose={onClose}>
      {appointment && (
        <Text style={common.body}>
          موعد {fmtDate(appointment.startAt)} الساعة {fmtTime(appointment.startAt)} سيتم إلغاؤه ويصبح متاحاً لغيرك.
        </Text>
      )}
      <TextInput value={reason} onChangeText={setReason} placeholder="سبب الإلغاء (اختياري)" placeholderTextColor={colors.inkSoft} multiline style={styles.textarea} />
      {!!err && <Alert text={err} />}
      <Button title="إلغاء الموعد" color="danger" loading={m.isPending} onPress={() => m.mutate()} />
      <Button variant="text" title="تراجع" onPress={onClose} />
    </Sheet>
  );
}

function RescheduleSheet({ appointment, onClose }: { appointment: Appointment | null; onClose: () => void }) {
  const [slot, setSlot] = useState<Slot | null>(null);
  const [err, setErr] = useState('');
  const invalidate = useInvalidateAppointments();
  const close = () => {
    setSlot(null);
    setErr('');
    onClose();
  };
  const m = useMutation({
    mutationFn: () => api.patch(`/appointments/${appointment!.id}/reschedule`, { startAt: slot!.startAt }),
    onSuccess: () => {
      invalidate();
      close();
    },
    onError: (e) => {
      setErr(errorMessage(e));
      setSlot(null);
      invalidate();
    },
  });
  return (
    <Sheet visible={!!appointment} title="تغيير موعد الحجز" onClose={close}>
      {appointment && (
        <ScrollView contentContainerStyle={{ gap: 12 }}>
          <Text style={common.muted}>
            الموعد الحالي: {fmtDate(appointment.startAt)} — {fmtTime(appointment.startAt)}
          </Text>
          <SlotPicker doctorId={appointment.doctorId} type={appointment.type} value={slot} onChange={setSlot} />
          {slot && <Alert tone="info" text={`الموعد الجديد: ${fmtDate(slot.startAt)} — ${fmtTime(slot.startAt)}`} />}
          {!!err && <Alert text={err} />}
          <Button title="تأكيد الموعد الجديد" disabled={!slot} loading={m.isPending} onPress={() => m.mutate()} />
          <Button variant="text" title="تراجع" onPress={close} />
        </ScrollView>
      )}
    </Sheet>
  );
}

function ReviewSheet({ appointment, onClose }: { appointment: Appointment | null; onClose: () => void }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [err, setErr] = useState('');
  const invalidate = useInvalidateAppointments();
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: () => api.post('/reviews', { appointmentId: appointment!.id, rating, comment: comment || undefined }),
    onSuccess: () => {
      invalidate();
      qc.invalidateQueries({ queryKey: ['doctor'] });
      setComment('');
      onClose();
    },
    onError: (e) => setErr(errorMessage(e)),
  });
  return (
    <Sheet visible={!!appointment} title="قيّم زيارتك" onClose={onClose}>
      <Text style={common.muted}>{appointment?.provider?.nameAr}</Text>
      <StarInput value={rating} onChange={setRating} />
      <TextInput value={comment} onChangeText={setComment} placeholder="تعليقك (اختياري)" placeholderTextColor={colors.inkSoft} multiline maxLength={1000} style={styles.textarea} />
      <Text style={common.muted}>يظهر اسمك الأول فقط مع التقييم.</Text>
      {!!err && <Alert text={err} />}
      <Button title="إرسال التقييم" loading={m.isPending} onPress={() => m.mutate()} />
      <Button variant="text" title="لاحقاً" onPress={onClose} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  top: { padding: 16, paddingBottom: 0 },
  card: { gap: 6, padding: 16 },
  when: { fontSize: 16, fontWeight: '700', color: colors.ink, textAlign: 'left', marginTop: 4 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  action: { minHeight: 40, paddingHorizontal: 14 },
  textarea: { minHeight: 70, borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, padding: 12, fontSize: 16, color: colors.ink, textAlign: 'right', textAlignVertical: 'top' },
});
