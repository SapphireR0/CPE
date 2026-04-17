import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../App';
import ScreenHeader from '../components/ScreenHeader';
import { useRandomLab } from '../RandomLabContext';
import { colors, colorsDark, radius, spacing, text as textTokens } from '../theme';
import BottomTabs from '../components/BottomTabs';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

const SettingsScreen: React.FC<Props> = ({ navigation }) => {
  const { clearHistory, clearAll, themeMode, setThemeMode } = useRandomLab();
  const isDark = themeMode === 'dark';

  const confirmClearHistory = () => {
    Alert.alert('ล้าง History', 'ต้องการลบประวัติการสุ่มทั้งหมดหรือไม่?', [
      { text: 'ยกเลิก', style: 'cancel' },
      {
        text: 'ลบ',
        style: 'destructive',
        onPress: clearHistory,
      },
    ]);
  };

  const confirmClearAll = () => {
    Alert.alert('ล้างข้อมูลทั้งหมด', 'ลบทั้ง History และ Saved Sets ทั้งหมด?', [
      { text: 'ยกเลิก', style: 'cancel' },
      {
        text: 'ลบทั้งหมด',
        style: 'destructive',
        onPress: clearAll,
      },
    ]);
  };

  return (
    <SafeAreaView style={[styles.container, isDark && { backgroundColor: colorsDark.background }] }>
      <ScreenHeader title="Settings" onBack={navigation.goBack} />
      <View style={styles.content}>
        <View style={[styles.section, isDark && { backgroundColor: colorsDark.surface }] }>
          <Text style={[styles.sectionTitle, isDark && { color: colorsDark.textSubtle }]}>Appearance</Text>
          <View style={styles.themeRow}>
            <Text style={[styles.rowTitle, isDark && { color: colorsDark.textMain }]}>Dark mode</Text>
            <Switch
              value={themeMode === 'dark'}
              onValueChange={(value) => setThemeMode(value ? 'dark' : 'light')}
            />
          </View>
        </View>
        <View style={[styles.section, isDark && { backgroundColor: colorsDark.surface }] }>
          <Text style={[styles.sectionTitle, isDark && { color: colorsDark.textSubtle }]}>Data</Text>
          <TouchableOpacity style={styles.row} onPress={confirmClearHistory}>
            <View>
              <Text style={[styles.rowTitle, isDark && { color: colorsDark.textMain }]}>ล้างประวัติการสุ่ม</Text>
              <Text style={[styles.rowSubtitle, isDark && { color: colorsDark.textSubtle }]}>ลบ History ทั้งหมด แต่ยังเก็บ Saved Sets ไว้</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.row} onPress={confirmClearAll}>
            <View>
              <Text style={[styles.rowTitle, isDark && { color: colorsDark.textMain }]}>ล้างข้อมูลทั้งหมด</Text>
              <Text style={[styles.rowSubtitle, isDark && { color: colorsDark.textSubtle }]}>ลบทั้ง History และ Saved Sets จากเครื่องนี้</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>
      <BottomTabs active="Settings" />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: 96,
  },
  section: {
    marginTop: spacing.xl,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  themeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    ...textTokens.label,
    color: colors.textSubtle,
    marginBottom: spacing.sm,
  },
  row: {
    paddingVertical: spacing.sm,
  },
  rowTitle: {
    ...textTokens.body,
    color: colors.textMain,
    fontWeight: '600',
  },
  rowSubtitle: {
    marginTop: spacing.xs,
    ...textTokens.small,
    color: colors.textSubtle,
  },
});

export default SettingsScreen;
