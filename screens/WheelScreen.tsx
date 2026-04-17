import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, Animated, Easing, TouchableOpacity, Switch, GestureResponderEvent } from 'react-native';
import * as Haptics from 'expo-haptics';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { G, Path, Circle, Text as SvgText } from 'react-native-svg';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../App';
import ScreenHeader from '../components/ScreenHeader';
import PrimaryButton from '../components/PrimaryButton';
import { colors, colorsDark, radius, spacing, text as textTokens } from '../theme';
import { useRandomLab } from '../RandomLabContext';

// Slice colors: 1=red, 2=pink, 3=blue, 4=orange, 5=green (then repeat)
const COLORS = ['#EF4444', '#EC4899', '#3B82F6', '#F97316', '#22C55E'];

type Props = NativeStackScreenProps<RootStackParamList, 'Wheel'>;

const WheelScreen: React.FC<Props> = ({ navigation, route }) => {
  const [items, setItems] = useState<string[]>(['Gotji', 'san', 'pop', 'moss', 'nice']);
  const [error, setError] = useState<string | null>(null);
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);
  const [weights, setWeights] = useState<number[]>([100, 100, 100, 100, 100]);
  const [isAdvancedMode, setIsAdvancedMode] = useState(false);
  const [sliderWidth, setSliderWidth] = useState(0);
  const sliderHapticCooldown = useRef(0);
  const animatedRotation = useRef(new Animated.Value(0)).current;
  const idleAnimation = useRef<Animated.CompositeAnimation | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [showResultPopup, setShowResultPopup] = useState(false);
  const resultScale = useRef(new Animated.Value(0)).current;
  const { addHistory, addSavedSet, themeMode } = useRandomLab();
  const isDark = themeMode === 'dark';

  const handleChangeItem = (index: number, value: string) => {
    setItems((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  const addItem = () => {
    setItems((prev) => [...prev, '']);
    setWeights((prev) => [...prev, 100]);
  };

  const removeItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
    setWeights((prev) => prev.filter((_, i) => i !== index));
  };

  const nonEmptyItems = useMemo(() => items.map((v) => v.trim()).filter((v) => v !== ''), [items]);

  const setWeightValue = (index: number, value: number) => {
    setWeights((prev) => {
      const next = [...prev];
      let updated = Math.round(value);
      if (updated < 0) updated = 0;
      if (updated > 100) updated = 100;
      next[index] = updated;
      return next;
    });
  };

  const handleWeightSlide = (index: number, event: GestureResponderEvent) => {
    if (!sliderWidth) return;
    const { locationX } = event.nativeEvent;
    let ratio = locationX / sliderWidth;
    if (ratio < 0) ratio = 0;
    if (ratio > 1) ratio = 1;
    const pct = Math.round(ratio * 100);
    setWeightValue(index, pct);

    const now = Date.now();
    if (now - sliderHapticCooldown.current > 80) {
      sliderHapticCooldown.current = now;
      try {
        Haptics.selectionAsync();
      } catch {
        // ignore
      }
    }
  };

  const adjustWeight = (index: number, delta: number) => {
    setWeights((prev) => {
      const next = [...prev];
      const current = Number.isFinite(next[index]) ? next[index] : 100;
      let updated = current + delta;
      if (updated < 0) updated = 0;
      if (updated > 100) updated = 100;
      next[index] = updated;
      return next;
    });
  };

  const resetAllWeights = () => {
    setWeights(Array(items.length).fill(100));
  };

  const startIdleSpin = (fromValue: number) => {
    animatedRotation.setValue(fromValue);
    idleAnimation.current = Animated.loop(
      Animated.timing(animatedRotation, {
        toValue: fromValue + 360,
        duration: 20000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    idleAnimation.current.start();
  };

  useEffect(() => {
    startIdleSpin(0);
    return () => {
      if (idleAnimation.current) {
        idleAnimation.current.stop();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load preset from Saved Sets (if any)
  useEffect(() => {
    const preset = route.params?.preset;
    if (!preset) return;
    if (Array.isArray(preset.items) && preset.items.length > 0) {
      setItems(preset.items);
      setWeights(Array(preset.items.length).fill(100));
      setError(null);
      setSelectedLabel(null);
    }
  }, [route.params?.preset]);

  const openResultPopup = (label: string) => {
    setSelectedLabel(label);
    setShowResultPopup(true);
    resultScale.setValue(0.7);
    Animated.spring(resultScale, {
      toValue: 1,
      friction: 6,
      tension: 80,
      useNativeDriver: true,
    }).start();
  };

  const closeResultPopup = () => {
    setShowResultPopup(false);
  };

  const spin = () => {
    if (isSpinning) return;
    if (nonEmptyItems.length < 2) {
      setError('กรุณาใส่ข้อมูลอย่างน้อย 2 รายการ');
      return;
    }
    setError(null);
    setIsSpinning(true);

    if (idleAnimation.current) {
      idleAnimation.current.stop();
    }

    animatedRotation.stopAnimation((currentValue) => {
      // เตรียมรายการที่ใช้หมุนและแม็ป index กลับไปที่ weights
      const labels = nonEmptyItems;
      const indexMap: number[] = [];
      items.forEach((raw, idx) => {
        if (raw.trim() !== '') {
          indexMap.push(idx);
        }
      });

      const segmentAngle = 360 / labels.length;

      // เลือก index ผู้ชนะแบบ weighted หรือเท่ากันตามโหมด
      let targetIndex = 0;
      if (isAdvancedMode) {
        const candidateWeights = labels.map((_, i) => {
          const itemIndex = indexMap[i];
          const w = weights[itemIndex] ?? 0;
          return w < 0 ? 0 : w;
        });
        const totalWeight = candidateWeights.reduce((sum, w) => sum + w, 0);
        if (totalWeight <= 0) {
          // ถ้าน้ำหนักรวมเป็น 0 ให้สุ่มเท่ากันทุกช่อง
          targetIndex = Math.floor(Math.random() * labels.length);
        } else {
          let r = Math.random() * totalWeight;
          for (let i = 0; i < candidateWeights.length; i += 1) {
            r -= candidateWeights[i];
            if (r <= 0) {
              targetIndex = i;
              break;
            }
          }
        }
      } else {
        targetIndex = Math.floor(Math.random() * labels.length);
      }
      const targetCenter = targetIndex * segmentAngle + segmentAngle / 2;

      const pointerAngle = -90; // top
      const currentMod = ((currentValue % 360) + 360) % 360;
      const baseDelta = pointerAngle - targetCenter - currentMod;
      const fullTurns = 5;
      const delta = fullTurns * 360 + baseDelta;
      const finalAngle = currentValue + delta;

      Animated.timing(animatedRotation, {
        toValue: finalAngle,
        duration: 4500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(async () => {
        const winner = labels[targetIndex] || labels[0];
        openResultPopup(winner);
        addHistory('Wheel', `Wheel: ${winner}`);
        setIsSpinning(false);
        startIdleSpin(finalAngle);
        try {
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        } catch {
          // ignore
        }
      });
    });
  };

  const handleRemoveWinner = () => {
    if (!selectedLabel) {
      closeResultPopup();
      return;
    }
    setItems((prev) => {
      const idx = prev.findIndex((v) => v.trim() === selectedLabel.trim());
      if (idx === -1) return prev;
      const next = [...prev];
      next.splice(idx, 1);
      return next;
    });
    closeResultPopup();
  };

  const handleNextSpin = () => {
    closeResultPopup();
  };

  const renderWheel = () => {
    const N = nonEmptyItems.length || 1;
    const angle = (2 * Math.PI) / N;
    const radius = 130;

    const paths = [];
    const labels: React.ReactNode[] = [];
    for (let i = 0; i < N; i += 1) {
      const startAngle = i * angle;
      const endAngle = (i + 1) * angle;
      const x1 = radius * Math.cos(startAngle);
      const y1 = radius * Math.sin(startAngle);
      const x2 = radius * Math.cos(endAngle);
      const y2 = radius * Math.sin(endAngle);
      const largeArcFlag = angle > Math.PI ? 1 : 0;

      const d = [
        `M 0 0`,
        `L ${x1} ${y1}`,
        `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
        'Z',
      ].join(' ');

      paths.push(
        <Path
          key={i}
          d={d}
          fill={COLORS[i % COLORS.length]}
          stroke="#FFFFFF"
          strokeWidth={1}
        />,
      );

      const label = nonEmptyItems[i] || `Item ${i + 1}`;
      const midAngle = startAngle + angle / 2;
      const labelRadius = radius * 0.65;
      const lx = labelRadius * Math.cos(midAngle);
      const ly = labelRadius * Math.sin(midAngle);

      labels.push(
        <SvgText
          key={`label-${i}`}
          x={lx}
          y={ly}
          fill="#0F172A"
          fontSize={14}
          fontWeight="500"
          textAnchor="middle"
          alignmentBaseline="middle"
          transform={`rotate(${(midAngle * 180) / Math.PI} ${lx} ${ly})`}
        >
          {label}
        </SvgText>,
      );
    }

    return (
      <Svg width={300} height={300} viewBox="-150 -150 300 300">
        <G>{paths}</G>
        <G>{labels}</G>
        <Circle cx={0} cy={0} r={24} fill={colors.surface} />
      </Svg>
    );
  };

  const spinInterpolate = animatedRotation.interpolate({
    inputRange: [0, 360],
    outputRange: ['0deg', '360deg'],
    extrapolate: 'extend',
  });

  return (
    <SafeAreaView style={[styles.container, isDark && { backgroundColor: colorsDark.background }] }>
      <ScreenHeader title="Wheel" onBack={navigation.goBack} />

      <View style={styles.centerArea}>
        <View style={styles.pointer} />
        <Animated.View style={[styles.wheelWrapper, { transform: [{ rotate: spinInterpolate }] }]}>
          {renderWheel()}
        </Animated.View>
      </View>

      <View style={[styles.bottomSheet, isDark && { backgroundColor: colorsDark.surface }] }>
        <Text style={[styles.bottomTitle, isDark && { color: colorsDark.textMain }]}>ข้อความในกงล้อ</Text>
        <View style={styles.modeRow}>
          <View>
            <Text style={[styles.modeLabel, isDark && { color: colorsDark.textMain }]}>โหมดโอกาส</Text>
            <Text style={[styles.modeCaption, isDark && { color: colorsDark.textSubtle }]}>ปรับโอกาสแต่ละตัว 0-100%</Text>
          </View>
          <Switch
            value={isAdvancedMode}
            onValueChange={setIsAdvancedMode}
            trackColor={{ false: '#CBD5F5', true: colors.primary }}
            thumbColor={isAdvancedMode ? '#FFFFFF' : '#FFFFFF'}
          />
        </View>
        {isAdvancedMode && items.length > 0 && (
          <TouchableOpacity
            style={styles.resetWeightsButton}
            onPress={resetAllWeights}
            activeOpacity={0.8}
          >
            <Text style={[styles.resetWeightsText, isDark && { color: colorsDark.primaryStrong }]}>รีเซ็ตโอกาสทั้งหมดเป็น 100%</Text>
          </TouchableOpacity>
        )}
        <ScrollView contentContainerStyle={styles.inputsContent}>
          {items.map((item, index) => (
            <View key={index} style={styles.itemBlock}>
              <View style={styles.inputRow}>
                <TextInput
                  style={[
                    styles.input,
                    isDark && {
                      backgroundColor: colorsDark.background,
                      borderColor: colorsDark.borderSoft,
                      color: colorsDark.textMain,
                    },
                  ]}
                  placeholder={`ข้อความที่ ${index + 1}`}
                  value={item}
                  onChangeText={(text) => handleChangeItem(index, text)}
                />
                {items.length > 2 && (
                  <TouchableOpacity style={styles.removeButton} onPress={() => removeItem(index)}>
                    <Text style={styles.removeButtonText}>ลบ</Text>
                  </TouchableOpacity>
                )}
              </View>
              {isAdvancedMode && (
                <>
                  <View style={styles.weightRow}>
                    <Text style={[styles.weightLabel, isDark && { color: colorsDark.textSubtle }]}>โอกาส</Text>
                    <View style={styles.weightControls}>
                      <Text style={[styles.weightValue, isDark && { color: colorsDark.textMain }]}>
                        {(weights[index] ?? 0)}%
                      </Text>
                    </View>
                  </View>
                  <View
                    style={styles.weightSlider}
                    onLayout={(e) => setSliderWidth(e.nativeEvent.layout.width)}
                    onStartShouldSetResponder={() => true}
                    onResponderMove={(e) => handleWeightSlide(index, e)}
                    onResponderRelease={(e) => handleWeightSlide(index, e)}
                  >
                    <View style={styles.weightSliderTrack} />
                    <View
                      style={[
                        styles.weightSliderFill,
                        { width: `${weights[index] ?? 0}%` },
                      ]}
                    >
                      <View style={styles.weightSliderThumbWrapper}>
                        <View style={[styles.weightSliderThumb, isDark && { backgroundColor: colorsDark.primary }]} />
                      </View>
                    </View>
                  </View>
                </>
              )}
            </View>
          ))}
          <TouchableOpacity style={styles.addRowButton} onPress={addItem}>
            <Text style={[styles.addRowButtonText, isDark && { color: colorsDark.textMain }]}>+ เพิ่มรายการ</Text>
          </TouchableOpacity>
        </ScrollView>
        {error && <Text style={styles.errorText}>{error}</Text>}
        <PrimaryButton label="เริ่ม" onPress={spin} style={styles.primaryButton} />
        <TouchableOpacity
          style={styles.saveLink}
          activeOpacity={0.9}
          onPress={() => {
            const payload = { items: nonEmptyItems };
            const name = `Wheel (${nonEmptyItems.length} items)`;
            addSavedSet('Wheel', name, payload);
          }}
        >
          <Text style={styles.saveLinkText}>บันทึกชุดนี้</Text>
        </TouchableOpacity>
      </View>

      {showResultPopup && (
        <View style={styles.resultOverlay}>
          <Animated.View
            style={[
              styles.resultCard,
              { transform: [{ scale: resultScale }] },
              isDark && { backgroundColor: colorsDark.surface },
            ]}
          >
            <Text style={[styles.resultPopupTitle, isDark && { color: colorsDark.textSubtle }]}>ผลลัพธ์</Text>
            <Text style={[styles.resultPopupName, isDark && { color: colorsDark.textMain }]}>{selectedLabel ?? ''}</Text>
            <View style={styles.resultActions}>
              <TouchableOpacity style={styles.resultRemoveButton} onPress={handleRemoveWinner}>
                <Text style={styles.resultRemoveText}>Remove</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.resultNextButton} onPress={handleNextSpin}>
                <Text style={styles.resultNextText}>Next</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      )}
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
    justifyContent: 'center',
    paddingTop: 8,
  },
  wheelWrapper: {
    width: 300,
    height: 300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointer: {
    position: 'absolute',
    top: 120,
    width: 0,
    height: 0,
    borderLeftWidth: 10,
    borderRightWidth: 10,
    borderBottomWidth: 18,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: colors.primary,
    zIndex: 2,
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
  modeRow: {
    marginBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modeLabel: {
    ...textTokens.small,
    color: colors.textMain,
    marginBottom: 2,
  },
  modeCaption: {
    fontSize: 12,
    color: colors.textSubtle,
  },
  resetWeightsButton: {
    alignSelf: 'flex-end',
    marginBottom: spacing.sm,
  },
  resetWeightsText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '500',
  },
  itemBlock: {
    marginBottom: spacing.sm,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  input: {
    flex: 1,
    height: 40,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background,
    fontSize: 14,
  },
  removeButton: {
    marginLeft: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: '#F97373',
  },
  removeButtonText: {
    fontSize: 12,
    color: '#FFFFFF',
  },
  weightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  weightLabel: {
    fontSize: 12,
    color: colors.textSubtle,
  },
  weightControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  weightSlider: {
    width: '100%',
    height: 28,
    marginBottom: spacing.sm,
    justifyContent: 'center',
  },
  weightSliderTrack: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 4,
    borderRadius: 999,
    backgroundColor: colors.borderSoft,
  },
  weightSliderFill: {
    position: 'absolute',
    left: 0,
    height: 4,
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  weightSliderThumbWrapper: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  weightSliderThumb: {
    width: 16,
    height: 16,
    borderRadius: 999,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  weightButton: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  weightButtonText: {
    fontSize: 16,
    color: colors.textMain,
    fontWeight: '600',
  },
  weightValue: {
    marginHorizontal: spacing.sm,
    fontSize: 14,
    color: colors.textMain,
    fontWeight: '600',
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
  resultOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15,23,42,0.35)',
  },
  resultCard: {
    width: '80%',
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 12,
  },
  resultPopupTitle: {
    fontSize: 14,
    color: colors.textSubtle,
  },
  resultPopupName: {
    marginTop: spacing.xs,
    fontSize: 22,
    fontWeight: '700',
    color: colors.textMain,
  },
  resultActions: {
    marginTop: spacing.lg,
    flexDirection: 'row',
    gap: spacing.sm,
  },
  resultRemoveButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  resultRemoveText: {
    fontSize: 14,
    color: '#EF4444',
    fontWeight: '500',
  },
  resultNextButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  resultNextText: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '500',
  },
});

export default WheelScreen;
