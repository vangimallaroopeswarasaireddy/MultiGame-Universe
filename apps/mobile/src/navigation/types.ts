import type { GameDto } from '@multigame/shared';

export type RootStackParamList = {
  MainTabs: undefined;
  GameDetail: { game: GameDto };
  TicTacToe: undefined;
  Game2048: undefined;
  Snake: undefined;
  Quiz: undefined;
  ArrowPuzzle: undefined;
  Sudoku: undefined;
  MergeBlock: undefined;
  Chess: undefined;
  Ludo: undefined;
  PrismCards: undefined;
  BlockBlaster: undefined;
  BubbleShooter: undefined;
  Carrom: undefined;
  Pool: undefined;
  Auth: undefined;
  Settings: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Games: undefined;
  Profile: undefined;
};
