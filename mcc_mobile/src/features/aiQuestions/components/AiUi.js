import { Pressable, StyleSheet, Text, View } from 'react-native';
import colors from '../../../theme/colors';

export function SecondaryButton({ label, onPress, disabled, selected }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{
        disabled: Boolean(disabled),
        selected: Boolean(selected),
      }}
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.secondary,
        selected && styles.selected,
        disabled && { opacity: 0.45 },
      ]}
    >
      <Text style={[styles.secondaryText, selected && { color: colors.white }]}>
        {label}
      </Text>
    </Pressable>
  );
}
export function Message({ children, error = false }) {
  if (!children) return null;
  return (
    <View
      style={[
        styles.message,
        error && { backgroundColor: colors.errorSurface },
      ]}
    >
      <Text
        accessibilityLiveRegion="polite"
        style={{
          color: error ? colors.error : colors.darkNeutral,
          lineHeight: 21,
        }}
      >
        {children}
      </Text>
    </View>
  );
}
export const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { gap: 18, paddingBottom: 36 },
  card: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  heading: { color: colors.black, fontSize: 18, fontWeight: '800' },
  text: { color: colors.darkNeutral, fontSize: 14, lineHeight: 21 },
  hint: { color: colors.mutedText, fontSize: 12, lineHeight: 18 },
  secondary: {
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    justifyContent: 'center',
  },
  secondaryText: { color: colors.darkNeutral, fontSize: 13, fontWeight: '700' },
  selected: {
    backgroundColor: colors.darkNeutral,
    borderColor: colors.darkNeutral,
  },
  message: {
    borderRadius: 12,
    backgroundColor: colors.warningSurface,
    padding: 12,
  },
  modal: { flex: 1, backgroundColor: colors.lightNeutral, padding: 20 },
  thumbnail: {
    height: 190,
    width: '100%',
    borderRadius: 10,
    backgroundColor: colors.lightNeutral,
  },
});
