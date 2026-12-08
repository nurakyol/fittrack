import {
  useState,
  useEffect,
  useCallback,
} from 'react';
import {
  View,
  Alert,
  AppState,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import {
  Accelerometer,
  Gyroscope,
} from 'expo-sensors';
import Svg, {
  Line,
  Polyline,
} from 'react-native-svg';
import { useTheme } from '../../context/AuthContext';
import {
  Sayfa,
  Baslik,
  Yazi,
  Kart,
  Buton,
} from '../../components/UI';

const LIMIT = 40;

export default function Sensorler() {
  const { colors, isDark } = useTheme();

  const AXES = [
    {
      id: 'x',
      color: colors.accent,
      background: colors.rose,
      dash: undefined,
    },
    {
      id: 'y',
      color: colors.secondary,
      background: colors.blue,
      dash: '5 2',
    },
    {
      id: 'z',
      color: isDark ? '#E0987E' : '#A15F49',
      background: colors.peach,
      dash: '2 3',
    },
  ];

  const [sensor, setSensor] =
    useState('accelerometer');

  const [active, setActive] = useState(false);
  const [history, setHistory] = useState([]);

  const [data, setData] = useState({
    x: 0,
    y: 0,
    z: 0,
  });

  useFocusEffect(
    useCallback(() => {
      return () => setActive(false);
    }, [])
  );

  useEffect(() => {
    const listener = AppState.addEventListener(
      'change',
      state => {
        if (state === 'background') {
          setActive(false);
        }
      }
    );

    return () => listener.remove();
  }, []);

  useEffect(() => {
    if (!active) return;

    let cancelled = false;
    let subscription = null;

    const selected =
      sensor === 'accelerometer'
        ? Accelerometer
        : Gyroscope;

    async function baslat() {
      try {
        const available =
          await selected.isAvailableAsync();

        if (cancelled) return;

        if (!available) {
          Alert.alert('Sensör desteklenmiyor.');
          setActive(false);
          return;
        }

        const permission =
          await selected.requestPermissionsAsync();

        if (cancelled) return;

        if (!permission.granted) {
          Alert.alert('Sensör izni verilmedi.');
          setActive(false);
          return;
        }

        selected.setUpdateInterval(200);

        subscription = selected.addListener(
          measurement => {
            if (cancelled) return;

            setData(measurement);

            setHistory(previous =>
              [...previous, measurement]
                .slice(-LIMIT)
            );
          }
        );
      } catch (error) {
        if (!cancelled) {
          Alert.alert('Sensör başlatılamadı.');
          setActive(false);
        }
      }
    }

    baslat();

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [active, sensor]);

  function sensorDegistir(value) {
    setActive(false);
    setSensor(value);
    setHistory([]);
    setData({ x: 0, y: 0, z: 0 });
  }

  const unit =
    sensor === 'accelerometer'
      ? 'g'
      : 'rad/s';

  const magnitude =
    Math.hypot(data.x, data.y, data.z);

  // Grafik ölçeğini gelen ölçümlere göre ayarla
  const scale = Math.max(
    2,
    ...history.flatMap(item =>
      [item.x, item.y, item.z].map(Math.abs)
    )
  );

  function points(axis) {
    return history.map((item, index) => {
      const x =
        index * 300 / (LIMIT - 1);

      const y =
        75 - (item[axis] / scale) * 70;

      return `${x},${y}`;
    }).join(' ');
  }

  return (
    <Sayfa>
      <Baslik>Hareketini keşfet</Baslik>

      <Buton
        baslik="Accelerometer – İvmeölçer"
        renk={
          sensor === 'accelerometer'
            ? colors.secondary
            : colors.lavender
        }
        metinRengi={
          sensor === 'accelerometer'
            ? colors.white
            : colors.text
        }
        onPress={() =>
          sensorDegistir('accelerometer')
        }
      />

      <Buton
        baslik="Gyroscope – Jiroskop"
        renk={
          sensor === 'gyroscope'
            ? colors.secondary
            : colors.lavender
        }
        metinRengi={
          sensor === 'gyroscope'
            ? colors.white
            : colors.text
        }
        onPress={() =>
          sensorDegistir('gyroscope')
        }
      />

      <View style={{
        flexDirection: 'row',
        gap: 8,
      }}>
        {AXES.map(axis => (
          <Kart
            key={axis.id}
            style={{
              flex: 1,
              padding: 10,
              backgroundColor: axis.background,
            }}
          >
            <Yazi>
              {axis.id.toUpperCase()} ekseni
            </Yazi>

            <Yazi bold style={{ fontSize: 22 }}>
              {data[axis.id].toFixed(2)}
            </Yazi>

            <Yazi>{unit}</Yazi>
          </Kart>
        ))}
      </View>

      <Kart>
        <Yazi bold>
          Gerçek zamanlı sensör grafiği
        </Yazi>

        <Svg
          width="100%"
          height={180}
          viewBox="0 0 300 150"
        >
          {[5, 40, 75, 110, 145].map(y => (
            <Line
              key={y}
              x1={0}
              x2={300}
              y1={y}
              y2={y}
              stroke={colors.border}
            />
          ))}

          {AXES.map(axis => (
            <Polyline
              key={axis.id}
              points={points(axis.id)}
              stroke={axis.color}
              strokeWidth={2.5}
              strokeDasharray={axis.dash}
              fill="none"
            />
          ))}
        </Svg>

        <Yazi>
          X: düz · Y: kesikli · Z: noktalı
        </Yazi>

        <Yazi>
          Grafik ölçeği:
          {' -'}{scale.toFixed(2)}
          {' / +'}{scale.toFixed(2)} {unit}
        </Yazi>

        <Yazi>
          Ölçüm aralığı: 200 ms
        </Yazi>
      </Kart>

      <Kart style={{
        backgroundColor: colors.lavender,
      }}>
        <Yazi>Vektör büyüklüğü</Yazi>

        <Yazi bold style={{ fontSize: 32 }}>
          {magnitude.toFixed(2)} {unit}
        </Yazi>
      </Kart>

      <Buton
        baslik={
          active
            ? 'Sensörü Durdur'
            : 'Sensörü Başlat'
        }
        renk={
          active
            ? colors.accent
            : colors.secondary
        }
        onPress={() => {
          if (!active) setHistory([]);
          setActive(value => !value);
        }}
      />
    </Sayfa>
  );
}
