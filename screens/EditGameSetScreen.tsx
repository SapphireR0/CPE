import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../App';
import ScreenHeader from '../components/ScreenHeader';
import PrimaryButton from '../components/PrimaryButton';
import { colors, colorsDark, radius, spacing, text as textTokens } from '../theme';
import { useRandomLab } from '../RandomLabContext';
import {
  AnswerType,
  GameQuestion,
  GameSet,
  createEmptyGameSet,
  createEmptyQuestion,
  isSampleSet,
  useGameSets,
} from '../GameSetsContext';

 type Props = NativeStackScreenProps<RootStackParamList, 'EditGameSet'>;

const EditGameSetScreen: React.FC<Props> = ({ route, navigation }) => {
  const { themeMode } = useRandomLab();
  const isDark = themeMode === 'dark';
  const { gameSets, upsertGameSet } = useGameSets();

  const existing = useMemo(() => {
    if (!route.params?.setId) return undefined;
    return gameSets.find((s) => s.id === route.params?.setId);
  }, [gameSets, route.params]);

  const [localSet, setLocalSet] = useState<GameSet>(() => existing ?? createEmptyGameSet('mcq'));
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleChangeAnswerType = (type: AnswerType) => {
    setLocalSet((prev) => {
      if (prev.answerType === type) return prev;
      return {
        ...prev,
        answerType: type,
        questions: [],
      };
    });
  };

  const handleChangeQuestionText = (id: string, text: string) => {
    setLocalSet((prev) => ({
      ...prev,
      questions: prev.questions.map((q) => (q.id === id ? { ...q, text } : q)),
    }));
  };

  const handleChangeOption = (id: string, index: number, value: string) => {
    setLocalSet((prev) => ({
      ...prev,
      questions: prev.questions.map((q) => {
        if (q.id !== id) return q;
        const options = q.options ? [...q.options] : ['', '', '', ''];
        options[index] = value;
        return { ...q, options };
      }),
    }));
  };

  const handleSelectCorrectOption = (id: string, index: number) => {
    setLocalSet((prev) => ({
      ...prev,
      questions: prev.questions.map((q) => (q.id === id ? { ...q, correctOptionIndex: index } : q)),
    }));
  };

  const handleSetBooleanAnswer = (id: string, value: boolean) => {
    setLocalSet((prev) => ({
      ...prev,
      questions: prev.questions.map((q) => (q.id === id ? { ...q, correctBoolean: value } : q)),
    }));
  };

  const handleSetShortAnswer = (id: string, value: string) => {
    setLocalSet((prev) => ({
      ...prev,
      questions: prev.questions.map((q) => (q.id === id ? { ...q, correctText: value } : q)),
    }));
  };

  const handleChangeHint = (id: string, value: string) => {
    setLocalSet((prev) => ({
      ...prev,
      questions: prev.questions.map((q) => (q.id === id ? { ...q, hint: value } : q)),
    }));
  };

  const handleAddQuestion = () => {
    const newQ = createEmptyQuestion(localSet.answerType);
    setLocalSet((prev) => ({
      ...prev,
      questions: [...prev.questions, newQ],
    }));
    setExpandedIds((prev) => new Set([...prev, newQ.id]));
  };

  const handleDeleteQuestion = (id: string) => {
    setLocalSet((prev) => ({
      ...prev,
      questions: prev.questions.filter((q) => q.id !== id),
    }));
  };

  const validate = (): boolean => {
    if (!localSet.name.trim()) return false;
    if (!localSet.questions.length) return false;
    if (localSet.answerType === 'mcq') {
      return localSet.questions.every((q) => {
        if (!q.text.trim()) return false;
        if (!q.options || q.options.length !== 4) return false;
        if (q.options.some((opt) => !opt.trim())) return false;
        if (q.correctOptionIndex == null) return false;
        return true;
      });
    }
    if (localSet.answerType === 'tf') {
      return localSet.questions.every((q) => q.text.trim() && typeof q.correctBoolean === 'boolean');
    }
    return localSet.questions.every((q) => q.text.trim() && (q.correctText ?? '').trim());
  };

  const handleSave = () => {
    if (!validate()) {
      return;
    }
    // Guard: never save a sample set id into userGameSets — strip id so it becomes a new user set
    const setToSave = isSampleSet(localSet.id) ? { ...localSet, id: '' } : localSet;
    upsertGameSet(setToSave);
    navigation.goBack();
  };

  const isValid = validate();

  const renderQuestion = (q: GameQuestion, index: number) => {
    const questionNumber = index + 1;
    const isExpanded = expandedIds.has(q.id);

    const correctLabel =
      localSet.answerType === 'mcq'
        ? q.correctOptionIndex != null
          ? ['A', 'B', 'C', 'D'][q.correctOptionIndex]
          : '?'
        : localSet.answerType === 'tf'
        ? q.correctBoolean ? 'True' : 'False'
        : q.correctText?.trim() || '?';

    const isComplete =
      localSet.answerType === 'mcq'
        ? !!(q.text.trim() && q.options?.every((o) => o.trim()) && q.correctOptionIndex != null)
        : localSet.answerType === 'tf'
        ? !!q.text.trim()
        : !!(q.text.trim() && q.correctText?.trim());

    return (
      <View
        key={q.id}
        style={[styles.questionCard, isDark && { backgroundColor: colorsDark.surface }]}
      >
        {/* Always-visible header row */}
        <TouchableOpacity
          style={styles.questionHeaderRow}
          activeOpacity={0.7}
          onPress={() => toggleExpand(q.id)}
        >
          <View style={[styles.questionNumBadge, isComplete && styles.questionNumBadgeComplete]}>
            <Text style={styles.questionNumText}>{questionNumber}</Text>
          </View>
          <Text
            style={[styles.questionSummary, isDark && { color: colorsDark.textMain }]}
            numberOfLines={1}
          >
            {q.text.trim() || '(ยังไม่มีคำถาม)'}
          </Text>
          {isComplete && (
            <Text style={styles.correctBadge}>✓ {correctLabel}</Text>
          )}
          <Text style={[styles.expandIcon, isDark && { color: colorsDark.textSubtle }]}>
            {isExpanded ? '▲' : '▼'}
          </Text>
          <TouchableOpacity
            onPress={() => handleDeleteQuestion(q.id)}
            hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
          >
            <Text style={styles.deleteQuestionText}>ลบ</Text>
          </TouchableOpacity>
        </TouchableOpacity>

        {/* Expanded editing body */}
        {isExpanded && (
          <View style={styles.questionBody}>
            {localSet.answerType === 'mcq' && (() => {
              const options = q.options ?? ['', '', '', ''];
              return (
                <>
                  <TextInput
                    style={[
                      styles.questionInput,
                      isDark && { backgroundColor: colorsDark.background, color: colorsDark.textMain },
                    ]}
                    placeholder="พิมพ์คำถาม"
                    value={q.text}
                    onChangeText={(text) => handleChangeQuestionText(q.id, text)}
                    multiline
                  />
                  <View style={styles.optionsContainer}>
                    {(['A', 'B', 'C', 'D'] as const).map((label, optIndex) => {
                      const isCorrect = q.correctOptionIndex === optIndex;
                      return (
                        <TouchableOpacity
                          key={label}
                          style={[
                            styles.optionRow,
                            isCorrect && styles.optionRowCorrect,
                            isCorrect && !isDark && { borderColor: colors.primarySoft },
                          ]}
                          activeOpacity={0.9}
                          onPress={() => handleSelectCorrectOption(q.id, optIndex)}
                        >
                          <Text style={[styles.optionLabel, isCorrect && styles.optionLabelCorrect]}>
                            {label}
                          </Text>
                          <TextInput
                            style={[
                              styles.optionInput,
                              isDark && { backgroundColor: colorsDark.background, color: colorsDark.textMain },
                            ]}
                            placeholder={`ตัวเลือก ${label}`}
                            value={options[optIndex]}
                            onChangeText={(text) => handleChangeOption(q.id, optIndex, text)}
                          />
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  <TextInput
                    style={[
                      styles.hintInput,
                      isDark && { backgroundColor: colorsDark.background, color: colorsDark.textMain },
                    ]}
                    placeholder="คำใบ้ (ไม่บังคับ) — ผู้เล่นใช้ 30p เพื่อดู"
                    value={q.hint ?? ''}
                    onChangeText={(text) => handleChangeHint(q.id, text)}
                  />
                </>
              );
            })()}
            {localSet.answerType === 'tf' && (() => {
              const current = typeof q.correctBoolean === 'boolean' ? q.correctBoolean : true;
              return (
                <>
                  <TextInput
                    style={[
                      styles.questionInput,
                      isDark && { backgroundColor: colorsDark.background, color: colorsDark.textMain },
                    ]}
                    placeholder="พิมพ์คำถาม (True / False)"
                    value={q.text}
                    onChangeText={(text) => handleChangeQuestionText(q.id, text)}
                    multiline
                  />
                  <View style={styles.tfRow}>
                    <TouchableOpacity
                      style={[styles.tfChip, current === true && styles.tfChipActive]}
                      onPress={() => handleSetBooleanAnswer(q.id, true)}
                    >
                      <Text style={[styles.tfChipText, current === true && styles.tfChipTextActive]}>True</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.tfChip, current === false && styles.tfChipActive]}
                      onPress={() => handleSetBooleanAnswer(q.id, false)}
                    >
                      <Text style={[styles.tfChipText, current === false && styles.tfChipTextActive]}>False</Text>
                    </TouchableOpacity>
                  </View>
                  <TextInput
                    style={[
                      styles.hintInput,
                      isDark && { backgroundColor: colorsDark.background, color: colorsDark.textMain },
                    ]}
                    placeholder="คำใบ้ (ไม่บังคับ)"
                    value={q.hint ?? ''}
                    onChangeText={(text) => handleChangeHint(q.id, text)}
                  />
                </>
              );
            })()}
            {localSet.answerType === 'short' && (
              <>
                <TextInput
                  style={[
                    styles.questionInput,
                    isDark && { backgroundColor: colorsDark.background, color: colorsDark.textMain },
                  ]}
                  placeholder="พิมพ์คำถาม"
                  value={q.text}
                  onChangeText={(text) => handleChangeQuestionText(q.id, text)}
                  multiline
                />
                <Text style={[styles.helperLabel, isDark && { color: colorsDark.textSubtle }]}>
                  คำตอบที่ถูกต้อง (ต้องพิมพ์ให้ตรง)
                </Text>
                <TextInput
                  style={[
                    styles.answerInput,
                    isDark && { backgroundColor: colorsDark.background, color: colorsDark.textMain },
                  ]}
                  placeholder="เช่น สงครามโลกครั้งที่สอง"
                  value={q.correctText ?? ''}
                  onChangeText={(text) => handleSetShortAnswer(q.id, text)}
                />
                <TextInput
                  style={[
                    styles.hintInput,
                    isDark && { backgroundColor: colorsDark.background, color: colorsDark.textMain },
                  ]}
                  placeholder="คำใบ้ (ไม่บังคับ)"
                  value={q.hint ?? ''}
                  onChangeText={(text) => handleChangeHint(q.id, text)}
                />
              </>
            )}
          </View>
        )}
      </View>
    );
  };

  const answerTypeLabel = (type: AnswerType) => {
    if (type === 'mcq') return 'ตัวเลือก ABCD';
    if (type === 'tf') return 'True / False';
    return 'เขียนตอบ';
  };

  return (
    <SafeAreaView style={[styles.container, isDark && { backgroundColor: colorsDark.background }] }>
      <ScreenHeader
        title={existing ? 'แก้ไข Game set' : 'สร้าง Game set'}
        onBack={navigation.goBack}
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, isDark && { color: colorsDark.textSubtle }]}>ชื่อ Game set</Text>
          <TextInput
            style={[styles.nameInput, isDark && { backgroundColor: colorsDark.surface, color: colorsDark.textMain }]}
            placeholder="เช่น Quiz วิทย์ ป.6 ชุดที่ 1"
            value={localSet.name}
            onChangeText={(text) => setLocalSet((prev) => ({ ...prev, name: text }))}
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, isDark && { color: colorsDark.textSubtle }]}>รูปแบบคำตอบ</Text>
          <View style={styles.answerTypeRow}>
            {(['mcq', 'tf', 'short'] as AnswerType[]).map((type) => {
              const active = localSet.answerType === type;
              return (
                <TouchableOpacity
                  key={type}
                  style={[styles.answerTypeChip, active && styles.answerTypeChipActive]}
                  onPress={() => handleChangeAnswerType(type)}
                >
                  <Text style={[styles.answerTypeChipText, active && styles.answerTypeChipTextActive]}>
                    {answerTypeLabel(type)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, isDark && { color: colorsDark.textSubtle }]}>คำถาม</Text>
            <TouchableOpacity onPress={handleAddQuestion}>
              <Text style={styles.addQuestionText}>+ เพิ่มคำถาม</Text>
            </TouchableOpacity>
          </View>

          {localSet.questions.map((q, index) => renderQuestion(q, index))}

          {localSet.questions.length === 0 && (
            <Text style={[styles.emptyQuestionsText, isDark && { color: colorsDark.textSubtle }]}>
              ยังไม่มีคำถาม กด "+ เพิ่มคำถาม" เพื่อเริ่มต้น
            </Text>
          )}
        </View>

        <PrimaryButton
          label={isValid ? 'บันทึก Game set' : 'กรอกข้อมูลให้ครบก่อนบันทึก'}
          onPress={handleSave}
          style={styles.saveButton}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  section: {
    marginTop: spacing.md,
  },
  sectionTitle: {
    ...textTokens.label,
    color: colors.textSubtle,
    marginBottom: spacing.xs,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  nameInput: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    fontSize: 14,
  },
  answerTypeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  answerTypeChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: '#E5E7EB',
  },
  answerTypeChipActive: {
    backgroundColor: colors.primarySoft,
  },
  answerTypeChipText: {
    ...textTokens.small,
    color: colors.textSubtle,
  },
  answerTypeChipTextActive: {
    color: colors.primaryStrong,
    fontWeight: '600',
  },
  questionCard: {
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    marginTop: spacing.sm,
  },
  questionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  questionNumBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  questionNumBadgeComplete: {
    backgroundColor: '#D1FAE5',
  },
  questionNumText: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: '#6B7280',
  },
  questionSummary: {
    flex: 1,
    fontSize: 13,
    color: colors.textMain,
  },
  correctBadge: {
    fontSize: 11,
    fontWeight: '600' as const,
    color: '#059669',
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: '#D1FAE5',
    borderRadius: 6,
    flexShrink: 0,
  },
  expandIcon: {
    fontSize: 10,
    color: colors.textSubtle,
    flexShrink: 0,
  },
  questionBody: {
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
    paddingTop: spacing.sm,
    marginTop: spacing.xs,
  },
  questionTitle: {
    ...textTokens.label,
    color: colors.textMain,
  },
  deleteQuestionText: {
    ...textTokens.small,
    color: '#EF4444',
  },
  questionInput: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background,
    fontSize: 14,
    marginBottom: spacing.sm,
  },
  optionsContainer: {
    marginTop: spacing.sm,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    marginTop: spacing.xs,
  },
  optionRowCorrect: {
    borderColor: colors.primary,
    backgroundColor: '#ECFEFF',
  },
  optionLabel: {
    ...textTokens.small,
    fontWeight: '600',
    color: colors.textSubtle,
    marginRight: spacing.sm,
  },
  optionLabelCorrect: {
    color: colors.primary,
  },
  optionInput: {
    flex: 1,
    fontSize: 14,
  },
  tfRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  tfChip: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
  },
  tfChipActive: {
    backgroundColor: colors.primarySoft,
  },
  tfChipText: {
    ...textTokens.small,
    color: colors.textSubtle,
  },
  tfChipTextActive: {
    color: colors.primaryStrong,
    fontWeight: '600',
  },
  helperLabel: {
    ...textTokens.small,
    color: colors.textSubtle,
    marginTop: spacing.xs,
  },
  answerInput: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background,
    fontSize: 14,
    marginTop: spacing.xs,
  },
  hintInput: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderStyle: 'dashed' as const,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background,
    fontSize: 13,
    marginTop: spacing.sm,
    opacity: 0.8,
  },
  addQuestionText: {
    ...textTokens.small,
    color: colors.primary,
    fontWeight: '500',
  },
  emptyQuestionsText: {
    ...textTokens.small,
    color: colors.textSubtle,
    marginTop: spacing.sm,
  },
  saveButton: {
    marginTop: spacing.lg,
  },
});

export default EditGameSetScreen;
