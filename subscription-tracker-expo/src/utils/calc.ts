import { addMonths, addWeeks, addYears, differenceInCalendarDays, parseISO } from 'date-fns';
import { BillingPeriod, Subscription } from '@/types';

export function getNextPaymentDate(currentDateIso: string, period: BillingPeriod): string {
  const current = parseISO(currentDateIso);
  let next: Date;
  switch (period) {
    case 'week':
      next = addWeeks(current, 1);
      break;
    case 'month':
      next = addMonths(current, 1);
      break;
    case 'year':
      next = addYears(current, 1);
      break;
  }
  return next.toISOString();
}

export function daysUntil(dateIso: string): number {
  const now = new Date();
  const target = parseISO(dateIso);
  return differenceInCalendarDays(target, now);
}

export function indicatorColor(dateIso: string): 'green' | 'yellow' | 'red' {
  const d = daysUntil(dateIso);
  if (d > 7) return 'green';
  if (d >= 3) return 'yellow';
  return 'red';
}

export function monthlyCost(subscription: Subscription): number {
  switch (subscription.period) {
    case 'week':
      return subscription.price * (52 / 12);
    case 'month':
      return subscription.price;
    case 'year':
      return subscription.price / 12;
  }
}

export function totals(subscriptions: Subscription[]): { monthly: number; yearly: number } {
  const monthly = subscriptions.reduce((sum, s) => sum + monthlyCost(s), 0);
  const yearly = monthly * 12;
  return { monthly, yearly };
}