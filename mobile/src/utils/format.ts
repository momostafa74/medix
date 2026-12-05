import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/ar';

dayjs.extend(utc);
dayjs.extend(relativeTime);
dayjs.locale('ar');

/** Same helpers as the website (frontend/src/utils/format.js). Clinic times are shown in Cairo time. */
export const TZ = 'Africa/Cairo';

// dayjs's timezone plugin round-trips through toLocaleString() + new Date(string), which Hermes
// can't parse (→ "Invalid Date"). Hermes does support formatToParts, so derive Cairo's UTC offset
// (DST-aware) from that and apply it with dayjs's utcOffset().
const cairoParts = new Intl.DateTimeFormat('en-US', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});
function cairoOffsetMinutes(date: Date): number {
  const p = Object.fromEntries(cairoParts.formatToParts(date).map((x) => [x.type, x.value]));
  const wall = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour) % 24, Number(p.minute), Number(p.second));
  return Math.round((wall - Math.floor(date.getTime() / 1000) * 1000) / 60000);
}
export const inTz = (d: string | Date = new Date()) => {
  const date = typeof d === 'string' ? new Date(d) : d;
  return dayjs(date).utcOffset(cairoOffsetMinutes(date));
};
/** Cairo calendar date as YYYY-MM-DD with Latin digits (the API rejects Arabic-Indic digits). */
export const cairoISODate = (addDays = 0) => inTz(new Date()).add(addDays, 'day').locale('en').format('YYYY-MM-DD');

export const fmtDate = (d?: string | null) => (d ? inTz(d).format('dddd D MMMM YYYY') : '—');
export const fmtShortDate = (d?: string | null) => (d ? inTz(d).format('D MMM YYYY') : '—');
export const fmtTime = (d?: string | null) => (d ? inTz(d).format('h:mm A').replace('AM', 'ص').replace('PM', 'م') : '—');
export const fmtDateTime = (d?: string | null) => (d ? `${fmtShortDate(d)} • ${fmtTime(d)}` : '—');
export const fmtRelative = (d?: string | null) => (d ? dayjs(d).fromNow() : '');
export const fmtHHmm = (hhmm?: string | null) => {
  if (!hhmm) return '—';
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 && h < 24 ? 'م' : 'ص';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
};
export const fmtMoney = (n?: number | string | null) =>
  n === null || n === undefined ? '—' : `${Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 })} ج.م`;
export const todayISO = () => cairoISODate(0);
export const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

/** Isolate Latin text (phone, email, codes) so the RTL layout keeps "+" and digits in order. */
export const ltr = (s?: string | null) => (s ? `⁦${s}⁩` : '');

/** Build a query string from an object, skipping empty values (same as the website's qs()). */
export const qs = (obj: Record<string, unknown> = {}) => {
  const parts: string[] = [];
  Object.entries(obj).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) return;
    parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(Array.isArray(v) ? v.join(',') : String(v))}`);
  });
  return parts.length ? `?${parts.join('&')}` : '';
};

export type Tone = 'warning' | 'primary' | 'info' | 'success' | 'default' | 'error';

export const APPOINTMENT_STATUS: Record<string, { label: string; tone: Tone }> = {
  PENDING: { label: 'بانتظار التأكيد', tone: 'warning' },
  CONFIRMED: { label: 'مؤكد', tone: 'primary' },
  CHECKED_IN: { label: 'تم الحضور', tone: 'info' },
  IN_PROGRESS: { label: 'جاري الكشف', tone: 'info' },
  COMPLETED: { label: 'مكتمل', tone: 'success' },
  CANCELLED: { label: 'ملغي', tone: 'default' },
  NO_SHOW: { label: 'لم يحضر', tone: 'error' },
  RESCHEDULED: { label: 'تم تغيير الموعد', tone: 'default' },
};
export const APPOINTMENT_TYPE: Record<string, string> = { CLINIC: 'في العيادة', ONLINE: 'أونلاين', HOME: 'زيارة منزلية' };
export const PROVIDER_TYPE: Record<string, string> = {
  DOCTOR: 'طبيب',
  LABORATORY: 'معمل تحاليل',
  RADIOLOGY: 'مركز أشعة',
  PHARMACY: 'صيدلية',
  HOSPITAL: 'مستشفى',
  HOME_CARE: 'رعاية منزلية',
};
export const LANGUAGES: Record<string, string> = { ar: 'العربية', en: 'الإنجليزية', fr: 'الفرنسية', de: 'الألمانية' };
export const GENDER: Record<string, string> = { MALE: 'ذكر', FEMALE: 'أنثى' };
