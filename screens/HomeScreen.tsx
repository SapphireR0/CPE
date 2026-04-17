import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../App';
import { colors, colorsDark, radius, spacing, text as textTokens } from '../theme';
import { useRandomLab } from '../RandomLabContext';
import BottomTabs from '../components/BottomTabs';

const categories = [
  { key: 'Dice', icon: '🎲', title: 'Dice', description: 'Roll customizable dice' },
  { key: 'Slot', icon: '🎰', title: 'Slot', description: 'Random slot machine picks' },
  { key: 'Wheel', icon: '🎡', title: 'Wheel', description: 'Spin the decision wheel' },
  { key: 'Pair', icon: '🤝', title: 'Pair Matching', description: 'Generate random pairs' },
  { key: 'Group', icon: '👥', title: 'Group Generator', description: 'Create random groups' },
] as const;

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const { themeMode } = useRandomLab();
  const isDark = themeMode === 'dark';

  return (
    <LinearGradient
      colors={isDark ? [colorsDark.background, '#020617'] : ["#E3F2FF", "#F7FBFF"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.headerArea}>
          <Text style={[styles.appTitle, isDark && { color: colorsDark.primary } ]}>RandomLab</Text>
          <Text style={[styles.appSubtitle, isDark && { color: colorsDark.textMain } ]}>ดวงใคร ดวงมัน อยากมัน ต้องหมุน</Text>
        </View>
        <View style={styles.cardArea}>
          <FlatList
          
            data={categories}
            keyExtractor={(item) => item.key}
            numColumns={2}
            columnWrapperStyle={styles.row}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.card, isDark && { backgroundColor: colorsDark.primarySoft }]}
                activeOpacity={0.85}
                onPress={() => navigation.navigate(item.key as any)}
              >
                <Text style={styles.cardIcon}>{item.icon}</Text>
                <Text style={[styles.cardTitle, isDark && { color: colorsDark.textMain }]}>{item.title}</Text>
                <Text style={[styles.cardDescription, isDark && { color: colorsDark.textSubtle }]}>{item.description}</Text>
              </TouchableOpacity>
            )}
          />
        </View>
        <BottomTabs active="Home" />
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  headerArea: {
    paddingTop: spacing.xxl,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    alignItems: 'center',
  },
  appEyebrow: {
    ...textTokens.small,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: colors.textSubtle,
  },
  appTitle: {
    fontSize: 30,
    fontWeight: '700',
    color: colors.primary,
  },
  appSubtitle: {
    marginTop: spacing.xs,
    ...textTokens.body,
    color: colors.textMain,
  },
  cardArea: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: 96,
  },
  listContent: {
    paddingBottom: spacing.xxl,
  },
  row: {
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    marginHorizontal: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
  },
  cardIcon: {
    fontSize: 32,
    marginBottom: spacing.sm,
    textAlign: 'left',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textMain,
  },
  cardDescription: {
    marginTop: spacing.xs,
    ...textTokens.small,
    color: colors.textSubtle,
  },
});

export default HomeScreen;
