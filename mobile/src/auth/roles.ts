import type { User } from './AuthProvider';

export const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: 'مدير النظام الأعلى',
  ADMIN: 'مدير',
  DOCTOR: 'طبيب',
  LAB_ADMIN: 'مدير معمل',
  LAB_STAFF: 'موظف معمل',
  RADIOLOGY_ADMIN: 'مدير مركز أشعة',
  RADIOLOGY_STAFF: 'موظف أشعة',
  PHARMACY_ADMIN: 'مدير صيدلية',
  PHARMACY_STAFF: 'موظف صيدلية',
  PATIENT: 'مريض',
  SUPPORT: 'دعم فني',
  ACCOUNTANT: 'محاسب',
};

export type Area = 'admin' | 'doctor' | 'lab' | 'radiology' | 'pharmacy' | 'patient';

/** Same landing logic as the website's homeFor(). */
export function areaFor(user: User): Area {
  const r = user.roles || [];
  if (r.some((x) => ['SUPER_ADMIN', 'ADMIN', 'SUPPORT', 'ACCOUNTANT'].includes(x))) return 'admin';
  if (r.includes('DOCTOR')) return 'doctor';
  if (r.some((x) => x.startsWith('LAB_'))) return 'lab';
  if (r.some((x) => x.startsWith('RADIOLOGY_'))) return 'radiology';
  if (r.some((x) => x.startsWith('PHARMACY_'))) return 'pharmacy';
  return 'patient';
}

export const AREA_TITLE: Record<Area, string> = {
  admin: 'لوحة الإدارة',
  doctor: 'لوحة الطبيب',
  lab: 'لوحة المعمل',
  radiology: 'لوحة مركز الأشعة',
  pharmacy: 'لوحة الصيدلية',
  patient: 'الرئيسية',
};

/** A menu entry. `perm` hides it when the user lacks the permission (the API enforces it regardless). */
export type NavItem = { key: string; label: string; perm?: string; group?: string };

const PATIENT: NavItem[] = [
  { key: 'patient.appointments', label: 'مواعيدي' },
  { key: 'patient.lab-orders', label: 'تحاليلي' },
  { key: 'patient.radiology', label: 'الأشعة' },
  { key: 'patient.prescriptions', label: 'روشتاتي' },
  { key: 'patient.pharmacy-orders', label: 'طلبات الصيدلية' },
  { key: 'patient.payments', label: 'مدفوعاتي' },
  { key: 'chat', label: 'الرسائل' },
  { key: 'doctors', label: 'ابحث عن طبيب' },
  { key: 'patient.medical-record', label: 'سجلي الطبي' },
  { key: 'patient.favorites', label: 'المفضلة' },
  { key: 'notifications', label: 'الإشعارات' },
  { key: 'patient.profile', label: 'بياناتي' },
];

const DOCTOR: NavItem[] = [
  { key: 'doctor.appointments', label: 'المواعيد' },
  { key: 'doctor.patients', label: 'المرضى' },
  { key: 'doctor.prescriptions', label: 'الروشتات' },
  { key: 'chat', label: 'الرسائل' },
  { key: 'doctor.schedule', label: 'جدول المواعيد' },
  { key: 'doctor.reports', label: 'التقارير' },
  { key: 'analytics', label: 'تحليلات الأداء' },
  { key: 'doctor.reviews', label: 'التقييمات' },
  { key: 'earnings', label: 'الإيرادات', perm: 'payments.read.provider' },
  { key: 'subscription', label: 'الاشتراك' },
  { key: 'doctor.profile', label: 'ملفي' },
  { key: 'notifications', label: 'الإشعارات' },
];

const providerTail = (group: string): NavItem[] => [
  { key: 'provider.team', label: 'فريق العمل', perm: 'provider.manage.own', group },
  { key: 'earnings', label: 'الإيرادات', perm: 'payments.read.provider', group },
  { key: 'analytics', label: 'تحليلات الأداء', perm: 'dashboard.provider', group },
  { key: 'subscription', label: 'الاشتراك', group },
  { key: 'provider.profile', label: 'الملف والفروع', group },
  { key: 'notifications', label: 'الإشعارات', group },
];

const LAB: NavItem[] = [
  { key: 'lab.orders', label: 'الطلبات' },
  { key: 'lab.catalog', label: 'التحاليل والباقات' },
  { key: 'chat', label: 'الرسائل' },
  { key: 'lab.settings', label: 'إعدادات الحجز', group: 'المعمل' },
  ...providerTail('المعمل'),
];

