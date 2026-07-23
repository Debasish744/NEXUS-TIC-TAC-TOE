import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged, User } from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  onSnapshot,
  collection,
  query,
  where,
  getDocs,
  limit,
  Unsubscribe
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { BoardState, Player, WinResult } from '../types';
import { checkWinner } from '../utils/minimax';

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId || '(default)');

// Get or sign in anonymous user with fallback for disabled Firebase Auth
export const ensureAuthUser = async (): Promise<{ uid: string }> => {
  try {
    return await new Promise<{ uid: string }>((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Auth timeout'));
      }, 3000);

      const unsubscribe = onAuthStateChanged(auth, (user) => {
        if (user) {
          clearTimeout(timeout);
          unsubscribe();
          resolve({ uid: user.uid });
        } else {
          signInAnonymously(auth)
            .then((cred) => {
              clearTimeout(timeout);
              unsubscribe();
              resolve({ uid: cred.user.uid });
            })
            .catch((err) => {
              clearTimeout(timeout);
              unsubscribe();
              reject(err);
            });
        }
      });
    });
  } catch (err) {
    console.warn('Firebase Auth standard login unavailable, utilizing device client ID fallback:', err);
    let fallbackId = localStorage.getItem('nexus_device_uid');
    if (!fallbackId) {
      fallbackId = 'usr_' + Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
      localStorage.setItem('nexus_device_uid', fallbackId);
    }
    return { uid: fallbackId };
  }
};

export interface OnlineRoom {
  id: string;
  hostPlayer: string;
  guestPlayer: string | null;
  hostSymbol: Player;
  guestSymbol: Player;
  hostName: string;
  guestName: string | null;
  status: 'waiting' | 'playing' | 'finished';
  board: string[]; // ['X', 'O', '', ...]
  currentTurn: Player;
  winner: Player | 'D' | null;
  winningLine: number[] | null;
  rematchRequestedBy: string | null;
  isPublic: boolean;
  createdAt: number;
  updatedAt: number;
}

// Generate a random 6-character uppercase room code
export const generateRoomCode = (): string => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// Create a new online room
export const createOnlineRoom = async (
  userId: string,
  playerName: string,
  isPublic: boolean = false,
  hostSymbol: Player = 'X'
): Promise<string> => {
  const code = generateRoomCode();
  const roomRef = doc(db, 'rooms', code);

  const guestSymbol: Player = hostSymbol === 'X' ? 'O' : 'X';

  const newRoom: OnlineRoom = {
    id: code,
    hostPlayer: userId,
    guestPlayer: null,
    hostSymbol,
    guestSymbol,
    hostName: playerName,
    guestName: null,
    status: 'waiting',
    board: Array(9).fill(''),
    currentTurn: 'X',
    winner: null,
    winningLine: null,
    rematchRequestedBy: null,
    isPublic,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  await setDoc(roomRef, newRoom);
  return code;
};

// Join room by code
export const joinOnlineRoom = async (
  code: string,
  userId: string,
  playerName: string
): Promise<{ success: boolean; message?: string }> => {
  const cleanCode = code.trim().toUpperCase();
  const roomRef = doc(db, 'rooms', cleanCode);
  const snap = await getDoc(roomRef);

  if (!snap.exists()) {
    return { success: false, message: 'Room code not found. Please check and try again.' };
  }

  const roomData = snap.data() as OnlineRoom;

  if (roomData.hostPlayer === userId) {
    // Already host of this room
    return { success: true };
  }

  if (roomData.status !== 'waiting' && roomData.guestPlayer !== userId) {
    return { success: false, message: 'This match is already full or finished.' };
  }

  // Join as guest
  await updateDoc(roomRef, {
    guestPlayer: userId,
    guestName: playerName,
    status: 'playing',
    updatedAt: Date.now()
  });

  return { success: true };
};

// Quick Match: Find public room or create one
export const quickMatch = async (
  userId: string,
  playerName: string
): Promise<{ roomCode: string; isHost: boolean }> => {
  const roomsRef = collection(db, 'rooms');
  const q = query(roomsRef, where('isPublic', '==', true), where('status', '==', 'waiting'), limit(10));
  const snapshot = await getDocs(q);

  let availableDoc = null;
  for (const docSnap of snapshot.docs) {
    const data = docSnap.data() as OnlineRoom;
    if (data.hostPlayer !== userId) {
      availableDoc = docSnap;
      break;
    }
  }

  if (availableDoc) {
    const roomCode = availableDoc.id;
    await joinOnlineRoom(roomCode, userId, playerName);
    return { roomCode, isHost: false };
  } else {
    const roomCode = await createOnlineRoom(userId, playerName, true, 'X');
    return { roomCode, isHost: true };
  }
};

// Subscribe to room updates
export const subscribeToRoom = (
  roomCode: string,
  onUpdate: (room: OnlineRoom) => void,
  onError?: (err: Error) => void
): Unsubscribe => {
  const roomRef = doc(db, 'rooms', roomCode);
  return onSnapshot(
    roomRef,
    (snap) => {
      if (snap.exists()) {
        onUpdate(snap.data() as OnlineRoom);
      }
    },
    (err) => {
      if (onError) onError(err);
    }
  );
};

// Make move in room
export const makeOnlineMove = async (
  roomCode: string,
  cellIndex: number,
  player: Player,
  currentRoom: OnlineRoom
): Promise<void> => {
  if (currentRoom.status !== 'playing' || currentRoom.currentTurn !== player) {
    return;
  }

  if (currentRoom.board[cellIndex] !== '') {
    return;
  }

  const nextBoard = [...currentRoom.board];
  nextBoard[cellIndex] = player;

  // Convert board for win check
  const boardState: BoardState = nextBoard.map((val) => (val === 'X' ? 'X' : val === 'O' ? 'O' : null));
  const winCheck: WinResult | null = checkWinner(boardState);

  let newStatus: OnlineRoom['status'] = 'playing';
  let winner: Player | 'D' | null = null;
  let winningLine: number[] | null = null;

  if (winCheck) {
    newStatus = 'finished';
    if (winCheck.draw) {
      winner = 'D';
    } else if (winCheck.player) {
      winner = winCheck.player;
      winningLine = winCheck.line;
    }
  }

  const roomRef = doc(db, 'rooms', roomCode);
  await updateDoc(roomRef, {
    board: nextBoard,
    currentTurn: player === 'X' ? 'O' : 'X',
    status: newStatus,
    winner,
    winningLine,
    updatedAt: Date.now()
  });
};

// Request/Accept Rematch
export const requestOnlineRematch = async (
  roomCode: string,
  userId: string,
  currentRoom: OnlineRoom
): Promise<void> => {
  const roomRef = doc(db, 'rooms', roomCode);

  if (currentRoom.rematchRequestedBy && currentRoom.rematchRequestedBy !== userId) {
    // Both agreed -> reset game board!
    await updateDoc(roomRef, {
      board: Array(9).fill(''),
      currentTurn: 'X',
      status: 'playing',
      winner: null,
      winningLine: null,
      rematchRequestedBy: null,
      updatedAt: Date.now()
    });
  } else {
    // Set rematch request
    await updateDoc(roomRef, {
      rematchRequestedBy: userId,
      updatedAt: Date.now()
    });
  }
};
