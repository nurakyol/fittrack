import { Stack } from 'expo-router';
import { Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import {
  MarckScript_400Regular,
} from '@expo-google-fonts/marck-script';
import {
  Andika_400Regular,
  Andika_700Bold,
} from '@expo-google-fonts/andika';
import {
  AuthProvider,
  ThemeProvider,
  useTheme,
} from '../context/AuthContext';
import { Yukleniyor } from '../components/UI';

function AppNavigator() {
  const { isDark } = useTheme();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(main)" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, error] = useFonts({
    MarckScript_400Regular,
    Andika_400Regular,
    Andika_700Bold,
  });

  if (error) {
    return <Text>Fontlar yüklenemedi.</Text>;
  }

  if (!fontsLoaded) {
    return <Yukleniyor />;
  }

  return (
    <ThemeProvider>
      <AuthProvider>
        <AppNavigator />
      </AuthProvider>
    </ThemeProvider>
  );
}
