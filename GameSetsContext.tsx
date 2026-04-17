import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type AnswerType = 'mcq' | 'tf' | 'short';

export interface GameQuestion {
  id: string;
  text: string;
  hint?: string; // optional hint set by host, shown when player buys ใบ้
  answerType: AnswerType;
  // For multiple choice (ABCD)
  options?: string[]; // length 4
  correctOptionIndex?: number; // 0-3
  // For true / false
  correctBoolean?: boolean;
  // For short answer (exact match)
  correctText?: string;
}

export interface GameSet {
  id: string;
  name: string;
  answerType: AnswerType;
  questions: GameQuestion[];
}

interface GameSetsContextValue {
  gameSets: GameSet[];
  sampleGameSets: GameSet[];
  userGameSets: GameSet[];
  upsertGameSet: (set: GameSet) => void;
  deleteGameSet: (id: string) => void;
}

const STORAGE_KEY = 'randomlab_game_sets_v2';

const SAMPLE_TYPESCRIPT_SET: GameSet = {
  id: 'sample-typescript-basics',
  name: 'TypeScript พื้นฐาน',
  answerType: 'mcq',
  questions: [
    {
      id: 'sq-ts-01', answerType: 'mcq',
      text: 'TypeScript แตกต่างจาก JavaScript อย่างไร?',
      options: ['ทำงานเร็วกว่า JavaScript', 'เพิ่ม static type checking ให้กับ JavaScript', 'ใช้ runtime เป็นของตัวเอง', 'ไม่สามารถใช้ร่วมกับ JavaScript ได้'],
      correctOptionIndex: 1,
    },
    {
      id: 'sq-ts-02', answerType: 'mcq',
      text: 'ชนิดข้อมูลใดมีใน TypeScript แต่ไม่มีใน JavaScript?',
      options: ['string', 'number', 'tuple', 'boolean'],
      correctOptionIndex: 2,
    },
    {
      id: 'sq-ts-03', answerType: 'mcq',
      text: 'interface ใน TypeScript ใช้ทำอะไร?',
      options: ['กำหนดโครงสร้างของ object', 'สร้าง class ใหม่', 'import module', 'ประกาศตัวแปร'],
      correctOptionIndex: 0,
    },
    {
      id: 'sq-ts-04', answerType: 'mcq',
      text: 'สัญลักษณ์ ? หลังชื่อ property ใน interface หมายความว่าอะไร?',
      options: ['property นั้น nullable', 'property นั้น optional (ไม่จำเป็น)', 'property นั้น readonly', 'property นั้น private'],
      correctOptionIndex: 1,
    },
    {
      id: 'sq-ts-05', answerType: 'mcq',
      text: 'ข้อใดคือ Union Type ที่ถูกต้องใน TypeScript?',
      options: ['string & number', 'string | number', 'string + number', 'string, number'],
      correctOptionIndex: 1,
    },
    {
      id: 'sq-ts-06', answerType: 'mcq',
      text: 'any type ใน TypeScript หมายความว่าอะไร?',
      options: ['ต้องเป็น string เท่านั้น', 'ห้ามเป็น null', 'เป็นชนิดใดก็ได้', 'ต้องกำหนดค่าทันที'],
      correctOptionIndex: 2,
    },
    {
      id: 'sq-ts-07', answerType: 'mcq',
      text: 'คีย์เวิร์ด readonly ใน TypeScript ทำอะไร?',
      options: ['ป้องกันการลบตัวแปร', 'ป้องกันการเปลี่ยนค่าหลังกำหนดแล้ว', 'ทำให้ตัวแปรเป็น public', 'บังคับให้ตัวแปรมีค่าเสมอ'],
      correctOptionIndex: 1,
    },
    {
      id: 'sq-ts-08', answerType: 'mcq',
      text: 'enum ใน TypeScript ใช้เพื่ออะไร?',
      options: ['วนซ้ำข้อมูล', 'กำหนดชุดค่าคงที่ที่ตั้งชื่อไว้', 'สร้าง array ใหม่', 'กำหนด generic type'],
      correctOptionIndex: 1,
    },
    {
      id: 'sq-ts-09', answerType: 'mcq',
      text: 'คีย์เวิร์ด as ใน TypeScript ใช้ทำอะไร?',
      options: ['นำเข้า module', 'เปรียบเทียบค่า', 'Type assertion (บอก compiler ว่าชนิดคืออะไร)', 'สร้าง class'],
      correctOptionIndex: 2,
    },
    {
      id: 'sq-ts-10', answerType: 'mcq',
      text: 'never type ใน TypeScript หมายความว่าอะไร?',
      options: ['เหมือน void แต่ใช้กับ variable', 'ฟังก์ชันที่ไม่มี return หรือ throw เสมอ', 'ชนิดที่เป็น null หรือ undefined', 'ชนิดที่ยังไม่กำหนด'],
      correctOptionIndex: 1,
    },
  ],
};

