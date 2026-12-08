import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { FONTS } from '../constants/theme';
import { useTheme } from '../context/AuthContext';

export function Yazi({ children, bold, style, ...props }) {
  const { colors } = useTheme();

  return (
    <Text
      {...props}
      style={[
        styles.yazi,
        { color: colors.text },
        bold && { fontFamily: FONTS.bold },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function Baslik({ children, style }) {
  const { colors } = useTheme();

  return (
    <Text
      style={[
        styles.baslik,
        { color: colors.titleColor || colors.primary },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function Buton({
  baslik,
  onPress,
  renk,
  metinRengi,
  disabled = false,
}) {
  const { colors } = useTheme();
  const bg = renk ?? colors.secondary;
  const fg = metinRengi ?? colors.white;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.buton,
        { backgroundColor: bg },
        { opacity: disabled ? 0.5 : pressed ? 0.8 : 1 },
      ]}
    >
      <Yazi bold style={{ color: fg }}>
        {baslik}
      </Yazi>
    </Pressable>
  );
}

export function Alan({ etiket, style, ...props }) {
  const { colors } = useTheme();

  return (
    <View style={{ gap: 5 }}>
      {etiket && <Yazi bold>{etiket}</Yazi>}

      <TextInput
        accessibilityLabel={etiket}
        placeholderTextColor={colors.muted}
        {...props}
        style={[
          styles.input,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            color: colors.text,
          },
          style,
        ]}
      />
    </View>
  );
}

export function Kart({ children, style }) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.kart,
        {
          backgroundColor: colors.surface,
          shadowColor: colors.text,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Sayfa({ children, style }) {
  const { colors } = useTheme();

  return (
    <ScrollView
      style={[styles.sayfa, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.icerik, style]}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export function Yukleniyor() {
  const { colors } = useTheme();

  return (
    <View style={[styles.orta, { backgroundColor: colors.background }]}>
      <ActivityIndicator
        size="large"
        color={colors.titleColor || colors.primary}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  yazi: {
    fontFamily: FONTS.regular,
    fontSize: 15,
  },
  baslik: {
    fontFamily: FONTS.title,
    fontSize: 38,
  },
  buton: {
    minHeight: 48,
    padding: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    minHeight: 48,
    padding: 13,
    borderWidth: 1,
    borderRadius: 12,
    fontFamily: FONTS.regular,
    fontSize: 16,
  },
  kart: {
    borderRadius: 20,
    padding: 17,
    gap: 10,
    elevation: 2,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  sayfa: {
    flex: 1,
  },
  icerik: {
    padding: 18,
    paddingBottom: 35,
    gap: 14,
  },
  orta: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
