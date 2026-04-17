/**
 * MiniGamePhase
 * Handles mg-select, mg-play, mg-result phases for players.
 * Host viewers see a simple neutral waiting card.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

// ─── Types ───────────────────────────────────────────────────────────────────
export type MiniGameType = 'dice' | 'wheel' | 'slot';
export type MgPhase = 'mg-select' | 'mg-play' | 'mg-result';

interface Props {
  phase: MgPhase;
  timer: number;          // seconds remaining (countdown from outside)
  isHostViewer: boolean;
  doubleMiniGame: boolean;
  currentScore: number;
  onEarned: (points: number) => void; // called once when mg-play finishes
}

// ─── Constants ───────────────────────────────────────────────────────────────
const WHEEL_SEGMENTS: { label: string; points: number; weight: number; color: string }[] = [
  { label: 'แป้ก', points: 0, weight: 40, color: '#64748B' },
  { label: '30p', points: 30, weight: 30, color: '#3B82F6' },
  { label: '60p', points: 60, weight: 20, color: '#8B5CF6' },
  { label: '90p', points: 90, weight: 10, color: '#F59E0B' },
];

const SLOT_SYMBOLS = ['🍎', '🍊', '🍇', '⭐', '💎'];

const MINI_GAME_INFO: Record<MiniGameType, { emoji: string; name: string; desc: string }> = {
  dice: {
    emoji: '🎲',
    name: 'ลูกเต๋า',
    desc: 'ทอยลูกเต๋า 1–6\nผลลัพธ์ × 10 คะแนน (10–60p)',
  },
  wheel: {
    emoji: '🎡',
    name: 'วงล้อ',
    desc: '4 ช่อง:\n• แป้ก (40%)\n• 30p (30%)\n• 60p (20%)\n• 90p (10%)',
  },
  slot: {
    emoji: '🎰',
    name: 'สล็อต',
    desc: '3 รีล — สัญลักษณ์: 🍎🍊🍇⭐💎\n• 3 ตัวเหมือน = 100p\n• 2 ตัวเหมือน = 30p\n• ไม่คู่ = 0p',
  },
};

function weightedRandom(
  items: { weight: number }[],
): number {
  const total = items.reduce((s, i) => s + i.weight, 0);
  let rand = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    rand -= items[i].weight;
    if (rand <= 0) return i;
  }
  return items.length - 1;
}

// ─── Dice Game ────────────────────────────────────────────────────────────────
function DiceGame({ onDone }: { onDone: (points: number) => void }) {
  const [face, setFace] = useState(1);
  const [rolling, setRolling] = useState(false);
  const [done, setDone] = useState(false);
  const spinAnim = useRef(new Animated.Value(0)).current;

  const DICE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

  const roll = () => {
    if (rolling || done) return;
    setRolling(true);

    // tick random faces
    let ticks = 0;
    const interval = setInterval(() => {
      setFace(Math.floor(Math.random() * 6) + 1);
      ticks++;
      if (ticks >= 14) {
        clearInterval(interval);
        const finalFace = Math.floor(Math.random() * 6) + 1;
        setFace(finalFace);
        setRolling(false);
        setDone(true);
        // small delay then callback
        setTimeout(() => onDone(finalFace * 10), 1200);
      }
    }, 80);

    Animated.sequence([
      Animated.timing(spinAnim, { toValue: 1, duration: 300, useNativeDriver: true, easing: Easing.out(Easing.quad) }),
      Animated.timing(spinAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start();
  };

  const rotate = spinAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '20deg'] });

  return (
    <View style={styles.mgContent}>
      <Animated.Text style={[styles.diceEmoji, { transform: [{ rotate }] }]}>
        {DICE_FACES[face - 1]}
      </Animated.Text>
      {done
        ? <Text style={styles.mgResultLabel}>ได้ {face} × 10 = <Text style={styles.mgPoints}>{face * 10}p</Text></Text>
        : null}
      {!done && (
        <TouchableOpacity style={styles.rollBtn} onPress={roll} disabled={rolling}>
          <Text style={styles.rollBtnText}>{rolling ? '🎲 กำลังทอย...' : '🎲 ทอยเลย!'}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── Wheel Game ───────────────────────────────────────────────────────────────
function WheelGame({ onDone }: { onDone: (points: number) => void }) {
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<{ label: string; points: number } | null>(null);
  const spinAnim = useRef(new Animated.Value(0)).current;

  const spin = () => {
    if (spinning || result) return;
    setSpinning(true);

    const idx = weightedRandom(WHEEL_SEGMENTS);
    const seg = WHEEL_SEGMENTS[idx];

    // Each segment is 90deg. Land in the middle of the chosen segment.
    const segAngle = idx * 90 + 45;
    // Multiple full rotations + land angle
    const totalDeg = 1440 + (360 - segAngle);

    Animated.timing(spinAnim, {
      toValue: totalDeg,
      duration: 2500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      setSpinning(false);
      setResult(seg);
      setTimeout(() => onDone(seg.points), 1200);
    });
  };

  const rotation = spinAnim.interpolate({
    inputRange: [0, 360],
    outputRange: ['0deg', '360deg'],
    extrapolate: 'extend',
  });

  const SIZE = 180;
  const R = SIZE / 2;

  return (
    <View style={styles.mgContent}>
      <View style={{ alignItems: 'center', marginBottom: 12 }}>
        {/* Simple text wheel */}
        <Animated.View
          style={[
            styles.wheelContainer,
            { width: SIZE, height: SIZE, borderRadius: R },
            { transform: [{ rotate: rotation }] },
          ]}
        >
          {WHEEL_SEGMENTS.map((seg, i) => (
            <View
              key={seg.label}
              style={[
                styles.wheelSegment,
                {
                  backgroundColor: seg.color,
                  transform: [{ rotate: `${i * 90}deg` }],
                  position: 'absolute',
                  width: R,
                  height: R,
                  top: R / 2,
                  left: R / 2,
                  transformOrigin: '0 0',
                },
              ]}
            >
              <Text style={styles.wheelSegText}>{seg.label}</Text>
            </View>
          ))}
        </Animated.View>
        {/* Pointer */}
        <Text style={{ fontSize: 28, marginTop: 4 }}>🔽</Text>
      </View>

      {result
        ? <Text style={styles.mgResultLabel}>ผล: <Text style={styles.mgPoints}>{result.points}p</Text></Text>
        : null}
      {!result && (
        <TouchableOpacity style={styles.rollBtn} onPress={spin} disabled={spinning}>
          <Text style={styles.rollBtnText}>{spinning ? '🎡 กำลังหมุน...' : '🎡 หมุนเลย!'}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── Slot Game ────────────────────────────────────────────────────────────────
function SlotGame({ onDone }: { onDone: (points: number) => void }) {
  const [reels, setReels] = useState<[string, string, string]>(['🍎', '🍎', '🍎']);
  const [spinning, setSpinning] = useState(false);
  const [done, setDone] = useState(false);

  const spin = () => {
    if (spinning || done) return;
    setSpinning(true);

    // Determine outcome
    const finalReels: [string, string, string] = [
      SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)],
      SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)],
      SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)],
    ];

    // Count how many match the first
    const matchFirst = finalReels.filter((s) => s === finalReels[0]).length;
    let points = 0;
    if (matchFirst === 3) points = 100;
    else if (matchFirst === 2) points = 30;
    // Also check if reel[1]===reel[2] but not [0]
    else if (finalReels[1] === finalReels[2]) points = 30;

    // Spin animation: update reels rapidly then settle staggered
    let tick = 0;
    const tickInterval = setInterval(() => {
      setReels([
        SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)],
        SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)],
        SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)],
      ]);
      tick++;
    }, 60);

    // Stop reel 0 at 800ms, reel 1 at 1100ms, reel 2 at 1400ms
    setTimeout(() => {
      setReels((prev) => [finalReels[0], prev[1], prev[2]]);
    }, 800);
    setTimeout(() => {
      setReels((prev) => [finalReels[0], finalReels[1], prev[2]]);
    }, 1100);
    setTimeout(() => {
      clearInterval(tickInterval);
      setReels(finalReels);
      setSpinning(false);
      setDone(true);
      setTimeout(() => onDone(points), 1200);
    }, 1400);
  };

  const match3 = reels[0] === reels[1] && reels[1] === reels[2] && done;
  const match2 =
    !match3 &&
    done &&
    (reels[0] === reels[1] || reels[1] === reels[2] || reels[0] === reels[2]);

  const getPoints = () => {
    if (match3) return 100;
    if (match2) return 30;
    return 0;
  };

  return (
    <View style={styles.mgContent}>
      <View style={styles.slotRow}>
        {reels.map((sym, i) => (
          <View key={i} style={styles.slotReel}>
            <Text style={styles.slotSymbol}>{sym}</Text>
          </View>
        ))}
      </View>
      {done && (
        <Text style={styles.mgResultLabel}>
          {match3 ? '🎉 3 ตัวเหมือน! ' : match2 ? '👍 2 ตัวเหมือน! ' : '😅 ไม่คู่ '}
          <Text style={styles.mgPoints}>{getPoints()}p</Text>
        </Text>
      )}
      {!done && (
        <TouchableOpacity style={styles.rollBtn} onPress={spin} disabled={spinning}>
          <Text style={styles.rollBtnText}>{spinning ? '🎰 หมุน...' : '🎰 Pull!'}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── Detail Modal ─────────────────────────────────────────────────────────────
function DetailModal({
  visible,
  game,
  onClose,
}: {
  visible: boolean;
  game: MiniGameType;
  onClose: () => void;
}) {
  const info = MINI_GAME_INFO[game];
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.modalBg} activeOpacity={1} onPress={onClose}>
        <View style={styles.modalCard}>
          <Text style={styles.modalEmoji}>{info.emoji}</Text>
          <Text style={styles.modalTitle}>{info.name}</Text>
          <Text style={styles.modalDesc}>{info.desc}</Text>
          <TouchableOpacity style={styles.modalClose} onPress={onClose}>
            <Text style={styles.modalCloseText}>ปิด</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function MiniGamePhase({
  phase,
  timer,
  isHostViewer,
  doubleMiniGame,
  currentScore,
  onEarned,
}: Props) {
  const [selected, setSelected] = useState<MiniGameType | null>(null);
  const [earnedPoints, setEarnedPoints] = useState(0);
  const [detailFor, setDetailFor] = useState<MiniGameType | null>(null);
  const earnedRef = useRef(false);

  // Auto-select random game when timer hits 0 in mg-select
  useEffect(() => {
    if (phase === 'mg-select' && timer <= 0 && !selected) {
      const games: MiniGameType[] = ['dice', 'wheel', 'slot'];
      setSelected(games[Math.floor(Math.random() * games.length)]);
    }
  }, [phase, timer, selected]);

  const handleEarned = useCallback(
    (raw: number) => {
      if (earnedRef.current) return;
      earnedRef.current = true;
      const final = doubleMiniGame ? raw * 2 : raw;
      setEarnedPoints(final);
      onEarned(final);
    },
    [doubleMiniGame, onEarned],
  );

  // ── Host view ──
  if (isHostViewer) {
    return (
      <View style={styles.hostWrap}>
        <Text style={styles.hostEmoji}>🎮</Text>
        <Text style={styles.hostLabel}>ผู้เล่นกำลังเล่นมินิเกม...</Text>
        {timer > 0 && <Text style={styles.hostTimer}>{timer}s</Text>}
      </View>
    );
  }

  // ── mg-select ──
  if (phase === 'mg-select') {
    const games: MiniGameType[] = ['dice', 'wheel', 'slot'];
    return (
      <View style={styles.wrap}>
        <Text style={styles.phaseTitle}>เลือกมินิเกม!</Text>
        <View style={styles.timerBarBg}>
          <View style={[styles.timerBarFill, { width: `${Math.min((timer / 10) * 100, 100)}%` }]} />
        </View>
        <View style={styles.gameGrid}>
          {games.map((g) => {
            const info = MINI_GAME_INFO[g];
            const isChosen = selected === g;
            return (
              <TouchableOpacity
                key={g}
                style={[styles.gameCard, isChosen && styles.gameCardSelected]}
                onPress={() => setSelected(g)}
                activeOpacity={0.8}
              >
                <Text style={styles.gameCardEmoji}>{info.emoji}</Text>
                <Text style={styles.gameCardName}>{info.name}</Text>
                <TouchableOpacity
                  style={styles.infoBtn}
                  onPress={() => setDetailFor(g)}
                >
                  <Text style={styles.infoBtnText}>ℹ️</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            );
          })}
        </View>
        {detailFor && (
          <DetailModal
            visible={!!detailFor}
            game={detailFor}
            onClose={() => setDetailFor(null)}
          />
        )}
      </View>
    );
  }

  // ── mg-play ──
  if (phase === 'mg-play') {
    const game = selected ?? 'dice';
    const info = MINI_GAME_INFO[game];
    return (
      <View style={styles.wrap}>
        <Text style={styles.phaseTitle}>{info.emoji} {info.name}</Text>
        {doubleMiniGame && (
          <View style={styles.doubleBadge}>
            <Text style={styles.doubleBadgeText}>💥 ดับเบิ้ล ×2</Text>
          </View>
        )}
        {game === 'dice' && <DiceGame onDone={handleEarned} />}
        {game === 'wheel' && <WheelGame onDone={handleEarned} />}
        {game === 'slot' && <SlotGame onDone={handleEarned} />}
      </View>
    );
  }

  // ── mg-result ──
  return (
    <View style={styles.wrap}>
      <Text style={styles.phaseTitle}>ผลมินิเกม</Text>
      <Text style={styles.earnedBig}>+{earnedPoints}p</Text>
      {doubleMiniGame && earnedPoints > 0 && (
        <Text style={styles.doubleNote}>(รวม ×2 ดับเบิ้ลแล้ว)</Text>
      )}
      <Text style={styles.newTotal}>คะแนนรวม: {currentScore}p</Text>
      {timer > 0 && <Text style={styles.resultTimer}>ถัดไปใน {timer}s</Text>}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  phaseTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#F1F5F9',
    marginBottom: 16,
    textAlign: 'center',
  },

  // Timer bar
  timerBarBg: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.15)',
    marginBottom: 20,
    overflow: 'hidden',
  },
  timerBarFill: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F59E0B',
  },

  // Game selection grid
  gameGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  gameCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 8,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  gameCardSelected: {
    borderColor: '#F59E0B',
    backgroundColor: 'rgba(245,158,11,0.2)',
  },
  gameCardEmoji: {
    fontSize: 36,
    marginBottom: 8,
  },
  gameCardName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F1F5F9',
    marginBottom: 8,
  },
  infoBtn: {
    padding: 4,
  },
  infoBtnText: {
    fontSize: 18,
  },

  // Mini-game content
  mgContent: {
    alignItems: 'center',
    width: '100%',
  },
  diceEmoji: {
    fontSize: 96,
    marginBottom: 16,
  },
  mgResultLabel: {
    fontSize: 20,
    color: '#E2E8F0',
    marginBottom: 12,
    textAlign: 'center',
  },
  mgPoints: {
    fontWeight: '800',
    color: '#FBBF24',
    fontSize: 22,
  },
  rollBtn: {
    backgroundColor: '#F59E0B',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
  },
  rollBtnText: {
    color: '#1E1B4B',
    fontSize: 17,
    fontWeight: '700',
  },

  // Wheel
  wheelContainer: {
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: '#F59E0B',
  },
  wheelSegment: {
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 6,
    paddingRight: 10,
  },
  wheelSegText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
    transform: [{ rotate: '-45deg' }],
  },

  // Slot
  slotRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  slotReel: {
    width: 72,
    height: 80,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotSymbol: {
    fontSize: 38,
  },

  // Double badge
  doubleBadge: {
    backgroundColor: '#7C3AED',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginBottom: 16,
  },
  doubleBadgeText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },

  // mg-result
  earnedBig: {
    fontSize: 64,
    fontWeight: '800',
    color: '#FBBF24',
    textShadowColor: 'rgba(245,158,11,0.4)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
    marginBottom: 8,
  },
  doubleNote: {
    fontSize: 14,
    color: '#C4B5FD',
    marginBottom: 8,
  },
  newTotal: {
    fontSize: 18,
    color: '#CBD5E1',
    fontWeight: '600',
    marginBottom: 16,
  },
  resultTimer: {
    fontSize: 14,
    color: '#94A3B8',
  },

  // Host view
  hostWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  hostEmoji: {
    fontSize: 56,
    marginBottom: 12,
  },
  hostLabel: {
    fontSize: 20,
    fontWeight: '600',
    color: '#F1F5F9',
    textAlign: 'center',
    marginBottom: 8,
  },
  hostTimer: {
    fontSize: 28,
    fontWeight: '700',
    color: '#F59E0B',
  },

  // Detail Modal
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCard: {
    width: 280,
    backgroundColor: '#1E1B4B',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  modalEmoji: {
    fontSize: 48,
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#F1F5F9',
    marginBottom: 12,
  },
  modalDesc: {
    fontSize: 15,
    color: '#CBD5E1',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  modalClose: {
    backgroundColor: '#F59E0B',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 24,
  },
  modalCloseText: {
    color: '#1E1B4B',
    fontWeight: '700',
    fontSize: 15,
  },
});
