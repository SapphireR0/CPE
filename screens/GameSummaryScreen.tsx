import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../App';
import ScreenHeader from '../components/ScreenHeader';
import { colors, colorsDark, radius, spacing, text as textTokens } from '../theme';
import { useRandomLab } from '../RandomLabContext';
import { useGame } from '../GameContext';

 type Props = NativeStackScreenProps<RootStackParamList, 'GameSummary'>;

const GameSummaryScreen: React.FC<Props> = ({ navigation }) => {
  const { themeMode } = useRandomLab();
  const isDark = themeMode === 'dark';
  const { state, resetGame } = useGame();

  const sorted = [...state.players].sort((a, b) => b.score - a.score);

  const handlePlayAgain = () => {
    // keep players, reset scores/points/rounds
    if (!state.players.length) {
      resetGame();
      navigation.navigate('Game');
      return;
    }
    resetGame();
    navigation.navigate('GameLobby');
  };

  return (
    <SafeAreaView style={[styles.container, isDark && { backgroundColor: colorsDark.background }] }>
      <ScreenHeader title="Game Summary" onBack={navigation.goBack} />

      <View style={styles.content}>
        <Text style={[styles.title, isDark && { color: colorsDark.textMain }]}>ผลการแข่งขัน</Text>
        <ScrollView contentContainerStyle={styles.listContent}>
          {sorted.map((player, index) => (
            <View
              key={player.id}
              style={[styles.row, isDark && { backgroundColor: colorsDark.surface }]}
            >
              <Text style={[styles.rank, isDark && { color: colorsDark.textSubtle }]}>{index + 1}</Text>
              <View style={styles.rowTextArea}>
                <Text style={[styles.name, isDark && { color: colorsDark.textMain }]}>{player.name}</Text>
                <Text style={[styles.meta, isDark && { color: colorsDark.textSubtle }]}>คะแนน {player.score} • แต้ม {player.points}</Text>
              </View>
            </View>
          ))}
        </ScrollView>

        <TouchableOpacity style={styles.primaryButton} onPress={handlePlayAgain}>
          <Text style={styles.primaryButtonText}>เล่นอีกครั้ง</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.linkButton}
          onPress={() => {
            resetGame();
            navigation.navigate('Game');
          }}
        >
          <Text style={styles.linkButtonText}>กลับหน้า Game Home</Text>
        </TouchableOpacity>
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
  title: {
    ...textTokens.label,
    fontSize: 20,
    color: colors.textMain,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  listContent: {
    paddingBottom: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    marginBottom: spacing.sm,
  },
  rank: {
    width: 30,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '700',
    color: colors.primary,
  },
  rowTextArea: {
    flex: 1,
  },
  name: {
    ...textTokens.body,
    color: colors.textMain,
    fontWeight: '600',
  },
  meta: {
    ...textTokens.small,
    color: colors.textSubtle,
  },
  primaryButton: {
    marginTop: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  linkButton: {
    marginTop: spacing.sm,
    alignItems: 'center',
  },
  linkButtonText: {
    ...textTokens.small,
    color: colors.primary,
    fontWeight: '600',
  },
});

export default GameSummaryScreen;
