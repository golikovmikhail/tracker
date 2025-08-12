import React, { useEffect, useMemo, useState } from 'react';
import { SafeAreaView, View, Text, Pressable, FlatList, Alert, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Subscription } from '@/types';
import { SubscriptionCard } from '@/components/SubscriptionCard';
import { SubscriptionForm } from '@/components/SubscriptionForm';
import { FREE_SUBSCRIPTION_LIMIT, ACCENT_COLOR } from '@/constants';
import { getSubscriptions, initDatabase, addSubscription, updateSubscription, deleteSubscription, getSubscriptionCount, getIsPremium, setIsPremium } from '@/storage';
import { totals } from '@/utils/calc';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export default function App() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editItem, setEditItem] = useState<Subscription | null>(null);
  const [isPremium, setPremium] = useState(false);
  const [isLoading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      await initDatabase();
      const list = await getSubscriptions();
      setSubscriptions(list);
      setPremium(await getIsPremium());
      setLoading(false);
    })();
  }, []);

  const summary = useMemo(() => totals(subscriptions), [subscriptions]);

  const handleAdd = async (input: any) => {
    if (!isPremium) {
      const currentCount = await getSubscriptionCount();
      if (currentCount >= FREE_SUBSCRIPTION_LIMIT) {
        Alert.alert('Лимит в бесплатной версии', `Доступно до ${FREE_SUBSCRIPTION_LIMIT} подписок. Перейдите на Premium, чтобы без ограничений.`);
        return;
      }
    }
    const created = await addSubscription(input);
    setSubscriptions((prev) => [created, ...prev]);
    setIsFormOpen(false);
  };

  const handleUpdate = async (sub: Subscription) => {
    const updated = await updateSubscription(sub);
    setSubscriptions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    setEditItem(null);
    setIsFormOpen(false);
  };

  const handleDelete = async (sub: Subscription) => {
    Alert.alert('Удалить подписку?', sub.serviceName, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: async () => {
          await deleteSubscription(sub.id);
          setSubscriptions((prev) => prev.filter((s) => s.id !== sub.id));
        }
      }
    ]);
  };

  const handleMarkPaid = async (sub: Subscription) => {
    const next = new Date(sub.nextPaymentDate);
    if (sub.period === 'week') next.setDate(next.getDate() + 7);
    if (sub.period === 'month') next.setMonth(next.getMonth() + 1);
    if (sub.period === 'year') next.setFullYear(next.getFullYear() + 1);
    const updated: Subscription = { ...sub, nextPaymentDate: next.toISOString() };
    await handleUpdate(updated);
  };

  const openCreate = () => {
    setEditItem(null);
    setIsFormOpen(true);
  };

  const openEdit = (sub: Subscription) => {
    setEditItem(sub);
    setIsFormOpen(true);
  };

  const togglePremium = async () => {
    const next = !isPremium;
    setPremium(next);
    await setIsPremium(next);
  };

  const exportCsv = async () => {
    const header = ['Service', 'Price', 'Currency', 'Period', 'Next Payment', 'Remind (days)'];
    const rows = subscriptions.map((s) => [s.serviceName, String(s.price), s.currency, s.period, new Date(s.nextPaymentDate).toISOString(), String(s.remindBeforeDays)]);
    const csv = [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const fileUri = FileSystem.documentDirectory + `subscriptions_${Date.now()}.csv`;
    await FileSystem.writeAsStringAsync(fileUri, csv, { encoding: FileSystem.EncodingType.UTF8 });
    if (Platform.OS !== 'web' && (await Sharing.isAvailableAsync())) {
      await Sharing.shareAsync(fileUri, { mimeType: 'text/csv', dialogTitle: 'Экспорт подписок' });
    } else {
      Alert.alert('CSV сохранён', fileUri);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ fontSize: 22, fontWeight: '700' }}>Подписки</Text>
          <Pressable onPress={openCreate} style={{ backgroundColor: ACCENT_COLOR, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center' }}>
            <Feather name="plus" size={18} color="#fff" />
            <Text style={{ color: '#fff', marginLeft: 6, fontWeight: '600' }}>Добавить</Text>
          </Pressable>
        </View>

        <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ fontSize: 16 }}>Итого / месяц: <Text style={{ fontWeight: '700' }}>{summary.monthly.toFixed(2)}</Text></Text>
          <Text style={{ fontSize: 16 }}>Итого / год: <Text style={{ fontWeight: '700' }}>{summary.yearly.toFixed(2)}</Text></Text>
        </View>

        {!isPremium && (
          <View style={{ marginTop: 8, backgroundColor: '#F3F4F6', padding: 10, borderRadius: 10 }}>
            <Text style={{ fontWeight: '600' }}>Бесплатная версия</Text>
            <Text style={{ color: '#4b5563' }}>Ограничение до {FREE_SUBSCRIPTION_LIMIT} подписок. Премиум: без рекламы, без ограничений, аналитика и экспорт CSV.</Text>
          </View>
        )}

        <View style={{ marginTop: 10, flexDirection: 'row' }}>
          <Pressable onPress={togglePremium} style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, backgroundColor: isPremium ? '#DCFCE7' : '#fee2e2', marginRight: 8 }}>
            <Text style={{ color: isPremium ? '#166534' : '#991b1b' }}>{isPremium ? 'Premium активирован' : 'Включить Premium (демо)'}</Text>
          </Pressable>
          {isPremium && (
            <Pressable onPress={exportCsv} style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, backgroundColor: '#DBEAFE' }}>
              <Text style={{ color: '#1D4ED8' }}>Экспорт CSV</Text>
            </Pressable>
          )}
        </View>
      </View>

      <FlatList
        contentContainerStyle={{ padding: 16 }}
        data={subscriptions}
        keyExtractor={(item) => String(item.id)}
        ListEmptyComponent={!isLoading ? <Text style={{ color: '#6b7280' }}>Добавьте свою первую подписку</Text> : null}
        renderItem={({ item }) => (
          <SubscriptionCard subscription={item} onMarkPaid={handleMarkPaid} onEdit={openEdit} onDelete={handleDelete} />
        )}
      />

      <SubscriptionForm
        visible={isFormOpen}
        onClose={() => {
          setEditItem(null);
          setIsFormOpen(false);
        }}
        initialValue={editItem}
        onSubmit={(payload) => (editItem ? handleUpdate(payload as Subscription) : handleAdd(payload))}
      />
    </SafeAreaView>
  );
}