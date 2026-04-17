import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../App';
import { useRoom } from '../RoomContext';
import { getRoom, type BackendRoom, type BackendAnswer } from '../api';
import type { GameQuestion } from '../GameSetsContext';

 type Props = NativeStackScreenProps<RootStackParamList, 'HostResults'>;

// โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€
// Confetti (shared pattern)
// โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€
const CONFETTI_COLORS = ['#F59E0B', '#6366F1', '#EC4899', '#10B981', '#3B82F6', '#F87171', '#A3E635'];

const ConfettiPiece: React.FC<{ index: number }> = ({ index }) => {
  const translateY = useRef(new Animated.Value(-20)).current;
  const opacity    = useRef(new Animated.Value(1)).current;
  const x = useMemo(() => Math.random() * 380, []);
  const delay = index * 80;
  const color = CONFETTI_COLORS[index % CONFETTI_COLORS.length];
  const size = 8 + Math.random() * 6;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(translateY, { toValue: 600, duration: 2400, useNativeDriver: true }),
          Animated.sequence([
            Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0, duration: 800, delay: 1200, useNativeDriver: true }),
          ]),
        ]),
        Animated.parallel([
          Animated.timing(translateY, { toValue: -20, duration: 0, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 1, duration: 0, useNativeDriver: true }),
        ]),
      ]),
    ).start();
  }, [translateY, opacity, delay]);

  return (
    <Animated.View
      style={{
        position: 'absolute', left: x, top: 0, width: size, height: size,
        borderRadius: 2, backgroundColor: color, opacity, transform: [{ translateY }],
      }}
    />
  );
};

const Confetti: React.FC = () => (
  <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
    {Array.from({ length: 22 }, (_, i) => <ConfettiPiece key={i} index={i} />)}
  </View>
);

// โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€
// Podium block
// โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€
const PODIUM_CFG = [
  { rank: 2, label: '2nd', height: 130, color: '#94A3B8', crown: '' },
  { rank: 1, label: '1st', height: 180, color: '#F59E0B', crown: '๐‘‘' },
  { rank: 3, label: '3rd', height: 100, color: '#CD7F32', crown: '' },
];

const PodiumBlock: React.FC<{ rank: number; name?: string; score?: number; delay: number }> = ({ rank, name, score, delay }) => {
  const cfg = PODIUM_CFG.find((c) => c.rank === rank)!;
  const translateY = useRef(new Animated.Value(cfg.height + 60)).current;
  const opacity    = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setTimeout(() => {
      Animated.parallel([
        Animated.spring(translateY, { toValue: 0, friction: 6, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 300, useNativeDriver: true }),
      ]).start();
    }, delay);
  }, [translateY, opacity, delay]);

  if (!name) {
    return (
      <View style={{ alignItems: 'center', width: 100 }}>
        <View style={{ height: 28 }} />
        <View style={{ height: 18 }} />
        <View style={{ height: 17 }} />
        <View style={[podiumStyles.block, { height: cfg.height, backgroundColor: 'rgba(255,255,255,0.08)' }]}>
          <Text style={podiumStyles.rankLabel}>{cfg.label}</Text>
        </View>
      </View>
    );
  }

  return (
    <Animated.View style={{ alignItems: 'center', opacity, transform: [{ translateY }] }}>
      {cfg.crown ? <Text style={podiumStyles.crown}>{cfg.crown}</Text> : <View style={{ height: 28 }} />}
      <Text style={podiumStyles.playerName} numberOfLines={1}>{name}</Text>
      <Text style={podiumStyles.playerScore}>{score ?? 0}p</Text>
      <View style={[podiumStyles.block, { height: cfg.height, backgroundColor: cfg.color }]}>
        <Text style={podiumStyles.rankLabel}>{cfg.label}</Text>
      </View>
    </Animated.View>
  );
};

const podiumStyles = StyleSheet.create({
  crown: { fontSize: 24, marginBottom: 4 },
  playerName: { fontSize: 12, fontWeight: '700', color: '#FFFFFF', maxWidth: 96, textAlign: 'center', marginBottom: 2 },
  playerScore: { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginBottom: 6 },
  block: { width: 90, borderTopLeftRadius: 8, borderTopRightRadius: 8, alignItems: 'center', justifyContent: 'center' },
  rankLabel: { fontSize: 18, fontWeight: '900', color: 'rgba(0,0,0,0.35)' },
});

// โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€
// Main Screen
// โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€
const HostResultsScreen: React.FC<Props> = ({ navigation }) => {
  const { state, clearRoom } = useRoom();
  const { room } = state;

  const [snapshot, setSnapshot] = useState<BackendRoom | null>(null);
  const [loading, setLoading] = useState(true);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [expandedPlayerId, setExpandedPlayerId] = useState<string | null>(null);

  useEffect(() => {
    if (!room?.code) { setLoading(false); return undefined; }
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      try {
        const latest = await getRoom(room.code!);
        if (cancelled) return;
        setSnapshot(latest);
      } catch { /* ignore */ }
      finally { if (!cancelled) setLoading(false); }
    };
    run();
    return () => { cancelled = true; };
  }, [room]);

  const sortedPlayers = useMemo(() => {
    if (!snapshot) return [];
    return [...snapshot.players].sort((a, b) => (b.score || 0) - (a.score || 0));
  }, [snapshot]);

  const questions: GameQuestion[] = useMemo(() => snapshot?.gameSet?.questions || [], [snapshot]);

  const answersByPlayerId: Record<string, BackendAnswer[]> = useMemo(() => {
    const map: Record<string, BackendAnswer[]> = {};
    if (!snapshot?.answers) return map;
    snapshot.answers.forEach((a) => {
      if (!map[a.playerId]) map[a.playerId] = [];
      map[a.playerId].push(a);
    });
    return map;
  }, [snapshot]);

  const RANK_COLORS = ['#F59E0B', '#94A3B8', '#CD7F32'];

  const handleBackHome = () => {
    clearRoom();
    navigation.replace('Game');
  };


  if (loading) {
    return (
      <LinearGradient colors={['#0F0C29', '#302B63', '#24243E']} style={styles.flex}>
        <SafeAreaView style={[styles.flex, styles.centerArea]}>
          <Text style={styles.loadingText}>กำลังเตรียมผลคะแนน...</Text>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  if (showLeaderboard) {
    return (
      <LinearGradient colors={['#0F0C29', '#302B63', '#24243E']} style={styles.flex}>
        <SafeAreaView style={styles.flex}>
          <View style={styles.inlineHeader}>
            <TouchableOpacity style={styles.backBtn} onPress={() => setShowLeaderboard(false)}>
              <Text style={styles.backIcon}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>คะแนนรวมทุกคน</Text>
            <View style={styles.backBtn} />
          </View>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {sortedPlayers.map((p, i) => {
              const isExpanded = expandedPlayerId === p.id;
              const rankColor = RANK_COLORS[i] ?? 'rgba(255,255,255,0.3)';
              const byQuestion: Record<string, BackendAnswer> = {};
              (answersByPlayerId[p.id] || []).forEach((a) => { byQuestion[a.questionId] = a; });
              return (
                <View key={p.id} style={styles.playerRow}>
                  <View style={[styles.rankStrip, { backgroundColor: rankColor }]}>
                    <Text style={styles.rankNum}>#{i + 1}</Text>
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    style={styles.playerInfo}
                    onPress={() => setExpandedPlayerId((prev) => (prev === p.id ? null : p.id))}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.playerName}>{p.name}</Text>
                      <Text style={styles.playerScore}>{p.score ?? 0} คะแนน</Text>
                    </View>
                    <Text style={styles.toggleIcon}>{isExpanded ? '▲' : '▼'}</Text>
                  </TouchableOpacity>
                  {isExpanded && (
                    <View style={styles.detailsBox}>
                      <View style={styles.detailHeader}>
                        <Text style={[styles.detailHeaderCell, { flex: 3 }]}>คำถาม</Text>
                        <Text style={[styles.detailHeaderCell, { width: 50, textAlign: 'center' }]}>ตอบ</Text>
                        <Text style={[styles.detailHeaderCell, { width: 50, textAlign: 'right' }]}>คะแนน</Text>
                      </View>
                      {questions.map((q, qi) => {
                        const ans = byQuestion[q.id];
                        const correct = ans?.isCorrect;
                        const label = typeof ans?.selectedIndex === 'number'
                          ? String.fromCharCode('A'.charCodeAt(0) + ans.selectedIndex)
                          : '-';
                        return (
                          <View key={q.id} style={[styles.detailDataRow, correct ? styles.detailCorrect : styles.detailWrong]}>
                            <Text style={[styles.detailCell, { flex: 3 }]} numberOfLines={2}>ข้อ {qi + 1}: {q.text}</Text>
                            <Text style={[styles.detailCell, { width: 50, textAlign: 'center' }]}>{label} {correct ? '✔' : '✘'}</Text>
                            <Text style={[styles.detailCell, { width: 50, textAlign: 'right', color: '#FBBF24' }]}>+{ans?.points || 0}</Text>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              );
            })}
            <TouchableOpacity onPress={handleBackHome} activeOpacity={0.85} style={styles.closeCta}>
              <LinearGradient colors={['#FBBF24', '#F59E0B', '#D97706']} style={styles.ctaInner}>
                <Text style={styles.ctaText}>🎮  ปิดห้องและกลับ</Text>
              </LinearGradient>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#0F0C29', '#302B63', '#24243E']} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <Confetti />
        <View style={styles.content}>
          <View>
            <Text style={styles.titleText}>🎉  สรุปผลการแข่งขัน</Text>
            {snapshot && (
              <View style={styles.podiumStage}>
                <PodiumBlock rank={2} name={sortedPlayers[1]?.name} score={sortedPlayers[1]?.score} delay={300} />
                <PodiumBlock rank={1} name={sortedPlayers[0]?.name} score={sortedPlayers[0]?.score} delay={0} />
                <PodiumBlock rank={3} name={sortedPlayers[2]?.name} score={sortedPlayers[2]?.score} delay={600} />
              </View>
            )}
          </View>
          <View>
            <TouchableOpacity onPress={() => setShowLeaderboard(true)} activeOpacity={0.85} style={styles.detailsBtn}>
              <Text style={styles.detailsBtnText}>📋  ดูคะแนนทุกคน</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleBackHome} activeOpacity={0.85} style={[styles.closeCta, { marginTop: 12 }]}>
              <LinearGradient colors={['#FBBF24', '#F59E0B', '#D97706']} style={styles.ctaInner}>
                <Text style={styles.ctaText}>🎮  ปิดห้องและกลับ</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centerArea: { alignItems: 'center', justifyContent: 'center' },
  loadingText: { fontSize: 16, color: 'rgba(255,255,255,0.7)' },
  inlineHeader: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  backIcon: { fontSize: 32, color: '#FFFFFF', lineHeight: 36, marginTop: -4 },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
  content: { flex: 1, paddingHorizontal: 24, paddingBottom: 28, paddingTop: 16, justifyContent: 'space-between' },
  titleText: {
    textAlign: 'center', fontSize: 24, fontWeight: '900', color: '#FFFFFF', marginBottom: 24,
    textShadowColor: 'rgba(251,191,36,0.5)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 8,
  },
  podiumStage: {
    flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 8, marginBottom: 28,
  },
  detailsBtn: {
    borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)',
    backgroundColor: 'rgba(255,255,255,0.1)', paddingVertical: 12, alignItems: 'center', marginBottom: 12,
  },
  detailsBtnText: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
  closeCta: { borderRadius: 14, overflow: 'hidden' },
  ctaInner: { paddingVertical: 15, alignItems: 'center' },
  ctaText: { fontSize: 16, fontWeight: '800', color: '#1A0A00' },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 40, paddingTop: 8 },
  playerRow: {
    borderRadius: 14, overflow: 'hidden', marginBottom: 10,
    backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
  },
  rankStrip: { paddingHorizontal: 16, paddingVertical: 4, alignItems: 'flex-start' },
  rankNum: { fontSize: 11, fontWeight: '800', color: 'rgba(0,0,0,0.45)' },
  playerInfo: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12,
  },
  playerName: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  playerScore: { fontSize: 13, color: 'rgba(255,255,255,0.6)', marginTop: 1 },
  toggleIcon: { fontSize: 12, color: 'rgba(255,255,255,0.4)' },
  detailsBox: {
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)',
    marginHorizontal: 12, paddingVertical: 10,
  },
  detailHeader: {
    flexDirection: 'row', paddingHorizontal: 4, marginBottom: 6,
  },
  detailHeaderCell: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.4)' },
  detailDataRow: {
    flexDirection: 'row', paddingHorizontal: 4, paddingVertical: 6,
    borderRadius: 6, marginBottom: 2, borderLeftWidth: 3,
  },
  detailCorrect: { borderLeftColor: '#10B981', backgroundColor: 'rgba(16,185,129,0.08)' },
  detailWrong: { borderLeftColor: '#F87171', backgroundColor: 'rgba(248,113,113,0.08)' },
  detailCell: { fontSize: 12, color: '#FFFFFF' },
});

export default HostResultsScreen;
