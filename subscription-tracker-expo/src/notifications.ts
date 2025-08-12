import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Subscription } from '@/types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false
  })
});

export async function ensureNotificationPermissions(): Promise<boolean> {
  const settings = await Notifications.getPermissionsAsync();
  if (settings.granted || settings.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) {
    return true;
  }
  const req = await Notifications.requestPermissionsAsync();
  return req.granted || req.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}

export function computeTriggerDate(subscription: Subscription): Date {
  const nextDate = new Date(subscription.nextPaymentDate);
  const trigger = new Date(nextDate);
  trigger.setDate(trigger.getDate() - subscription.remindBeforeDays);
  // Fire at 10:00 local time
  trigger.setHours(10, 0, 0, 0);
  return trigger;
}

export async function scheduleSubscriptionReminder(subscription: Subscription): Promise<string | null> {
  try {
    const allowed = await ensureNotificationPermissions();
    if (!allowed) return null;
    const triggerDate = computeTriggerDate(subscription);
    if (triggerDate.getTime() < Date.now()) {
      return null; // don't schedule in the past
    }
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Скоро списание',
        body: `${subscription.serviceName}: ${subscription.price} ${subscription.currency}. Дата: ${new Date(subscription.nextPaymentDate).toLocaleDateString()}`,
        sound: Platform.select({ ios: 'default', android: 'default' })
      },
      trigger: triggerDate
    });
    return id;
  } catch (e) {
    return null;
  }
}

export async function cancelNotification(notificationId: string | null): Promise<void> {
  if (!notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {}
}