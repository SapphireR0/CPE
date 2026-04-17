import React, { createContext, useContext, useMemo, useState } from 'react';

export type GameMode = 'solo' | 'team';

export type GamePhase = 'lobby' | 'question' | 'farm' | 'summary';

export interface GamePlayer {
  id: string;
  name: string;
  score: number;
  points: number;
  pendingDoubleScore: boolean;
}

export interface GameState {
  mode: GameMode | null;
  phase: GamePhase;
  players: GamePlayer[];
  currentRound: number;
  totalRounds: number;
  activePlayerIndex: number; // index into players
  gameSetId: string | null;
}

interface GameContextValue {
  state: GameState;
  startGame: (options: {
    mode: GameMode;
    playerNames: string[];
    totalRounds: number;
    gameSetId?: string | null;
  }) => void;
  answerCorrect: () => void;
  answerWrong: () => void;
  goToFarmPhase: () => void;
  goToQuestionPhase: () => void;
  addPoints: (playerId: string, amount: number) => void;
  buyDoubleScore: () => void;
  resetGame: () => void;
}

const GameContext = createContext<GameContextValue | undefined>(undefined);

function createInitialState(): GameState {
  return {
    mode: null,
    phase: 'lobby',
    players: [],
    currentRound: 0,
    totalRounds: 0,
    activePlayerIndex: 0,
    gameSetId: null,
  };
}

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}-${Date.now().toString(36)}`;
}

export const DOUBLE_SCORE_COST = 5;

export const GameProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [state, setState] = useState<GameState>(() => createInitialState());

  const startGame: GameContextValue['startGame'] = ({ mode, playerNames, totalRounds, gameSetId }) => {
    const trimmed = playerNames.map((name) => name.trim()).filter((name) => name !== '');
    if (trimmed.length === 0) {
      // keep previous state but stay in lobby
      return;
    }
    const players: GamePlayer[] = trimmed.map((name) => ({
      id: makeId('player'),
      name,
      score: 0,
      points: 0,
      pendingDoubleScore: false,
    }));
    setState({
      mode,
      phase: 'question',
      players,
      currentRound: 1,
      totalRounds: totalRounds > 0 ? totalRounds : 1,
      activePlayerIndex: 0,
      gameSetId: gameSetId ?? null,
    });
  };

  const answerCorrect = () => {
    setState((prev) => {
      if (!prev.players.length) return prev;
      const players = prev.players.slice();
      const idx = prev.activePlayerIndex;
      if (!players[idx]) return prev;
      const multiplier = players[idx].pendingDoubleScore ? 2 : 1;
      const updated = {
        ...players[idx],
        score: players[idx].score + 10 * multiplier,
        pendingDoubleScore: false,
      };
      players[idx] = updated;
      return { ...prev, players };
    });
  };

  const answerWrong = () => {
    setState((prev) => {
      if (!prev.players.length) return prev;
      // keep round/turn; advance will happen after farm phase
      return prev;
    });
  };

  const goToFarmPhase = () => {
    setState((prev) => ({ ...prev, phase: 'farm' }));
  };

  const goToQuestionPhase = () => {
    setState((prev) => {
      if (!prev.players.length) return prev;
      const lastRound = prev.totalRounds || 1;
      const isLastRound = prev.currentRound >= lastRound;

      if (isLastRound) {
        // after last question's farm, jump to summary
        return { ...prev, phase: 'summary' };
      }

      const nextRound = prev.currentRound + 1;
      const nextIndex = (prev.activePlayerIndex + 1) % prev.players.length;
      return {
        ...prev,
        phase: 'question',
        currentRound: nextRound,
        activePlayerIndex: nextIndex,
      };
    });
  };

  const addPoints: GameContextValue['addPoints'] = (playerId, amount) => {
    if (amount === 0) return;
    setState((prev) => {
      const players = prev.players.map((p) =>
        p.id === playerId ? { ...p, points: p.points + amount } : p,
      );
      return { ...prev, players };
    });
  };

  const resetGame = () => {
    setState(createInitialState());
  };

  const buyDoubleScore = () => {
    setState((prev) => {
      if (!prev.players.length) return prev;
      const idx = prev.activePlayerIndex;
      const current = prev.players[idx];
      if (!current) return prev;
      if (current.points < DOUBLE_SCORE_COST || current.pendingDoubleScore) {
        return prev;
      }
      const players = prev.players.slice();
      players[idx] = {
        ...current,
        points: current.points - DOUBLE_SCORE_COST,
        pendingDoubleScore: true,
      };
      return { ...prev, players };
    });
  };

  const value: GameContextValue = useMemo(
    () => ({ state, startGame, answerCorrect, answerWrong, goToFarmPhase, goToQuestionPhase, addPoints, buyDoubleScore, resetGame }),
    [state],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
};

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error('useGame must be used within GameProvider');
  }
  return ctx;
}
