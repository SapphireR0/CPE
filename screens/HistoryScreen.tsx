import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../App';
import BottomTabs from '../components/BottomTabs';
import { useRandomLab } from '../RandomLabContext';
import type { HistoryItem } from '../RandomLabContext';
import { colors, colorsDark, radius, spacing, text as textTokens } from '../theme';

// ── Tool metadata ───────────────────────────────────────────────
const TOOL_META: Record<string, { label: string; emoji: string; color: string }> = {
  Dice:  { label: 'Dice',   emoji: '🎲', color: '#F59E0B' },
  Slot:  { label: 'Slot',   emoji: '🎰', color: '#8B5CF6' },
  Wheel: { label: 'Wheel',  emoji: '🎡', color: '#10B981' },
  Pair:  { label: 'Pair',   emoji: '🤝', color: '#EF4444' },
  Group: { label: 'Group',  emoji: '👥', color: '#3B82F6' },
};

// ── Date grouping ───────────────────────────────────────────────
function groupByDate(items: HistoryItem[]): { label: string; data: HistoryItem[] }[] {
  const today     = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  const toKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  const todayKey     = toKey(today);
  const yesterdayKey = toKey(yesterday);

  const map = new Map<string, HistoryItem[]>();
  const sorted = [...items].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  for (const item of sorted) {
    const d   = new Date(item.createdAt);
    const key = toKey(d);
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(item);
  }

  const groups: { label: string; data: HistoryItem[] }[] = [];
  for (const [key, data] of map.entries()) {
    let label: string;
    if (key === todayKey) {
      label = 'วันนี้';
    } else if (key === yesterdayKey) {
      label = 'เมื่อวาน';
    } else {
      label = new Date(data[0].createdAt).toLocaleDateString('th-TH', {
        day: 'numeric',
        month: 'short',
      });
    }
    groups.push({ label, data });
  }

  return groups;
}

// ── Component ───────────────────────────────────────────────────
type Props = NativeStackScreenProps<RootStackParamList, 'History'>;

const HistoryScreen: React.FC<Props> = () => {
  const { history, themeMode, clearHistory } = useRandomLab();
  const isDark = themeMode === 'dark';

  const gradientColors: [string, string] = isDark
    ? ['#020617', '#0D1B3E']
    : ['#E3F2FF', '#F7FBFF'];

  const textMain   = isDark ? colorsDark.textMain   : colors.textMain;
  const textSubtle = isDark ? colorsDark.textSubtle : colors.textSubtle;
  const lineColor  = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.10)';

  const handleClearAll = () => {
    Alert.alert(
      'ล้างประวัติทั้งหมด',
      'ยืนยันที่จะลบประวัติทั้งหมด? ไม่สามารถกู้คืนได้',
      [
        { text: 'ยกเลิก', style: 'cancel' },
        { text: 'ล้างทั้งหมด', style: 'destructive', onPress: clearHistory },
      ],
    );
  };

  const groups = groupByDate(history);

  return (
    <LinearGradient colors={gradientColors} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.gradient}>
      <SafeAreaView style={styles.safeArea}>

        {/* ── Header ── */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.headerTitle, { color: textMain }]}>History</Text>
            <Text style={[styles.headerCount, { color: textSubtle }]}>
              {history.length} รายการ
            </Text>
          </View>
          {history.length > 0 && (
            <TouchableOpacity onPress={handleClearAll} style={styles.clearBtn} activeOpacity={0.75}>
              <Ionicons name="trash-outline" size={20} color={isDark ? colorsDark.danger : colors.danger} />
              <Text style={[styles.clearBtnText, { color: isDark ? colorsDark.danger : colors.danger }]}>
                ล้างทั้งหมด
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* ── Content ── */}
        {history.length === 0 ? (
          <View style={styles.emptyArea}>
            <Text style={styles.emptyEmoji}>📜</Text>
            <Text style={[styles.emptyTitle, { color: textMain }]}>ยังไม่มีประวัติ</Text>
            <Text style={[styles.emptySubtitle, { color: textSubtle }]}>
              ลองสุ่มจากเครื่องมือใดก็ได้{'\n'}ผลลัพธ์จะถูกบันทึกไว้ที่นี่
            </Text>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {groups.map((group) => (
              <View key={group.label} style={styles.group}>
                {/* Section label */}
                <Text style={[styles.sectionLabel, { color: textSubtle }]}>
                  {group.label.toUpperCase()}
                </Text>

                {/* Timeline items */}
                {group.data.map((item, idx) => {
                  const isLast = idx === group.data.length - 1;
                  const meta   = TOOL_META[item.tool] ?? { label: item.tool, emoji: '❓', color: colors.primary };
                  const timeText = new Date(item.createdAt).toLocaleTimeString(undefined, {
                    hour: '2-digit',
                    minute: '2-digit',
                  });

                  return (
                    <View key={item.id} style={styles.timelineRow}>

                      {/* Left: line + dot */}
                      <View style={styles.timelineTrack}>
                        {!isLast && (
                          <View style={[styles.timelineLine, { backgroundColor: lineColor }]} />
                        )}
                        <View style={[styles.timelineDot, { backgroundColor: meta.color }]} />
                      </View>

                      {/* Right: content */}
                      <View style={styles.timelineContent}>
                        <View style={styles.timelineTopRow}>
                          <View style={[styles.toolBadge, { backgroundColor: meta.color }]}>
                            <Text style={styles.toolBadgeText}>
                              {meta.emoji} {meta.label}
                            </Text>
                          </View>
                          <Text style={[styles.timeText, { color: textSubtle }]}>{timeText}</Text>
                        </View>
                        <Text style={[styles.summaryText, { color: textMain }]}>{item.summary}</Text>
                      </View>

                    </View>
                  );
                })}
              </View>
            ))}
          </ScrollView>
        )}

      </SafeAreaView>
      <BottomTabs active="History" />
    </LinearGradient>
  );
};

// ── Styles ───────────────────────────────────────────────────────
const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '700',
  },
  headerCount: {
    fontSize: 13,
    fontWeight: '400',
    marginTop: 2,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  clearBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },

  // Empty state
  emptyArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 96,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: spacing.md,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },

  // Scroll / groups
  scrollContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: 112,
    paddingTop: spacing.sm,
  },
  group: {
    marginBottom: spacing.xl,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: spacing.md,
    marginLeft: 32 + spacing.md, // align with content (track width + gap)
  },

  // Timeline row
  timelineRow: {
    flexDirection: 'row',
    marginBottom: spacing.lg,
  },
  timelineTrack: {
    width: 32,
    alignItems: 'center',
    position: 'relative',
  },
  timelineLine: {
    position: 'absolute',
    top: 10,
    bottom: -spacing.lg,
    width: 2,
    borderRadius: 1,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 4,
    zIndex: 1,
  },
  timelineContent: {
    flex: 1,
    marginLeft: spacing.md,
    paddingBottom: spacing.sm,
  },
  timelineTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  toolBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  toolBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  timeText: {
    fontSize: 11,
    fontWeight: '400',
  },
  summaryText: {
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
  },
});

export default HistoryScreen;
