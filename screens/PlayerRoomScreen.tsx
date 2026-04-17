import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, ScrollView, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../App';
import { useRandomLab } from '../RandomLabContext';
import { useRoom } from '../RoomContext';
import { getRoom, joinTeam, leaveTeam, setTeamName, type BackendRoom } from '../api';

const POLL_INTERVAL_MS = 1500;
const TEAM_COLORS = ['#6366F1', '#10B981', '#EC4899', '#F59E0B', '#06B6D4', '#EF4444', '#8B5CF6'];
const CHIP_COLORS = ['#6366F1', '#8B5CF6', '#EC4899', '#10B981', '#F59E0B', '#EF4444', '#06B6D4'];

type Props = NativeStackScreenProps<RootStackParamList, 'PlayerRoom'>;

const PlayerRoomScreen: React.FC<Props> = ({ navigation }) => {
  const { themeMode } = useRandomLab();
  const isDark = themeMode === 'dark';
  const { state, clearRoom } = useRoom();
  const { role, room, selfPlayer } = state;

  const [snapshot, setSnapshot] = useState<BackendRoom | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [backendError, setBackendError] = useState<string | null>(null);
  const navigatedToQuestionRef = useRef(false);

  useEffect(() => {
    if (!room || !room.code || role !== 'player') {
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout>;

    const tick = async () => {
      if (cancelled) return;
      try {
        const latest = await getRoom(room.code);
        if (cancelled) return;
        setSnapshot(latest);
        setBackendError(null);
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : 'ไม่สามารถดึงข้อมูลห้องได้';
        setBackendError(msg);
      } finally {
        if (!cancelled) {
          setLoading(false);
          timeoutId = setTimeout(tick, POLL_INTERVAL_MS);
        }
      }
    };

    tick();

    return () => {
      cancelled = true;
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [room, role]);

  const handleLeave = () => {
    clearRoom();
    navigation.replace('Game');
  };

  const effectiveCode = room?.code ?? '------';
  const status = snapshot?.status;

  // Pulsing dots animation
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const pulse = (dot: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(dot, { toValue: 1, duration: 400, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0, duration: 400, useNativeDriver: true }),
          Animated.delay(800 - delay),
        ]),
      ).start();
    pulse(dot1, 0);
    pulse(dot2, 200);
    pulse(dot3, 400);
  }, [dot1, dot2, dot3]);

  // Navigate when playing
  useEffect(() => {
    if (snapshot?.status === 'playing' && !navigatedToQuestionRef.current) {
      navigatedToQuestionRef.current = true;
      navigation.replace('PlayerQuestion');
    }
  }, [snapshot, navigation]);

  const bgColors: [string, string, string] = isDark
    ? ['#020617', '#1E1B4B', '#2D1B69']
    : ['#1E40AF', '#7C3AED', '#C026D3'];

  const darkCard = {
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
  };

  const players = snapshot?.players ?? [];
  const teams = snapshot?.teams ?? [];
  const isTeamMode = snapshot?.mode === 'team';
  const playersPerTeam = snapshot?.playersPerTeam ?? 2;
  const myId = selfPlayer?.id;

  const myTeam = myId ? teams.find((t) => t.memberIds.includes(myId)) : null;
  const assignedIds = new Set(teams.flatMap((t) => t.memberIds));
  const otherPlayers = players.filter((p) => p.id !== myId);
  const getPlayerName = (id: string) => players.find((p) => p.id === id)?.name ?? id;

  const [teamNameInput, setTeamNameInput] = useState('');
  const [nameSaving, setNameSaving] = useState(false);

  // Sync team name input when my team changes
  useEffect(() => {
    if (myTeam) setTeamNameInput(myTeam.name);
  }, [myTeam?.id]);

  const handleJoinWith = async (targetId: string) => {
    if (!room?.code || !myId) return;
    try {
      await joinTeam(room.code, myId, targetId);
    } catch (err) {
      Alert.alert('ไม่สามารถจับทีมได้', err instanceof Error ? err.message : 'เกิดข้อผิดพลาด');
    }
  };

  const handleLeaveTeam = async () => {
    if (!room?.code || !myId) return;
    try {
      await leaveTeam(room.code, myId);
    } catch { /* ignore */ }
  };

  const handleSaveTeamName = async () => {
    if (!room?.code || !myTeam || !teamNameInput.trim()) return;
    setNameSaving(true);
    try {
      await setTeamName(room.code, myTeam.id, teamNameInput.trim());
    } catch { /* ignore */ } finally {
      setNameSaving(false);
    }
  };

  return (
    <LinearGradient colors={bgColors} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <ScrollView style={styles.flex} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Room code */}
          <View style={[styles.codeCard, darkCard]}>
            <Text style={styles.codeLabel}>ROOM CODE</Text>
            <Text style={styles.codeText}>{effectiveCode}</Text>
          </View>

          {/* Greeting */}
          {selfPlayer && (
            <Text style={styles.greeting}>สวัสดี {selfPlayer.name}! 👋</Text>
          )}

          {/* Status */}
          <View style={styles.statusArea}>
            {status === 'waiting' || !status ? (
              <>
                <View style={styles.dotRow}>
                  {[dot1, dot2, dot3].map((dot, i) => (
                    <Animated.View
                      key={i}
                      style={[styles.dot, { opacity: dot, transform: [{ scale: dot.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.3] }) }] }]}
                    />
                  ))}
                </View>
                <Text style={styles.statusText}>รอ Host เริ่มเกม...</Text>
              </>
            ) : status === 'playing' ? (
              <Text style={[styles.statusText, { color: '#34D399', fontSize: 18 }]}>🎮  Host เริ่มเกมแล้ว!</Text>
            ) : (
              <Text style={styles.statusText}>{backendError || 'ไม่พบห้อง'}</Text>
            )}
          </View>

          {/* ── Team mode UI ── */}
          {isTeamMode && (
            <>
              {/* My team */}
              {myTeam ? (
                <View style={[styles.myTeamCard, darkCard]}>
                  <Text style={styles.sectionLabel}>ทีมของฉัน 🏅</Text>
                  <View style={styles.teamNameRow}>
                    <TextInput
                      style={styles.teamNameInput}
                      value={teamNameInput}
                      onChangeText={setTeamNameInput}
                      placeholder="ชื่อทีม"
                      placeholderTextColor="rgba(255,255,255,0.35)"
                      returnKeyType="done"
                      onSubmitEditing={handleSaveTeamName}
                    />
                    <TouchableOpacity
                      style={styles.saveNameBtn}
                      onPress={handleSaveTeamName}
                      disabled={nameSaving}
                    >
                      <Text style={styles.saveNameBtnText}>{nameSaving ? '...' : 'บันทึก'}</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.chipsRow}>
                    {myTeam.memberIds.map((id, idx) => (
                      <View key={id} style={[styles.chip, { backgroundColor: '#6366F1' }]}>
                        <Text style={styles.chipText}>
                          {getPlayerName(id)}{id === myId ? ' (ฉัน)' : ''}
                        </Text>
                      </View>
                    ))}
                    <Text style={styles.slotText}>{myTeam.memberIds.length}/{playersPerTeam} คน</Text>
                  </View>
                  <TouchableOpacity style={styles.leaveTeamBtn} onPress={handleLeaveTeam}>
                    <Text style={styles.leaveTeamBtnText}>ออกจากทีม</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={[styles.noTeamCard, darkCard]}>
                  <Text style={styles.sectionLabel}>ยังไม่มีทีม</Text>
                  <Text style={styles.noTeamHint}>แตะชื่อผู้เล่นด้านล่างเพื่อจับทีมด้วยกัน</Text>
                </View>
              )}

              {/* Other players to tap */}
              {otherPlayers.length > 0 && (
                <View style={[styles.playersCard, darkCard]}>
                  <Text style={styles.playersTitle}>ผู้เล่นทั้งหมด ({otherPlayers.length} คน)</Text>
                  <View style={styles.chipsRow}>
                    {otherPlayers.map((p, i) => {
                      const theirTeam = teams.find((t) => t.memberIds.includes(p.id));
                      const sameTeam = myTeam && theirTeam?.id === myTeam?.id;
                      const teamFull = theirTeam && theirTeam.memberIds.length >= playersPerTeam;
                      return (
                        <TouchableOpacity
                          key={p.id}
                          style={[
                            styles.chip,
                            {
                              backgroundColor: sameTeam
                                ? '#6366F1'
                                : theirTeam
                                ? TEAM_COLORS[teams.indexOf(theirTeam) % TEAM_COLORS.length]
                                : '#64748B',
                              opacity: (teamFull && !sameTeam) ? 0.5 : 1,
                            },
                          ]}
                          onPress={() => !sameTeam && handleJoinWith(p.id)}
                          activeOpacity={0.7}
                        >
                          <Text style={styles.chipText}>{p.name}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  <Text style={[styles.noTeamHint, { marginTop: 8 }]}>
                    🔵 ทีมเดียวกัน  🟣 มีทีมแล้ว  ⬛ ยังไม่มีทีม
                  </Text>
                </View>
              )}
            </>
          )}

          {/* Solo mode: just show players */}
          {!isTeamMode && players.length > 0 && (
            <View style={[styles.playersCard, darkCard]}>
              <Text style={styles.playersTitle}>ผู้เล่นในห้องนี้ ({players.length})</Text>
              <View style={styles.chipsRow}>
                {players.map((p, i) => (
                  <View key={p.id} style={[styles.chip, { backgroundColor: CHIP_COLORS[i % CHIP_COLORS.length] }]}>
                    <Text style={styles.chipText}>{p.name}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Leave link */}
          <TouchableOpacity onPress={handleLeave} style={styles.leaveBtn}>
            <Text style={styles.leaveBtnText}>ออกจากห้อง</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 48,
    gap: 16,
  },
  codeCard: {
    borderRadius: 20,
    paddingHorizontal: 24,
    paddingVertical: 20,
    alignItems: 'center',
  },
  codeLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
    color: 'rgba(255,255,255,0.65)',
    marginBottom: 6,
  },
  codeText: {
    fontSize: 44,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 8,
    textShadowColor: 'rgba(251,191,36,0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  greeting: {
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  statusArea: {
    alignItems: 'center',
  },
  dotRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#A5B4FC',
  },
  statusText: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.75)',
    marginBottom: 10,
    letterSpacing: 0.3,
  },
  myTeamCard: {
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  teamNameRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  teamNameInput: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#FFFFFF',
  },
  saveNameBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#6366F1',
  },
  saveNameBtnText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  slotText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.55)',
    alignSelf: 'center',
    marginLeft: 4,
  },
  leaveTeamBtn: {
    marginTop: 10,
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  leaveTeamBtnText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.45)',
    textDecorationLine: 'underline',
  },
  noTeamCard: {
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  noTeamHint: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
  },
  playersCard: {
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  playersTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: 'rgba(255,255,255,0.6)',
    marginBottom: 10,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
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
  leaveBtn: {
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  leaveBtnText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.45)',
    textDecorationLine: 'underline',
  },
});

export default PlayerRoomScreen;
