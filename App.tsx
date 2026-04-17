import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type React from 'react';
import { RandomLabProvider, useRandomLab } from './RandomLabContext';
import { GameProvider } from './GameContext';
import type { GameMode } from './GameContext';
import { RoomProvider } from './RoomContext';
import { GameSetsProvider } from './GameSetsContext';

const HomeScreen = require('./screens/HomeScreen').default as React.ComponentType<any>;
const DiceScreen = require('./screens/DiceScreen').default as React.ComponentType<any>;
const SlotScreen = require('./screens/SlotScreen').default as React.ComponentType<any>;
const WheelScreen = require('./screens/WheelScreen').default as React.ComponentType<any>;
const PairScreen = require('./screens/PairScreen').default as React.ComponentType<any>;
const GroupScreen = require('./screens/GroupScreen').default as React.ComponentType<any>;
const HistoryScreen = require('./screens/HistoryScreen').default as React.ComponentType<any>;
const SavedSetsScreen = require('./screens/SavedSetsScreen').default as React.ComponentType<any>;
const SettingsScreen = require('./screens/SettingsScreen').default as React.ComponentType<any>;
const GameHomeScreen = require('./screens/GameHomeScreen').default as React.ComponentType<any>;
const GameLobbyScreen = require('./screens/GameLobbyScreen').default as React.ComponentType<any>;
const GamePlayScreen = require('./screens/GamePlayScreen').default as React.ComponentType<any>;
const GameSummaryScreen = require('./screens/GameSummaryScreen').default as React.ComponentType<any>;
const GameRoomLobbyScreen = require('./screens/GameRoomLobbyScreen').default as React.ComponentType<any>;
const GameSetsScreen = require('./screens/GameSetsScreen').default as React.ComponentType<any>;
const EditGameSetScreen = require('./screens/EditGameSetScreen').default as React.ComponentType<any>;
const JoinGameScreen = require('./screens/JoinGameScreen').default as React.ComponentType<any>;
const PlayerRoomScreen = require('./screens/PlayerRoomScreen').default as React.ComponentType<any>;
const PlayerQuestionScreen = require('./screens/PlayerQuestionScreen').default as React.ComponentType<any>;
const PlayerResultsScreen = require('./screens/PlayerResultsScreen').default as React.ComponentType<any>;
const HostResultsScreen = require('./screens/HostResultsScreen').default as React.ComponentType<any>;

const ThemedStatusBar: React.FC = () => {
  const { themeMode } = useRandomLab();
  const style = themeMode === 'dark' ? 'light' : 'dark';
  return <StatusBar style={style} />;
};

export type RootStackParamList = {
  Home: undefined;
  Game: undefined;
  GameRoomLobby: {
    mode: GameMode;
    playersPerTeam: number;
    totalRounds: number;
    timePerQuestion: number;
    gameSetId: string;
  };
  JoinGame: undefined;
  PlayerRoom: undefined;
  PlayerQuestion: undefined;
  PlayerResults: undefined;
  HostResults: undefined;
  GameSets: undefined;
  EditGameSet: { setId?: string } | undefined;
  GameLobby: undefined;
  GamePlay: undefined;
  GameSummary: undefined;
  Dice: { preset?: { diceKey: string; faces: string[] } } | undefined;
  Slot: { preset?: { items: string[] } } | undefined;
  Wheel: { preset?: { items: string[] } } | undefined;
  Pair: { preset?: { pairCount: number; names: string[] } } | undefined;
  Group: { preset?: { groupSize: number; names: string[] } } | undefined;
  History: undefined;
  SavedSets: undefined;
  Settings: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  return (
    <SafeAreaProvider>
      <RandomLabProvider>
        <GameSetsProvider>
          <GameProvider>
            <RoomProvider>
              <NavigationContainer>
                <ThemedStatusBar />
                <Stack.Navigator
                  initialRouteName="Home"
                  screenOptions={{
                    headerShown: false,
                  }}
                >
                  <Stack.Screen name="Home" component={HomeScreen} />
                  <Stack.Screen name="Game" component={GameHomeScreen} />
                  <Stack.Screen name="GameSets" component={GameSetsScreen} />
                  <Stack.Screen name="EditGameSet" component={EditGameSetScreen} />
                  <Stack.Screen name="GameLobby" component={GameLobbyScreen} />
                  <Stack.Screen name="GameRoomLobby" component={GameRoomLobbyScreen} />
                  <Stack.Screen name="JoinGame" component={JoinGameScreen} />
                  <Stack.Screen name="PlayerRoom" component={PlayerRoomScreen} />
                  <Stack.Screen name="PlayerQuestion" component={PlayerQuestionScreen} />
                  <Stack.Screen name="PlayerResults" component={PlayerResultsScreen} />
                  <Stack.Screen name="HostResults" component={HostResultsScreen} />
                  <Stack.Screen name="GamePlay" component={GamePlayScreen} />
                  <Stack.Screen name="GameSummary" component={GameSummaryScreen} />
                  <Stack.Screen name="Dice" component={DiceScreen} />
                  <Stack.Screen name="Slot" component={SlotScreen} />
                  <Stack.Screen name="Wheel" component={WheelScreen} />
                  <Stack.Screen name="Pair" component={PairScreen} />
                  <Stack.Screen name="Group" component={GroupScreen} />
                  <Stack.Screen name="History" component={HistoryScreen} />
                  <Stack.Screen name="SavedSets" component={SavedSetsScreen} />
                  <Stack.Screen name="Settings" component={SettingsScreen} />
                </Stack.Navigator>
              </NavigationContainer>
            </RoomProvider>
          </GameProvider>
        </GameSetsProvider>
      </RandomLabProvider>
    </SafeAreaProvider>
  );
}
