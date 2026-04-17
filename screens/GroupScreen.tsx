import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../App';
import ScreenHeader from '../components/ScreenHeader';
import PrimaryButton from '../components/PrimaryButton';
import { colors, colorsDark, radius, spacing, text as textTokens } from '../theme';
import { useRandomLab } from '../RandomLabContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Group'>;

const GroupScreen: React.FC<Props> = ({ navigation, route }) => {
  const [groupSize, setGroupSize] = useState<number>(2);
  const [names, setNames] = useState<string[]>(['', '', '', '', '']);
  const [groups, setGroups] = useState<string[][]>([]);
  const [error, setError] = useState<string | null>(null);
  const resultAnim = useRef(new Animated.Value(1)).current;
  const { addHistory, addSavedSet, themeMode } = useRandomLab();
  const isDark = themeMode === 'dark';

  // Load preset from Saved Sets (if any)
  useEffect(() => {
    const preset = route.params?.preset;
    if (!preset) return;

    const nextSize = preset.groupSize >= 2 ? preset.groupSize : 2;
    setGroupSize(nextSize);
    if (Array.isArray(preset.names) && preset.names.length > 0) {
      setNames(preset.names);
    }
    setGroups([]);
    setError(null);
  }, [route.params?.preset]);

  const handleChangeGroupSize = (delta: number) => {
    setGroupSize((prev) => {
      let next = prev + delta;
      if (next < 2) next = 2;
      return next;
    });
    setGroups([]);
  };

  const handleChangeName = (index: number, value: string) => {
    setNames((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  const addRow = () => {
    setNames((prev) => [...prev, '']);
  };

  const handleSavePreset = () => {
    const payload = { groupSize, names };
    const filledCount = names.map((n) => n.trim()).filter((n) => n !== '').length;
    const name = `Group (size ${groupSize}, ${filledCount} คน)`;
    addSavedSet('Group', name, payload);
  };

  const shuffleAndGroup = () => {
    const filled = names.map((n) => n.trim()).filter((n) => n !== '');
    if (filled.length < groupSize) {
      setError('จำนวนคนต้องมากกว่าหรือเท่ากับจำนวนคนต่อกลุ่ม');
      return;
    }
    setError(null);

    const pool = [...filled];
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    const res: string[][] = [];
    for (let i = 0; i < pool.length; i += groupSize) {
      res.push(pool.slice(i, i + groupSize));
    }

    // Ensure no group has fewer than 2 people by merging a
    // leftover single person into the previous group.
    if (res.length > 1 && res[res.length - 1].length === 1) {
      const lastPerson = res[res.length - 1][0];
      res.pop();
      res[res.length - 1].push(lastPerson);
    }

    setGroups(res);

    const summary = `Group size ${groupSize} → ${res.length} groups`;
    addHistory('Group', summary);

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
      <ScreenHeader title="Group Generator" onBack={navigation.goBack} />

      <View style={styles.centerArea}>
        <View style={[styles.counterCard, isDark && { backgroundColor: colorsDark.surface }] }>
          <Text style={[styles.label, isDark && { color: colorsDark.textSubtle }]}>จำนวนคนต่อกลุ่ม</Text>
          <View style={styles.counterRow}>
            <TouchableOpacity
              style={[styles.counterButton, isDark && { backgroundColor: colorsDark.background }]}
              onPress={() => handleChangeGroupSize(-1)}
            >
              <Text style={[styles.counterButtonText, isDark && { color: colorsDark.textMain }]}>-</Text>
            </TouchableOpacity>
            <Text style={[styles.counterValue, isDark && { color: colorsDark.textMain }]}>{groupSize}</Text>
            <TouchableOpacity
              style={[styles.counterButton, isDark && { backgroundColor: colorsDark.background }]}
              onPress={() => handleChangeGroupSize(1)}
            >
              <Text style={[styles.counterButtonText, isDark && { color: colorsDark.textMain }]}>+1</Text>
            </TouchableOpacity>
          </View>
          <Text style={[styles.helperText, isDark && { color: colorsDark.textSubtle }]}>กรอกชื่อให้มากกว่าหรือเท่ากับ {groupSize} คน</Text>
        </View>

        <Animated.View
          style={[
            styles.resultCard,
            { transform: [{ scale: resultAnim }] },
            isDark && { backgroundColor: colorsDark.surface },
          ]}
        >
          <Text style={[styles.resultTitle, isDark && { color: colorsDark.textMain }]}>ผลการจัดกลุ่ม</Text>
          {groups.length === 0 ? (
            <Text style={[styles.resultPlaceholder, isDark && { color: colorsDark.textSubtle }]}>กดเริ่มเพื่อจัดกลุ่ม แล้วผลลัพธ์จะแสดงที่นี่</Text>
          ) : (
            <ScrollView style={styles.resultList} contentContainerStyle={styles.resultListContent}>
              {groups.map((g, idx) => (
                <View key={idx} style={[styles.groupCard, isDark && { backgroundColor: colorsDark.background }] }>
                  <Text style={[styles.groupTitle, isDark && { color: colorsDark.textMain }]}>{`กลุ่มที่ ${idx + 1}`}</Text>
                  <View style={styles.groupNames}>
                    {g.map((name, i) => (
                      <View key={i} style={[styles.namePill, isDark && { backgroundColor: colorsDark.primarySoft }] }>
                        <Text style={[styles.namePillText, isDark && { color: colorsDark.textMain }]}>{name}</Text>
                      </View>
                    ))}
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
          {names.map((name, index) => (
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
              value={name}
              onChangeText={(text) => handleChangeName(index, text)}
            />
          ))}
          <TouchableOpacity style={styles.addRowButton} onPress={addRow}>
            <Text style={styles.addRowButtonText}>+ เพิ่มช่องกรอกชื่อ</Text>
          </TouchableOpacity>
        </ScrollView>
        {error && <Text style={styles.errorText}>{error}</Text>}
        <PrimaryButton label="เริ่ม" onPress={shuffleAndGroup} style={styles.primaryButton} />
        <TouchableOpacity
          style={styles.saveLink}
          activeOpacity={0.9}
          onPress={handleSavePreset}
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
  groupCard: {
    marginBottom: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  groupTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMain,
    marginBottom: spacing.xs,
  },
  groupNames: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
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
  addRowButton: {
    marginTop: spacing.xs,
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  addRowButtonText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '500',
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

export default GroupScreen;
