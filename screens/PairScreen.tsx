import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../App';
import ScreenHeader from '../components/ScreenHeader';
import PrimaryButton from '../components/PrimaryButton';
import { colors, colorsDark, radius, spacing, text as textTokens } from '../theme';
import { useRandomLab } from '../RandomLabContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Pair'>;

const PairScreen: React.FC<Props> = ({ navigation, route }) => {
  const [pairCount, setPairCount] = useState<number>(2);
  const [names, setNames] = useState<string[]>(Array(4).fill(''));
  const [pairs, setPairs] = useState<string[][]>([]);
  const [error, setError] = useState<string | null>(null);
  const resultAnim = useRef(new Animated.Value(1)).current;
  const { addHistory, addSavedSet, themeMode } = useRandomLab();
  const isDark = themeMode === 'dark';

  const totalNames = pairCount * 2;

  // Load preset from Saved Sets (if any)
  useEffect(() => {
    const preset = route.params?.preset;
    if (!preset) return;

    const nextPairCount = preset.pairCount > 0 ? preset.pairCount : 1;
    const total = nextPairCount * 2;
    const baseNames = Array.from({ length: total }).map((_, i) => preset.names[i] ?? '');

    setPairCount(nextPairCount);
    setNames(baseNames);
    setPairs([]);
    setError(null);
  }, [route.params?.preset]);

  const handleChangePairCount = (delta: number) => {
    setPairCount((prev) => {
      let next = prev + delta;
      if (next < 1) next = 1;
      const newTotal = next * 2;
      setNames((prevNames) => {
        const copy = [...prevNames];
        if (copy.length < newTotal) {
          return copy.concat(Array(newTotal - copy.length).fill(''));
        }
        return copy.slice(0, newTotal);
      });
      return next;
    });
    setPairs([]);
  };

  const handleChangeName = (index: number, value: string) => {
    setNames((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  const shuffleAndPair = () => {
    const filled = names.map((n) => n.trim());
    if (filled.some((n) => n === '')) {
      setError('กรุณากรอกชื่อให้ครบทุกช่อง');
      return;
    }
    setError(null);
    const pool = [...filled];
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const result: string[][] = [];
    for (let i = 0; i < pool.length; i += 2) {
      result.push([pool[i], pool[i + 1]]);
    }
    setPairs(result);

    const summaryPairs = result.map((p) => `${p[0]} & ${p[1]}`).join(', ');
    const summary = `Pair (${result.length}): ${summaryPairs}`;
    addHistory('Pair', summary);

    resultAnim.setValue(0.8);
    Animated.spring(resultAnim, {
      toValue: 1,
      friction: 6,
      tension: 80,
      useNativeDriver: true,
    }).start();
  };

  return (
    <SafeAreaView style={[styles.container, isDark && { backgroundColor: colorsDark.background }] }>
      <ScreenHeader title="Pair Matching" onBack={navigation.goBack} />

      <View style={styles.centerArea}>
        <View style={[styles.counterCard, isDark && { backgroundColor: colorsDark.surface }] }>
          <Text style={[styles.label, isDark && { color: colorsDark.textSubtle }]}>จำนวนคู่</Text>
          <View style={styles.counterRow}>
            <TouchableOpacity
              style={[styles.counterButton, isDark && { backgroundColor: colorsDark.background }]}
              onPress={() => handleChangePairCount(-1)}
            >
              <Text style={[styles.counterButtonText, isDark && { color: colorsDark.textMain }]}>-</Text>
            </TouchableOpacity>
            <Text style={[styles.counterValue, isDark && { color: colorsDark.textMain }]}>{pairCount}</Text>
            <TouchableOpacity
              style={[styles.counterButton, isDark && { backgroundColor: colorsDark.background }]}
              onPress={() => handleChangePairCount(1)}
            >
              <Text style={[styles.counterButtonText, isDark && { color: colorsDark.textMain }]}>+1</Text>
            </TouchableOpacity>
          </View>
          <Text style={[styles.helperText, isDark && { color: colorsDark.textSubtle }]}>ต้องกรอกชื่อทั้งหมด {totalNames} คน</Text>
        </View>

        <Animated.View
          style={[
            styles.resultCard,
            { transform: [{ scale: resultAnim }] },
            isDark && { backgroundColor: colorsDark.surface },
          ]}
        >
          <Text style={[styles.resultTitle, isDark && { color: colorsDark.textMain }]}>ผลการจับคู่</Text>
          {pairs.length === 0 ? (
            <Text style={[styles.resultPlaceholder, isDark && { color: colorsDark.textSubtle }]}>กดเริ่มเพื่อสุ่มคู่ แล้วผลลัพธ์จะแสดงที่นี่</Text>
          ) : (
            <ScrollView style={styles.resultList} contentContainerStyle={styles.resultListContent}>
              {pairs.map((p, idx) => (
                <View key={idx} style={styles.pairRow}>
                  <Text style={[styles.pairIndex, isDark && { color: colorsDark.textSubtle }]}>{`คู่ที่ ${idx + 1}`}</Text>
                  <View style={styles.pairNames}>
                    <View style={[styles.namePill, isDark && { backgroundColor: colorsDark.primarySoft }] }>
                      <Text style={[styles.namePillText, isDark && { color: colorsDark.textMain }]}>{p[0]}</Text>
                    </View>
                    <Text style={styles.pairIcon}>🤝</Text>
                    <View style={[styles.namePill, isDark && { backgroundColor: colorsDark.primarySoft }] }>
                      <Text style={[styles.namePillText, isDark && { color: colorsDark.textMain }]}>{p[1]}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </ScrollView>
          )}
        </Animated.View>
      </View>

      <View style={[styles.bottomSheet, isDark && { backgroundColor: colorsDark.surface }] }>
        <Text style={[styles.bottomTitle, isDark && { color: colorsDark.textMain }]}>รายชื่อ</Text>
        <ScrollView contentContainerStyle={styles.inputsContent}>
          {Array.from({ length: totalNames }).map((_, index) => (
            <TextInput
              key={index}
              style={[
                styles.input,
                isDark && {
                  backgroundColor: colorsDark.primarySoft,
                  borderColor: colorsDark.primaryStrong,
                  color: colorsDark.textMain,
                },
              ]}
              placeholder={`ชื่อที่ ${index + 1}`}
              value={names[index] ?? ''}
              onChangeText={(text) => handleChangeName(index, text)}
            />
          ))}
        </ScrollView>
        {error && <Text style={styles.errorText}>{error}</Text>}
        <PrimaryButton label="เริ่ม" onPress={shuffleAndPair} style={styles.primaryButton} />
        <TouchableOpacity
          style={styles.saveLink}
          activeOpacity={0.9}
          onPress={() => {
            const payload = { pairCount, names };
            const name = `Pair (${pairCount} คู่)`;
            addSavedSet('Pair', name, payload);
          }}
        >
          <Text style={styles.saveLinkText}>บันทึกชุดนี้</Text>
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
  centerArea: {
    alignItems: 'center',
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  counterCard: {
    width: '90%',
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 4,
    marginBottom: spacing.md,
  },
  label: {
    fontSize: 14,
    color: colors.textSubtle,
    textAlign: 'center',
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  counterButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  counterButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  counterValue: {
    marginHorizontal: spacing.lg,
    fontSize: 18,
    fontWeight: '700',
    color: colors.textMain,
  },
  helperText: {
    marginTop: spacing.xs,
    fontSize: 12,
    color: colors.textSubtle,
    textAlign: 'center',
  },
  resultCard: {
    width: '90%',
    maxHeight: 220,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 8,
  },
  resultTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textMain,
    marginBottom: spacing.xs,
  },
  resultPlaceholder: {
    fontSize: 13,
    color: colors.textSubtle,
  },
  resultList: {
    marginTop: spacing.xs,
  },
  resultListContent: {
    paddingBottom: spacing.xs,
  },
  pairRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  pairIndex: {
    fontSize: 13,
    color: colors.textSubtle,
    marginRight: spacing.sm,
  },
  pairNames: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  namePill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  namePillText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textMain,
  },
  pairIcon: {
    marginHorizontal: spacing.xs,
    fontSize: 16,
  },
  bottomSheet: {
    flex: 1,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 10,
  },
  bottomTitle: {
    ...textTokens.label,
    color: colors.textMain,
    marginBottom: spacing.sm,
  },
  inputsContent: {
    paddingBottom: spacing.md,
  },
  input: {
    height: 40,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background,
    fontSize: 14,
    marginBottom: 8,
  },
  errorText: {
    marginTop: spacing.xs,
    color: colors.danger,
    fontSize: 12,
  },
  primaryButton: {
    marginTop: spacing.sm,
  },
  saveLink: {
    marginTop: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveLinkText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
});

export default PairScreen;
