import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator,
  Modal, TextInput, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../App';
import PrimaryButton from '../components/PrimaryButton';
import { colors, colorsDark, radius, spacing, text as textTokens } from '../theme';
import { useRandomLab } from '../RandomLabContext';
import { useRoom } from '../RoomContext';
import { getRoom, submitAnswer, endRoom, nextQuestion, spendPoints, earnPoints, addTimerPenalty, markMgDone, type BackendRoom } from '../api';
import type { GameQuestion } from '../GameSetsContext';
import MiniGamePhase from '../components/MiniGamePhase';

const OPTION_COLORS = ['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B'];

type Props = NativeStackScreenProps<RootStackParamList, 'PlayerQuestion'>;

type LocalPhase = 'reading' | 'answer' | 'waiting' | 'mg-select' | 'mg-play' | 'mg-result';

const READING_SECONDS = 5;
const WAITING_SECONDS = 5;
const MG_SELECT_SECONDS = 10;
const MG_RESULT_SECONDS = 4;
const MG_PLAY_MAX_SECONDS = 30; // safety timeout

const PlayerQuestionScreen: React.FC<Props> = ({ navigation }) => {
  const { themeMode } = useRandomLab();
  const isDark = themeMode === 'dark';
  const { state } = useRoom();
  const { room, selfPlayer, role } = state;

  const [snapshot, setSnapshot] = useState<BackendRoom | null>(null);
  const [loading, setLoading] = useState(true);
  const [phase, setPhase] = useState<LocalPhase>('reading');
  const [timer, setTimer] = useState<number>(READING_SECONDS);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [shortAnswer, setShortAnswer] = useState('');
  const [showShop, setShowShop] = useState(false);
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const isHostViewer = role === 'host';

  // ─── Per-question result + mini-game state ─────────────────────
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null);
  const [lastEarnedPoints, setLastEarnedPoints] = useState(0);
  const [doubleScore, setDoubleScore] = useState(false);
  const [doubleMiniGame, setDoubleMiniGame] = useState(false);

  // ─── Per-question bonus-shop power-up state ───────────────────
  const [hintActive, setHintActive]         = useState(false);
  const [revealActive, setRevealActive]     = useState(false);
  const [eliminatedIndex, setEliminatedIndex] = useState<number | null>(null);

  // ─── Question index (synced from backend) ────────────────────
  const [localQuestionIndex, setLocalQuestionIndex] = useState(0);
  const localQuestionIndexRef = useRef(0);
  const advancingRef = useRef(false); // guard against duplicate nextQuestion calls

  // Keep ref in sync for use inside async closures
  useEffect(() => {
    localQuestionIndexRef.current = localQuestionIndex;
  }, [localQuestionIndex]);

  // ─── Helper: reset per-question state ────────────────────────
  const resetQuestion = (newIndex: number) => {
    setLocalQuestionIndex(newIndex);
    setPhase('reading');
    setTimer(READING_SECONDS);
    setSelectedIndex(null);
    setShortAnswer('');
    setHasSubmitted(false);
    setSubmittingAnswer(false);
    setHintActive(false);
    setRevealActive(false);
    setEliminatedIndex(null);
    setLastCorrect(null);
    setLastEarnedPoints(0);
    setDoubleScore(false);
    setDoubleMiniGame(false);
  };

  // ─── Initial load ─────────────────────────────────────────────
  useEffect(() => {
    if (!room?.code) { setLoading(false); return undefined; }
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      try {
        const latest = await getRoom(room.code);
        if (cancelled) return;
        setSnapshot(latest);
        const idx = latest.currentQuestionIndex ?? 0;
        setLocalQuestionIndex(idx);
        localQuestionIndexRef.current = idx;
      } catch { /* silent */ }
      finally { if (!cancelled) setLoading(false); }
    };
    run();
    return () => { cancelled = true; };
  }, [room]);

  // ─── Polling: detect question advance or room ended ──────────
  useEffect(() => {
    if (!room?.code || isHostViewer) return undefined;
    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout>;

    const tick = async () => {
      if (cancelled) return;
      try {
        const latest = await getRoom(room.code!);
        if (cancelled) return;
        setSnapshot(latest);

        if (latest.status === 'ended') {
          navigation.replace('PlayerResults');
          return;
        }

        const serverIdx = latest.currentQuestionIndex ?? 0;
        if (serverIdx > localQuestionIndexRef.current) {
          resetQuestion(serverIdx);
        }
      } catch { /* silent */ }
      finally { if (!cancelled) { timeoutId = setTimeout(tick, 2500); } }
    };

    timeoutId = setTimeout(tick, 2500);
    return () => { cancelled = true; clearTimeout(timeoutId); };
  }, [room, isHostViewer, navigation]);

  // ─── Host polling: keep snapshot fresh + detect all players mg-done ─
  useEffect(() => {
    if (!room?.code || !isHostViewer) return undefined;
    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout>;

    const tick = async () => {
      if (cancelled) return;
      try {
        const latest = await getRoom(room.code!);
        if (cancelled) return;
        setSnapshot(latest);
        // Auto-advance when all players finished mini-game
        const curIdx = localQuestionIndexRef.current;
        const totalPlayers = latest.players.length;
        if (totalPlayers > 0 && Array.isArray(latest.mgDone)) {
          const doneCount = latest.mgDone.filter((k: string) => k.endsWith(`-${curIdx}`)).length;
          if (doneCount >= totalPlayers) {
            handleAutoAdvance();
            return;
          }
        }
      } catch { /* silent */ }
      finally { if (!cancelled) { timeoutId = setTimeout(tick, 2000); } }
    };

    timeoutId = setTimeout(tick, 2000);
    return () => { cancelled = true; clearTimeout(timeoutId); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room, isHostViewer]);

  // ─── Phase timer ──────────────────────────────────────────────
  useEffect(() => {
    if (loading) return undefined;

    const answerSeconds = Math.max(
      5,
      (snapshot?.timePerQuestion ?? 20) - (snapshot?.timerPenalty ?? 0),
    );

    const duration =
      phase === 'reading'   ? READING_SECONDS    :
      phase === 'answer'    ? answerSeconds       :
      phase === 'waiting'   ? WAITING_SECONDS     :
      phase === 'mg-select' ? MG_SELECT_SECONDS   :
      phase === 'mg-play'   ? MG_PLAY_MAX_SECONDS :
      MG_RESULT_SECONDS;

    setTimer(duration);

    const intervalId = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          if (phase === 'reading') {
            setPhase('answer');
          } else if (phase === 'answer') {
            setPhase('waiting');
          } else if (phase === 'waiting') {
            setPhase('mg-select');
          } else if (phase === 'mg-select') {
            setPhase('mg-play');
          } else if (phase === 'mg-play') {
            // safety: if onEarned never fired, move on with 0 points
            handleMgEarned(0);
          } else if (phase === 'mg-result' && isHostViewer) {
            handleAutoAdvance();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(intervalId);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, loading]);

  const questions: GameQuestion[] = useMemo(() => {
    if (!snapshot?.gameSet) return [];
    return snapshot.gameSet.questions || [];
  }, [snapshot]);

  const currentQuestion: GameQuestion | undefined = questions[localQuestionIndex];

  // quiz score — from answering questions correctly
  const currentScore: number = useMemo(() => {
    if (!snapshot || !selfPlayer) return 0;
    const me = snapshot.players.find((p) => p.id === selfPlayer.id);
    return typeof me?.score === 'number' ? me.score : 0;
  }, [snapshot, selfPlayer]);

  // RP — earned from mini-games, spent in bonus shop
  const currentRp: number = useMemo(() => {
    if (!snapshot || !selfPlayer) return 0;
    const me = snapshot.players.find((p) => p.id === selfPlayer.id);
    return typeof me?.rp === 'number' ? me.rp : 0;
  }, [snapshot, selfPlayer]);

  // ─── Hint: pick 2 wrong indices to dim ───────────────────────
  const hintDimmed = useMemo<number[]>(() => {
    if (!hintActive || !currentQuestion?.options) return [];
    const correctIdx = currentQuestion.correctOptionIndex ?? -1;
    const wrongIdxs = currentQuestion.options
      .map((_, i) => i)
      .filter((i) => i !== correctIdx);
    // pick 2 wrong to dim (shuffle first 2)
    for (let i = wrongIdxs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [wrongIdxs[i], wrongIdxs[j]] = [wrongIdxs[j], wrongIdxs[i]];
    }
    return wrongIdxs.slice(0, 2);
    // only compute once when hintActive is set
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hintActive]);

  const handleAutoAdvance = async () => {
    if (!room?.code || advancingRef.current) return;
    advancingRef.current = true;
    const curIdx = localQuestionIndexRef.current;
    try {
      const updated = await nextQuestion(room.code, curIdx);
      setSnapshot(updated);
      if (updated.status === 'ended') {
        navigation.replace('HostResults');
      } else {
        resetQuestion(updated.currentQuestionIndex ?? curIdx + 1);
      }
    } catch { /* silent */ }
    finally { advancingRef.current = false; }
  };

  // Called by MiniGamePhase when the mini-game animation completes
  const handleMgEarned = async (rawPoints: number) => {
    if (!room?.code || !selfPlayer) {
      setPhase('mg-result');
      return;
    }
    if (rawPoints > 0) {
      try {
        const updated = await earnPoints({ code: room.code, playerId: selfPlayer.id, amount: rawPoints });
        setSnapshot(updated);
      } catch { /* silent */ }
    }
    // Mark this player as done with mini-game so host can detect all-done
    markMgDone(room.code, selfPlayer.id, localQuestionIndexRef.current).catch(() => {});
    setLastEarnedPoints(rawPoints);
    setPhase('mg-result');
  };

  const handleBack = () => navigation.replace('PlayerRoom');

  const handleEndGameAsHost = async () => {
    if (!room?.code || !isHostViewer) return;
    try {
      const ended = await endRoom(room.code);
      setSnapshot(ended);
      navigation.replace('HostResults');
    } catch { /* silent */ }
  };

  const handleSelectOption = (index: number) => {
    if (phase !== 'answer' || submittingAnswer || hasSubmitted) return;
    if (!room?.code || !selfPlayer || !currentQuestion) return;

    setSelectedIndex(index);
    setHasSubmitted(true);
    setSubmittingAnswer(true);

    const answerSeconds = Math.max(5, (snapshot?.timePerQuestion ?? 20) - (snapshot?.timerPenalty ?? 0));

    const isCorrect =
      currentQuestion.answerType === 'mcq'
        ? index === (currentQuestion.correctOptionIndex ?? -1)
        : currentQuestion.answerType === 'tf'
        ? (currentQuestion.correctBoolean === true ? index === 0 : index === 1)
        : false;

    // Time-based score: max 1000p, min 100p on correct; 0 on wrong
    let earned = isCorrect ? Math.max(100, Math.round(1000 * (timer / answerSeconds))) : 0;
    if (doubleScore && earned > 0) earned = earned * 2;

    setLastCorrect(isCorrect);
    setLastEarnedPoints(earned);

    submitAnswer({
      code: room.code,
      playerId: selfPlayer.id,
      questionId: currentQuestion.id,
      selectedIndex: index,
      points: earned,
    })
      .then((updated) => setSnapshot(updated))
      .catch(() => { /* silent */ })
      .finally(() => setSubmittingAnswer(false));
  };

  const handleSubmitShort = () => {
    if (phase !== 'answer' || hasSubmitted || !shortAnswer.trim()) return;
    if (!room?.code || !selfPlayer || !currentQuestion) return;
    setHasSubmitted(true);
    setSubmittingAnswer(true);
    submitAnswer({
      code: room.code,
      playerId: selfPlayer.id,
      questionId: currentQuestion.id,
      selectedIndex: null,
      points: 0, // short answers graded by host manually
    })
      .then((updated) => setSnapshot(updated))
      .catch(() => { /* silent */ })
      .finally(() => setSubmittingAnswer(false));
  };

  // ─── Bonus shop purchases ────────────────────────────────────
  type ShopItem = 'hint' | 'eliminate' | 'reveal' | 'extraTime' | 'doubleScore' | 'doubleMiniGame' | 'timePenalty';

  const SHOP_COSTS: Record<ShopItem, number> = {
    hint: 30,
    eliminate: 80,
    reveal: 100,
    extraTime: 20,
    doubleScore: 100,
    doubleMiniGame: 80,
    timePenalty: 60,
  };

  const handleBuyItem = async (item: ShopItem) => {
    if (!room?.code || !selfPlayer) return;
    const cost = SHOP_COSTS[item];
    if (currentRp < cost) {
      Alert.alert('RP ไม่พอ', `ต้องการ ${cost} RP แต่มี ${currentRp} RP`);
      return;
    }
    try {
      const updated = await spendPoints({ code: room.code, playerId: selfPlayer.id, amount: cost });
      setSnapshot(updated);

      switch (item) {
        case 'hint': {
          setHintActive(true);
          const hintText = currentQuestion?.hint?.trim() || 'โฮสต์ไม่ได้กำหนดคำใบ้';
          Alert.alert('💡 คำใบ้', hintText);
          break;
        }
        case 'eliminate': {
          const correctIdx = currentQuestion?.correctOptionIndex ?? -1;
          const candidates = (currentQuestion?.options ?? [])
            .map((_, i) => i)
            .filter((i) => i !== correctIdx && i !== eliminatedIndex);
          if (candidates.length > 0) {
            setEliminatedIndex(candidates[Math.floor(Math.random() * candidates.length)]);
          }
          break;
        }
        case 'reveal':
          setRevealActive(true);
          break;
        case 'extraTime':
          setTimer((prev) => prev + 10);
          break;
        case 'doubleScore':
          setDoubleScore(true);
          break;
        case 'doubleMiniGame':
          setDoubleMiniGame(true);
          break;
        case 'timePenalty':
          if (room?.code) {
            addTimerPenalty(room.code, localQuestionIndex).catch(() => {/* silent */});
          }
          break;
      }
      setShowShop(false);
    } catch { /* silent */ }
  };

  // ─── Render helpers ───────────────────────────────────────────
  const renderOptions = () => {
    if (!currentQuestion) return null;
    const { answerType, options, correctOptionIndex, correctBoolean } = currentQuestion;

    if (answerType === 'short') {
      return (
        <View style={styles.shortAnswerArea}>
          <TextInput
            style={[styles.shortInput, isDark && { color: colorsDark.textMain, borderColor: colorsDark.borderSoft }]}
            placeholder="พิมพ์คำตอบ..."
            placeholderTextColor={isDark ? colorsDark.textSubtle : colors.textSubtle}
            value={shortAnswer}
            onChangeText={setShortAnswer}
            editable={!hasSubmitted}
            returnKeyType="done"
            onSubmitEditing={handleSubmitShort}
          />
          <PrimaryButton
            label={hasSubmitted ? 'ส่งแล้ว ✓' : 'ส่งคำตอบ'}
            onPress={handleSubmitShort}
            style={{ marginTop: spacing.md }}
          />
        </View>
      );
    }

    if (answerType === 'tf') {
      const tfOptions = ['✓ ถูก', '✗ ผิด'];
      const correctTFIndex = correctBoolean === true ? 0 : 1;
      return (
        <View style={styles.tfRow}>
          {tfOptions.map((label, idx) => {
            const isSelected = selectedIndex === idx;
            const showCorrect = revealActive && idx === correctTFIndex;
            const isDisabled = hasSubmitted;
            return (
              <TouchableOpacity
                key={idx}
                style={[
                  styles.tfButton,
                  isSelected && styles.optionRowSelected,
                  showCorrect && styles.optionRowCorrect,
                  isDisabled && !isSelected && { opacity: 0.5 },
                ]}
                activeOpacity={0.8}
                onPress={() => handleSelectOption(idx)}
                disabled={isDisabled}
              >
                <Text style={[styles.tfButtonText, isDark && { color: colorsDark.textMain }]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      );
    }

    // MCQ
    return (
      <>
        {(options ?? []).map((opt, idx) => {
          if (idx === eliminatedIndex) return null;
          const label = String.fromCharCode('A'.charCodeAt(0) + idx);
          const accentColor = OPTION_COLORS[idx % OPTION_COLORS.length];
          const isSelected = selectedIndex === idx;
          const isDimmed = hintDimmed.includes(idx);
          const showCorrect = revealActive && idx === correctOptionIndex;
          const isDisabled = hasSubmitted;
          return (
            <TouchableOpacity
              key={idx}
              style={[
                styles.optionRow,
                { borderLeftColor: accentColor },
                isSelected && [styles.optionRowSelected, { borderLeftColor: accentColor, backgroundColor: accentColor + '33' }],
                showCorrect && styles.optionRowCorrect,
                (isDimmed || isDisabled) && !isSelected && { opacity: isDimmed ? 0.3 : 0.55 },
              ]}
              activeOpacity={0.8}
              onPress={() => handleSelectOption(idx)}
              disabled={isDisabled}
            >
              <Text style={[styles.optionLabel, { color: accentColor }]}>{label}</Text>
              <Text style={[styles.optionText, isDark && { color: colorsDark.textMain }]}>{opt}</Text>
            </TouchableOpacity>
          );
        })}
      </>
    );
  };

  // ─── Main render ──────────────────────────────────────────────
  const bgColors: [string, string, string] = isDark
    ? ['#020617', '#1E1B4B', '#2D1B69']
    : ['#1E40AF', '#7C3AED', '#C026D3'];

  return (
    <LinearGradient colors={bgColors} style={styles.flex}>
    <SafeAreaView style={styles.flex}>
      {/* Inline header */}
      <View style={styles.inlineHeader}>
        <TouchableOpacity style={styles.inlineBackBtn} onPress={handleBack}>
          <Text style={styles.inlineBackIcon}>‹</Text>
        </TouchableOpacity>
        {/* Counter pill */}
        {currentQuestion && (
          <View style={styles.counterPill}>
            <Text style={styles.counterPillText}>
              {localQuestionIndex + 1} / {questions.length}
            </Text>
          </View>
        )}
        {/* Phase badge */}
        <View style={[
          styles.phasePill,
          phase === 'reading'   && { backgroundColor: 'rgba(99,102,241,0.7)' },
          phase === 'answer'    && { backgroundColor: 'rgba(234,179,8,0.8)' },
          phase === 'waiting'   && { backgroundColor: 'rgba(16,185,129,0.7)' },
          phase === 'mg-select' && { backgroundColor: 'rgba(168,85,247,0.8)' },
          phase === 'mg-play'   && { backgroundColor: 'rgba(251,146,60,0.8)' },
          phase === 'mg-result' && { backgroundColor: 'rgba(245,158,11,0.8)' },
        ]}>
          <Text style={styles.phasePillText}>
            {phase === 'reading'   ? 'อ่านคำถาม'  :
             phase === 'answer'    ? 'ตอบเลย!'    :
             phase === 'waiting'   ? 'ผลคะแนน'   :
             phase === 'mg-select' ? 'เลือกมินิเกม' :
             phase === 'mg-play'   ? 'เล่นมินิเกม' :
             'ผลมินิเกม'}
          </Text>
        </View>
        {/* Score pill (quiz points) + RP pill */}
        {!isHostViewer && selfPlayer && (
          <>
            <View style={styles.scorePill}>
              <Text style={styles.scorePillText}>⭐ {currentScore}p</Text>
            </View>
            <View style={styles.rpPill}>
              <Text style={styles.rpPillText}>💎 {currentRp} RP</Text>
            </View>
          </>
        )}
      </View>

      <View style={styles.content}>
        {loading ? (
          <View style={styles.centerArea}>
            <ActivityIndicator color="#FFFFFF" />
            <Text style={styles.helperWhite}>กำลังโหลดคำถาม...</Text>
          </View>
        ) : !currentQuestion ? (
          <View style={styles.centerArea}>
            <Text style={styles.helperWhite}>ไม่พบคำถามจาก Host</Text>
            <PrimaryButton label="กลับไปหน้ารอ" onPress={handleBack} style={{ marginTop: spacing.lg }} />
          </View>
        ) : (
          <>
            <View style={styles.questionCard}>
              {/* Reading phase */}
              {phase === 'reading' && (
                <>
                  <Text style={styles.bigQuestion}>{currentQuestion.text}</Text>
                  <Text style={styles.helperWhite}>เตรียมตัว... {timer} วิ</Text>
                </>
              )}

              {/* Answer phase */}
              {phase === 'answer' && (
                <View style={styles.answerArea}>
                  <Text style={styles.questionTextDisplay}>{currentQuestion.text}</Text>
                  <View style={styles.timerRow}>
                    <Text style={[styles.timerText, timer <= 5 && { color: '#F87171' }]}>{timer}</Text>
                    <Text style={styles.timerUnit}>วิ</Text>
                  </View>
                  {renderOptions()}
                  {currentQuestion.answerType !== 'short' && !isHostViewer && (
                    <TouchableOpacity style={styles.shopButtonArea} activeOpacity={0.8} onPress={() => setShowShop(true)}>
                      <Text style={styles.shopButtonText}>🛒 ร้านค้าโบนัส ({currentRp} RP)</Text>
                    </TouchableOpacity>
                  )}
                  {isHostViewer && (
                    <TouchableOpacity
                      style={styles.skipQuestionBtn}
                      activeOpacity={0.8}
                      onPress={handleAutoAdvance}
                    >
                      <Text style={styles.skipQuestionBtnText}>⏭ จบคำถามนี้</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}

              {/* Waiting phase — Kahoot-style result card */}
              {phase === 'waiting' && (
                <View style={styles.centerArea}>
                  {isHostViewer ? (
                    <>
                      <Text style={styles.waitingEmoji}>⏳</Text>
                      <Text style={styles.bigQuestion}>รอผลคะแนน...</Text>
                      <Text style={styles.helperWhite}>มินิเกมเริ่มใน {timer} วิ</Text>
                    </>
                  ) : (
                    <View style={styles.kahoResultCard}>
                      <Text style={styles.kahoEmoji}>
                        {lastCorrect === null ? '⏱' : lastCorrect ? '✅' : '❌'}
                      </Text>
                      <Text style={styles.kahoStatus}>
                        {lastCorrect === null
                          ? 'หมดเวลา'
                          : lastCorrect
                          ? 'ถูกต้อง!'
                          : 'ผิด'}
                      </Text>
                      {lastEarnedPoints > 0 && (
                        <Text style={styles.kahoPoints}>+{lastEarnedPoints} RP</Text>
                      )}
                      {doubleScore && lastEarnedPoints > 0 && (
                        <Text style={styles.kahoDoubleNote}>(คะแนน ×2 ดับเบิ้ลแล้ว)</Text>
                      )}
                      <Text style={styles.kahoTotal}>⭐ คะแนนตอบ: {currentScore}p</Text>
                      <Text style={styles.kahoTotal}>💎 RP รวม: {currentRp} RP</Text>
                      <Text style={styles.kahoSub}>มินิเกมเริ่มใน {timer} วิ</Text>
                    </View>
                  )}
                </View>
              )}
              {/* Mini-game phases */}
              {(phase === 'mg-select' || phase === 'mg-play' || phase === 'mg-result') && (
                <MiniGamePhase
                  phase={phase as 'mg-select' | 'mg-play' | 'mg-result'}
                  timer={timer}
                  isHostViewer={isHostViewer}
                  doubleMiniGame={doubleMiniGame}
                  currentScore={currentRp}
                  onEarned={handleMgEarned}
                />
              )}
            </View>

            {selfPlayer && !isHostViewer && (
              <Text style={styles.footerName}>คุณกำลังเล่นในชื่อ {selfPlayer.name}</Text>
            )}
            {isHostViewer && phase === 'mg-result' && (
              <View style={{ marginTop: spacing.lg }}>
                <PrimaryButton label="จบเกมทันที" onPress={handleEndGameAsHost} />
              </View>
            )}
          </>
        )}
      </View>

      <BonusShopModal
        visible={showShop}
        onClose={() => setShowShop(false)}
        isDark={isDark}
        currentScore={currentRp}
        hintActive={hintActive}
        revealActive={revealActive}
        eliminateActive={eliminatedIndex !== null}
        doubleScoreActive={doubleScore}
        doubleMiniGameActive={doubleMiniGame}
        onBuy={handleBuyItem}
      />
    </SafeAreaView>
    </LinearGradient>
  );
};

type ShopItemKey = 'hint' | 'eliminate' | 'reveal' | 'extraTime' | 'doubleScore' | 'doubleMiniGame' | 'timePenalty';

interface BonusShopModalProps {
  visible: boolean;
  onClose: () => void;
  isDark: boolean;
  currentScore: number; // this is RP in the shop context
  hintActive: boolean;
  revealActive: boolean;
  eliminateActive: boolean;
  doubleScoreActive: boolean;
  doubleMiniGameActive: boolean;
  onBuy: (item: ShopItemKey) => void;
}

const BonusShopModal: React.FC<BonusShopModalProps> = ({
  visible, onClose, isDark, currentScore,
  hintActive, revealActive, eliminateActive,
  doubleScoreActive, doubleMiniGameActive, onBuy,
}) => {
  const textMain   = isDark ? colorsDark.textMain   : colors.textMain;
  const textSubtle = isDark ? colorsDark.textSubtle : colors.textSubtle;

  const items: { key: ShopItemKey; label: string; desc: string; cost: number; active: boolean }[] = [
    { key: 'hint',          label: '💡 ใบ้',              desc: 'popup คำใบ้จาก host',              cost: 30,  active: hintActive },
    { key: 'extraTime',     label: '⏱ +10 วิ',           desc: 'ต่อเวลาตอบ +10 วินาที',            cost: 20,  active: false },
    { key: 'eliminate',     label: '✂️ ตัด 1 ช้อย',      desc: 'ซ่อนตัวเลือกผิด 1 ข้อ',           cost: 80,  active: eliminateActive },
    { key: 'doubleMiniGame',label: '💥 ดับเบิ้ลมินิเกม', desc: 'แต้มมินิเกมถัดไป ×2',              cost: 80,  active: doubleMiniGameActive },
    { key: 'timePenalty',   label: '⚡ ลดเวลาคู่แข่ง',   desc: 'คู่แข่งทุกคน -10 วิข้อนี้',       cost: 60,  active: false },
    { key: 'doubleScore',   label: '🔁 ดับเบิ้ลแต้ม',    desc: 'คะแนนตอบถูกรอบนี้ ×2',            cost: 100, active: doubleScoreActive },
    { key: 'reveal',        label: '🔍 เฉลย',             desc: 'ไฮไลท์ตัวเลือกที่ถูกต้อง',        cost: 100, active: revealActive },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalBackdrop}>
        <View style={[styles.modalContent, isDark && { backgroundColor: colorsDark.surface }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: textMain }]}>🛒 ร้านค้าโบนัส</Text>
            <Text style={[styles.modalScore, { color: textSubtle }]}>RP ของคุณ: {currentScore} RP</Text>
          </View>

          {items.map((item) => {
            const canAfford = currentScore >= item.cost;
            const disabled = item.active || !canAfford;
            return (
              <View key={item.key} style={styles.shopItemRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.shopItemLabel, { color: textMain }]}>{item.label}</Text>
                  <Text style={[styles.shopItemDesc, { color: textSubtle }]}>{item.desc}</Text>
                </View>
                <TouchableOpacity
                  style={[
                    styles.shopBuyBtn,
                    disabled && styles.shopBuyBtnDisabled,
                    item.active && styles.shopBuyBtnUsed,
                  ]}
                  onPress={() => !disabled && onBuy(item.key)}
                  activeOpacity={0.8}
                  disabled={disabled}
                >
                  <Text style={[styles.shopBuyBtnText, item.active && { color: colors.textSubtle }]}>
                    {item.active ? 'ใช้แล้ว' : `${item.cost} RP`}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}

          <TouchableOpacity style={styles.shopCloseBtn} onPress={onClose} activeOpacity={0.8}>
            <Text style={styles.shopCloseBtnText}>ปิดร้าน</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  // Inline header
  inlineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  inlineBackBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  inlineBackIcon: { fontSize: 30, color: '#FFFFFF', lineHeight: 34, marginTop: -3 },
  counterPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  counterPillText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  phasePill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  phasePillText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  scorePill: {
    marginLeft: 'auto' as any,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    backgroundColor: 'rgba(251,191,36,0.85)',
  },
  scorePillText: { fontSize: 12, fontWeight: '800', color: '#1C1917' },
  rpPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    backgroundColor: 'rgba(167,139,250,0.85)',
  },
  rpPillText: { fontSize: 12, fontWeight: '800', color: '#1C1917' },

  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  centerArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  helperWhite: {
    marginTop: spacing.sm,
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
  },
  questionCard: {
    marginTop: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    flex: 1,
  },
  bigQuestion: {
    marginTop: spacing.md,
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  waitingEmoji: {
    fontSize: 56,
    marginBottom: 12,
  },
  // Kahoot waiting card
  kahoResultCard: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 20,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    width: '100%',
  },
  kahoEmoji: {
    fontSize: 64,
    marginBottom: 8,
  },
  kahoStatus: {
    fontSize: 26,
    fontWeight: '800',
    color: '#F1F5F9',
    marginBottom: 8,
  },
  kahoPoints: {
    fontSize: 40,
    fontWeight: '900',
    color: '#FBBF24',
    textShadowColor: 'rgba(245,158,11,0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
    marginBottom: 4,
  },
  kahoDoubleNote: {
    fontSize: 14,
    color: '#C4B5FD',
    marginBottom: 8,
  },
  kahoTotal: {
    fontSize: 16,
    fontWeight: '600',
    color: '#CBD5E1',
    marginBottom: 12,
  },
  kahoSub: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.5)',
  },
  questionTextDisplay: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: spacing.sm,
  },
  answerArea: {
    marginTop: spacing.sm,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  timerText: {
    fontSize: 48,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 52,
  },
  timerUnit: {
    fontSize: 18,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.6)',
    marginBottom: 6,
    marginLeft: 4,
  },

  // MCQ options
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderLeftWidth: 4,
    borderColor: 'rgba(255,255,255,0.2)',
    marginBottom: spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  optionRowSelected: {
    borderColor: 'transparent',
  },
  optionRowCorrect: {
    backgroundColor: 'rgba(16,185,129,0.25)',
    borderColor: '#10B981',
    borderLeftColor: '#10B981',
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '800',
    marginRight: spacing.md,
    width: 24,
  },
  optionText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#FFFFFF',
    flexShrink: 1,
  },

  // T/F
  tfRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  tfButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  tfButtonText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // Short answer
  shortAnswerArea: {
    marginTop: spacing.sm,
  },
  shortInput: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 15,
    color: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.1)',
  },

  // Shop button
  shopButtonArea: {
    marginTop: spacing.lg,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.5)',
    backgroundColor: 'rgba(251,191,36,0.1)',
  },
  shopButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FCD34D',
  },
  skipQuestionBtn: {
    marginTop: spacing.lg,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.5)',
    backgroundColor: 'rgba(239,68,68,0.15)',
  },
  skipQuestionBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FCA5A5',
  },
  footerName: {
    marginTop: spacing.md,
    textAlign: 'center',
    fontSize: 12,
    color: 'rgba(255,255,255,0.45)',
  },

  // Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  modalHeader: {
    marginBottom: spacing.lg,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textMain,
  },
  modalScore: {
    fontSize: 13,
    color: colors.textSubtle,
    marginTop: 4,
  },
  shopItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderColor: colors.borderSoft,
  },
  shopItemLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textMain,
  },
  shopItemDesc: {
    fontSize: 12,
    color: colors.textSubtle,
    marginTop: 2,
  },
  shopBuyBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginLeft: spacing.md,
  },
  shopBuyBtnDisabled: {
    backgroundColor: colors.borderSoft,
  },
  shopBuyBtnUsed: {
    backgroundColor: colors.borderSoft,
  },
  shopBuyBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  shopCloseBtn: {
    marginTop: spacing.lg,
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  shopCloseBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSubtle,
  },
});

export default PlayerQuestionScreen;
