// Simple API client for the RandomLab backend room endpoints
// NOTE: For production builds, set BACKEND_URL through expo config / EAS build env.

import Constants from 'expo-constants';
import type { GameSet } from './GameSetsContext';

const expoExtra = (Constants.expoConfig?.extra ?? Constants.manifest?.extra) as Record<string, unknown>;
const BACKEND_URL = typeof expoExtra?.backendUrl === 'string'
  ? expoExtra.backendUrl
  : 'http://58.8.171.24:4000';

const BASE_URL = BACKEND_URL;

export type BackendRoomStatus = 'waiting' | 'playing' | 'ended';

export interface BackendPlayer {
  id: string;
  name: string;
  score?: number; // quiz answer points
  rp?: number;    // RandomLab Points — earned from mini-games, spent in bonus shop
}

export interface BackendTeam {
  id: string;
  name: string;
  memberIds: string[];
}

export interface BackendRoom {
  code: string;
  gameSetId: string;
  mode: 'solo' | 'team';
  totalRounds: number;
  timePerQuestion: number;
  status: BackendRoomStatus;
  players: BackendPlayer[];
  teams?: BackendTeam[];
  playersPerTeam?: number;
  gameSet?: GameSet | null;
  answers?: BackendAnswer[];
  currentQuestionIndex?: number;
  questionStartedAt?: number | null;
  timerPenalty?: number;
  mgDone?: string[]; // `${playerId}-${questionIndex}` for each player who finished mini-game
}

export interface BackendAnswer {
  playerId: string;
  questionId: string;
  selectedIndex: number | null;
  isCorrect: boolean;
  points: number;
}

const FETCH_TIMEOUT_MS = 8000;

async function fetchWithTimeout(url: string, options?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('การเชื่อมต่อหมดเวลา กรุณาลองใหม่');
    }
    throw err;
  } finally {
    clearTimeout(id);
  }
}

async function handleJsonResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = 'Request failed';
    try {
      const data = await res.json();
      if (data && typeof data.error === 'string') {
        message = data.error;
      }
    } catch {
      // ignore JSON parse errors, keep generic message
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export async function createRoom(params: {
  gameSetId: string;
  mode: 'solo' | 'team';
  totalRounds: number;
  timePerQuestion?: number;
  playersPerTeam?: number;
  gameSet?: GameSet | null;
}): Promise<BackendRoom> {
  const res = await fetchWithTimeout(`${BASE_URL}/rooms`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  });

  return handleJsonResponse<BackendRoom>(res);
}

export async function joinRoom(
  code: string,
  name: string,
): Promise<{ room: BackendRoom; player: BackendPlayer }> {
  const res = await fetchWithTimeout(`${BASE_URL}/rooms/${encodeURIComponent(code)}/join`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ name }),
  });

  return handleJsonResponse<{ room: BackendRoom; player: BackendPlayer }>(res);
}

export async function startRoom(code: string): Promise<BackendRoom> {
  const res = await fetchWithTimeout(`${BASE_URL}/rooms/${encodeURIComponent(code)}/start`, {
    method: 'POST',
  });

  return handleJsonResponse<BackendRoom>(res);
}

export async function getRoom(code: string): Promise<BackendRoom> {
  const res = await fetchWithTimeout(`${BASE_URL}/rooms/${encodeURIComponent(code)}`);
  return handleJsonResponse<BackendRoom>(res);
}

export async function submitAnswer(params: {
  code: string;
  playerId: string;
  questionId: string;
  selectedIndex: number | null;
  points?: number;
}): Promise<BackendRoom> {
  const res = await fetchWithTimeout(`${BASE_URL}/rooms/${encodeURIComponent(params.code)}/answer`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      playerId: params.playerId,
      questionId: params.questionId,
      selectedIndex: params.selectedIndex,
      points: params.points,
    }),
  });

  return handleJsonResponse<BackendRoom>(res);
}

export async function endRoom(code: string): Promise<BackendRoom> {
  const res = await fetchWithTimeout(`${BASE_URL}/rooms/${encodeURIComponent(code)}/end`, {
    method: 'POST',
  });

  return handleJsonResponse<BackendRoom>(res);
}

export async function nextQuestion(
  code: string,
  expectedIndex: number,
): Promise<BackendRoom> {
  const res = await fetchWithTimeout(`${BASE_URL}/rooms/${encodeURIComponent(code)}/next-question`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ expectedIndex }),
  });

  return handleJsonResponse<BackendRoom>(res);
}

export async function spendPoints(params: {
  code: string;
  playerId: string;
  amount: number;
}): Promise<BackendRoom> {
  const res = await fetchWithTimeout(`${BASE_URL}/rooms/${encodeURIComponent(params.code)}/spend-points`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerId: params.playerId, amount: params.amount }),
  });

  return handleJsonResponse<BackendRoom>(res);
}

export async function earnPoints(params: {
  code: string;
  playerId: string;
  amount: number;
}): Promise<BackendRoom> {
  const res = await fetchWithTimeout(`${BASE_URL}/rooms/${encodeURIComponent(params.code)}/earn-points`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerId: params.playerId, amount: params.amount }),
  });
  return handleJsonResponse<BackendRoom>(res);
}

export async function addTimerPenalty(code: string, questionIndex: number): Promise<BackendRoom> {
  const res = await fetchWithTimeout(`${BASE_URL}/rooms/${encodeURIComponent(code)}/add-timer-penalty`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ questionIndex }),
  });
  return handleJsonResponse<BackendRoom>(res);
}

export async function markMgDone(code: string, playerId: string, questionIndex: number): Promise<BackendRoom> {
  const res = await fetchWithTimeout(`${BASE_URL}/rooms/${encodeURIComponent(code)}/mg-done`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerId, questionIndex }),
  });
  return handleJsonResponse<BackendRoom>(res);
}

// Team formation during waiting room
export async function joinTeam(code: string, requesterId: string, targetPlayerId: string): Promise<BackendRoom> {
  const res = await fetchWithTimeout(`${BASE_URL}/rooms/${encodeURIComponent(code)}/join-team`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ requesterId, targetPlayerId }),
  });
  return handleJsonResponse<BackendRoom>(res);
}

export async function leaveTeam(code: string, playerId: string): Promise<BackendRoom> {
  const res = await fetchWithTimeout(`${BASE_URL}/rooms/${encodeURIComponent(code)}/leave-team`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerId }),
  });
  return handleJsonResponse<BackendRoom>(res);
}

export async function setTeamName(code: string, teamId: string, name: string): Promise<BackendRoom> {
  const res = await fetchWithTimeout(`${BASE_URL}/rooms/${encodeURIComponent(code)}/set-team-name`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ teamId, name }),
  });
  return handleJsonResponse<BackendRoom>(res);
}
