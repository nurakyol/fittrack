import { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import MapView, {
  Marker,
  Polyline,
} from 'react-native-maps';
import { Kart, Yazi } from './UI';
import { useTheme } from '../context/AuthContext';

export default function RotaHaritasi({ route = [] }) {
  const { colors } = useTheme();
  const map = useRef(null);

  useEffect(() => {
    if (route.length > 1) {
      map.current?.fitToCoordinates(
        route,
        {
          edgePadding: {
            top: 35,
            bottom: 35,
            left: 35,
            right: 35,
          },
          animated: false,
        }
      );
    }
  }, [route]);

  if (!route.length) {
    return (
      <Kart style={{
        backgroundColor: colors.blue,
      }}>
        <Yazi bold>GPS rotası</Yazi>
        <Yazi>
          Henüz geçerli konum verisi alınmadı.
          Açık alanda tekrar deneyiniz.
        </Yazi>
      </Kart>
    );
  }

  const groups = {};

  route.forEach(point => {
    const key = point.segment || 1;

    if (!groups[key]) groups[key] = [];

    groups[key].push(point);
  });

  return (
    <MapView
      ref={map}
      style={styles.map}
      initialRegion={{
        latitude: route[0].latitude,
        longitude: route[0].longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      }}
    >
      {Object.entries(groups).map(([id, points]) => (
        <Polyline
          key={id}
          coordinates={points}
          strokeColor={colors.secondary}
          strokeWidth={5}
        />
      ))}

      <Marker
        coordinate={route[0]}
        title="Başlangıç"
        pinColor={colors.secondary}
      />

      {route.length > 1 && (
        <Marker
          coordinate={route[route.length - 1]}
          title="Son konum"
          pinColor={colors.accent}
        />
      )}
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: {
    width: '100%',
    height: 250,
    borderRadius: 18,
  },
});
