export type AuthStackParams = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
};

export type AppStackParams = {
  Home: undefined;
  Section: { key: string; label: string };
  Account: undefined;
  Doctors: { specialtySlug?: string; specialtyName?: string } | undefined;
  Specialties: undefined;
  DoctorProfile: { key: string; name?: string };
  Appointments: undefined;
  Favorites: undefined;
  Notifications: undefined;
  PatientProfile: undefined;
};

/** Home menu entries that already have a real screen. Others open the placeholder. */
export const ROUTE_FOR_KEY: Partial<Record<string, keyof AppStackParams>> = {
  doctors: 'Doctors',
  'patient.appointments': 'Appointments',
  'patient.favorites': 'Favorites',
  'patient.profile': 'PatientProfile',
  notifications: 'Notifications',
};
