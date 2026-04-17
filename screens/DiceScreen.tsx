import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, TouchableOpacity, Animated, Easing, Switch } from 'react-native';
import * as Haptics from 'expo-haptics';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../App';
import ScreenHeader from '../components/ScreenHeader';
import PrimaryButton from '../components/PrimaryButton';
import { colors, colorsDark, radius, spacing, text as textTokens } from '../theme';
import { useRandomLab } from '../RandomLabContext';

const DICE_TYPES = [
  { key: 'D4', sides: 4 },
  { key: 'D6', sides: 6 },
  { key: 'D8', sides: 8 },
  { key: 'D10', sides: 10 },
  { key: 'D12', sides: 12 },
  { key: 'D20', sides: 20 },
] as const;

type Props = NativeStackScreenProps<RootStackParamList, 'Dice'>;

const DiceScreen: React.FC<Props> = ({ navigation, route }) => {
  const [selectedDice, setSelectedDice] = useState<(typeof DICE_TYPES)[number]>(DICE_TYPES[1]);
  const [faces, setFaces] = useState<string[]>([]);
  const [result, setResult] = useState<string>('เริ่มสุ่ม');
  const [diceCount, setDiceCount] = useState<number>(1);
  const [isMulti, setIsMulti] = useState<boolean>(false);
  const [rollValues, setRollValues] = useState<number[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const sides = selectedDice.sides;
  const resultScale = useRef(new Animated.Value(1)).current;
  const rollAnim = useRef(new Animated.Value(0)).current;
  const [isRolling, setIsRolling] = useState(false);
  const { addHistory, addSavedSet, themeMode } = useRandomLab();
  const isDark = themeMode === 'dark';

  // Load preset from Saved Sets (if any)
  useEffect(() => {
    const preset = route.params?.preset;
    if (!preset) return;

    const found = DICE_TYPES.find((d) => d.key === preset.diceKey) ?? DICE_TYPES[1];
    setSelectedDice(found);
    setFaces(Array.isArray(preset.faces) ? preset.faces : []);
    setResult('เริ่มสุ่ม');
  }, [route.params?.preset]);

  // Reset result when dice count changes
  useEffect(() => {
    setRollValues([]);
    setTotal(null);
    setResult('เริ่มสุ่ม');
  }, [diceCount]);

  const effectiveFaces = useMemo(() => {
    const result: string[] = [];
    for (let i = 0; i < sides; i += 1) {
      const raw = faces[i];
      const text = typeof raw === 'string' ? raw : '';
      result.push(text.trim() === '' ? String(i + 1) : text);
    }
    return result;
  }, [faces, sides]);

  const handleFaceChange = (index: number, value: string) => {
    setFaces((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  const handleToggleMulti = (value: boolean) => {
    setIsMulti(value);
    setRollValues([]);
    setTotal(null);
    setResult('เริ่มสุ่ม');
    if (value) {
      setDiceCount((prev) => (prev < 2 ? 2 : prev));
    } else {
      setDiceCount(1);
    }
  };

  const handleRoll = () => {
    if (isRolling) return;
    // Multi-dice: use numeric faces only when toggle is ON
    if (isMulti && diceCount > 1) {
      setIsRolling(true);

      const numericRolls: number[] = [];
      for (let i = 0; i < diceCount; i += 1) {
        const value = Math.floor(Math.random() * sides) + 1;
        numericRolls.push(value);
      }

      rollAnim.setValue(0);
      Animated.timing(rollAnim, {
        toValue: 1,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(async () => {
        setIsRolling(false);
        try {
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        } catch {
          // ignore haptics errors
        }
      });

      const sum = numericRolls.reduce((acc, v) => acc + v, 0);
      setResult(String(sum));
      setRollValues(numericRolls);
      setTotal(sum);

      const historyLabel = `Dice ${selectedDice.key} x${diceCount}: ${numericRolls.join(', ')} (Total: ${sum})`;
      addHistory('Dice', historyLabel);

      resultScale.setValue(0.6);
      Animated.spring(resultScale, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      }).start();
      return;
    }

    // Single dice: respect custom faces
    const available = effectiveFaces.filter((item) => item.trim() !== '');
    if (available.length === 0) {
      setResult('ใส่ข้อความอย่างน้อย 1 หน้า');
      return;
    }
    setIsRolling(true);

    const finalIndex = Math.floor(Math.random() * available.length);
    const finalValue = available[finalIndex];

    rollAnim.setValue(0);
    Animated.timing(rollAnim, {
      toValue: 1,
      duration: 600,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(async () => {
      setIsRolling(false);
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch {
        // ignore haptics errors
      }
    });

    setResult(finalValue);
    const asNumber = Number(finalValue);
    if (!Number.isNaN(asNumber)) {
      setRollValues([asNumber]);
      setTotal(asNumber);
    } else {
      setRollValues([]);
      setTotal(null);
    }
    addHistory('Dice', `Dice ${selectedDice.key}: ${finalValue}`);
    resultScale.setValue(0.6);
    Animated.spring(resultScale, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start();
  };

  const rollRotate = rollAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: ['0deg', '220deg', '360deg'],
  });

  return (
    <SafeAreaView style={[styles.container, isDark && { backgroundColor: colorsDark.background }] }>
      <ScreenHeader title="Dice Roll" onBack={navigation.goBack} />

      <Text style={[styles.sectionLabel, isDark && { color: colorsDark.textSubtle }]}>Select Dice Type</Text>
      <View style={styles.diceTypeRow}>
        {DICE_TYPES.map((dice) => {
          const isActive = dice.key === selectedDice.key;
          return (
            <TouchableOpacity
              key={dice.key}
              style={[
                styles.diceTypeChip,
                isActive && styles.diceTypeChipActive,
                isDark && !isActive && { backgroundColor: colorsDark.surface, borderColor: colorsDark.borderSoft },
              ]}
              onPress={() => {
                setSelectedDice(dice);
                setFaces([]);
                setResult('เริ่มสุ่ม');
              }}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.diceTypeText,
                  isActive && styles.diceTypeTextActive,
                  isDark && !isActive && { color: colorsDark.textMain },
                ]}
              >
                {dice.key}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.centerArea}>
        <Text style={[styles.resultLabel, isDark && { color: colorsDark.textSubtle }]}>ผลลัพธ์</Text>
        <Animated.View style={{ transform: [{ rotate: rollRotate }] }}>
          <LinearGradient
            colors={["#C4B5FD", "#60A5FA"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.diceCard}
          >
            <Animated.Text style={[styles.resultText, { transform: [{ scale: resultScale }] }] }>
              {result}
            </Animated.Text>
          </LinearGradient>
        </Animated.View>

        {isMulti && diceCount > 1 && rollValues.length > 0 && total !== null && (
          <View style={styles.multiSummary}>
            <View style={styles.rollPillsRow}>
              {rollValues.map((value, index) => (
                <View
                  key={index}
                  style={[
                    styles.rollPill,
                    isDark && { backgroundColor: colorsDark.surface, borderColor: colorsDark.borderSoft },
                  ]}
                >
                  <Text style={[styles.rollPillText, isDark && { color: colorsDark.textMain }]}>{value}</Text>
                </View>
              ))}
            </View>
            <Text style={[styles.totalLabel, isDark && { color: colorsDark.textSubtle }] }>
              Total: <Text style={[styles.totalValue, isDark && { color: colorsDark.textMain }]}>{total}</Text>
            </Text>
          </View>
        )}
      </View>

      <View style={[styles.bottomSheet, isDark && { backgroundColor: colorsDark.surface }] }>
        <View
          style={[
            styles.multiCard,
            isDark
              ? { backgroundColor: colorsDark.background }
              : { backgroundColor: '#F5F9FF' },
          ]}
        >
          <View style={styles.multiToggleRow}>
            <Text style={[styles.multiToggleLabel, isDark && { color: colorsDark.textMain }]}>Roll Multiple Dice</Text>
            <Switch
              value={isMulti}
              onValueChange={handleToggleMulti}
              trackColor={{ false: isDark ? colorsDark.borderSoft : '#E5E7EB', true: colors.primary }}
              thumbColor={isMulti ? '#FFFFFF' : isDark ? '#4B5563' : '#FFFFFF'}
            />
          </View>

          {isMulti && (
            <View style={styles.countRow}>
              <Text style={[styles.countLabel, isDark && { color: colorsDark.textSubtle }]}>Number of dice</Text>
              <View style={styles.countControls}>
                <TouchableOpacity
                  style={[
                    styles.countButton,
                    isDark && {
                      backgroundColor: colorsDark.background,
                      borderColor: colorsDark.borderSoft,
                    },
                  ]}
                  onPress={() => setDiceCount((prev) => (prev > 2 ? prev - 1 : 2))}
                >
                  <Text style={styles.countButtonText}>-</Text>
                </TouchableOpacity>
                <Text style={[styles.countValue, isDark && { color: colorsDark.textMain }]}>{diceCount}</Text>
                <TouchableOpacity
                  style={[
                    styles.countButton,
                    isDark && {
                      backgroundColor: colorsDark.background,
                      borderColor: colorsDark.borderSoft,
                    },
                  ]}
                  onPress={() => setDiceCount((prev) => (prev < 10 ? prev + 1 : 10))}
                >
                  <Text style={styles.countButtonText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {!isMulti && (
          <>
            <Text style={[styles.bottomTitle, isDark && { color: colorsDark.textMain }]}>Custom Face Values ({sides})</Text>
            <ScrollView contentContainerStyle={styles.inputsContent}>
              {Array.from({ length: sides }).map((_, index) => (
                <View key={index} style={styles.faceCell}>
                  <Text style={[styles.faceLabel, isDark && { color: colorsDark.textSubtle }]}>{index + 1}</Text>
                  <TextInput
                    style={[
                      styles.faceInput,
                      isDark && {
                        backgroundColor: colorsDark.background,
                        borderColor: colorsDark.borderSoft,
                        color: colorsDark.textMain,
                      },
                    ]}
                    placeholder={`หน้า ${index + 1}`}
                    value={faces[index] ?? ''}
                    onChangeText={(text) => handleFaceChange(index, text)}
                  />
                </View>
              ))}
            </ScrollView>
          </>
        )}
        <PrimaryButton label="เริ่ม" onPress={handleRoll} style={styles.primaryButton} />
        <TouchableOpacity
          style={styles.saveLink}
          activeOpacity={0.9}
          onPress={() => {
            const payload = { diceKey: selectedDice.key, faces };
            const name = `Dice ${selectedDice.key} (${sides} faces)`;
            addSavedSet('Dice', name, payload);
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
  sectionLabel: {
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.lg,
    ...textTokens.label,
    color: colors.textSubtle,
  },
  diceTypeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  multiSummary: {
    marginTop: spacing.md,
    alignItems: 'center',
  },
  rollPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  rollPill: {
    minWidth: 40,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    marginHorizontal: spacing.xs,
    marginBottom: spacing.xs,
    alignItems: 'center',
  },
  rollPillText: {
    fontSize: 14,
    color: colors.textMain,
  },
  totalLabel: {
    ...textTokens.small,
    color: colors.textSubtle,
  },
  totalValue: {
    fontWeight: '600',
    color: colors.textMain,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  countLabel: {
    ...textTokens.label,
    color: colors.textSubtle,
  },
  countControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  countButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  countButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  countValue: {
    marginHorizontal: spacing.lg,
    fontSize: 18,
    fontWeight: '700',
    color: colors.textMain,
  },
  diceTypeChip: {
    minWidth: 72,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    marginHorizontal: 4,
    backgroundColor: colors.surface,
  },
  diceTypeChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  diceTypeText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '500',
  },
  diceTypeTextActive: {
    color: '#FFFFFF',
  },
  centerArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  diceCard: {
    width: 160,
    height: 160,
    borderRadius: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultText: {
    fontSize: 36,
    fontWeight: '700',
    color: '#FFFFFF',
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
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  faceCell: {
    width: '48%',
    marginBottom: spacing.sm,
  },
  faceLabel: {
    fontSize: 12,
    color: colors.textSubtle,
    marginBottom: 4,
  },
  faceInput: {
    height: 40,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background,
    fontSize: 14,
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
  multiToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
  multiToggleLabel: {
    ...textTokens.label,
    color: colors.textMain,
  },
  multiCard: {
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    marginBottom: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 4,
  },
  resultLabel: {
    ...textTokens.small,
    color: colors.textSubtle,
    marginBottom: spacing.sm,
  },
});

export default DiceScreen;
