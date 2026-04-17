import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../App';
import ScreenHeader from '../components/ScreenHeader';
import PrimaryButton from '../components/PrimaryButton';
import { useRandomLab, SavedSet } from '../RandomLabContext';
import { colors, colorsDark, radius, spacing, text as textTokens } from '../theme';
import BottomTabs from '../components/BottomTabs';

const TOOL_LABEL: Record<string, string> = {
  Dice: '🎲 Dice Roll',
  Slot: '🎰 Slot',
  Wheel: '🎡 Wheel',
  Pair: '🤝 Pair Matching',
  Group: '👥 Group Generator',
};

type Props = NativeStackScreenProps<RootStackParamList, 'SavedSets'>;

const SavedSetsScreen: React.FC<Props> = ({ navigation }) => {
  const { savedSets, deleteSavedSet, themeMode } = useRandomLab();
  const isDark = themeMode === 'dark';

  const handleUseSet = (set: SavedSet) => {
    switch (set.tool) {
      case 'Dice':
        navigation.navigate('Dice', { preset: set.payload });
        break;
      case 'Slot':
        navigation.navigate('Slot', { preset: set.payload });
        break;
      case 'Wheel':
        navigation.navigate('Wheel', { preset: set.payload });
        break;
      case 'Pair':
        navigation.navigate('Pair', { preset: set.payload });
        break;
      case 'Group':
        navigation.navigate('Group', { preset: set.payload });
        break;
      default:
        break;
    }
  };

  return (
    <SafeAreaView style={[styles.container, isDark && { backgroundColor: colorsDark.background }] }>
      <ScreenHeader title="Saved Sets" onBack={navigation.goBack} />
      <View style={styles.content}>
        {savedSets.length === 0 ? (
          <View style={[styles.emptyBox, isDark && { backgroundColor: colorsDark.surface }] }>
            <Text style={[styles.emptyTitle, isDark && { color: colorsDark.textMain }]}>ยังไม่มีชุดค่าที่บันทึก</Text>
            <Text style={[styles.emptySubtitle, isDark && { color: colorsDark.textSubtle }]}>คุณสามารถบันทึกค่าจากแต่ละหน้าสุ่ม แล้วกลับมาใช้ซ้ำจากหน้านี้ได้</Text>
          </View>
        ) : (
          <FlatList
            data={savedSets}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const date = new Date(item.createdAt);
              const dateText = date.toLocaleDateString();
              return (
                <View style={styles.row}>
                  <View style={styles.rowTextArea}>
                    <Text style={[styles.rowTitle, isDark && { color: colorsDark.textMain }]}>{item.name}</Text>
                    <Text style={[styles.rowSubtitle, isDark && { color: colorsDark.textSubtle }]}>{`${TOOL_LABEL[item.tool] ?? item.tool} • ${dateText}`}</Text>
                  </View>
                  <View style={styles.rowActions}>
                    <TouchableOpacity style={styles.chipPrimary} onPress={() => handleUseSet(item)}>
                      <Text style={styles.chipPrimaryText}>ใช้</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.chipDanger} onPress={() => deleteSavedSet(item.id)}>
                      <Text style={styles.chipDangerText}>ลบ</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            }}
          />
        )}
      </View>
      <BottomTabs active="SavedSets" />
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
  emptyBox: {
    marginTop: spacing.xl,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  emptyTitle: {
    ...textTokens.label,
    color: colors.textMain,
  },
  emptySubtitle: {
    marginTop: spacing.xs,
    ...textTokens.small,
    color: colors.textSubtle,
  },
  listContent: {
    paddingBottom: spacing.xl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  rowTextArea: {
    flex: 1,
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
  rowActions: {
    marginLeft: spacing.sm,
    alignItems: 'flex-end',
  },
  chipPrimary: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    marginBottom: spacing.xs,
  },
  chipPrimaryText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  chipDanger: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.danger,
  },
  chipDangerText: {
    fontSize: 12,
    color: '#FFFFFF',
  },
});

export default SavedSetsScreen;
