import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { colors, radius } from '../theme';

export function Brand() {
  return (
    <View style={styles.brand}>
      <View style={styles.brandMark}>
        <Text style={styles.brandMarkText}>+</Text>
      </View>
      <Text style={styles.brandText}>ميديكس</Text>
    </View>
  );
}

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: 'contained' | 'text' | 'outlined';
  color?: 'primary' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
};

export function Button({ title, onPress, variant = 'contained', color = 'primary', disabled, loading, style }: ButtonProps) {
  const main = color === 'danger' ? colors.signal : colors.petrol;
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === 'contained' && { backgroundColor: main },
        variant === 'outlined' && { borderWidth: 1, borderColor: main },
        pressed && { opacity: 0.8 },
        off && { opacity: 0.5 },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={variant === 'contained' ? colors.white : main} />
      ) : (
        <Text style={[styles.buttonText, { color: variant === 'contained' ? colors.white : main }]}>{title}</Text>
      )}
    </Pressable>
  );
}

type FieldProps = TextInputProps & { label: string; error?: string; helper?: string; secure?: boolean; ltr?: boolean };

export function Field({ label, error, helper, secure, ltr, style, ...props }: FieldProps) {
  const [show, setShow] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputWrap, !!error && { borderColor: colors.signal }]}>
        <TextInput
          {...props}
          secureTextEntry={secure && !show}
          placeholderTextColor={colors.inkSoft}
          style={[styles.input, ltr && styles.inputLtr, style]}
        />
        {secure && (
          <Pressable onPress={() => setShow((s) => !s)} hitSlop={10} accessibilityLabel={show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}>
            <Text style={styles.toggle}>{show ? 'إخفاء' : 'إظهار'}</Text>
          </Pressable>
        )}
      </View>
      {(error || helper) && <Text style={[styles.helper, !!error && { color: colors.signal }]}>{error || helper}</Text>}
    </View>
  );
}

export function Alert({ text, tone = 'error' }: { text: string; tone?: 'error' | 'warning' | 'info' }) {
  const bg = tone === 'error' ? colors.signalSoft : tone === 'warning' ? colors.saffronSoft : colors.mint;
  const fg = tone === 'error' ? colors.signal : tone === 'warning' ? '#8A5A12' : colors.petrol;
  return (
    <View style={[styles.alert, { backgroundColor: bg }]} accessibilityRole="alert">
      <Text style={[styles.alertText, { color: fg }]}>{text}</Text>
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Loader() {
  return (
    <View style={styles.loader}>
      <ActivityIndicator size="large" color={colors.petrol} />
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandMark: { width: 32, height: 32, borderRadius: 8, backgroundColor: colors.petrol, alignItems: 'center', justifyContent: 'center' },
  brandMarkText: { color: colors.white, fontSize: 22, fontWeight: '700', lineHeight: 26 },
  brandText: { fontSize: 22, fontWeight: '700', color: colors.petrol },
  button: { minHeight: 46, borderRadius: radius.sm, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 16, fontWeight: '600' },
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600', color: colors.ink, textAlign: 'left' },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.sm,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
  },
  input: { flex: 1, minHeight: 46, fontSize: 16, color: colors.ink, textAlign: 'right' },
  inputLtr: { writingDirection: 'ltr', textAlign: 'left' },
  toggle: { color: colors.petrol, fontWeight: '600', fontSize: 13 },
  helper: { fontSize: 12, color: colors.inkSoft, textAlign: 'left' },
  alert: { borderRadius: radius.sm, padding: 12 },
  alertText: { fontSize: 14, lineHeight: 22, textAlign: 'left' },
  card: { backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: 20 },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper },
});
