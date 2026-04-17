import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../App';
import { useRandomLab } from '../RandomLabContext';
import { useRoom } from '../RoomContext';
import { joinRoom } from '../api';

 type Props = NativeStackScreenProps<RootStackParamList, 'JoinGame'>;

const JoinGameScreen: React.FC<Props> = ({ navigation }) => {
  const { themeMode } = useRandomLab();
  const isDark = themeMode === 'dark';
  const { joinAsPlayer } = useRoom();

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleJoin = async () => {
    const trimmedCode = code.trim();
    const trimmedName = name.trim();
    if (!trimmedCode || !trimmedName || submitting) return;

    setSubmitting(true);
    try {
      const result = await joinRoom(trimmedCode.toUpperCase(), trimmedName);
      const { room, player } = result;
      joinAsPlayer({ code: room.code, name: player.name, gameSetId: room.gameSetId, playerId: player.id });
      navigation.replace('PlayerRoom');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'ไม่สามารถ Join ห้องได้';
      Alert.alert('Join ไม่สำเร็จ', message);
    } finally {
      setSubmitting(false);
    }
  };

  const bgColors: [string, string, string] = isDark
    ? ['#020617', '#1E1B4B', '#2D1B69']
    : ['#1E40AF', '#7C3AED', '#C026D3'];

  const glassInput = {
    backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.85)',
    borderColor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.9)',
    color: isDark ? '#F1F5F9' : '#1E1B4B',
  };

  const canJoin = code.trim().length >= 4 && name.trim().length > 0 && !submitting;

  return (
    <LinearGradient colors={bgColors} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        {/* Inline header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={navigation.goBack}>
            <Text style={styles.backIcon}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>เข้าร่วมเกม</Text>
          <View style={styles.backBtn} />
        </View>

        <View style={styles.content}>
          {/* Icon */}
          <View style={styles.iconWrap}>
            <Text style={styles.icon}>🎯</Text>
          </View>

          {/* Tagline */}
          <Text style={styles.tagline}>ใส่โค้ดห้องจาก Host เพื่อเข้าร่วม</Text>

          {/* Code input */}
          <Text style={styles.inputLabel}>Room Code</Text>
          <TextInput
            style={[styles.codeInput, { backgroundColor: glassInput.backgroundColor, borderColor: glassInput.borderColor, color: glassInput.color }]}
            placeholder="เช่น  ABC7KZ"
            placeholderTextColor={isDark ? 'rgba(165,180,252,0.5)' : 'rgba(67,56,202,0.4)'}
            autoCapitalize="characters"
            autoCorrect={false}
            value={code}
            onChangeText={(text) => setCode(text.toUpperCase())}
            maxLength={8}
          />

          {/* Name input */}
          <Text style={styles.inputLabel}>ชื่อในเกม</Text>
          <TextInput
            style={[styles.nameInput, { backgroundColor: glassInput.backgroundColor, borderColor: glassInput.borderColor, color: glassInput.color }]}
            placeholder="ชื่อที่จะแสดงหน้าจอ"
            placeholderTextColor={isDark ? 'rgba(165,180,252,0.5)' : 'rgba(67,56,202,0.4)'}
            value={name}
            onChangeText={setName}
            returnKeyType="join"
            onSubmitEditing={handleJoin}
          />

          {/* Join button */}
          <TouchableOpacity onPress={handleJoin} disabled={!canJoin} activeOpacity={0.85} style={[styles.joinWrapper, !canJoin && { opacity: 0.5 }]}>
            <LinearGradient colors={['#6366F1', '#8B5CF6', '#A855F7']} style={styles.joinButton} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <Text style={styles.joinText}>
                {submitting ? 'กำลัง Join...' : '🎮  เข้าร่วมเกม'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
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
    flex: 1,
    paddingHorizontal: 28,
    paddingBottom: 40,
    justifyContent: 'center',
  },
  iconWrap: {
    alignSelf: 'center',
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  icon: { fontSize: 48 },
  tagline: {
    textAlign: 'center',
    fontSize: 15,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 32,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.65)',
    marginBottom: 8,
  },
  codeInput: {
    height: 60,
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 20,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 8,
    textAlign: 'center',
    marginBottom: 20,
  },
  nameInput: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 18,
    fontSize: 16,
    marginBottom: 32,
  },
  joinWrapper: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 10,
  },
  joinButton: {
    paddingVertical: 18,
    alignItems: 'center',
  },
  joinText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
});

export default JoinGameScreen;