const SAMPLE_JAVASCRIPT_SET: GameSet = {
  id: 'sample-javascript-basics',
  name: 'JavaScript พื้นฐาน',
  answerType: 'mcq',
  questions: [
    { id: 'sq-js-01', answerType: 'mcq', text: 'typeof null ใน JavaScript ได้ผลลัพธ์อะไร?', options: ["'null'", "'undefined'", "'object'", "'number'"], correctOptionIndex: 2 },
    { id: 'sq-js-02', answerType: 'mcq', text: '=== แตกต่างจาก == อย่างไร?', options: ['ทำงานเร็วกว่า', 'ตรวจสอบทั้ง type และ value', 'ใช้ได้เฉพาะกับ number', 'ไม่มีความแตกต่าง'], correctOptionIndex: 1 },
    { id: 'sq-js-03', answerType: 'mcq', text: 'var แตกต่างจาก let อย่างไร?', options: ['var เป็น block scope, let เป็น function scope', 'var เป็น function scope, let เป็น block scope', 'var และ let เหมือนกันทุกประการ', 'let ไม่สามารถแก้ค่าได้'], correctOptionIndex: 1 },
    { id: 'sq-js-04', answerType: 'mcq', text: 'Closure ใน JavaScript คืออะไร?', options: ['การปิด scope ไม่ให้แก้ไข', 'ฟังก์ชันที่จดจำ scope ภายนอกไว้ได้', 'การ copy ตัวแปรทั้งหมด', 'การสร้าง function ซ้อนกัน'], correctOptionIndex: 1 },
    { id: 'sq-js-05', answerType: 'mcq', text: 'Promise ใน JavaScript ใช้แก้ปัญหาอะไร?', options: ['การ loop โค้ดซ้ำ', 'การจัดการโค้ด asynchronous', 'การสร้าง class', 'การ import module'], correctOptionIndex: 1 },
    { id: 'sq-js-06', answerType: 'mcq', text: 'Array.prototype.map() ทำอะไร?', options: ['เปลี่ยน array เดิมโดยตรง', 'สร้าง array ใหม่จากการ transform ทุก element', 'ลบ element ออก', 'นับจำนวนสมาชิก'], correctOptionIndex: 1 },
    { id: 'sq-js-07', answerType: 'mcq', text: 'undefined และ null ต่างกันอย่างไร?', options: ['เหมือนกันทุกประการ', 'undefined คือยังไม่กำหนดค่า, null คือกำหนดให้ว่างเปล่า', 'null คือยังไม่กำหนดค่า, undefined คือว่างเปล่า', 'ทั้งคู่เป็น false ทั้งหมด'], correctOptionIndex: 1 },
    { id: 'sq-js-08', answerType: 'mcq', text: 'Arrow function () => {} ต่างจาก function ปกติอย่างไร?', options: ['ทำงานช้ากว่า', 'ไม่มี this binding เป็นของตัวเอง', 'ไม่สามารถรับ parameter ได้', 'ใช้ได้กับ async/await เท่านั้น'], correctOptionIndex: 1 },
    { id: 'sq-js-09', answerType: 'mcq', text: 'Hoisting ใน JavaScript หมายถึงอะไร?', options: ['การ copy ตัวแปรไปยัง scope อื่น', 'var และ function declaration ถูกยกขึ้นด้านบน scope อัตโนมัติ', 'การเพิ่ม element ใน array', 'การเรียก function ซ้ำ'], correctOptionIndex: 1 },
    { id: 'sq-js-10', answerType: 'mcq', text: 'Destructuring ใน JavaScript ใช้ทำอะไร?', options: ['ลบ object ออกจาก array', 'แยกค่าจาก array หรือ object มาเก็บในตัวแปร', 'การแปลง type', 'การปิด function'], correctOptionIndex: 1 },
  ],
};

