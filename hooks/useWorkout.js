import {
  useState,
  useRef,
  useEffect,
  useCallback,
} from 'react';
import { AppState } from 'react-native';
import * as Location from 'expo-location';
import {
  Pedometer,
  Accelerometer,
} from 'expo-sensors';
import {
  haversine,
  yerelTarih,
} from '../utils/calculations';

export function useWorkout() {
  const [status, setStatus] = useState('ready');
  const [seconds, setSeconds] = useState(0);
  const [steps, setSteps] = useState(0);
  const [distance, setDistance] = useState(0);
  const [route, setRoute] = useState([]);
  const [gpsReady, setGpsReady] = useState(false);
  const [hasGPS, setHasGPS] = useState(false);
  const [stepSensor, setStepSensor] = useState(false);
  const [hasStepSensor, setHasStepSensor] = useState(false);
  const [starting, setStarting] = useState(false);
  const [date, setDate] = useState(yerelTarih());

  const resources = useRef({
    gps: null,
    pedometer: null,
    accelerometer: null,
    timer: null,
  });

  const tracking = useRef({
    active: false,
    elapsed: 0,
    startTime: 0,
    lastStartAt: 0,
    distance: 0,
    steps: 0,
    route: [],
    lastPoint: null,
    segment: 0,
    generation: 0,
    pedometerGotEvent: false,
    lastStepAt: 0,
  });

  const stopResources = useCallback(() => {
    resources.current.gps?.remove();
    resources.current.pedometer?.remove();
    resources.current.accelerometer?.remove();

    if (resources.current.timer) {
      clearInterval(resources.current.timer);
    }

    resources.current = {
      gps: null,
      pedometer: null,
      accelerometer: null,
      timer: null,
    };
  }, []);

  const pause = useCallback(
    (force = false) => {
      const t = tracking.current;

      if (!force && t.active && Date.now() - t.lastStartAt < 1500) {
        return;
      }

      t.generation += 1;

      if (t.active) {
        t.elapsed += Date.now() - t.startTime;
      }

      t.active = false;
      t.lastPoint = null;

      stopResources();

      setSeconds(Math.floor(t.elapsed / 1000));
      setStarting(false);
      setGpsReady(false);
      setStepSensor(false);

      setStatus(old =>
        old === 'running' ? 'paused' : old
      );
    },
    [stopResources]
  );

  const reset = useCallback(() => {
    pause(true);

    tracking.current = {
      active: false,
      elapsed: 0,
      startTime: 0,
      lastStartAt: 0,
      distance: 0,
      steps: 0,
      route: [],
      lastPoint: null,
      segment: 0,
      generation: tracking.current.generation + 1,
      pedometerGotEvent: false,
      lastStepAt: 0,
    };

    setStatus('ready');
    setSeconds(0);
    setSteps(0);
    setDistance(0);
    setRoute([]);
    setGpsReady(false);
    setHasGPS(false);
    setStepSensor(false);
    setHasStepSensor(false);
    setDate(yerelTarih());
  }, [pause]);

  async function start(type) {
    const t = tracking.current;

    if (starting || t.active) return;

    setStarting(true);

    if (status === 'ready') {
      setDate(yerelTarih());
    }

    const generation = ++t.generation;

    const cancelled = () =>
      tracking.current.generation !== generation;

    const now = Date.now();
    t.segment += 1;
    t.lastPoint = null;
    t.active = true;
    t.startTime = now;
    t.lastStartAt = now;
    t.pedometerGotEvent = false;

    setStatus('running');
    setStarting(false);

    if (resources.current.timer) {
      clearInterval(resources.current.timer);
    }

    resources.current.timer = setInterval(() => {
      if (!t.active || cancelled()) return;
      setSeconds(
        Math.floor(
          (t.elapsed + (Date.now() - t.startTime)) / 1000
        )
      );
    }, 500);

    let locationAllowed = false;

    try {
      const permission =
        await Location.requestForegroundPermissionsAsync();
      const servicesEnabled =
        await Location.hasServicesEnabledAsync();

      locationAllowed = Boolean(
        permission?.granted && servicesEnabled
      );
    } catch (error) {
      console.log('Konum hatası:', error?.message || error);
      locationAllowed = false;
    }

    if (cancelled() || !t.active) return;

    if (locationAllowed) {
      try {
        const sub = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            distanceInterval: 5,
            timeInterval: 2000,
          },
          location => {
            if (!t.active || cancelled()) return;

            const c = location.coords;

            if (
              c.accuracy == null ||
              c.accuracy > 25
            ) {
              return;
            }

            const point = {
              latitude: c.latitude,
              longitude: c.longitude,
              segment: t.segment,
              timestamp: location.timestamp,
            };

            const last = t.lastPoint;

            if (last) {
              const meters = haversine(last, point);

              const dt =
                (point.timestamp - last.timestamp) / 1000;

              if (dt <= 0) return;

              if (meters < 3) return;

              const maxSpeed =
                type === 'Bisiklet' ? 25 :
                type === 'Koşu' ? 12 : 5;

              if (meters / dt > maxSpeed) return;

              t.distance += meters;

              setDistance(t.distance / 1000);
            }

            t.lastPoint = point;

            t.route.push({
              latitude: point.latitude,
              longitude: point.longitude,
              segment: point.segment,
            });

            setHasGPS(true);

            if (t.route.length > 3000) {
              t.route = t.route.filter(
                (_, i, all) =>
                  i % 2 === 0 || i === all.length - 1
              );
            }

            setRoute([...t.route]);
          }
        );

        if (cancelled() || !t.active) {
          sub.remove();
        } else {
          resources.current.gps = sub;
          setGpsReady(true);
        }
      } catch (error) {
        if (!cancelled()) setGpsReady(false);
      }
    }

    if (cancelled() || !t.active) return;

    // Yürüyüş veya Koşu için adım sayar (Önce Pedometer, gelmezse İvmeölçer fallback)
    if (type !== 'Bisiklet') {
      const previousSteps = t.steps;

      try {
        const available = await Pedometer.isAvailableAsync();
        if (available && typeof Pedometer.requestPermissionsAsync === 'function') {
          await Promise.race([
            Pedometer.requestPermissionsAsync(),
            new Promise(resolve => setTimeout(() => resolve({ granted: true }), 1500)),
          ]);
        }

        if (available && !cancelled() && t.active) {
          const pedSub = Pedometer.watchStepCount(result => {
            if (!t.active || cancelled()) return;
            const count = Number(result?.steps) || 0;
            if (count > 0) {
              t.pedometerGotEvent = true;
            }
            t.steps = previousSteps + count;
            setSteps(t.steps);
            setStepSensor(true);
            setHasStepSensor(true);
          });

          resources.current.pedometer = pedSub;
        }
      } catch (error) {
        console.log('Pedometer hatası:', error?.message || error);
      }

      // İvmeölçer ile adım sayma (Expo Go / Pedometer sessiz kaldığında devreye girer)
      try {
        const accAvailable = await Accelerometer.isAvailableAsync();
        if (accAvailable && !cancelled() && t.active) {
          if (typeof Accelerometer.setUpdateInterval === 'function') {
            Accelerometer.setUpdateInterval(150);
          }

          let wasAbove = false;
          const threshold = type === 'Koşu' ? 1.55 : 1.28;

          const accSub = Accelerometer.addListener(({ x = 0, y = 0, z = 0 }) => {
            if (!t.active || cancelled()) return;
            // Pedometer zaten aktif olarak adım üretiyorsa çift saymayı önle
            if (t.pedometerGotEvent) return;

            const mag = Math.hypot(x, y, z);
            const nowMs = Date.now();

            if (mag > threshold && !wasAbove && nowMs - t.lastStepAt > 280) {
              wasAbove = true;
              t.lastStepAt = nowMs;
              t.steps += 1;
              setSteps(t.steps);
              setStepSensor(true);
              setHasStepSensor(true);
            } else if (mag < 1.1) {
              wasAbove = false;
            }
          });

          resources.current.accelerometer = accSub;
          setStepSensor(true);
          setHasStepSensor(true);
        }
      } catch (error) {
        console.log('Accelerometer adım hatası:', error?.message || error);
      }
    }
  }

  function finish() {
    pause(true);
    setStatus('finished');
  }

  function manual() {
    reset();
    setStatus('manual');
  }

  useEffect(() => {
    const listener = AppState.addEventListener(
      'change',
      state => {
        if (state === 'background') {
          pause(false);
        }
      }
    );

    return () => listener.remove();
  }, [pause]);

  useEffect(() => {
    return () => {
      tracking.current.active = false;
      tracking.current.generation += 1;
      stopResources();
    };
  }, [stopResources]);

  return {
    status,
    seconds,
    steps,
    distance,
    route,
    gpsReady,
    hasGPS,
    stepSensor,
    hasStepSensor,
    starting,
    date,

    start,
    pause,
    finish,
    reset,
    manual,
  };
}