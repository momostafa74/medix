import React, { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View, ViewStyle } from 'react-native';
import { colors, radius } from '../theme';
import { errorMessage } from '../api/client';
import type { Tone } from '../utils/format';
import { Button } from './ui';

const TONES: Record<Tone, { bg: string; fg: string }> = {
  warning: { bg: colors.saffronSoft, fg: '#8A5A12' },
  primary: { bg: colors.mint, fg: colors.petrol },
  info: { bg: '#E6F0F7', fg: '#1F5F8B' },
  success: { bg: '#E3F2EA', fg: colors.success },
  default: { bg: '#EEF1F1', fg: colors.inkSoft },
  error: { bg: colors.signalSoft, fg: colors.signal },
};

export function Chip({ label, tone = 'default', style }: { label: string; tone?: Tone; style?: ViewStyle }) {
  const t = TONES[tone];
  return (
    <View style={[styles.chip, { backgroundColor: t.bg }, style]}>
      <Text style={[styles.chipText, { color: t.fg }]}>{label}</Text>
    </View>
  );
}

export function StatusChip({ value, map }: { value: string; map: Record<string, { label: string; tone: Tone }> }) {
  const s = map[value] || { label: value, tone: 'default' as Tone };
  return <Chip label={s.label} tone={s.tone} />;
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: React.ReactNode }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      {!!body && <Text style={styles.emptyBody}>{body}</Text>}
      {action}
    </View>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <View style={styles.empty}>
      <Text style={[styles.emptyTitle, { color: colors.signal }]}>{errorMessage(error)}</Text>
      {onRetry && <Button variant="outlined" title="إعادة المحاولة" onPress={onRetry} />}
    </View>
  );
}

export function Stars({ value, count }: { value?: number | null; count?: number | null }) {
  if (!count) return <Text style={styles.muted}>لا توجد تقييمات بعد</Text>;
  return (
    <Text style={styles.muted}>
      <Text style={{ color: colors.saffron }}>★ </Text>
      <Text style={styles.strong}>{Number(value).toFixed(1)}</Text> ({count} تقييم)
    </Text>
  );
}

/** Tappable 1..5 star input. */
export function StarInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <View style={styles.starRow}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable key={n} onPress={() => onChange(n)} hitSlop={6} accessibilityRole="button" accessibilityLabel={`${n} من 5`}>
          <Text style={[styles.starBig, { color: n <= value ? colors.saffron : colors.line }]}>★</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Horizontal tab strip (like MUI Tabs). */
export function Tabs<T extends string>({ value, options, onChange }: { value: T; options: Record<T, string>; onChange: (v: T) => void }) {
  return (
    <View style={styles.tabs}>
      {(Object.keys(options) as T[]).map((k) => {
        const on = k === value;
        return (
          <Pressable key={k} onPress={() => onChange(k)} style={[styles.tab, on && styles.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
            <Text style={[styles.tabText, on && styles.tabTextOn]}>{options[k]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Bottom-sheet style dialog. */
export function Sheet({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <Text style={styles.sheetTitle}>{title}</Text>
        {children}
      </View>
    </Modal>
  );
}

export type Option = { value: string; label: string };

/** A select field that opens a searchable list. */
export function Picker({ label, value, options, onChange, placeholder = '—', searchable }: { label: string; value: string; options: Option[]; onChange: (v: string) => void; placeholder?: string; searchable?: boolean }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const current = options.find((o) => o.value === value);
  const list = q ? options.filter((o) => o.label.includes(q)) : options;
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable style={styles.select} onPress={() => setOpen(true)} accessibilityRole="button">
        <Text style={[styles.selectText, !current && { color: colors.inkSoft }]}>{current?.label || placeholder}</Text>
        <Text style={styles.caret}>▾</Text>
      </Pressable>
      <Sheet visible={open} title={label} onClose={() => setOpen(false)}>
        {searchable && <TextInput value={q} onChangeText={setQ} placeholder="بحث" placeholderTextColor={colors.inkSoft} style={styles.search} />}
        <FlatList
          data={list}
          keyExtractor={(o) => o.value || '_'}
          style={{ maxHeight: 420 }}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <Pressable
              style={[styles.option, item.value === value && styles.optionOn]}
              onPress={() => {
                onChange(item.value);
                setOpen(false);
                setQ('');
              }}>
              <Text style={[styles.optionText, item.value === value && { color: colors.petrol, fontWeight: '700' }]}>{item.label}</Text>
            </Pressable>
          )}
        />
      </Sheet>
    </View>
  );
}

export function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={{ flex: 1 }}>{typeof children === 'string' ? <Text style={styles.rowValue}>{children}</Text> : children}</View>
    </View>
  );
}

export const common = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 16, gap: 12 },
  h2: { fontSize: 18, fontWeight: '700', color: colors.ink, textAlign: 'left' },
  body: { fontSize: 15, color: colors.ink, textAlign: 'left', lineHeight: 24 },
  muted: { fontSize: 14, color: colors.inkSoft, textAlign: 'left', lineHeight: 22 },
  strong: { fontWeight: '700', color: colors.ink },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});

const styles = StyleSheet.create({
  chip: { borderRadius: 16, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' },
  chipText: { fontSize: 12, fontWeight: '600' },
  empty: { alignItems: 'center', paddingVertical: 32, paddingHorizontal: 16, gap: 10 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: colors.ink, textAlign: 'center' },
  emptyBody: { fontSize: 14, color: colors.inkSoft, textAlign: 'center', lineHeight: 22 },
  muted: { fontSize: 14, color: colors.inkSoft, textAlign: 'left' },
  strong: { fontWeight: '700', color: colors.ink },
  starRow: { flexDirection: 'row', gap: 6 },
  starBig: { fontSize: 36 },
  tabs: { flexDirection: 'row', backgroundColor: colors.white, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line, padding: 3 },
  tab: { flex: 1, paddingVertical: 9, borderRadius: 6, alignItems: 'center' },
  tabOn: { backgroundColor: colors.petrol },
  tabText: { fontSize: 14, fontWeight: '600', color: colors.inkSoft },
  tabTextOn: { color: colors.white },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 16, gap: 12, maxHeight: '85%' },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: colors.ink, textAlign: 'left' },
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600', color: colors.ink, textAlign: 'left' },
  select: { flexDirection: 'row', alignItems: 'center', minHeight: 46, borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, backgroundColor: colors.white, paddingHorizontal: 12 },
  selectText: { flex: 1, fontSize: 16, color: colors.ink, textAlign: 'left' },
  caret: { color: colors.inkSoft, fontSize: 14 },
  search: { minHeight: 44, borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, paddingHorizontal: 12, fontSize: 16, color: colors.ink, textAlign: 'right' },
  option: { paddingVertical: 13, paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: colors.line },
  optionOn: { backgroundColor: colors.mint },
  optionText: { fontSize: 16, color: colors.ink, textAlign: 'left' },
  row: { flexDirection: 'row', gap: 12, paddingVertical: 6 },
  rowLabel: { minWidth: 110, fontSize: 14, color: colors.inkSoft, textAlign: 'left' },
  rowValue: { fontSize: 15, color: colors.ink, textAlign: 'left' },
});
