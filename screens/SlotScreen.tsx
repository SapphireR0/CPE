import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Animated } from 'react-native';
import * as Haptics from 'expo-haptics';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../App';
import ScreenHeader from '../components/ScreenHeader';
import PrimaryButton from '../components/PrimaryButton';
import { colors, colorsDark, radius, spacing, text as textTokens } from '../theme';
import { useRandomLab } from '../RandomLabContext';

const MIN_ITEMS = 3;

type Props = NativeStackScreenProps<RootStackParamList, 'Slot'>;

const SlotScreen: React.FC<Props> = ({ navigation, route }) => {
  const [items, setItems] = useState<string[]>(['Apple', 'Banana', 'Cherry']);
  const [reels, setReels] = useState<string[]>(['?', '?', '?']);
  const [error, setError] = useState<string | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const spinScale = useRef(new Animated.Value(1)).current;
  const [newItem, setNewItem] = useState('');
  const reelOffsets = [
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
  ];
  const reelAnimations = useRef<Animated.CompositeAnimation[]>([]);
  const { addHistory, addSavedSet, themeMode } = useRandomLab();
  const isDark = themeMode === 'dark';

  // Load preset from Saved Sets (if any)
  useEffect(() => {
    const preset = route.params?.preset;
    if (!preset) return;
    if (Array.isArray(preset.items) && preset.items.length > 0) {
      setItems(preset.items);
      setReels(['?', '?', '?']);
      setError(null);
    }
  }, [route.params?.preset]);

  const handleChangeItem = (index: number, value: string) => {
    setItems((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  const addItem = () => {
    const trimmed = newItem.trim();
    if (!trimmed) return;
    setItems((prev) => [...prev, trimmed]);
    setNewItem('');
    setError(null);
  };

  const removeItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const startReelAnimation = (index: number) => {
    const offset = reelOffsets[index];
    offset.setValue(0);
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(offset, {
          toValue: -16,
          duration: 70,
          useNativeDriver: true,
        }),
        Animated.timing(offset, {
          toValue: 16,
          duration: 70,
          useNativeDriver: true,
        }),
      ]),
    );
    reelAnimations.current[index] = anim;
    anim.start();
  };

  const stopReelAnimation = (index: number) => {
    const anim = reelAnimations.current[index];
    if (anim) {
      anim.stop();
    }
    reelOffsets[index].setValue(0);
  };

  const handleSpin = () => {
    if (isSpinning) return;
    const pool = items.map((i) => i.trim()).filter((i) => i !== '');
    if (pool.length < MIN_ITEMS) {
      setError(`กรุณาใส่ข้อมูลอย่างน้อย ${MIN_ITEMS} รายการ`);
      return;
    }
    setError(null);
    setIsSpinning(true);

     const finalValues = [0, 1, 2].map(() => {
      const randomIndex = Math.floor(Math.random() * pool.length);
      return pool[randomIndex];
    });

    // scale animation for the slot box
    spinScale.setValue(0.96);
    Animated.sequence([
      Animated.timing(spinScale, {
        toValue: 1.02,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.spring(spinScale, {
        toValue: 1,
        friction: 5,
        useNativeDriver: true,
      }),
    ]).start();

    // quick reel value cycling to simulate spinning
    startReelAnimation(0);
    startReelAnimation(1);
    startReelAnimation(2);

    let ticks = 0;
    const stopTick1 = 12;
    const stopTick2 = 18;
    const stopTick3 = 24;
    const interval = setInterval(() => {
      ticks += 1;

      setReels((prev) =>
        prev.map((_, index) => {
          const stopTick = index === 0 ? stopTick1 : index === 1 ? stopTick2 : stopTick3;
          if (ticks >= stopTick) {
            return finalValues[index];
          }
          const randomIndex = Math.floor(Math.random() * pool.length);
          return pool[randomIndex];
        }),
      );

      if (ticks === stopTick1) {
        stopReelAnimation(0);
      }
      if (ticks === stopTick2) {
        stopReelAnimation(1);
      }
      if (ticks >= stopTick3) {
        clearInterval(interval);
        stopReelAnimation(2);
        setIsSpinning(false);
        addHistory('Slot', `Slot: ${finalValues.join(' | ')}`);
        try {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        } catch {
          // ignore
        }
      }
    }, 70);
  };

  return (
    <SafeAreaView style={[styles.container, isDark && { backgroundColor: colorsDark.background }] }>
      <ScreenHeader title="Slot" onBack={navigation.goBack} />

      <View style={styles.centerArea}>
        <Text style={[styles.resultLabel, isDark && { color: colorsDark.textSubtle }]}>ผลลัพธ์</Text>
        <View style={[styles.heroCard, isDark ? styles.heroCardDark : styles.heroCardLight] }>
          <Animated.View style={[{ transform: [{ scale: spinScale }] }] }>
            <LinearGradient
              colors={isDark ? [colorsDark.surface, colorsDark.primarySoft] : ["#FFFFFF", "#E5F0FF"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.slotBox}
            >
              {reels.map((value, index) => (
                <Animated.View
                  key={index}
                  style={[
                    styles.reel,
                    isDark && { backgroundColor: colorsDark.primarySoft },
                    { transform: [{ translateY: reelOffsets[index] }] },
                  ]}
                >
                  <Text style={[styles.reelText, isDark && { color: colorsDark.textMain }]}>{value}</Text>
                </Animated.View>
              ))}
            </LinearGradient>
          </Animated.View>
        </View>
      </View>

      <View style={[styles.bottomSheet, isDark && { backgroundColor: colorsDark.surface }] }>
        <Text style={[styles.sectionLabel, isDark && { color: colorsDark.textSubtle }]}>Add Items</Text>
        <View style={styles.addRow}>
          <TextInput
            style={[
              styles.addInput,
              isDark && {
                backgroundColor: colorsDark.primarySoft,
                borderColor: colorsDark.primaryStrong,
                color: colorsDark.textMain,
              },
            ]}
            placeholder="Enter item name"
            value={newItem}
            onChangeText={setNewItem}
          />
          <TouchableOpacity style={styles.addButton} onPress={addItem} activeOpacity={0.9}>
            <Text style={styles.addButtonText}>+</Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.sectionLabel, isDark && { color: colorsDark.textSubtle }]}>{`Items (${items.length})`}</Text>
        <ScrollView contentContainerStyle={styles.inputsContent}>
          {items.map((item, index) => (
            <View
              key={index}
              style={[
                styles.itemRow,
                isDark && {
                  backgroundColor: colorsDark.primarySoft,
                  borderColor: colorsDark.primaryStrong,
                  borderWidth: 1,
                },
              ]}
            >
              <Text style={[styles.itemText, isDark && { color: colorsDark.textMain }]}>{item}</Text>
              {items.length > MIN_ITEMS && (
                <TouchableOpacity style={styles.itemRemove} onPress={() => removeItem(index)}>
                  <Text style={styles.itemRemoveText}>✕</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </ScrollView>
        {error && <Text style={styles.errorText}>{error}</Text>}
        <PrimaryButton label="Spin" onPress={handleSpin} style={styles.primaryButton} />
        <TouchableOpacity
          style={styles.saveLink}
          activeOpacity={0.9}
          onPress={() => {
            const payload = { items };
            const name = `Slot (${items.length} items)`;
            addSavedSet('Slot', name, payload);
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
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  heroCard: {
    width: '92%',
    borderRadius: radius.xl,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  heroCardLight: {
    backgroundColor: '#DBEAFE',
  },
  heroCardDark: {
    backgroundColor: colorsDark.primarySoft,
  },
  slotBox: {
    flexDirection: 'row',
    position: 'relative',
    borderRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    borderWidth: 2,
    borderColor: colors.primaryStrong,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 8,
  },
  reel: {
    width: 74,
    height: 74,
    marginHorizontal: 4,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reelText: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primaryStrong,
    textAlign: 'center',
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
  sectionLabel: {
    ...textTokens.label,
    color: colors.textSubtle,
    marginBottom: spacing.xs,
  },
  inputsContent: {
    paddingBottom: spacing.md,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  addInput: {
    flex: 1,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background,
    fontSize: 14,
  },
  addButton: {
    marginLeft: spacing.sm,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonText: {
    fontSize: 24,
    color: '#FFFFFF',
    marginTop: -2,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.background,
    marginBottom: spacing.sm,
  },
  itemText: {
    flex: 1,
    fontSize: 14,
    color: colors.textMain,
  },
  itemRemove: {
    marginLeft: spacing.sm,
  },
  itemRemoveText: {
    fontSize: 16,
    color: '#EF4444',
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
  resultLabel: {
    ...textTokens.small,
    color: colors.textSubtle,
    marginBottom: spacing.sm,
  },
});

export default SlotScreen;
