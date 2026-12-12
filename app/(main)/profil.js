import { useState, useEffect } from 'react';
import {
  View,
  Alert,
  Switch,
  StyleSheet,
} from 'react-native';
import {
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth } from '../../config/firebase';
import { useAuth, useTheme } from '../../context/AuthContext';
import {
  useProfile,
} from '../../hooks/useFitTrack';
import {
  profilKaydet,
} from '../../services/firestoreService';
import {
  hatirlaticiAyarla,
  hatirlaticiIptal,
  testBildirimi,
} from '../../services/notificationService';
import {
  Sayfa,
  Baslik,
  Yazi,
  Kart,
  Alan,
  Buton,
  Yukleniyor,
} from '../../components/UI';

export default function Profil() {
  const { user } = useAuth();
  const { colors, isDark, toggleTheme } = useTheme();

  const {
    data: profile,
    loading,
    error,
  } = useProfile();

  const [name, setName] = useState('');
  const [goal, setGoal] = useState('8000');
  const [enabled, setEnabled] = useState(false);
  const [hour, setHour] = useState('18');
  const [minute, setMinute] = useState('00');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(
      profile?.name ||
      user?.displayName ||
      ''
    );

    setGoal(
      String(profile?.dailyGoal || 8000)
    );

    setEnabled(
      Boolean(profile?.reminderEnabled)
    );

    setHour(
      String(profile?.reminderHour ?? 18)
    );

    setMinute(
      String(profile?.reminderMinute ?? 0).padStart(2, '0')
    );
  }, [profile, user]);

  async function kaydet() {
    if (saving) return;

    const dailyGoal = Number(goal);
    const h = Number(hour);
    const cleanMinute = minute.trim() === '' ? '0' : minute.trim();
    const m = Number(cleanMinute);

    if (!name.trim()) {
      Alert.alert('Adınızı giriniz.');
      return;
    }

    if (
      !Number.isInteger(dailyGoal) ||
      dailyGoal < 1 ||
      dailyGoal > 100000
    ) {
      Alert.alert('Geçerli bir hedef giriniz.');
      return;
    }

    if (
      !hour.trim() ||
      !Number.isInteger(h) ||
      h < 0 ||
      h > 23 ||
      !Number.isInteger(m) ||
      m < 0 ||
      m > 59
    ) {
      Alert.alert('Geçerli bir saat giriniz.');
      return;
    }

    setSaving(true);

    try {
      let reminderEnabled = enabled;

      if (enabled) {
        reminderEnabled =
          await hatirlaticiAyarla(
            user.uid,
            h,
            m
          );

        if (!reminderEnabled) {
          setEnabled(false);
          await hatirlaticiIptal(user.uid);
          Alert.alert(
            'Bildirim izni verilmedi.'
          );
        }
      } else {
        await hatirlaticiIptal(user.uid);
      }

      await profilKaydet(user.uid, {
        name: name.trim(),
        email: user.email,
        dailyGoal,
        reminderEnabled,
        reminderHour: h,
        reminderMinute: m,
      });

      await updateProfile(user, {
        displayName: name.trim(),
      });

      setMinute(String(m).padStart(2, '0'));
      Alert.alert('Profil ayarları kaydedildi.');
    } catch (err) {
      console.log('Kaydetme hatası:', err);
      Alert.alert(
        'Ayarlar tamamen kaydedilemedi.',
        err?.message || 'Firebase ve cihaz izinlerini kontrol ediniz.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function bildirimTestEt() {
    try {
      const result = await testBildirimi();

      if (result) {
        Alert.alert(
          'Test bildirimi',
          'Bildirim yaklaşık 5 saniye sonra gösterilecektir.'
        );
      } else {
        Alert.alert('Bildirim izni gerekli.');
      }
    } catch (err) {
      console.log('Test bildirimi hatası:', err);
      Alert.alert(
        'Bildirim oluşturulamadı.',
        err?.message || String(err)
      );
    }
  }

  function cikisYap() {
    Alert.alert(
      'Çıkış Yap',
      'Oturumunuzu kapatmak istiyor musunuz?',
      [
        {
          text: 'Vazgeç',
          style: 'cancel',
        },
        {
          text: 'Çıkış Yap',
          onPress: async () => {
            try {
              await hatirlaticiIptal(user.uid);
              await signOut(auth);
            } catch (err) {
              Alert.alert('Çıkış yapılamadı.');
            }
          },
        },
      ]
    );
  }

  if (loading) return <Yukleniyor />;

  return (
    <Sayfa>
      <Baslik>Benim profilim</Baslik>

      {error && (
        <Yazi style={{ color: colors.danger }}>
          Profil verileri yüklenemedi.
        </Yazi>
      )}

      <Kart style={{
        alignItems: 'center',
        backgroundColor: colors.lavender,
      }}>
        <View style={[
          styles.avatar,
          { backgroundColor: colors.surface },
        ]}>
          <Yazi bold style={{ fontSize: 38 }}>
            {(name || '?')
              .charAt(0)
              .toUpperCase()}
          </Yazi>
        </View>

        <Yazi bold>{name || 'FitTrack Kullanıcısı'}</Yazi>

        <Yazi>{user?.email}</Yazi>
      </Kart>

      <Alan
        etiket="Adınız"
        value={name}
        onChangeText={setName}
        editable={!saving}
      />

      <Kart style={{
        backgroundColor: colors.peach,
      }}>
        <Baslik style={{ fontSize: 29 }}>
          Günlük hedefim
        </Baslik>

        <Alan
          etiket="Günlük adım hedefi"
          value={goal}
          onChangeText={setGoal}
          keyboardType="number-pad"
          editable={!saving}
        />

        {[5000, 8000, 10000].map(value => (
          <Buton
            key={value}
            baslik={`${value} adım`}
            renk={
              Number(goal) === value
                ? colors.secondary
                : colors.surface
            }
            metinRengi={
              Number(goal) === value
                ? colors.white
                : colors.text
            }
            onPress={() => setGoal(String(value))}
            disabled={saving}
          />
        ))}
      </Kart>

      <Kart style={{
        backgroundColor: colors.blue,
      }}>
        <Baslik style={{ fontSize: 29 }}>
          Görünüm
        </Baslik>

        <View style={styles.row}>
          <Yazi style={{ flex: 1 }}>
            Karanlık mod
          </Yazi>

          <Switch
            accessibilityLabel="Karanlık mod"
            value={isDark}
            onValueChange={toggleTheme}
            disabled={saving}
            trackColor={{
              false: colors.border,
              true: colors.secondary,
            }}
          />
        </View>
      </Kart>

      <Kart style={{
        backgroundColor: colors.rose,
      }}>
        <Baslik style={{ fontSize: 29 }}>
          Hatırlatıcılar
        </Baslik>

        <View style={styles.row}>
          <Yazi style={{ flex: 1 }}>
            Bildirimleri etkinleştir
          </Yazi>

          <Switch
            accessibilityLabel="Bildirimleri etkinleştir"
            value={enabled}
            onValueChange={setEnabled}
            disabled={saving}
            trackColor={{
              false: colors.border,
              true: colors.secondary,
            }}
          />
        </View>

        {enabled && (
          <>
            <Yazi>
              Her gün hangi saatte
              hatırlatma almak istersiniz?
            </Yazi>

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Alan
                  etiket="Saat"
                  value={hour}
                  onChangeText={setHour}
                  maxLength={2}
                  keyboardType="number-pad"
                  editable={!saving}
                />
              </View>

              <View style={{ flex: 1 }}>
                <Alan
                  etiket="Dakika"
                  value={minute}
                  onChangeText={setMinute}
                  maxLength={2}
                  keyboardType="number-pad"
                  editable={!saving}
                />
              </View>
            </View>
          </>
        )}

        <Buton
          baslik="Test Bildirimi Gönder"
          renk={colors.lavender}
          metinRengi={colors.text}
          onPress={bildirimTestEt}
          disabled={saving}
        />
      </Kart>

      <Buton
        baslik={
          saving
            ? 'Kaydediliyor...'
            : 'Ayarları Kaydet'
        }
        onPress={kaydet}
        disabled={saving}
      />

      <Buton
        baslik="Çıkış Yap"
        renk={colors.rose}
        metinRengi={colors.danger}
        onPress={cikisYap}
        disabled={saving}
      />
    </Sayfa>
  );
}

const styles = StyleSheet.create({
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
});