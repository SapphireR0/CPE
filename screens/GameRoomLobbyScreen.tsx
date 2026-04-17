import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity, Clipboard, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import QRCode from 'react-native-qrcode-svg';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../App';
import { useRandomLab } from '../RandomLabContext';
import { useGame } from '../GameContext';
import { useGameSets } from '../GameSetsContext';
import { useRoom } from '../RoomContext';
import { createRoom, startRoom, getRoom, type BackendRoom } from '../api';

 type Props = NativeStackScreenProps<RootStackParamList, 'GameRoomLobby'>;

function makeRoomCode() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

const POLL_INTERVAL_MS = 2500;

const GameRoomLobbyScreen: React.FC<Props> = ({ route, navigation }) => {
  const { themeMode } = useRandomLab();
  const isDark = themeMode === 'dark';
  const { startGame } = useGame();
  const { gameSets } = useGameSets();
  const { setHostRoom } = useRoom();

  const fallbackRoomCode = useMemo(() => makeRoomCode(), []);
  const [serverRoom, setServerRoom] = useState<BackendRoom | null>(null);
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [latestRoomSnapshot, setLatestRoomSnapshot] = useState<BackendRoom | null>(null);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      setLoading(true);
      setBackendError(null);
      try {
        const { mode, totalRounds, timePerQuestion, gameSetId, playersPerTeam } = route.params;
        const gameSetForRoom = gameSets.find((s) => s.id === gameSetId) || null;
        const created = await createRoom({ mode, totalRounds, timePerQuestion, playersPerTeam, gameSetId, gameSet: gameSetForRoom });
        if (cancelled) return;
        setServerRoom(created);
        setLatestRoomSnapshot(created);
      } catch (err) {
        if (cancelled) return;
        // ถ้า backend มีปัญหา จะใช้ fallback code แทน (เล่นแบบ single-device ได้ตามเดิม)
        setBackendError(err instanceof Error ? err.message : 'ไม่สามารถเชื่อมต่อ backend ได้');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    run();

    return () => {
      cancelled = true;
    };
  }, [route.params]);
  const gameSet = gameSets.find((s) => s.id === route.params.gameSetId);

  // Poll latest room snapshot from backend while still in lobby and backend is available
  useEffect(() => {
    if (!serverRoom || backendError) {
      return undefined;
    }

    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout>;

    const tick = async () => {
      if (cancelled) return;
      try {
        const snapshot = await getRoom(serverRoom.code);
        if (cancelled) return;
        setLatestRoomSnapshot(snapshot);
      } catch {
        // เงียบไว้ใน dev; ถ้าต้องการสามารถอัพเดต backendError ภายหลัง
      } finally {
        if (!cancelled) {
          timeoutId = setTimeout(tick, POLL_INTERVAL_MS);
        }
      }
    };

    timeoutId = setTimeout(tick, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [serverRoom, backendError]);

  const handleStart = () => {
    const { mode, totalRounds, gameSetId } = route.params;
    const effectiveCode = serverRoom?.code ?? fallbackRoomCode;

    if (serverRoom) {
      setHostRoom({ code: serverRoom.code, gameSetId: serverRoom.gameSetId });
      startRoom(serverRoom.code).catch(() => {});
      setTimeout(() => { navigation.replace('PlayerQuestion'); }, 0);
      return;
    }

    setHostRoom({ code: effectiveCode, gameSetId });
    startGame({ mode, playerNames: [], totalRounds, gameSetId });
    navigation.replace('GamePlay');
  };

  const hasPlayers = (latestRoomSnapshot?.players?.length ?? 0) > 0;
  const roomCode = (serverRoom && serverRoom.code) || fallbackRoomCode;

  const bgColors: [string, string, string] = isDark
    ? ['#020617', '#1E1B4B', '#2D1B69']
    : ['#1E40AF', '#7C3AED', '#C026D3'];

  const darkCard = {
    backgroundColor: 'rgba(0,0,0,0.30)',
    borderColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
  };

  return (
    <LinearGradient colors={bgColors} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        {/* Inline header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={navigation.goBack}>
            <Text style={styles.backIcon}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>ห้องเกม</Text>
          <View style={styles.backBtn} />
        </View>

        <ScrollView style={styles.flex} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Room code hero */}
          <View style={styles.codeHeroCard}>
            <Text style={styles.codeLabel}>ROOM CODE</Text>
            {loading ? (
              <View style={styles.codeLoadingRow}>
                <ActivityIndicator color="#4F46E5" />
                <Text style={styles.codeLoadingText}>กำลังสร้างห้อง...</Text>
              </View>
            ) : (
              <Text style={styles.codeText}>{roomCode}</Text>
            )}
            {!loading && (
              <View style={styles.qrWrapper}>
                <QRCode
                  value={`randomlab://join/${roomCode}`}
                  size={180}
                  backgroundColor="#FFFFFF"
                  color="#1E1B4B"
                />
              </View>
            )}
            <TouchableOpacity
              style={styles.copyBtn}
              onPress={() => { Clipboard.setString(roomCode); }}
            >
              <Text style={styles.copyBtnText}>📋  คัดลอกโค้ด</Text>
            </TouchableOpacity>
            <Text style={styles.codeHelper}>
              สแกน QR หรือพิมพ์โค้ดเพื่อ Join
              {backendError ? '  (offline)' : ''}
            </Text>
          </View>

          {/* Game set info */}
          {gameSet && (
            <View style={[styles.infoCard, darkCard]}>
              <View style={styles.infoRow}>
                <Text style={styles.infoEmoji}>📚</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.infoTitle}>{gameSet.name || 'Game set'}</Text>
                  <Text style={styles.infoMeta}>
                    {gameSet.questions.length} ข้อ  ·  {route.params.mode === 'solo' ? '👤 เดี่ยว' : '👥 ทีม'}  ·  ⏱ {route.params.timePerQuestion}s/ข้อ
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Players / Teams panel */}
          {route.params.mode === 'team' ? (
            <TeamFormationPanel
              snapshot={latestRoomSnapshot}
              playersPerTeam={route.params.playersPerTeam}
            />
          ) : (
            <View style={[styles.playersCard, darkCard]}>
              <View style={styles.playersTitleRow}>
                <Text style={styles.playersTitle}>ผู้เล่นในห้อง</Text>
                {(latestRoomSnapshot?.players?.length ?? 0) > 0 && (
                  <View style={styles.playerCountBadge}>
                    <Text style={styles.playerCountText}>{latestRoomSnapshot!.players.length} คน</Text>
                  </View>
                )}
              </View>
              {serverRoom && !backendError ? (
                <PlayersList snapshot={latestRoomSnapshot} />
              ) : (
                <Text style={styles.playersEmpty}>จะแสดงเมื่อเชื่อมต่อ backend</Text>
              )}
            </View>
          )}

          {/* Start button */}
          <TouchableOpacity
            onPress={handleStart}
            disabled={loading}
            activeOpacity={0.85}
            style={[styles.startWrapper, loading && { opacity: 0.5 }]}
          >
            <LinearGradient
              colors={hasPlayers ? ['#22D3EE', '#6366F1'] : ['#6366F1', '#8B5CF6']}
              style={styles.startButton}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.startText}>
                {loading ? 'กำลังโหลด...' : hasPlayers ? '⚡  เริ่มเกมเลย!' : '⚡  เริ่มเกม'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>

      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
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
    letterSpacing: 0.5,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 36,
    gap: 14,
  },
  // Code hero — white card, dark text
  codeHeroCard: {
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 28,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 8,
  },
  codeLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 3,
    color: '#9CA3AF',
    marginBottom: 8,
  },
  codeText: {
    fontSize: 48,
    fontWeight: '900',
    color: '#3730A3',
    letterSpacing: 8,
    marginBottom: 4,
  },
  codeLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 68,
  },
  codeLoadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  qrWrapper: {
    marginVertical: 20,
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E0E7FF',
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  copyBtn: {
    marginTop: 4,
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#6366F1',
  },
  copyBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  codeHelper: {
    marginTop: 10,
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  // Info card
  infoCard: {
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  infoEmoji: { fontSize: 28 },
  infoTitle: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  infoMeta: { marginTop: 3, fontSize: 13, color: 'rgba(255,255,255,0.75)' },
  // Players card
  playersCard: {
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 72,
  },
  playersTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  playersTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  playerCountBadge: {
    backgroundColor: '#6366F1',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  playerCountText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  playersEmpty: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.55)',
    fontStyle: 'italic',
  },
  // Start button
  startWrapper: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 10,
    marginTop: 4,
  },
  startButton: {
    paddingVertical: 18,
    alignItems: 'center',
  },
  startText: {
    fontSize: 19,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  // Team formation (host panel)
  teamCard: {
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.30)',
    borderColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderLeftWidth: 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  teamHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  teamName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  teamSlots: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
  },
  teamChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
});

