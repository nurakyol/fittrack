import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const CHANNEL = 'fittrack';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function bildirimIzniAl() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(
      CHANNEL,
      {
        name: 'FitTrack Bildirimleri',
        importance: Notifications.AndroidImportance.HIGH,
      }
    );
  }

  let permission = await Notifications.getPermissionsAsync();

  if (!permission.granted) {
    permission = await Notifications.requestPermissionsAsync();
  }

  return permission.granted;
}

// Sadece bu uygulamanın planlanmış hatırlatmalarını sil.
export async function hatirlaticiIptal(uid) {
  const scheduled =
    await Notifications.getAllScheduledNotificationsAsync();

  const matches = scheduled.filter(item =>
    item.content.data?.kind === 'fittrack-reminder' &&
    item.content.data?.uid === uid
  );

  await Promise.all(
    matches.map(item =>
      Notifications.cancelScheduledNotificationAsync(
        item.identifier
      )
    )
  );
}

export async function hatirlaticiAyarla(uid, hour, minute) {
  const granted = await bildirimIzniAl();

  if (!granted) return false;

  await hatirlaticiIptal(uid);

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Hareket zamanı!',
      body: 'Bugünkü aktiviteni kaydetmeyi unutma.',
      data: {
        kind: 'fittrack-reminder',
        uid,
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: CHANNEL,
    },
  });

  return true;
}

// Hedef ve rozet bildirimleri
export async function anlikBildirim(title, body) {
  const permission =
    await Notifications.getPermissionsAsync();

  if (!permission.granted) return false;

  await Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: Platform.OS === 'android'
      ? { channelId: CHANNEL }
      : null,
  });

  return true;
}

// Test amacıyla 5 saniye sonra bildirim
export async function testBildirimi() {
  const granted = await bildirimIzniAl();

  if (!granted) return false;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'FitTrack',
      body: 'Bildirim sistemi başarıyla çalışıyor.',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      repeats: false,
      channelId: CHANNEL,
    },
  });

  return true;
}
