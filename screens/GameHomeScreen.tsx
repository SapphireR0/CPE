import React from 'react';
import { Alert, StyleSheet, TouchableOpacity, View, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../App';
import { colors, radius, spacing, text as textTokens } from '../theme';
import { useRandomLab } from '../RandomLabContext';
import BottomTabs from '../components/BottomTabs';

type Props = NativeStackScreenProps<RootStackParamList, 'Game'>;

const games = [
  {
    key: 'quiz' as const,
    icon: '⚔️',
    title: 'ปริศนาฟ้าใส',
    description: 'แข่งขันตอบคำถาม + ฟาร์มแต้มจากการสุ่ม',
    status: 'live' as const,
  },
  {
    key: 'bingo' as const,
    icon: '🎯',
    title: 'Bingo Party',
    description: 'เล่นบิงโกทั้งห้องแบบมัน ๆ',
    status: 'soon' as const,
  },
  {
    key: 'game3' as const,
    icon: '🚀',
    title: 'Game 3',
    description: 'โหมดเกมใหม่กำลังมาเร็ว ๆ นี้',
    status: 'soon' as const,
  },
] as const;

// Star positions for night sky (dark mode)
const STARS: { top: number; left: number; size?: number; opacity?: number }[] = [
  { top: 28, left: 22, size: 2 },
  { top: 44, left: 85, size: 3, opacity: 0.6 },
  { top: 14, left: 145, size: 2 },
  { top: 58, left: 200, size: 2.5 },
  { top: 30, left: 262, size: 2, opacity: 0.7 },
  { top: 78, left: 318, size: 3 },
  { top: 16, left: 305, size: 2, opacity: 0.5 },
  { top: 52, left: 170, size: 2.5 },
  { top: 88, left: 52, size: 2 },
  { top: 100, left: 122, size: 3, opacity: 0.6 },
  { top: 70, left: 238, size: 2 },
  { top: 38, left: 355, size: 2.5, opacity: 0.7 },
  { top: 110, left: 295, size: 2 },
  { top: 22, left: 392, size: 2 },
  { top: 62, left: 32, size: 3, opacity: 0.5 },
  { top: 86, left: 378, size: 2.5 },
  { top: 10, left: 228, size: 2 },
  { top: 48, left: 405, size: 2, opacity: 0.6 },
];

const GameHomeScreen: React.FC<Props> = ({ navigation }) => {
  const { themeMode } = useRandomLab();
  const isDark = themeMode === 'dark';

  const handleComingSoon = () => Alert.alert('เร็ว ๆ นี้', 'โหมดเกมนี้กำลังพัฒนาอยู่');
  const mainGame = games[0];
  const otherGames = games.slice(1);

  const bgColors: [string, string, string] = isDark
    ? ['#020617', '#0D1B3E', '#1E1B4B']
    : ['#5BAFE0', '#9FCCE8', '#FDDAB0'];

  return (
    <LinearGradient colors={bgColors} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.gradient}>

      {/* Sky decorations */}
      <View pointerEvents="none" style={StyleSheet.absoluteFillObject}>
        {isDark ? (
          <>
            {STARS.map((star, i) => (
              <View
                key={i}
                style={[styles.star, {
                  top: star.top,
                  left: star.left,
                  width: star.size ?? 2.5,
                  height: star.size ?? 2.5,
                  borderRadius: (star.size ?? 2.5) / 2,
                  opacity: star.opacity ?? 0.9,
                }]}
              />
            ))}
            {/* Crescent moon */}
            <View style={styles.moonOuter}>
              <View style={styles.moonInner} />
            </View>
          </>
        ) : (
          <>
            {/* Cloud 1 – top left */}
            <View style={{ position: 'absolute', top: 68, left: -10 }}>
              <View style={styles.cloudBase} />
              <View style={[styles.cloudBubble, { width: 50, height: 50, top: -25, left: 10 }]} />
              <View style={[styles.cloudBubble, { width: 65, height: 65, top: -33, left: 32 }]} />
              <View style={[styles.cloudBubble, { width: 44, height: 44, top: -22, left: 84 }]} />
            </View>
            {/* Cloud 2 – top right */}
            <View style={{ position: 'absolute', top: 110, right: -5 }}>
              <View style={[styles.cloudBase, { width: 120, height: 32 }]} />
              <View style={[styles.cloudBubble, { width: 42, height: 42, top: -21, left: 8 }]} />
              <View style={[styles.cloudBubble, { width: 58, height: 58, top: -29, left: 34 }]} />
              <View style={[styles.cloudBubble, { width: 38, height: 38, top: -19, left: 76 }]} />
            </View>
            {/* Cloud 3 – mid left */}
            <View style={{ position: 'absolute', top: 185, left: 50 }}>
              <View style={[styles.cloudBase, { width: 88, height: 26 }]} />
              <View style={[styles.cloudBubble, { width: 34, height: 34, top: -17, left: 8 }]} />
              <View style={[styles.cloudBubble, { width: 45, height: 45, top: -23, left: 28 }]} />
              <View style={[styles.cloudBubble, { width: 30, height: 30, top: -15, left: 58 }]} />
            </View>
          </>
        )}
      </View>

      <SafeAreaView style={styles.container}>
        {/* ── Header ── */}
        <View style={styles.headerArea}>
          <Text style={styles.appEyebrow}>⚔️  GAME HUB  ⚔️</Text>
          <Text style={styles.title}>RandomLab Arena</Text>
          <Text style={styles.subtitle}>เลือกเกมและเปิดห้องเล่นกับทั้งห้อง</Text>
        </View>

        <View style={styles.content}>

          {/* ── GAME 01 — Hero slot ── */}
          <View style={styles.slotWrapper}>
            {/* Slot number tab */}
            <View style={styles.slotNumTab}>
              <Text style={styles.slotNumText}>01</Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.93}
              onPress={() => navigation.navigate('GameLobby')}
              style={styles.heroTouchable}
            >
              <LinearGradient
                colors={isDark ? ['#312E81', '#1E1B4B'] : ['#4338CA', '#6D28D9']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.heroCard}
              >
                {/* Decorative glow orb */}
                <View style={styles.heroGlow} />
                <View style={styles.heroGlow2} />

                {/* Top row: text + big icon */}
                <View style={styles.heroTopRow}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.liveChip}>
                      <View style={styles.liveDot} />
                      <Text style={styles.liveText}>Start now!</Text>
                    </View>
                    <Text style={styles.heroTitle}>{mainGame.title}</Text>
                    <Text style={styles.heroSubtitle}>{mainGame.description}</Text>
                  </View>
                  <Text style={styles.heroIcon}>{mainGame.icon}</Text>
                </View>

                {/* Tags row */}
                <View style={styles.heroTagsRow}>
                  <View style={styles.heroTag}><Text style={styles.heroTagLabel}>🌐 Multiplayer</Text></View>
                  <View style={styles.heroTag}><Text style={styles.heroTagLabel}>⚡ Live Score</Text></View>
                  <View style={styles.heroTag}><Text style={styles.heroTagLabel}>🏆 Ranking</Text></View>
                </View>

                {/* Divider */}
                <View style={styles.heroDivider} />

                {/* Action buttons */}
                <View style={styles.pillRow}>
                  <TouchableOpacity
                    style={styles.pillHost}
                    activeOpacity={0.88}
                    onPress={() => navigation.navigate('GameLobby')}
                  >
                    <LinearGradient
                      colors={['#FBBF24', '#F59E0B']}
                      start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                      style={styles.pillHostGrad}
                    >
                      <Text style={styles.pillHostLabel}>🎮  สร้างห้อง</Text>
                    </LinearGradient>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.pillJoin}
                    activeOpacity={0.88}
                    onPress={() => navigation.navigate('JoinGame')}
                  >
                    <Text style={styles.pillJoinLabel}>เข้าร่วม →</Text>
                  </TouchableOpacity>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* ── Section label ── */}
          <Text style={styles.sectionLabel}>เกมกำลังมา</Text>

          {/* ── Coming soon cards ── */}
          <View style={styles.otherRow}>
            {otherGames.map((game, idx) => {
              const isAmber = game.key === 'bingo';
              const cardBg = isDark
                ? isAmber ? '#1C1409' : '#061211'
                : isAmber ? '#FFF7ED' : '#ECFDF5';
              const accentColor = isAmber ? '#F59E0B' : '#10B981';
              const iconBg = isDark
                ? isAmber ? 'rgba(251,191,36,0.18)' : 'rgba(16,185,129,0.18)'
                : isAmber ? 'rgba(251,191,36,0.22)' : 'rgba(16,185,129,0.22)';

              return (
                <TouchableOpacity
                  key={game.key}
                  style={[styles.card, {
                    backgroundColor: cardBg,
                    borderColor: accentColor + '55',
                  }]}
                  activeOpacity={0.85}
                  onPress={handleComingSoon}
                >
                  {/* Slot number */}
                  <Text style={[styles.cardSlotNum, { color: accentColor + '66' }]}>
                    0{idx + 2}
                  </Text>

                  {/* Icon circle */}
                  <View style={[styles.cardIconCircle, { backgroundColor: iconBg, borderColor: accentColor + '44' }]}>
                    <Text style={styles.cardIcon}>{game.icon}</Text>
                  </View>

                  <Text style={[styles.cardTitle, isDark && { color: '#E2E8F0' }]}>{game.title}</Text>

                  {/* Lock overlay badge */}
                  <View style={[styles.lockBadge, { backgroundColor: accentColor }]}>
                    <Text style={styles.lockBadgeText}>🔒 เร็ว ๆ นี้</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

        </View>

        <BottomTabs active="Game" />
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  container: { flex: 1, backgroundColor: 'transparent' },

  // ── Stars / Moon ──────────────────────────────────────────────
  star: { position: 'absolute', backgroundColor: '#FFFFFF' },
  moonOuter: {
    position: 'absolute', top: 64, right: 28,
    width: 54, height: 54, borderRadius: 27, backgroundColor: '#FDE68A',
  },
  moonInner: {
    position: 'absolute', top: -8, right: -10,
    width: 48, height: 48, borderRadius: 24, backgroundColor: '#0D1B3E',
  },

  // ── Clouds ────────────────────────────────────────────────────
  cloudBase: { width: 150, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.84)' },
  cloudBubble: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.84)' },

  // ── Header ────────────────────────────────────────────────────
  headerArea: {
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
    alignItems: 'center',
  },
  appEyebrow: {
    fontSize: 11, fontWeight: '700', letterSpacing: 2,
    textTransform: 'uppercase', color: 'rgba(255,255,255,0.70)',
  },
  title: {
    marginTop: spacing.xs, fontSize: 32, fontWeight: '800',
    color: '#5c4b58',
    textShadowColor: 'rgba(0,0,0,0.22)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  subtitle: {
    marginTop: 2, fontSize: 13, color: '#FFFFFF',
    textShadowColor: 'rgba(0,0,0,0.30)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },

  // ── Content ───────────────────────────────────────────────────
  content: { flex: 1, paddingHorizontal: spacing.lg, paddingBottom: 96 },

  sectionLabel: {
    fontSize: 11, fontWeight: '800', letterSpacing: 1.6,
    textTransform: 'uppercase', color: '#FFFFFF',
    textShadowColor: 'rgba(0,0,0,0.28)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
    marginBottom: spacing.sm,
  },

  // ── Slot wrapper (gives the "01" side-tab) ─────────────────────
  slotWrapper: { marginBottom: spacing.md },
  slotNumTab: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderTopLeftRadius: 8, borderTopRightRadius: 8,
    marginLeft: spacing.xs,
  },
  slotNumText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF', letterSpacing: 1 },

  // ── Hero card ─────────────────────────────────────────────────
  heroTouchable: {},
  heroCard: {
    borderRadius: radius.xl,
    borderTopLeftRadius: 4,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    overflow: 'hidden',
    shadowColor: '#4338CA',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.5,
    shadowRadius: 28,
    elevation: 18,
  },
  heroGlow: {
    position: 'absolute', width: 180, height: 180, borderRadius: 90,
    backgroundColor: 'rgba(139,92,246,0.3)', top: -60, right: -40,
  },
  heroGlow2: {
    position: 'absolute', width: 120, height: 120, borderRadius: 60,
    backgroundColor: 'rgba(99,102,241,0.22)', bottom: -30, left: -20,
  },
  // LIVE chip
  liveChip: {
    flexDirection: 'row', alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(16,185,129,0.22)',
    borderWidth: 1, borderColor: 'rgba(16,185,129,0.55)',
    paddingHorizontal: spacing.sm, paddingVertical: 3,
    borderRadius: 999, marginBottom: spacing.xs,
  },
  liveDot: {
    width: 6, height: 6, borderRadius: 3,
    backgroundColor: '#34D399', marginRight: 5,
  },
  liveText: { fontSize: 10, fontWeight: '700', color: '#6EE7B7', letterSpacing: 1 },

  heroTopRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
  },
  heroTitle: { fontSize: 24, fontWeight: '800', color: '#FFFFFF' },
  heroSubtitle: { marginTop: 4, fontSize: 12, color: '#EDE9FE', lineHeight: 18 },
  heroIcon: { fontSize: 48, marginLeft: spacing.sm },

  heroTagsRow: {
    flexDirection: 'row', marginTop: spacing.sm,
    flexWrap: 'wrap', columnGap: 6, rowGap: 6,
  },
  heroTag: {
    paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)',
  },
  heroTagLabel: { fontSize: 11, fontWeight: '600', color: '#DDD6FE' },

  heroDivider: {
    height: 1, backgroundColor: 'rgba(255,255,255,0.12)',
    marginVertical: spacing.md,
  },

  pillRow: { flexDirection: 'row', columnGap: spacing.sm },
  pillHost: {
    flex: 1.2,
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 8,
    elevation: 6,
  },
  pillHostGrad: {
    paddingVertical: 13, alignItems: 'center', justifyContent: 'center',
  },
  pillHostLabel: { fontSize: 14, fontWeight: '800', color: '#1C1917', letterSpacing: 0.3 },
  pillJoin: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center', justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  pillJoinLabel: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },

  // ── Other game cards ──────────────────────────────────────────
  otherRow: { flexDirection: 'row', columnGap: spacing.sm },
  card: {
    flex: 1,
    borderRadius: radius.xl, borderWidth: 1.5,
    paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.md,
    marginHorizontal: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.10, shadowRadius: 10,
    elevation: 4,
    overflow: 'hidden',
  },
  cardSlotNum: {
    fontSize: 22, fontWeight: '800', letterSpacing: 1,
    marginBottom: spacing.xs,
  },
  cardIconCircle: {
    width: 52, height: 52, borderRadius: 26,
    borderWidth: 1.5,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  cardIcon: { fontSize: 26 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.textMain, marginBottom: spacing.sm },

  lockBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm, paddingVertical: 5,
    borderRadius: 10,
  },
  lockBadgeText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },

  // Unused legacy — kept to avoid TS errors if referenced elsewhere
  heroEyebrow: { fontSize: 10, fontWeight: '700', color: '#C7D2FE' },
  cardDescription: { ...textTokens.small, color: colors.textSubtle },
  badgeSoon: {},
  badgeSoonText: {},
});

export default GameHomeScreen;

