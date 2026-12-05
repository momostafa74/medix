import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';

export type Specialty = { id: string; parentId: string | null; nameAr: string; nameEn: string; slug: string; doctorCount: number };

export function useSpecialties() {
  return useQuery({
    queryKey: ['specialties'],
    queryFn: () => api.get<Specialty[]>('/specialties').then((r) => r.data),
    staleTime: 10 * 60_000,
  });
}

export type Governorate = { id: string; nameAr: string; cities: { id: string; nameAr: string; areas: { id: string; nameAr: string }[] }[] };

export function useLocationTree() {
  return useQuery({
    queryKey: ['locations', 'tree'],
    queryFn: () => api.get<Governorate[]>('/locations/tree').then((r) => r.data),
    staleTime: 60 * 60_000,
  });
}

/** Same invalidation set as the website after any appointment change. */
export function useInvalidateAppointments() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ['appointments'] });
    qc.invalidateQueries({ queryKey: ['dashboard'] });
    qc.invalidateQueries({ queryKey: ['availability'] });
  };
}
