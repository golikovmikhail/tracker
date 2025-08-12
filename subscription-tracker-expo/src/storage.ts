import * as SQLite from 'expo-sqlite';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NewSubscriptionInput, Subscription } from '@/types';
import { scheduleSubscriptionReminder, cancelNotification } from '@/notifications';

const DATABASE_NAME = 'subscriptions.db';

let db: SQLite.WebSQLDatabase | null = null;

function getDb(): SQLite.WebSQLDatabase {
  if (!db) {
    db = SQLite.openDatabase(DATABASE_NAME);
  }
  return db;
}

function run(sql: string, params: any[] = []): Promise<void> {
  const database = getDb();
  return new Promise((resolve, reject) => {
    database.transaction((tx) => {
      tx.executeSql(
        sql,
        params,
        () => resolve(),
        (_tx, error) => {
          reject(error);
          return true;
        }
      );
    });
  });
}

function all<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  const database = getDb();
  return new Promise((resolve, reject) => {
    database.transaction((tx) => {
      tx.executeSql(
        sql,
        params,
        (_tx, result) => {
          const rows: T[] = [];
          for (let i = 0; i < result.rows.length; i++) {
            rows.push(result.rows.item(i));
          }
          resolve(rows);
        },
        (_tx, error) => {
          reject(error);
          return true;
        }
      );
    });
  });
}

async function first<T = any>(sql: string, params: any[] = []): Promise<T | null> {
  const rows = await all<T>(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export async function initDatabase(): Promise<void> {
  await run(`
    CREATE TABLE IF NOT EXISTS subscriptions (
      id INTEGER PRIMARY KEY NOT NULL,
      serviceName TEXT NOT NULL,
      iconName TEXT,
      price REAL NOT NULL,
      currency TEXT NOT NULL,
      period TEXT NOT NULL,
      nextPaymentDate TEXT NOT NULL,
      remindBeforeDays INTEGER NOT NULL,
      notificationId TEXT,
      createdAt TEXT NOT NULL
    );
  `);
}

function mapRow(row: any): Subscription {
  return {
    id: row.id,
    serviceName: row.serviceName,
    iconName: row.iconName,
    price: row.price,
    currency: row.currency,
    period: row.period,
    nextPaymentDate: row.nextPaymentDate,
    remindBeforeDays: row.remindBeforeDays,
    notificationId: row.notificationId,
    createdAt: row.createdAt
  };
}

export async function getSubscriptions(): Promise<Subscription[]> {
  const result = await all('SELECT * FROM subscriptions ORDER BY createdAt DESC');
  return result.map(mapRow);
}

export async function getSubscriptionCount(): Promise<number> {
  const row: any = await first('SELECT COUNT(*) as cnt FROM subscriptions');
  return row?.cnt ?? 0;
}

export async function addSubscription(input: NewSubscriptionInput): Promise<Subscription> {
  const createdAt = new Date().toISOString();
  await run(
    `INSERT INTO subscriptions (serviceName, iconName, price, currency, period, nextPaymentDate, remindBeforeDays, notificationId, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.serviceName,
      input.iconName ?? null,
      input.price,
      input.currency,
      input.period,
      input.nextPaymentDate,
      input.remindBeforeDays,
      null,
      createdAt
    ]
  );
  const row: any = await first('SELECT * FROM subscriptions ORDER BY id DESC LIMIT 1');
  const subscription = mapRow(row);
  const notifId = await scheduleSubscriptionReminder(subscription);
  if (notifId) {
    await run('UPDATE subscriptions SET notificationId = ? WHERE id = ?', [notifId, subscription.id]);
    subscription.notificationId = notifId;
  }
  return subscription;
}

export async function updateSubscription(subscription: Subscription): Promise<Subscription> {
  await cancelNotification(subscription.notificationId);
  const newNotifId = await scheduleSubscriptionReminder(subscription);
  await run(
    `UPDATE subscriptions
     SET serviceName = ?, iconName = ?, price = ?, currency = ?, period = ?, nextPaymentDate = ?, remindBeforeDays = ?, notificationId = ?
     WHERE id = ?`,
    [
      subscription.serviceName,
      subscription.iconName,
      subscription.price,
      subscription.currency,
      subscription.period,
      subscription.nextPaymentDate,
      subscription.remindBeforeDays,
      newNotifId,
      subscription.id
    ]
  );
  return { ...subscription, notificationId: newNotifId ?? null };
}

export async function deleteSubscription(id: number): Promise<void> {
  const row: any = await first('SELECT notificationId FROM subscriptions WHERE id = ?', [id]);
  if (row?.notificationId) {
    await cancelNotification(row.notificationId);
  }
  await run('DELETE FROM subscriptions WHERE id = ?', [id]);
}

const PREMIUM_KEY = 'isPremium';
export async function getIsPremium(): Promise<boolean> {
  const v = await AsyncStorage.getItem(PREMIUM_KEY);
  return v === '1';
}
export async function setIsPremium(value: boolean): Promise<void> {
  await AsyncStorage.setItem(PREMIUM_KEY, value ? '1' : '0');
}