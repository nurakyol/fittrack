import { useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { auth } from '../../config/firebase';
import { useTheme } from '../../context/AuthContext';
import {
  Sayfa,
  Baslik,
  Yazi,
  Alan,
  Kart,
  Buton,
} from '../../components/UI';

export default function Giris() {
  const router = useRouter();
  const { colors } = useTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function girisYap() {
    if (!email.trim() || !password) {
      Alert.alert('E-posta ve şifrenizi giriniz.');
      return;
    }

    setBusy(true);

    try {
      await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
    } catch (error) {
      Alert.alert(
        'Giriş başarısız',
        'Bilgilerinizi ve internet bağlantınızı kontrol ediniz.'
      );
    } finally {
      setBusy(false);
    }
  }

  async function sifreSifirla() {
    if (!email.trim()) {
      Alert.alert('Önce e-posta adresinizi giriniz.');
      return;
    }

    setBusy(true);

    try {
      await sendPasswordResetEmail(
        auth,
        email.trim()
      );

      Alert.alert(
        'Şifre sıfırlama',
        'Adres uygunsa şifre sıfırlama bağlantısı gönderilecektir.'
      );
    } catch (error) {
      Alert.alert('İşlem tamamlanamadı.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sayfa style={{
      flexGrow: 1,
      justifyContent: 'center',
    }}>
      <Baslik style={{
        fontSize: 65,
        textAlign: 'center',
      }}>
        FitTrack
      </Baslik>

      <Yazi style={{ textAlign: 'center' }}>
        Her adım, yeni bir başlangıç.
      </Yazi>

      <Kart>
        <Baslik>Hoş geldin</Baslik>

        <Alan
          etiket="E-posta adresi"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <Alan
          etiket="Şifre"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <Buton
          baslik={busy ? 'İşlem yapılıyor...' : 'Giriş Yap'}
          disabled={busy}
          onPress={girisYap}
        />

        <Buton
          baslik="Şifremi Unuttum"
          renk={colors.lavender}
          metinRengi={colors.text}
          disabled={busy}
          onPress={sifreSifirla}
        />

        <Buton
          baslik="Yeni Hesap Oluştur"
          renk={colors.accent}
          disabled={busy}
          onPress={() => router.push('/kayit')}
        />
      </Kart>
    </Sayfa>
  );
}
