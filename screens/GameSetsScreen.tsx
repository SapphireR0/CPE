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
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../App';
import ScreenHeader from '../components/ScreenHeader';
import PrimaryButton from '../components/PrimaryButton';
import { colors, colorsDark, radius, spacing, text as textTokens } from '../theme';
import { useRandomLab } from '../RandomLabContext';
import { useGameSets, isSampleSet } from '../GameSetsContext';

type Props = NativeStackScreenProps<RootStackParamList, 'GameSets'>;

const SAMPLE_ACCENTS: Record<string, { colors: [string, string]; emoji: string }> = {
  'sample-typescript-basics': { colors: ['#3B82F6', '#1D4ED8'], emoji: '📘' },
  'sample-javascript-basics': { colors: ['#F59E0B', '#D97706'], emoji: '🟡' },
  'sample-react-hooks':       { colors: ['#06B6D4', '#0284C7'], emoji: '⚛️' },
};

const answerTypeLabel: Record<string, string> = {
  mcq: 'ตัวเลือก ABCD',
  tf: 'True / False',
  short: 'เขียนตอบ',
};

const GameSetsScreen: React.FC<Props> = ({ navigation }) => {
  const { themeMode } = useRandomLab();
  const isDark = themeMode === 'dark';
  const { sampleGameSets, userGameSets, deleteGameSet } = useGameSets();

  const bg = isDark ? colorsDark.background : colors.background;
  const surface = isDark ? colorsDark.surface : colors.surface;
  const textMain = isDark ? colorsDark.textMain : colors.textMain;
  const textSubtle = isDark ? colorsDark.textSubtle : colors.textSubtle;

  const handleDelete = (id: string, name: string) => {
    Alert.alert('ลบชุดคำถาม', `ต้องการลบ "${name}" ใช่ไหม?`, [
      { text: 'ยกเลิก', style: 'cancel' },
      { text: 'ลบ', style: 'destructive', onPress: () => deleteGameSet(id) },
    ]);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: bg }]}>
      <ScreenHeader title="Game Sets" onBack={navigation.goBack} />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* ── ชุดสำเร็จรูป ── */}
        <Text style={[styles.sectionLabel, { color: textSubtle }]}>ชุดสำเร็จรูป</Text>

        {sampleGameSets.map((item) => {
          const accent = SAMPLE_ACCENTS[item.id] ?? { colors: ['#6366F1', '#4F46E5'] as [string, string], emoji: '📚' };
          return (
            <View key={item.id} style={[styles.card, { backgroundColor: surface }]}>
              <LinearGradient
                colors={accent.colors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.accentBar}
              />
              <View style={styles.cardBody}>
                <Text style={styles.cardEmoji}>{accent.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <View style={styles.cardTitleRow}>
                    <Text style={[styles.cardTitle, { color: textMain }]} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>พร้อมใช้</Text>
                    </View>
                  </View>
                  <Text style={[styles.cardSubtitle, { color: textSubtle }]}>
                    {answerTypeLabel[item.answerType]} • {item.questions.length} ข้อ
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.editBtn}
                  onPress={() => navigation.navigate('EditGameSet', { setId: item.id })}
                >
                  <Text style={[styles.editBtnText, { color: isDark ? '#818CF8' : '#6366F1' }]}>แก้ไข</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}

        {/* ── ชุดของฉัน ── */}
        <Text style={[styles.sectionLabel, { color: textSubtle, marginTop: spacing.xl }]}>ชุดของฉัน</Text>

        {userGameSets.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: surface }]}>
            <Text style={[styles.emptyText, { color: textSubtle }]}>ยังไม่มีชุดคำถามของคุณ</Text>
            <Text style={[styles.emptyHint, { color: textSubtle }]}>กด "+ สร้างใหม่" เพื่อเพิ่มชุดแรก</Text>
          </View>
        ) : (
          userGameSets.map((item) => (
            <View key={item.id} style={[styles.card, styles.userCard, { backgroundColor: surface }]}>
              <View style={styles.cardBody}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: textMain }]} numberOfLines={1}>
                    {item.name || 'ยังไม่ได้ตั้งชื่อ'}
                  </Text>
                  <Text style={[styles.cardSubtitle, { color: textSubtle }]}>
                    {answerTypeLabel[item.answerType]} • {item.questions.length} ข้อ
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.editBtn}
                  onPress={() => navigation.navigate('EditGameSet', { setId: item.id })}
                >
                  <Text style={[styles.editBtnText, { color: isDark ? '#818CF8' : '#6366F1' }]}>แก้ไข</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => handleDelete(item.id, item.name)}
                >
                  <Text style={styles.deleteBtnText}>ลบ</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        <PrimaryButton
          label="+ สร้างใหม่"
          onPress={() => navigation.navigate('EditGameSet')}
          style={styles.primaryButton}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl * 2,
  },
  sectionLabel: {
    ...textTokens.small,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  card: {
    borderRadius: radius.lg,
    marginBottom: spacing.sm,
    overflow: 'hidden',
  },
  userCard: {
    borderRadius: radius.lg,
  },
  accentBar: {
    height: 4,
    width: '100%',
  },
  cardBody: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  cardEmoji: {
    fontSize: 28,
    marginRight: spacing.xs,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  cardTitle: {
    ...textTokens.body,
    fontWeight: '600',
  },
  cardSubtitle: {
    marginTop: 2,
    ...textTokens.small,
  },
  badge: {
    backgroundColor: '#22C55E',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
  },
  emptyCard: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  emptyText: {
    ...textTokens.body,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  emptyHint: {
    ...textTokens.small,
  },
  editBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  editBtnText: {
    ...textTokens.small,
    fontWeight: '600',
  },
  deleteBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  deleteBtnText: {
    ...textTokens.small,
    color: '#EF4444',
    fontWeight: '600',
  },
  primaryButton: {
    marginTop: spacing.lg,
  },
});

export default GameSetsScreen;
