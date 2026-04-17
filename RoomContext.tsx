import React, { createContext, useContext, useMemo, useState } from 'react';

export type RoomRole = 'host' | 'player' | null;

export interface RoomInfo {
  code: string;
  gameSetId: string;
}

export interface PlayerInfo {
  id: string;
  name: string;
}

interface RoomState {
  role: RoomRole;
  room: RoomInfo | null;
  selfPlayer: PlayerInfo | null;
}

interface RoomContextValue {
  state: RoomState;
  setHostRoom: (room: RoomInfo) => void;
  joinAsPlayer: (info: { code: string; name: string; gameSetId?: string; playerId?: string }) => void;
  clearRoom: () => void;
}

const RoomContext = createContext<RoomContextValue | undefined>(undefined);

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}-${Date.now().toString(36)}`;
}

const initialState: RoomState = {
  role: null,
  room: null,
  selfPlayer: null,
};

export const RoomProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [state, setState] = useState<RoomState>(initialState);

  const setHostRoom: RoomContextValue['setHostRoom'] = (room) => {
    setState({
      role: 'host',
      room,
      selfPlayer: null,
    });
  };

  const joinAsPlayer: RoomContextValue['joinAsPlayer'] = ({ code, name, gameSetId, playerId }) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState({
      role: 'player',
      room: { code: code.trim().toUpperCase(), gameSetId: gameSetId ?? '' },
      selfPlayer: { id: playerId || makeId('player'), name: trimmed },
    });
  };

  const clearRoom = () => {
    setState(initialState);
  };

  const value = useMemo<RoomContextValue>(
    () => ({ state, setHostRoom, joinAsPlayer, clearRoom }),
    [state],
  );

  return <RoomContext.Provider value={value}>{children}</RoomContext.Provider>;
};

export function useRoom() {
  const ctx = useContext(RoomContext);
  if (!ctx) {
    throw new Error('useRoom must be used within RoomProvider');
  }
  return ctx;
}
