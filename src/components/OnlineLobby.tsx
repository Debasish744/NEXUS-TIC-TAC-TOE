import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Globe, Users, Copy, Check, Zap, Plus, LogIn, User, Sparkles, X, Loader2, Share2 } from 'lucide-react';
import { OnlineRoom } from '../lib/firebase';

interface OnlineLobbyProps {
  isOpen: boolean;
  onClose: () => void;
  playerName: string;
  setPlayerName: (name: string) => void;
  onQuickMatch: () => void;
  onCreateRoom: (isPublic: boolean) => void;
  onJoinRoom: (code: string) => void;
  isConnecting: boolean;
  activeRoom: OnlineRoom | null;
  currentUserId: string;
  onLeaveRoom: () => void;
  errorMsg: string | null;
  setErrorMsg: (msg: string | null) => void;
}

export const OnlineLobby: React.FC<OnlineLobbyProps> = ({
  isOpen,
  onClose,
  playerName,
  setPlayerName,
  onQuickMatch,
  onCreateRoom,
  onJoinRoom,
  isConnecting,
  activeRoom,
  currentUserId,
  onLeaveRoom,
  errorMsg,
  setErrorMsg
}) => {
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);

  if (!isOpen) return null;

  const handleCopyCode = () => {
    if (activeRoom) {
      navigator.clipboard.writeText(activeRoom.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCodeInput.trim()) return;
    setErrorMsg(null);
    onJoinRoom(joinCodeInput.trim());
  };

  const isHost = activeRoom ? activeRoom.hostPlayer === currentUserId : false;
  const opponentName = activeRoom
    ? isHost
      ? activeRoom.guestName || 'Waiting for opponent...'
      : activeRoom.hostName
    : null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0c0e14]/80 backdrop-blur-md">
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 15 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 15 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          id="online-lobby-card"
          className="
            w-full max-w-lg
            bg-[#0c0e14]/90 backdrop-blur-2xl border border-white/20
            rounded-3xl p-6 sm:p-7 shadow-[0_32px_64px_rgba(0,0,0,0.7)] text-slate-100
            relative overflow-hidden
          "
        >
          {/* Background Orbs */}
          <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />

          {/* Modal Header */}
          <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-5 relative z-10">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-blue-500/20 border border-blue-400/30 text-blue-400">
                <Globe className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wider text-white">
                  Realtime Arena
                </h2>
                <p className="text-[11px] font-mono text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-ping"></span>
                  Online Matchmaking
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              id="close-lobby-btn"
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Error Notice */}
          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center justify-between">
              <span>{errorMsg}</span>
              <button onClick={() => setErrorMsg(null)} className="text-rose-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Player Identity Badge */}
          <div className="mb-5 p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between relative z-10">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-slate-800 text-slate-300">
                <User className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 block">
                  Your Nickname
                </span>
                {isEditingName ? (
                  <input
                    type="text"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    onBlur={() => setIsEditingName(false)}
                    onKeyDown={(e) => e.key === 'Enter' && setIsEditingName(false)}
                    autoFocus
                    maxLength={16}
                    className="bg-black/50 border border-blue-400 text-xs text-white px-2 py-0.5 rounded font-bold uppercase focus:outline-none"
                  />
                ) : (
                  <span
                    onClick={() => setIsEditingName(true)}
                    className="text-xs font-bold text-white uppercase tracking-wider cursor-pointer hover:text-blue-400 transition-colors flex items-center gap-1"
                  >
                    {playerName}
                    <span className="text-[10px] text-slate-500 italic">(edit)</span>
                  </span>
                )}
              </div>
            </div>

            <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold uppercase">
              Connected
            </span>
          </div>

          {/* Active Room View OR Room Creation Controls */}
          {activeRoom ? (
            <div className="space-y-5 relative z-10">
              {/* Room Info Box */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-900/30 to-slate-900/50 border border-blue-500/30 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase tracking-widest text-slate-400">
                    Match Room Code
                  </span>
                  <span className="text-xs font-mono text-emerald-400 uppercase font-bold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    {activeRoom.status === 'waiting' ? 'Awaiting Player 2' : 'Match Live'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 bg-black/40 p-3 rounded-xl border border-white/10">
                  <span className="text-2xl sm:text-3xl font-black font-mono tracking-widest text-blue-400">
                    {activeRoom.id}
                  </span>
                  <button
                    onClick={handleCopyCode}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-500/20 border border-blue-400/40 text-blue-300 hover:bg-blue-500/30 transition-all text-xs font-bold uppercase"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Copied!' : 'Copy Code'}
                  </button>
                </div>

                {/* Match Players Status */}
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex flex-col">
                    <span className="text-[10px] font-mono text-slate-400 uppercase">Host [X]</span>
                    <span className="text-xs font-bold text-blue-300 uppercase truncate">
                      {activeRoom.hostName} {activeRoom.hostPlayer === currentUserId ? '(You)' : ''}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex flex-col">
                    <span className="text-[10px] font-mono text-slate-400 uppercase">Guest [O]</span>
                    <span className="text-xs font-bold text-emerald-300 uppercase truncate">
                      {activeRoom.guestName ? (
                        `${activeRoom.guestName} ${activeRoom.guestPlayer === currentUserId ? '(You)' : ''}`
                      ) : (
                        <span className="text-slate-500 italic flex items-center gap-1">
                          <Loader2 className="w-3 h-3 animate-spin" /> Waiting...
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action buttons when inside active room */}
              <div className="flex gap-3">
                <button
                  onClick={onLeaveRoom}
                  className="w-full py-3 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-extrabold uppercase tracking-widest transition-all"
                >
                  Leave Arena Room
                </button>
                <button
                  onClick={onClose}
                  className="w-full py-3 rounded-xl bg-slate-100 text-slate-900 hover:bg-white text-xs font-extrabold uppercase tracking-widest transition-all shadow-lg"
                >
                  Go To Match Board
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4 relative z-10">
              {/* Quick Match Button */}
              <button
                onClick={onQuickMatch}
                disabled={isConnecting}
                className="
                  w-full py-4 px-4 rounded-2xl
                  bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-500 hover:to-emerald-500
                  text-white font-extrabold text-xs uppercase tracking-widest
                  shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50
                "
              >
                {isConnecting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Searching for Live Players...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    Instant Quick Match
                  </>
                )}
              </button>

              <div className="flex items-center my-3">
                <div className="flex-1 border-t border-white/10" />
                <span className="px-3 text-[10px] font-mono text-slate-500 uppercase tracking-widest">
                  OR CREATE ROOM
                </span>
                <div className="flex-1 border-t border-white/10" />
              </div>

              {/* Create Public / Private Room Options */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => onCreateRoom(true)}
                  disabled={isConnecting}
                  className="
                    p-3.5 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10
                    text-left transition-all flex flex-col gap-1 cursor-pointer disabled:opacity-50
                  "
                >
                  <div className="flex items-center gap-1.5 text-blue-400 font-bold text-xs uppercase">
                    <Globe className="w-4 h-4" />
                    Public Room
                  </div>
                  <span className="text-[10px] text-slate-400">
                    Open for any online player to discover and join.
                  </span>
                </button>

                <button
                  onClick={() => onCreateRoom(false)}
                  disabled={isConnecting}
                  className="
                    p-3.5 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10
                    text-left transition-all flex flex-col gap-1 cursor-pointer disabled:opacity-50
                  "
                >
                  <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-xs uppercase">
                    <Plus className="w-4 h-4" />
                    Private Room
                  </div>
                  <span className="text-[10px] text-slate-400">
                    Generates code to invite a specific friend.
                  </span>
                </button>
              </div>

              {/* Join via Room Code */}
              <div className="pt-2">
                <form onSubmit={handleJoinSubmit} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="ENTER 6-CHAR CODE (E.G. NX4819)"
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                    maxLength={6}
                    className="
                      flex-1 bg-black/40 border border-white/15 rounded-xl px-3.5 py-3
                      text-xs font-mono font-bold uppercase text-white placeholder-slate-500
                      focus:outline-none focus:border-blue-400 transition-colors
                    "
                  />
                  <button
                    type="submit"
                    disabled={isConnecting || !joinCodeInput.trim()}
                    className="
                      px-5 py-3 rounded-xl bg-blue-500 border border-blue-400 hover:bg-blue-400
                      text-white text-xs font-extrabold uppercase tracking-wider
                      transition-all disabled:opacity-40 cursor-pointer flex items-center gap-1.5
                    "
                  >
                    <LogIn className="w-4 h-4" />
                    Join
                  </button>
                </form>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
