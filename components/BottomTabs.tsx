import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import type { NavigationProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors, colorsDark, radius, spacing } from '../theme';
import { useRandomLab } from '../RandomLabContext';
import type { RootStackParamList } from '../App';

export type TabKey = 'Home' | 'History' | 'Game' | 'SavedSets' | 'Settings';

interface Props {
  active: TabKey;
}

const TABS: { key: TabKey; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'Home',      label: 'Home',      icon: 'home-outline'            },
  { key: 'History',   label: 'History',   icon: 'time-outline'            },
  { key: 'Game',      label: 'Game',      icon: 'game-controller-outline' },
  { key: 'SavedSets', label: 'Saved Sets',icon: 'bookmark-outline'        },
  { key: 'Settings',  label: 'Settings',  icon: 'settings-outline'        },
];

const BottomTabs: React.FC<Props> = ({ active }) => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { themeMode } = useRandomLab();
  const isDark = themeMode === 'dark';

  const containerBg = isDark ? 'rgba(15,23,42,0.92)' : 'rgba(255,255,255,0.88)';
  const borderColor = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)';

  return (
    <View style={[styles.container, { backgroundColor: containerBg, borderColor }]}>
      {TABS.map((tab) => {
        const focused = tab.key === active;
        const isGame  = tab.key === 'Game';

        if (isGame) {
          return (
            <TouchableOpacity
              key={tab.key}
              style={styles.gameTabWrapper}
              activeOpacity={0.85}
              onPress={() => { if (!focused) navigation.navigate('Game'); }}
            >
              <LinearGradient
                colors={focused ? ['#7C3AED', '#4F46E5'] : ['#6D28D9', '#4338CA']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.gameButton, focused && styles.gameButtonActive]}
              >
                <Ionicons
                  name={focused ? 'game-controller' : 'game-controller-outline'}
                  size={26}
                  color="#FFFFFF"
                />
              </LinearGradient>
              <Text style={[styles.gameLabel, focused && styles.gameLabelActive]}>
                Game
              </Text>
            </TouchableOpacity>
          );
        }

        const activeColor = colors.primary;
        const inactiveColor = isDark ? colorsDark.textSubtle : colors.textSubtle;

        return (
          <TouchableOpacity
            key={tab.key}
            style={styles.tab}
            activeOpacity={0.8}
            onPress={() => { if (!focused) navigation.navigate(tab.key as any); }}
          >
            <View style={styles.iconArea}>
              <Ionicons
                name={focused ? (tab.icon.replace('-outline', '') as keyof typeof Ionicons.glyphMap) : tab.icon}
                size={22}
                color={focused ? activeColor : inactiveColor}
              />
              {focused && <View style={[styles.dot, { backgroundColor: activeColor }]} />}
            </View>
            <Text style={[styles.label, { color: focused ? activeColor : inactiveColor }, focused && styles.labelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.xl,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 12,
  },

  // ── Regular tabs ──────────────────────────────────────────────
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 2,
  },
  iconArea: {
    alignItems: 'center',
    marginBottom: 2,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 2,
  },
  label: {
    fontSize: 10,
    fontWeight: '500',
  },
  labelActive: {
    fontWeight: '700',
  },

  // ── Game centre button ────────────────────────────────────────
  gameTabWrapper: {
    flex: 1,
    alignItems: 'center',
    marginBottom: 2,
  },
  gameButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    // raised above the bar
    marginTop: -20,
    shadowColor: '#6D28D9',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 14,
  },
  gameButtonActive: {
    shadowOpacity: 0.65,
    shadowRadius: 18,
  },
  gameLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: colorsDark.textSubtle,
  },
  gameLabelActive: {
    fontWeight: '700',
    color: '#7C3AED',
  },
});

export default BottomTabs;
