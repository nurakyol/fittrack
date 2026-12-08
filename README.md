# FitTrack – Fiziksel Aktivite Takip Uygulaması

FitTrack, kullanıcıların yürüyüş, koşu ve bisiklet aktivitelerini gerçek zamanlı GPS ve hareket sensörleri (Pedometer, Accelerometer, Gyroscope) ile takip edebilecekleri, manuel aktivite ekleyebilecekleri, günlük hedeflerini ve istatistiklerini izleyebilecekleri, başarı rozetleri kazanabilecekleri ve yerel bildirim hatırlatıcıları planlayabilecekleri React Native (Expo) tabanlı mobil uygulamadır.

## Kullanılan Teknolojiler ve Kütüphaneler

- **Framework:** React Native, Expo (`expo-router`, `expo-font`, `expo-status-bar`, `expo-constants`, `expo-linking`)
- **Dil:** JavaScript
- **Kimlik Doğrulama & Veritabanı:** `firebase` (Firebase Authentication & Cloud Firestore), `@react-native-async-storage/async-storage`
- **Konum ve Harita:** `expo-location`, `react-native-maps`
- **Cihaz Sensörleri ve Geri Bildirim:** `expo-sensors` (Pedometer, Accelerometer, Gyroscope), `expo-haptics`
- **Bildirimler:** `expo-notifications`
- **Grafik ve İkonlar:** `react-native-svg`, `@expo/vector-icons`
- **Yazı Tipleri:** `@expo-google-fonts/marck-script`, `@expo-google-fonts/andika`

## Kurulum Komutları

1. Proje dizinine geçin ve bağımlılıkları yükleyin:
   ```bash
   cd fittrack
   npm install
   ```
2. Bağımlılık uyumluluğunu kontrol edin:
   ```bash
   npx expo-doctor
   ```
3. Uygulamayı Expo Go ile başlatın:
   ```bash
   npx expo start --go --clear
   ```
   Aynı ağ üzerinden bağlantı kurulamıyorsa:
   ```bash
   npx expo start --go --tunnel
   ```

## Firebase Bağlantı Adımları

1. [Firebase Console](https://console.firebase.google.com/) üzerinde **FitTrack** adında yeni bir proje oluşturun.
2. Proje içine **Web uygulaması** (`FitTrack Mobile`) ekleyin ve size verilen `firebaseConfig` nesnesini kopyalayın.
3. `config/firebase.js` dosyasındaki `firebaseConfig` placeholder alanlarını (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`) kendi değerlerinizle doldurun.
4. **Build → Authentication → Sign-in method** bölümünden **Email/Password** sağlayıcısını etkinleştirin.
5. **Build → Firestore Database** bölümünden Production Mode ile standart bir Firestore veritabanı oluşturun.

## Firestore Güvenlik Kuralları

Firebase Console **Firestore Database → Rules** sekmesine aşağıdaki kuralları ekleyin:

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {

    function isOwner(uid) {
      return request.auth != null
        && request.auth.uid == uid;
    }

    match /users/{uid} {
      allow read, create, update:
        if isOwner(uid);

      match /activities/{activityId} {
        allow read, create, update, delete:
          if isOwner(uid);
      }

      match /achievements/{badgeId} {
        allow read, create:
          if isOwner(uid);
      }
    }
  }
}
```

## Geliştirilen Ek Özellikler (Adım 42)

1. **Görev 1 – Karanlık Mod:**
   - Kullanıcılar **Profil → Görünüm → Karanlık mod** anahtarı veya **Ana Sayfa** sağ üst köşesindeki tema ikonu üzerinden açık ve koyu tema arasında geçiş yapabilir.
   - Tema tercihi `AsyncStorage` (`fittrack_theme`) üzerinde kalıcı olarak saklanır.
   - `Marck Script` ve `Andika` yazı tipleri ile yüksek kontrast (en az 4,5:1) korunmuştur.
2. **Görev 2 – Aktivite Paylaşma:**
   - **Aktivite Günlüğüm (`gecmis.js`)** ekranındaki her aktivite kartına **Paylaş** butonu eklenmiştir.
   - React Native `Share` API kullanılarak aktivite özeti diğer uygulamalarla paylaşılır.
   - GPS rotası bulunan aktivitelerde kullanıcı açıkça **"GPS koordinatlarını paylaşıma dahil et"** seçeneğini etkinleştirmedikçe koordinatlar paylaşım metnine eklenmez.

> **Güvenlik Notu:** Gerçek kullanıcı şifreleri, kişisel aktivite kayıtları, GPS rotaları ve Firebase yönetici anahtarları repository içinde paylaşılmamalıdır.
