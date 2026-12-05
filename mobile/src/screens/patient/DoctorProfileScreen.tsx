import React, { useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errorCode, errorMessage } from '../../api/client';
import { useAuth } from '../../auth/AuthProvider';
import { Chip, EmptyState, ErrorState, Sheet, Stars, Tabs, common } from '../../components/common';
import { Alert, Button, Card } from '../../components/ui';
import SlotPicker, { Slot } from '../../components/SlotPicker';
import { colors, radius } from '../../theme';
import { APPOINTMENT_TYPE, DAYS, LANGUAGES, fmtDate, fmtHHmm, fmtMoney, fmtShortDate, fmtTime, ltr } from '../../utils/format';
import { Initials } from './DoctorsScreen';
import type { AppStackParams } from '../../navigation/types';

type Props = NativeStackScreenProps<AppStackParams, 'DoctorProfile'>;

type Branch = { id: string; name: string; address: string; city?: { nameAr: string } | null; area?: { nameAr: string } | null };
type Doctor = {
  id: string;
  providerId: string;
  displayName: string;
  fullName: string;
  licenseVerified?: boolean;
  verificationStatus: string;
  specialties: { nameAr: string }[];
  primarySpecialty?: { nameAr: string } | null;
  ratingAvg?: number | null;
  ratingCount?: number | null;
  experienceYears?: number | null;
  languages?: string[];
  bio?: string | null;
  qualifications?: string | null;
  branches: Branch[];
  workingHours: { branchId: string | null; dayOfWeek: number; start: string; end: string; type: string }[];
  services?: { id: string; name: string; price: number }[];
  reviews?: Review[];
  consultationPrice: number;
  onlinePrice?: number | null;
  homeVisitPrice?: number | null;
  onlineAvailable: boolean;
  homeVisitAvailable: boolean;
  whatsappNumber?: string | null;
  bookingHorizonDays?: number;
  cancellationWindowHours?: number;
};
type Review = { id: string; patientName: string; rating: number; comment?: string | null; createdAt: string };
type Booked = { id: string; code: string; status: string; startAt: string; finalPrice: number; discount?: number };

