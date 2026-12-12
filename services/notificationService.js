import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const CHANNEL = 'fittrack';
let handlerConfigured = false;

function ensureHandler() {
  if (handlerConfigured) return;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    handlerConfigured = true;
  } catch (e) {
    console.log('Notification handler hatası:', e?.message || e);
  }
}

async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') return false;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'FitTrack Bildirimleri',
      importance: Notifications.AndroidImportance.HIGH,
    });
    return true;
  } catch (e) {
    // Expo Go'da setNotificationChannelAsync NullPointerException verebiliyor;
    // uygulamayı kırmamak için yok sayıp devam ediyoruz.
    console.log('Android kanal oluşturulamadı (Expo Go):', e?.message || e);
    return false;
  }
}

export async function bildirimIzniAl() {
  ensureHandler();
  await ensureAndroidChannel();

  try {
    let permission = await Notifications.getPermissionsAsync();

    if (!permission.granted) {
      permission = await Notifications.requestPermissionsAsync();
    }

    return Boolean(permission?.granted);
  } catch (e) {
    console.log('Bildirim izni hatası:', e?.message || e);
    return false;
  }
}

// Sadece bu uygulamanın planlanmış hatırlatmalarını sil.
export async function hatirlaticiIptal(uid) {
  try {
    const scheduled =
      await Notifications.getAllScheduledNotificationsAsync();

    const matches = scheduled.filter(
      item =>
        item.content?.data?.kind === 'fittrack-reminder' &&
        item.content?.data?.uid === uid
    );

    await Promise.all(
      matches.map(item =>
        Notifications.cancelScheduledNotificationAsync(item.identifier)
      )
    );
  } catch (e) {
    console.log('Hatırlatıcı iptal hatası:', e?.message || e);
  }
}

export async function hatirlaticiAyarla(uid, hour, minute) {
  const granted = await bildirimIzniAl();
  if (!granted) return false;

  const channelReady = await ensureAndroidChannel();
  await hatirlaticiIptal(uid);

  const trigger =
    Platform.OS === 'android' && channelReady
      ? {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour,
          minute,
          channelId: CHANNEL,
        }
      : {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour,
          minute,
        };

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Hareket zamanı!',
      body: 'Bugünkü aktiviteni kaydetmeyi unutma.',
      data: {
        kind: 'fittrack-reminder',
        uid,
      },
    },
    trigger,
  });

  return true;
}

// Hedef ve rozet bildirimleri
export async function anlikBildirim(title, body) {
  try {
    const permission = await Notifications.getPermissionsAsync();
    if (!permission?.granted) return false;

    const channelReady = await ensureAndroidChannel();

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        ...(Platform.OS === 'android' && channelReady
          ? { channelId: CHANNEL }
          : {}),
      },
      trigger: null,
    });

    return true;
  } catch (e) {
    console.log('Anlık bildirim hatası:', e?.message || e);
    return false;
  }
}

// Test amacıyla 5 saniye sonra bildirim
export async function testBildirimi() {
  const granted = await bildirimIzniAl();
  if (!granted) return false;

  const channelReady = await ensureAndroidChannel();

  const trigger =
    Platform.OS === 'android' && channelReady
      ? {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: 5,
          repeats: false,
          channelId: CHANNEL,
        }
      : {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: 5,
          repeats: false,
        };

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'FitTrack',
      body: 'Bildirim sistemi başarıyla çalışıyor.',
    },
    trigger,
  });

  return true;
}