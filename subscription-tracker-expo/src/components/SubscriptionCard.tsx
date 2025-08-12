import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Subscription } from '@/types';
import { formatCurrency } from '@/utils/currency';
import { indicatorColor } from '@/utils/calc';

interface Props {
  subscription: Subscription;
  onMarkPaid: (subscription: Subscription) => void;
  onEdit: (subscription: Subscription) => void;
  onDelete: (subscription: Subscription) => void;
}

export const SubscriptionCard: React.FC<Props> = ({ subscription, onMarkPaid, onEdit, onDelete }) => {
  const color = indicatorColor(subscription.nextPaymentDate);
  const dotColor = color === 'green' ? '#10B981' : color === 'yellow' ? '#F59E0B' : '#EF4444';

  return (
    <View style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 12, padding: 12, marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 10, height: 10, borderRadius: 6, backgroundColor: dotColor, marginRight: 8 }} />
          <Feather name={(subscription.iconName as any) || 'credit-card'} size={20} color="#374151" />
          <Text style={{ fontSize: 16, fontWeight: '600', marginLeft: 8 }}>{subscription.serviceName}</Text>
        </View>
        <Text style={{ fontWeight: '600' }}>{formatCurrency(subscription.price, subscription.currency)}</Text>
      </View>

      <View style={{ flexDirection: 'row', marginTop: 8, justifyContent: 'space-between' }}>
        <Text style={{ color: '#6b7280' }}>Списание: {new Date(subscription.nextPaymentDate).toLocaleDateString()}</Text>
        <Text style={{ color: '#6b7280' }}>Период: {subscription.period}</Text>
      </View>

      <View style={{ flexDirection: 'row', marginTop: 10 }}>
        <Pressable
          onPress={() => onMarkPaid(subscription)}
          style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: '#ECFDF5', marginRight: 8 }}
        >
          <Text style={{ color: '#065F46' }}>Оплачено</Text>
        </Pressable>
        <Pressable onPress={() => onEdit(subscription)} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: '#EFF6FF', marginRight: 8 }}>
          <Text style={{ color: '#1D4ED8' }}>Редактировать</Text>
        </Pressable>
        <Pressable onPress={() => onDelete(subscription)} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: '#FEF2F2' }}>
          <Text style={{ color: '#991B1B' }}>Удалить</Text>
        </Pressable>
      </View>
    </View>
  );
};