export default function DoctorProfileScreen({ route, navigation }: Props) {
  const { key } = route.params;
  const { user } = useAuth();
  const qc = useQueryClient();
  const [type, setType] = useState('CLINIC');
  const [slot, setSlot] = useState<Slot | null>(null);
  const [notes, setNotes] = useState('');
  const [homeAddress, setHomeAddress] = useState('');
  const [booked, setBooked] = useState<Booked | null>(null);
  const [bookErr, setBookErr] = useState('');

  const { data: d, isLoading, error, refetch } = useQuery({
    queryKey: ['doctor', key],
    queryFn: () => api.get<Doctor>(`/doctors/${encodeURIComponent(key)}`).then((r) => r.data),
  });
  const isPatient = !!user?.patientId;
  const { data: favIds = [] } = useQuery({
    queryKey: ['favorites', 'ids'],
    queryFn: () => api.get<string[]>('/favorites/ids').then((r) => r.data),
    enabled: isPatient,
  });
  const isFav = !!d && favIds.includes(d.providerId);

  const fav = useMutation({
    mutationFn: () => (isFav ? api.delete(`/favorites/${d!.providerId}`) : api.put(`/favorites/${d!.providerId}`)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['favorites'] }),
  });

  const book = useMutation({
    mutationFn: () =>
      api
        .post<Booked>('/appointments', {
          doctorId: d!.id,
          startAt: slot!.startAt,
          type,
          notes: notes || undefined,
          homeAddress: type === 'HOME' ? homeAddress : undefined,
        })
        .then((r) => r.data),
    onSuccess: (a) => {
      setBooked(a);
      setSlot(null);
      setNotes('');
      setBookErr('');
      qc.invalidateQueries({ queryKey: ['availability', d!.id] });
      qc.invalidateQueries({ queryKey: ['appointments'] });
    },
    onError: (e) => {
      setBookErr(errorMessage(e));
      if (errorCode(e) === 'SLOT_UNAVAILABLE') {
        setSlot(null);
        qc.invalidateQueries({ queryKey: ['availability', d!.id] });
      }
    },
  });

  if (error) {
    const notFound = (error as { response?: { status?: number } }).response?.status === 404;
    return notFound ? <EmptyState title="الطبيب غير موجود" body="ربما تم إيقاف هذا الحساب أو الرابط غير صحيح." /> : <ErrorState error={error} onRetry={refetch} />;
  }
  if (isLoading || !d) return <ActivityIndicator color={colors.petrol} style={{ marginTop: 40 }} />;

  const types = ['CLINIC', d.onlineAvailable && 'ONLINE', d.homeVisitAvailable && 'HOME'].filter(Boolean) as string[];
  const price = type === 'ONLINE' ? d.onlinePrice ?? d.consultationPrice : type === 'HOME' ? d.homeVisitPrice ?? d.consultationPrice : d.consultationPrice;
  const branchById = Object.fromEntries(d.branches.map((b) => [b.id, b]));
  const pickedBranch = slot?.branchId ? branchById[slot.branchId] : null;
  const typeOptions = Object.fromEntries(types.map((t) => [t, APPOINTMENT_TYPE[t]])) as Record<string, string>;

  return (
    <ScrollView style={common.screen} contentContainerStyle={common.content} keyboardShouldPersistTaps="handled">
      {d.verificationStatus !== 'APPROVED' && <Alert tone="warning" text="هذا الملف غير ظاهر للمرضى حتى تتم مراجعته واعتماده." />}

      <Card style={styles.gap}>
        <View style={styles.headRow}>
          <Initials name={d.fullName || d.displayName} size={76} />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={styles.name}>
              {d.displayName}
              {d.licenseVerified ? <Text style={{ color: colors.petrol }}> ✓</Text> : null}
            </Text>
            <Text style={common.muted}>{d.specialties.map((s) => s.nameAr).join('، ')}</Text>
            <Stars value={d.ratingAvg} count={d.ratingCount} />
          </View>
        </View>
        <View style={common.wrap}>
          {!!d.experienceYears && <Chip label={`خبرة ${d.experienceYears} سنة`} tone="primary" />}
          {!!d.languages?.length && <Chip label={`يتحدث: ${d.languages.map((l) => LANGUAGES[l] || l).join('، ')}`} />}
        </View>
        <View style={styles.actions}>
          {isPatient && (
            <Button
              variant="outlined"
              title={isFav ? '♥ في المفضلة' : '♡ أضف للمفضلة'}
              color={isFav ? 'danger' : 'primary'}
              loading={fav.isPending}
              onPress={() => fav.mutate()}
              style={{ flex: 1 }}
            />
          )}
          {!!d.whatsappNumber && (
            <Button
              variant="outlined"
              title="واتساب"
              onPress={() => Linking.openURL(`https://wa.me/${d.whatsappNumber!.replace(/\D/g, '')}?text=${encodeURIComponent(`مرحباً، أريد حجز موعد مع ${d.displayName}`)}`)}
              style={{ flex: 1 }}
            />
          )}
        </View>
      </Card>

      {/* Booking */}
      <Card style={styles.gap}>
        <Text style={common.h2}>احجز موعدك</Text>
        {types.length > 1 && (
          <Tabs
            value={type}
            options={typeOptions}
            onChange={(v) => {
              setType(v);
              setSlot(null);
            }}
          />
        )}
        <View style={styles.priceBox}>
          <Text style={common.body}>سعر الكشف</Text>
          <Text style={styles.price}>{fmtMoney(price)}</Text>
        </View>
        <SlotPicker doctorId={d.id} type={type} value={slot} onChange={setSlot} horizonDays={d.bookingHorizonDays} />
        {slot && (
          <View style={styles.gap}>
            <View style={styles.ticket}>
              <Text style={common.strong}>
                {fmtDate(slot.startAt)} — {fmtTime(slot.startAt)}
              </Text>
              {pickedBranch && (
                <Text style={common.muted}>
                  {pickedBranch.name} • {pickedBranch.address}
                </Text>
              )}
            </View>
            {type === 'HOME' && (
              <Input label="عنوان الزيارة بالتفصيل" value={homeAddress} onChangeText={setHomeAddress} />
            )}
            <Input label="سبب الزيارة أو ملاحظات للطبيب (اختياري)" value={notes} onChangeText={setNotes} maxLength={1000} />
            {!!bookErr && <Alert text={bookErr} />}
            {isPatient ? (
              <Button
                title={book.isPending ? 'جاري الحجز…' : 'تأكيد الحجز'}
                loading={book.isPending}
                disabled={type === 'HOME' && homeAddress.trim().length < 5}
                onPress={() => book.mutate()}
              />
            ) : (
              <Alert tone="info" text="الحجز متاح لحسابات المرضى فقط." />
            )}
            {d.cancellationWindowHours !== undefined && (
              <Text style={common.muted}>يمكنك الإلغاء أو تغيير الموعد حتى {d.cancellationWindowHours} ساعة قبل الكشف.</Text>
            )}
          </View>
        )}
      </Card>

      {!!d.bio && (
        <Card style={styles.gap}>
          <Text style={common.h2}>عن الطبيب</Text>
          <Text style={common.body}>{d.bio}</Text>
          {!!d.qualifications && (
            <>
              <Text style={[common.h2, { fontSize: 16 }]}>المؤهلات</Text>
              <Text style={common.muted}>{d.qualifications}</Text>
            </>
          )}
        </Card>
      )}

      <Card style={styles.gap}>
        <Text style={common.h2}>العيادات ومواعيد العمل</Text>
        {d.branches.map((b) => (
          <View key={b.id} style={{ gap: 4 }}>
            <Text style={common.strong}>{b.name}</Text>
            <Text style={common.muted}>📍 {[b.address, b.area?.nameAr, b.city?.nameAr].filter(Boolean).join('، ')}</Text>
            {d.workingHours
              .filter((h) => h.branchId === b.id)
              .map((h, i) => (
                <View key={i} style={common.rowBetween}>
                  <Text style={common.body}>{DAYS[h.dayOfWeek]}</Text>
                  <Text style={common.body}>
                    {fmtHHmm(h.start)} – {fmtHHmm(h.end)}
                  </Text>
                </View>
              ))}
          </View>
        ))}
        {d.workingHours.some((h) => h.type !== 'CLINIC') && (
          <View style={{ gap: 2 }}>
            <Text style={common.strong}>مواعيد الأونلاين والزيارات المنزلية</Text>
            {d.workingHours
              .filter((h) => h.type !== 'CLINIC')
              .map((h, i) => (
                <Text key={i} style={common.muted}>
                  {APPOINTMENT_TYPE[h.type]}: {DAYS[h.dayOfWeek]} {fmtHHmm(h.start)} – {fmtHHmm(h.end)}
                </Text>
              ))}
          </View>
        )}
      </Card>

      {!!d.services?.length && (
        <Card style={styles.gap}>
          <Text style={common.h2}>الخدمات والأسعار</Text>
          {d.services.map((s) => (
            <View key={s.id} style={common.rowBetween}>
              <Text style={common.body}>{s.name}</Text>
              <Text style={common.strong}>{fmtMoney(s.price)}</Text>
            </View>
          ))}
        </Card>
      )}

      <Reviews providerId={d.providerId} initial={d.reviews || []} total={d.ratingCount || 0} />

      <Sheet visible={!!booked} title={booked?.status === 'CONFIRMED' ? 'تم تأكيد حجزك ✓' : 'تم إرسال طلب الحجز ✓'} onClose={() => setBooked(null)}>
        {booked && (
          <View style={styles.gap}>
            <Text style={common.body}>
              {fmtDate(booked.startAt)} — {fmtTime(booked.startAt)}
            </Text>
            <Text style={common.muted}>رقم الحجز: {ltr(booked.code)}</Text>
            {booked.status === 'PENDING' && <Text style={common.muted}>سيصلك إشعار عند تأكيد الطبيب للموعد.</Text>}
            <Text style={common.body}>
              المطلوب: <Text style={common.strong}>{fmtMoney(booked.finalPrice)}</Text>
            </Text>
            <Button
              title="مواعيدي"
              onPress={() => {
                setBooked(null);
                navigation.navigate('Appointments');
              }}
            />
            <Button variant="text" title="إغلاق" onPress={() => setBooked(null)} />
          </View>
        )}
      </Sheet>
    </ScrollView>
  );
}

