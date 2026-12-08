import { useState } from 'react';
import {
  View,
  Modal,
  ScrollView,
  Pressable,
  Alert,
  Share,
  Switch,
  StyleSheet,
} from 'react-native';
import { useAuth, useTheme } from '../../context/AuthContext';
import {
  useActivities,
} from '../../hooks/useFitTrack';
import {
  aktiviteSil,
  aktiviteGuncelle,
  aktiviteleriGetir,
  rozetKaydet,
} from '../../services/firestoreService';
import {
  kazanilabilirRozetler,
} from '../../constants/badges';
import {
  sureFormatla,
  adimMesafesi,
  hizHesapla,
  kaloriHesapla,
  sayiFormatla,
} from '../../utils/calculations';
import RotaHaritasi from '../../components/RotaHaritasi';
import {
  Sayfa,
  Baslik,
  Yazi,
  Kart,
  Alan,
  Buton,
  Yukleniyor,
} from '../../components/UI';

const FILTERS = [
  'Tümü',
  'Yürüyüş',
  'Koşu',
  'Bisiklet',
];

export default function Gecmis() {
  const { user } = useAuth();
  const { colors } = useTheme();

  const {
    data: activities,
    loading,
    error,
  } = useActivities();

  const [filter, setFilter] = useState('Tümü');
  const [expanded, setExpanded] = useState(null);
  const [editing, setEditing] = useState(null);
  const [steps, setSteps] = useState('');
  const [minutes, setMinutes] = useState('');
  const [distance, setDistance] = useState('');
  const [saving, setSaving] = useState(false);

  const [sharing, setSharing] = useState(null);
  const [includeGps, setIncludeGps] = useState(false);

  const filtered = activities.filter(
    item =>
      filter === 'Tümü' ||
      item.type === filter
  );

  const number = value =>
    Number(value.trim().replace(',', '.'));

  function duzenle(item) {
    setEditing(item);

    setSteps(String(item.steps || 0));

    setMinutes(
      String((item.duration || 0) / 60)
    );

    setDistance(
      String(item.distance || 0)
    );
  }

  function paylasimAc(item) {
    setIncludeGps(false);
    setSharing(item);
  }

  function paylasimMetniOlustur(item, withGps) {
    const lines = [
      `FitTrack Aktivite Özeti (${item.date})`,
      `Tür: ${item.type}`,
      `Süre: ${sureFormatla(item.duration || 0)}`,
      `Mesafe: ${Number(item.distance || 0).toFixed(2)} km`,
      `Ortalama hız: ${Number(item.speed || 0).toFixed(2)} km/sa`,
      `Tahmini kalori: ${item.calories || 0} kcal`,
    ];

    if (item.type !== 'Bisiklet') {
      lines.splice(
        2,
        0,
        `Adım: ${sayiFormatla(item.steps || 0)}`
      );
    }

    if (withGps && item.route?.length > 0) {
      const start = item.route[0];
      const end = item.route[item.route.length - 1];

      lines.push(
        `Başlangıç GPS: ${start.latitude.toFixed(5)}, ${start.longitude.toFixed(5)}`,
        `Bitiş GPS: ${end.latitude.toFixed(5)}, ${end.longitude.toFixed(5)}`
      );
    }

    return lines.join('\n');
  }

  async function paylas() {
    if (!sharing) return;

    try {
      const message = paylasimMetniOlustur(
        sharing,
        includeGps
      );

      await Share.share({ message });
      setSharing(null);
    } catch {
      Alert.alert('Aktivite paylaşılamadı.');
    }
  }

  async function guncelle() {
    if (!editing || saving) return;

    const bike = editing.type === 'Bisiklet';

    const newSteps =
      bike ? 0 : number(steps);

    const duration = Math.round(
      number(minutes) * 60
    );

    // GPS mesafesi düzenleme sırasında korunur.
    const newDistance =
      editing.distanceSource === 'gps'
        ? editing.distance
        : editing.distanceSource === 'step_estimate'
        ? adimMesafesi(newSteps)
        : number(distance);

    if (
      !Number.isInteger(newSteps) ||
      newSteps < 0 ||
      newSteps > 200000 ||
      !Number.isFinite(duration) ||
      duration <= 0 ||
      duration > 86400 ||
      !Number.isFinite(newDistance) ||
      newDistance < 0 ||
      newDistance > 1000 ||
      (bike && newDistance <= 0)
    ) {
      Alert.alert('Geçerli değerler giriniz.');
      return;
    }

    setSaving(true);

    try {
      await aktiviteGuncelle(
        user.uid,
        editing.id,
        {
          steps: newSteps,
          stepSource: bike
            ? 'none'
            : newSteps === editing.steps
            ? editing.stepSource || 'manual'
            : 'manual',
          duration,
          distance: Number(
            newDistance.toFixed(3)
          ),
          calories: kaloriHesapla(
            editing.type,
            duration
          ),
          speed: Number(
            hizHesapla(
              newDistance,
              duration
            ).toFixed(2)
          ),
        }
      );

      setEditing(null);

      // Düzenleme sonucunda yeni başarı oluşabilir.
      try {
        const all =
          await aktiviteleriGetir(user.uid);

        const eligible =
          kazanilabilirRozetler(all);

        const earned = [];

        for (const badge of eligible) {
          if (await rozetKaydet(user.uid, badge)) {
            earned.push(badge.name);
          }
        }

        if (earned.length > 0) {
          Alert.alert(
            'Yeni başarı!',
            earned.join(', ')
          );
        }
      } catch (error) {
        console.log(error.message);
      }
    } catch (error) {
      Alert.alert('Aktivite güncellenemedi.');
    } finally {
      setSaving(false);
    }
  }

  function sil(item) {
    Alert.alert(
      'Aktiviteyi Sil',
      'Bu kayıt kalıcı olarak silinecektir.',
      [
        {
          text: 'Vazgeç',
          style: 'cancel',
        },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await aktiviteSil(
                user.uid,
                item.id
              );
            } catch {
              Alert.alert('Aktivite silinemedi.');
            }
          },
        },
      ]
    );
  }

  if (loading) return <Yukleniyor />;

  return (
    <Sayfa>
      <Baslik>Aktivite günlüğüm</Baslik>

      {error && (
        <Yazi style={{ color: colors.danger }}>
          Aktivite kayıtları yüklenemedi.
        </Yazi>
      )}

      <View style={styles.filters}>
        {FILTERS.map(item => (
          <Pressable
            key={item}
            accessibilityRole="button"
            accessibilityState={{
              selected: filter === item,
            }}
            onPress={() => setFilter(item)}
            style={[
              styles.filter,
              {
                backgroundColor:
                  filter === item
                    ? colors.secondary
                    : colors.lavender,
              },
            ]}
          >
            <Yazi bold style={{
              color: filter === item
                ? colors.white
                : colors.text,
            }}>
              {item}
            </Yazi>
          </Pressable>
        ))}
      </View>

      <Yazi>
        {filtered.length} aktivite bulundu.
      </Yazi>

      {filtered.map(item => (
        <Kart key={item.id}>
          <Yazi bold style={{ fontSize: 21 }}>
            {item.type === 'Yürüyüş'
              ? '🚶'
              : item.type === 'Koşu'
              ? '🏃'
              : '🚴'
            } {item.type}
          </Yazi>

          <Yazi>{item.date}</Yazi>

          <Yazi>
            Adım: {
              sayiFormatla(item.steps || 0)
            }
          </Yazi>

          <Yazi>
            Süre: {
              sureFormatla(item.duration || 0)
            }
          </Yazi>

          <Yazi>
            Mesafe: {
              Number(item.distance || 0).toFixed(2)
            } km
          </Yazi>

          <Yazi>
            Ortalama hız: {
              Number(item.speed || 0).toFixed(2)
            } km/sa
          </Yazi>

          <Yazi>
            Tahmini kalori: {
              item.calories || 0
            } kcal
          </Yazi>

          <Yazi>
            Adım kaynağı: {
              item.stepSource === 'sensor'
                ? 'Pedometer'
                : item.stepSource === 'none'
                ? 'Uygulanamaz'
                : 'Manuel'
            }
          </Yazi>

          <Yazi>
            Mesafe kaynağı: {
              item.distanceSource === 'gps'
                ? 'GPS'
                : item.distanceSource === 'manual'
                ? 'Manuel'
                : 'Adım tahmini'
            }
          </Yazi>

          {item.route?.length > 0 && (
            <>
              <Buton
                baslik={
                  expanded === item.id
                    ? 'Rotayı Gizle'
                    : 'Rotayı Görüntüle'
                }
                renk={colors.blue}
                metinRengi={colors.text}
                onPress={() =>
                  setExpanded(
                    expanded === item.id
                      ? null
                      : item.id
                  )
                }
              />

              {expanded === item.id && (
                <RotaHaritasi route={item.route} />
              )}
            </>
          )}

          <Buton
            baslik="Paylaş"
            renk={colors.blue}
            metinRengi={colors.text}
            onPress={() => paylasimAc(item)}
          />

          <Buton
            baslik="Düzenle"
            renk={colors.lavender}
            metinRengi={colors.text}
            onPress={() => duzenle(item)}
          />

          <Buton
            baslik="Sil"
            renk={colors.rose}
            metinRengi={colors.danger}
            onPress={() => sil(item)}
          />
        </Kart>
      ))}

      {filtered.length === 0 && (
        <Kart>
          <Yazi>Aktivite kaydı bulunamadı.</Yazi>
        </Kart>
      )}

      <Modal
        visible={Boolean(editing)}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!saving) setEditing(null);
        }}
      >
        <View style={styles.overlay}>
          <ScrollView
            contentContainerStyle={styles.modal}
            keyboardShouldPersistTaps="handled"
          >
            <Kart>
              <Baslik>Aktiviteyi düzenle</Baslik>

              {editing?.type !== 'Bisiklet' && (
                <Alan
                  etiket="Adım sayısı"
                  value={steps}
                  onChangeText={setSteps}
                  keyboardType="number-pad"
                  editable={!saving}
                />
              )}

              <Alan
                etiket="Süre (dakika)"
                value={minutes}
                onChangeText={setMinutes}
                keyboardType="decimal-pad"
                editable={!saving}
              />

              {editing?.distanceSource === 'manual' && (
                <Alan
                  etiket="Mesafe (km)"
                  value={distance}
                  onChangeText={setDistance}
                  keyboardType="decimal-pad"
                  editable={!saving}
                />
              )}

              {editing?.distanceSource === 'gps' && (
                <Yazi>
                  GPS ile ölçülmüş mesafe korunacaktır.
                </Yazi>
              )}

              {editing?.distanceSource === 'step_estimate' && (
                <Yazi>
                  Mesafe yeni adım sayısına göre
                  hesaplanacaktır.
                </Yazi>
              )}

              <Buton
                baslik="Değişiklikleri Kaydet"
                onPress={guncelle}
                disabled={saving}
              />

              <Buton
                baslik="Vazgeç"
                renk={colors.lavender}
                metinRengi={colors.text}
                onPress={() => setEditing(null)}
                disabled={saving}
              />
            </Kart>
          </ScrollView>
        </View>
      </Modal>

      <Modal
        visible={Boolean(sharing)}
        transparent
        animationType="slide"
        onRequestClose={() => setSharing(null)}
      >
        <View style={styles.overlay}>
          <ScrollView
            contentContainerStyle={styles.modal}
            keyboardShouldPersistTaps="handled"
          >
            <Kart>
              <Baslik>Aktiviteyi paylaş</Baslik>

              {sharing && (
                <>
                  <Kart style={{ backgroundColor: colors.lavender }}>
                    <Yazi>
                      {paylasimMetniOlustur(sharing, includeGps)}
                    </Yazi>
                  </Kart>

                  {sharing.route?.length > 0 && (
                    <View style={styles.switchRow}>
                      <Yazi style={{ flex: 1 }}>
                        GPS koordinatlarını paylaşıma dahil et
                      </Yazi>

                      <Switch
                        accessibilityLabel="GPS koordinatlarını paylaşıma dahil et"
                        value={includeGps}
                        onValueChange={setIncludeGps}
                        trackColor={{
                          false: colors.border,
                          true: colors.secondary,
                        }}
                      />
                    </View>
                  )}
                </>
              )}

              <Buton
                baslik="Paylaş"
                onPress={paylas}
              />

              <Buton
                baslik="Vazgeç"
                renk={colors.lavender}
                metinRengi={colors.text}
                onPress={() => setSharing(null)}
              />
            </Kart>
          </ScrollView>
        </View>
      </Modal>
    </Sayfa>
  );
}

const styles = StyleSheet.create({
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  filter: {
    paddingVertical: 10,
    paddingHorizontal: 13,
    minHeight: 44,
    borderRadius: 20,
  },
  overlay: {
    flex: 1,
    backgroundColor: '#00000066',
  },
  modal: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
});