const SAMPLE_REACT_HOOKS_SET: GameSet = {
  id: 'sample-react-hooks',
  name: 'React Hooks',
  answerType: 'mcq',
  questions: [
    { id: 'sq-rh-01', answerType: 'mcq', text: 'useState ใน React ใช้ทำอะไร?', options: ['ดึงข้อมูลจาก API', 'เก็บและอัปเดต state ใน functional component', 'จัดการ side effect', 'สร้าง context'], correctOptionIndex: 1 },
    { id: 'sq-rh-02', answerType: 'mcq', text: 'useEffect ทำงานเมื่อไหร่โดยปริยาย?', options: ['ก่อน render ทุกครั้ง', 'หลัง render เสร็จ ทุกครั้งที่ dependency เปลี่ยน', 'เฉพาะตอน unmount', 'เฉพาะตอน mount'], correctOptionIndex: 1 },
    { id: 'sq-rh-03', answerType: 'mcq', text: 'dependency array [] เปล่าใน useEffect หมายความว่าอะไร?', options: ['Effect ทำงานทุกครั้งที่ render', 'Effect ทำงานแค่ครั้งเดียวตอน component mount', 'Effect ไม่ทำงานเลย', 'Effect ทำงานเฉพาะตอน unmount'], correctOptionIndex: 1 },
    { id: 'sq-rh-04', answerType: 'mcq', text: 'useCallback ใช้ทำอะไร?', options: ['Memoize ค่าที่คำนวณ', 'Memoize ฟังก์ชันไม่ให้ถูกสร้างใหม่ทุก re-render', 'ดึงข้อมูลจาก API', 'อัปเดต state'], correctOptionIndex: 1 },
    { id: 'sq-rh-05', answerType: 'mcq', text: 'useMemo แตกต่างจาก useCallback อย่างไร?', options: ['เหมือนกันทุกประการ', 'useMemo memoize ค่า, useCallback memoize ฟังก์ชัน', 'useCallback memoize ค่า, useMemo memoize ฟังก์ชัน', 'useMemo ใช้กับ async เท่านั้น'], correctOptionIndex: 1 },
    { id: 'sq-rh-06', answerType: 'mcq', text: 'useRef ต่างจาก useState อย่างไร?', options: ['ใช้ได้แค่กับ DOM', 'เปลี่ยนค่า useRef ไม่ทำให้ re-render', 'ใช้เก็บ array เท่านั้น', 'เร็วกว่า useState เสมอ'], correctOptionIndex: 1 },
    { id: 'sq-rh-07', answerType: 'mcq', text: 'useContext ใช้ทำอะไร?', options: ['สร้าง context ใหม่', 'อ่านค่าจาก React Context โดยไม่ต้องส่งผ่าน props', 'จัดการ global state', 'ดึงข้อมูลจาก API'], correctOptionIndex: 1 },
    { id: 'sq-rh-08', answerType: 'mcq', text: 'ฟังก์ชันที่ return จาก useEffect ใช้ทำอะไร?', options: ['คืนค่า state', 'Cleanup: ทำงานตอน unmount หรือก่อน effect รันใหม่', 'เรียก effect ซ้ำ', 'อัปเดต state โดยตรง'], correctOptionIndex: 1 },
    { id: 'sq-rh-09', answerType: 'mcq', text: 'Custom Hook ต้องขึ้นต้นด้วยอะไรเสมอ?', options: ['get', 'use', 'hook', 'on'], correctOptionIndex: 1 },
    { id: 'sq-rh-10', answerType: 'mcq', text: 'useReducer ดีกว่า useState เมื่อใด?', options: ['เมื่อต้องการความเร็ว', 'เมื่อ state มี logic ซับซ้อนหรือมีหลาย action type', 'เมื่อต้องการใช้กับ async', 'เมื่อต้องการ browser API'], correctOptionIndex: 1 },
  ],
};

export const SAMPLE_GAME_SETS: GameSet[] = [
  SAMPLE_TYPESCRIPT_SET,
  SAMPLE_JAVASCRIPT_SET,
  SAMPLE_REACT_HOOKS_SET,
];

export function isSampleSet(id: string): boolean {
  return SAMPLE_GAME_SETS.some((s) => s.id === id);
}

const GameSetsContext = createContext<GameSetsContextValue | undefined>(undefined);

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}-${Date.now().toString(36)}`;
}

export const GameSetsProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [userGameSets, setUserGameSets] = useState<GameSet[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed: GameSet[] = JSON.parse(raw);
          setUserGameSets(parsed);
        }
      } catch {
        // ignore
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(userGameSets)).catch(() => {});
  }, [userGameSets, loaded]);

  const gameSets = useMemo(
    () => [...SAMPLE_GAME_SETS, ...userGameSets],
    [userGameSets],
  );

  const upsertGameSet: GameSetsContextValue['upsertGameSet'] = useCallback((set) => {
    setUserGameSets((prev) => {
      if (!set.id) {
        const id = makeId('gameset');
        const next: GameSet = { ...set, id };
        return [...prev, next];
      }
      const index = prev.findIndex((s) => s.id === set.id);
      if (index === -1) {
        return [...prev, set];
      }
      const next = prev.slice();
      next[index] = set;
      return next;
    });
  }, []);

  const deleteGameSet: GameSetsContextValue['deleteGameSet'] = useCallback((id) => {
    setUserGameSets((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const value: GameSetsContextValue = useMemo(
    () => ({ gameSets, sampleGameSets: SAMPLE_GAME_SETS, userGameSets, upsertGameSet, deleteGameSet }),
    [gameSets, userGameSets, upsertGameSet, deleteGameSet],
  );

  return <GameSetsContext.Provider value={value}>{children}</GameSetsContext.Provider>;
};

export function useGameSets() {
  const ctx = useContext(GameSetsContext);
  if (!ctx) {
    throw new Error('useGameSets must be used within GameSetsProvider');
  }
  return ctx;
}

export function createEmptyGameSet(answerType: AnswerType = 'mcq'): GameSet {
  return {
    id: '',
    name: '',
    answerType,
    questions: [],
  };
}

export function createEmptyQuestion(answerType: AnswerType): GameQuestion {
  if (answerType === 'mcq') {
    return {
      id: makeId('q'),
      text: '',
      answerType: 'mcq',
      options: ['', '', '', ''],
      correctOptionIndex: 0,
    };
  }
  if (answerType === 'tf') {
    return {
      id: makeId('q'),
      text: '',
      answerType: 'tf',
      correctBoolean: true,
    };
  }
  return {
    id: makeId('q'),
    text: '',
    answerType: 'short',
    correctText: '',
  };
}
