import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Settings, Volume2, VolumeX, RotateCcw, Bot, Users, Activity, Terminal, Globe, Wifi, ExternalLink, Sparkles } from 'lucide-react';
import { ChalkGrid } from './components/ChalkGrid';
import { TallyBoard } from './components/TallyBoard';
import { GameSettings } from './components/GameSettings';
import { OnlineLobby } from './components/OnlineLobby';
import { BoardState, Difficulty, GameMode, Player, ScoreState, WinResult } from './types';
import { checkWinner, getComputerMove } from './utils/minimax';
import { playChalkScratch, playEraserSound, playWinStroke, setSoundMuted } from './utils/sound';
import {
  ensureAuthUser,
  createOnlineRoom,
  joinOnlineRoom,
  quickMatch,
  subscribeToRoom,
  makeOnlineMove,
  requestOnlineRematch,
  OnlineRoom
} from './lib/firebase';
import { Unsubscribe } from 'firebase/firestore';

interface EngineLog {
  id: string;
  time: string;
  text: string;
  type: 'info' | 'ai' | 'user' | 'sys';
}

export default function App() {
  const [board, setBoard] = useState<BoardState>(Array(9).fill(null));
  const [currentPlayer, setCurrentPlayer] = useState<Player>('X');
  const [gameOver, setGameOver] = useState<boolean>(false);
  const [gameResult, setGameResult] = useState<WinResult | null>(null);
  const [scores, setScores] = useState<ScoreState>({ X: 0, O: 0, D: 0 });

  // Mode and AI Settings
  const [gameMode, setGameMode] = useState<GameMode>('ai');
  const [difficulty, setDifficulty] = useState<Difficulty>('impossible');
  const [humanPlayer, setHumanPlayer] = useState<Player>('X');

  // UI States
  const [isAiThinking, setIsAiThinking] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);
  const [logs, setLogs] = useState<EngineLog[]>([]);

  // Online Multiplayer States
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState<string>(() => {
    return localStorage.getItem('nexus_player_name') || `Player #${Math.floor(1000 + Math.random() * 9000)}`;
  });
  const [isLobbyOpen, setIsLobbyOpen] = useState<boolean>(false);
  const [activeRoom, setActiveRoom] = useState<OnlineRoom | null>(null);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [onlineError, setOnlineError] = useState<string | null>(null);

  const activeUnsubRef = useRef<Unsubscribe | null>(null);
  const prevRoomBoardRef = useRef<string[] | null>(null);
  const aiPlayer: Player = humanPlayer === 'X' ? 'O' : 'X';
  const thinkingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Save nickname to localStorage
  useEffect(() => {
    localStorage.setItem('nexus_player_name', playerName);
  }, [playerName]);

  // Authenticate user with Firebase Auth on app mount
  useEffect(() => {
    ensureAuthUser()
      .then((user) => {
        setCurrentUserId(user.uid);
      })
      .catch((err) => {
        console.error('Firebase Auth Error:', err);
      });
  }, []);

  // Helper to add engine logs
  const addLog = useCallback((text: string, type: 'info' | 'ai' | 'user' | 'sys' = 'info') => {
    const timestamp = (performance.now() / 1000).toFixed(2) + 's';
    setLogs((prev) => [
      { id: Math.random().toString(), time: timestamp, text, type },
      ...prev.slice(0, 5)
    ]);
  }, []);

  // Initialize startup logs
  useEffect(() => {
    setLogs([
      { id: '1', time: '0.01s', text: 'Minimax v2.1 initialized', type: 'sys' },
      { id: '2', time: '0.03s', text: 'Neural Engine ready', type: 'info' },
      { id: '3', time: '0.05s', text: 'Realtime Arena enabled', type: 'sys' }
    ]);
  }, []);

  // Toggle Sound Effects
  const handleToggleSound = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    setSoundMuted(nextMuted);
  };

  // Local Offline Move Logic
  const makeMove = useCallback(
    (index: number, player: Player) => {
      playChalkScratch(player);

      const row = Math.floor(index / 3) + 1;
      const col = (index % 3) + 1;
      addLog(`${player} placed mark at R${row}C${col}`, player === humanPlayer ? 'user' : 'ai');

      setBoard((prevBoard) => {
        const nextBoard = [...prevBoard];
        nextBoard[index] = player;

        const result = checkWinner(nextBoard);

        if (result) {
          setGameOver(true);
          setGameResult(result);

          if (result.draw) {
            setScores((prev) => ({ ...prev, D: prev.D + 1 }));
            addLog('Game terminated: Stalemate', 'sys');
          } else if (result.player) {
            playWinStroke();
            setScores((prev) => ({ ...prev, [result.player!]: prev[result.player!] + 1 }));
            addLog(`Game terminated: Winner ${result.player}`, 'sys');
          }
        } else {
          setCurrentPlayer(player === 'X' ? 'O' : 'X');
        }

        return nextBoard;
      });
    },
    [addLog, humanPlayer]
  );

  // Reset Offline Board
  const resetGame = useCallback(() => {
    if (thinkingTimeoutRef.current) {
      clearTimeout(thinkingTimeoutRef.current);
    }
    playEraserSound();
    setBoard(Array(9).fill(null));
    setCurrentPlayer('X');
    setGameOver(false);
    setGameResult(null);
    setIsAiThinking(false);
    addLog('Session reset. Grid cleared.', 'sys');
  }, [addLog]);

  // Reset Score Tallies
  const resetTallies = () => {
    setScores({ X: 0, O: 0, D: 0 });
    resetGame();
    addLog('Telemetry & score tallies cleared.', 'sys');
  };

  // Subscribe to room updates when activeRoom code is set
  const startRoomSubscription = useCallback(
    (code: string) => {
      if (activeUnsubRef.current) {
        activeUnsubRef.current();
      }

      const unsub = subscribeToRoom(
        code,
        (updatedRoom) => {
          setActiveRoom(updatedRoom);

          // Map online board array to local board state
          const newBoard: BoardState = updatedRoom.board.map((cell) =>
            cell === 'X' ? 'X' : cell === 'O' ? 'O' : null
          );

          // Check if board changed to trigger chalk sound
          if (prevRoomBoardRef.current) {
            const changed = newBoard.some((val, idx) => val !== (prevRoomBoardRef.current?.[idx] || null));
            if (changed) {
              const lastPlayer = updatedRoom.currentTurn === 'X' ? 'O' : 'X';
              playChalkScratch(lastPlayer);
            }
          }
          prevRoomBoardRef.current = updatedRoom.board;

          setBoard(newBoard);
          setCurrentPlayer(updatedRoom.currentTurn);

          if (updatedRoom.status === 'finished') {
            setGameOver(true);
            if (updatedRoom.winner === 'D') {
              setGameResult({ player: null, line: null, draw: true });
            } else if (updatedRoom.winner) {
              setGameResult({
                player: updatedRoom.winner,
                line: updatedRoom.winningLine,
                draw: false
              });
              playWinStroke();
            }
          } else {
            setGameOver(false);
            setGameResult(null);
          }
        },
        (err) => {
          console.error('Room subscription error:', err);
          setOnlineError('Disconnected from arena room.');
        }
      );

      activeUnsubRef.current = unsub;
    },
    []
  );

  // Online Arena Handlers
  const handleQuickMatch = async () => {
    if (!currentUserId) return;
    setIsConnecting(true);
    setOnlineError(null);
    try {
      const { roomCode } = await quickMatch(currentUserId, playerName);
      startRoomSubscription(roomCode);
      addLog(`Joined Online Arena [${roomCode}]`, 'sys');
    } catch (err: unknown) {
      console.error(err);
      setOnlineError('Failed to quick match. Please try again.');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleCreateRoom = async (isPublic: boolean) => {
    if (!currentUserId) return;
    setIsConnecting(true);
    setOnlineError(null);
    try {
      const code = await createOnlineRoom(currentUserId, playerName, isPublic, 'X');
      startRoomSubscription(code);
      addLog(`Created Arena Room [${code}]`, 'sys');
    } catch (err: unknown) {
      console.error(err);
      setOnlineError('Could not create room.');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleJoinRoom = async (code: string) => {
    if (!currentUserId) return;
    setIsConnecting(true);
    setOnlineError(null);
    try {
      const res = await joinOnlineRoom(code, currentUserId, playerName);
      if (res.success) {
        startRoomSubscription(code.toUpperCase());
        addLog(`Entered Arena Room [${code.toUpperCase()}]`, 'sys');
      } else {
        setOnlineError(res.message || 'Failed to join room.');
      }
    } catch (err: unknown) {
      console.error(err);
      setOnlineError('Error connecting to room.');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleLeaveRoom = () => {
    if (activeUnsubRef.current) {
      activeUnsubRef.current();
      activeUnsubRef.current = null;
    }
    setActiveRoom(null);
    prevRoomBoardRef.current = null;
    resetGame();
    addLog('Left Online Arena Room.', 'sys');
  };

  const handleRematchRequest = async () => {
    if (!activeRoom || !currentUserId) return;
    try {
      await requestOnlineRematch(activeRoom.id, currentUserId, activeRoom);
      addLog('Rematch requested.', 'sys');
    } catch (err) {
      console.error(err);
    }
  };

  // Determine Online Symbol for current user
  const myOnlineSymbol: Player | null = activeRoom && currentUserId
    ? activeRoom.hostPlayer === currentUserId
      ? activeRoom.hostSymbol
      : activeRoom.guestSymbol
    : null;

  // Handle cell click (dispatches online move if in 'online' mode)
  const handleCellClick = (index: number) => {
    if (board[index] || gameOver || isAiThinking) return;

    if (gameMode === 'online') {
      if (!activeRoom || activeRoom.status !== 'playing' || !myOnlineSymbol) {
        if (!activeRoom) {
          setIsLobbyOpen(true);
        }
        return;
      }

      if (activeRoom.currentTurn !== myOnlineSymbol) {
        addLog("Wait for opponent's move...", 'info');
        return;
      }

      makeOnlineMove(activeRoom.id, index, myOnlineSymbol, activeRoom);
      return;
    }

    if (gameMode === 'ai' && currentPlayer !== humanPlayer) return;

    makeMove(index, currentPlayer);
  };

  // Handle AI Turn Execution
  useEffect(() => {
    const isAiTurnNow = gameMode === 'ai' && currentPlayer === aiPlayer && !gameOver;

    if (!isAiTurnNow) {
      setIsAiThinking(false);
      return;
    }

    setIsAiThinking(true);
    addLog(`Nexus AI computing move (${difficulty})...`, 'ai');

    thinkingTimeoutRef.current = setTimeout(() => {
      const move = getComputerMove(board, aiPlayer, difficulty);
      if (move !== null && move >= 0 && move < 9 && board[move] === null) {
        makeMove(move, aiPlayer);
      }
      setIsAiThinking(false);
    }, 450);

    return () => {
      if (thinkingTimeoutRef.current) {
        clearTimeout(thinkingTimeoutRef.current);
      }
    };
  }, [board, currentPlayer, gameMode, gameOver, aiPlayer, difficulty, addLog, makeMove]);

  return (
    <div className="min-h-screen w-full bg-[#0c0e14] font-sans text-slate-100 flex flex-col justify-between relative overflow-x-hidden selection:bg-blue-500 selection:text-white">
      {/* Background Radial Glowing Orbs */}
      <div className="fixed inset-0 pointer-events-none opacity-40 z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-600/30 blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-600/30 blur-[120px]"></div>
      </div>

      {/* Header */}
      <header className="px-4 sm:px-8 md:px-12 pt-5 pb-4 relative z-10 flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-white/5">
        <div className="flex flex-col text-center sm:text-left">
          <h1 className="text-xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white uppercase flex items-center justify-center sm:justify-start gap-2">
            Nexus Tic-Tac-Toe
          </h1>
          <p className="text-slate-400 text-[11px] sm:text-xs font-medium tracking-widest uppercase mt-0.5">
            Version 4.0 // Realtime Neural Arena
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* AI Studio Link Pill */}
          <a
            href="https://ai.studio/build/0a8bb365-b605-46dd-861a-9271455365e0"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:flex items-center gap-1.5 bg-gradient-to-r from-blue-600/20 to-purple-600/20 hover:from-blue-600/30 hover:to-purple-600/30 border border-blue-400/40 rounded-full px-3 py-1.5 text-[10px] font-mono font-extrabold uppercase tracking-widest text-blue-300 transition-all shadow-sm"
            title="View applet on Google AI Studio"
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            <span>AI Studio</span>
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </a>

          {/* Online Match Indicator Pill */}
          <button
            onClick={() => setIsLobbyOpen(true)}
            className="flex items-center bg-blue-500/10 hover:bg-blue-500/20 backdrop-blur-md border border-blue-400/30 rounded-full px-3 py-1.5 sm:px-4 sm:py-2 gap-2 text-blue-300 transition-all cursor-pointer"
          >
            <Wifi className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span className="text-[10px] sm:text-xs font-mono font-bold uppercase tracking-widest">
              {activeRoom ? `Arena: ${activeRoom.id}` : 'Live Arena'}
            </span>
          </button>

          {/* Quick Sound Toggle */}
          <button
            onClick={handleToggleSound}
            className="p-2 rounded-full bg-white/5 backdrop-blur-md border border-white/10 text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title={muted ? 'Unmute' : 'Mute'}
            aria-label="Toggle sound"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>

          {/* Settings Trigger */}
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 rounded-full bg-white/5 backdrop-blur-md border border-white/10 text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Settings"
            aria-label="Game settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Responsive Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 md:p-10 relative z-10 flex flex-col lg:flex-row gap-6 md:gap-8 items-center lg:items-start justify-center">
        {/* Left Column: Player Stats & Mode Switcher */}
        <div className="w-full lg:w-1/4 flex flex-col sm:flex-row lg:flex-col gap-4 sm:gap-6 order-2 lg:order-1">
          <div className="flex-1">
            <TallyBoard
              scores={scores}
              gameMode={gameMode}
              humanPlayer={humanPlayer}
              onlineHostName={activeRoom?.hostName}
              onlineGuestName={activeRoom?.guestName || undefined}
            />
          </div>

          <div className="flex-1 bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-5 sm:p-6 flex flex-col gap-3 shadow-xl">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider italic mb-1">
              Select Game Mode
            </h3>
            <button
              onClick={() => {
                setGameMode('pvp');
                resetGame();
              }}
              className={`
                w-full py-3 rounded-xl border text-xs font-bold uppercase tracking-widest transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer
                ${
                  gameMode === 'pvp'
                    ? 'bg-blue-500 border-blue-400 text-white shadow-blue-500/20'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/15'
                }
              `}
            >
              <Users className="w-4 h-4" />
              Human vs Human
            </button>
            <button
              onClick={() => {
                setGameMode('ai');
                resetGame();
              }}
              className={`
                w-full py-3 rounded-xl border text-xs font-bold uppercase tracking-widest transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer
                ${
                  gameMode === 'ai'
                    ? 'bg-blue-500 border-blue-400 text-white shadow-blue-500/20'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/15'
                }
              `}
            >
              <Bot className="w-4 h-4" />
              Human vs Nexus AI
            </button>
            <button
              onClick={() => {
                setGameMode('online');
                if (!activeRoom) {
                  setIsLobbyOpen(true);
                }
              }}
              className={`
                w-full py-3 rounded-xl border text-xs font-bold uppercase tracking-widest transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer
                ${
                  gameMode === 'online'
                    ? 'bg-blue-500 border-blue-400 text-white shadow-blue-500/20'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/15'
                }
              `}
            >
              <Globe className="w-4 h-4 text-emerald-400 animate-pulse" />
              Realtime Arena
            </button>
          </div>
        </div>

        {/* Center Column: Interactive Grid & AI Indicator */}
        <div className="w-full max-w-[440px] lg:max-w-[480px] lg:flex-1 flex flex-col items-center justify-center order-1 lg:order-2">
          {/* Grid Component */}
          <ChalkGrid
            board={board}
            currentPlayer={currentPlayer}
            gameOver={gameOver}
            winningLine={gameResult?.line || null}
            onCellClick={handleCellClick}
            isAiThinking={isAiThinking}
          />

          {/* Status & Calculation Indicator */}
          <div className="mt-4 sm:mt-6 flex flex-col items-center w-full min-h-[90px]">
            {gameMode === 'online' && !activeRoom ? (
              <div className="text-center">
                <p className="text-xs sm:text-sm font-mono text-slate-300 uppercase tracking-widest mb-3">
                  No Active Arena Match Connected
                </p>
                <button
                  onClick={() => setIsLobbyOpen(true)}
                  className="px-6 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-white text-xs font-extrabold uppercase tracking-widest transition-all shadow-lg cursor-pointer"
                >
                  Open Arena Lobby
                </button>
              </div>
            ) : isAiThinking ? (
              <div className="flex flex-col items-center">
                <p className="text-emerald-400 text-xs sm:text-sm font-bold tracking-[0.25em] uppercase animate-pulse flex items-center gap-2">
                  <Activity className="w-4 h-4 animate-spin" />
                  Nexus AI is calculating...
                </p>
                <div className="mt-2.5 w-44 h-[2px] bg-white/10 relative overflow-hidden rounded-full">
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-emerald-400 to-transparent w-24 animate-slide"></div>
                </div>
              </div>
            ) : gameOver && gameResult ? (
              <div className="text-center flex flex-col items-center gap-3">
                <p className="text-base sm:text-xl font-bold uppercase tracking-widest">
                  {gameResult.draw ? (
                    <span className="text-slate-300">Stalemate Reached</span>
                  ) : gameMode === 'online' ? (
                    gameResult.player === myOnlineSymbol ? (
                      <span className="text-blue-400 drop-shadow-[0_0_10px_rgba(96,165,250,0.6)]">
                        Victory! You Won
                      </span>
                    ) : (
                      <span className="text-rose-400 drop-shadow-[0_0_10px_rgba(244,63,94,0.6)]">
                        Opponent Victory
                      </span>
                    )
                  ) : gameResult.player === humanPlayer && gameMode === 'ai' ? (
                    <span className="text-blue-400 drop-shadow-[0_0_10px_rgba(96,165,250,0.6)]">
                      User Victory
                    </span>
                  ) : gameMode === 'ai' ? (
                    <span className="text-emerald-400 drop-shadow-[0_0_10px_rgba(52,211,153,0.6)]">
                      Nexus AI Victory
                    </span>
                  ) : (
                    <span className={gameResult.player === 'X' ? 'text-blue-400' : 'text-emerald-400'}>
                      Player {gameResult.player} Wins
                    </span>
                  )}
                </p>

                {gameMode === 'online' ? (
                  <button
                    onClick={handleRematchRequest}
                    className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-extrabold uppercase tracking-widest transition-all shadow-lg flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {activeRoom?.rematchRequestedBy
                      ? activeRoom.rematchRequestedBy === currentUserId
                        ? 'Rematch Requested...'
                        : 'Accept Opponent Rematch'
                      : 'Request Rematch'}
                  </button>
                ) : (
                  <button
                    onClick={resetGame}
                    className="px-6 py-2.5 rounded-xl bg-slate-100 text-slate-900 text-xs font-extrabold uppercase tracking-widest hover:bg-white transition-all shadow-lg flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restart Session
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono uppercase tracking-widest text-slate-400">Current Turn:</span>
                <span
                  className={`text-xs sm:text-sm font-bold uppercase tracking-wider px-3 py-1 rounded-full border ${
                    currentPlayer === 'X'
                      ? 'bg-blue-500/15 border-blue-400/40 text-blue-400'
                      : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-400'
                  }`}
                >
                  {gameMode === 'online'
                    ? currentPlayer === myOnlineSymbol
                      ? `YOUR TURN (${myOnlineSymbol})`
                      : `OPPONENT (${currentPlayer})`
                    : gameMode === 'ai'
                    ? currentPlayer === humanPlayer
                      ? `User (${humanPlayer})`
                      : `Nexus AI (${aiPlayer})`
                    : `Player ${currentPlayer}`}
                </span>
              </div>
            )}

            {gameMode !== 'online' && !gameOver && (
              <button
                onClick={resetGame}
                className="mt-4 px-6 py-2.5 rounded-xl bg-slate-100 text-slate-900 text-xs font-extrabold uppercase tracking-widest hover:bg-white transition-all shadow-lg flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restart Session
              </button>
            )}
          </div>
        </div>

        {/* Right Column: Engine Logs & Difficulty */}
        <div className="w-full lg:w-1/4 flex flex-col sm:flex-row lg:flex-col gap-4 sm:gap-6 order-3">
          {/* Logs Card */}
          <div className="flex-1 bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-5 sm:p-6 shadow-xl">
            <h3 className="text-xs font-bold text-slate-400 uppercase mb-3 tracking-wider italic flex items-center gap-2">
              <Terminal className="w-4 h-4 text-emerald-400" />
              Engine Logs
            </h3>
            <div className="font-mono text-[11px] space-y-2 text-slate-300 max-h-[140px] overflow-y-auto pr-1">
              {logs.map((log) => (
                <p key={log.id} className="leading-tight">
                  <span className="text-emerald-400 font-bold">[{log.time}]</span>{' '}
                  <span
                    className={
                      log.type === 'sys'
                        ? 'text-slate-400'
                        : log.type === 'ai'
                        ? 'text-emerald-300'
                        : log.type === 'user'
                        ? 'text-blue-300'
                        : 'text-slate-200'
                    }
                  >
                    {log.text}
                  </span>
                </p>
              ))}
            </div>
          </div>

          {/* Difficulty Selection Card */}
          <div className="flex-1 bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-5 sm:p-6 shadow-xl">
            <h3 className="text-xs font-bold text-slate-400 uppercase mb-3 tracking-wider">
              AI Difficulty Level
            </h3>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => {
                  setDifficulty('easy');
                  resetGame();
                }}
                className={`p-2.5 rounded-xl border flex flex-col items-center justify-center transition-all cursor-pointer ${
                  difficulty === 'easy'
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300 shadow-md'
                    : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                }`}
              >
                <span className="text-[10px] uppercase font-bold">Novice</span>
              </button>

              <button
                onClick={() => {
                  setDifficulty('medium');
                  resetGame();
                }}
                className={`p-2.5 rounded-xl border flex flex-col items-center justify-center transition-all cursor-pointer ${
                  difficulty === 'medium'
                    ? 'border-amber-400 bg-amber-500/20 text-amber-300 shadow-md'
                    : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                }`}
              >
                <span className="text-[10px] uppercase font-bold">Adept</span>
              </button>

              <button
                onClick={() => {
                  setDifficulty('impossible');
                  resetGame();
                }}
                className={`p-2.5 rounded-xl border flex flex-col items-center justify-center transition-all cursor-pointer ${
                  difficulty === 'impossible'
                    ? 'border-blue-400 bg-blue-500/20 text-blue-300 shadow-md shadow-blue-500/20'
                    : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                }`}
              >
                <span className="text-[10px] uppercase font-bold">Unbeatable</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-4 sm:px-8 md:px-12 py-4 border-t border-white/5 flex flex-col sm:flex-row justify-between items-center gap-2 text-[10px] font-mono uppercase tracking-[0.2em] text-slate-400 relative z-10">
        <a
          href="https://ai.studio/build/0a8bb365-b605-46dd-861a-9271455365e0"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-blue-400 transition-colors flex items-center gap-1 text-slate-400"
        >
          <Sparkles className="w-3 h-3 text-blue-400" />
          <span>Built on Google AI Studio</span>
        </a>
        <span>© 2026 NEXUS COMPUTING SYSTEMS</span>
        <span className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block"></span>
          Latency: 14ms
        </span>
      </footer>

      {/* Online Lobby Modal */}
      <OnlineLobby
        isOpen={isLobbyOpen}
        onClose={() => setIsLobbyOpen(false)}
        playerName={playerName}
        setPlayerName={setPlayerName}
        onQuickMatch={handleQuickMatch}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
        isConnecting={isConnecting}
        activeRoom={activeRoom}
        currentUserId={currentUserId || ''}
        onLeaveRoom={handleLeaveRoom}
        errorMsg={onlineError}
        setErrorMsg={setOnlineError}
      />

      {/* Settings Modal */}
      <GameSettings
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        gameMode={gameMode}
        setGameMode={(mode) => {
          setGameMode(mode);
          resetGame();
          if (mode === 'online' && !activeRoom) {
            setIsLobbyOpen(true);
          }
        }}
        difficulty={difficulty}
        setDifficulty={(diff) => {
          setDifficulty(diff);
          resetGame();
        }}
        humanPlayer={humanPlayer}
        setHumanPlayer={(player) => {
          setHumanPlayer(player);
          resetGame();
        }}
        soundMuted={muted}
        onToggleSound={handleToggleSound}
        onResetTallies={resetTallies}
      />
    </div>
  );
}