const RADIOLOGY: NavItem[] = [
  { key: 'radiology.bookings', label: 'الحجوزات' },
  { key: 'radiology.services', label: 'الخدمات والأسعار' },
  { key: 'chat', label: 'الرسائل' },
  { key: 'radiology.settings', label: 'الفروع والأجهزة', group: 'المركز' },
  ...providerTail('المركز'),
];

const PHARMACY: NavItem[] = [
  { key: 'pharmacy.orders', label: 'الطلبات' },
  { key: 'pharmacy.rx-verify', label: 'التحقق من روشتة', perm: 'prescriptions.verify' },
  { key: 'pharmacy.inventory', label: 'الأدوية والمخزون' },
  { key: 'chat', label: 'الرسائل' },
  { key: 'pharmacy.settings', label: 'التوصيل والمواعيد', group: 'الصيدلية' },
  ...providerTail('الصيدلية'),
];

const ADMIN: NavItem[] = [
  { key: 'admin.providers', label: 'اعتماد مقدمي الخدمة', perm: 'providers.read.any', group: 'مقدمو الخدمة' },
  { key: 'admin.doctors', label: 'الأطباء', perm: 'providers.read.any', group: 'مقدمو الخدمة' },
  { key: 'admin.specialties', label: 'التخصصات', perm: 'specialties.manage', group: 'مقدمو الخدمة' },
  { key: 'admin.medicines', label: 'دليل الأدوية', perm: 'medicines.manage', group: 'مقدمو الخدمة' },
  { key: 'admin.appointments', label: 'المواعيد', perm: 'appointments.read.any', group: 'التشغيل' },
  { key: 'admin.lab-orders', label: 'طلبات التحاليل', perm: 'lab.orders.read.any', group: 'التشغيل' },
  { key: 'admin.radiology-orders', label: 'حجوزات الأشعة', perm: 'radiology.orders.read.any', group: 'التشغيل' },
  { key: 'admin.pharmacy-orders', label: 'طلبات الصيدليات', perm: 'pharmacy.orders.read.any', group: 'التشغيل' },
  { key: 'admin.patients', label: 'المرضى', perm: 'users.read', group: 'التشغيل' },
  { key: 'chat', label: 'الرسائل والدعم', perm: 'chat.support', group: 'التشغيل' },
  { key: 'admin.reviews', label: 'التقييمات', perm: 'reviews.moderate', group: 'التشغيل' },
  { key: 'admin.reports', label: 'التقارير', perm: 'reports.read.any', group: 'التشغيل' },
  { key: 'admin.finance', label: 'نظرة مالية', perm: 'finance.read', group: 'المالية' },
  { key: 'admin.payments', label: 'المدفوعات', perm: 'finance.read', group: 'المالية' },
  { key: 'admin.subscriptions', label: 'الاشتراكات', perm: 'subscriptions.manage', group: 'المالية' },
  { key: 'admin.commissions', label: 'العمولات والمستحقات', perm: 'finance.read', group: 'المالية' },
  { key: 'admin.coupons', label: 'أكواد الخصم', perm: 'coupons.manage', group: 'المالية' },
  { key: 'admin.users', label: 'المستخدمون', perm: 'users.read', group: 'النظام' },
  { key: 'admin.system', label: 'إعدادات النظام', perm: 'settings.manage', group: 'النظام' },
  { key: 'notifications', label: 'الإشعارات', group: 'النظام' },
  { key: 'admin.analytics', label: 'التحليلات', perm: 'analytics.read', group: 'التحليلات والأمان' },
  { key: 'admin.security', label: 'مركز الأمان', perm: 'security.read', group: 'التحليلات والأمان' },
  { key: 'admin.audit-logs', label: 'سجل المراجعة', perm: 'audit.read', group: 'التحليلات والأمان' },
  { key: 'admin.system-health', label: 'صحة النظام', perm: 'system.health', group: 'التحليلات والأمان' },
];

const NAV: Record<Area, NavItem[]> = { patient: PATIENT, doctor: DOCTOR, lab: LAB, radiology: RADIOLOGY, pharmacy: PHARMACY, admin: ADMIN };

export function navFor(user: User): NavItem[] {
  return NAV[areaFor(user)].filter((i) => !i.perm || user.permissions.includes(i.perm));
}
