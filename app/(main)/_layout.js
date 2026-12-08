import { Tabs, Redirect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth, useTheme } from '../../context/AuthContext';
import { Yukleniyor } from '../../components/UI';
import { FONTS } from '../../constants/theme';

const icons = {
  dashboard: 'home-outline',
  aktivite: 'walk-outline',
  gecmis: 'time-outline',
  rozetler: 'trophy-outline',
  profil: 'person-outline',
};

export default function MainLayout() {
  const { user, loading, registering } = useAuth();
  const { colors } = useTheme();

  if (loading || registering) {
    return <Yukleniyor />;
  }

  if (!user) {
    return <Redirect href="/giris" />;
  }

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerStyle: {
          backgroundColor: colors.lavender,
        },
        headerTintColor: colors.text,
        headerTitleStyle: {
          fontFamily: FONTS.title,
          fontSize: 28,
        },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        tabBarActiveTintColor: colors.secondary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: {
          fontFamily: FONTS.regular,
          fontSize: 10,
        },
        tabBarIcon: ({ color, size }) => (
          <Ionicons
            name={icons[route.name] || 'pulse-outline'}
            size={size}
            color={color}
          />
        ),
      })}
    >
      <Tabs.Screen
        name="dashboard"
        options={{ title: 'Ana Sayfa' }}
      />

      <Tabs.Screen
        name="aktivite"
        options={{ title: 'Aktivite' }}
      />

      <Tabs.Screen
        name="gecmis"
        options={{ title: 'Geçmiş' }}
      />

      <Tabs.Screen
        name="rozetler"
        options={{ title: 'Rozetler' }}
      />

      <Tabs.Screen
        name="profil"
        options={{ title: 'Profil' }}
      />

      <Tabs.Screen
        name="sensorler"
        options={{
          title: 'Sensörler',
          href: null,
        }}
      />

      <Tabs.Screen
        name="istatistik"
        options={{
          title: 'İstatistikler',
          href: null,
        }}
      />
    </Tabs>
  );
}
