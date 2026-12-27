import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Colors, Radii } from '../theme';

type ButtonVariant = 'yellow' | 'green' | 'orange' | 'blue' | 'neutral';

interface PlayfulButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const VARIANT_STYLES: Record<
  ButtonVariant,
  { bg: string; border: string; text: string }
> = {
  yellow: {
    bg: Colors.yellow,
    border: Colors.yellowShadow,
    text: Colors.text,
  },
  green: {
    bg: Colors.success,
    border: Colors.successShadow,
    text: Colors.white,
  },
  orange: {
    bg: Colors.hint,
    border: Colors.hintShadow,
    text: Colors.white,
  },
  blue: {
    bg: Colors.info,
    border: Colors.infoShadow,
    text: Colors.white,
  },
  neutral: {
    bg: Colors.surfaceMuted,
    border: Colors.borderStrong,
    text: Colors.text,
  },
};

export function PlayfulButton({
  label,
  onPress,
  variant = 'yellow',
  disabled = false,
  compact = false,
  style,
  accessibilityLabel,
}: PlayfulButtonProps) {
  const palette = VARIANT_STYLES[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [
        styles.base,
        compact ? styles.compact : styles.regular,
        {
          backgroundColor: palette.bg,
          borderBottomColor: palette.border,
          borderColor: palette.border,
        },
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <View style={styles.content}>
        <Text
          style={[
            styles.label,
            compact ? styles.labelCompact : styles.labelRegular,
            { color: palette.text },
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radii.md,
    borderWidth: 1,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  regular: {
    minHeight: 48,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  compact: {
    minHeight: 40,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    transform: [{ translateY: 2 }],
    borderBottomWidth: 2,
  },
  disabled: {
    opacity: 0.48,
  },
  label: {
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  labelRegular: {
    fontSize: 16,
  },
  labelCompact: {
    fontSize: 14,
  },
});
