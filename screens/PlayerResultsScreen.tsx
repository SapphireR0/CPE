import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../App';
import PrimaryButton from '../components/PrimaryButton';
import { colors, colorsDark, radius, spacing, text as textTokens } from '../theme';
import { useRandomLab } from '../RandomLabContext';
import { useRoom } from '../RoomContext';
import { getRoom, type BackendRoom, type BackendAnswer } from '../api';
import type { GameQuestion } from '../GameSetsContext';

 type Props = NativeStackScreenProps<RootStackParamList, 'PlayerResults'>;

 type PodiumStep = 'third' | 'second' | 'first' | 'details';

// โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€
// Confetti
// โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€
const CONFETTI_COLORS = ['#F59E0B', '#6366F1', '#EC4899', '#10B981', '#3B82F6', '#F87171', '#A3E635'];

const ConfettiPiece: React.FC<{ index: number; screenWidth: number }> = ({ index, screenWidth }) => {
  const translateY = useRef(new Animated.Value(-20)).current;
  const opacity    = useRef(new Animated.Value(1)).current;
  const x = useMemo(() => Math.random() * screenWidth, [screenWidth]);
  const delay = useMemo(() => index * 80, [index]);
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
        position: 'absolute',
        left: x,
        top: 0,
        width: size,
        height: size,
        borderRadius: 2,
        backgroundColor: color,
        opacity,
        transform: [{ translateY }],
      }}
    />
  );
};

const Confetti: React.FC = () => {
  const pieces = useMemo(() => Array.from({ length: 22 }, (_, i) => i), []);
  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
      {pieces.map((i) => <ConfettiPiece key={i} index={i} screenWidth={380} />)}
    </View>
  );
};

// โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€
// 3-D Podium block
// โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€โ”€
const PODIUM_CFG = [
  { rank: 2, label: '2nd', height: 130, color: '#94A3B8', crown: '' },
  { rank: 1, label: '1st', height: 180, color: '#F59E0B', crown: '๐‘‘' },
  { rank: 3, label: '3rd', height: 100, color: '#CD7F32', crown: '' },
];

interface PodiumBlockProps {
  rank: number;
  name?: string;
  score?: number;
  delay: number;
}

