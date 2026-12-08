import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../config/firebase';
import { COLORS, DARK_COLORS } from '../constants/theme';
import {
  profiliGetir,
} from '../services/firestoreService';
import {
  hatirlaticiAyarla,
  hatirlaticiIptal,
} from '../services/notificationService';

const THEME_KEY = 'fittrack_theme';

const ThemeContext = createContext({
  theme: 'light',
  isDark: false,
  colors: COLORS,
  toggleTheme: () => {},
  setThemeMode: () => {},
});

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    let mounted = true;

    AsyncStorage.getItem(THEME_KEY)
      .then(saved => {
        if (mounted && (saved === 'dark' || saved === 'light')) {
          setTheme(saved);
        }
      })
      .catch(() => {
        // Tema tercihi okunamazsa varsayılan açık tema korunur.
      });

    return () => {
      mounted = false;
    };
  }, []);

  const setThemeMode = useCallback(async nextTheme => {
    const valid = nextTheme === 'dark' ? 'dark' : 'light';
    setTheme(valid);

    try {
      await AsyncStorage.setItem(THEME_KEY, valid);
    } catch {
      // AsyncStorage yazma hatası uygulama akışını durdurmaz.
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeMode(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setThemeMode]);

  const isDark = theme === 'dark';
  const colors = isDark ? DARK_COLORS : COLORS;

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark,
        colors,
        toggleTheme,
        setThemeMode,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      currentUser => {
        setUser(currentUser);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user?.uid || loading || registering) {
      return;
    }

    let cancelled = false;
    const uid = user.uid;

    async function bildirimleriEsitle() {
      try {
        const profile = await profiliGetir(uid);

        if (
          cancelled ||
          auth.currentUser?.uid !== uid
        ) {
          return;
        }

        if (profile?.reminderEnabled) {
          await hatirlaticiAyarla(
            uid,
            profile.reminderHour ?? 18,
            profile.reminderMinute ?? 0
          );

          // İşlem sırasında oturum kapatılmışsa temizle.
          if (
            cancelled ||
            auth.currentUser?.uid !== uid
          ) {
            await hatirlaticiIptal(uid);
          }
        } else {
          await hatirlaticiIptal(uid);
        }
      } catch (error) {
        console.log(
          'Bildirim senkronizasyonu:',
          error.message
        );
      }
    }

    bildirimleriEsitle();

    return () => {
      cancelled = true;
    };
  }, [user?.uid, loading, registering]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        registering,
        setRegistering,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
