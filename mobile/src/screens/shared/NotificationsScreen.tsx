import React, { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { EmptyState, ErrorState, Tabs, common } from '../../components/common';
import { colors } from '../../theme';
import { fmtDateTime } from '../../utils/format';

type Notification = { id: string; title: string; body: string; createdAt: string; readAt: string | null };
type Page = { items: Notification[]; page: number; totalPages: number };

const FILTERS = { all: 'الكل', unread: 'غير المقروءة' };

export default function NotificationsScreen() {
  const [filter, setFilter] = useState<keyof typeof FILTERS>('all');
  const qc = useQueryClient();
  const q = useInfiniteQuery({
    queryKey: ['notifications', 'page', filter],
    queryFn: ({ pageParam }) => api.get<Page>(`/notifications?page=${pageParam}&pageSize=20${filter === 'unread' ? '&unreadOnly=true' : ''}`).then((r) => r.data),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
  });
  const invalidate = () => qc.invalidateQueries({ queryKey: ['notifications'] });
  const readAll = useMutation({ mutationFn: () => api.patch('/notifications/read-all'), onSuccess: invalidate });
  const readOne = useMutation({ mutationFn: (id: string) => api.patch(`/notifications/${id}/read`), onSuccess: invalidate });
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <View style={common.screen}>
      <View style={styles.top}>
        <Tabs value={filter} options={FILTERS} onChange={setFilter} />
        <Pressable onPress={() => readAll.mutate()} disabled={readAll.isPending} style={styles.readAll}>
          <Text style={styles.link}>تعليم الكل كمقروء</Text>
        </Pressable>
      </View>
      {q.error ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : q.isLoading ? (
        <ActivityIndicator color={colors.petrol} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(n) => n.id}
          refreshing={q.isRefetching && !q.isFetchingNextPage}
          onRefresh={q.refetch}
          onEndReached={() => q.hasNextPage && !q.isFetchingNextPage && q.fetchNextPage()}
          ListEmptyComponent={<EmptyState title="لا توجد إشعارات" body="هنا ستظهر تأكيدات الحجز والتذكيرات وأي تحديثات تخص حسابك." />}
          renderItem={({ item: n }) => (
            <View style={[styles.item, !n.readAt && styles.unread]}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={common.strong}>{n.title}</Text>
                <Text style={common.muted}>{n.body}</Text>
                <Text style={styles.time}>{fmtDateTime(n.createdAt)}</Text>
              </View>
              {!n.readAt && (
                <Pressable onPress={() => readOne.mutate(n.id)} hitSlop={8}>
                  <Text style={styles.link}>تعليم كمقروء</Text>
                </Pressable>
              )}
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { padding: 16, gap: 8 },
  readAll: { alignSelf: 'flex-end' },
  link: { color: colors.petrol, fontWeight: '600' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderBottomWidth: 1, borderBottomColor: colors.line, backgroundColor: colors.white },
  unread: { backgroundColor: colors.mint },
  time: { fontSize: 12, color: colors.inkSoft, textAlign: 'left' },
});
