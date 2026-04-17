import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { colors, colorsDark, spacing, text as textTokens } from '../theme';
import { useRandomLab } from '../RandomLabContext';

interface Props {
  title: string;
  onBack?: () => void;
  style?: ViewStyle;
  rightLabel?: string;
  onRightPress?: () => void;
}

const ScreenHeader: React.FC<Props> = ({ title, onBack, style, rightLabel, onRightPress }) => {
  const { themeMode } = useRandomLab();
  const isDark = themeMode === 'dark';

  return (
    <View style={[styles.container, style]}>
      <View style={styles.side}>
        {onBack && (
          <TouchableOpacity style={styles.backButton} onPress={onBack}>
            <Text style={styles.backText}>{'\u2039'}</Text>
          </TouchableOpacity>
        )}
      </View>
      <Text style={[styles.title, isDark && { color: colorsDark.textMain }]}>{title}</Text>
      <View style={[styles.side, styles.rightSide]}>
        {rightLabel && onRightPress && (
          <TouchableOpacity style={styles.rightButton} onPress={onRightPress}>
            <Text style={styles.rightText}>{rightLabel}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  side: {
    width: 40,
    alignItems: 'flex-start',
  },
  rightSide: {
    alignItems: 'flex-end',
  },
  backButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    fontSize: 20,
    color: colors.primary,
  },
  rightButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 999,
  },
  rightText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '500',
  },
  title: {
    ...textTokens.headline,
    color: colors.textMain,
  },
});

export default ScreenHeader;
