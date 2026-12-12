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
          fontSize: 9,
          textAlign: 'center',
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
        options={{
          title: 'Ana Sayfa',
          tabBarItemStyle: { flex: 1 },
        }}
      />

      <Tabs.Screen
        name="aktivite"
        options={{
          title: 'Aktivite',
          tabBarItemStyle: { flex: 1 },
        }}
      />

      <Tabs.Screen
        name="gecmis"
        options={{
          title: 'Geçmiş',
          tabBarItemStyle: { flex: 1 },
        }}
      />

      <Tabs.Screen
        name="rozetler"
        options={{
          title: 'Rozetler',
          tabBarItemStyle: { flex: 1 },
        }}
      />

      <Tabs.Screen
        name="profil"
        options={{
          title: 'Profil',
          tabBarItemStyle: { flex: 1 },
        }}
      />

      <Tabs.Screen
        name="sensorler"
        options={{
          title: 'Sensörler',
          tabBarButton: () => null,
          tabBarItemStyle: {
            width: 0,
            minWidth: 0,
            maxWidth: 0,
            flex: 0,
            overflow: 'hidden',
          },
        }}
      />

      <Tabs.Screen
        name="istatistik"
        options={{
          title: 'İstatistikler',
          tabBarButton: () => null,
          tabBarItemStyle: {
            width: 0,
            minWidth: 0,
            maxWidth: 0,
            flex: 0,
            overflow: 'hidden',
          },
        }}
      />
    </Tabs>
  );
}