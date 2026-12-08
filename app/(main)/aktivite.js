import { useState, useCallback } from 'react';
import {
  View,
  Pressable,
  StyleSheet,
  Alert,
} from 'react-native';
import {
  useRouter,
  useFocusEffect,
} from 'expo-router';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth, useTheme } from '../../context/AuthContext';
import { useWorkout } from '../../hooks/useWorkout';
import { useProfile } from '../../hooks/useFitTrack';
import {
  aktiviteEkle,
  aktiviteleriGetir,
  rozetKaydet,
} from '../../services/firestoreService';
import {
  kazanilabilirRozetler,
} from '../../constants/badges';
import {
  anlikBildirim,
} from '../../services/notificationService';
import {
  sureFormatla,
  adimMesafesi,
  hizHesapla,
  kaloriHesapla,
  yerelTarih,
} from '../../utils/calculations';
import {
  Sayfa,
  Baslik,
  Yazi,
  Kart,
  Alan,
  Buton,
} from '../../components/UI';
import RotaHaritasi from '../../components/RotaHaritasi';

const TYPES = [
  { name: 'Yürüyüş', icon: '🚶' },
  { name: 'Koşu', icon: '🏃' },
  { name: 'Bisiklet', icon: '🚴' },
];

export default function Aktivite() {
  const router = useRouter();
  const { user } = useAuth();
  const { colors } = useTheme();

  const { data: profile, loading: profileLoading } =
    useProfile();

  const workout = useWorkout();

  const [type, setType] = useState('Yürüyüş');
  const [manualSteps, setManualSteps] = useState('');
  const [manualMinutes, setManualMinutes] = useState('');
  const [manualDistance, setManualDistance] = useState('');
  const [saving, setSaving] = useState(false);

  const manual = workout.status === 'manual';
  const finished = workout.status === 'finished';
  const canEnter = manual || finished;

  // Sekme değiştirildiğinde aktiviteyi duraklat
  useFocusEffect(
    useCallback(() => {
      return () => workout.pause();
    }, [workout.pause])
  );

  const readNumber = value =>
    Number(value.trim().replace(',', '.'));

  // Adım sayısı
  const stepSource =
    type === 'Bisiklet'
      ? 'none'
      : !manual && workout.hasStepSensor
      ? 'sensor'
      : 'manual';

  const steps =
    stepSource === 'none'
      ? 0
      : stepSource === 'sensor'
      ? workout.steps
      : readNumber(manualSteps);

  // Aktivite süresi
  const duration = manual
    ? Math.round(readNumber(manualMinutes) * 60)
    : workout.seconds;

  // Mesafe kaynağını belirle
  const distanceSource =
    !manual &&
    workout.hasGPS &&
    workout.distance > 0
      ? 'gps'
      : manualDistance.trim() !== ''
      ? 'manual'
      : type !== 'Bisiklet'
      ? 'step_estimate'
      : 'manual';

  const distance =
    distanceSource === 'gps'
      ? workout.distance
      : distanceSource === 'manual'
      ? readNumber(manualDistance)
      : adimMesafesi(steps);

  const speed = hizHesapla(distance, duration);
  const calories = kaloriHesapla(type, duration);

  const durumlar = {
    ready: 'Başlamaya hazır',
    running: 'Aktivite devam ediyor',
    paused: 'Aktivite duraklatıldı',
    finished: 'Aktivite tamamlandı',
    manual: 'Manuel aktivite kaydı',
  };

  function sifirla() {
    workout.reset();

    setManualSteps('');
    setManualMinutes('');
    setManualDistance('');
  }

  async function basarilariKontrolEt(activityDate) {
    const activities =
      await aktiviteleriGetir(user.uid);

    const eligible =
      kazanilabilirRozetler(activities);

    const newBadges = [];

    for (const badge of eligible) {
      const created =
        await rozetKaydet(user.uid, badge);

      if (created) {
        newBadges.push(badge.name);
      }
    }

    const todaySteps = activities
      .filter(item => item.date === activityDate)
      .reduce(
        (sum, item) => sum + (item.steps || 0),
        0
      );

    const dailyGoal = profile?.dailyGoal || 8000;

    if (
      activityDate === yerelTarih() &&
      todaySteps >= dailyGoal
    ) {
      const key =
        `fittrack_goal_${user.uid}_${activityDate}`;

      const notified =
        await AsyncStorage.getItem(key);

      if (!notified && profile?.reminderEnabled) {
        const sent = await anlikBildirim(
          'Günlük hedef tamamlandı!',
          'Bugünkü adım hedefine ulaştın.'
        );

        if (sent) {
          await AsyncStorage.setItem(key, 'true');
        }
      }
    }

    if (
      newBadges.length > 0 &&
      profile?.reminderEnabled
    ) {
      await anlikBildirim(
        'Yeni rozet kazandın!',
        newBadges.join(', ')
      );
    }

    return newBadges;
  }

  async function kaydet() {
    if (saving || profileLoading) return;

    if (!canEnter) {
      Alert.alert('Önce aktiviteyi tamamlayınız.');
      return;
    }

    if (
      !Number.isFinite(duration) ||
      duration <= 0 ||
      duration > 86400
    ) {
      Alert.alert('Geçerli bir süre giriniz.');
      return;
    }

    if (
      !Number.isInteger(steps) ||
      steps < 0 ||
      steps > 200000
    ) {
      Alert.alert('Geçerli bir adım sayısı giriniz.');
      return;
    }

    if (
      !Number.isFinite(distance) ||
      distance < 0 ||
      distance > 1000
    ) {
      Alert.alert('Geçerli bir mesafe giriniz.');
      return;
    }

    if (
      type === 'Bisiklet' &&
      distance <= 0
    ) {
      Alert.alert('Bisiklet mesafesini giriniz.');
      return;
    }

    setSaving(true);

    try {
      await aktiviteEkle(user.uid, {
        type,
        steps,
        stepSource,
        duration,
        distance: Number(distance.toFixed(3)),
        distanceSource,
        calories,
        speed: Number(speed.toFixed(2)),
        date: workout.date,
        goalAtSave: profile?.dailyGoal || 8000,
        route: manual ? [] : workout.route,
      });

      let yeniRozetler = [];

      try {
        yeniRozetler = await basarilariKontrolEt(
          workout.date
        );
      } catch (error) {
        console.log(
          'Başarı kontrolü tamamlanamadı:',
          error.message
        );
      }

      try {
        await Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        );
      } catch {
        // Titreşim desteği zorunlu değildir.
      }

      sifirla();

      Alert.alert(
        'Başarılı',
        yeniRozetler.length > 0
          ? `Aktiviteniz kaydedildi.\nYeni rozetler: ${
              yeniRozetler.join(', ')
            }`
          : 'Aktiviteniz kaydedildi.'
      );

      router.navigate('/dashboard');
    } catch (error) {
      console.log(error);

      Alert.alert(
        'Kayıt hatası',
        'Firebase bağlantınızı kontrol ediniz.'
      );
    } finally {
      setSaving(false);
    }
  }

  function formatNumber(value, digits = 0) {
    return Number.isFinite(value)
      ? value.toFixed(digits)
      : '0';
  }

  return (
    <Sayfa>
      <Baslik>Hareket zamanı</Baslik>

      <Yazi>Aktivite türünü seçiniz.</Yazi>

      <View style={styles.row}>
        {TYPES.map(item => (
          <Pressable
            key={item.name}
            accessibilityRole="button"
            accessibilityState={{
              selected: type === item.name,
            }}
            disabled={
              workout.status !== 'ready' ||
              workout.starting
            }
            onPress={() => setType(item.name)}
            style={[
              styles.typeCard,
              {
                backgroundColor:
                  type === item.name
                    ? colors.secondary
                    : colors.lavender,
              },
            ]}
          >
            <Yazi style={{ fontSize: 27 }}>
              {item.icon}
            </Yazi>

            <Yazi bold style={{
              color: type === item.name
                ? colors.white
                : colors.text,
            }}>
              {item.name}
            </Yazi>
          </Pressable>
        ))}
      </View>

      <Kart style={{
        backgroundColor: colors.lavender,
        alignItems: 'center',
      }}>
        <Yazi>Aktif süre</Yazi>

        <Yazi bold style={{ fontSize: 42 }}>
          {sureFormatla(
            Number.isFinite(duration)
              ? Math.max(0, duration)
              : 0
          )}
        </Yazi>

        <Yazi>
          {durumlar[workout.status]}
        </Yazi>
      </Kart>

      {!manual && workout.status !== 'ready' && (
        <>
          <RotaHaritasi route={workout.route} />

          <Yazi>
            GPS: {
              workout.gpsReady
                ? 'Dinleyici aktif'
                : workout.hasGPS
                ? 'Rota kaydedildi'
                : 'Henüz konum alınmadı'
            }
          </Yazi>

          {type !== 'Bisiklet' && (
            <Yazi>
              Adım sayar: {
                workout.stepSensor
                  ? 'Aktif'
                  : workout.hasStepSensor
                  ? 'Ölçüm tamamlandı'
                  : 'Manuel giriş kullanılabilir'
              }
            </Yazi>
          )}
        </>
      )}

      <View style={styles.row}>
        <Kart style={{
          flex: 1,
          backgroundColor: colors.blue,
        }}>
          <Yazi>Adım</Yazi>
          <Yazi bold style={styles.value}>
            {formatNumber(steps)}
          </Yazi>
        </Kart>

        <Kart style={{
          flex: 1,
          backgroundColor: colors.rose,
        }}>
          <Yazi>Mesafe</Yazi>
          <Yazi bold style={styles.value}>
            {formatNumber(distance, 2)} km
          </Yazi>
        </Kart>
      </View>

      <View style={styles.row}>
        <Kart style={{
          flex: 1,
          backgroundColor: colors.peach,
        }}>
          <Yazi>Tahmini kalori</Yazi>
          <Yazi bold style={styles.value}>
            {formatNumber(calories)} kcal
          </Yazi>
        </Kart>

        <Kart style={{
          flex: 1,
          backgroundColor: colors.lavender,
        }}>
          <Yazi>Ortalama hız</Yazi>
          <Yazi bold style={{ fontSize: 21 }}>
            {formatNumber(speed, 2)} km/sa
          </Yazi>
        </Kart>
      </View>

      {manual && (
        <Alan
          etiket="Aktivite süresi (dakika)"
          value={manualMinutes}
          onChangeText={setManualMinutes}
          keyboardType="decimal-pad"
          placeholder="Örn: 30"
          editable={!saving}
        />
      )}

      {canEnter && stepSource === 'manual' && (
        <Alan
          etiket="Adım sayısı"
          value={manualSteps}
          onChangeText={setManualSteps}
          keyboardType="number-pad"
          placeholder="Örn: 3000"
          editable={!saving}
        />
      )}

      {canEnter && distanceSource !== 'gps' && (
        <Alan
          etiket="Mesafe (km)"
          value={manualDistance}
          onChangeText={setManualDistance}
          keyboardType="decimal-pad"
          placeholder="Örn: 2,5"
          editable={!saving}
        />
      )}

      {canEnter && (
        <Yazi>
          Mesafe kaynağı: {
            distanceSource === 'gps'
              ? 'GPS'
              : distanceSource === 'manual'
              ? 'Manuel'
              : 'Adım tahmini'
          }
        </Yazi>
      )}

      {workout.status === 'ready' && (
        <>
          <Buton
            baslik={
              workout.starting
                ? 'Hazırlanıyor...'
                : 'Aktivite Başlat'
            }
            onPress={() => workout.start(type)}
            disabled={workout.starting}
          />

          <Buton
            baslik="Manuel Aktivite Ekle"
            renk={colors.lavender}
            metinRengi={colors.text}
            onPress={workout.manual}
            disabled={workout.starting}
          />
        </>
      )}

      {workout.status === 'running' && (
        <>
          <Buton
            baslik="Duraklat"
            renk={colors.primary}
            onPress={workout.pause}
          />

          <Buton
            baslik="Aktiviteyi Bitir"
            renk={colors.accent}
            onPress={workout.finish}
          />
        </>
      )}

      {workout.status === 'paused' && (
        <>
          <Buton
            baslik="Devam Et"
            onPress={() => workout.start(type)}
            disabled={workout.starting}
          />

          <Buton
            baslik="Aktiviteyi Bitir"
            renk={colors.accent}
            onPress={workout.finish}
            disabled={workout.starting}
          />
        </>
      )}

      {canEnter && (
        <>
          <Buton
            baslik={
              saving
                ? 'Kaydediliyor...'
                : 'Aktiviteyi Kaydet'
            }
            onPress={kaydet}
            disabled={saving || profileLoading}
          />

          <Buton
            baslik="İptal / Sıfırla"
            renk={colors.lavender}
            metinRengi={colors.text}
            onPress={sifirla}
            disabled={saving}
          />
        </>
      )}
    </Sayfa>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  typeCard: {
    flex: 1,
    padding: 10,
    minHeight: 76,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    fontSize: 24,
  },
});
