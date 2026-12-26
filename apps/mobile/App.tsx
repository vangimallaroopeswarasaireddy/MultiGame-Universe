import React from 'react';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@multigame/design-system';
import { AppProvider } from './src/context/AppContext';
import { HomeScreen } from './src/screens/HomeScreen';
import { GamesScreen } from './src/screens/GamesScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { GameDetailScreen } from './src/screens/GameDetailScreen';
import { TicTacToeScreen } from './src/screens/TicTacToeScreen';
import { Game2048Screen } from './src/screens/Game2048Screen';
import { SnakeScreen } from './src/screens/SnakeScreen';
import { QuizScreen } from './src/screens/QuizScreen';
import { ArrowPuzzleScreen } from './src/screens/ArrowPuzzleScreen';
import { SudokuScreen } from './src/screens/SudokuScreen';
import { MergeBlockScreen } from './src/screens/MergeBlockScreen';
import { ChessScreen } from './src/screens/ChessScreen';
import { LudoScreen } from './src/screens/LudoScreen';
import { PrismCardsScreen } from './src/screens/PrismCardsScreen';
import { BlockBlasterScreen } from './src/screens/BlockBlasterScreen';
import { BubbleShooterScreen } from './src/screens/BubbleShooterScreen';
import { CarromScreen } from './src/screens/CarromScreen';
import { PoolScreen } from './src/screens/PoolScreen';
import { AuthScreen } from './src/screens/AuthScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import type { MainTabParamList, RootStackParamList } from './src/navigation/types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const ObsidianTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
    notification: colors.highlight,
  },
};

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '600' },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarActiveTintColor: colors.highlight,
        tabBarInactiveTintColor: colors.muted,
        tabBarIcon: ({ color, size }) => {
          const name: keyof typeof Ionicons.glyphMap =
            route.name === 'Home'
              ? 'home-outline'
              : route.name === 'Games'
                ? 'game-controller-outline'
                : 'person-outline';
          return <Ionicons name={name} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: 'MultiGame Universe', tabBarLabel: 'Home' }}
      />
      <Tab.Screen
        name="Games"
        component={GamesScreen}
        options={{ title: 'Game Catalog', tabBarLabel: 'Games' }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: 'Profile', tabBarLabel: 'Profile' }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <NavigationContainer theme={ObsidianTheme}>
          <StatusBar style="light" backgroundColor={colors.background} />
          <Stack.Navigator
            screenOptions={{
              headerStyle: { backgroundColor: colors.surface },
              headerTintColor: colors.text,
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            <Stack.Screen
              name="MainTabs"
              component={MainTabs}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="GameDetail"
              component={GameDetailScreen}
              options={({ route }) => ({ title: route.params.game.name })}
            />
            <Stack.Screen
              name="TicTacToe"
              component={TicTacToeScreen}
              options={{ title: 'Tic Tac Toe' }}
            />
            <Stack.Screen
              name="Game2048"
              component={Game2048Screen}
              options={{ title: '2048' }}
            />
            <Stack.Screen
              name="Snake"
              component={SnakeScreen}
              options={{ title: 'Snake' }}
            />
            <Stack.Screen
              name="Quiz"
              component={QuizScreen}
              options={{ title: 'Quiz' }}
            />
            <Stack.Screen
              name="ArrowPuzzle"
              component={ArrowPuzzleScreen}
              options={{ title: 'Arrow Puzzle' }}
            />
            <Stack.Screen
              name="Sudoku"
              component={SudokuScreen}
              options={{ title: 'Sudoku' }}
            />
            <Stack.Screen
              name="MergeBlock"
              component={MergeBlockScreen}
              options={{ title: 'Merge Block' }}
            />
            <Stack.Screen
              name="Chess"
              component={ChessScreen}
              options={{ title: 'Chess' }}
            />
            <Stack.Screen
              name="Ludo"
              component={LudoScreen}
              options={{ title: 'Ludo' }}
            />
            <Stack.Screen
              name="PrismCards"
              component={PrismCardsScreen}
              options={{ title: 'Prism Cards' }}
            />
            <Stack.Screen
              name="BlockBlaster"
              component={BlockBlasterScreen}
              options={{ title: 'Block Blaster' }}
            />
            <Stack.Screen
              name="BubbleShooter"
              component={BubbleShooterScreen}
              options={{ title: 'Bubble Shooter HD 3' }}
            />
            <Stack.Screen
              name="Carrom"
              component={CarromScreen}
              options={{ title: 'Carrom' }}
            />
            <Stack.Screen
              name="Pool"
              component={PoolScreen}
              options={{ title: 'Pool / Billiards' }}
            />
            <Stack.Screen
              name="Auth"
              component={AuthScreen}
              options={{ title: 'Sign in' }}
            />
            <Stack.Screen
              name="Settings"
              component={SettingsScreen}
              options={{ title: 'Settings' }}
            />
          </Stack.Navigator>
        </NavigationContainer>
      </AppProvider>
    </SafeAreaProvider>
  );
}