const PodiumBlock: React.FC<PodiumBlockProps> = ({ rank, name, score, delay }) => {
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
const PlayerResultsScreen: React.FC<Props> = ({ navigation }) => {
  const { themeMode } = useRandomLab();
  const isDark = themeMode === 'dark';
  const { state } = useRoom();
  const { room, selfPlayer } = state;

  const [snapshot, setSnapshot] = useState<BackendRoom | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDetails, setShowDetails] = useState(false);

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

  const answersForSelf: BackendAnswer[] = useMemo(() => {
    if (!snapshot || !selfPlayer || !snapshot.answers) return [];
    return snapshot.answers.filter((a) => a.playerId === selfPlayer.id);
  }, [snapshot, selfPlayer]);

  const answersByQuestionId = useMemo(() => {
    const map: Record<string, BackendAnswer | undefined> = {};
    answersForSelf.forEach((a) => { map[a.questionId] = a; });
    return map;
  }, [answersForSelf]);

  const myScore = useMemo(
    () => sortedPlayers.find((p) => p.id === selfPlayer?.id)?.score || 0,
    [sortedPlayers, selfPlayer],
  );

  const handleBackHome = () => navigation.replace('Game');

  if (loading) {
    return (
      <LinearGradient colors={['#0F0C29', '#302B63', '#24243E']} style={styles.flex}>
        <SafeAreaView style={[styles.flex, styles.centerArea]}>
          <Text style={styles.loadingText}>กำลังเตรียมผลคะแนน...</Text>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  if (showDetails) {
    return (
      <LinearGradient colors={['#0F0C29', '#302B63', '#24243E']} style={styles.flex}>
        <SafeAreaView style={styles.flex}>
          <View style={styles.inlineHeader}>
            <TouchableOpacity style={styles.backBtn} onPress={() => setShowDetails(false)}>
              <Text style={styles.backIcon}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>คะแนนของฉัน</Text>
            <View style={styles.backBtn} />
          </View>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <View style={styles.myScoreCard}>
              <Text style={styles.myScoreLabel}>คะแนนรวม</Text>
              <Text style={styles.myScoreValue}>{myScore}</Text>
              <Text style={styles.myScoreUnit}>คะแนน</Text>
            </View>
            {questions.map((q, index) => {
              const answer = answersByQuestionId[q.id];
              const isCorrect = answer?.isCorrect;
              const label = typeof answer?.selectedIndex === 'number'
                ? String.fromCharCode('A'.charCodeAt(0) + answer.selectedIndex)
                : '-';
              return (
                <View key={q.id} style={[styles.detailRow, isCorrect ? styles.detailRowCorrect : styles.detailRowWrong]}>
                  <Text style={styles.detailNum}>{index + 1}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.detailQ} numberOfLines={2}>{q.text}</Text>
                    <Text style={styles.detailAns}>ตอบ: {label}  ·  {isCorrect ? '✅ ถูก' : '❌ ผิด'}  ·  +{answer?.points || 0}p</Text>
                  </View>
                </View>
              );
            })}
            <PrimaryButton label="กลับหน้า Game" onPress={handleBackHome} style={{ marginTop: 24 }} />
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
          <Text style={styles.titleText}>🎉  ผลการแข่งขัน</Text>

          {/* 3D Podium */}
          {snapshot && (
            <View style={styles.podiumStage}>
              <PodiumBlock rank={2} name={sortedPlayers[1]?.name} score={sortedPlayers[1]?.score} delay={300} />
              <PodiumBlock rank={1} name={sortedPlayers[0]?.name} score={sortedPlayers[0]?.score} delay={0} />
              <PodiumBlock rank={3} name={sortedPlayers[2]?.name} score={sortedPlayers[2]?.score} delay={600} />
            </View>
          )}

          {/* My result card */}
          {selfPlayer && (
            <View style={styles.myCard}>
              <Text style={styles.myCardLabel}>ผลของคุณ ({selfPlayer.name})</Text>
              <Text style={styles.myCardScore}>{myScore} <Text style={styles.myCardUnit}>คะแนน</Text></Text>
              <Text style={styles.myCardRank}>
                อันดับที่ {sortedPlayers.findIndex((p) => p.id === selfPlayer.id) + 1 || '-'} / {sortedPlayers.length}
              </Text>
            </View>
          )}

          <View style={styles.bottomActions}>
            <TouchableOpacity onPress={() => setShowDetails(true)} activeOpacity={0.85} style={styles.detailsBtn}>
              <Text style={styles.detailsBtnText}>📋  ดูคะแนนรายข้อ</Text>
            </TouchableOpacity>
            <PrimaryButton label="กลับหน้า Game" onPress={handleBackHome} style={{ marginTop: 12 }} />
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  backIcon: { fontSize: 32, color: '#FFFFFF', lineHeight: 36, marginTop: -4 },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingBottom: 28,
    paddingTop: 16,
  },
  titleText: {
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 24,
    textShadowColor: 'rgba(251,191,36,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  podiumStage: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 28,
  },
  myCard: {
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 20,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  myCardLabel: { fontSize: 13, color: 'rgba(255,255,255,0.6)', marginBottom: 4 },
  myCardScore: { fontSize: 40, fontWeight: '900', color: '#FBBF24' },
  myCardUnit: { fontSize: 18, fontWeight: '600', color: 'rgba(255,255,255,0.7)' },
  myCardRank: { fontSize: 13, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  detailsBtn: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 12,
    alignItems: 'center',
  },
  detailsBtnText: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
  bottomActions: {
    paddingTop: 8,
  },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 40 },
  myScoreCard: {
    alignItems: 'center',
    marginVertical: 24,
    borderRadius: 20,
    backgroundColor: 'rgba(251,191,36,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.4)',
    paddingVertical: 20,
  },
  myScoreLabel: { fontSize: 13, color: 'rgba(255,255,255,0.6)', marginBottom: 4 },
  myScoreValue: { fontSize: 52, fontWeight: '900', color: '#FBBF24' },
  myScoreUnit: { fontSize: 16, color: 'rgba(255,255,255,0.6)' },
  detailRow: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderLeftWidth: 4,
    marginBottom: 8,
    backgroundColor: 'rgba(255,255,255,0.07)',
    gap: 12,
    alignItems: 'flex-start',
  },
  detailRowCorrect: { borderLeftColor: '#10B981' },
  detailRowWrong: { borderLeftColor: '#F87171' },
  detailNum: { fontSize: 11, color: 'rgba(255,255,255,0.5)', marginTop: 2, width: 36 },
  detailQ: { fontSize: 14, fontWeight: '600', color: '#FFFFFF', marginBottom: 4 },
  detailAns: { fontSize: 12, color: 'rgba(255,255,255,0.6)' },
});

export default PlayerResultsScreen;