function Input({ label, ...props }: React.ComponentProps<typeof TextInput> & { label: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput {...props} multiline placeholderTextColor={colors.inkSoft} style={styles.textarea} />
    </View>
  );
}

function Reviews({ providerId, initial, total }: { providerId: string; initial: Review[]; total: number }) {
  const [size, setSize] = useState(5);
  const { data } = useQuery({
    queryKey: ['reviews', providerId, size],
    queryFn: () => api.get<{ items: Review[] }>(`/providers/${providerId}/reviews?page=1&pageSize=${size}`).then((r) => r.data),
    enabled: size > 5,
    placeholderData: (prev) => prev,
  });
  const items = data?.items || initial;
  return (
    <Card style={styles.gap}>
      <Text style={common.h2}>آراء المرضى{total ? ` (${total})` : ''}</Text>
      {items.length === 0 ? (
        <Text style={common.muted}>لا توجد تقييمات بعد. التقييم متاح فقط للمرضى بعد إتمام الكشف.</Text>
      ) : (
        <>
          {items.map((r) => (
            <View key={r.id} style={{ gap: 2 }}>
              <View style={common.rowBetween}>
                <Text style={common.strong}>{r.patientName}</Text>
                <Text style={common.muted}>{fmtShortDate(r.createdAt)}</Text>
              </View>
              <Text style={{ color: colors.saffron, letterSpacing: 2, textAlign: 'left' }}>
                {'★'.repeat(r.rating)}
                <Text style={{ color: colors.line }}>{'★'.repeat(5 - r.rating)}</Text>
              </Text>
              {!!r.comment && <Text style={common.body}>{r.comment}</Text>}
            </View>
          ))}
          {items.length < total && (
            <Pressable onPress={() => setSize((s) => Math.min(s + 10, 100))}>
              <Text style={{ color: colors.petrol, fontWeight: '600', textAlign: 'left' }}>عرض المزيد</Text>
            </Pressable>
          )}
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  gap: { gap: 12 },
  headRow: { flexDirection: 'row', gap: 14 },
  name: { fontSize: 20, fontWeight: '700', color: colors.ink, textAlign: 'left' },
  actions: { flexDirection: 'row', gap: 8 },
  priceBox: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: colors.mint, borderRadius: radius.sm, padding: 12 },
  price: { fontSize: 17, fontWeight: '700', color: colors.petrol },
  ticket: { padding: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.saffron, borderRadius: 10, backgroundColor: colors.saffronSoft, gap: 4 },
  label: { fontSize: 14, fontWeight: '600', color: colors.ink, textAlign: 'left' },
  textarea: { minHeight: 70, borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, backgroundColor: colors.white, padding: 12, fontSize: 16, color: colors.ink, textAlign: 'right', textAlignVertical: 'top' },
});