interface TeamFormationPanelProps {
  snapshot: BackendRoom | null;
  playersPerTeam: number;
}

const TEAM_COLORS = ['#6366F1', '#10B981', '#EC4899', '#F59E0B', '#06B6D4', '#EF4444', '#8B5CF6'];

const TeamFormationPanel: React.FC<TeamFormationPanelProps> = ({ snapshot, playersPerTeam }) => {
  const players = snapshot?.players ?? [];
  const teams = snapshot?.teams ?? [];
  const assignedIds = new Set(teams.flatMap((t) => t.memberIds));
  const unassigned = players.filter((p) => !assignedIds.has(p.id));

  const getPlayerName = (id: string) => players.find((p) => p.id === id)?.name ?? id;

  if (players.length === 0) {
    return (
      <View style={[styles.playersCard, { backgroundColor: 'rgba(0,0,0,0.30)', borderColor: 'rgba(255,255,255,0.12)', borderWidth: 1 }]}>
        <Text style={styles.playersEmpty}>ยังไม่มีผู้เล่น · รอเพื่อน Join ด้วยโค้ดด้านบน</Text>
      </View>
    );
  }

  return (
    <View style={{ gap: 10 }}>
      {/* Formed teams */}
      {teams.map((team, ti) => (
        <View key={team.id} style={[styles.teamCard, { borderLeftColor: TEAM_COLORS[ti % TEAM_COLORS.length] }]}>
          <View style={styles.teamHeader}>
            <Text style={styles.teamName}>{team.name}</Text>
            <Text style={styles.teamSlots}>{team.memberIds.length}/{playersPerTeam} คน</Text>
          </View>
          <View style={styles.teamChips}>
            {team.memberIds.map((id) => (
              <View key={id} style={[styles.chip, { backgroundColor: TEAM_COLORS[ti % TEAM_COLORS.length] }]}>
                <Text style={playerChipStyles.chipText}>{getPlayerName(id)}</Text>
              </View>
            ))}
          </View>
        </View>
      ))}

      {/* Unassigned players */}
      {unassigned.length > 0 && (
        <View style={[styles.playersCard, { backgroundColor: 'rgba(0,0,0,0.30)', borderColor: 'rgba(255,255,255,0.12)', borderWidth: 1 }]}>
          <Text style={[styles.playersTitle, { marginBottom: 8 }]}>
            ยังไม่มีทีม ({unassigned.length} คน)
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {unassigned.map((p, i) => (
              <View key={p.id} style={[styles.chip, { backgroundColor: '#64748B' }]}>
                <Text style={playerChipStyles.chipText}>{p.name}</Text>
              </View>
            ))}
          </View>
          <Text style={[styles.playersEmpty, { marginTop: 8 }]}>
            จะจับทีมอัตโนมัติเมื่อโฮสต์กดเริ่ม
          </Text>
        </View>
      )}
    </View>
  );
};

interface PlayersListProps {
  snapshot: BackendRoom | null;
}

const CHIP_COLORS = ['#6366F1', '#8B5CF6', '#EC4899', '#10B981', '#F59E0B', '#EF4444', '#06B6D4'];

const PlayersList: React.FC<PlayersListProps> = ({ snapshot }) => {
  const players = snapshot?.players ?? [];

  if (players.length === 0) {
    return <Text style={styles.playersEmpty}>ยังไม่มีผู้เล่น · รอเพื่อน Join ด้วยโค้ดด้านบน</Text>;
  }

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {players.map((p, i) => (
        <View key={p.id} style={[playerChipStyles.chip, { backgroundColor: CHIP_COLORS[i % CHIP_COLORS.length] }]}>
          <Text style={playerChipStyles.chipText}>{p.name}</Text>
        </View>
      ))}
    </View>
  );
};

const playerChipStyles = StyleSheet.create({
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default GameRoomLobbyScreen;
