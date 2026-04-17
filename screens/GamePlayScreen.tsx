import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../App';
import ScreenHeader from '../components/ScreenHeader';
import { colors, colorsDark, radius, spacing, text as textTokens } from '../theme';
import { useRandomLab } from '../RandomLabContext';
import { useGame } from '../GameContext';
import { DOUBLE_SCORE_COST } from '../GameContext';

 type Props = NativeStackScreenProps<RootStackParamList, 'GamePlay'>;

const GamePlayScreen: React.FC<Props> = ({ navigation }) => {
  const { themeMode } = useRandomLab();
  const isDark = themeMode === 'dark';
  const { state, answerCorrect, answerWrong, goToFarmPhase, goToQuestionPhase, addPoints, buyDoubleScore } = useGame();

  const activePlayer = state.players[state.activePlayerIndex];
  const [farmMessage, setFarmMessage] = useState<string | null>(null);

  useEffect(() => {
    if (state.phase === 'summary') {
      navigation.replace('GameSummary');
    }
  }, [state.phase, navigation]);

  const handleFarm = (tool: 'Dice' | 'Slot' | 'Wheel') => {
    if (!activePlayer) return;
    let gained = 0;
    if (tool === 'Dice') {
      // 1-6 points
      gained = Math.floor(Math.random() * 6) + 1;
    } else if (tool === 'Slot') {
      // 2-6 points, slightly biased to middle values
      const roll = Math.floor(Math.random() * 5) + 1; // 1-5
      gained = roll + 1; // 2-6
    } else {
      // Wheel: 1-4 points, 20% chance of +2 bonus
      const base = Math.floor(Math.random() * 4) + 1;
      const bonus = Math.random() < 0.2 ? 2 : 0;
      gained = base + bonus;
    }
    addPoints(activePlayer.id, gained);
    let label = '';
    if (tool === 'Dice') label = 'Dice';
    else if (tool === 'Slot') label = 'Slot';
    else label = 'Wheel';
    setFarmMessage(`+${gained} แต้มจาก ${label}`);
  };

  return (
    <SafeAreaView style={[styles.container, isDark && { backgroundColor: colorsDark.background }] }>
      <ScreenHeader title="Game" onBack={navigation.goBack} />

      <View style={styles.content}>
        <Text style={[styles.phaseText, isDark && { color: colorsDark.textSubtle }]}>
          ระยะ: {state.phase === 'question' ? 'ตอบคำถาม' : state.phase === 'farm' ? 'ฟาร์มแต้ม' : state.phase === 'summary' ? 'สรุปผล' : 'เตรียมเกม'}
        </Text>

        <Text style={[styles.roundText, isDark && { color: colorsDark.textMain }]}>
          รอบที่ {state.currentRound} / {state.totalRounds || 1}
        </Text>

        {activePlayer && (
          <View style={[styles.activeCard, isDark && { backgroundColor: colorsDark.surface }] }>
            <Text style={[styles.activeLabel, isDark && { color: colorsDark.textSubtle }]}>กำลังเล่น</Text>
            <Text style={[styles.activeName, isDark && { color: colorsDark.textMain }]}>{activePlayer.name}</Text>
            <Text style={[styles.activeMeta, isDark && { color: colorsDark.textSubtle }]}>คะแนน: {activePlayer.score} • แต้ม: {activePlayer.points}</Text>
          </View>
        )}

        {state.phase === 'question' && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, isDark && { color: colorsDark.textSubtle }]}>ผลคำตอบ</Text>
            <View style={styles.row}>
              <TouchableOpacity style={styles.primaryButton} onPress={answerCorrect}>
                <Text style={styles.primaryButtonText}>ตอบถูก (+10)</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryButton} onPress={answerWrong}>
                <Text style={styles.secondaryButtonText}>ตอบผิด (0)</Text>
              </TouchableOpacity>
            </View>
            {activePlayer && (
              <View style={styles.powerUpArea}>
                {activePlayer.pendingDoubleScore ? (
                  <Text style={[styles.powerUpActiveText, isDark && { color: colorsDark.primaryStrong }]}>คะแนนคำตอบนี้ x2 จากแต้มที่ใช้ไว้แล้ว</Text>
                ) : (
                  <TouchableOpacity
                    style={[
                      styles.powerUpButton,
                      activePlayer.points < DOUBLE_SCORE_COST && styles.powerUpButtonDisabled,
                    ]}
                    activeOpacity={activePlayer.points < DOUBLE_SCORE_COST ? 1 : 0.85}
                    onPress={() => {
                      if (activePlayer.points >= DOUBLE_SCORE_COST) {
                        buyDoubleScore();
                      }
                    }}
                  >
                    <Text
                      style={[
                        styles.powerUpButtonText,
                        activePlayer.points < DOUBLE_SCORE_COST && styles.powerUpButtonTextDisabled,
                      ]}
                    >
                      ใช้ {DOUBLE_SCORE_COST} แต้ม เพื่อ x2 คะแนน
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
            <TouchableOpacity style={styles.linkButton} onPress={goToFarmPhase}>
              <Text style={styles.linkButtonText}>ไปเฟสฟาร์มแต้ม</Text>
            </TouchableOpacity>
          </View>
        )}

        {state.phase === 'farm' && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, isDark && { color: colorsDark.textSubtle }]}>ฟาร์มแต้ม</Text>
            <Text style={[styles.helperText, isDark && { color: colorsDark.textSubtle }]}>เลือกเครื่องมือสุ่มเพื่อเพิ่มแต้มให้ผู้เล่นที่กำลังเล่นอยู่</Text>
            <View style={styles.row}>
              <TouchableOpacity style={styles.farmButton} onPress={() => handleFarm('Dice')}>
                <Text style={styles.farmButtonText}>🎲 Dice</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.farmButton} onPress={() => handleFarm('Slot')}>
                <Text style={styles.farmButtonText}>🎰 Slot</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.farmButton} onPress={() => handleFarm('Wheel')}>
                <Text style={styles.farmButtonText}>🎡 Wheel</Text>
              </TouchableOpacity>
            </View>
            {farmMessage && (
              <Text style={[styles.helperText, styles.farmResultText, isDark && { color: colorsDark.textMain }]}>
                {farmMessage}
              </Text>
            )}
            <TouchableOpacity style={styles.linkButton} onPress={goToQuestionPhase}>
              <Text style={styles.linkButtonText}>ไปคำถามถัดไป</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.scoreboard}>
          <Text style={[styles.sectionTitle, isDark && { color: colorsDark.textSubtle }]}>Scoreboard</Text>
          <ScrollView contentContainerStyle={styles.scoreboardContent}>
            {state.players.map((player) => (
              <View
                key={player.id}
                style={[styles.scoreRow, isDark && { backgroundColor: colorsDark.surface }]}
              >
                <Text style={[styles.scoreName, isDark && { color: colorsDark.textMain }]}>{player.name}</Text>
                <Text style={[styles.scoreMeta, isDark && { color: colorsDark.textSubtle }]}>คะแนน {player.score} • แต้ม {player.points}</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  phaseText: {
    ...textTokens.small,
    color: colors.textSubtle,
    marginTop: spacing.sm,
  },
  roundText: {
    marginTop: spacing.xs,
    ...textTokens.label,
    color: colors.textMain,
  },
  activeCard: {
    marginTop: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 4,
  },
  activeLabel: {
    ...textTokens.small,
    color: colors.textSubtle,
  },
  activeName: {
    marginTop: spacing.xs,
    fontSize: 18,
    fontWeight: '700',
    color: colors.textMain,
  },
  activeMeta: {
    marginTop: spacing.xs,
    ...textTokens.small,
    color: colors.textSubtle,
  },
  section: {
    marginTop: spacing.lg,
  },
  sectionTitle: {
    ...textTokens.label,
    color: colors.textSubtle,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  primaryButton: {
    flex: 1,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  secondaryButton: {
    flex: 1,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  secondaryButtonText: {
    color: colors.textMain,
    fontWeight: '500',
  },
  linkButton: {
    marginTop: spacing.sm,
  },
  linkButtonText: {
    ...textTokens.small,
    color: colors.primary,
    fontWeight: '600',
  },
  helperText: {
    ...textTokens.small,
    color: colors.textSubtle,
  },
  powerUpArea: {
    marginTop: spacing.sm,
  },
  powerUpButton: {
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
  },
  powerUpButtonDisabled: {
    borderColor: colors.borderSoft,
    backgroundColor: colors.background,
  },
  powerUpButtonText: {
    ...textTokens.small,
    color: colors.primary,
    fontWeight: '600',
  },
  powerUpButtonTextDisabled: {
    color: colors.textSubtle,
  },
  powerUpActiveText: {
    ...textTokens.small,
    color: colors.primaryStrong,
    fontWeight: '600',
  },
  farmButton: {
    flex: 1,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  farmButtonText: {
    ...textTokens.small,
    color: colors.textMain,
    fontWeight: '600',
  },
  farmResultText: {
    marginTop: spacing.sm,
  },
  scoreboard: {
    marginTop: spacing.lg,
    flex: 1,
  },
  scoreboardContent: {
    paddingBottom: spacing.lg,
  },
  scoreRow: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    marginBottom: spacing.xs,
  },
  scoreName: {
    ...textTokens.body,
    color: colors.textMain,
    fontWeight: '600',
  },
  scoreMeta: {
    ...textTokens.small,
    color: colors.textSubtle,
  },
});

export default GamePlayScreen;
