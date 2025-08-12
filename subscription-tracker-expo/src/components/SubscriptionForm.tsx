import React, { useMemo, useState } from 'react';
import { Modal, View, Text, TextInput, Pressable, FlatList } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { BillingPeriod, NewSubscriptionInput, Subscription } from '@/types';
import { SERVICE_SUGGESTIONS } from '@/suggestions';
import { DEFAULT_REMIND_DAYS } from '@/constants';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSubmit: (input: NewSubscriptionInput | (Subscription & { id?: number })) => void;
  initialValue?: Subscription | null;
}

const periods: Array<{ key: BillingPeriod; label: string }> = [
  { key: 'week', label: 'Неделя' },
  { key: 'month', label: 'Месяц' },
  { key: 'year', label: 'Год' }
];

export const SubscriptionForm: React.FC<Props> = ({ visible, onClose, onSubmit, initialValue = null }) => {
  const [serviceName, setServiceName] = useState(initialValue?.serviceName ?? '');
  const [iconName, setIconName] = useState<string | null>(initialValue?.iconName ?? null);
  const [price, setPrice] = useState(String(initialValue?.price ?? ''));
  const [currency, setCurrency] = useState(initialValue?.currency ?? 'USD');
  const [period, setPeriod] = useState<BillingPeriod>(initialValue?.period ?? 'month');
  const [nextPaymentDate, setNextPaymentDate] = useState(initialValue?.nextPaymentDate ? initialValue.nextPaymentDate.slice(0, 10) : '');
  const [remindBeforeDays, setRemindBeforeDays] = useState(String(initialValue?.remindBeforeDays ?? DEFAULT_REMIND_DAYS));

  const suggestions = useMemo(() => {
    if (!serviceName) return SERVICE_SUGGESTIONS.slice(0, 5);
    const q = serviceName.toLowerCase();
    return SERVICE_SUGGESTIONS.filter((s) => s.name.toLowerCase().includes(q)).slice(0, 5);
  }, [serviceName]);

  const isValid = () => {
    return (
      serviceName.trim().length > 0 &&
      !Number.isNaN(Number(price)) &&
      Number(price) > 0 &&
      currency.trim().length >= 3 &&
      nextPaymentDate.length === 10 &&
      !Number.isNaN(Number(remindBeforeDays))
    );
  };

  const handleSubmit = () => {
    if (!isValid()) return;
    const isoDate = new Date(nextPaymentDate + 'T00:00:00').toISOString();
    const payload: any = initialValue
      ? { ...initialValue, serviceName, iconName, price: Number(price), currency, period, nextPaymentDate: isoDate, remindBeforeDays: Number(remindBeforeDays) }
      : { serviceName, iconName, price: Number(price), currency, period, nextPaymentDate: isoDate, remindBeforeDays: Number(remindBeforeDays) };
    onSubmit(payload);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#fff', padding: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <Text style={{ fontSize: 20, fontWeight: '600' }}>{initialValue ? 'Редактировать' : 'Новая подписка'}</Text>
          <Pressable onPress={onClose}>
            <Feather name="x" size={24} />
          </Pressable>
        </View>

        <Text style={{ marginTop: 8 }}>Сервис</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, paddingHorizontal: 12 }}>
          <TextInput
            placeholder="Напр. Netflix"
            value={serviceName}
            onChangeText={(t) => setServiceName(t)}
            style={{ flex: 1, height: 44 }}
            autoCapitalize="none"
          />
          {iconName ? <Feather name={iconName as any} size={20} color="#6b7280" /> : null}
        </View>
        {suggestions.length > 0 && (
          <FlatList
            data={suggestions}
            keyExtractor={(item) => item.name}
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginTop: 6 }}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  setServiceName(item.name);
                  setIconName(item.icon);
                }}
                style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, marginRight: 8 }}
              >
                <Feather name={item.icon as any} size={16} color="#374151" />
                <Text style={{ marginLeft: 6 }}>{item.name}</Text>
              </Pressable>
            )}
          />
        )}

        <View style={{ flexDirection: 'row', marginTop: 12 }}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text>Цена</Text>
            <TextInput
              keyboardType="decimal-pad"
              value={price}
              onChangeText={setPrice}
              placeholder="9.99"
              style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, height: 44, paddingHorizontal: 12 }}
            />
          </View>
          <View style={{ width: 120 }}>
            <Text>Валюта</Text>
            <TextInput
              value={currency}
              onChangeText={(t) => setCurrency(t.toUpperCase())}
              autoCapitalize="characters"
              placeholder="USD"
              maxLength={3}
              style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, height: 44, paddingHorizontal: 12 }}
            />
          </View>
        </View>

        <Text style={{ marginTop: 12 }}>Периодичность</Text>
        <View style={{ flexDirection: 'row', marginTop: 6 }}>
          {periods.map((p) => (
            <Pressable
              key={p.key}
              onPress={() => setPeriod(p.key)}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: period === p.key ? '#3B82F6' : '#e5e7eb',
                backgroundColor: period === p.key ? '#DBEAFE' : '#fff',
                marginRight: 8
              }}
            >
              <Text style={{ color: '#111827' }}>{p.label}</Text>
            </Pressable>
          ))}
        </View>

        <View style={{ flexDirection: 'row', marginTop: 12 }}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text>Дата следующего платежа</Text>
            <TextInput
              value={nextPaymentDate}
              onChangeText={setNextPaymentDate}
              placeholder="2025-01-31"
              inputMode="numeric"
              style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, height: 44, paddingHorizontal: 12 }}
            />
          </View>
          <View style={{ width: 140 }}>
            <Text>Напомнить за, дней</Text>
            <TextInput
              value={remindBeforeDays}
              onChangeText={setRemindBeforeDays}
              keyboardType="number-pad"
              placeholder="3"
              style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, height: 44, paddingHorizontal: 12 }}
            />
          </View>
        </View>

        <View style={{ flex: 1 }} />
        <Pressable
          onPress={handleSubmit}
          disabled={!isValid()}
          style={{
            backgroundColor: isValid() ? '#3B82F6' : '#93C5FD',
            height: 48,
            borderRadius: 10,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16
          }}
        >
          <Text style={{ color: 'white', fontWeight: '600' }}>{initialValue ? 'Сохранить' : 'Добавить'}</Text>
        </Pressable>
      </View>
    </Modal>
  );
};