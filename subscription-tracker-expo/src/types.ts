export type BillingPeriod = 'week' | 'month' | 'year';

export interface Subscription {
  id: number;
  serviceName: string;
  iconName: string | null;
  price: number;
  currency: string; // ISO 4217 like USD, EUR, RUB
  period: BillingPeriod;
  nextPaymentDate: string; // ISO string (UTC midnight preferred)
  remindBeforeDays: number; // X days before
  notificationId: string | null;
  createdAt: string; // ISO
}

export interface NewSubscriptionInput {
  serviceName: string;
  iconName?: string | null;
  price: number;
  currency: string;
  period: BillingPeriod;
  nextPaymentDate: string; // ISO date
  remindBeforeDays: number;
}