import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../App';
import { useRandomLab } from '../RandomLabContext';
import { GameMode, useGame } from '../GameContext';
import { useGameSets, isSampleSet } from '../GameSetsContext';

const ACCENT_COLORS = ['#6366F1', '#8B5CF6', '#EC4899', '#10B981', '#F59E0B', '#EF4444'];

type Props = NativeStackScreenProps<RootStackParamList, 'GameLobby'>;

const GameLobbyScreen: React.FC<Props> = ({ navigation }) => {
  const { themeMode } = useRandomLab();
  const isDark = themeMode === 'dark';
  const { startGame } = useGame();
  const { gameSets, deleteGameSet } = useGameSets();

  const [mode, setMode] = useState<GameMode>('team');
  const [playersPerTeam, setPlayersPerTeam] = useState(2);
  const [timePerQuestion, setTimePerQuestion] = useState(20);
  const [selectedSetId, setSelectedSetId] = useState<string | null>(null);

  const selectedSet = gameSets.find((s) => s.id === selectedSetId) ?? gameSets[0];

  const handleDeleteSet = (id: string) => {
    const target = gameSets.find((s) => s.id === id);
    Alert.alert(
      'ลบ Game set',
      `ต้องการลบ "${target?.name || 'Game set นี้'}" จริงไหม?`,
      [
        { text: 'ยกเลิก', style: 'cancel' },
        {
          text: 'ลบ',
          style: 'destructive',
          onPress: () => {
            deleteGameSet(id);
            if (selectedSetId === id) {
              setSelectedSetId(null);
            }
          },
        },
      ],
    );
  };

  const handleCreateRoom = () => {
    const currentSet = selectedSet;
    if (!currentSet) return;
    navigation.navigate('GameRoomLobby', {
      mode,
      playersPerTeam,
      totalRounds: currentSet.questions.length || 1,
      timePerQuestion,
      gameSetId: currentSet.id,
    });
  };

  const bgColors: [string, string, string] = isDark
    ? ['#020617', '#1E1B4B', '#2D1B69']
    : ['#1E40AF', '#7C3AED', '#C026D3'];

  const glassStyle = {
    backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.85)',
    borderColor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.9)',
    borderWidth: 1,
  };

  const textMain = isDark ? '#F1F5F9' : '#1E1B4B';
  const textSub = isDark ? '#A5B4FC' : '#4338CA';

  return (
    <LinearGradient colors={bgColors} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        {/* Inline header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={navigation.goBack}>
            <Text style={styles.backIcon}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>ตั้งค่าเกม</Text>
          <View style={styles.backBtn} />
        </View>

        <ScrollView style={styles.flex} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Game Set */}
          <Text style={styles.sectionLabel}>📚 ชุดคำถาม</Text>
          {gameSets.length === 0 ? (
            <TouchableOpacity style={[styles.card, glassStyle]} onPress={() => navigation.navigate('EditGameSet')}>
              <Text style={[styles.emptySetTitle, { color: textMain }]}>ยังไม่มี Game set</Text>
              <Text style={[styles.emptySetSub, { color: textSub }]}>แตะที่นี่เพื่อสร้าง Game set ใหม่ก่อนเริ่มเกม</Text>
            </TouchableOpacity>
          ) : (
            <View style={[styles.card, glassStyle]}>
              {gameSets.map((set, i) => {
                const active = (selectedSet?.id ?? null) === set.id;
                const accentColor = ACCENT_COLORS[i % ACCENT_COLORS.length];
                const sample = isSampleSet(set.id);
                return (
                  <TouchableOpacity
                    key={set.id}
                    style={[styles.setRow, active && styles.setRowActive, { borderLeftColor: accentColor }]}
                    onPress={() => setSelectedSetId(set.id)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.setInfo}>
                      <Text style={[styles.setName, { color: textMain }]} numberOfLines={1}>
                        {set.name || 'ยังไม่ได้ตั้งชื่อ'}
                      </Text>
                      <Text style={[styles.setMeta, { color: textSub }]}>คำถาม {set.questions.length} ข้อ</Text>
                    </View>
                    {sample ? (
                      <View style={styles.setActions}>
                        <View style={styles.sampleBadge}>
                          <Text style={styles.sampleBadgeText}>สำเร็จรูป</Text>
                        </View>
                        <TouchableOpacity style={styles.setActionBtn} onPress={() => navigation.navigate('EditGameSet', { setId: set.id })}>
                          <Text style={styles.setActionEdit}>แก้ไข</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <View style={styles.setActions}>
                        <TouchableOpacity style={styles.setActionBtn} onPress={() => navigation.navigate('EditGameSet', { setId: set.id })}>
                          <Text style={styles.setActionEdit}>แก้ไข</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.setActionBtn} onPress={() => handleDeleteSet(set.id)}>
                          <Text style={styles.setActionDelete}>ลบ</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity style={styles.addSetRow} onPress={() => navigation.navigate('EditGameSet')}>
                <Text style={styles.addSetText}>+ สร้าง Game set ใหม่</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Mode */}
          <Text style={styles.sectionLabel}>🎮 โหมดเกม</Text>
          <View style={[styles.card, glassStyle, styles.modeCard]}>
            {(['solo', 'team'] as GameMode[]).map((m) => {
              const active = mode === m;
              return active ? (
                <LinearGradient key={m} colors={['#6366F1', '#8B5CF6']} style={styles.modeChip} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                  <TouchableOpacity onPress={() => setMode(m)} style={styles.modeChipInner}>
                    <Text style={styles.modeChipTextActive}>{m === 'solo' ? '👤 เดี่ยว' : '👥 ทีม'}</Text>
                  </TouchableOpacity>
                </LinearGradient>
              ) : (
                <TouchableOpacity key={m} style={[styles.modeChip, styles.modeChipInactive]} onPress={() => setMode(m)}>
                  <Text style={[styles.modeChipText, { color: textMain }]}>{m === 'solo' ? '👤 เดี่ยว' : '👥 ทีม'}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Team config (only in team mode) */}
          {mode === 'team' && (
            <>
              <Text style={styles.sectionLabel}>⚙️ ตั้งค่าทีม</Text>
              <View style={[styles.card, glassStyle]}>
                <View style={styles.inlineRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.inlineLabel, { color: textMain }]}>คนต่อทีม</Text>
                    <Text style={[{ fontSize: 12, color: textSub, marginTop: 2 }]}>ผู้เล่นจะจับกลุ่มกันเองในห้องรอ</Text>
                  </View>
                  <View style={styles.miniCounter}>
                    <TouchableOpacity style={[styles.miniBtn, { borderColor: isDark ? 'rgba(165,180,252,0.4)' : 'rgba(99,102,241,0.35)' }]} onPress={() => setPlayersPerTeam((p) => Math.max(1, p - 1))}>
                      <Text style={[styles.miniBtnText, { color: textMain }]}>−</Text>
                    </TouchableOpacity>
                    <Text style={[styles.miniVal, { color: textMain }]}>{playersPerTeam}</Text>
                    <TouchableOpacity style={[styles.miniBtn, { borderColor: isDark ? 'rgba(165,180,252,0.4)' : 'rgba(99,102,241,0.35)' }]} onPress={() => setPlayersPerTeam((p) => Math.min(10, p + 1))}>
                      <Text style={[styles.miniBtnText, { color: textMain }]}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </>
          )}

          {/* Time per question */}
          <Text style={styles.sectionLabel}>⏱ เวลาต่อข้อ</Text>
          <View style={[styles.card, glassStyle]}>
            <View style={styles.inlineRow}>
              <Text style={[styles.inlineLabel, { color: textMain }]}>วินาทีต่อคำถาม</Text>
              <View style={styles.miniCounter}>
                <TouchableOpacity style={[styles.miniBtn, { borderColor: isDark ? 'rgba(165,180,252,0.4)' : 'rgba(99,102,241,0.35)' }]} onPress={() => setTimePerQuestion((p) => Math.max(5, p - 5))}>
                  <Text style={[styles.miniBtnText, { color: textMain }]}>−</Text>
                </TouchableOpacity>
                <Text style={[styles.miniVal, { color: textMain }]}>{timePerQuestion}s</Text>
                <TouchableOpacity style={[styles.miniBtn, { borderColor: isDark ? 'rgba(165,180,252,0.4)' : 'rgba(99,102,241,0.35)' }]} onPress={() => setTimePerQuestion((p) => Math.min(60, p + 5))}>
                  <Text style={[styles.miniBtnText, { color: textMain }]}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* CTA */}
          <TouchableOpacity onPress={handleCreateRoom} activeOpacity={0.85} style={styles.ctaWrapper}>
            <LinearGradient colors={['#FBBF24', '#F59E0B', '#D97706']} style={styles.ctaButton} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <Text style={styles.ctaText}>🎮  สร้างห้อง</Text>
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
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    fontSize: 32,
    color: '#FFFFFF',
    lineHeight: 36,
    marginTop: -4,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 48,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.92)',
    marginTop: 20,
    marginBottom: 8,
  },
  card: {
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 4,
    overflow: 'hidden',
  },
  emptySetTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  emptySetSub: {
    fontSize: 13,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingLeft: 12,
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
    borderRadius: 8,
    marginBottom: 4,
  },
  setRowActive: {
    backgroundColor: 'rgba(99,102,241,0.15)',
  },
  setInfo: { flex: 1 },
  setName: { fontSize: 15, fontWeight: '600' },
  setMeta: { fontSize: 12, marginTop: 2 },
  setActions: { flexDirection: 'row', gap: 8 },
  setActionBtn: { paddingHorizontal: 8, paddingVertical: 4 },
  setActionEdit: { fontSize: 13, color: '#A5B4FC', fontWeight: '500' },
  setActionDelete: { fontSize: 13, color: '#F87171', fontWeight: '500' },
  sampleBadge: { backgroundColor: 'rgba(34,197,94,0.2)', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, marginLeft: 8 },
  sampleBadgeText: { fontSize: 11, color: '#4ADE80', fontWeight: '700' },
  addSetRow: { marginTop: 8, paddingVertical: 8, alignItems: 'center' },
  addSetText: { fontSize: 14, color: '#A5B4FC', fontWeight: '600' },
  modeCard: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 12,
  },
  modeChip: {
    flex: 1,
    borderRadius: 24,
    overflow: 'hidden',
  },
  modeChipInactive: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  modeChipInner: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  modeChipTextActive: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modeChipText: {
    paddingVertical: 10,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '600',
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  inlineLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  miniCounter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  miniBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBtnText: {
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 24,
  },
  miniVal: {
    fontSize: 20,
    fontWeight: '800',
    minWidth: 44,
    textAlign: 'center',
  },
  teamCountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
    gap: 8,
  },
  teamCountBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  teamCountBtnText: {
    fontSize: 13,
    color: '#A5B4FC',
    fontWeight: '600',
  },
  ctaWrapper: {
    marginTop: 24,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  ctaButton: {
    paddingVertical: 18,
    alignItems: 'center',
  },
  ctaText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1C1917',
    letterSpacing: 0.5,
  },
});

export default GameLobbyScreen;
