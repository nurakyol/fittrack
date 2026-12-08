import { View, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth, useTheme } from '../../context/AuthContext';
import {
  useActivities,
  useProfile,
  useBadges,
} from '../../hooks/useFitTrack';
import {
  yerelTarih,
  toplamHesapla,
  sayiFormatla,
} from '../../utils/calculations';
import { BADGES } from '../../constants/badges';
import HedefGostergesi from '../../components/HedefGostergesi';
import {
  Sayfa,
  Baslik,
  Yazi,
  Kart,
  Buton,
  Yukleniyor,
} from '../../components/UI';

function OzetKart({ icon, label, value, color }) {
  const { colors } = useTheme();

  return (
    <Kart style={{
      flex: 1,
      backgroundColor: color,
    }}>
      <Ionicons
        name={icon}
        size={25}
        color={colors.titleColor || colors.primary}
      />

      <Yazi bold style={{ fontSize: 24 }}>
        {value}
      </Yazi>

      <Yazi>{label}</Yazi>
    </Kart>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const { user } = useAuth();
  const { colors, isDark, toggleTheme } = useTheme();

  const {
    data: activities,
    loading: activityLoading,
    error: activityError,
  } = useActivities();

  const {
    data: profile,
    loading: profileLoading,
    error: profileError,
  } = useProfile();

  const {
    data: badges,
    loading: badgesLoading,
    error: badgesError,
  } = useBadges();

  const today = yerelTarih();

  const todayActivities = activities.filter(
    item => item.date === today
  );

  const totals =
    toplamHesapla(todayActivities);

  const goal = profile?.dailyGoal || 8000;

  const remaining = Math.max(
    0,
    goal - totals.steps
  );

  const earnedBadges = BADGES.filter(
    badge => badges.some(
      item => item.id === badge.id
    )
  );

  if (
    activityLoading ||
    profileLoading ||
    badgesLoading
  ) {
    return <Yukleniyor />;
  }

  return (
    <Sayfa>
      <View style={styles.headerRow}>
        <Baslik style={{ flex: 1 }}>
          Merhaba, {
            profile?.name ||
            user?.displayName ||
            'Sporcu'
          }!
        </Baslik>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            isDark ? 'Açık temaya geç' : 'Karanlık temaya geç'
          }
          onPress={toggleTheme}
          style={[
            styles.themeBtn,
            { backgroundColor: colors.lavender },
          ]}
        >
          <Ionicons
            name={isDark ? 'sunny-outline' : 'moon-outline'}
            size={22}
            color={colors.titleColor || colors.primary}
          />
        </Pressable>
      </View>

      <Yazi>Her gün biraz daha hareket.</Yazi>

      {(activityError || profileError || badgesError) && (
        <Yazi style={{ color: colors.danger }}>
          Bazı veriler yüklenemedi.
        </Yazi>
      )}

      <Kart style={{
        backgroundColor: colors.lavender,
      }}>
        <HedefGostergesi
          steps={totals.steps}
          goal={goal}
        />

        <Yazi bold style={{ textAlign: 'center' }}>
          {remaining === 0
            ? 'Günlük hedef tamamlandı!'
            : `Hedefine ${
                sayiFormatla(remaining)
              } adım kaldı.`
          }
        </Yazi>
      </Kart>

      <View style={styles.row}>
        <OzetKart
          icon="navigate-outline"
          label="Mesafe"
          value={`${totals.distance.toFixed(2)} km`}
          color={colors.blue}
        />

        <OzetKart
          icon="flame-outline"
          label="Tahmini kalori"
          value={`${totals.calories} kcal`}
          color={colors.peach}
        />
      </View>

      <View style={styles.row}>
        <OzetKart
          icon="time-outline"
          label="Aktif süre"
          value={`${Math.floor(
            totals.duration / 60
          )} dk`}
          color={colors.rose}
        />

        <OzetKart
          icon="trophy-outline"
          label="Kazanılan rozet"
          value={`${earnedBadges.length} / ${BADGES.length}`}
          color={colors.lavender}
        />
      </View>

      <Yazi>
        Bugün {todayActivities.length} aktivite
        kaydedildi.
      </Yazi>

      <Buton
        baslik="+ Yeni Aktivite"
        onPress={() =>
          router.navigate('/aktivite')
        }
      />

      <Kart>
        <Baslik style={{ fontSize: 28 }}>
          Başarılarım
        </Baslik>

        {earnedBadges.length === 0 && (
          <Yazi>
            İlk aktiviteni kaydederek
            ilk rozetini kazanabilirsin.
          </Yazi>
        )}

        <View style={styles.badges}>
          {earnedBadges.slice(0, 3).map(badge => (
            <View
              key={badge.id}
              style={[
                styles.badge,
                { backgroundColor: colors.lavender },
              ]}
            >
              <Ionicons
                name={badge.icon}
                size={30}
                color={colors.accent}
              />

              <Yazi style={{
                textAlign: 'center',
                fontSize: 13,
              }}>
                {badge.name}
              </Yazi>
            </View>
          ))}
        </View>

        <Buton
          baslik="Tüm Rozetler"
          renk={colors.rose}
          metinRengi={colors.text}
          onPress={() =>
            router.navigate('/rozetler')
          }
        />
      </Kart>

      <Buton
        baslik="Aktivite Geçmişim"
        renk={colors.lavender}
        metinRengi={colors.text}
        onPress={() =>
          router.navigate('/gecmis')
        }
      />

      <Buton
        baslik="Ayrıntılı İstatistikler"
        renk={colors.blue}
        metinRengi={colors.text}
        onPress={() =>
          router.navigate('/istatistik')
        }
      />

      <Buton
        baslik="Cihaz Sensörleri"
        renk={colors.rose}
        metinRengi={colors.text}
        onPress={() =>
          router.navigate('/sensorler')
        }
      />
    </Sayfa>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  themeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  badge: {
    flex: 1,
    minWidth: 75,
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
  },
});
